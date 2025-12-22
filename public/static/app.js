// Library Work Automate - Frontend JavaScript
// Complete implementation with Supabase integration

// Global State
let studentRecords = [];
let bookings = [];
let paymentRecords = [];
let paymentOverrides = [];
let attendanceRecords = [];
let librarySettings = null;
let loggedInStudentMobile = null;
let TOTAL_SEATS = 50;
const MAX_SEATS = 500;
const SHIFTS = 4;
const DEFAULT_RATE_PER_SHIFT = 300;
const LIBRARY_QR_CODE = 'LibraryWorkAutomate_StaticQR_v1';

const shiftTimes = { 1: "6AM-10AM", 2: "10AM-2PM", 3: "2PM-6PM", 4: "6PM-10PM" };
const shiftIndexToTime = { 
    1: {start: '6AM', end: '10AM'}, 
    2: {start: '10AM', end: '2PM'}, 
    3: {start: '2PM', end: '6PM'}, 
    4: {start: '6PM', end: '10PM'} 
};

// Admin controls for seat count
let clickCounter = 0;
let clickTimer = null;
const SECRET_CLICKS_REQUIRED = 6;
const MAX_CLICK_DELAY = 400;

// DOM Elements
const loginPanel = document.getElementById('loginPanel');
const mainPanel = document.getElementById('mainPanel');
const dashboardPanel = document.getElementById('dashboardPanel');
const studentDashboardPanel = document.getElementById('studentDashboardPanel');
const studentViewPanel = document.getElementById('studentViewPanel');
const wowViewPanel = document.getElementById('wowViewPanel');
const seatGraphPanel = document.getElementById('seatGraphPanel');
const payDetailsPanel = document.getElementById('payDetailsPanel');
const settingsPanel = document.getElementById('settingsPanel');
const attendanceViewPanel = document.getElementById('attendanceViewPanel');
const payActionPanel = document.getElementById('payActionPanel');
const pDetailsPanel = document.getElementById('pDetailsPanel');
const studentPaymentPanel = document.getElementById('studentPaymentPanel');

// Initialize app
async function initApp() {
    await loadAllData();
    setupEventListeners();
}

// API Helper
async function apiCall(endpoint, options = {}) {
    const response = await fetch(`/api${endpoint}`, {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'API call failed');
    }
    
    return response.json();
}

