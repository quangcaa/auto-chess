const assert = require('node:assert/strict')

const password = 'ChessExample42!'
const pairing = page => page.getByRole('button', { name: '5+0 Blitz' })

async function register(page, username) {
    await page.goto('/register')
    await page.locator('#username').fill(username)
    await page.locator('#email').fill(username + '@example.com')
    await page.locator('#password').fill(password)
    await page.locator('#confirmPassword').fill(password)
    if (username === 'testwhite') {
        await page.locator('#username').fill('short')
        await page.locator('button[type=submit]').click()
        await page.getByText('Username must be 8-30 characters').waitFor()
        await page.locator('#username').fill(username)
    }
    await page.locator('button[type=submit]').click()
    await pairing(page).waitFor()
}

async function play(first, second, db) {
    await pairing(first).click()
    await first.getByText('Cancel', { exact: true }).waitFor()
    await pairing(second).click()
    for (const page of [first, second]) {
        await page.waitForURL('**/game/*')
        await page.locator('[data-square="e2"]').waitFor()
    }
    assert.equal(first.url(), second.url())
    const id = first.url().split('/').at(-1)
    const [[game]] = await db.execute(
        'SELECT username FROM games JOIN users ON white_player_id=user_id WHERE game_id=?', [id])
    const [white, black] = game.username === 'testwhite' ? [first, second] : [second, first]
    const chat = white.getByPlaceholder('Send message...')
    await chat.fill('Good luck!')
    await chat.press('Enter')
    await black.getByText('Good luck!', { exact: true }).waitFor()

    for (const [page, from, to, san] of [
        [white, 'f2', 'f3', 'f3'], [black, 'e7', 'e5', 'e5'],
        [white, 'g2', 'g4', 'g4'], [black, 'd8', 'h4', 'Qh4#'],
    ]) {
        await page.locator('[data-square="' + from + '"]').click()
        await page.locator('[data-square="' + to + '"]').click()
        for (const player of [white, black]) {
            await player.getByRole('cell', { name: san, exact: true }).waitFor()
        }
    }
    const result = 'Checkmate • Black is victorious'
    for (const page of [white, black]) await page.getByText(result).first().waitFor()
    await white.reload()
    await white.getByText(result).waitFor()
    await white.getByRole('cell', { name: 'Qh4#' }).waitFor()
    const [rows] = await db.execute('SELECT san FROM moves WHERE game_id=? ORDER BY move_number', [id])
    assert.deepEqual(rows.map(row => row.san), ['f3', 'e5', 'g4', 'Qh4#'])
    console.log('PASS pairing, chat, checkmate, persisted replay')
}

async function community(first, second, db) {
    await first.goto('/inbox/testblack')
    await second.goto('/inbox/testwhite')
    const message = 'Ready for another round?'
    const input = first.getByPlaceholder('Type a message...')
    await second.getByPlaceholder('Type a message...').waitFor()
    await input.fill(message)
    await input.press('Enter')
    const bubble = page => page.locator('p.break-words').filter({ hasText: message })
    await bubble(second).waitFor()
    await bubble(first).waitFor()
    await second.reload()
    await bubble(second).waitFor()
    const [[row]] = await db.query('SELECT COUNT(*) AS total FROM chats WHERE message=?', [message])
    assert.equal(row.total, 1)
    console.log('PASS direct messages')

    await first.goto('/forum/GCD')
    await first.getByText('CREATE A NEW TOPIC').click()
    await first.locator('form input').fill('Chess test topic')
    await first.locator('form textarea').fill('Opening post')
    await first.getByText('CREATE THE TOPIC').click()
    await first.getByText('Chess test topic').click()
    await first.getByText('Opening post').waitFor()
    await second.goto(first.url())
    await second.locator('textarea').fill('Test reply')
    await second.getByRole('button', { name: 'REPLY' }).click()
    await second.getByText('Test reply', { exact: true }).waitFor()
    await first.reload()
    await first.getByText('Test reply', { exact: true }).waitFor()
    const [[notification]] = await db.query("SELECT COUNT(*) AS total FROM notifications WHERE type='forum'")
    assert.equal(notification.total, 1)
    console.log('PASS forum and notification')
}

async function customGame(first, second, viewer) {
    await register(viewer, 'testviewer')
    await first.goto('/')
    await second.goto('/')
    await first.getByText('Custom').click()
    await first.getByAltText('White').click()
    await first.getByText('Start Game').click()
    await second.getByText('Lobby', { exact: true }).click()
    await second.locator('tbody tr').dblclick()
    await first.waitForURL('**/game/*')
    await second.waitForURL('**/game/*')
    await viewer.getByText('Livestream').click()
    await viewer.getByText('Spectate', { exact: true }).click()
    await viewer.locator('[data-square="e2"] [data-piece="wP"]').waitFor()
    await first.locator('[data-square="e2"]').click()
    await first.locator('[data-square="e4"]').click()
    await viewer.locator('[data-square="e4"] [data-piece="wP"]').waitFor()
    await second.reload()
    await second.getByRole('cell', { name: 'e4' }).waitFor()
    await second.getByRole('button', { name: 'Resign' }).click()
    await first.getByText('Black exit • White is victorious').first().waitFor()
    console.log('PASS custom room, spectating, reload and resignation')
}

