const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Auth middleware that works in anonymous mode.
 * If a valid JWT is present, extract user info.
 * Otherwise, assign an anonymous session ID so the app works without login.
 */
module.exports = function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      req.user = { id: decoded.sub, role: decoded.role || 'candidate' };
      return next();
    } catch (_) {
      // Token invalid — fall through to anonymous
    }
  }

  // Anonymous mode: use a session ID from header or generate one
  const sessionId = req.headers['x-session-id'] || crypto.randomUUID();
  req.user = { id: sessionId, role: 'candidate', anonymous: true };
  next();
};
