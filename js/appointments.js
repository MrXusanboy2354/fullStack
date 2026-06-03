// Qabullar sahifasi
const API_URL = 'http://localhost:3000/api';

const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

if (!token) {
    window.location.href = 'login.html';
}

document.getElementById('userName').textContent = user.fullname || 'User';

// Sidebar toggle
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menuBtn');
const closeSidebar = document.getElementById('closeSidebar');

menuBtn.addEventListener('click', () => sidebar.classList.add('active'));
closeSidebar.addEventListener('click', () => sidebar.classList.remove('active'));

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = '/';
});

// Modal
const modal = document.getElementById('appointmentModal');
const addBtn = document.getElementById('addAppointmentBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');

let editingId = null;
let allAppointments = [];
let allPatients = [];
let allDoctors = [];

addBtn.addEventListener('click', () => {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Qabul qo\'shish';
    document.getElementById('appointmentForm').reset();
    document.getElementById('dateError').textContent = '';
    document.getElementById('timeError').textContent = '';
    document.getElementById('doctorError').textContent = '';
    
    // Bugungi sanani minimum qilib qo'yish
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').setAttribute('min', today);
    
    modal.classList.add('show');
});

closeModal.addEventListener('click', () => modal.classList.remove('show'));
cancelBtn.addEventListener('click', () => modal.classList.remove('show'));