// Load all data from API
async function loadAllData() {
    try {
        studentRecords = await apiCall('/students');
        bookings = await apiCall('/bookings');
        paymentRecords = await apiCall('/payments');
        paymentOverrides = await apiCall('/payment-overrides');
        attendanceRecords = await apiCall('/attendance');
        librarySettings = await apiCall('/settings');
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Event Listeners
function setupEventListeners() {
    // Login
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('owner-tab').addEventListener('click', () => switchTab('owner'));
    document.getElementById('student-tab').addEventListener('click', () => switchTab('student'));
    
    // Dashboard buttons
    document.getElementById('studentsDataBtn').addEventListener('click', showStudentView);
    document.getElementById('wowBtn').addEventListener('click', showWowView);
    document.getElementById('seatGraphBtn').addEventListener('click', showSeatGraph);
    document.getElementById('payDetailsBtn').addEventListener('click', showPayDetails);
    document.getElementById('qrLocationBtn').addEventListener('click', showSettings);
    document.getElementById('attendanceBtn').addEventListener('click', showAttendanceView);
    document.getElementById('makePaymentBtn').addEventListener('click', showPayAction);
    
    // Back buttons
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('backToDashboardBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromWowBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromSeatsBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromPayDetailsBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromSetupBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromAttendanceLogBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromPayActionBtn').addEventListener('click', backToDashboard);
    document.getElementById('backFromPDetailsBtn').addEventListener('click', () => {
        pDetailsPanel.style.display = 'none';
        payActionPanel.style.display = 'block';
    });
    
    // Student form
    document.getElementById('toggleFormBtn').addEventListener('click', () => {
        const form = document.getElementById('studentForm');
        form.style.display = form.style.display === 'none' ? 'grid' : 'none';
    });
    document.getElementById('studentForm').addEventListener('submit', handleAddStudent);
    
    // Settings buttons
    document.getElementById('generateQRBtn').addEventListener('click', generateQRCode);
    document.getElementById('setLocationBtn').addEventListener('click', setGPSLocation);
    
    // Seat count control
    document.getElementById('setSeatsButton').addEventListener('click', updateSeatCount);
    
    // Payment Action buttons
    document.getElementById('pDetailsBtn').addEventListener('click', showPDetails);
    document.getElementById('pPrintBtn').addEventListener('click', () => {
        renderPDetailsFullYearView();
        pDetailsPanel.style.display = 'block';
        payActionPanel.style.display = 'none';
        setTimeout(() => window.print(), 100);
    });
    
    // Payment modal
    document.getElementById('paymentForm').addEventListener('submit', handlePaymentSubmit);
    document.getElementById('partialPaymentRadio').addEventListener('change', togglePartialInput);
    document.getElementById('fullPaymentRadio').addEventListener('change', togglePartialInput);
    
    // Payment override modal
    document.getElementById('paymentOverrideForm').addEventListener('submit', handlePaymentOverride);
    document.getElementById('clearOverrideBtn').addEventListener('click', clearPaymentOverride);
    
    // Student action modal
    document.getElementById('closeStudentActionModal').addEventListener('click', () => {
        document.getElementById('studentActionModal').style.display = 'none';
    });
    document.getElementById('replaceStudentForm').addEventListener('submit', handleReplaceStudent);
    
    // Student dashboard
    document.getElementById('studentLogoutBtn').addEventListener('click', logout);
    document.getElementById('studentAttendanceBtn').addEventListener('click', handleStudentAttendance);
    document.getElementById('studentPaymentBtn').addEventListener('click', showStudentPayment);
    document.getElementById('studentHistoryBtn').addEventListener('click', showStudentHistory);
    document.getElementById('backFromStudentPaymentBtn').addEventListener('click', () => {
        studentPaymentPanel.style.display = 'none';
        studentDashboardPanel.style.display = 'block';
    });
    
    // Attendance detail view
    document.getElementById('backToLogBtn').addEventListener('click', () => {
        document.getElementById('detailedAttendancePanel').style.display = 'none';
        document.getElementById('attendanceLogPanel').style.display = 'block';
    });
}

// Login handler
async function handleLogin(e) {
    e.preventDefault();
    const mobile = document.getElementById('mobile').value;
    const password = document.getElementById('password').value;
    const type = document.getElementById('loginType').value;
    
    try {
        const result = await apiCall('/login', {
            method: 'POST',
            body: JSON.stringify({ mobile, password, type })
        });
        
        if (result.success) {
            loginPanel.style.display = 'none';
            mainPanel.style.display = 'block';
            
            if (result.type === 'owner') {
                dashboardPanel.style.display = 'block';
                document.getElementById('welcomeText').textContent = 'Welcome Owner';
            } else {
                loggedInStudentMobile = result.student.mobile_number;
                studentDashboardPanel.style.display = 'block';
                document.getElementById('studentWelcomeName').textContent = result.student.full_name;
                updateStudentSeatInfo(result.student.mobile_number);
            }
        }
    } catch (error) {
        document.getElementById('errorMsg').textContent = error.message;
        document.getElementById('errorMsg').style.display = 'block';
    }
}

function switchTab(type) {
    document.getElementById('loginType').value = type;
    document.getElementById('owner-tab').classList.toggle('active', type === 'owner');
    document.getElementById('student-tab').classList.toggle('active', type === 'student');
    document.getElementById('loginSubmitBtn').textContent = type === 'owner' ? 'OWNER LOGIN' : 'STUDENT LOGIN';
    document.getElementById('errorMsg').style.display = 'none';
}

function logout() {
    loginPanel.style.display = 'flex';
    mainPanel.style.display = 'none';
    dashboardPanel.style.display = 'none';
    studentDashboardPanel.style.display = 'none';
    loggedInStudentMobile = null;
    document.getElementById('loginForm').reset();
    document.getElementById('errorMsg').style.display = 'none';
}

function backToDashboard() {
    hideAllPanels();
    dashboardPanel.style.display = 'block';
}

function hideAllPanels() {
    const panels = [studentViewPanel, wowViewPanel, seatGraphPanel, payDetailsPanel, settingsPanel, attendanceViewPanel, payActionPanel, pDetailsPanel, studentPaymentPanel];
    panels.forEach(panel => panel.style.display = 'none');
}

// Student Management
async function showStudentView() {
    hideAllPanels();
    studentViewPanel.style.display = 'block';
    await loadAllData();
    renderStudentTable();
}

function renderStudentTable() {
    const tbody = document.querySelector('#studentTable tbody');
    tbody.innerHTML = '';
    
    studentRecords.forEach((student, index) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${student.full_name}</td>
            <td>${student.father_name}</td>
            <td>${student.address}</td>
            <td>${student.mobile_number}</td>
            <td>${new Date(student.admission_date).toLocaleDateString()}</td>
            <td>${student.username}</td>
            <td>${student.password}</td>
        `;
        row.addEventListener('dblclick', () => showStudentActionModal(student));
    });
}

async function handleAddStudent(e) {
    e.preventDefault();
    const formData = {
        fullName: document.getElementById('fullName').value,
        fatherName: document.getElementById('fatherName').value,
        address: document.getElementById('address').value,
        mobileNumber: document.getElementById('mobileNumber').value,
        admissionDate: document.getElementById('admissionDate').value
    };
    
    try {
        await apiCall('/students', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        await loadAllData();
        renderStudentTable();
        document.getElementById('studentForm').reset();
        document.getElementById('studentForm').style.display = 'none';
        alert('Student added successfully!');
    } catch (error) {
        alert('Error adding student: ' + error.message);
    }
}

function showStudentActionModal(student) {
    const modal = document.getElementById('studentActionModal');
    document.getElementById('studentActionName').textContent = student.full_name;
    document.getElementById('actionOptions').innerHTML = `
        <button class="dashboard-btn" id="removeStudentBtn">
            <i class="fas fa-user-times"></i>
            Remove Student
        </button>
        <button class="dashboard-btn" id="replaceNameBtn">
            <i class="fas fa-edit"></i>
            Edit / Replace Data
        </button>
    `;
    
    document.getElementById('removeStudentBtn').addEventListener('click', () => removeStudent(student.mobile_number));
    document.getElementById('replaceNameBtn').addEventListener('click', () => showReplaceForm(student));
    
    modal.style.display = 'flex';
}

async function removeStudent(mobile) {
    const password = prompt('Enter admin password to remove student:');
    if (password !== 'Avinash') {
        alert('Incorrect password!');
        return;
    }
    
    try {
        await apiCall(`/students/${mobile}`, { method: 'DELETE' });
        await loadAllData();
        renderStudentTable();
        document.getElementById('studentActionModal').style.display = 'none';
        alert('Student marked as removed!');
    } catch (error) {
        alert('Error removing student: ' + error.message);
    }
}

function showReplaceForm(student) {
    document.getElementById('actionOptions').style.display = 'none';
    const form = document.getElementById('replaceStudentForm');
    form.style.display = 'block';
    
    document.getElementById('replaceMobileTarget').value = student.mobile_number;
    document.getElementById('replaceFullName').value = student.full_name;
    document.getElementById('replaceFatherName').value = student.father_name;
    document.getElementById('replaceAddress').value = student.address;
    document.getElementById('replaceMobileNumber').value = student.mobile_number;
    document.getElementById('replaceAdmissionDate').value = student.admission_date;
}

async function handleReplaceStudent(e) {
    e.preventDefault();
    const oldMobile = document.getElementById('replaceMobileTarget').value;
    const password = document.getElementById('replaceAdminPassword').value;
    
    if (password !== 'Avinash') {
        alert('Incorrect admin password!');
        return;
    }
    
    const formData = {
        fullName: document.getElementById('replaceFullName').value,
        fatherName: document.getElementById('replaceFatherName').value,
        address: document.getElementById('replaceAddress').value,
        mobileNumber: document.getElementById('replaceMobileNumber').value,
        admissionDate: document.getElementById('replaceAdmissionDate').value
    };
    
    try {
        await apiCall(`/students/${oldMobile}`, {
            method: 'PUT',
            body: JSON.stringify(formData)
        });
        
        await loadAllData();
        renderStudentTable();
        document.getElementById('studentActionModal').style.display = 'none';
        alert('Student data updated successfully!');
    } catch (error) {
        alert('Error updating student: ' + error.message);
    }
}

// WOW View - FIXED: Only book on Enter/Blur, not on fill
async function showWowView() {
    hideAllPanels();
    wowViewPanel.style.display = 'block';
    await loadAllData();
    renderWowTable();
}

function renderWowTable() {
    const tbody = document.getElementById('wowTableBody');
    tbody.innerHTML = '';
    
    studentRecords.forEach(student => {
        const row = tbody.insertRow();
        const studentBookings = bookings.filter(b => b.mobile_number === student.mobile_number).sort((a, b) => a.shift - b.shift);
        const override = paymentOverrides.find(o => o.mobile_number === student.mobile_number);
        
        const seatNo = studentBookings.length > 0 ? studentBookings[0].seat : '';
        const shiftCount = studentBookings.length;
        
        // Calculate batch string
        let batchString = 'N/A';
        if (studentBookings.length > 0) {
            const batchParts = [];
            let currentStartShift = null;
            
            for (let i = 1; i <= SHIFTS; i++) {
                const isBooked = studentBookings.some(b => b.shift === i);
                if (isBooked) {
                    if (currentStartShift === null) currentStartShift = i;
                } else {
                    if (currentStartShift !== null) {
                        batchParts.push(`${shiftIndexToTime[currentStartShift].start}-${shiftIndexToTime[i-1].end}`);
                        currentStartShift = null;
                    }
                }
            }
            if (currentStartShift !== null) {
                batchParts.push(`${shiftIndexToTime[currentStartShift].start}-${shiftIndexToTime[SHIFTS].end}`);
            }
            batchString = batchParts.join(', ');
        }
        
        // Calculate payment
        let payment = 0;
        if (override && override.fixed_total_payment > 0) {
            payment = override.fixed_total_payment;
        } else if (override && override.custom_rate > 0) {
            payment = shiftCount * override.custom_rate;
        } else {
            payment = shiftCount * DEFAULT_RATE_PER_SHIFT;
        }
        
        const displaySeatValue = studentBookings.length === SHIFTS ? seatNo : (studentBookings.length > 0 ? `${seatNo}.${studentBookings[0].shift}` : '');
        
        row.innerHTML = `
            <td>
                <input type="text" class="wow-input-seat" value="${displaySeatValue}" 
                       placeholder="Seat or S.Shift" 
                       data-mobile="${student.mobile_number}">
            </td>
            <td>${student.full_name}</td>
            <td>${student.father_name}</td>
            <td>${student.address}</td>
            <td>${student.mobile_number}</td>
            <td><textarea class="wow-batch-input" readonly>${batchString}</textarea></td>
            <td>${shiftCount} Shift${shiftCount !== 1 ? 's' : ''}</td>
            <td class="payment-cell-wow" data-mobile="${student.mobile_number}">
                ₹${payment}
                ${override && override.fixed_total_payment > 0 ? '<br><span style="font-size: 0.7em; color: #f44336; font-weight: bold;">(Fixed Total)</span>' : ''}
                ${override && override.custom_rate > 0 && !override.fixed_total_payment ? '<br><span style="font-size: 0.7em; color: #009688; font-weight: bold;">(Rate: ₹' + override.custom_rate + ')</span>' : ''}
            </td>
        `;
        
        if (shiftCount > 0) {
            row.querySelector('.payment-cell-wow').addEventListener('dblclick', () => showPaymentOverrideModal(student.mobile_number));
        }
        
        // FIXED: Only trigger on blur or Enter key
        const input = row.querySelector('.wow-input-seat');
        input.addEventListener('blur', () => handleWowSeatChange(student.mobile_number, input.value));
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                input.blur();
            }
        });
    });
}

async function handleWowSeatChange(mobile, value) {
    value = value.trim();
    if (!value) return;

    try {
        // Parse input: either "5" (full seat) or "5.2" (seat.shift)
        const parts = value.split('.');
        const seatNum = parseInt(parts[0]);
        const specificShift = parts.length > 1 ? parseInt(parts[1]) : null;

        if (isNaN(seatNum) || seatNum < 1 || seatNum > TOTAL_SEATS) {
            alert(`Invalid seat number. Must be between 1 and ${TOTAL_SEATS}`);
            await renderWowTable();
            return;
        }

        if (specificShift !== null && (isNaN(specificShift) || specificShift < 1 || specificShift > SHIFTS)) {
            alert(`Invalid shift. Must be between 1 and ${SHIFTS}`);
            await renderWowTable();
            return;
        }

        const student = studentRecords.find(s => s.mobile_number === mobile);
        const currentBookings = bookings.filter(b => b.mobile_number === mobile);

        // Determine shifts to book
        let shiftsToBook = [];
        if (specificShift === null) {
            // Full seat - all shifts
            shiftsToBook = [1, 2, 3, 4];
        } else {
            // Specific shift
            shiftsToBook = [specificShift];
        }

        // Check for conflicts with other students
        for (const shift of shiftsToBook) {
            const conflicting = bookings.find(b => 
                b.seat === seatNum && 
                b.shift === shift && 
                b.mobile_number !== mobile
            );
            
            if (conflicting) {
                const conflictStudent = studentRecords.find(s => s.mobile_number === conflicting.mobile_number);
                alert(`Seat ${seatNum}, Shift ${shift} is already booked by ${conflictStudent?.full_name || 'another student'}`);
                await renderWowTable();
                return;
            }
        }

        // Remove old bookings for this student
        for (const booking of currentBookings) {
            await apiCall(`/bookings/${booking.seat}/${booking.shift}`, { method: 'DELETE' });
        }

        // Add new bookings
        for (const shift of shiftsToBook) {
            await apiCall('/bookings', {
                method: 'POST',
                body: JSON.stringify({
                    seat: seatNum,
                    shift: shift,
                    mobile: mobile,
                    name: student.full_name,
                    address: student.address
                })
            });
        }

        await loadAllData();
        renderWowTable();
        alert(`Seat ${seatNum} assigned successfully!`);
    } catch (error) {
        alert('Error updating seat: ' + error.message);
        await renderWowTable();
    }
}

function showPaymentOverrideModal(mobile) {
    const student = studentRecords.find(s => s.mobile_number === mobile);
    const studentBookings = bookings.filter(b => b.mobile_number === mobile);
    const override = paymentOverrides.find(o => o.mobile_number === mobile) || { custom_rate: 0, fixed_total_payment: 0 };
    
    document.getElementById('overrideMobile').value = mobile;
    document.getElementById('overrideStudentName').textContent = student.full_name;
    document.getElementById('overrideCurrentShifts').textContent = studentBookings.length;
    document.getElementById('overrideDefaultRate').textContent = DEFAULT_RATE_PER_SHIFT;
    document.getElementById('newPerShiftRate').value = override.custom_rate || '';
    document.getElementById('fixedTotalAmount').value = override.fixed_total_payment || '';
    document.getElementById('totalShiftCount').textContent = `${studentBookings.length} Shifts`;
    
    document.getElementById('paymentOverrideModal').style.display = 'flex';
}

async function handlePaymentOverride(e) {
    e.preventDefault();
    const mobile = document.getElementById('overrideMobile').value;
    const customRate = parseInt(document.getElementById('newPerShiftRate').value) || 0;
    const fixedTotal = parseInt(document.getElementById('fixedTotalAmount').value) || 0;
    const password = document.getElementById('adminOverridePassword').value;
    
    if (password !== 'Avinash') {
        alert('Incorrect admin password!');
        return;
    }
    
    try {
        await apiCall('/payment-overrides', {
            method: 'POST',
            body: JSON.stringify({ mobile, customRate, fixedTotalPayment: fixedTotal })
        });
        
        await loadAllData();
        renderWowTable();
        document.getElementById('paymentOverrideModal').style.display = 'none';
        alert('Payment override saved!');
    } catch (error) {
        alert('Error saving override: ' + error.message);
    }
}

async function clearPaymentOverride() {
    const mobile = document.getElementById('overrideMobile').value;
    const password = prompt('Enter admin password to clear overrides:');
    
    if (password !== 'Avinash') {
        alert('Incorrect password!');
        return;
    }
    
    try {
        await apiCall('/payment-overrides', {
            method: 'POST',
            body: JSON.stringify({ mobile, customRate: 0, fixedTotalPayment: 0 })
        });
        
        await loadAllData();
        renderWowTable();
        document.getElementById('paymentOverrideModal').style.display = 'none';
        alert('Overrides cleared!');
    } catch (error) {
        alert('Error clearing override: ' + error.message);
    }
}

// Seat Graph
async function showSeatGraph() {
    hideAllPanels();
    seatGraphPanel.style.display = 'block';
    await loadAllData();
    generateTable();
}

function generateTable() {
    const tbody = document.querySelector('#bookingTable tbody');
    tbody.innerHTML = '';
    
    for (let i = 1; i <= TOTAL_SEATS; i++) {
        const row = tbody.insertRow();
        const seatCell = row.insertCell();
        seatCell.textContent = i;
        seatCell.className = 'seat-number-cell';
        seatCell.addEventListener('click', handleSecretClick);
        
        for (let j = 1; j <= SHIFTS; j++) {
            const shiftCell = row.insertCell();
            const shiftBox = document.createElement('div');
            shiftBox.className = 'shift-box';
            shiftBox.dataset.seat = i;
            shiftBox.dataset.shift = j;
            shiftBox.addEventListener('dblclick', handleBooking);
            shiftCell.appendChild(shiftBox);
        }
    }
    updateTableStatus();
}

function updateTableStatus() {
    document.querySelectorAll('.shift-box').forEach(box => {
        const seat = parseInt(box.dataset.seat);
        const shift = parseInt(box.dataset.shift);
        const booking = bookings.find(b => b.seat === seat && b.shift === shift);
        
        box.classList.remove('available', 'booked');
        if (booking) {
            box.classList.add('booked');
            box.textContent = `${booking.name || booking.mobile_number.slice(-4)}\n(${booking.mobile_number.slice(-4)})`;
        } else {
            box.classList.add('available');
            box.textContent = 'Available';
        }
    });
}

async function handleBooking(e) {
    const box = e.currentTarget;
    const seat = parseInt(box.dataset.seat);
    const shift = parseInt(box.dataset.shift);
    
    const existingBooking = bookings.find(b => b.seat === seat && b.shift === shift);
    
    if (existingBooking) {
        const confirmCancel = confirm(`Cancel booking for seat ${seat}, shift ${shift}?`);
        if (confirmCancel) {
            try {
                await apiCall(`/bookings/${seat}/${shift}`, { method: 'DELETE' });
                await loadAllData();
                updateTableStatus();
                alert('Booking cancelled!');
            } catch (error) {
                alert('Error cancelling booking: ' + error.message);
            }
        }
    } else {
        const mobile = prompt(`Enter 10-digit mobile number to book seat ${seat}, shift ${shift}:`);
        if (!mobile || mobile.length !== 10) {
            alert('Invalid mobile number!');
            return;
        }
        
        const student = studentRecords.find(s => s.mobile_number === mobile);
        if (!student || student.full_name === '--- REMOVED ---') {
            alert('Student not found! Please add student first.');
            return;
        }
        
        try {
            await apiCall('/bookings', {
                method: 'POST',
                body: JSON.stringify({
                    seat,
                    shift,
                    mobile,
                    name: student.full_name,
                    address: student.address
                })
            });
            
            await loadAllData();
            updateTableStatus();
            alert(`Seat ${seat}, shift ${shift} booked for ${student.full_name}!`);
        } catch (error) {
            alert('Error booking seat: ' + error.message);
        }
    }
}

function handleSecretClick() {
    clickCounter++;
    clearTimeout(clickTimer);
    
    if (clickCounter === SECRET_CLICKS_REQUIRED) {
        document.getElementById('adminControls').classList.add('show');
        alert('Admin controls activated!');
        clickCounter = 0;
    }
    
    clickTimer = setTimeout(() => { clickCounter = 0; }, MAX_CLICK_DELAY);
}

function updateSeatCount() {
    const newCount = parseInt(document.getElementById('seatCount').value);
    if (newCount >= 1 && newCount <= MAX_SEATS) {
        TOTAL_SEATS = newCount;
        generateTable();
        alert(`Total seats set to ${TOTAL_SEATS}`);
        document.getElementById('adminControls').classList.remove('show');
    } else {
        alert(`Please enter a valid seat count between 1 and ${MAX_SEATS}`);
    }
}

// Pay Details
async function showPayDetails() {
    hideAllPanels();
    payDetailsPanel.style.display = 'block';
    await loadAllData();
    renderPayDetailsTable();
}

function renderPayDetailsTable() {
    const tbody = document.getElementById('payDetailsTableBody');
    const headerRow = document.getElementById('payDetailsHeaderRow');
    const subHeaderRow = document.getElementById('payDetailsSubHeaderRow');
    
    tbody.innerHTML = '';
    headerRow.innerHTML = '';
    subHeaderRow.innerHTML = '';
    
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    const monthHeaders = [];
    for (let i = 0; i < 3; i++) {
        let targetDate = new Date(currentYear, currentMonth - i, 1);
        monthHeaders.push({
            name: monthNames[targetDate.getMonth()],
            month: targetDate.getMonth() + 1,
            year: targetDate.getFullYear()
        });
    }
    
    headerRow.innerHTML = `
        <th style="width: 4%;">RM</th>
        <th style="width: 4%;">MD</th>
        <th style="width: 4%;">SI</th>
        <th style="width: 18%;">Full Name</th>
        <th style="width: 18%;">Address / Mobile</th>
        <th style="width: 12%;">Admission Due</th>
        <th colspan="${monthHeaders.length}" style="width: 40%;">Payment Status (Last ${monthHeaders.length} Months)</th>
    `;
    
    subHeaderRow.innerHTML = `<th colspan="6"></th>`;
    monthHeaders.forEach(header => {
        const th = document.createElement('th');
        th.className = 'month-sub-header';
        th.textContent = `${header.name} ${String(header.year).slice(-2)}`;
        subHeaderRow.appendChild(th);
    });
    
    studentRecords.forEach((student, index) => {
        const row = tbody.insertRow();
        const admissionDate = new Date(student.admission_date);
        
        // Calculate months since admission
        let monthsSince = (today.getFullYear() - admissionDate.getFullYear()) * 12 + (today.getMonth() - admissionDate.getMonth());
        if (today.getDate() < admissionDate.getDate()) monthsSince--;
        
        const paidCount = paymentRecords.filter(p => p.mobile_number === student.mobile_number).length;
        const md = Math.max(0, monthsSince - paidCount);
        
        // RM calculation
        const partialPayments = paymentRecords.filter(p => p.mobile_number === student.mobile_number && p.required_amount > p.paid_amount);
        let rmDisplay = '-';
        if (partialPayments.length > 0) {
            const latest = partialPayments.sort((a, b) => {
                if (a.year !== b.year) return b.year - a.year;
                return b.month - a.month;
            })[0];
            const remaining = latest.required_amount - latest.paid_amount;
            rmDisplay = `<span style="color: #ffc107; font-weight: bold;">(${remaining} ${monthNames[latest.month - 1]})</span>`;
        }
        
        row.innerHTML = `
            <td>${rmDisplay}</td>
            <td>${md}</td>
            <td>${index + 1}</td>
            <td>${student.full_name}</td>
            <td><div class="address-cell">${student.address}<br>${student.mobile_number}</div></td>
            <td>Due calculation here</td>
        `;
        
        monthHeaders.forEach(header => {
            const payment = paymentRecords.find(p => 
                p.mobile_number === student.mobile_number && 
                p.year === header.year && 
                p.month === header.month
            );
            const cell = row.insertCell();
            cell.innerHTML = payment ? '<span class="payment-cell">✓</span>' : '';
        });
    });
}

// QR & GPS Settings - FIXED
async function showSettings() {
    hideAllPanels();
    settingsPanel.style.display = 'block';
    await loadAllData();
    
    // Display current location status
    if (librarySettings && librarySettings.location_set) {
        document.getElementById('currentLocationDisplay').innerHTML = `
            <p style="color: #4caf50; font-weight: bold;">✓ Location Set</p>
            <p>Latitude: ${librarySettings.location_lat}</p>
            <p>Longitude: ${librarySettings.location_lng}</p>
            <p>Range: ${librarySettings.location_range}m</p>
        `;
    } else {
        document.getElementById('currentLocationDisplay').innerHTML = `
            <p style="color: #ff9800;">No location set yet</p>
        `;
    }
}

// FIXED: Generate QR Code as IMAGE
async function generateQRCode() {
    try {
        const result = await apiCall('/qrcode');
        const qrContainer = document.getElementById('qrCodeContainer');
        const qrImage = document.getElementById('qrCodeImage');
        
        // Set QR code image
        qrImage.src = result.qrCode;
        qrContainer.style.display = 'block';
        
        alert('QR Code generated! You can now print it.');
    } catch (error) {
        alert('Error generating QR code: ' + error.message);
    }
}

// FIXED: GPS Location with password protection
async function setGPSLocation() {
    // Check if location is already set
    if (librarySettings && librarySettings.location_set) {
        const password = prompt('Location already set. Enter admin password to change:');
        if (password !== 'Avinash') {
            alert('Incorrect password! Location cannot be changed.');
            return;
        }
    }
    
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        try {
            await apiCall('/settings', {
                method: 'PUT',
                body: JSON.stringify({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    range: 20
                })
            });
            
            await loadAllData();
            showSettings(); // Refresh display
            alert(`Location set successfully!\nLat: ${position.coords.latitude}\nLng: ${position.coords.longitude}\nRange: 20m`);
        } catch (error) {
            alert('Error saving location: ' + error.message);
        }
    }, (error) => {
        alert('Error getting location: ' + error.message);
    });
}

// Attendance View
async function showAttendanceView() {
    hideAllPanels();
    attendanceViewPanel.style.display = 'block';
    document.getElementById('attendanceLogPanel').style.display = 'block';
    document.getElementById('detailedAttendancePanel').style.display = 'none';
    await loadAllData();
    renderAttendanceTable();
}

function renderAttendanceTable() {
    const tbody = document.getElementById('attendanceTableBody');
    const headerRow = document.getElementById('attendanceHeaderRow');
    const subHeaderRow = document.getElementById('attendanceSubHeaderRow');
    
    tbody.innerHTML = '';
    headerRow.innerHTML = '';
    subHeaderRow.innerHTML = '';
    
    const today = new Date();
    const dates = [];
    for (let i = 0; i < 10; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        dates.push(date);
    }
    
    headerRow.innerHTML = `
        <th style="width: 5%;">S.No.</th>
        <th style="width: 15%;">Student Name</th>
        <th colspan="${dates.length}" style="text-align: center;">Attendance (Last 10 Days)</th>
    `;
    
    subHeaderRow.innerHTML = `<th colspan="2"></th>`;
    dates.forEach(date => {
        const th = document.createElement('th');
        th.className = 'date-sub-header';
        th.textContent = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        subHeaderRow.appendChild(th);
    });
    
    studentRecords.forEach((student, index) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${index + 1}</td>
            <td style="cursor: pointer;">${student.full_name}</td>
        `;
        
        row.cells[1].addEventListener('click', () => showDetailedAttendance(student));
        
        dates.forEach(date => {
            const dateStr = date.toISOString().split('T')[0];
            const attendance = attendanceRecords.find(a => 
                a.mobile_number === student.mobile_number && 
                a.date === dateStr
            );
            
            const cell = row.insertCell();
            if (attendance) {
                const times = JSON.parse(attendance.times);
                const summary = times.map(t => `${t.in}${t.out ? `-${t.out}` : ' IN'}`).join('<br>');
                cell.innerHTML = summary;
            } else {
                cell.innerHTML = '<span class="attendance-absent">✗</span>';
            }
        });
    });
}

function showDetailedAttendance(student) {
    document.getElementById('attendanceLogPanel').style.display = 'none';
    document.getElementById('detailedAttendancePanel').style.display = 'block';
    document.getElementById('summaryStudentName').textContent = student.full_name;
    
    // Calculate present/absent days for current month
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    let presentDays = 0;
    let absentDays = 0;
    
    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
        if (d > today) continue;
        
        const dateStr = d.toISOString().split('T')[0];
        const attendance = attendanceRecords.find(a => 
            a.mobile_number === student.mobile_number && 
            a.date === dateStr
        );
        
        if (attendance && JSON.parse(attendance.times).length > 0) {
            presentDays++;
        } else {
            absentDays++;
        }
    }
    
    document.getElementById('summaryAbsentCount').textContent = absentDays;
    document.getElementById('summaryPresentCount').textContent = presentDays;
    
    renderAttendanceCalendar(student);
}

