const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { createServer } = require('node:http')
const { io } = require('socket.io-client')
const { generateToken } = require('../utils/authen')

test('authenticated sockets pair, spectate and finish a game', { timeout: 8000 }, async t => {
    const updates = []
    const registry = require.resolve('../db/models')
    require.cache[registry] = { loaded: true, exports: {
        User: { findByPk: user_id => ({ user_id, username: 'player' + user_id }), update() {} },
        Game: { create() {}, update: state => updates.push(state) },
        Move: { create() {} },
        TimeControl: { create() {} },
        sequelize: { transaction: run => run({}) },
    } }
    const { initSocket, getIO } = require('../socket/socket.be')
    delete require.cache[registry]
    process.env.ACCESS_TOKEN_SECRET = 'test-only'
    const server = createServer()
    initSocket(server)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(() => getIO().close())
    const url = 'http://127.0.0.1:' + server.address().port

    async function connect(user_id) {
        const accessToken = user_id && await generateToken({ user_id }, process.env.ACCESS_TOKEN_SECRET, '5m')
        const client = io(url, { auth: { accessToken }, transports: ['websocket'], reconnection: false })
        t.after(() => client.disconnect())
        await once(client, user_id ? 'connect' : 'connect_error')
        return client
    }

    assert.equal((await connect(null)).connected, false)
    const white = await connect(1)
    const black = await connect(2)
    const viewer = await connect(3)
    const clock = { name: 'Bullet', base_time: '1', increment_by_turn: '0' }
    const pairing = once(white, 'paired')
    const paired = once(black, 'paired')
    white.emit('join_quick_pairing', clock)
    // Wait for a round trip so White is first in the queue.
    const lobby = once(white, 'update_lobby')
    white.emit('request_lobby')
    await lobby
    black.emit('join_quick_pairing', clock)
    const [game_id] = await pairing
    assert.equal((await paired)[0], game_id)

    const joined = await viewer.emitWithAck('join_spectator', game_id)
    assert.equal(joined.success, true)
    assert.equal(await viewer.emitWithAck('sync_game', game_id), null)
    const snapshot = await white.emitWithAck('sync_game', game_id)
    assert.deepEqual(snapshot.moves, [])
    assert.ok(snapshot.clock.whiteTime <= 60000)
    assert.equal(snapshot.clock.blackTime, 60000)
    viewer.emit('leave_game', game_id)
    const invalid = await black.emitWithAck('move', { game_id, move: 'e5' })
    assert.equal(invalid.success, false)
    const end = once(white, 'game_over')
    for (const [client, move] of [[white, 'f3'], [black, 'e5'], [white, 'g4'], [black, 'Qh4#']]) {
        const state = once(viewer, 'game_state_update')
        assert.equal((await client.emitWithAck('move', { game_id, move })).success, true)
        const [position] = await state
        assert.equal(position.fen, updates.at(-1).fen)
    }
    assert.equal((await end)[0], 'Checkmate • Black is victorious')
    assert.equal(updates.length, 4)
    assert.equal(updates.at(-1).status, 'FINISHED')
    const finalLobby = once(white, 'update_lobby')
    white.emit('request_lobby')
    assert.deepEqual((await finalLobby)[0], [])
})
