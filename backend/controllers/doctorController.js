const Doctor = require('../models/Doctor');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { cache, DOCTORS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Public. Cached in node-cache under "doctors:all" for 60 s.
 * Response header X-Cache tells whether the data came from MongoDB (MISS) or memory (HIT).
 */
const getDoctors = asyncHandler(async (req, res) => {
  const cached = cache.get(DOCTORS_CACHE_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, count: cached.length, doctors: cached });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).select('-__v').lean();
  cache.set(DOCTORS_CACHE_KEY, doctors);

  res.set('X-Cache', 'MISS');
  return res.status(200).json({ success: true, count: doctors.length, doctors });
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only. Toggles (or explicitly sets) isAvailable.
 * Body (optional): { "isAvailable": true|false } – if omitted the value is flipped.
 * A doctor account that is linked to a Doctor profile may only change its own profile.
 * Invalidates the doctors cache so the next GET is a MISS with fresh data.
 */
const updateAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id); // invalid ObjectId -> CastError -> 400
  if (!doctor) throw new AppError('Doctor not found.', 404);

  const account = await User.findById(req.user.id);
  if (account?.doctorProfile && account.doctorProfile.toString() !== doctor._id.toString()) {
    throw new AppError('You can only change your own availability.', 403);
  }

  const { isAvailable } = req.body || {};
  if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
    throw new AppError('isAvailable must be true or false.', 400);
  }

  doctor.isAvailable = typeof isAvailable === 'boolean' ? isAvailable : !doctor.isAvailable;
  await doctor.save();

  cache.del(DOCTORS_CACHE_KEY); // cache invalidation

  res.status(200).json({
    success: true,
    message: `Dr. ${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}.`,
    doctor,
  });
});

module.exports = { getDoctors, updateAvailability };
