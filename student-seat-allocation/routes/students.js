// routes/students.js
const express = require('express');
const router = express.Router();
const { addStudent, uploadCSV, getAllStudents, deleteStudent, getStats } = require('../controllers/studentController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.post('/add', isAuthenticated, isAdmin, addStudent);
router.post('/uploadCSV', isAuthenticated, isAdmin, uploadCSV);
router.get('/', isAuthenticated, isAdmin, getAllStudents);
router.get('/stats', isAuthenticated, isAdmin, getStats);
router.delete('/:id', isAuthenticated, isAdmin, deleteStudent);

module.exports = router;
