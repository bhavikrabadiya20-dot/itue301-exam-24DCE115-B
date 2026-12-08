const jwt = require('jsonwebtoken');

/**
 * Verifies the "Authorization: Bearer <token>" header.
 * On success attaches req.user = { id, role }; otherwise responds 401.
 */
function authGuard(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Your session has expired. Please log in again.'
        : 'Invalid authentication token.';
    return res.status(401).json({ success: false, message });
  }
}

module.exports = authGuard;
