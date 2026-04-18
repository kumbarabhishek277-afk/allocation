// routes/seats.js
const express = require('express');
const router = express.Router();
const { allocateSeats, viewAllocations, getStudentAllocation, resetAllocations, getDashboardStats } = require('../controllers/seatController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.get('/allocate', isAuthenticated, isAdmin, allocateSeats);
router.get('/view', isAuthenticated, viewAllocations);
router.get('/stats', isAuthenticated, getDashboardStats);
router.get('/student/:phone', isAuthenticated, getStudentAllocation);
router.post('/reset', isAuthenticated, isAdmin, resetAllocations);

module.exports = router;
