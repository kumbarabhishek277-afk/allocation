// public/js/admin.js — Admin Dashboard Logic

// ─── Auth Guard ───────────────────────────────────────────────────────────────
(async () => {
  try {
    const res = await fetch('/auth/me', { credentials: 'include' });
    const data = await res.json();
    if (!data.success || data.user.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    // Set user info in sidebar
    document.getElementById('userName').textContent = data.user.name;
    document.getElementById('userAvatar').textContent = data.user.name.charAt(0).toUpperCase();
    // Boot the dashboard
    await refreshStats();
    await Promise.all([loadStudents(), loadRooms(), loadAllocations(), populateRoomFilter()]);
  } catch (e) {
    window.location.href = '/';
  } finally {
    document.getElementById('pageLoader').classList.add('hidden');
  }
})();

// ─── Toast Notification ───────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = document.getElementById('toastIcon');
  const msgEl = document.getElementById('toastMsg');
  icon.textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  msgEl.textContent = msg;
  toast.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 4500);
}
function hideToast() {
  document.getElementById('toast').classList.remove('show');
}

// ─── Navigation ───────────────────────────────────────────────────────────────
const sectionTitles = {
  dashboard: ['Dashboard', 'Overview of the exam seat allocation system'],
  addStudent: ['Add Student', 'Register a new student manually'],
  uploadCSV: ['Upload CSV', 'Bulk import students from a CSV file'],
  studentsList: ['All Students', 'View and manage all registered students'],
  addRoom: ['Add Room', 'Register new exam rooms and view all rooms'],
  roomsList: ['All Rooms', 'View and manage exam rooms'],
  allocate: ['Auto-Allocate', 'Automatically assign seats to students'],
  viewSeats: ['Seating Chart', 'View complete seating arrangement'],
};

function navigate(sectionId, navEl) {
  // Remove active from all nav items
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  if (navEl) navEl.classList.add('active');

  // Hide all sections, show target
  document.querySelectorAll('.section').forEach(el => el.classList.remove('active'));
  document.getElementById('section-' + sectionId).classList.add('active');

  // Update topbar
  const [title, sub] = sectionTitles[sectionId] || ['', ''];
  document.getElementById('topbarTitle').textContent = title;
  document.getElementById('topbarSub').textContent = sub;

  // Lazy load data for sections
  if (sectionId === 'studentsList') loadStudents();
  if (sectionId === 'roomsList') loadRooms();
  if (sectionId === 'viewSeats') { loadAllocations(); populateRoomFilter(); }
  if (sectionId === 'addRoom') loadRoomsSidebar();

  closeSidebar();
}

// ─── Sidebar Mobile ───────────────────────────────────────────────────────────
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }
function closeSidebar() { document.getElementById('sidebar').classList.remove('open'); }

// ─── Logout ───────────────────────────────────────────────────────────────────
async function logout() {
  if (!confirm('Are you sure you want to logout?')) return;
  await fetch('/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/';
}

// ─── Refresh Dashboard Stats ──────────────────────────────────────────────────
async function refreshStats() {
  try {
    const res = await fetch('/seat/stats', { credentials: 'include' });
    const data = await res.json();
    if (!data.success) return;
    const s = data.stats;
    document.getElementById('statStudents').textContent = s.totalStudents;
    document.getElementById('statRooms').textContent = s.totalRooms;
    document.getElementById('statCapacity').textContent = s.totalCapacity;
    document.getElementById('statAllocated').textContent = s.totalAllocations;

    // Progress bar
    const pct = s.allocationRate;
    document.getElementById('allocBar').style.width = pct + '%';
    document.getElementById('allocPct').textContent = pct + '%';
    document.getElementById('allocInfo').textContent =
      s.totalAllocations > 0 ? `${s.totalAllocations} of ${s.totalStudents} students allocated` : 'No allocations yet';
    document.getElementById('remainInfo').textContent =
      s.unallocated > 0 ? `${s.unallocated} remaining` : '';

    // Update badges
    document.getElementById('studentsBadge').textContent = s.totalStudents;
    document.getElementById('roomsBadge').textContent = s.totalRooms;
  } catch (e) {}
}

// ─── Add Student ──────────────────────────────────────────────────────────────
document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addStudentBtn');
  const name = document.getElementById('s_name').value.trim();
  const usn  = document.getElementById('s_usn').value.trim();
  const branch = document.getElementById('s_branch').value;
  const semester = document.getElementById('s_semester').value;
  const phone = document.getElementById('s_phone').value.trim();

  if (!name || !usn || !branch || !semester || !phone) return showToast('All fields are required', 'error');
  if (!/^[6-9]\d{9}$/.test(phone)) return showToast('Enter a valid 10-digit phone number', 'error');

  btn.disabled = true; btn.textContent = 'Adding…';
  try {
    const res = await fetch('/students/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name, usn, branch, semester, phone })
    });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      document.getElementById('addStudentForm').reset();
      refreshStats();
    } else {
      showToast(data.message, 'error');
    }
  } catch (err) { showToast('Network error', 'error'); }
  finally { btn.disabled = false; btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg> Add Student'; }
});

