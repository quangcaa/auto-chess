const test = require('node:test')
const assert = require('node:assert/strict')
const { Game } = require('../socket/Game')
const { GameManager } = require('../socket/GameManager')
const isAdmin = require('../middlewares/isAdmin')

const clock = { name: 'Blitz', base_time: '3', increment_by_turn: '2' }

function database() {
    const moves = []
    const updates = []
    return {
        moves, updates,
        sequelize: { transaction: run => run({}) },
        Move: { create: move => moves.push(move) },
        Game: { create() {}, update: state => updates.push(state) },
        TimeControl: { create() {} },
    }
}

test('moves charge the actual elapsed time and only award increments for legal moves', async () => {
    const db = database()
    const game = new Game(1, 2, 'id', clock, db)
    game.lastMoveTime = 100
    assert.equal((await game.makeMove(2, 'e4', 200)).success, false)
    assert.equal((await game.makeMove(1, 'e5', 300)).success, false)
    assert.equal((await game.makeMove(1, 'e4', 3100)).success, true)
    assert.equal(db.moves.length, 1)
    assert.equal(db.moves[0].time_taken, 3000)
    assert.equal(db.updates[0].status, 'IN_PROGRESS')
    assert.deepEqual(game.playerTimes, { w: 179000, b: 180000 })
})

test('failed transaction restores board and allows queued retry', async () => {
    const db = database()
    const game = new Game(1, 2, 'id', clock, db)
    game.lastMoveTime = 100
    const original = game.board.fen()
    db.Game.update = () => { throw new Error('write failed') }
    const first = game.enqueue(() => game.makeMove(1, 'e4', 400))
    const retry = game.enqueue(() => {
        assert.equal(game.board.fen(), original)
        assert.equal(game.moveCount, 0)
        assert.equal(game.lastMoveTime, 100)
        db.Game.update = () => {}
        return game.makeMove(1, 'd4', 500)
    })
    await assert.rejects(first, /write failed/)
    assert.equal((await retry).success, true)
    assert.equal(game.moveCount, 1)
})

test('a move at the deadline loses on time without altering the board', async () => {
    const game = new Game(1, 2, 'id', clock, database())
    game.lastMoveTime = 100
    assert.equal((await game.makeMove(1, 'e4', 180100)).success, false)
    assert.equal(game.result, 'Black is victorious')
    assert.equal(game.board.turn(), 'w')
})

test('repetition ends the game as a draw', async () => {
    const game = new Game(1, 2, 'id', clock, database())
    game.lastMoveTime = 100
    const cycle = ['Nf3', 'Nf6', 'Ng1', 'Ng8']
    for (const [i, san] of [...cycle, ...cycle].entries()) {
        await game.makeMove(i % 2 + 1, san, 101 + i)
    }
    assert.equal(game.status, 'FINISHED')
    assert.equal(game.result, 'Draw')
})

test('pairing deduplicates by user and cancels only the queued socket', async () => {
    const manager = new GameManager(database())
    const socket = { user_id: 1, id: 'a' }
    const other = { user_id: 1, id: 'b' }
    await manager.pair(socket, clock)
    await manager.pair(other, { ...clock, base_time: 5 })
    manager.cancelPairing(other)
    assert.equal(manager.waitingByClock.size, 1)
    manager.cancelPairing(socket)
    assert.equal(manager.waitingByClock.size, 0)
    assert.equal(manager.clockByUser.size, 0)
})

test('admin routes reject ordinary users', () => {
    const res = { status(code) { this.code = code; return this }, json() {} }
    isAdmin({ role: 'user' }, res, assert.fail)
    assert.equal(res.code, 403)
    let allowed = false
    isAdmin({ role: 'admin' }, res, () => { allowed = true })
    assert.equal(allowed, true)
})

test('a challenge starts only once and shares the game transaction', async t => {
    const db = database()
    const transaction = {}
    db.sequelize.transaction = run => run(transaction)
    let pending = true
    db.Challenge = {
        update(state, options) {
            assert.equal(options.transaction, transaction)
            assert.equal(options.where.status, 'pending')
            assert.equal(state.status, 'accepted')
            if (!pending) return [0]
            pending = false
            return [1]
        }
    }
    const manager = new GameManager(db)
    const sockets = new Map([1, 2].map(user_id => [user_id, {
        id: String(user_id), user_id, join() {}, emit() {},
    }]))
    const io = { sockets: { sockets }, to() { return this }, emit() {} }
    const users = new Map([[1, 1], [2, 2]])
    const challenge = { sender_id: 1, receiver_id: 2, challenge_id: 3 }
    const id = await manager.acceptChallenge(challenge, io, users)
    t.after(() => clearTimeout(manager.games.get(id).timer))
    assert.equal(manager.games.get(id).baseTime, 300000)
    await assert.rejects(manager.acceptChallenge(challenge, io, users), /already processed/)
    assert.equal(manager.games.size, 1)
})
