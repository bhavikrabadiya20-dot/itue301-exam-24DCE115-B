const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../models/Appointment');
const { toUtcMidnight, todayUtcMidnight } = require('../utils/dateUtils');

/**
 * Validates the body of POST /appointments BEFORE any database call.
 * Responds 400 with every problem found; otherwise normalises the body
 * (date -> midnight UTC Date, visitType default) and calls next().
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot } = req.body || {};
  const visitType = req.body?.visitType ?? 'in-person';
  const errors = [];

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    errors.push('A valid doctorId is required.');
  }

  const normalisedDate = toUtcMidnight(date);
  if (!date || !normalisedDate) {
    errors.push('A valid appointment date (YYYY-MM-DD) is required.');
  } else if (normalisedDate < todayUtcMidnight()) {
    errors.push('Appointment date cannot be in the past.');
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`Time slot must be one of: ${TIME_SLOTS.join(', ')}.`);
  }

  if (!VISIT_TYPES.includes(visitType)) {
    errors.push(`Visit type must be one of: ${VISIT_TYPES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join(' ') });
  }

  // Hand clean values to the controller. Any client-sent "fee" is deliberately dropped.
  req.validatedAppointment = { doctorId, date: normalisedDate, timeSlot, visitType };
  return next();
}

module.exports = validateAppointment;