// Bemorlar va shifokorlarni yuklash
async function loadSelectData() {
    try {
        // Bemorlar
        const patientsRes = await fetch(`${API_URL}/patients`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        allPatients = await patientsRes.json();
        
        const patientSelect = document.getElementById('patientId');
        patientSelect.innerHTML = '<option value="">Tanlang</option>' + 
            allPatients.map(p => `<option value="${p.id}">${p.fullname}</option>`).join('');
        
        // Shifokorlar
        const doctorsRes = await fetch(`${API_URL}/doctors`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        allDoctors = await doctorsRes.json();
        
        const doctorSelect = document.getElementById('doctorId');
        doctorSelect.innerHTML = '<option value="">Tanlang</option>' + 
            allDoctors.map(d => `<option value="${d.id}">${d.fullname}</option>`).join('');
    } catch (error) {
        console.error('Xatolik:', error);
    }
}

// Qabullarni yuklash
async function loadAppointments() {
    try {
        const response = await fetch(`${API_URL}/appointments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        allAppointments = await response.json();
        displayAppointments(allAppointments);
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
}

// Qabullarni ko'rsatish
function displayAppointments(appointments) {
    const tbody = document.getElementById('appointmentsTable');
    
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Ma\'lumot yo\'q</td></tr>';
        return;
    }
    
    tbody.innerHTML = appointments.map(app => {
        const patient = allPatients.find(p => p.id === app.patientId);
        const doctor = allDoctors.find(d => d.id === app.doctorId);
        
        let statusClass = 'status-pending';
        let statusText = 'Kutilmoqda';
        if (app.status === 'completed') {
            statusClass = 'status-completed';
            statusText = 'Bajarildi';
        }
        if (app.status === 'cancelled') {
            statusClass = 'status-cancelled';
            statusText = 'Bekor qilindi';
        }
        
        return `
            <tr>
                <td>${patient ? patient.fullname : '-'}</td>
                <td>${doctor ? doctor.fullname : '-'}</td>
                <td>${app.date}</td>
                <td>${app.time}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn-edit" onclick="editAppointment('${app.id}')">Tahrirlash</button>
                    <button class="btn-delete" onclick="deleteAppointment('${app.id}')">O'chirish</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Qidiruv
document.getElementById('searchInput').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const filtered = allAppointments.filter(app => {
        const patient = allPatients.find(p => p.id === app.patientId);
        const doctor = allDoctors.find(d => d.id === app.doctorId);
        return (patient && patient.fullname.toLowerCase().includes(search)) ||
               (doctor && doctor.fullname.toLowerCase().includes(search));
    });
    displayAppointments(filtered);
});

// Status filter
document.getElementById('statusFilter').addEventListener('change', (e) => {
    const status = e.target.value;
    if (status === '') {
        displayAppointments(allAppointments);
    } else {
        const filtered = allAppointments.filter(app => app.status === status);
        displayAppointments(filtered);
    }
});

// Date validation - realtime
document.getElementById('date').addEventListener('change', (e) => {
    const selectedDate = new Date(e.target.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dateError = document.getElementById('dateError');
    
    // O'tgan kunni tekshirish
    if (selectedDate < today) {
        dateError.textContent = 'O\'tib ketgan sanani tanlash mumkin emas';
        e.target.value = '';
        return;
    }
    
    // Shanba va Yakshanba tekshirish
    const dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 0) {
        dateError.textContent = 'Klinika dam olish kunlari ishlamaydi (Yakshanba)';
        e.target.value = '';
        return;
    }
    if (dayOfWeek === 6) {
        dateError.textContent = 'Klinika dam olish kunlari ishlamaydi (Shanba)';
        e.target.value = '';
        return;
    }
    
    dateError.textContent = '';
});

// Shifokor va vaqt o'zgarganda band emasligini tekshirish
async function checkDoctorAvailability() {
    const doctorId = document.getElementById('doctorId').value;
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    const doctorError = document.getElementById('doctorError');
    
    if (!doctorId || !date || !time) {
        doctorError.textContent = '';
        return;
    }
    
    // Band emasligini tekshirish
    const conflict = allAppointments.find(app => 
        app.doctorId === doctorId && 
        app.date === date && 
        app.time === time &&
        app.status !== 'cancelled' &&
        app.id !== editingId
    );
    
    if (conflict) {
        doctorError.textContent = 'Bu shifokor tanlangan vaqtda band';
    } else {
        doctorError.textContent = '';
    }
}

document.getElementById('doctorId').addEventListener('change', checkDoctorAvailability);
document.getElementById('time').addEventListener('change', checkDoctorAvailability);

// Form submit
document.getElementById('appointmentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const date = document.getElementById('date').value;
    const doctorId = document.getElementById('doctorId').value;
    const time = document.getElementById('time').value;
    const dateError = document.getElementById('dateError');
    const doctorError = document.getElementById('doctorError');
    
    // Date validation
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
        dateError.textContent = 'O\'tib ketgan sanani tanlash mumkin emas';
        return;
    }
    
    // Weekend validation
    const dayOfWeek = selectedDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
        dateError.textContent = 'Klinika dam olish kunlari ishlamaydi';
        return;
    }
    
    // Doctor availability validation
    const conflict = allAppointments.find(app => 
        app.doctorId === doctorId && 
        app.date === date && 
        app.time === time &&
        app.status !== 'cancelled' &&
        app.id !== editingId
    );
    
    if (conflict) {
        doctorError.textContent = 'Bu shifokor tanlangan vaqtda band';
        return;
    }
    
    dateError.textContent = '';
    doctorError.textContent = '';
    
    const data = {
        patientId: document.getElementById('patientId').value,
        doctorId: doctorId,
        date: date,
        time: time,
        status: document.getElementById('status').value
    };
    
    try {
        const url = editingId ? `${API_URL}/appointments/${editingId}` : `${API_URL}/appointments`;
        const method = editingId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(result.message, 'success');
            modal.classList.remove('show');
            loadAppointments();
        } else {
            // Backend dan kelgan xatoni ko'rsatish
            showToast(result.message, 'error');
            if (result.message.includes('band')) {
                document.getElementById('doctorError').textContent = result.message;
            } else if (result.message.includes('dam olish')) {
                document.getElementById('dateError').textContent = result.message;
            } else {
                document.getElementById('timeError').textContent = result.message;
            }
        }
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
});

// Tahrirlash
window.editAppointment = function(id) {
    const appointment = allAppointments.find(a => a.id === id);
    if (!appointment) return;
    
    editingId = id;
    document.getElementById('modalTitle').textContent = 'Qabulni tahrirlash';
    document.getElementById('patientId').value = appointment.patientId;
    document.getElementById('doctorId').value = appointment.doctorId;
    document.getElementById('date').value = appointment.date;
    document.getElementById('time').value = appointment.time;
    document.getElementById('status').value = appointment.status;
    
    // Bugungi sanani minimum qilib qo'yish
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').setAttribute('min', today);
    
    document.getElementById('dateError').textContent = '';
    document.getElementById('timeError').textContent = '';
    document.getElementById('doctorError').textContent = '';
    
    modal.classList.add('show');
};

// O'chirish
window.deleteAppointment = async function(id) {
    if (!confirm('Rostdan ham o\'chirmoqchimisiz?')) return;
    
    try {
        const response = await fetch(`${API_URL}/appointments/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(result.message, 'success');
            loadAppointments();
        } else {
            showToast(result.message, 'error');
        }
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
};

// Toast
function showToast(message, type) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.className = 'toast', 3000);
}

// Sahifa yuklanganda
loadSelectData();
loadAppointments();
