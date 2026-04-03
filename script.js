const API_BASE = "http://localhost:8080/EMPLOYEE-MANAGEMENT-SYSTEM/api";

let currentUser = null;
let currentRole = null;

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const adminSection = document.getElementById("adminSection");
const employeeSection = document.getElementById("employeeSection");

const loginForm = document.getElementById("loginForm");
const employeeForm = document.getElementById("employeeForm");
const leaveForm = document.getElementById("leaveForm");

const loginMessage = document.getElementById("loginMessage");
const employeeMessage = document.getElementById("employeeMessage");
const attendanceMessage = document.getElementById("attendanceMessage");
const leaveMessage = document.getElementById("leaveMessage");

document.addEventListener("DOMContentLoaded", () => {
  attachLoginEvent();
  attachEmployeeEvent();
  attachLeaveEvent();
  attachLogoutEvent();
  attachAttendanceEvents();
  checkSession();
});

function showMessage(el, msg, color = "green") {
  if (!el) return;
  el.textContent = msg;
  el.style.color = color;
}

function safeValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : "";
}

/* ================= LOGIN ================= */

function attachLoginEvent() {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const role = safeValue("role");
    const username = safeValue("username");
    const password = safeValue("password");

    if (!role || !username || !password) {
      showMessage(loginMessage, "All fields required", "red");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/login.php`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ role, username, password })
      });

      const data = await res.json();

      if (data.success) {
        currentUser = data.user;
        currentRole = data.role;
        renderDashboard();
      } else {
        showMessage(loginMessage, data.message, "red");
      }

    } catch {
      showMessage(loginMessage, "Server error", "red");
    }
  });
}



/* ================= SESSION ================= */

async function checkSession() {
  try {
    const res = await fetch(`${API_BASE}/get_profile.php`);
    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      currentRole = data.role;
      renderDashboard();
    }
  } catch {}
}

/* ================= DASHBOARD ================= */

function renderDashboard() {
  loginSection.classList.add("hidden");
  dashboardSection.classList.remove("hidden");

  document.getElementById("dashboardTitle").textContent =
    currentRole === "admin" ? "Admin Dashboard" : "Employee Dashboard";

  document.getElementById("welcomeText").textContent =
    `Welcome ${currentUser.empName}`;

  if (currentRole === "admin") {
    adminSection.classList.remove("hidden");
    employeeSection.classList.add("hidden");
    loadEmployees();
    loadLeaves();
  } else {
    adminSection.classList.add("hidden");
    employeeSection.classList.remove("hidden");
    renderProfile();
    loadMyAttendance();
    loadMyLeaves();
  }

  loadStats();
}

/* ================= LOGOUT ================= */

function attachLogoutEvent() {
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await fetch(`${API_BASE}/logout.php`);
    location.reload();
  });
}

/* ================= STATS ================= */

async function loadStats() {
  const res = await fetch(`${API_BASE}/stats.php`);
  const data = await res.json();

  if (data.success) {
    document.getElementById("totalEmployees").textContent = data.totalEmployees;
    document.getElementById("totalAttendance").textContent = data.totalAttendance;
    document.getElementById("totalLeaves").textContent = data.totalLeaves;
  }
}

/* ================= EMPLOYEE ================= */

function attachEmployeeEvent() {
  if (!employeeForm) return;

  employeeForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const emp = {
      empId: safeValue("empId"),
      username: safeValue("empUsername"),
      password: safeValue("empPassword"),
      empName: safeValue("empName"),
      empGender: safeValue("empGender"),
      empDept: safeValue("empDept"),
      empRole: safeValue("empRole"),
      empSalary: safeValue("empSalary"),
      empEmail: safeValue("empEmail"),
      empPhone: safeValue("empPhone"),
      empDate: safeValue("empDate"),
      empAddress: safeValue("empAddress")
    };

    const res = await fetch(`${API_BASE}/add_employee.php`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(emp)
    });

    const data = await res.json();
    showMessage(employeeMessage, data.message, data.success ? "green" : "red");

    if (data.success) {
      employeeForm.reset();
      loadEmployees();
    }
  });
}

async function loadEmployees() {
  const res = await fetch(`${API_BASE}/get_employees.php`);
  const data = await res.json();

  const tbody = document.getElementById("employeeTableBody");
  tbody.innerHTML = "";

  data.employees.forEach(emp => {
    tbody.innerHTML += `
      <tr>
        <td>${emp.empId}</td>
        <td>${emp.empName}</td>
        <td>${emp.empDept}</td>
        <td>${emp.empRole}</td>
        <td>${emp.empEmail}</td>
        <td><button onclick="deleteEmployee('${emp.empId}')">Delete</button></td>
      </tr>
    `;
  });
}

async function deleteEmployee(id) {
  await fetch(`${API_BASE}/delete_employee.php?empId=${id}`);
  loadEmployees();
}

/* ================= PROFILE ================= */

function renderProfile() {
  const box = document.getElementById("profileBox");

  box.innerHTML = `
    <p>ID: ${currentUser.empId}</p>
    <p>Name: ${currentUser.empName}</p>
    <p>Dept: ${currentUser.empDept}</p>
    <p>Role: ${currentUser.empRole}</p>
  `;
}

/* ================= ATTENDANCE ================= */

function attachAttendanceEvents() {
  document.getElementById("checkInBtn").onclick = () => getLocationAndMark("In");
  document.getElementById("checkOutBtn").onclick = () => getLocationAndMark("Out");
}
function getLocationAndMark(type) {

  if (!navigator.geolocation) {
    showMessage(attendanceMessage, "Location not supported", "red");
    return;
  }

  navigator.geolocation.getCurrentPosition(async (position) => {

    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    const res = await fetch(`${API_BASE}/mark_attendance.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        empId: currentUser.empId,
        type: type,
        lat: lat,
        lng: lng
      })
    });

    const data = await res.json();

    showMessage(attendanceMessage, data.message, data.success ? "green" : "red");

    loadMyAttendance();

  }, () => {
    showMessage(attendanceMessage, "Allow location access", "red");
  });
}

