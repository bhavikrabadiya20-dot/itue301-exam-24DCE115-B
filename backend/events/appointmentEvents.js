const { EventEmitter } = require('events');

/**
 * Custom event bus for appointment lifecycle events.
 * A single shared instance is exported so that the controller (emitter) and the
 * listener modules talk to the same object.
 */
class AppointmentEvents extends EventEmitter {
  static BOOKED = 'appointment-booked';
}

const appointmentEvents = new AppointmentEvents();

// Last-resort safety net: an 'error' event with no listener would crash Node.
appointmentEvents.on('error', (err) => {
  console.error(`[EVENTS] ${new Date().toISOString()} Unhandled event error: ${err.message}`);
});

module.exports = appointmentEvents;
module.exports.AppointmentEvents = AppointmentEvents;
