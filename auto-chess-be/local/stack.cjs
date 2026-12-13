const { spawnSync } = require('node:child_process')
const { randomBytes } = require('node:crypto')
const { existsSync, writeFileSync } = require('node:fs')

process.chdir(__dirname)
const action = process.argv[2]
const commands = {
    start: ['up', '--build', '--detach', '--wait', '--wait-timeout', '180'],
    stop: ['stop'],
    logs: ['logs', '--tail', '100', 'app'],
}

function docker(args, silent = false) {
    const result = spawnSync('docker', args, {
        stdio: silent ? 'ignore' : 'inherit',
        // Keep the local image ID stable when starting an unchanged build.
        env: { ...process.env, BUILDX_NO_DEFAULT_ATTESTATIONS: '1' },
    })
    if (result.error) throw new Error('Cần cài Docker Desktop và thêm docker vào PATH.')
    return result.status === 0
}

function run() {
    if (!Object.hasOwn(commands, action)) throw new Error('Chọn start, stop hoặc logs.')
    if (!docker(['info'], true)) {
        if (action !== 'start') throw new Error('Docker chưa chạy.')
        console.log('Đang khởi động Docker Desktop...')
        if (!docker(['desktop', 'start', '--timeout', '120'])) {
            throw new Error('Hãy mở Docker Desktop ở chế độ Linux containers rồi chạy lại.')
        }
    }

    if (!existsSync('.env')) {
        if (action !== 'start') throw new Error('Chưa khởi tạo Auto Chess.')
        const keys = ['CHESS_DB_PASSWORD', 'CHESS_ACCESS_SECRET', 'CHESS_REFRESH_SECRET']
        const values = keys.map(key => key + '=' + randomBytes(32).toString('hex'))
        writeFileSync('.env', values.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
    }

    if (!docker(['compose', ...commands[action]])) {
        if (action === 'start') docker(['compose', ...commands.logs])
        throw new Error('Docker Compose không hoàn tất. Kiểm tra thông báo phía trên.')
    }
    if (action === 'start') console.log('Auto Chess đã sẵn sàng tại http://127.0.0.1:3333')
}

try {
    run()
} catch (error) {
    console.error(error.message)
    process.exitCode = 1
}
