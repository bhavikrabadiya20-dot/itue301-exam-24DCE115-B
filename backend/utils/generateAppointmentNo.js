const crypto = require('crypto');

/**
 * Generates a unique appointment number: "MS" + epoch milliseconds + 4 random digits.
 * Example: MS17336512345678421
 * The appointmentNo field also has a unique index, so a (practically impossible) collision
 * would be rejected by MongoDB rather than silently creating a duplicate.
 */
function generateAppointmentNo() {
  const timestamp = Date.now();
  const randomDigits = crypto.randomInt(0, 10000).toString().padStart(4, '0');
  return `MS${timestamp}${randomDigits}`;
}

module.exports = generateAppointmentNo;
