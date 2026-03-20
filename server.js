const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = 3001;
const SECRET = 'socialsecret';

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Auth Midleware
const auth = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
        req.user = jwt.verify(token, SECRET);
        next();
    } catch(err) {
        res.status(401).json({ error: "Invalid token" });
    }
};

// API: Register
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hash = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hash], function(err) {
            if (err) return res.status(400).json({ error: "Username exists" });
            res.json({ message: "Registered!" });
        });
    } catch(err) { res.status(500).json({ error: err.message }); }
});

// API: Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], async (err, user) => {
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ error: "Invalid credentials" });
        }
        const token = jwt.sign({ id: user.id, username: user.username }, SECRET);
        res.json({ token, user: { id: user.id, username: user.username } });
    });
});

// API: Create Post
app.post('/api/posts', auth, (req, res) => {
    db.run(`INSERT INTO posts (user_id, content) VALUES (?, ?)`, [req.user.id, req.body.content], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, content: req.body.content, user_id: req.user.id });
    });
});

// API: Get Feed (All posts for simplicity with like counts & username)
app.get('/api/posts', (req, res) => {
    const query = `
        SELECT p.*, u.username, 
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes
        FROM posts p
        JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// API: Like a Post
app.post('/api/posts/:id/like', auth, (req, res) => {
    db.run(`INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)`, [req.user.id, req.params.id], function(err) {
        res.json({ message: "Liked" });
    });
});

app.listen(PORT, () => console.log(`Social App running on http://localhost:${PORT}`));
