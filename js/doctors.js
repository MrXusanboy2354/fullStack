// Shifokorlar sahifasi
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
const modal = document.getElementById('doctorModal');
const addBtn = document.getElementById('addDoctorBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');

let editingId = null;

addBtn.addEventListener('click', () => {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Shifokor qo\'shish';
    document.getElementById('doctorForm').reset();
    document.getElementById('nameError').textContent = '';
    document.getElementById('phoneError').textContent = '';
    modal.classList.add('show');
});

closeModal.addEventListener('click', () => modal.classList.remove('show'));
cancelBtn.addEventListener('click', () => modal.classList.remove('show'));

// Shifokorlarni yuklash
let allDoctors = [];

async function loadDoctors() {
    try {
        const response = await fetch(`${API_URL}/doctors`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        allDoctors = await response.json();
        displayDoctors(allDoctors);
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
}

// Shifokorlarni ko'rsatish
function displayDoctors(doctors) {
    const tbody = document.getElementById('doctorsTable');
    
    if (doctors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Ma\'lumot yo\'q</td></tr>';
        return;
    }
    
    tbody.innerHTML = doctors.map(doctor => `
        <tr>
            <td>${doctor.fullname}</td>
            <td>${doctor.department}</td>
            <td>${doctor.phone}</td>
            <td>${doctor.experience} yil</td>
            <td>
                <button class="btn-edit" onclick="editDoctor('${doctor.id}')">Tahrirlash</button>
                <button class="btn-delete" onclick="deleteDoctor('${doctor.id}')">O'chirish</button>
            </td>
        </tr>
    `).join('');
}

// Qidiruv
document.getElementById('searchInput').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const filtered = allDoctors.filter(d => 
        d.fullname.toLowerCase().includes(search) ||
        d.department.toLowerCase().includes(search)
    );
    displayDoctors(filtered);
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
document.getElementById('doctorForm').addEventListener('submit', async (e) => {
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
        department: document.getElementById('department').value,
        phone: phone,
        experience: document.getElementById('experience').value
    };
    
    try {
        const url = editingId ? `${API_URL}/doctors/${editingId}` : `${API_URL}/doctors`;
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
            loadDoctors();
        } else {
            showToast(result.message, 'error');
        }
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
});

// Tahrirlash
window.editDoctor = function(id) {
    const doctor = allDoctors.find(d => d.id === id);
    if (!doctor) return;
    
    editingId = id;
    document.getElementById('modalTitle').textContent = 'Shifokorni tahrirlash';
    document.getElementById('fullname').value = doctor.fullname;
    document.getElementById('department').value = doctor.department;
    document.getElementById('phone').value = doctor.phone;
    document.getElementById('experience').value = doctor.experience;
    
    modal.classList.add('show');
};

// O'chirish
window.deleteDoctor = async function(id) {
    if (!confirm('Rostdan ham o\'chirmoqchimisiz?')) return;
    
    try {
        const response = await fetch(`${API_URL}/doctors/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(result.message, 'success');
            loadDoctors();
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
