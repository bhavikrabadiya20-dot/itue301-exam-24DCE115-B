const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

router.post('/register', register); // public
router.post('/login', login); // public
router.get('/me', authGuard, getMe); // any logged-in user

module.exports = router;
