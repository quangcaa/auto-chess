const { Game } = require('./Game')
const { randomBytes } = require('node:crypto')
const gameId = () => randomBytes(9).toString('base64url')
const {
    CREATE_GAME, JOIN_GAME, START_NOW, MOVE, LEAVE_GAME, GAME_OVER,
    SEND_MESSAGE, RECEIVE_MESSAGE, JOIN_QUICK_PAIRING, CANCEL_QUICK_PAIRING,
    PAIRED, CANCEL_PAIRED,
} = require('./message')

const spectatorRoom = id => 'spectators:' + id

function validClock(clock) {
    const base = Number(clock?.base_time)
    const increment = Number(clock?.increment_by_turn)
    return Number.isInteger(base) && base >= 1 && base <= 60 &&
        Number.isInteger(increment) && increment >= 0 && increment <= 60 &&
        ['Bullet', 'Blitz', 'Rapid', 'Classical'].includes(clock?.name)
}

class GameManager {
    constructor(db) {
        this.db = db
        this.games = new Map()
        this.waitingByClock = new Map()
        this.clockByUser = new Map()
    }

    sendLobby(target) {
        target.emit('update_lobby', Array.from(this.games.values(), game => game.lobbyEntry()))
    }

    handleEvent(socket, io) {
        const userId = socket.user_id
        socket.on(CREATE_GAME, (clock, reply = () => {}) => {
            if (!validClock(clock)) return reply({ success: false, message: 'Invalid clock' })
            const white = clock.side === 'random' ? Math.random() < 0.5 : clock.side !== 'black'
            const id = gameId()
            const game = new Game(white ? userId : null, white ? null : userId, id, clock, this.db)
            game.owner = socket.id
            this.games.set(id, game)
            socket.join(id)
            this.sendLobby(io)
            reply({ success: true, game_id: id })
        })

        socket.on(JOIN_GAME, async (id, reply = () => {}) => {
            const game = this.games.get(id)
            if (!game) return reply({ success: false, message: 'Game not found' })
            if (game.hasPlayer(userId)) return reply({ success: false, message: 'You cannot join your own game' })
            if (game.player1 && game.player2) return reply({ success: false, message: 'Game is already full' })

            const seat = game.player1 ? 'player2' : 'player1'
            game[seat] = userId
            try {
                await game.createGameInDb()
            } catch (error) {
                game[seat] = null
                console.error('Failed to create game', error)
                return reply({ success: false, message: 'Could not start game' })
            }
            socket.join(id)
            this.start(game, io, START_NOW)
            reply({ success: true })
        })

        socket.on(JOIN_QUICK_PAIRING, clock => this.pair(socket, clock, io))
        socket.on(CANCEL_QUICK_PAIRING, () => {
            this.cancelPairing(socket)
            socket.emit(CANCEL_PAIRED)
        })
        socket.on('disconnect', () => {
            this.cancelPairing(socket)
            let changed = false
            for (const [id, game] of this.games) {
                if (game.owner === socket.id && (!game.player1 || !game.player2)) {
                    this.games.delete(id)
                    changed = true
                }
            }
            if (changed) this.sendLobby(io)
        })

        socket.on(MOVE, (data, reply = () => {}) => {
            const game = this.games.get(data?.game_id)
            if (!game?.lastMoveTime) return reply({ success: false, message: 'Game not found' })
            const now = Date.now()
            return game.enqueue(async () => {
                if (game.result) return reply({ success: false, message: 'Game over' })
                const { success, played, message } = await game.makeMove(userId, data.move, now)
                if (success) {
                    io.to(game.game_id).emit('time_update', {
                        whiteTime: game.playerTimes.w, blackTime: game.playerTimes.b,
                    })
                    socket.to(game.game_id).emit(MOVE, played)
                    io.to(spectatorRoom(game.game_id)).emit('game_state_update', { fen: played.after })
                }
                reply(success ? { success } : { success, message })
                if (game.result) this.finish(game, io)
                else if (success) this.scheduleTimeout(game, io)
            }).catch(error => {
                console.error('Failed to save move', error)
                reply({ success: false, message: 'Could not save move' })
            })
        })

        socket.on('sync_game', (id, reply = () => {}) => {
            const game = this.games.get(id)
            if (!game?.lastMoveTime || !game.hasPlayer(userId)) return reply(null)
            return game.enqueue(() => {
                if (game.result) return reply(null)
                socket.join(id)
                const times = { ...game.playerTimes }
                times[game.board.turn()] = Math.max(0, game.remainingTime(Date.now()))
                reply({
                    fen: game.board.fen(),
                    moves: game.board.history(),
                    clock: { whiteTime: times.w, blackTime: times.b },
                })
            })
        })

        socket.on(SEND_MESSAGE, data => {
            const game = this.games.get(data?.game_id)
            const content = data?.message?.content
            if (!game?.hasPlayer(userId) || typeof content !== 'string' || !content.trim()) return
            io.to(game.game_id).emit(RECEIVE_MESSAGE, {
                content, sender: socket.username, timestamp: new Date(),
            })
        })

        socket.on(LEAVE_GAME, id => {
            const game = this.games.get(id)
            if (!game?.lastMoveTime || !game.hasPlayer(userId)) return
            return game.enqueue(async () => {
                if (game.result) return
                await game.exitGame(userId)
                this.finish(game, io)
            }).catch(error => console.error('Failed to end game', error))
        })

        socket.on('join_spectator', (id, reply = () => {}) => {
            const game = this.games.get(id)
            if (!game?.lastMoveTime) return reply({ success: false, message: 'Game not found' })
            return game.enqueue(() => {
                if (game.result) return reply({ success: false, message: 'Game over' })
                socket.join(spectatorRoom(id))
                socket.emit('game_state', { fen: game.board.fen() })
                reply({ success: true })
            })
        })
        socket.on('leave_room', id => socket.leave(spectatorRoom(id)))
        socket.on('request_lobby', () => this.sendLobby(socket))
    }

