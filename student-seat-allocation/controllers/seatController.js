// controllers/seatController.js - Core seat allocation logic
const Student = require('../models/Student');
const Room = require('../models/Room');
const Allocation = require('../models/Allocation');
const { Op } = require('sequelize');

/**
 * Fisher-Yates shuffle for randomizing student order
 */
const shuffleArray = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Interleave students from different branches to avoid same-branch clustering
 * Anti-cheating logic: students from the same branch are spread across seats
 */
const interleaveByBranch = (students) => {
  // Group students by branch
  const branchGroups = {};
  students.forEach(s => {
    if (!branchGroups[s.branch]) branchGroups[s.branch] = [];
    branchGroups[s.branch].push(s);
  });

  // Shuffle within each branch
  Object.keys(branchGroups).forEach(branch => {
    branchGroups[branch] = shuffleArray(branchGroups[branch]);
  });

  // Round-robin interleave: pick one from each branch in rotation
  const branches = shuffleArray(Object.keys(branchGroups));
  const result = [];
  let maxLen = Math.max(...branches.map(b => branchGroups[b].length));

  for (let i = 0; i < maxLen; i++) {
    for (const branch of branches) {
      if (branchGroups[branch][i]) {
        result.push(branchGroups[branch][i]);
      }
    }
  }

  return result;
};

/**
 * GET /seat/allocate
 * Automatically allocate seats to all students
 */
const allocateSeats = async (req, res) => {
  try {
    // Check if allocation already exists
    const existingCount = await Allocation.count();
    if (existingCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Seats already allocated for ${existingCount} students. Reset first to reallocate.`
      });
    }

    // Fetch all students
    const students = await Student.findAll({ order: [['branch', 'ASC']] });
    if (students.length === 0) {
      return res.status(400).json({ success: false, message: 'No students found. Add students first.' });
    }

    // Fetch all rooms ordered by capacity
    const rooms = await Room.findAll({ order: [['room_name', 'ASC']] });
    if (rooms.length === 0) {
      return res.status(400).json({ success: false, message: 'No rooms found. Add rooms first.' });
    }

    // Check total capacity
    const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);
    if (totalCapacity < students.length) {
      return res.status(400).json({
        success: false,
        message: `Insufficient seating capacity. Total capacity: ${totalCapacity}, Students: ${students.length}. Please add more rooms.`
      });
    }

    // Apply anti-cheating interleave logic
    const orderedStudents = interleaveByBranch(students);

    // Assign seats room by room
    const allocations = [];
    let studentIndex = 0;

    for (const room of rooms) {
      let seatNo = 1;
      while (seatNo <= room.capacity && studentIndex < orderedStudents.length) {
        allocations.push({
          student_id: orderedStudents[studentIndex].id,
          room_id: room.id,
          seat_no: seatNo
        });
        seatNo++;
        studentIndex++;
      }
      if (studentIndex >= orderedStudents.length) break;
    }

    // Bulk insert all allocations
    await Allocation.bulkCreate(allocations, { ignoreDuplicates: true });

    return res.json({
      success: true,
      message: `✅ Seats allocated successfully for ${allocations.length} students across ${rooms.length} rooms`,
      stats: {
        totalStudents: students.length,
        allocatedStudents: allocations.length,
        roomsUsed: [...new Set(allocations.map(a => a.room_id))].length,
        totalRooms: rooms.length
      }
    });

  } catch (error) {
    console.error('Allocation error:', error);
    return res.status(500).json({ success: false, message: 'Seat allocation failed: ' + error.message });
  }
};

/**
 * GET /seat/view
 * View all seat allocations
 */
const viewAllocations = async (req, res) => {
  try {
    const { room_id } = req.query;
    const where = room_id ? { room_id: parseInt(room_id) } : {};

    const allocations = await Allocation.findAll({
      where,
      include: [
        { model: Student, as: 'student', attributes: ['id', 'name', 'usn', 'branch', 'semester', 'phone'] },
        { model: Room, as: 'room', attributes: ['id', 'room_name', 'capacity'] }
      ],
      order: [
        [{ model: Room, as: 'room' }, 'room_name', 'ASC'],
        ['seat_no', 'ASC']
      ]
    });

    return res.json({
      success: true,
      total: allocations.length,
      allocations
    });
  } catch (error) {
    console.error('View allocations error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch allocations' });
  }
};

/**
 * GET /seat/student/:phone
 * Get allocation for a specific student by phone
 */
const getStudentAllocation = async (req, res) => {
  try {
    const { phone } = req.params;

    // Find student by phone
    const student = await Student.findOne({ where: { phone } });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found with this phone number' });
    }

    // Find allocation
    const allocation = await Allocation.findOne({
      where: { student_id: student.id },
      include: [
        { model: Student, as: 'student' },
        { model: Room, as: 'room' }
      ]
    });

    if (!allocation) {
      return res.json({
        success: true,
        allocated: false,
        student: { name: student.name, usn: student.usn, branch: student.branch, semester: student.semester },
        message: 'Seat not yet allocated. Please check back later.'
      });
    }

    return res.json({
      success: true,
      allocated: true,
      student: allocation.student,
      room: allocation.room,
      seat_no: allocation.seat_no
    });

  } catch (error) {
    console.error('Student allocation error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch your seat details' });
  }
};

/**
 * POST /seat/reset
 * Reset all allocations (admin only)
 */
const resetAllocations = async (req, res) => {
  try {
    const count = await Allocation.count();
    if (count === 0) {
      return res.status(400).json({ success: false, message: 'No allocations to reset' });
    }

    await Allocation.destroy({ where: {} });

    return res.json({
      success: true,
      message: `✅ All ${count} seat allocations have been reset successfully`
    });

  } catch (error) {
    console.error('Reset error:', error);
    return res.status(500).json({ success: false, message: 'Failed to reset allocations' });
  }
};

/**
 * GET /seat/stats
 * Get overall system statistics
 */
const getDashboardStats = async (req, res) => {
  try {
    const [totalStudents, totalRooms, totalAllocations, rooms] = await Promise.all([
      Student.count(),
      Room.count(),
      Allocation.count(),
      Room.findAll({ raw: true })
    ]);

    const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);

    return res.json({
      success: true,
      stats: {
        totalStudents,
        totalRooms,
        totalAllocations,
        totalCapacity,
        unallocated: totalStudents - totalAllocations,
        allocationRate: totalStudents > 0 ? Math.round((totalAllocations / totalStudents) * 100) : 0
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get stats' });
  }
};

module.exports = { allocateSeats, viewAllocations, getStudentAllocation, resetAllocations, getDashboardStats };
