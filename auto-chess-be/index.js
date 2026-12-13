const express = require('express')
require('dotenv').config()
const cors = require('cors')
const cookieParser = require('cookie-parser')
const path = require('path')

const route = require('./routes/index')
const { createServer } = require('http')
const { initSocket, getIO } = require('./socket/socket.be')

const PORT = process.env.PORT || 3333
const NODE_ENV = process.env.NODE_ENV || 'development'

const app = express()
const httpServer = createServer(app)

initSocket(httpServer)
app.set('io', getIO())

app.use(cors())
app.use(express.json()) // allow parse req.body
app.use(cookieParser()) // allow parse cookies
app.use(express.urlencoded({ extended: true })) // allow parse URL-encoded

// serve static files from the public directory
app.use(express.static(path.join(__dirname, 'dist')))

route(app) // routes init

// catch-all route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

httpServer.listen(PORT, process.env.BIND_HOST, () => {
    const { port } = httpServer.address()
    process.send?.({ port })
    console.log(`Server is running in ${NODE_ENV} mode on port ${port}`)
})
