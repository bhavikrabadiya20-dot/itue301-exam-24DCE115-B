/**
 * Wraps an async Express handler so rejected promises are passed to next(err)
 * and end up in the global error handler (Express 4 does not do this automatically).
 */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
