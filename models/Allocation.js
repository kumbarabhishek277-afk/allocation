// models/Allocation.js - Seat allocation model
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Student = require('./Student');
const Room = require('./Room');

const Allocation = sequelize.define('Allocation', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  student_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Student, key: 'id' }
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: Room, key: 'id' }
  },
  seat_no: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  tableName: 'allocations',
  indexes: [
    { unique: true, fields: ['student_id'] },
    { unique: true, fields: ['room_id', 'seat_no'] }
  ]
});

// Associations
Allocation.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });
Allocation.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
Student.hasOne(Allocation, { foreignKey: 'student_id', as: 'allocation' });
Room.hasMany(Allocation, { foreignKey: 'room_id', as: 'allocations' });

module.exports = Allocation;
