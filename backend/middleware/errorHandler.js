/**
 * 404 handler for unknown routes. Registered after all routers.
 */
function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Global error handler. Registered LAST. Converts every error into
 * { success: false, message } with an appropriate status code and never leaks stack traces
 * or raw Mongoose error objects to the client.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'Something went wrong on the server. Please try again later.';

  // Mongoose schema validation failed -> 400 with the individual field messages.
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
  }

  // Invalid ObjectId (or other cast failure) -> 400.
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path === '_id' ? 'ID' : err.path}: ${err.value}`;
  }

  // Duplicate key -> 409 with a human readable explanation.
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if (field === 'email') message = 'Email is already registered.';
    else if (['doctorId', 'date', 'timeSlot'].includes(field)) message = 'This doctor is already booked for the selected time slot.';
    else message = `Duplicate value for ${field || 'a unique field'}.`;
  }

  // Malformed JSON body sent by the client -> 400.
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON.';
  }

  if (statusCode >= 500) {
    // Full details stay in the server console only.
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
