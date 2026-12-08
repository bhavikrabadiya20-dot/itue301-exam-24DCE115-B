require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { registerReminderListener } = require('./listeners/reminderListener');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

if (!process.env.JWT_SECRET) {
  console.error('[CONFIG] JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim());

// ---- Global middleware (order matters) ----
app.use(requestLogger); // 1. log every request
app.use(
  cors({
    origin: allowedOrigins,
    exposedHeaders: ['X-Cache'], // lets the browser read the cache header too
  })
);
app.use(express.json({ limit: '10kb' }));

// ---- Routes ----
app.get('/api/v1/health', (req, res) => res.json({ success: true, message: 'MediSlot API is running' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// ---- Error handling (must be last) ----
app.use(notFound);
app.use(errorHandler);

// Register background listeners exactly once, at startup.
registerReminderListener();

// Never let a stray promise rejection take the API down silently.
process.on('unhandledRejection', (reason) => {
  console.error('[PROCESS] Unhandled rejection:', reason);
});

connectDB().then(() => {
  app.listen(PORT, () => console.log(`[SERVER] MediSlot API listening on http://localhost:${PORT}/api/v1`));
});

module.exports = app;