// ─── Load Students Table ──────────────────────────────────────────────────────
async function loadStudents() {
  const tbody = document.getElementById('studentsTableBody');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-muted)">Loading…</td></tr>';
  try {
    const res = await fetch('/students?limit=200', { credentials: 'include' });
    const data = await res.json();
    document.getElementById('studentsCountLabel').textContent = `${data.total} students registered`;
    if (!data.students.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">🎓</div><h3>No students yet</h3><p>Add students manually or upload a CSV</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.students.map((s, i) => `
      <tr>
        <td style="color:var(--text-muted);font-size:0.78rem">${i + 1}</td>
        <td><strong>${esc(s.name)}</strong></td>
        <td><code style="font-size:0.8rem;background:#f1f5f9;padding:2px 6px;border-radius:4px">${esc(s.usn)}</code></td>
        <td><span class="badge badge-blue">${esc(s.branch)}</span></td>
        <td><span class="badge badge-purple">Sem ${s.semester}</span></td>
        <td style="color:var(--text-muted)">${esc(s.phone)}</td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="deleteStudent(${s.id}, '${esc(s.name)}')">🗑</button>
        </td>
      </tr>`).join('');
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--error);padding:30px">Failed to load students</td></tr>';
  }
}

async function deleteStudent(id, name) {
  if (!confirm(`Delete student "${name}"? This cannot be undone.`)) return;
  try {
    const res = await fetch(`/students/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) { showToast(data.message, 'success'); loadStudents(); refreshStats(); }
    else showToast(data.message, 'error');
  } catch { showToast('Failed to delete student', 'error'); }
}

// ─── CSV Upload ───────────────────────────────────────────────────────────────
let selectedCSVFile = null;

function handleCSVSelect(input) {
  const file = input.files[0];
  if (!file) return;
  selectedCSVFile = file;
  document.getElementById('csvFileName').textContent = file.name;
  document.getElementById('csvFileSize').textContent = (file.size / 1024).toFixed(1) + ' KB';
  document.getElementById('csvPreview').style.display = 'block';
}

function clearCSV() {
  selectedCSVFile = null;
  document.getElementById('csvInput').value = '';
  document.getElementById('csvPreview').style.display = 'none';
}

// Drag and drop
const dropZone = document.getElementById('dropZone');
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault(); dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.name.endsWith('.csv')) {
    selectedCSVFile = file;
    document.getElementById('csvFileName').textContent = file.name;
    document.getElementById('csvFileSize').textContent = (file.size / 1024).toFixed(1) + ' KB';
    document.getElementById('csvPreview').style.display = 'block';
  } else {
    showToast('Please drop a .csv file', 'error');
  }
});

