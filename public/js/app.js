const API = 'http://localhost:3001/api';
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));

const views = {
    login: document.getElementById('login-view'),
    feed: document.getElementById('feed-view')
};

const nav = {
    feed: document.getElementById('nav-feed'),
    login: document.getElementById('nav-login'),
    logout: document.getElementById('nav-logout')
};

function showView(view) {
    Object.values(views).forEach(v => v.style.display = 'none');
    views[view].style.display = 'block';
}

function init() {
    if (token) {
        nav.login.style.display = 'none';
        nav.logout.style.display = 'inline';
        showView('feed');
        loadPosts();
    } else {
        nav.login.style.display = 'inline';
        nav.logout.style.display = 'none';
        showView('login');
    }
}

nav.logout.addEventListener('click', () => {
    localStorage.clear();
    token = null; 
    user = null;
    init();
});

nav.feed.addEventListener('click', () => {
    if(token) { showView('feed'); loadPosts(); } 
    else { alert("Login first!"); showView('login'); }
});

// Auth
document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-user').value;
    const password = document.getElementById('reg-pass').value;
    
    const res = await fetch(`${API}/register`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, password})
    });
    if (res.ok) { alert('Registered! Please login.'); document.getElementById('register-form').reset(); }
    else { const err = await res.json(); alert(err.error); }
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    
    const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, password})
    });
    const data = await res.json();
    if (res.ok) {
        token = data.token;
        user = data.user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        init();
    } else { alert(data.error); }
});

// Posts
document.getElementById('post-btn').addEventListener('click', async () => {
    const postContent = document.getElementById('post-content').value;
    if (!postContent) return;

    const res = await fetch(`${API}/posts`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({content: postContent})
    });

    if (res.ok) {
        document.getElementById('post-content').value = '';
        loadPosts();
    } else { alert("Failed to post"); }
});

async function loadPosts() {
    const res = await fetch(`${API}/posts`);
    const posts = await res.json();
    const container = document.getElementById('posts-container');
    container.innerHTML = '';
    
    posts.forEach(p => {
        const d = new Date(p.created_at).toLocaleString();
        const el = document.createElement('div');
        el.className = 'post-card';
        el.innerHTML = `
            <div class="post-header">
                <h4>@${p.username}</h4>
                <span>${d}</span>
            </div>
            <div class="post-body">${p.content}</div>
            <div class="post-footer">
                <button onclick="likePost(${p.id})">👍 ${p.likes} Likes</button>
            </div>
        `;
        container.appendChild(el);
    });
}

async function likePost(id) {
    if (!token) return alert("Login to like!");
    const res = await fetch(`${API}/posts/${id}/like`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) loadPosts();
}

init();
