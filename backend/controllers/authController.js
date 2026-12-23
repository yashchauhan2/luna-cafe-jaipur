/**
 * ADMIN AUTH
 * Staff log in with ADMIN_PASSWORD (set in backend/.env). The server returns a random
 * session token that the admin screen sends with every staff action.
 * Sessions are kept in memory, so staff log in again after the server restarts.
 */
const crypto = require('crypto');

const SESSION_MS = 12 * 60 * 60 * 1000;   // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000;   // 15 minutes
const MAX_FAILED_ATTEMPTS = 10;

const sessions = new Map();   // token -> expiry timestamp
const failures = new Map();   // ip -> { count, resetAt }

function login(req, res) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  let record = failures.get(ip);
  if (!record || now > record.resetAt) {
    record = { count: 0, resetAt: now + LOGIN_WINDOW_MS };
    failures.set(ip, record);
  }
  if (record.count >= MAX_FAILED_ATTEMPTS) {
    return res.status(429).json({ success: false, error: 'Too many failed attempts. Please wait a few minutes and try again.' });
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return res.status(503).json({ success: false, error: 'Admin passcode is not set. Add ADMIN_PASSWORD to backend/.env and restart the server.' });
  }

  const given = typeof req.body?.password === 'string' ? req.body.password : '';
  const a = Buffer.from(given, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    record.count += 1;
    return res.status(401).json({ success: false, error: 'Invalid passcode' });
  }

  failures.delete(ip);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, now + SESSION_MS);
  res.json({ success: true, token, expires_in_ms: SESSION_MS });
}

function logout(req, res) {
  const token = getBearer(req);
  if (token) sessions.delete(token);
  res.json({ success: true });
}

function getBearer(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

function requireAdmin(req, res, next) {
  const token = getBearer(req);
  const expiry = token ? sessions.get(token) : undefined;
  if (!expiry || Date.now() > expiry) {
    if (token) sessions.delete(token);
    return res.status(401).json({ success: false, error: 'Admin login required' });
  }
  next();
}

module.exports = { login, logout, requireAdmin };