async function uploadCSV() {
  if (!selectedCSVFile) return showToast('No file selected', 'error');
  const btn = document.getElementById('uploadBtn');
  btn.disabled = true; btn.textContent = 'Uploading…';
  try {
    const fd = new FormData();
    fd.append('csvFile', selectedCSVFile);
    const res = await fetch('/students/uploadCSV', { method: 'POST', credentials: 'include', body: fd });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      clearCSV();
      refreshStats();
      loadStudents();
    } else {
      showToast(data.message, 'error');
    }
  } catch { showToast('Upload failed', 'error'); }
  finally { btn.disabled = false; btn.textContent = '📤 Upload & Import Students'; }
}

// ─── Add Room ─────────────────────────────────────────────────────────────────
document.getElementById('addRoomForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addRoomBtn');
  const room_name = document.getElementById('r_name').value.trim();
  const capacity = document.getElementById('r_capacity').value;
  if (!room_name || !capacity) return showToast('Room name and capacity are required', 'error');
  btn.disabled = true; btn.textContent = 'Adding…';
  try {
    const res = await fetch('/rooms/add', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ room_name, capacity })
    });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      document.getElementById('addRoomForm').reset();
      loadRoomsSidebar(); refreshStats();
    } else showToast(data.message, 'error');
  } catch { showToast('Failed to add room', 'error'); }
  finally { btn.disabled = false; btn.textContent = '🏛 Add Room'; }
});

async function loadRoomsSidebar() {
  const tbody = document.getElementById('roomsTableBody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted)">Loading…</td></tr>';
  try {
    const res = await fetch('/rooms', { credentials: 'include' });
    const data = await res.json();
    document.getElementById('roomsCountLabel').textContent = `${data.total} rooms registered`;
    if (!data.rooms.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted)">No rooms yet</td></tr>';
      return;
    }
    tbody.innerHTML = data.rooms.map(r => `
      <tr>
        <td><strong>${esc(r.room_name)}</strong></td>
        <td>${r.capacity}</td>
        <td><span class="badge badge-orange">${r.allocated}</span></td>
        <td><span class="badge badge-green">${r.available}</span></td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteRoom(${r.id},'${esc(r.room_name)}')">🗑</button></td>
      </tr>`).join('');
  } catch { }
}

async function loadRooms() {
  const tbody = document.getElementById('roomsListBody');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-muted)">Loading…</td></tr>';
  try {
    const res = await fetch('/rooms', { credentials: 'include' });
    const data = await res.json();
    document.getElementById('roomsListLabel').textContent = `${data.total} rooms registered`;
    if (!data.rooms.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">🏛️</div><h3>No rooms yet</h3><p>Add exam rooms to get started</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.rooms.map((r, i) => {
      const pct = Math.round((r.allocated / r.capacity) * 100);
      const status = r.allocated === 0 ? 'badge-blue' : r.allocated >= r.capacity ? 'badge-red' : 'badge-green';
      const statusText = r.allocated === 0 ? 'Empty' : r.allocated >= r.capacity ? 'Full' : 'Partial';
      return `<tr>
        <td style="color:var(--text-muted)">${i + 1}</td>
        <td><strong>${esc(r.room_name)}</strong></td>
        <td>${r.capacity}</td>
        <td><span class="badge badge-orange">${r.allocated}</span></td>
        <td><span class="badge badge-green">${r.available}</span></td>
        <td><span class="badge ${status}">${statusText}</span></td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteRoom(${r.id},'${esc(r.room_name)}')">🗑 Delete</button></td>
      </tr>`;
    }).join('');
  } catch { }
}

