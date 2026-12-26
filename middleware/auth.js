// middleware/auth.js - Session-based authentication middleware

/**
 * Checks if user is authenticated (logged in)
 */
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Please login to continue' });
};

/**
 * Checks if authenticated user is an Admin
 */
const isAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
};

/**
 * Checks if authenticated user is a Student
 */
const isStudent = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'student') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Students only.' });
};

module.exports = { isAuthenticated, isAdmin, isStudent };
