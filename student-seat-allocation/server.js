// server.js - Main application entry point
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const fileUpload = require('express-fileupload');
const cors = require('cors');
const path = require('path');

// Import DB and models
const sequelize = require('./config/db');
require('./models/User');
require('./models/Student');
require('./models/Room');
require('./models/Allocation');

// Import routes
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const roomRoutes = require('./routes/rooms');
const seatRoutes = require('./routes/seats');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// File upload middleware
app.use(fileUpload({
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  abortOnLimit: true
}));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'seat_allocation_secret_2024',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ─── API Routes ───────────────────────────────────────────────────────────────

app.use('/auth', authRoutes);
app.use('/students', studentRoutes);
app.use('/rooms', roomRoutes);
app.use('/seat', seatRoutes);

// ─── HTML Page Routes ─────────────────────────────────────────────────────────

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'public', 'register.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/student', (req, res) => res.sendFile(path.join(__dirname, 'public', 'student.html')));

// ─── 404 Handler ─────────────────────────────────────────────────────────────

app.use((req, res) => {
  if (req.path.startsWith('/')) {
    res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
  }
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ─── Database Sync & Start Server ─────────────────────────────────────────────

const startServer = async () => {
  try {
    // Sync database (alter: true updates schema without dropping data)
    await sequelize.sync({ alter: true });
    console.log('✅ Database tables synchronized');

    app.listen(PORT, () => {
      console.log('\n═══════════════════════════════════════════════');
      console.log('  🎓 Student Seat Allocation System');
      console.log('═══════════════════════════════════════════════');
      console.log(`  🌐 Server: http://localhost:${PORT}`);
      console.log(`  📊 Admin:  http://localhost:${PORT}/admin`);
      console.log(`  👤 Login:  http://localhost:${PORT}/`);
      console.log('═══════════════════════════════════════════════\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
