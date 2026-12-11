const jwt = require('jsonwebtoken');

const COOKIE = 'lcp_token';

// Reads the session cookie. Returns the user payload or null.
function getUser(req) {
    const token = req.cookies && req.cookies[COOKIE];
    if (!token || !process.env.JWT_SECRET) return null;
    try {
        return jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return null;
    }
}

// Protects a route: 401 if there is no valid session.
function requireAuth(req, res, next) {
    const user = getUser(req);
    if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    req.user = user;
    next();
}

module.exports = requireAuth;
module.exports.requireAuth = requireAuth;
module.exports.getUser = getUser;
module.exports.COOKIE = COOKIE;
