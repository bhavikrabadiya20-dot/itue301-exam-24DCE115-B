const express = require('express');
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getDoctorAppointments,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

// Every appointment route requires a valid JWT.
router.use(authGuard);

// Pipeline: authGuard -> authorize -> validateAppointment -> controller
router.post('/', authorize('patient'), validateAppointment, bookAppointment);
router.get('/my', authorize('patient'), getMyAppointments);
router.get('/doctor', authorize('doctor'), getDoctorAppointments);
router.patch('/:id/cancel', cancelAppointment); // ownership is checked in the controller
router.patch('/:id/status', authorize('doctor'), updateAppointmentStatus);

module.exports = router;