async function settings(page) {
    await page.goto('/setting')
    await page.locator('[name=bio]').fill('My chess bio')
    await page.locator('form button[type=submit]').click()
    await page.getByText('My chess bio').waitFor()
    await page.goto('/setting')
    await page.getByText('Change Password', { exact: true }).click()
    const fields = page.locator('form input[type=password]')
    await fields.nth(0).fill(password)
    await fields.nth(1).fill(password + 'new')
    await fields.nth(2).fill(password + 'new')
    await page.locator('form button[type=submit]').click()
    await page.waitForURL('**/@/testblack')
    await page.locator('nav').getByText('testblack').click()
    await page.getByText('Log out').click()
    await page.getByPlaceholder('Username').fill('testblack')
    await page.getByPlaceholder('Password', { exact: true }).fill(password + 'new')
    await page.locator('button[type=submit]').click()
    await pairing(page).waitFor()
    console.log('PASS profile and password changes')
}

async function timeout(first, second, db) {
    await Promise.all([first.goto('/'), second.goto('/')])
    for (const page of [first, second]) {
        await page.getByRole('button', { name: '1+0 Bullet', exact: true }).click()
    }
    await first.waitForURL('**/game/*')
    await second.waitForURL('**/game/*')
    assert.equal(first.url(), second.url())
    console.log('Waiting for the server to expire the 1-minute clock')
    const result = 'White time out • Black is victorious'
    await Promise.all([first, second].map(page => page.getByText(result).first().waitFor({ timeout: 75000 })))
    const id = first.url().split('/').at(-1)
    const [[game]] = await db.execute('SELECT status, reason, result FROM games WHERE game_id=?', [id])
    assert.equal(game.status, 'FINISHED')
    assert.equal(game.reason + ' • ' + game.result, result)
    console.log('PASS server timeout and saved result')
}

async function training(page) {
    await page.goto('/computer')
    await page.getByRole('button', { name: 'Computer Move' }).click()
    await page.locator('tbody tr').waitFor()
    await page.getByRole('button', { name: 'Reset' }).click()
    await page.locator('tbody tr').waitFor({ state: 'detached' })
    await page.route('https://lichess.org/api/puzzle/next', route => route.abort())
    await page.goto('/puzzle')
    await page.getByText('#00sHx').waitFor()
    await page.getByText('Get a hint').click()
    await page.getByText('Hint: Move from a2 to e6').waitFor()
    console.log('PASS Stockfish and local puzzle fallback')
}

async function reports(page, admin, db) {
    const description = 'Test report '.repeat(250)
    await page.goto('/report?username=testblack')
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: 'Spam' }).click()
    await page.locator('textarea').fill(description)
    await page.getByRole('button', { name: 'SEND' }).click()
    await page.waitForURL('**/@/testblack')
    const [[row]] = await db.query('SELECT description FROM reports')
    assert.equal(row.description, description)
    // Assign the role only in this run's disposable database.
    await db.query("UPDATE users SET role='admin' WHERE username='testviewer'")
    await admin.goto('/login')
    await admin.getByPlaceholder('Username').fill('testviewer')
    await admin.getByPlaceholder('Password', { exact: true }).fill(password)
    await admin.locator('button[type=submit]').click()
    await admin.getByRole('link', { name: 'ADMIN' }).click()
    await admin.getByRole('cell', { name: 'testblack' }).waitFor()
    console.log('PASS 3000 character report and admin review')
}

module.exports = async (browser, url, db, api) => {
    const errors = []
    async function open(baseURL) {
        const page = await browser.newPage({ baseURL, viewport: { width: 1600, height: 980 } })
        page.setDefaultTimeout(12000)
        page.on('pageerror', error => errors.push(error.message))
        page.on('response', response => {
            if (response.status() === 400 && response.url().endsWith('/auth/register')) return
            if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
        })
        return page
    }
    const first = await open(url)
    const second = await open(url)
    try {
        await Promise.all([register(first, 'testwhite'), register(second, 'testblack')])
        console.log('PASS two independent registrations')
        await play(first, second, db)
        await community(first, second, db)
        await customGame(first, second, await open(url))
        await settings(second)
        await training(first)
        await reports(first, await open(url), db)
        const bundled = await open(api)
        await bundled.goto('/login')
        await bundled.getByPlaceholder('Username').fill('testwhite')
        await bundled.getByPlaceholder('Password', { exact: true }).fill(password)
        await bundled.locator('button[type=submit]').click()
        await pairing(bundled).waitFor()
        await bundled.locator('nav').getByText('testwhite').click()
        await bundled.getByText('Log out').click()
        await bundled.waitForURL('**/login')
        console.log('PASS Express bundle login and logout')
        await timeout(first, second, db)
        assert.deepEqual(errors, [])
    } catch (error) {
        console.error(errors)
        for (const page of [first, second]) console.error(page.url(), (await page.locator('body').innerText()).slice(-450))
        throw error
    }
}
