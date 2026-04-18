// controllers/studentController.js - Student CRUD and CSV upload
const Student = require('../models/Student');
const csv = require('csv-parser');
const { Readable } = require('stream');

/**
 * POST /students/add
 * Add a single student manually
 */
const addStudent = async (req, res) => {
  try {
    const { name, usn, branch, semester, phone } = req.body;

    if (!name || !usn || !branch || !semester || !phone) {
      return res.status(400).json({ success: false, message: 'All student fields are required' });
    }

    // Check duplicate USN
    const existing = await Student.findOne({ where: { usn: usn.toUpperCase() } });
    if (existing) {
      return res.status(409).json({ success: false, message: `USN "${usn}" already exists` });
    }

    const student = await Student.create({
      name: name.trim(),
      usn: usn.toUpperCase().trim(),
      branch: branch.trim(),
      semester: parseInt(semester),
      phone: phone.trim()
    });

    return res.status(201).json({
      success: true,
      message: `Student "${student.name}" added successfully`,
      student
    });

  } catch (error) {
    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ success: false, message: error.errors[0].message });
    }
    console.error('Add student error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add student' });
  }
};

/**
 * POST /students/uploadCSV
 * Bulk upload students from CSV file
 * Expected CSV columns: name, usn, branch, semester, phone
 */
const uploadCSV = async (req, res) => {
  try {
    if (!req.files || !req.files.csvFile) {
      return res.status(400).json({ success: false, message: 'Please upload a CSV file' });
    }

    const file = req.files.csvFile;
    if (!file.name.endsWith('.csv')) {
      return res.status(400).json({ success: false, message: 'Only CSV files are allowed' });
    }

    const students = [];
    const errors = [];
    let rowIndex = 1;

    // Parse CSV from buffer
    await new Promise((resolve, reject) => {
      const stream = Readable.from(file.data.toString());
      stream
        .pipe(csv({ mapHeaders: ({ header }) => header.trim().toLowerCase() }))
        .on('data', (row) => {
          rowIndex++;
          const { name, usn, branch, semester, phone } = row;

          if (!name || !usn || !branch || !semester || !phone) {
            errors.push(`Row ${rowIndex}: Missing required fields`);
            return;
          }

          const sem = parseInt(semester);
          if (isNaN(sem) || sem < 1 || sem > 8) {
            errors.push(`Row ${rowIndex}: Invalid semester value "${semester}"`);
            return;
          }

          students.push({
            name: name.trim(),
            usn: usn.toUpperCase().trim(),
            branch: branch.trim(),
            semester: sem,
            phone: phone.trim()
          });
        })
        .on('end', resolve)
        .on('error', reject);
    });

    if (students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid students found in CSV',
        errors
      });
    }

    // Bulk upsert (update if USN exists, else insert)
    let added = 0, updated = 0, skipped = 0;
    for (const s of students) {
      try {
        const [record, created] = await Student.findOrCreate({
          where: { usn: s.usn },
          defaults: s
        });
        if (created) {
          added++;
        } else {
          await record.update(s);
          updated++;
        }
      } catch (e) {
        skipped++;
        errors.push(`USN ${s.usn}: ${e.message}`);
      }
    }

    return res.json({
      success: true,
      message: `CSV processed: ${added} added, ${updated} updated, ${skipped} skipped`,
      stats: { added, updated, skipped, total: students.length },
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('CSV upload error:', error);
    return res.status(500).json({ success: false, message: 'Failed to process CSV file' });
  }
};

/**
 * GET /students
 * Get all students with pagination
 */
const getAllStudents = async (req, res) => {
  try {
    const { page = 1, limit = 50, branch, semester } = req.query;
    const where = {};
    if (branch) where.branch = branch;
    if (semester) where.semester = parseInt(semester);

    const { count, rows } = await Student.findAndCountAll({
      where,
      order: [['branch', 'ASC'], ['name', 'ASC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    return res.json({
      success: true,
      total: count,
      page: parseInt(page),
      students: rows
    });
  } catch (error) {
    console.error('Get students error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
};

/**
 * DELETE /students/:id
 * Delete a student by ID
 */
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    await student.destroy();
    return res.json({ success: true, message: `Student "${student.name}" deleted` });
  } catch (error) {
    console.error('Delete student error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete student' });
  }
};

/**
 * GET /students/stats
 * Get student statistics
 */
const getStats = async (req, res) => {
  try {
    const total = await Student.count();
    const byBranch = await Student.findAll({
      attributes: ['branch', [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']],
      group: ['branch'],
      raw: true
    });
    return res.json({ success: true, total, byBranch });
  } catch (error) {
    console.error('Stats error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get stats' });
  }
};

module.exports = { addStudent, uploadCSV, getAllStudents, deleteStudent, getStats };
