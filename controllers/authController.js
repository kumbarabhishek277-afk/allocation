// controllers/authController.js - Handles register, login, logout
const User = require('../models/User');
const Student = require('../models/Student');

/**
 * POST /auth/register
 * Register a new user (admin or student)
 */
const register = async (req, res) => {
  try {
    const { name, phone, password, role } = req.body;

    // Validation
    if (!name || !phone || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    // Check if phone already exists
    const existing = await User.findOne({ where: { phone } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Phone number already registered' });
    }

    // Create user
    const user = await User.create({ name, phone, password, role: role || 'student' });

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Please login.',
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role }
    });

  } catch (error) {
    // Handle Sequelize validation errors
    if (error.name === 'SequelizeValidationError') {
      const messages = error.errors.map(e => e.message);
      return res.status(400).json({ success: false, message: messages[0] });
    }
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

/**
 * POST /auth/login
 * Login with phone number and password
 */
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ success: false, message: 'Phone and password are required' });
    }

    // Find user by phone
    const user = await User.findOne({ where: { phone } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid phone number or password' });
    }

    // Verify password
    const isValid = await user.verifyPassword(password);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Invalid phone number or password' });
    }

    // Set session
    req.session.user = {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role
    };

    // If student role, find associated student record
    let studentData = null;
    if (user.role === 'student') {
      studentData = await Student.findOne({ where: { phone: user.phone } });
    }

    return res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
      studentId: studentData ? studentData.id : null
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

/**
 * POST /auth/logout
 * Destroy session and logout
 */
const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    return res.json({ success: true, message: 'Logged out successfully' });
  });
};

/**
 * GET /auth/me
 * Get current session user
 */
const getMe = (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ success: true, user: req.session.user });
  }
  return res.status(401).json({ success: false, message: 'Not authenticated' });
};

module.exports = { register, login, logout, getMe };
