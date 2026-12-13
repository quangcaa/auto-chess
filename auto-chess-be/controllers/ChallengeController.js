const { Challenge } = require('../db/models')
const { gameManager, getIO, getConnectedUsers } = require('../socket/socket.be')

class ChallengeController {
    // @route [GET] /challenge/
    // @desc get all challenges
    // @access Private
    async getAllChallenge(req, res) {
        const my_id = req.user_id

        try {
            const challenges = await Challenge.findAll({
                where: {
                    receiver_id: my_id
                },
                order: [['created_at', 'DESC']]
            })

            return res.status(200).json({ success: true, data: challenges })
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: `Error in getAllChallenge: ${error.message}`
            })
        }
    }

    // @route [POST] /challenge/accept/:challenge_id
    // @desc accept a challenge
    // @access Private
    async acceptChallenge(req, res) {
        const { challenge_id } = req.params
        const receiver_id = req.user_id

        try {
            const challenge = await Challenge.findOne({ where: { challenge_id, receiver_id, status: 'pending' } })
            if (!challenge) {
                return res.status(400).json({ success: false, message: 'Challenge not found or already processed' })
            }

            const game_id = await gameManager.acceptChallenge(challenge, getIO(), getConnectedUsers())
            return res.status(200).json({ success: true, game_id })
        } catch (error) {
            return res.status(400).json({ success: false, message: `Error in acceptChallenge: ${error.message}` })
        }
    }

    // @route [POST] /challenge/decline/:challenge_id
    // @desc decline a challenge
    // @access Private
    async declineChallenge(req, res) {
        const { challenge_id } = req.params
        const receiver_id = req.user_id

        try {
            const challenge = await Challenge.findOne({ where: { challenge_id, receiver_id, status: 'pending' } })
            if (!challenge) {
                return res.status(400).json({ success: false, message: 'Challenge not found or already processed' })
            }

            const [changed] = await Challenge.update(
                { status: 'declined' },
                { where: { challenge_id, receiver_id, status: 'pending' } }
            )
            if (!changed) return res.status(409).json({ success: false, message: 'Challenge already processed' })

            // notify challenger via socket
            const io = getIO()
            const connected_users = getConnectedUsers()
            const challenger_socket_id = connected_users.get(challenge.sender_id)
            if (challenger_socket_id) {
                io.to(challenger_socket_id).emit('challengeDeclined', { challenge_id: challenge.challenge_id })
            }

            return res.status(200).json({ success: true })
        } catch (error) {
            return res.status(400).json({ success: false, message: `Error in declineChallenge: ${error.message}` })
        }
    }
}

module.exports = new ChallengeController()