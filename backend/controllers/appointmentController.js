const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const generateAppointmentNo = require('../utils/generateAppointmentNo');
const appointmentEvents = require('../events/appointmentEvents');
const { AppointmentEvents } = require('../events/appointmentEvents');

const SLOT_TAKEN_MESSAGE = 'This doctor is already booked for the selected time slot.';
// The only legal forward path for a doctor. Anything else (backwards, skipping, from cancelled) is 400.
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];
const VIDEO_DISCOUNT = 0.8;

/** Server-side fee calculation. The client's fee (if any) is never used. */
function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * VIDEO_DISCOUNT) : consultationFee;
}

/** Finds an appointment by Mongo _id or by its human-readable appointmentNo. */
function findByIdOrNumber(idOrNo) {
  if (mongoose.Types.ObjectId.isValid(idOrNo)) {
    return Appointment.findById(idOrNo);
  }
  return Appointment.findOne({ appointmentNo: idOrNo });
}

/**
 * POST /api/v1/appointments   (patient only, body already checked by validateAppointment)
 */
const bookAppointment = asyncHandler(async (req, res) => {
  // 1. Validated input (validateAppointment middleware)
  const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

  // 2. Find doctor
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new AppError('Doctor not found.', 404);

  // 3. Doctor availability
  if (!doctor.isAvailable) {
    throw new AppError(`Dr. ${doctor.name} is not available for bookings right now.`, 400);
  }

  // 4. Slot availability (fast, friendly check). Not race-proof on its own –
  //    the unique partial index on {doctorId, date, timeSlot} is the real guarantee (see step 7).
  const clash = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (clash) throw new AppError(SLOT_TAKEN_MESSAGE, 409);

  // 5. Fee calculated on the server only
  const fee = calculateFee(doctor.consultationFee, visitType);

  // 6. Unique appointment number
  const appointmentNo = generateAppointmentNo();

  // 7. Save. If another request booked the same slot between step 4 and now,
  //    MongoDB rejects this insert with E11000 and we answer 409.
  let appointment;
  try {
    appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.doctorId) {
      throw new AppError(SLOT_TAKEN_MESSAGE, 409);
    }
    throw err;
  }

  // 8. Fire-and-forget event; the listener does its 2 s work asynchronously.
  appointmentEvents.emit(AppointmentEvents.BOOKED, {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  });

  // 9. Respond immediately – we do NOT wait for the reminder.
  res.status(201).json({
    success: true,
    message: 'Appointment booked successfully.',
    appointment: {
      _id: appointment._id,
      appointmentNo: appointment.appointmentNo,
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
      },
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      visitType: appointment.visitType,
      fee: appointment.fee,
      status: appointment.status,
      createdAt: appointment.createdAt,
    },
  });
});

/**
 * GET /api/v1/appointments/my   (patient only)
 * Newest first, doctor name + specialization populated.
 */
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization')
    .select('-__v')
    .lean();

  res.status(200).json({ success: true, count: appointments.length, appointments });
});

/**
 * PATCH /api/v1/appointments/:id/cancel   (owner only; :id may be the _id or the appointmentNo)
 */
const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await findByIdOrNumber(req.params.id);
  if (!appointment) throw new AppError('Appointment not found.', 404);

  if (appointment.patientId.toString() !== req.user.id) {
    throw new AppError('You can only cancel your own appointments.', 403);
  }

  if (appointment.status !== 'booked') {
    throw new AppError(`Only booked appointments can be cancelled (current status: ${appointment.status}).`, 400);
  }

  appointment.status = 'cancelled'; // leaving the partial unique index frees the slot again
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  res.status(200).json({ success: true, message: 'Appointment cancelled.', appointment });
});

/**
 * PATCH /api/v1/appointments/:id/status   (doctor only)
 * Body: { "status": "checked-in" | "in-consultation" | "completed" }
 * Only the immediate next step is allowed.
 */
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!STATUS_FLOW.includes(status) || status === 'booked') {
    throw new AppError('Status must be one of: checked-in, in-consultation, completed.', 400);
  }

  const appointment = await findByIdOrNumber(req.params.id);
  if (!appointment) throw new AppError('Appointment not found.', 404);

  // A doctor account linked to a profile may only progress its own appointments.
  const account = await User.findById(req.user.id);
  if (account?.doctorProfile && account.doctorProfile.toString() !== appointment.doctorId.toString()) {
    throw new AppError('You can only update your own appointments.', 403);
  }

  const currentIndex = STATUS_FLOW.indexOf(appointment.status); // -1 for cancelled
  const nextIndex = STATUS_FLOW.indexOf(status);
  if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
    const expected = currentIndex === -1 || currentIndex === STATUS_FLOW.length - 1 ? 'none' : STATUS_FLOW[currentIndex + 1];
    throw new AppError(
      `Invalid status transition: ${appointment.status} → ${status}. Next allowed status: ${expected}.`,
      400
    );
  }

  appointment.status = status;
  await appointment.save();
  await appointment.populate([
    { path: 'doctorId', select: 'name specialization' },
    { path: 'patientId', select: 'name phone' },
  ]);

  res.status(200).json({ success: true, message: `Status updated to ${status}.`, appointment });
});

/**
 * GET /api/v1/appointments/doctor   (doctor only)
 * The logged-in doctor's schedule (used by the Doctor Panel).
 */
const getDoctorAppointments = asyncHandler(async (req, res) => {
  const account = await User.findById(req.user.id);
  const filter = account?.doctorProfile ? { doctorId: account.doctorProfile } : {};

  const appointments = await Appointment.find(filter)
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name phone')
    .populate('doctorId', 'name specialization')
    .select('-__v')
    .lean();

  res.status(200).json({ success: true, count: appointments.length, appointments });
});

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
  getDoctorAppointments,
  calculateFee,
};