async function markAttendance(type) {
  const res = await fetch(`${API_BASE}/mark_attendance.php`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
      empId: currentUser.empId,
      type
    })
  });

  const data = await res.json();
  showMessage(attendanceMessage, data.message, data.success ? "green" : "red");

  loadMyAttendance();
}

async function loadMyAttendance() {
  const res = await fetch(`${API_BASE}/get_attendance.php`);
  const data = await res.json();

  const tbody = document.getElementById("myAttendanceTableBody");
  tbody.innerHTML = "";

  data.attendance.forEach(item => { 
    tbody.innerHTML += `
      <tr>
        <td>${item.type}</td>
        <td>${item.time}</td>
      </tr>
    `;
  });
}

/* ================= LEAVE ================= */

function attachLeaveEvent() {
  leaveForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fromDate = safeValue("fromDate");
    const toDate = safeValue("toDate");
    const reason = safeValue("leaveReason");

    const res = await fetch(`${API_BASE}/apply_leave.php`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        empId: currentUser.empId,
        empName: currentUser.empName,
        fromDate,
        toDate,
        reason
      })
    });

    const data = await res.json();
    showMessage(leaveMessage, data.message, data.success ? "green" : "red");

    if (data.success) {
      leaveForm.reset();
      loadMyLeaves();
    }
  });
}

async function loadMyLeaves() {
  const res = await fetch(`${API_BASE}/get_leaves.php`);
  const data = await res.json();

  const tbody = document.getElementById("myLeaveTableBody");
  tbody.innerHTML = "";

  data.leaves.forEach(l => {
    tbody.innerHTML += `
      <tr>
        <td>${l.fromDate}</td>
        <td>${l.toDate}</td>
        <td>${l.reason}</td>
        <td>${l.status}</td>
      </tr>
    `;
  });
}

/* ================= ADMIN LEAVES ================= */

async function loadLeaves() {
  const res = await fetch(`${API_BASE}/get_leaves.php`);
  const data = await res.json();

  const tbody = document.getElementById("leaveTableBody");
  tbody.innerHTML = "";

  data.leaves.forEach(l => {
    tbody.innerHTML += `
      <tr>
        <td>${l.empId}</td>
        <td>${l.empName}</td>
        <td>${l.fromDate}</td>
        <td>${l.toDate}</td>
        <td>${l.reason}</td>
        <td>${l.status}</td>
        <td>
          <button onclick="updateLeaveStatus('${l.id}','Approved')">Approve</button>
          <button onclick="updateLeaveStatus('${l.id}','Rejected')">Reject</button>
        </td>
      </tr>
    `;
  });
}

async function updateLeaveStatus(id, status) {
  await fetch(`${API_BASE}/update_leave_status.php`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ id, status })
  });

  loadLeaves();
}