// routes/rooms.js
const express = require('express');
const router = express.Router();
const { addRoom, getAllRooms, deleteRoom } = require('../controllers/roomController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.post('/add', isAuthenticated, isAdmin, addRoom);
router.get('/', isAuthenticated, getAllRooms);
router.delete('/:id', isAuthenticated, isAdmin, deleteRoom);

module.exports = router;
