const mongoose = require('mongoose');

// Single source of truth for the allowed values (also used by middleware and controllers).
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
// Every status that still "occupies" a doctor's slot (i.e. everything except cancelled).
const ACTIVE_STATUSES = STATUSES.filter((s) => s !== 'cancelled');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: true,
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    // Always stored at 00:00:00.000 UTC so that "same day" comparisons are exact equality checks.
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: { values: TIME_SLOTS, message: '{VALUE} is not an allowed time slot' },
    },
    visitType: {
      type: String,
      enum: { values: VISIT_TYPES, message: '{VALUE} is not a valid visit type' },
      default: 'in-person',
    },
    fee: {
      type: Number,
      min: [0, 'Fee cannot be negative'],
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'booked',
    },
  },
  { timestamps: true }
);

/**
 * Index 1 (required by the exam): { doctorId: 1, date: 1, timeSlot: 1 }
 *
 * It is declared UNIQUE with a partial filter on active statuses. This turns the
 * double-booking rule into a database-level guarantee: if two requests race past the
 * findOne() check at the same moment, MongoDB will accept only one insert and reject the
 * other with duplicate-key error 11000 (which the controller maps to HTTP 409).
 * Cancelled appointments are excluded from the index, so a cancelled slot can be re-booked.
 * ($in inside partialFilterExpression requires MongoDB 6.0+.)
 */
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_STATUSES } },
    name: 'uniq_active_doctor_slot',
  }
);

// Index 2 (required by the exam): fast "my appointments, newest first" lookups.
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.TIME_SLOTS = TIME_SLOTS;
module.exports.VISIT_TYPES = VISIT_TYPES;
module.exports.STATUSES = STATUSES;
module.exports.ACTIVE_STATUSES = ACTIVE_STATUSES;
