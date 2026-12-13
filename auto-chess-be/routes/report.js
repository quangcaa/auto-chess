const express = require('express')
const router = express.Router()

const ReportController = require('../controllers/ReportController')
const isAdmin = require('../middlewares/isAdmin')
const isAuth = require('../middlewares/isAuth')

router.get('/', isAuth, isAdmin, ReportController.getAllReport)

module.exports = router