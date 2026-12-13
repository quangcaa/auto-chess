const test = require('node:test')
const assert = require('node:assert/strict')
const sqlite = process.getBuiltinModule?.('node:sqlite')

// Substitute only the model operations exercised by these controller tests.
const models = { sequelize: { QueryTypes: { SELECT: 'SELECT' } }, Notification: {}, Topic: {}, Post: {}, Forum: {} }
const registry = require.resolve('../db/models')
models.User = {}
models.Profile = {}
require.cache[registry] = { loaded: true, exports: models }
const auth = require('../controllers/AuthController')
const inbox = require('../controllers/InboxController')
const notifications = require('../controllers/NotificationController')
const forum = require('../controllers/ForumController')
delete require.cache[registry]

function response() {
    return {
        status(code) { this.code = code; return this },
        json(body) { return body }
    }
}

test('registration stores the profile and refresh token atomically and login reuses the session', async () => {
    Object.assign(process.env, {
        ACCESS_TOKEN_SECRET: 'test-access', REFRESH_TOKEN_SECRET: 'test-refresh',
        ACCESS_TOKEN_LIFE: '5m', REFRESH_TOKEN_LIFE: '1d',
    })
    const transaction = {}
    const body = { username: 'player', email: 'player@example.test', password: 'test-password' }
    let saved
    let profile
    models.sequelize.transaction = run => run(transaction)
    models.User.findOne = () => saved
    models.User.create = (fields, options) => {
        assert.equal(options.transaction, transaction)
        saved = { ...fields, user_id: 9, role: 'user', toJSON: () => ({ ...saved }) }
        return saved
    }
    models.Profile.create = (fields, options) => {
        assert.equal(options.transaction, transaction)
        profile = fields
    }
    models.User.update = (fields, options) => {
        assert.equal(options.transaction, transaction)
        Object.assign(saved, fields)
    }
    const registered = await auth.register({ body }, response())
    assert.equal(registered.success, true)
    assert.deepEqual(profile, { user_id: 9 })
    assert.equal(registered.user.password, undefined)
    assert.equal(registered.user.refresh_token, undefined)
    assert.equal(registered.refreshToken, saved.refresh_token)
    const login = await auth.login({ body }, response())
    assert.equal(login.success, true)
    assert.equal(login.refreshToken, registered.refreshToken)
})

function createDatabase(t) {
    const db = new sqlite.DatabaseSync(':memory:')
    t.after(() => db.close())
    db.exec(`
        CREATE TABLE users(user_id INTEGER PRIMARY KEY, username TEXT, online INTEGER);
        INSERT INTO users VALUES (1, 'me', 1), (2, 'Alice', 0), (3, 'Bob', 1);
    `)
    models.sequelize.query = (sql, { replacements }) =>
        db.prepare(sql).all(...(Array.isArray(replacements) ? replacements : [replacements]))
    return db
}

const sqlOptions = { skip: sqlite ? false : 'SQL tests require node:sqlite' }

test('inbox picks the latest direct message for each peer, breaking ties by id', sqlOptions, async t => {
    const db = createDatabase(t)
    db.exec(`
        CREATE TABLE chats(chat_id INTEGER PRIMARY KEY, sender_id, receiver_id, game_id, time, message);
        INSERT INTO chats VALUES
            (1, 1, 2, NULL, 100, 'first'),
            (2, 2, 1, NULL, 100, 'reply'),
            (3, 1, 3, NULL, 100, 'hello'),
            (4, 3, 2, NULL, 100, 'unrelated'),
            (5, 2, 1, 'game', 101, 'in game'),
            (6, 1, 2, NULL, 99, 'older');
    `)
    const { data } = await inbox.getAllInbox({ user_id: 1 }, response())
    assert.deepEqual(data.map(row => [row.user_name, row.last_message]), [
        ['Bob', 'hello'], ['Alice', 'reply']
    ])
})

test('notification sources are scoped by type, including deleted sources', sqlOptions, async t => {
    const db = createDatabase(t)
    db.exec(`
        CREATE TABLE topics(topic_id INTEGER PRIMARY KEY, subject);
        INSERT INTO topics VALUES (2, 'Openings');
        CREATE TABLE notifications(notification_id INTEGER PRIMARY KEY, user_id, type, source_id, is_read, created_at);
        INSERT INTO notifications VALUES
            (1, 1, 'follow', 2, 0, 100),
            (2, 1, 'forum', 2, 1, 100),
            (3, 1, 'inbox', 99, 0, 101),
            (4, 2, 'forum', 2, 0, 102);
    `)
    const { data } = await notifications.getAllNotification({ user_id: 1 }, response())
    assert.deepEqual(data.map(row => [row.username, row.subject, row.is_read]), [
        [null, undefined, false],
        [undefined, 'Openings', true],
        ['Alice', undefined, false]
    ])
})

test('marking a notification read scopes the update to its owner', async () => {
    let filter
    models.Notification.update = (_, { where }) => {
        filter = where
        return [0]
    }
    const res = response()
    await notifications.markReadSpecificNotification({ user_id: 4, params: { notification_id: '7' } }, res)
    assert.deepEqual(filter, { user_id: 4, notification_id: '7' })
    assert.equal(res.code, 404)
})

test('a topic and its opening post share one transaction', async () => {
    const transaction = {}
    models.sequelize.transaction = run => run(transaction)
    models.Forum.findByPk = () => ({ category_id: 'GA' })
    models.Topic.create = (_, options) => {
        assert.equal(options.transaction, transaction)
        return { topic_id: 42 }
    }
    models.Post.create = (post, options) => {
        assert.equal(options.transaction, transaction)
        return post
    }
    const result = await forum.createTopic({
        user_id: 1, params: { category_id: 'GA' }, body: { subject: 'Game', message: 'Hi' }
    }, response())
    assert.deepEqual(result.post, { user_id: 1, topic_id: 42, content: 'Hi' })
})