function renderAttendanceCalendar(student) {
    const container = document.getElementById('calendarGridContainer');
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    
    document.getElementById('calendarMonthTitle').textContent = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    // Clear existing date boxes (keep day labels)
    const dateBoxes = container.querySelectorAll('.date-box, .date-box-header, .date-box-body');
    dateBoxes.forEach(box => box.remove());
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDay.getDay();
    
    // Add padding cells
    for (let i = 0; i < startDayOfWeek; i++) {
        const box = document.createElement('div');
        box.className = 'date-box padding';
        container.appendChild(box);
    }
    
    // Add date cells
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const attendance = attendanceRecords.find(a => 
            a.mobile_number === student.mobile_number && 
            a.date === dateStr
        );
        
        const box = document.createElement('div');
        box.className = 'date-box';
        
        if (date > today) {
            box.classList.add('future');
        } else if (attendance && JSON.parse(attendance.times).length > 0) {
            box.classList.add('present');
        } else {
            box.classList.add('absent');
        }
        
        const header = document.createElement('div');
        header.className = 'date-box-header';
        header.textContent = day;
        
        const body = document.createElement('div');
        body.className = 'date-box-body';
        
        if (attendance) {
            const times = JSON.parse(attendance.times);
            body.textContent = times.map(t => `${t.in}${t.out ? `-${t.out}` : ' IN'}`).join('\n');
        } else if (date <= today) {
            body.textContent = 'Absent';
        }
        
        box.appendChild(header);
        box.appendChild(body);
        container.appendChild(box);
    }
}

