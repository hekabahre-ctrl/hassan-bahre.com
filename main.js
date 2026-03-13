// State Management using LocalStorage
const State = {
    getUsers: () => JSON.parse(localStorage.getItem('math_users')) || [],
    setUsers: (users) => localStorage.setItem('math_users', JSON.stringify(users)),
    getCurrentUser: () => JSON.parse(localStorage.getItem('math_current_user')),
    setCurrentUser: (user) => localStorage.setItem('math_current_user', JSON.stringify(user)),
    logout: () => {
        localStorage.removeItem('math_current_user');
        window.location.href = 'index.html';
    },
    // Lesson Management
    getLessons: () => JSON.parse(localStorage.getItem('math_lessons')) || [],
    setLessons: (lessons) => localStorage.setItem('math_lessons', JSON.stringify(lessons)),
    addLesson: (lesson) => {
        const lessons = State.getLessons();
        lessons.push({ ...lesson, id: Date.now().toString() });
        State.setLessons(lessons);
    },
    deleteLesson: (id) => {
        const lessons = State.getLessons().filter(l => l.id !== id);
        State.setLessons(lessons);
    },
    // Points & Access Management
    updateUser: (updatedUser) => {
        const users = State.getUsers();
        const index = users.findIndex(u => u.id === updatedUser.id);
        if (index !== -1) {
            users[index] = updatedUser;
            State.setUsers(users);
        }
    },
    unlockCourse: (userId, courseId) => {
        const users = State.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
            if (!user.unlockedCourses) user.unlockedCourses = [];
            if (!user.unlockedCourses.includes(courseId)) {
                if (user.points >= 250 || user.role === 'admin') {
                    if (user.role !== 'admin') user.points -= 250;
                    user.unlockedCourses.push(courseId);
                    State.updateUser(user);
                    const current = State.getCurrentUser();
                    if (current && current.id === userId) State.setCurrentUser(user);
                    return true;
                }
                return false;
            }
            return true;
        }
        return false;
    },
    recordGrade: (userId, lessonId, type, score, total) => {
        const users = State.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
            if (!user.grades) user.grades = [];
            // Remove old grade for same lesson/type if exists
            user.grades = user.grades.filter(g => !(g.lessonId === lessonId && g.type === type));
            user.grades.push({ lessonId, type, score, total, date: new Date().toISOString() });
            State.updateUser(user);
            const current = State.getCurrentUser();
            if (current && current.id === userId) State.setCurrentUser(user);
        }
    },
    markAsWatched: (userId, lessonId) => {
        const users = State.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
            if (!user.watchedLessons) user.watchedLessons = [];
            if (!user.watchedLessons.includes(lessonId)) {
                user.watchedLessons.push(lessonId);
                State.updateUser(user);
                const current = State.getCurrentUser();
                if (current && current.id === userId) State.setCurrentUser(user);
            }
        }
    },
    likeLesson: (userId, lessonId) => {
        const users = State.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
            if (!user.likedLessons) user.likedLessons = [];
            if (!user.likedLessons.includes(lessonId)) {
                user.likedLessons.push(lessonId);
                State.updateUser(user);
                const current = State.getCurrentUser();
                if (current && current.id === userId) State.setCurrentUser(user);
                // Also mark as watched when liked
                State.markAsWatched(userId, lessonId);
                return true;
            }
        }
        return false;
    },
    revokeAccess: (userId, courseId) => {
        const users = State.getUsers();
        const user = users.find(u => u.id === userId);
        if (user && user.unlockedCourses) {
            user.unlockedCourses = user.unlockedCourses.filter(id => id !== courseId);
            State.updateUser(user);
            return true;
        }
        return false;
    }
};

// Initialize Admins if not exists
const initialAdmins = [
    {
        id: 'admin1',
        username: 'حسن عبدالرحمن اسماعيل',
        studentPhone: '01110922801',
        parentPhone: '01285304740',
        email: 'hekabahre@gmail.com',
        password: '261080',
        role: 'admin',
        status: 'active'
    },
    {
        id: 'admin2',
        username: 'إبراهيم حسن عبدالرحمن',
        studentPhone: '01285304740',
        parentPhone: '01110922802',
        email: 'heka7998@gmail.com',
        password: 'heka1',
        role: 'admin',
        status: 'active'
    },
    {
        id: 'admin3',
        username: 'عبدالرحمن حسن عبدالرحمن',
        studentPhone: '01559331767',
        parentPhone: '01064692417',
        email: 'hekabahre@gmail.com',
        password: 'boda1',
        role: 'admin',
        status: 'active',
        points: 999999,
        unlockedCourses: []
    }
];

