/**
 * Global request logger.
 * Format: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 *
 * The line is written inside res.on('finish'), i.e. only after the response has been fully
 * handed to the OS. That is why the status code is the FINAL one (including statuses set by
 * the error handler), and why the POST /appointments line appears before [REMINDER] done.
 */
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${elapsedMs.toFixed(2)} ms]`);
  });

  next();
}

module.exports = requestLogger;
