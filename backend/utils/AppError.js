/**
 * Operational error carrying an HTTP status code.
 * Controllers throw/forward these, and errorHandler turns them into { success:false, message }.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
