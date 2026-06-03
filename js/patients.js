// Bemorlar sahifasi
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
const modal = document.getElementById('patientModal');
const addBtn = document.getElementById('addPatientBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');

let editingId = null;
let allPatients = [];
let allDoctors = [];

addBtn.addEventListener('click', () => {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Bemor qo\'shish';
    document.getElementById('patientForm').reset();
    document.getElementById('nameError').textContent = '';
    document.getElementById('phoneError').textContent = '';
    modal.classList.add('show');
});

closeModal.addEventListener('click', () => modal.classList.remove('show'));
cancelBtn.addEventListener('click', () => modal.classList.remove('show'));

// Shifokorlarni yuklash
async function loadDoctors() {
    try {
        const response = await fetch(`${API_URL}/doctors`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        allDoctors = await response.json();
        
        // Select ga qo'shish
        const select = document.getElementById('assignedDoctor');
        select.innerHTML = '<option value="">Tanlang</option>' + 
            allDoctors.map(d => `<option value="${d.id}">${d.fullname}</option>`).join('');
    } catch (error) {
        console.error('Xatolik:', error);
    }
}

// Bemorlarni yuklash
async function loadPatients() {
    try {
        const response = await fetch(`${API_URL}/patients`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        allPatients = await response.json();
        displayPatients(allPatients);
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
}

// Bemorlarni ko'rsatish
function displayPatients(patients) {
    const tbody = document.getElementById('patientsTable');
    
    if (patients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Ma\'lumot yo\'q</td></tr>';
        return;
    }
    
    tbody.innerHTML = patients.map(patient => {
        const doctor = allDoctors.find(d => d.id === patient.assignedDoctor);
        return `
            <tr>
                <td>${patient.fullname}</td>
                <td>${patient.gender}</td>
                <td>${patient.age}</td>
                <td>${patient.phone}</td>
                <td>${doctor ? doctor.fullname : '-'}</td>
                <td>
                    <button class="btn-edit" onclick="editPatient('${patient.id}')">Tahrirlash</button>
                    <button class="btn-delete" onclick="deletePatient('${patient.id}')">O'chirish</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Qidiruv
document.getElementById('searchInput').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const filtered = allPatients.filter(p => 
        p.fullname.toLowerCase().includes(search) ||
        p.phone.includes(search)
    );
    displayPatients(filtered);
});

// Name input validation - realtime
document.getElementById('fullname').addEventListener('input', (e) => {
    const name = e.target.value;
    const nameError = document.getElementById('nameError');
    
    // Faqat harflar va bo'sh joy
    const nameRegex = /^[a-zA-Z\s]*$/;
    
    if (!nameRegex.test(name)) {
        nameError.textContent = 'Ism maydoniga raqam yoki maxsus belgi yozish mumkin emas';
        // Noto'g'ri belgilarni o'chirish
        e.target.value = name.replace(/[^a-zA-Z\s]/g, '');
    } else {
        nameError.textContent = '';
    }
});

// Phone input validation - realtime
document.getElementById('phone').addEventListener('input', (e) => {
    const phone = e.target.value;
    const phoneError = document.getElementById('phoneError');
    
    // Faqat raqamlarni qoldirish
    const numbersOnly = phone.replace(/[^0-9]/g, '');
    e.target.value = numbersOnly;
    
    // Agar harf yoki maxsus belgi kiritilgan bo'lsa
    if (phone !== numbersOnly) {
        phoneError.textContent = 'Telefon raqam faqat sonlardan iborat bo\'lishi kerak';
    } else {
        phoneError.textContent = '';
    }
});

// Form submit
document.getElementById('patientForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const fullname = document.getElementById('fullname').value;
    const phone = document.getElementById('phone').value;
    const nameError = document.getElementById('nameError');
    const phoneError = document.getElementById('phoneError');
    
    // Name validation
    const nameRegex = /^[a-zA-Z\s]+$/;
    if (!nameRegex.test(fullname)) {
        nameError.textContent = 'Ism maydoniga raqam yoki maxsus belgi yozish mumkin emas';
        return;
    }
    
    // Phone validation
    const phoneRegex = /^[0-9]+$/;
    if (!phoneRegex.test(phone)) {
        phoneError.textContent = 'Telefon raqam faqat sonlardan iborat bo\'lishi kerak';
        return;
    }
    
    nameError.textContent = '';
    phoneError.textContent = '';
    
    const data = {
        fullname: fullname,
        gender: document.getElementById('gender').value,
        age: document.getElementById('age').value,
        phone: phone,
        address: document.getElementById('address').value,
        assignedDoctor: document.getElementById('assignedDoctor').value || null
    };
    
    try {
        const url = editingId ? `${API_URL}/patients/${editingId}` : `${API_URL}/patients`;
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
            loadPatients();
        } else {
            showToast(result.message, 'error');
        }
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
});

// Tahrirlash
window.editPatient = function(id) {
    const patient = allPatients.find(p => p.id === id);
    if (!patient) return;
    
    editingId = id;
    document.getElementById('modalTitle').textContent = 'Bemorni tahrirlash';
    document.getElementById('fullname').value = patient.fullname;
    document.getElementById('gender').value = patient.gender;
    document.getElementById('age').value = patient.age;
    document.getElementById('phone').value = patient.phone;
    document.getElementById('address').value = patient.address;
    document.getElementById('assignedDoctor').value = patient.assignedDoctor || '';
    
    modal.classList.add('show');
};

// O'chirish
window.deletePatient = async function(id) {
    if (!confirm('Rostdan ham o\'chirmoqchimisiz?')) return;
    
    try {
        const response = await fetch(`${API_URL}/patients/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(result.message, 'success');
            loadPatients();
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
loadDoctors();
loadPatients();
