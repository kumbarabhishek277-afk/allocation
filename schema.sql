-- ============================================================
--  SeatSmart — Student Seat Allocation System
--  Database Schema (MySQL)
--  Run this BEFORE starting the application
-- ============================================================

-- Create and select database
CREATE DATABASE IF NOT EXISTS seat_allocation_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE seat_allocation_db;

-- ─── Table: users ─────────────────────────────────────────────
-- Stores login credentials for both admins and students
CREATE TABLE IF NOT EXISTS users (
  id          INT           NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)  NOT NULL,
  phone       VARCHAR(15)   NOT NULL,
  password    VARCHAR(255)  NOT NULL,          -- bcrypt hashed
  role        ENUM('admin','student') NOT NULL DEFAULT 'student',
  createdAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Table: students ──────────────────────────────────────────
-- Stores student academic information
CREATE TABLE IF NOT EXISTS students (
  id          INT           NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100)  NOT NULL,
  usn         VARCHAR(20)   NOT NULL,          -- University Seat Number
  branch      VARCHAR(50)   NOT NULL,
  semester    TINYINT       NOT NULL CHECK (semester BETWEEN 1 AND 8),
  phone       VARCHAR(15)   NOT NULL,
  createdAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_students_usn (usn),
  INDEX idx_students_branch (branch),
  INDEX idx_students_phone  (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Table: rooms ─────────────────────────────────────────────
-- Stores exam halls / classrooms
CREATE TABLE IF NOT EXISTS rooms (
  id          INT           NOT NULL AUTO_INCREMENT,
  room_name   VARCHAR(50)   NOT NULL,
  capacity    SMALLINT      NOT NULL CHECK (capacity BETWEEN 1 AND 200),
  createdAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_rooms_name (room_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Table: allocations ───────────────────────────────────────
-- Maps each student to a room + seat number
CREATE TABLE IF NOT EXISTS allocations (
  id          INT           NOT NULL AUTO_INCREMENT,
  student_id  INT           NOT NULL,
  room_id     INT           NOT NULL,
  seat_no     SMALLINT      NOT NULL,
  createdAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_alloc_student   (student_id),          -- one seat per student
  UNIQUE KEY uq_alloc_room_seat (room_id, seat_no),    -- no duplicate seats in a room
  CONSTRAINT fk_alloc_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
  CONSTRAINT fk_alloc_room    FOREIGN KEY (room_id)    REFERENCES rooms    (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ─── Seed: default admin account ──────────────────────────────
-- Password: Admin@123  (bcrypt hash of this value)
INSERT IGNORE INTO users (name, phone, password, role) VALUES
('Admin', '9000000000', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCgfl6V/vBMBNNSfMEjQhVS', 'admin');
-- ⚠️  Change the admin phone and password immediately after first login!

-- ─── Sample rooms (optional) ──────────────────────────────────
-- INSERT IGNORE INTO rooms (room_name, capacity) VALUES
--   ('Hall A', 60), ('Hall B', 60), ('Room 101', 40),
--   ('Room 102', 40), ('Room 201', 50), ('Room 202', 50);

-- ─── Views ────────────────────────────────────────────────────
-- Helpful view: complete seating arrangement
CREATE OR REPLACE VIEW v_seating_arrangement AS
SELECT
  a.id          AS allocation_id,
  r.room_name,
  r.capacity    AS room_capacity,
  a.seat_no,
  s.name        AS student_name,
  s.usn,
  s.branch,
  s.semester,
  s.phone       AS student_phone
FROM allocations a
JOIN students s ON a.student_id = s.id
JOIN rooms    r ON a.room_id    = r.id
ORDER BY r.room_name, a.seat_no;

-- Helpful view: room occupancy summary
CREATE OR REPLACE VIEW v_room_occupancy AS
SELECT
  r.id,
  r.room_name,
  r.capacity,
  COUNT(a.id)              AS allocated,
  r.capacity - COUNT(a.id) AS available,
  ROUND(COUNT(a.id) / r.capacity * 100, 1) AS occupancy_pct
FROM rooms r
LEFT JOIN allocations a ON r.id = a.room_id
GROUP BY r.id, r.room_name, r.capacity
ORDER BY r.room_name;
