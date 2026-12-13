const express = require('express')
const router = express.Router()

const AccountController = require('../controllers/AccountController')
const isAdmin = require('../middlewares/isAdmin')
const isAuth = require('../middlewares/isAuth')

router.get('/my-profile', isAuth, AccountController.getMyProfile)
router.put('/edit-profile', isAuth, AccountController.editProfile)
router.patch('/change-password', isAuth, AccountController.changePassword)
router.delete('/close-account', isAuth, AccountController.closeAccount)
router.delete('/delete-account/:id', isAuth, isAdmin, AccountController.deleteAccountById)

module.exports = router