const express = require('express')
const router = express.Router()

const PuzzleController = require('../controllers/PuzzleController')

router.get('/training', PuzzleController.playPuzzle)

module.exports = router