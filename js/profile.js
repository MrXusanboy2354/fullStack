// Profil sahifasi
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

// Profil ma'lumotlarini yuklash
async function loadProfile() {
    try {
        const response = await fetch(`${API_URL}/auth/profile`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            
            // Ma'lumotlarni ko'rsatish
            document.getElementById('profileName').textContent = data.fullname;
            document.getElementById('profileUsername').textContent = data.username;
            
            // Avatar initial
            const initial = data.fullname.charAt(0).toUpperCase();
            document.getElementById('avatarInitial').textContent = initial;
        } else {
            // Token muddati tugagan bo'lishi mumkin
            localStorage.clear();
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Xatolik:', error);
    }
}

// Sahifa yuklanganda
loadProfile();
