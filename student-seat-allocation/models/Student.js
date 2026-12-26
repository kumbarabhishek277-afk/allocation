// models/Student.js - Student model
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Student = sequelize.define('Student', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Student name is required' }
    }
  },
  usn: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: { msg: 'USN already exists' },
    validate: {
      notEmpty: { msg: 'USN is required' }
    }
  },
  branch: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Branch is required' }
    }
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: 1, msg: 'Semester must be at least 1' },
      max: { args: 8, msg: 'Semester cannot exceed 8' }
    }
  },
  phone: {
    type: DataTypes.STRING(15),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Phone is required' }
    }
  }
}, {
  tableName: 'students'
});

module.exports = Student;
