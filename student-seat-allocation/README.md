# 🎓 SeatSmart — Student Seat Allocation System

A full-stack web application for automating exam seat allocation in colleges.
Built with **Node.js + Express + MySQL + Vanilla JS**.

---

## 📁 Folder Structure

```
student-seat-allocation/
├── config/
│   └── db.js                # Sequelize DB connection
├── controllers/
│   ├── authController.js    # Register, login, logout
│   ├── studentController.js # Student CRUD + CSV upload
│   ├── roomController.js    # Room CRUD
│   └── seatController.js    # Allocation logic
├── middleware/
│   └── auth.js              # Session auth middleware
├── models/
│   ├── User.js              # Users table model
│   ├── Student.js           # Students table model
│   ├── Room.js              # Rooms table model
│   └── Allocation.js        # Allocations table model
├── routes/
│   ├── auth.js              # /auth/* routes
│   ├── students.js          # /students/* routes
│   ├── rooms.js             # /rooms/* routes
│   └── seats.js             # /seat/* routes
├── public/
│   ├── css/
│   │   ├── auth.css         # Login/register styles
│   │   ├── admin.css        # Admin dashboard styles
│   │   └── student.css      # Student panel styles
│   ├── js/
│   │   └── admin.js         # Admin dashboard logic
│   ├── login.html           # Login page
│   ├── register.html        # Register page
│   ├── admin.html           # Admin dashboard
│   └── student.html         # Student seat view
├── schema.sql               # Database schema (run first!)
├── sample_students.csv      # Sample CSV for testing
├── server.js                # Main Express app
├── package.json
├── .env.example             # Environment variable template
└── README.md
```

---

## ⚙️ Prerequisites

- **Node.js** v18+ — https://nodejs.org
- **MySQL** v8+ — https://dev.mysql.com/downloads/
- **npm** (comes with Node.js)

---

## 🚀 Setup Instructions

### Step 1 — Clone / Extract project

```bash
cd student-seat-allocation
```

### Step 2 — Install dependencies

```bash
npm install
```

### Step 3 — Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=seat_allocation_db
DB_PORT=3306
SESSION_SECRET=change_this_to_a_random_secret
PORT=3000
```

### Step 4 — Set up the database

Open MySQL CLI or MySQL Workbench and run:

```sql
-- In MySQL CLI:
mysql -u root -p < schema.sql
```

**Or** paste the contents of `schema.sql` into MySQL Workbench and execute.

This creates:
- `seat_allocation_db` database
- `users`, `students`, `rooms`, `allocations` tables
- A default admin account
- Useful views (`v_seating_arrangement`, `v_room_occupancy`)

### Step 5 — Start the server

```bash
npm start
# OR for development with auto-reload:
npm run dev
```

### Step 6 — Open in browser

```
http://localhost:3000
```

---

## 🔐 Default Admin Login

| Field    | Value        |
|----------|--------------|
| Phone    | `9000000000` |
| Password | `Admin@123`  |

> ⚠️ Change this immediately in production!

---

## 🖥️ Pages & URLs

| URL           | Description              |
|---------------|--------------------------|
| `/`           | Login page               |
| `/register`   | Registration page        |
| `/admin`      | Admin dashboard          |
| `/student`    | Student seat view panel  |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint          | Description         | Access   |
|--------|-------------------|---------------------|----------|
| POST   | `/auth/register`  | Register new user   | Public   |
| POST   | `/auth/login`     | Login               | Public   |
| POST   | `/auth/logout`    | Logout              | Auth     |
| GET    | `/auth/me`        | Get session user    | Auth     |

### Students
| Method | Endpoint               | Description          | Access |
|--------|------------------------|----------------------|--------|
| POST   | `/students/add`        | Add single student   | Admin  |
| POST   | `/students/uploadCSV`  | Bulk CSV import      | Admin  |
| GET    | `/students`            | List all students    | Admin  |
| DELETE | `/students/:id`        | Delete student       | Admin  |

### Rooms
| Method | Endpoint        | Description     | Access |
|--------|-----------------|-----------------|--------|
| POST   | `/rooms/add`    | Add new room    | Admin  |
| GET    | `/rooms`        | List all rooms  | Auth   |
| DELETE | `/rooms/:id`    | Delete room     | Admin  |

### Seats
| Method | Endpoint               | Description              | Access   |
|--------|------------------------|--------------------------|----------|
| GET    | `/seat/allocate`       | Auto-allocate all seats  | Admin    |
| POST   | `/seat/reset`          | Reset all allocations    | Admin    |
| GET    | `/seat/view`           | View seating chart       | Auth     |
| GET    | `/seat/student/:phone` | Student's own seat       | Auth     |
| GET    | `/seat/stats`          | Dashboard stats          | Auth     |

---

## 🧠 Seat Allocation Algorithm

1. **Fetch** all students grouped by branch
2. **Shuffle** each branch group randomly
3. **Interleave** branches in round-robin: CSE→ISE→ECE→ME→CSE→…
   - This prevents same-branch students from sitting adjacent (anti-cheating)
4. **Fill rooms** sequentially respecting capacity limits
5. **Bulk insert** all `(student_id, room_id, seat_no)` records

---

## 📋 CSV Upload Format

Your CSV file must have these exact column headers (case-insensitive):

```csv
name,usn,branch,semester,phone
Aarav Kumar,1SI21CS001,CSE,5,9876543201
Priya Sharma,1SI21CS002,CSE,5,9876543202
```

Use the included `sample_students.csv` to test bulk upload.

---

## 🔧 Troubleshooting

| Issue | Fix |
|-------|-----|
| `ER_ACCESS_DENIED_ERROR` | Check DB_USER and DB_PASSWORD in `.env` |
| `ER_BAD_DB_ERROR` | Run `schema.sql` first to create the database |
| Port 3000 already in use | Change `PORT=3001` in `.env` |
| Session not persisting | Ensure `SESSION_SECRET` is set in `.env` |
| CSV upload fails | Check file has correct headers; max size 5MB |

---

## 🛠️ Tech Stack

| Layer       | Technology              |
|-------------|-------------------------|
| Backend     | Node.js + Express.js    |
| ORM         | Sequelize               |
| Database    | MySQL 8                 |
| Auth        | express-session + bcryptjs |
| File Upload | express-fileupload      |
| CSV Parsing | csv-parser              |
| Frontend    | HTML5 + CSS3 + Vanilla JS |
| Fonts       | Google Fonts (DM Sans + DM Serif Display) |

---

## 📄 License

MIT — Free for academic and educational use.
