const express = require('express');
const { getDoctors, updateAvailability } = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', getDoctors); // public, cached
router.patch('/:id', authGuard, authorize('doctor'), updateAvailability); // doctor only

module.exports = router;
