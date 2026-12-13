const { Chess } = require('chess.js')
const { BLACK_WINS, WHITE_WINS, CHECKMATE, DRAW } = require('./message')

class Game {
    constructor(player1, player2, game_id, timeControl, db) {
        this.game_id = game_id
        this.player1 = player1
        this.player2 = player2
        this.db = db
        this.board = new Chess()
        this.moveCount = 0
        this.timeControlName = timeControl.name
        this.baseTime = timeControl.base_time * 60000
        this.increment = timeControl.increment_by_turn * 1000
        this.playerTimes = { w: this.baseTime, b: this.baseTime }
        this.status = 'PENDING'
        this.pending = Promise.resolve()
    }

    // Serialize moves, resignations and timeout checks for this game only.
    enqueue(action) {
        const task = this.pending.then(action)
        this.pending = task.catch(() => {})
        return task
    }

    hasPlayer(id) {
        return id === this.player1 || id === this.player2
    }

    lobbyEntry() {
        const { game_id, player1, player2, timeControlName, baseTime, increment } = this
        return { game_id, player1, player2, timeControlName, baseTime, increment }
    }

    async createGameInDb(onCreate) {
        const { sequelize, Game, TimeControl } = this.db
        await sequelize.transaction(async transaction => {
            await Game.create({
                game_id: this.game_id,
                white_player_id: this.player1,
                black_player_id: this.player2,
                status: this.status,
                fen: this.board.fen(),
            }, { transaction })
            await TimeControl.create({
                game_id: this.game_id,
                time_control_name: this.timeControlName,
                base_time: this.baseTime,
                increment_by_turn: this.increment,
            }, { transaction })
            if (onCreate) await onCreate(transaction)
        })
        this.lastMoveTime = Date.now()
    }

    remainingTime(now) {
        return this.playerTimes[this.board.turn()] - (now - this.lastMoveTime)
    }

    async makeMove(userId, move, now) {
        const color = this.board.turn()
        const player = color === 'w' ? this.player1 : this.player2
        if (userId !== player) return { success: false, message: 'Not your turn' }

        const remaining = this.remainingTime(now)
        if (remaining <= 0) {
            await this.timeout()
            return { success: false, message: 'Time out' }
        }

        let played
        try {
            played = this.board.move(move)
        } catch {
            return { success: false, message: 'Invalid move' }
        }

        const { sequelize, Game, Move } = this.db
        try {
            const state = { fen: played.after, pgn: this.board.pgn(), status: 'IN_PROGRESS' }
            if (this.board.isCheckmate()) {
                state.status = 'FINISHED'
                state.reason = CHECKMATE
                state.result = color === 'w' ? WHITE_WINS : BLACK_WINS
            } else if (this.board.isDraw()) {
                state.status = 'FINISHED'
                state.reason = 'Game over'
                state.result = DRAW
            }

            await sequelize.transaction(async transaction => {
                await Move.create({
                    game_id: this.game_id,
                    from: played.from,
                    to: played.to,
                    before: played.before,
                    after: played.after,
                    move_number: this.moveCount + 1,
                    san: played.san,
                    time_taken: now - this.lastMoveTime,
                    created_at: new Date(now),
                }, { transaction })
                await Game.update(state, { where: { game_id: this.game_id }, transaction })
            })
            this.status = state.status
            this.result = state.result
            this.reason = state.reason
        } catch (error) {
            this.board.undo()
            throw error
        }

        this.moveCount++
        this.playerTimes[color] = remaining + this.increment
        this.lastMoveTime = now
        return { success: true, played }
    }

    timeout() {
        const white = this.board.turn() === 'w'
        return this.endGame('FINISHED', white ? 'White time out' : 'Black time out', white ? BLACK_WINS : WHITE_WINS)
    }

    exitGame(userId) {
        const white = userId === this.player1
        return this.endGame('ABANDONED', white ? 'White exit' : 'Black exit', white ? BLACK_WINS : WHITE_WINS)
    }

    async endGame(status, reason, result) {
        await this.db.Game.update({ status, reason, result }, { where: { game_id: this.game_id } })
        this.status = status
        this.reason = reason
        this.result = result
    }
}

module.exports = { Game }
