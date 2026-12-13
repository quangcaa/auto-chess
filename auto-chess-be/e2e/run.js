const { execFileSync, spawn } = require('node:child_process')
const { randomBytes } = require('node:crypto')
const { once } = require('node:events')
const { setTimeout: wait } = require('node:timers/promises')
const path = require('node:path')
const mysql = require('mysql2/promise')
const { chromium } = require('playwright')
const exercise = require('./scenarios')

const secret = () => randomBytes(24).toString('hex')
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
const frontend = path.resolve(__dirname, '../../auto-chess-fe-2')

async function untilReady(check) {
    for (let i = 0; i < 90; i++) {
        try {
            return await check()
        } catch (error) {
            if (i === 89) throw error
            await wait(500)
        }
    }
}

async function run() {
    const password = secret()
    const container = docker('run', '--rm', '-d', '-p', '127.0.0.1::3306',
        '-e', 'MYSQL_RANDOM_ROOT_PASSWORD=yes', '-e', 'MYSQL_DATABASE=chess_e2e',
        '-e', 'MYSQL_USER=chess', '-e', 'MYSQL_PASSWORD=' + password, 'mysql:8.4')
    let db, backend, vite, browser
    try {
        const host = '127.0.0.1'
        const port = Number(docker('port', container, '3306/tcp').split(':').at(-1))
        db = await untilReady(() => mysql.createConnection({
            host, port, user: 'chess', password, database: 'chess_e2e', connectTimeout: 2000,
        }))
        console.log('MySQL', (await db.query('SELECT VERSION() AS version'))[0][0].version)
        const env = {
            ...process.env, NODE_ENV: 'development', BIND_HOST: host, MYSQL_SERVICE_HOST: host, MYSQL_DB_HOST: host,
            MYSQL_DB_PORT: String(port), MYSQL_DB_DATABASE: 'chess_e2e', MYSQL_DB_USER: 'chess',
            MYSQL_DB_PASSWORD: password, PORT: '0', ACCESS_TOKEN_SECRET: secret(),
            REFRESH_TOKEN_SECRET: secret(), ACCESS_TOKEN_LIFE: '5m', REFRESH_TOKEN_LIFE: '1d',
        }
        for (const command of ['db:migrate', 'db:seed:all']) {
            execFileSync(process.execPath, ['node_modules/sequelize-cli/lib/sequelize', command], { env, stdio: 'inherit' })
        }

        backend = spawn(process.execPath, ['index.js'], { env, stdio: ['ignore', 'pipe', 'inherit', 'ipc'] })
        backend.stdout.resume()
        const [address] = await Promise.race([
            once(backend, 'message'),
            once(backend, 'exit').then(() => { throw new Error('Backend stopped') }),
        ])
        const api = 'http://' + host + ':' + address.port
        process.env.VITE_API_URL = api + '/api'
        process.chdir(frontend)
        const { createServer } = await import('../../auto-chess-fe-2/node_modules/vite/dist/node/index.js')
        vite = await createServer({ root: frontend, server: { host, port: 5173 }, logLevel: 'error' })
        await vite.listen()
        browser = await chromium.launch()
        await exercise(browser, vite.resolvedUrls.local[0], db, api)
    } finally {
        await browser?.close()
        await vite?.close()
        backend?.kill()
        await db?.end()
        docker('stop', '-t', '3', container)
    }
}

run().catch(error => {
    console.error(error)
    process.exitCode = 1
})
