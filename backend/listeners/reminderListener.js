const appointmentEvents = require('../events/appointmentEvents');
const { AppointmentEvents } = require('../events/appointmentEvents');

const REMINDER_DELAY_MS = 2000;
let registered = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Simulates sending an SMS reminder. Takes ~2 seconds.
 * Runs completely outside the HTTP request/response cycle.
 */
async function sendReminder({ appointmentNo, doctorName, date, timeSlot }) {
  const day = new Date(date).toISOString().slice(0, 10);
  console.log(
    `[REMINDER] start ${new Date().toISOString()} | ${appointmentNo} | Dr. ${doctorName} | ${day} ${timeSlot}`
  );
  await sleep(REMINDER_DELAY_MS); // stand-in for an SMS gateway call
  console.log(`[REMINDER] done  ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`);
}

/**
 * Registers the appointment-booked listener exactly once (called from server.js at startup).
 */
function registerReminderListener() {
  if (registered) return;
  registered = true;

  appointmentEvents.on(AppointmentEvents.BOOKED, (payload) => {
    // emit() calls listeners synchronously, so defer the work with setImmediate to keep it
    // completely off the request path. .catch() makes sure a failing reminder is only logged
    // and can never crash the server.
    setImmediate(() => {
      sendReminder(payload).catch((err) => {
        console.error(`[REMINDER] failed ${new Date().toISOString()} | ${payload?.appointmentNo}: ${err.message}`);
      });
    });
  });

  console.log('[EVENTS] Reminder listener registered for "appointment-booked"');
}

module.exports = { registerReminderListener, sendReminder };
