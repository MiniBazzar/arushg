
require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const cors = require('cors');
const db = require('./db');
const bcrypt = require('bcryptjs');

const { authOptional } = require('./middleware/auth');

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

// seed admin if missing
function seedAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@punk.store';
  const adminPass = process.env.ADMIN_PASSWORD || 'Punk@123';
  const row = db.prepare('SELECT * FROM users WHERE email=?').get(adminEmail);
  if (!row) {
    const hash = bcrypt.hashSync(adminPass, 10);
    db.prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('admin', adminEmail, hash, 'admin');
    console.log('[seed] Admin user created:', adminEmail);
  }
}
seedAdmin();

// routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/payments', require('./routes/payments'));

app.get('/api/announcements', authOptional, (req, res) => {
  const rows = db.prepare('SELECT * FROM announcements WHERE visible=1 ORDER BY created_at DESC').all();
  res.json(rows);
});

// static
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Punk Store server running on http://localhost:${PORT}`);
});
