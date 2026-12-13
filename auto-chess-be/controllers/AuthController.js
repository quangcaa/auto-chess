const bcryptjs = require('bcryptjs')
const dotenv = require('dotenv')
const crypto = require('crypto')

dotenv.config()

const { sequelize, User, Passwordreset, Profile } = require('../db/models')
const { Op } = require('sequelize')

const generateVerificationCode = require('../utils/generateVerificationCode')
const { generateToken, decodeToken } = require('../utils/authen')
const { sendPasswordResetEmail } = require('../mailtrap/email')

async function issueTokens(user, transaction) {
    const payload = { user_id: user.user_id }
    const accessToken = await generateToken(payload, process.env.ACCESS_TOKEN_SECRET, process.env.ACCESS_TOKEN_LIFE)
    const refreshToken = user.refresh_token || await generateToken(
        payload, process.env.REFRESH_TOKEN_SECRET, process.env.REFRESH_TOKEN_LIFE
    )
    if (!accessToken || !refreshToken) throw new Error('Could not create session')
    if (!user.refresh_token) {
        await User.update({ refresh_token: refreshToken }, { where: payload, transaction })
    }
    return { accessToken, refreshToken }
}

class AuthController {
    // @route [POST] /auth/register
    // @desc Sign up an account
    // @access Public
    async register(req, res) {
        const { username, email, password } = req.body

        try {
            if (!username || !email || !password) {
                throw new Error('Some fields are missing')
            }

            // check if username for email exists
            const userAlreadyExists = await User.findOne({
                attributes: ['user_id'],
                where: {
                    [Op.or]: [
                        { username },
                        { email }
                    ]
                }
            })
            if (userAlreadyExists) {
                return res.status(400).json({ success: false, message: 'User already exists' })
            }

            const hashedPassword = await bcryptjs.hash(password, 12)
            const { user, accessToken, refreshToken } = await sequelize.transaction(async transaction => {
                const user = await User.create({
                    username,
                    email,
                    password: hashedPassword,
                    verification_code: generateVerificationCode(),
                    verification_code_expires_at: Date.now() + 15 * 60 * 1000,
                }, { transaction })
                await Profile.create({ user_id: user.user_id }, { transaction })
                const tokens = await issueTokens(user, transaction)
                return { user, ...tokens }
            })

            const userObj = user.toJSON()
            delete userObj.password
            delete userObj.refresh_token
            delete userObj.verification_code
            delete userObj.verification_code_expires_at

            return res.status(201).json({
                success: true,
                message: 'User created successfully',
                user: userObj,
                accessToken,
                refreshToken
            })

        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in signup: ${error.message}`
            })
        }
    }

    // @route [POST] /auth/verify-email
    // @desc Verify email to create account
    // @access Private
    async verifyEmail(req, res) {
        const { code } = req.body

        try {
            const user = await User.findOne({
                where: {
                    user_id: req.user_id,
                    verification_code: code,
                    verification_code_expires_at: {
                        [Op.gt]: Date.now()
                    }
                }
            })

            if (!user) {
                return res.status(400).json({ success: false, message: 'Invalid or expired code' })
            }

            // update db
            await User.update(
                {
                    is_verified: true,
                    verification_code: null,
                    verification_code_expires_at: null
                },
                {
                    where: { user_id: user.user_id }
                }
            )

            res.status(200).json({ success: true, message: 'Email verified successfully' })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in verifyEmail: ${error.message}`
            })
        }
    }

    // @route [POST] /auth/login
    // @desc Log in to play chess
    // @access Public
    async login(req, res) {
        const { username, password } = req.body

        try {
            if (!username || !password) {
                throw new Error('Some fields are missing')
            }

            // check username 
            const user = await User.findOne({
                where: {
                    username
                }
            })
            if (!user) {
                return res.status(400).json({ success: false, message: 'Username doesn\'t exist' })
            }

            // check password
            const isPasswordValid = await bcryptjs.compare(password, user.password)
            if (!isPasswordValid) {
                return res.status(400).json({ success: false, message: 'Your password is invalid' })
            }

            const { accessToken, refreshToken } = await issueTokens(user)

            return res.status(200).json({
                success: true,
                message: 'Logged in successfully',
                accessToken,
                refreshToken,
                user: {
                    user_id: user.user_id,
                    username: user.username,
                    role: user.role
                }
            })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in login: ${error.message}`
            })
        }
    }

    // @route [POST] /auth/refresh
    // @desc generate new access-token when expired
    // @access Private
    async refreshToken(req, res) {
        try {
            // get access-token from header
            const accessTokenFromHeader = req.headers['authorization']?.split(' ')[1]
            if (!accessTokenFromHeader) {
                return res.status(400).json({ success: false, message: 'Access token is missing' })
            }

            // get refresh-token from body
            const refreshTokenFromBody = req.body.refreshToken
            if (!refreshTokenFromBody) {
                return res.status(400).json({ success: false, message: 'Refresh token is missing' })
            }

            const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET
            const accessTokenLife = process.env.ACCESS_TOKEN_LIFE

            // decode access-token
            const decoded = await decodeToken(accessTokenFromHeader, accessTokenSecret)
            if (!decoded) {
                return res.status(400).json({ success: false, message: 'Invalid access token' })
            }

            // if access-token valid
            const user_id = decoded.payload.user_id

            const user = await User.findByPk(user_id)
            if (!user) {
                return res.status(400).json({ success: false, message: 'User does not exist' })
            }

            // refresh-token req vs database
            if (refreshTokenFromBody !== user.refresh_token) {
                return res.status(400).json({ success: false, message: 'Invalid refresh token' })
            }

            // create new access-token (if refresh-token valid)
            const dataForAccessToken = { user_id }
            const accessToken = await generateToken(
                dataForAccessToken,
                accessTokenSecret,
                accessTokenLife,
            )
            if (!accessToken) {
                return res.status(400).json({ success: false, message: 'Failed to create access token, please try again' })
            }

            return res.status(200).json({ accessToken })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in refreshToken: ${error.message}`
            })
        }
    }

    // @route [POST] /auth/logout
    // @desc Log out account
    // @access Private
    logout(req, res) {
        return res.status(200).json({ success: true, message: 'Logged out successfully' })
    }

    // @route [POST] /auth/forgot-password
    // @desc Send reset password link to email
    // @access Public
    async forgotPassword(req, res) {
        const { email } = req.body

        try {
            const user = await User.findOne({ where: { email } })
            if (!user) {
                return res.status(400).json({ success: false, message: 'User not found' })
            }

            // generate reset token
            const resetToken = crypto.randomBytes(20).toString('hex')
            const resetTokenExpiresAt = Date.now() + 15 * 60 * 1000 // 15 minutes

            // create record 
            await Passwordreset.create({
                user_id: user.user_id,
                reset_password_token: resetToken,
                reset_password_expires_at: resetTokenExpiresAt,
            })

            // send email
            await sendPasswordResetEmail(user.email, `${process.env.VITE_URL}/reset-password/${resetToken}`)

            return res.status(200).json({ success: true, message: 'Password reset link sent to your email' })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in forgotPassword: ${error.message}`
            })
        }
    }

    // @route [POST] /auth/reset-password/:token
    // @desc reset old password, create new one 
    // @access Public
    async resetPassword(req, res) {
        const { token } = req.params
        const { password } = req.body

        try {
            // check token
            const resetRequest = await Passwordreset.findOne({
                where: {
                    reset_password_token: token,
                    reset_password_expires_at: {
                        [Op.gt]: Date.now()
                    }
                }
            })
            if (!resetRequest) {
                return res.status(400).json({ success: false, message: 'Invalid or expired token' })
            }

            // hash new password
            const hashedPassword = await bcryptjs.hash(password, 12)

            // udpate new password
            await User.update(
                { password: hashedPassword },
                { where: { user_id: resetRequest.user_id } }
            )

            resetRequest.reset_password_token = null
            resetRequest.reset_password_expires_at = null
            await resetRequest.save()

            return res.status(200).json({ success: true, message: 'Password reset successfully' })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in resetPassword: ${error.message}`
            })
        }
    }
}

module.exports = new AuthController()