    cancelPairing(socket) {
        const key = this.clockByUser.get(socket.user_id)
        if (this.waitingByClock.get(key)?.id !== socket.id) return
        this.waitingByClock.delete(key)
        this.clockByUser.delete(socket.user_id)
    }

    async pair(socket, clock, io) {
        if (!validClock(clock)) return socket.emit(CANCEL_PAIRED)
        if (this.clockByUser.has(socket.user_id)) return
        const key = Number(clock.base_time) + '+' + Number(clock.increment_by_turn)
        const opponent = this.waitingByClock.get(key)
        if (!opponent) {
            this.waitingByClock.set(key, socket)
            this.clockByUser.set(socket.user_id, key)
            return
        }

        this.cancelPairing(opponent)
        const id = gameId()
        const game = new Game(opponent.user_id, socket.user_id, id, clock, this.db)
        try {
            await game.createGameInDb()
        } catch (error) {
            console.error('Failed to pair players', error)
            opponent.emit(CANCEL_PAIRED)
            socket.emit(CANCEL_PAIRED)
            return
        }
        this.games.set(id, game)
        opponent.join(id)
        socket.join(id)
        this.start(game, io, PAIRED)
    }

    async acceptChallenge(challenge, io, connectedUsers) {
        const sender = io.sockets.sockets.get(connectedUsers.get(challenge.sender_id))
        const receiver = io.sockets.sockets.get(connectedUsers.get(challenge.receiver_id))
        if (!sender || !receiver) throw new Error('Both players must be online')

        // Invitations currently carry no clock settings.
        const clock = { name: 'Blitz', base_time: 5, increment_by_turn: 0 }
        const game = new Game(sender.user_id, receiver.user_id, gameId(), clock, this.db)
        await game.createGameInDb(async transaction => {
            const [changed] = await this.db.Challenge.update(
                { status: 'accepted', game_id: game.game_id },
                { where: { challenge_id: challenge.challenge_id, status: 'pending' }, transaction }
            )
            if (!changed) throw new Error('Challenge already processed')
        })
        this.games.set(game.game_id, game)
        for (const player of [sender, receiver]) {
            this.cancelPairing(player)
            player.join(game.game_id)
        }
        this.start(game, io, START_NOW)
        sender.emit('challengeAccepted', { game_id: game.game_id })
        return game.game_id
    }

    start(game, io, event) {
        this.scheduleTimeout(game, io)
        io.to(game.game_id).emit(event, game.game_id)
        this.sendLobby(io)
    }

    scheduleTimeout(game, io, retryDelay = 0) {
        clearTimeout(game.timer)
        const delay = Math.max(retryDelay, game.remainingTime(Date.now()))
        game.timer = setTimeout(() => {
            game.enqueue(async () => {
                if (game.result) return
                if (game.remainingTime(Date.now()) > 0) return this.scheduleTimeout(game, io)
                await game.timeout()
                this.finish(game, io)
            }).catch(error => {
                console.error('Failed to save timeout', error)
                this.scheduleTimeout(game, io, 5000)
            })
        }, delay)
        game.timer.unref()
    }

    finish(game, io) {
        clearTimeout(game.timer)
        this.games.delete(game.game_id)
        io.to(game.game_id).emit(GAME_OVER, game.reason + ' • ' + game.result)
        io.in(game.game_id).socketsLeave(game.game_id)
        io.in(spectatorRoom(game.game_id)).socketsLeave(spectatorRoom(game.game_id))
        this.sendLobby(io)
    }
}

module.exports = { GameManager }
