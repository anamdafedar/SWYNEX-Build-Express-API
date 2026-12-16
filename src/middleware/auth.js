// src/middleware/auth.js
// Access control with two demo roles, chosen by the "x-api-key" request header:
//   reader -> may read (GET)
//   admin  -> may read and also create, update and delete
// Keys come from environment variables (see .env.example). They are demo values only.

const READER_KEY = process.env.READER_KEY || 'demo-reader-key';
const ADMIN_KEY = process.env.ADMIN_KEY || 'demo-admin-key';

function roleFromKey(key) {
  if (key === ADMIN_KEY) return 'admin';
  if (key === READER_KEY) return 'reader';
  return null;
}

// requireRole('reader') lets reader AND admin in. requireRole('admin') lets only admin in.
function requireRole(needed) {
  return (req, res, next) => {
    const role = roleFromKey(req.get('x-api-key'));
    if (!role) {
      return res.status(401).json({ error: 'Missing or invalid x-api-key header' }); // not identified
    }
    if (needed === 'admin' && role !== 'admin') {
      return res.status(403).json({ error: 'This action needs the admin role' }); // identified, not allowed
    }
    req.role = role;
    next();
  };
}

module.exports = { requireRole };