// Initialize admins but allow saving of new students (doesn't wipe anymore)
const existingUsers = State.getUsers();
initialAdmins.forEach(admin => {
    if (!existingUsers.find(u => u.id === admin.id)) {
        existingUsers.push(admin);
    }
});
State.setUsers(existingUsers);

// Clear lessons as requested
State.setLessons([]);

// Auth Guard
function checkAuth(restricted = true, mustBeAdmin = false) {
    const user = State.getCurrentUser();

    if (restricted) {
        if (!user) {
            window.location.href = 'login.html';
            return;
        }
        if (mustBeAdmin && user.role !== 'admin') {
            window.location.href = 'index.html';
            return;
        }
        if (user.role !== 'admin' && user.status === 'suspended') {
            alert('حسابك موقوف حالياً. يرجى التواصل مع الدعم الفني.');
            State.logout();
            return;
        }
    }
}

// Fade-in Animation Observer
document.addEventListener('DOMContentLoaded', () => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

    // Update Nav for Logged In User
    const navRight = document.querySelector('.nav-right');
    const navLinks = document.querySelector('.nav-links');
    const currentUser = State.getCurrentUser();

    if (currentUser && navRight) {
        // Add Admin Console link if admin
        navRight.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
                ${currentUser.role === 'admin' ?
                '<a href="admin.html" class="btn-login" style="border-color: gold; color: gold; background: rgba(255, 215, 0, 0.03);"><i class="fas fa-user-shield" style="margin-left: 5px;"></i> لوحة التحكم</a>' :
                '<a href="profile.html" class="btn-login" style="border-color: var(--accent); color: var(--accent); background: rgba(0, 212, 255, 0.03);"><i class="fas fa-user-circle" style="margin-left: 5px;"></i> ملفك الشخصي</a>'
            }
                <div style="height: 25px; width: 1px; background: var(--glass-border); margin: 0 5px;"></div>
                <span style="font-size: 0.9rem; color: var(--text-dim); white-space: nowrap;">
                    أهلاً، <span style="color: white; font-weight: bold;">${currentUser.username.split(' ')[0]}</span>
                </span>
                <button onclick="State.logout()" class="btn-login" style="cursor:pointer; border-color: #ff4d4d; color: #ff4d4d; background: rgba(255, 77, 77, 0.03); padding: 8px 15px;">
                    <i class="fas fa-sign-out-alt" style="margin-left: 5px;"></i> خروج
                </button>
            </div>
        `;

        // Ensure links are visible for admin too
        if (navLinks) {
            navLinks.style.display = 'flex';
        }
    }
});

// Floating Math Symbols on Mouse Move
document.addEventListener('mousemove', (e) => {
    // Generate multiple symbols per move for a massive effect
    const intensity = 3; // Number of symbols per trigger
    if (Math.random() < 0.5) {
        for (let i = 0; i < intensity; i++) {
            const symbols = ['+', '−', '×', '÷', '=', '√', 'π', '∞', '∑', '∫', '∆', 'θ', 'sin', 'cos', 'tan', 'log', 'x²', 'y', 'dy/dx', '∫dx', '1/2', '¾'];
            const colors = [
                '#00d4ff', '#ffd700', '#ff4d4d', '#25d366', '#ffffff', '#ff00ff', '#7b2ff7', '#ffa500', '#00ffea'
            ];

            const symbol = document.createElement('div');
            symbol.className = 'math-symbol';
            symbol.textContent = symbols[Math.floor(Math.random() * symbols.length)];

            symbol.style.color = colors[Math.floor(Math.random() * colors.length)];

            // Random trajectory with more spread
            const vx = (Math.random() - 0.5) * 400;
            const vy = (Math.random() - 0.5) * 400;
            const vr = (Math.random() - 0.5) * 1080;

            // Offset starting position slightly for each of the multiple symbols
            const offsetX = (Math.random() - 0.5) * 20;
            const offsetY = (Math.random() - 0.5) * 20;

            symbol.style.left = (e.clientX + offsetX) + 'px';
            symbol.style.top = (e.clientY + offsetY) + 'px';
            symbol.style.setProperty('--x', `${vx}px`);
            symbol.style.setProperty('--y', `${vy}px`);
            symbol.style.setProperty('--r', `${vr}deg`);

            document.body.appendChild(symbol);

            setTimeout(() => {
                symbol.remove();
            }, 1200);
        }
    }
});

// Floating Support Icon (WhatsApp)
function openWhatsApp() {
    window.open('https://wa.me/201110922801', '_blank');
}