// Payment Actions
async function showPayAction() {
    hideAllPanels();
    payActionPanel.style.display = 'block';
}

async function showPDetails() {
    pDetailsPanel.style.display = 'block';
    payActionPanel.style.display = 'none';
    await loadAllData();
    renderPDetailsFullYearView();
}

function renderPDetailsFullYearView() {
    const tbody = document.getElementById('pDetailsTableBodyFullYear');
    const headerRow = document.getElementById('pDetailsHeaderRowFullYear');
    const subHeaderRow = document.getElementById('pDetailsSubHeaderRowFullYear');
    
    tbody.innerHTML = '';
    headerRow.innerHTML = '';
    subHeaderRow.innerHTML = '';
    
    const currentYear = new Date().getFullYear();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    headerRow.innerHTML = `
        <th style="width: 4%;">SI</th>
        <th style="width: 18%;">Full Name</th>
        <th style="width: 18%;">Address / Mobile</th>
        <th colspan="12" style="text-align: center;">Payment Status for ${currentYear}</th>
    `;
    
    subHeaderRow.innerHTML = `<th colspan="3"></th>`;
    monthNames.forEach(name => {
        const th = document.createElement('th');
        th.className = 'month-sub-header';
        th.textContent = name;
        subHeaderRow.appendChild(th);
    });
    
    studentRecords.forEach((student, index) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${student.full_name}</td>
            <td><div class="address-cell">${student.address}<br>${student.mobile_number}</div></td>
        `;
        
        for (let month = 1; month <= 12; month++) {
            const payment = paymentRecords.find(p => 
                p.mobile_number === student.mobile_number && 
                p.year === currentYear && 
                p.month === month
            );
            
            const cell = row.insertCell();
            cell.style.textAlign = 'center';
            cell.style.cursor = 'pointer';
            cell.dataset.mobile = student.mobile_number;
            cell.dataset.year = currentYear;
            cell.dataset.month = month;
            
            if (payment) {
                cell.innerHTML = '<span class="payment-cell">✓</span>';
            }
            
            cell.addEventListener('dblclick', handlePDetailsMarking);
        }
    });
}

function handlePDetailsMarking(e) {
    const cell = e.currentTarget;
    const mobile = cell.dataset.mobile;
    const year = parseInt(cell.dataset.year);
    const month = parseInt(cell.dataset.month);
    
    const existing = paymentRecords.find(p => 
        p.mobile_number === mobile && 
        p.year === year && 
        p.month === month
    );
    
    if (existing) {
        const password = prompt(`Payment recorded (₹${existing.paid_amount}/${existing.required_amount}). Enter password to remove:`);
        if (password === 'Avinash') {
            // Remove payment
            paymentRecords = paymentRecords.filter(p => !(p.mobile_number === mobile && p.year === year && p.month === month));
            renderPDetailsFullYearView();
        }
    } else {
        showPaymentModal(mobile, year, month);
    }
}

function showPaymentModal(mobile, year, month) {
    const student = studentRecords.find(s => s.mobile_number === mobile);
    const requiredAmount = getRequiredAmount(mobile);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    document.getElementById('modalHeader').textContent = `Payment for ${monthNames[month - 1]} ${year}`;
    document.getElementById('modalStudentName').textContent = student.full_name;
    document.getElementById('modalRequiredAmount').textContent = `₹${requiredAmount}`;
    document.getElementById('fullPaymentAmountDisplay').textContent = `₹${requiredAmount}`;
    document.getElementById('partialPaymentAmount').max = requiredAmount - 1;
    
    document.getElementById('modalMobile').value = mobile;
    document.getElementById('modalYear').value = year;
    document.getElementById('modalMonth').value = month;
    
    document.getElementById('fullPaymentRadio').checked = true;
    document.getElementById('partialPaymentAmount').disabled = true;
    document.getElementById('partialPaymentAmount').value = '';
    document.getElementById('adminPaymentPassword').value = '';
    
    document.getElementById('paymentModal').style.display = 'flex';
}

function getRequiredAmount(mobile) {
    const studentBookings = bookings.filter(b => b.mobile_number === mobile);
    const shiftCount = studentBookings.length || 1;
    const override = paymentOverrides.find(o => o.mobile_number === mobile);
    
    if (override && override.fixed_total_payment > 0) {
        return override.fixed_total_payment;
    } else if (override && override.custom_rate > 0) {
        return shiftCount * override.custom_rate;
    }
    return shiftCount * DEFAULT_RATE_PER_SHIFT;
}

function togglePartialInput() {
    const partial = document.getElementById('partialPaymentRadio').checked;
    document.getElementById('partialPaymentAmount').disabled = !partial;
    if (!partial) {
        document.getElementById('partialPaymentAmount').value = '';
    }
}

async function handlePaymentSubmit(e) {
    e.preventDefault();
    
    const mobile = document.getElementById('modalMobile').value;
    const year = parseInt(document.getElementById('modalYear').value);
    const month = parseInt(document.getElementById('modalMonth').value);
    const requiredAmount = parseInt(document.getElementById('modalRequiredAmount').textContent.replace('₹', ''));
    const password = document.getElementById('adminPaymentPassword').value;
    
    if (password !== 'Avinash') {
        alert('Incorrect admin password!');
        return;
    }
    
    let paidAmount;
    if (document.getElementById('fullPaymentRadio').checked) {
        paidAmount = requiredAmount;
    } else {
        paidAmount = parseInt(document.getElementById('partialPaymentAmount').value);
        if (isNaN(paidAmount) || paidAmount <= 0 || paidAmount >= requiredAmount) {
            alert(`Partial payment must be between 1 and ${requiredAmount - 1}`);
            return;
        }
    }
    
    try {
        await apiCall('/payments', {
            method: 'POST',
            body: JSON.stringify({ mobile, year, month, requiredAmount, paidAmount })
        });
        
        await loadAllData();
        document.getElementById('paymentModal').style.display = 'none';
        renderPDetailsFullYearView();
        renderPayDetailsTable();
        alert(`Payment recorded: ₹${paidAmount}/${requiredAmount}`);
    } catch (error) {
        alert('Error recording payment: ' + error.message);
    }
}

// Student Dashboard Functions
function updateStudentSeatInfo(mobile) {
    const studentBookings = bookings.filter(b => b.mobile_number === mobile);
    if (studentBookings.length > 0) {
        const seat = studentBookings[0].seat;
        const shifts = studentBookings.map(b => b.shift).sort().join(', ');
        document.getElementById('studentSeatInfo').textContent = `Seat: ${seat} | Shifts: ${shifts}`;
    } else {
        document.getElementById('studentSeatInfo').textContent = 'No seat assigned';
    }
}

// FIXED: Student Attendance with Real Camera Scan
async function handleStudentAttendance() {
    // Request camera and location permissions
    if (!navigator.mediaDevices || !navigator.geolocation) {
        alert('Camera or location not supported by your browser');
        return;
    }
    
    // Check library settings
    if (!librarySettings || !librarySettings.location_set) {
        alert('Library location not set. Please contact admin.');
        return;
    }
    
    // Get current location
    navigator.geolocation.getCurrentPosition(async (position) => {
        const distance = calculateDistance(
            position.coords.latitude,
            position.coords.longitude,
            librarySettings.location_lat,
            librarySettings.location_lng
        );
        
        if (distance > librarySettings.location_range) {
            alert(`You are ${Math.round(distance)}m away from library. Please be within ${librarySettings.location_range}m range.`);
            return;
        }
        
        // Start QR scanner
        startQRScanner(position.coords.latitude, position.coords.longitude);
    }, (error) => {
        alert('Please enable location access: ' + error.message);
    });
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;
    
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    
    return R * c;
}

function startQRScanner(lat, lng) {
    const html5QrCode = new Html5Qrcode("reader");
    
    // Create scanner UI
    const scannerDiv = document.createElement('div');
    scannerDiv.id = 'qr-scanner-container';
    scannerDiv.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.9); z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center;">
            <h2 style="color: white; margin-bottom: 20px;">Scan Library QR Code</h2>
            <div id="reader" style="width: 90%; max-width: 500px;"></div>
            <button id="closeScannerBtn" class="logout-btn" style="margin-top: 20px; max-width: 200px;">Cancel</button>
        </div>
    `;
    document.body.appendChild(scannerDiv);
    
    document.getElementById('closeScannerBtn').addEventListener('click', () => {
        html5QrCode.stop();
        scannerDiv.remove();
    });
    
    html5QrCode.start(
        { facingMode: "environment" },
        {
            fps: 10,
            qrbox: { width: 250, height: 250 }
        },
        async (decodedText) => {
            if (decodedText === LIBRARY_QR_CODE) {
                html5QrCode.stop();
                scannerDiv.remove();
                await markAttendance(lat, lng);
            } else {
                alert('Invalid QR Code! Please scan the library QR code.');
            }
        },
        (errorMessage) => {
            // Ignore scanning errors
        }
    ).catch((err) => {
        alert('Unable to start camera: ' + err);
        scannerDiv.remove();
    });
}

// FIXED: Mark Attendance and Save to Supabase
async function markAttendance(lat, lng) {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const timeStr = today.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase().replace(' ', '');
    
    try {
        await apiCall('/attendance', {
            method: 'POST',
            body: JSON.stringify({
                mobile: loggedInStudentMobile,
                date: dateStr,
                time: timeStr,
                lat,
                lng
            })
        });
        
        await loadAllData();
        
        // Check if this was IN or OUT
        const todayAttendance = attendanceRecords.find(a => 
            a.mobile_number === loggedInStudentMobile && 
            a.date === dateStr
        );
        
        if (todayAttendance) {
            const times = JSON.parse(todayAttendance.times);
            const lastEntry = times[times.length - 1];
            
            if (lastEntry.out) {
                alert(`✅ OUT marked at ${timeStr}\nHave a great day!`);
            } else {
                alert(`✅ IN marked at ${timeStr}\nWelcome to the library!`);
            }
        }
    } catch (error) {
        alert('Error marking attendance: ' + error.message);
    }
}

function showStudentHistory() {
    // Show student's own attendance history
    const student = studentRecords.find(s => s.mobile_number === loggedInStudentMobile);
    if (student) {
        showDetailedAttendance(student);
        attendanceViewPanel.style.display = 'block';
        studentDashboardPanel.style.display = 'none';
    }
}

function showStudentPayment() {
    studentPaymentPanel.style.display = 'block';
    studentDashboardPanel.style.display = 'none';
    
    // Show due payments
    const container = document.getElementById('dueMonthsContainer');
    container.innerHTML = '';
    
    const today = new Date();
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    let totalDue = 0;
    const dueMonths = [];
    
    // Check last 12 months
    for (let i = 0; i < 12; i++) {
        const checkDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const year = checkDate.getFullYear();
        const month = checkDate.getMonth() + 1;
        
        const payment = paymentRecords.find(p => 
            p.mobile_number === loggedInStudentMobile && 
            p.year === year && 
            p.month === month
        );
        
        if (!payment || payment.paid_amount < payment.required_amount) {
            const requiredAmount = getRequiredAmount(loggedInStudentMobile);
            const paidAmount = payment ? payment.paid_amount : 0;
            const remaining = requiredAmount - paidAmount;
            
            dueMonths.push({ year, month, amount: remaining });
            totalDue += remaining;
            
            const div = document.createElement('div');
            div.innerHTML = `
                <input type="checkbox" value="${year}-${month}" data-amount="${remaining}">
                <label>${monthNames[month - 1]} ${year} - ₹${remaining} due</label>
            `;
            container.appendChild(div);
        }
    }
    
    if (dueMonths.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #4caf50;">No pending payments! ✓</div>';
        document.getElementById('proceedToPayBtn').style.display = 'none';
    } else {
        document.getElementById('proceedToPayBtn').style.display = 'block';
        document.getElementById('proceedToPayBtn').textContent = `Proceed to Pay (Total: ₹${totalDue})`;
    }
    
    // Update total on checkbox change
    container.addEventListener('change', () => {
        let selected = 0;
        container.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
            selected += parseInt(cb.dataset.amount);
        });
        document.getElementById('proceedToPayBtn').textContent = `Proceed to Pay (Total: ₹${selected})`;
    });
    
    // Proceed to pay button
    document.getElementById('proceedToPayBtn').onclick = () => {
        const selectedMonths = [];
        container.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
            selectedMonths.push(cb.value);
        });
        
        if (selectedMonths.length === 0) {
            alert('Please select at least one month to pay');
            return;
        }
        
        alert('Online payment integration coming soon!\nPlease contact admin for payment.');
    };
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
