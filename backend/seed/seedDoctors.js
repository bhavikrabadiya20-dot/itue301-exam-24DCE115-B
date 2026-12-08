/**
 * Seeds the Doctor collection (4 doctors, one unavailable) and a login account
 * (role "doctor") for each doctor so the Doctor Panel can be demonstrated.
 *
 * Run:  npm run seed      (safe to run repeatedly – it upserts by name/email)
 *
 * Doctor login password defaults to "Doctor@123"; override with SEED_DOCTOR_PASSWORD in .env.
 * Patients are NOT seeded – register them through the app (POST /auth/register).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTOR_PASSWORD = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';

const doctors = [
  { name: 'Ananya Sharma', specialization: 'General Physician', consultationFee: 500, isAvailable: true, email: 'ananya.sharma@medislot.com', phone: '9000000001' },
  { name: 'Rohan Mehta', specialization: 'Cardiologist', consultationFee: 1200, isAvailable: true, email: 'rohan.mehta@medislot.com', phone: '9000000002' },
  { name: 'Priya Nair', specialization: 'Dermatologist', consultationFee: 799, isAvailable: true, email: 'priya.nair@medislot.com', phone: '9000000003' },
  { name: 'Vikram Rao', specialization: 'Orthopaedic Surgeon', consultationFee: 1500, isAvailable: false, email: 'vikram.rao@medislot.com', phone: '9000000004' },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set. Create backend/.env first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('[SEED] Connected to MongoDB');

  const passwordHash = await bcrypt.hash(DOCTOR_PASSWORD, 10);

  for (const d of doctors) {
    const doctor = await Doctor.findOneAndUpdate(
      { name: d.name },
      { name: d.name, specialization: d.specialization, consultationFee: d.consultationFee, isAvailable: d.isAvailable },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await User.findOneAndUpdate(
      { email: d.email },
      { name: `Dr. ${d.name}`, email: d.email, phone: d.phone, password: passwordHash, role: 'doctor', doctorProfile: doctor._id },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    console.log(
      `[SEED] ${doctor.isAvailable ? 'AVAILABLE  ' : 'UNAVAILABLE'} Dr. ${doctor.name.padEnd(15)} ${doctor.specialization.padEnd(20)} ₹${doctor.consultationFee}  login: ${d.email}`
    );
  }

  console.log(`[SEED] Done. Doctor account password: ${DOCTOR_PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('[SEED] Failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
