// models/Room.js - Exam room model
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: { msg: 'Room name already exists' },
    validate: {
      notEmpty: { msg: 'Room name is required' }
    }
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: 1, msg: 'Capacity must be at least 1' },
      max: { args: 200, msg: 'Capacity cannot exceed 200' }
    }
  }
}, {
  tableName: 'rooms'
});

module.exports = Room;