async function deleteRoom(id, name) {
  if (!confirm(`Delete room "${name}"?`)) return;
  try {
    const res = await fetch(`/rooms/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (data.success) { showToast(data.message, 'success'); loadRooms(); loadRoomsSidebar(); refreshStats(); }
    else showToast(data.message, 'error');
  } catch { showToast('Failed to delete room', 'error'); }
}

// ─── Seat Allocation ──────────────────────────────────────────────────────────
async function allocateSeats() {
  if (!confirm('Run automatic seat allocation? Students will be randomly assigned avoiding same-branch clustering.')) return;
  showToast('Allocating seats…', 'info');
  try {
    const res = await fetch('/seat/allocate', { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      refreshStats();
      loadAllocations();
    } else showToast(data.message, 'error');
  } catch { showToast('Allocation failed', 'error'); }
}

async function resetAllocations() {
  if (!confirm('⚠️ Reset ALL seat allocations? This cannot be undone.')) return;
  try {
    const res = await fetch('/seat/reset', { method: 'POST', credentials: 'include' });
    const data = await res.json();
    if (data.success) { showToast(data.message, 'success'); refreshStats(); loadAllocations(); }
    else showToast(data.message, 'error');
  } catch { showToast('Reset failed', 'error'); }
}

// ─── Load Allocations ─────────────────────────────────────────────────────────
async function loadAllocations() {
  const tbody = document.getElementById('seatingTableBody');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-muted)">Loading…</td></tr>';
  try {
    const roomId = document.getElementById('roomFilter').value;
    const url = '/seat/view' + (roomId ? `?room_id=${roomId}` : '');
    const res = await fetch(url, { credentials: 'include' });
    const data = await res.json();
    document.getElementById('seatingSubtitle').textContent = `${data.total} seats allocated`;
    if (!data.allocations.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">🪑</div><h3>No seats allocated</h3><p>Run auto-allocate to assign seats</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = data.allocations.map(a => `
      <tr>
        <td><span class="seat-pill">${a.seat_no}</span></td>
        <td><strong>${esc(a.student.name)}</strong></td>
        <td><code style="font-size:0.8rem;background:#f1f5f9;padding:2px 6px;border-radius:4px">${esc(a.student.usn)}</code></td>
        <td><span class="badge badge-blue">${esc(a.student.branch)}</span></td>
        <td><span class="badge badge-purple">Sem ${a.student.semester}</span></td>
        <td><strong>${esc(a.room.room_name)}</strong></td>
        <td style="color:var(--text-muted)">${esc(a.student.phone)}</td>
      </tr>`).join('');
  } catch { tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--error);padding:30px">Failed to load allocations</td></tr>'; }
}

async function populateRoomFilter() {
  try {
    const res = await fetch('/rooms', { credentials: 'include' });
    const data = await res.json();
    const sel = document.getElementById('roomFilter');
    const current = sel.value;
    sel.innerHTML = '<option value="">All Rooms</option>' +
      data.rooms.map(r => `<option value="${r.id}" ${r.id == current ? 'selected' : ''}>${esc(r.room_name)}</option>`).join('');
  } catch {}
}

// ─── Export PDF ───────────────────────────────────────────────────────────────
function exportPDF() {
  const table = document.getElementById('seatingTable');
  const rows = table.querySelectorAll('tbody tr');
  if (!rows.length || rows[0].cells.length === 1) {
    return showToast('No seating data to export', 'error');
  }

  const printWin = window.open('', '_blank');
  printWin.document.write(`<!DOCTYPE html><html><head>
    <title>SeatSmart — Seating Arrangement</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #1e293b; }
      h1 { font-size: 1.4rem; margin-bottom: 4px; }
      p { color: #64748b; font-size: 0.85rem; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
      th { background: #1e293b; color: white; padding: 10px 12px; text-align: left; }
      td { padding: 9px 12px; border-bottom: 1px solid #e2e8f0; }
      tr:nth-child(even) td { background: #f8fafc; }
      @media print { body { padding: 10px; } }
    </style>
  </head><body>
    <h1>🎓 SeatSmart — Exam Seating Arrangement</h1>
    <p>Generated on ${new Date().toLocaleString('en-IN')}</p>
    <table>
      <thead><tr>
        <th>Seat No</th><th>Student Name</th><th>USN</th><th>Branch</th><th>Sem</th><th>Room</th><th>Phone</th>
      </tr></thead>
      <tbody>${Array.from(rows).map(row =>
        '<tr>' + Array.from(row.cells).map(c => `<td>${c.textContent.trim()}</td>`).join('') + '</tr>'
      ).join('')}</tbody>
    </table>
  </body></html>`);
  printWin.document.close();
  setTimeout(() => { printWin.print(); }, 500);
}

// ─── Utility ──────────────────────────────────────────────────────────────────
function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
