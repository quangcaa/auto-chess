const { Server } = require('socket.io')
const { GameManager } = require('./GameManager')
const db = require('../db/models')
const { verifyToken } = require('../utils/authen')

let io
const connectedUsers = new Map()
const gameManager = new GameManager(db)

const initSocket = httpServer => {
    io = new Server(httpServer, {
        connectionStateRecovery: { skipMiddlewares: false },
        cors: { origin: '*' },
    })

    io.use(async (socket, next) => {
        const token = socket.handshake.auth?.accessToken
        const verified = token && await verifyToken(token, process.env.ACCESS_TOKEN_SECRET)
        const user_id = verified?.payload?.user_id
        if (!user_id) return next(new Error('Invalid access token'))

        try {
            const user = await db.User.findByPk(user_id, { attributes: ['user_id', 'username'] })
            if (!user) return next(new Error('User not found'))
            socket.user_id = user.user_id
            socket.username = user.username
            await db.User.update({ online: true }, { where: { user_id } })
            next()
        } catch (error) {
            console.error('Socket authentication failed', error)
            next(new Error('Unable to connect'))
        }
    })

    io.on('connection', socket => {
        const user_id = socket.user_id
        connectedUsers.set(user_id, socket.id)
        io.emit('user_online', { user_id })

        socket.join('inbox:' + user_id)
        gameManager.handleEvent(socket, io)
        socket.on('disconnect', async () => {
            if (connectedUsers.get(user_id) !== socket.id) return
            const other = Array.from(io.sockets.sockets.values()).find(s => s.user_id === user_id)
            if (other) {
                connectedUsers.set(user_id, other.id)
                return
            }
            connectedUsers.delete(user_id)
            io.emit('user_offline', { user_id })
            try {
                await db.User.update({ online: false }, { where: { user_id } })
            } catch (error) {
                console.error('Failed to update online status', error)
            }
        })
    })
}

const getIO = () => {
    if (!io) throw new Error('Socket not initialized')
    return io
}

const getConnectedUsers = () => connectedUsers

module.exports = { gameManager, initSocket, getIO, getConnectedUsers }
