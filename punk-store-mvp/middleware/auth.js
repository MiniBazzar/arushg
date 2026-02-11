
const jwt = require('jsonwebtoken');

function authOptional(req, res, next) {
  const token = req.cookies?.token || req.headers['authorization']?.replace('Bearer ','').trim();
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
  } catch (e) {}
  next();
}

function requireAuth(req, res, next) {
  const token = req.cookies?.token || req.headers['authorization']?.replace('Bearer ','').trim();
  if (!token) return res.status(401).json({error: 'auth_required'});
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({error: 'invalid_token'});
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({error: 'admin_only'});
  next();
}

module.exports = { authOptional, requireAuth, requireAdmin };
