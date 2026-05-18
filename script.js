const app = {
    // ESTADO
    users: JSON.parse(localStorage.getItem('school_users')) || [],
    posts: JSON.parse(localStorage.getItem('school_posts')) || [],
    currentUser: null,
    currentView: 'dashboard', // dashboard, materia_id, anuncios
    currentSubView: 'trabalho', // trabalho ou prova
    
    subjects: ['Matemática', 'Português', 'Inglês', 'História', 'Geografia', 'Biologia', 'Química', 'Física'],
    grades: ['6º Ano', '7º Ano', '8º Ano', '9º Ano', '1º Médio', '2º Médio', '3º Médio'],

    init() {
        this.updateRegisterFields();
        this.checkSession();
    },

    // --- AUTENTICAÇÃO ---
    toggleAuthMode(mode) {
        document.getElementById('login-form').classList.toggle('hidden', mode !== 'login');
        document.getElementById('register-form').classList.toggle('hidden', mode !== 'register');
        document.getElementById('tab-login').classList.toggle('active', mode === 'login');
        document.getElementById('tab-register').classList.toggle('active', mode === 'register');
    },

    updateRegisterFields() {
        const role = document.getElementById('reg-role').value;
        const container = document.getElementById('extra-fields');
        container.innerHTML = '';

        if (role === 'student') {
            container.innerHTML = `<select id="reg-grade" required>${this.grades.map(g => `<option value="${g}">${g}</option>`).join('')}</select>`;
        } else if (role === 'teacher') {
            container.innerHTML = `<input type="text" id="reg-subject" placeholder="Matérias (ex: Matemática, Física)" required>`;
        }
    },

    handleRegister(e) {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        if (this.users.find(u => u.email === email)) return alert("Email já cadastrado");

        const user = {
            id: Date.now(),
            name: document.getElementById('reg-name').value,
            email: email,
            password: document.getElementById('reg-password').value,
            role: document.getElementById('reg-role').value,
            grade: document.getElementById('reg-grade')?.value || null,
            subject: document.getElementById('reg-subject')?.value || null
        };

        this.users.push(user);
        localStorage.setItem('school_users', JSON.stringify(this.users));
        alert("Cadastro realizado! Faça login.");
        this.toggleAuthMode('login');
    },

    handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-password').value;
        const user = this.users.find(u => u.email === email && u.password === pass);

        if (user) {
            this.currentUser = user;
            sessionStorage.setItem('active_user', JSON.stringify(user));
            this.showApp();
        } else {
            alert("Credenciais inválidas");
        }
    },

    checkSession() {
        const saved = sessionStorage.getItem('active_user');
        if (saved) {
            this.currentUser = JSON.parse(saved);
            this.showApp();
        }
    },

    logout() {
        sessionStorage.removeItem('active_user');
        location.reload();
    },

    // --- INTERFACE ---
    showApp() {
        document.getElementById('auth-container').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');
        
        document.getElementById('user-display-name').textContent = this.currentUser.name;
        const roles = { student: 'Aluno', teacher: 'Professor', coord: 'Coordenação' };
        document.getElementById('user-display-role').textContent = roles[this.currentUser.role];
        document.getElementById('user-avatar').textContent = this.currentUser.name[0];

        this.renderMenu();
        this.renderAnnouncements();
        this.renderContent();
    },

    renderMenu() {
        const menu = document.getElementById('side-menu');
        let html = '<ul>';
        html += `<li onclick="app.setView('dashboard')" class="${this.currentView === 'dashboard' ? 'active' : ''}">🏠 Dashboard</li>`;
        
        if (this.currentUser.role !== 'coord') {
            this.subjects.forEach(s => {
                html += `<li onclick="app.setView('${s}')" class="${this.currentView === s ? 'active' : ''}">📚 ${s}</li>`;
            });
        } else {
            html += `<li onclick="app.setView('anuncios')" class="${this.currentView === 'anuncios' ? 'active' : ''}">📢 Gerenciar Anúncios</li>`;
        }
        
        html += '</ul>';
        menu.innerHTML = html;
    },

    setView(view) {
        this.currentView = view;
        this.renderMenu();
        this.renderContent();
    },

    setSubView(sub) {
        this.currentSubView = sub;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.innerText.toLowerCase().includes(sub)));
        this.renderContent();
    },

    renderAnnouncements() {
        const container = document.getElementById('announcements-section');
        const relevant = this.posts.filter(p => {
            if (p.contentType !== 'anuncio') return false;
            if (this.currentUser.role === 'coord') return true;
            return p.targets.includes('Todos') || p.targets.includes(this.currentUser.grade);
        });

        container.innerHTML = relevant.map(p => `
            <div class="announcement-bar">
                <h4>📢 ${p.title}</h4>
                <p>${p.desc}</p>
                <small>Postado em: ${new Date(p.createdAt).toLocaleDateString()}</small>
            </div>
        `).join('');
    },

    renderContent() {
        const grid = document.getElementById('cards-grid');
        const actionArea = document.getElementById('action-bar');
        const tabRow = document.getElementById('tab-container');
        
        actionArea.innerHTML = '';
        tabRow.classList.add('hidden');
        document.getElementById('current-context').textContent = this.currentView;

        // Lógica de botões de criação
        if (this.currentUser.role === 'teacher' && this.subjects.includes(this.currentView)) {
            actionArea.innerHTML = `<button class="btn-main" onclick="app.openModal('post')">+ Novo Conteúdo</button>`;
            tabRow.classList.remove('hidden');
        } else if (this.currentUser.role === 'coord' && this.currentView === 'anuncios') {
            actionArea.innerHTML = `<button class="btn-main" onclick="app.openModal('anuncio')">+ Criar Anúncio</button>`;
        }

        // Filtragem de Cards
        let filtered = this.posts.filter(p => {
            if (this.currentView === 'dashboard') return p.contentType !== 'anuncio';
            if (this.currentView === 'anuncios') return p.contentType === 'anuncio';
            return p.subject === this.currentView && p.type === this.currentSubView;
        });

        // Aluno só vê o que é da turma dele
        if (this.currentUser.role === 'student') {
            filtered = filtered.filter(p => p.targets.includes(this.currentUser.grade));
        }

        grid.innerHTML = filtered.map(p => `
            <div class="card">
                <span class="card-tag tag-${p.type}">${p.type || 'Aviso'}</span>
                <h4>${p.title}</h4>
                <span class="card-date">📅 Data: ${p.date.split('-').reverse().join('/')}</span>
                <p class="card-desc">${p.desc}</p>
                ${p.image ? `<img src="${p.image}" class="card-img">` : ''}
                <div class="card-footer">
                    <small>📌 ${p.subject || 'Coordenação'}</small>
                    ${(this.currentUser.role === 'coord' || (this.currentUser.role === 'teacher' && p.authorId === this.currentUser.id)) ? 
                        `<button class="btn-sec" onclick="app.deletePost(${p.id})">Excluir</button>` : ''}
                </div>
            </div>
        `).join('');
    },

    // --- OPERAÇÕES ---
    openModal(mode) {
        const modal = document.getElementById('modal-editor');
        const teacherFields = document.querySelectorAll('.teacher-only');
        const targetSelection = document.getElementById('target-selection');
        
        modal.classList.remove('hidden');
        document.getElementById('editor-form').reset();
        
        // Configura campos de matérias se for professor
        const subjectSelect = document.getElementById('post-subject');
        subjectSelect.innerHTML = this.subjects.map(s => `<option value="${s}">${s}</option>`).join('');
        if (this.subjects.includes(this.currentView)) subjectSelect.value = this.currentView;

        // Configura checkboxes de turmas
        targetSelection.innerHTML = `<label><input type="checkbox" value="Todos"> Todos</label>` + 
            this.grades.map(g => `<label><input type="checkbox" value="${g}"> ${g}</label>`).join('');

        if (mode === 'anuncio') {
            teacherFields.forEach(f => f.classList.add('hidden'));
            document.getElementById('post-type').value = 'anuncio';
            document.getElementById('modal-type-title').textContent = "Novo Anúncio da Coordenação";
        } else {
            teacherFields.forEach(f => f.classList.remove('hidden'));
            document.getElementById('modal-type-title').textContent = "Publicar Atividade/Prova";
        }
    },

    closeModal() {
        document.getElementById('modal-editor').classList.add('hidden');
    },

    async saveContent(e) {
        e.preventDefault();
        
        const targets = Array.from(document.querySelectorAll('#target-selection input:checked')).map(i => i.value);
        if (targets.length === 0) return alert("Selecione ao menos uma turma alvo");

        const file = document.getElementById('post-img').files[0];
        let imgBase64 = "";
        if (file) {
            imgBase64 = await this.toBase64(file);
        }

        const newPost = {
            id: Date.now(),
            authorId: this.currentUser.id,
            contentType: document.getElementById('post-type').value === 'anuncio' ? 'anuncio' : 'academic',
            title: document.getElementById('post-title').value,
            subject: document.getElementById('post-subject').value,
            type: document.getElementById('post-type').value,
            date: document.getElementById('post-date').value,
            desc: document.getElementById('post-desc').value,
            topics: document.getElementById('post-topics').value,
            guide: document.getElementById('post-guide').value,
            targets: targets,
            image: imgBase64,
            createdAt: new Date().toISOString()
        };

        this.posts.push(newPost);
        localStorage.setItem('school_posts', JSON.stringify(this.posts));
        this.closeModal();
        this.renderAnnouncements();
        this.renderContent();
    },

    deletePost(id) {
        if (!confirm("Deseja excluir permanentemente?")) return;
        this.posts = this.posts.filter(p => p.id !== id);
        localStorage.setItem('school_posts', JSON.stringify(this.posts));
        this.renderAnnouncements();
        this.renderContent();
    },

    toBase64: file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    })
};

window.onload = () => app.init();