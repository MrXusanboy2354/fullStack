// Dashboard sahifa
const API_URL = 'http://localhost:3000/api';

// Auth tekshirish
const token = localStorage.getItem('token');
const user = JSON.parse(localStorage.getItem('user') || '{}');

if (!token) {
    window.location.href = '/';
}

// User nomini ko'rsatish
document.getElementById('userName').textContent = user.fullname || 'User';

// Sidebar toggle
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menuBtn');
const closeSidebar = document.getElementById('closeSidebar');

menuBtn.addEventListener('click', () => {
    sidebar.classList.add('active');
});

closeSidebar.addEventListener('click', () => {
    sidebar.classList.remove('active');
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
});

// Ma'lumotlarni yuklash
async function loadDashboardData() {
    try {
        // Shifokorlar
        const doctorsRes = await fetch(`${API_URL}/doctors`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const doctors = await doctorsRes.json();
        document.getElementById('totalDoctors').textContent = doctors.length;
        
        // Bemorlar
        const patientsRes = await fetch(`${API_URL}/patients`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const patients = await patientsRes.json();
        document.getElementById('totalPatients').textContent = patients.length;
        
        // Qabullar
        const appointmentsRes = await fetch(`${API_URL}/appointments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const appointments = await appointmentsRes.json();
        document.getElementById('totalAppointments').textContent = appointments.length;
        
        // Tashxislar
        const diagnosisRes = await fetch(`${API_URL}/diagnosis`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const diagnosis = await diagnosisRes.json();
        document.getElementById('totalDiagnosis').textContent = diagnosis.length;
        
        // So'nggi qabullarni ko'rsatish
        displayRecentAppointments(appointments.slice(0, 5), patients, doctors);
        
    } catch (error) {
        console.error('Xatolik:', error);
    }
}

// So'nggi qabullarni ko'rsatish
function displayRecentAppointments(appointments, patients, doctors) {
    const tbody = document.getElementById('recentAppointments');
    
    if (appointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">Ma\'lumot yo\'q</td></tr>';
        return;
    }
    
    tbody.innerHTML = appointments.map(app => {
        const patient = patients.find(p => p.id === app.patientId);
        const doctor = doctors.find(d => d.id === app.doctorId);
        
        let statusClass = 'status-pending';
        if (app.status === 'completed') statusClass = 'status-completed';
        if (app.status === 'cancelled') statusClass = 'status-cancelled';
        
        return `
            <tr>
                <td>${patient ? patient.fullname : '-'}</td>
                <td>${doctor ? doctor.fullname : '-'}</td>
                <td>${app.date} ${app.time || ''}</td>
                <td><span class="status-badge ${statusClass}">${app.status}</span></td>
            </tr>
        `;
    }).join('');
}

// Sahifa yuklanganda
loadDashboardData();
