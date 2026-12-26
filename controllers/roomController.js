// controllers/roomController.js - Room management
const Room = require('../models/Room');
const Allocation = require('../models/Allocation');

/**
 * POST /rooms/add
 * Add a new exam room
 */
const addRoom = async (req, res) => {
  try {
    const { room_name, capacity } = req.body;

    if (!room_name || !capacity) {
      return res.status(400).json({ success: false, message: 'Room name and capacity are required' });
    }

    const cap = parseInt(capacity);
    if (isNaN(cap) || cap < 1) {
      return res.status(400).json({ success: false, message: 'Capacity must be a positive number' });
    }

    const existing = await Room.findOne({ where: { room_name: room_name.trim() } });
    if (existing) {
      return res.status(409).json({ success: false, message: `Room "${room_name}" already exists` });
    }

    const room = await Room.create({ room_name: room_name.trim(), capacity: cap });

    return res.status(201).json({
      success: true,
      message: `Room "${room.room_name}" added with capacity ${room.capacity}`,
      room
    });

  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    console.error('Add room error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add room' });
  }
};

/**
 * GET /rooms
 * Get all rooms with allocation count
 */
const getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll({
      order: [['room_name', 'ASC']],
      include: [{
        model: Allocation,
        as: 'allocations',
        attributes: ['id']
      }]
    });

    const roomData = rooms.map(room => ({
      id: room.id,
      room_name: room.room_name,
      capacity: room.capacity,
      allocated: room.allocations ? room.allocations.length : 0,
      available: room.capacity - (room.allocations ? room.allocations.length : 0)
    }));

    return res.json({ success: true, rooms: roomData, total: rooms.length });
  } catch (error) {
    console.error('Get rooms error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch rooms' });
  }
};

/**
 * DELETE /rooms/:id
 * Delete a room
 */
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const room = await Room.findByPk(id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    // Check if room has allocations
    const allocationCount = await Allocation.count({ where: { room_id: id } });
    if (allocationCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete room with ${allocationCount} active allocations. Reset allocations first.`
      });
    }

    await room.destroy();
    return res.json({ success: true, message: `Room "${room.room_name}" deleted` });
  } catch (error) {
    console.error('Delete room error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete room' });
  }
};

module.exports = { addRoom, getAllRooms, deleteRoom };
