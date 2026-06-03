// Tashxislar sahifasi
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
const modal = document.getElementById('diagnosisModal');
const addBtn = document.getElementById('addDiagnosisBtn');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');

let editingId = null;
let allDiagnosis = [];
let allPatients = [];
let allDoctors = [];

addBtn.addEventListener('click', () => {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Tashxis qo\'shish';
    document.getElementById('diagnosisForm').reset();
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

// Tashxislarni yuklash
async function loadDiagnosis() {
    try {
        const response = await fetch(`${API_URL}/diagnosis`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        allDiagnosis = await response.json();
        displayDiagnosis(allDiagnosis);
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
}

// Tashxislarni ko'rsatish
function displayDiagnosis(diagnosis) {
    const tbody = document.getElementById('diagnosisTable');
    
    if (diagnosis.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Ma\'lumot yo\'q</td></tr>';
        return;
    }
    
    tbody.innerHTML = diagnosis.map(d => {
        const patient = allPatients.find(p => p.id === d.patientId);
        const doctor = allDoctors.find(doc => doc.id === d.doctorId);
        const date = new Date(d.date).toLocaleDateString('uz-UZ');
        
        return `
            <tr>
                <td>${patient ? patient.fullname : '-'}</td>
                <td>${doctor ? doctor.fullname : '-'}</td>
                <td>${d.disease}</td>
                <td>${date}</td>
                <td>
                    <button class="btn-edit" onclick="editDiagnosis('${d.id}')">Tahrirlash</button>
                    <button class="btn-delete" onclick="deleteDiagnosis('${d.id}')">O'chirish</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Qidiruv
document.getElementById('searchInput').addEventListener('input', (e) => {
    const search = e.target.value.toLowerCase();
    const filtered = allDiagnosis.filter(d => 
        d.disease.toLowerCase().includes(search)
    );
    displayDiagnosis(filtered);
});

// Form submit
document.getElementById('diagnosisForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const data = {
        patientId: document.getElementById('patientId').value,
        doctorId: document.getElementById('doctorId').value,
        disease: document.getElementById('disease').value,
        notes: document.getElementById('notes').value
    };
    
    try {
        const url = editingId ? `${API_URL}/diagnosis/${editingId}` : `${API_URL}/diagnosis`;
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
            loadDiagnosis();
        } else {
            showToast(result.message, 'error');
        }
    } catch (error) {
        showToast('Xatolik yuz berdi', 'error');
    }
});

// Tahrirlash
window.editDiagnosis = function(id) {
    const diagnosis = allDiagnosis.find(d => d.id === id);
    if (!diagnosis) return;
    
    editingId = id;
    document.getElementById('modalTitle').textContent = 'Tashxisni tahrirlash';
    document.getElementById('patientId').value = diagnosis.patientId;
    document.getElementById('doctorId').value = diagnosis.doctorId;
    document.getElementById('disease').value = diagnosis.disease;
    document.getElementById('notes').value = diagnosis.notes;
    
    modal.classList.add('show');
};

// O'chirish
window.deleteDiagnosis = async function(id) {
    if (!confirm('Rostdan ham o\'chirmoqchimisiz?')) return;
    
    try {
        const response = await fetch(`${API_URL}/diagnosis/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(result.message, 'success');
            loadDiagnosis();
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
loadDiagnosis();
