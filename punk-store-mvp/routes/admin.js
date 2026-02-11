
const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.post('/credit', (req, res) => {
  const { username, amount_paise, note } = req.body;
  if (!username || !amount_paise) return res.status(400).json({error:'invalid_input'});
  const user = db.prepare('SELECT * FROM users WHERE username=?').get(username);
  if (!user) return res.status(404).json({error:'user_not_found'});
  db.prepare('INSERT INTO wallet_txns (user_id, type, amount, ref, note) VALUES (?,?,?,?,?)')
    .run(user.id, 'credit', amount_paise, `ADMIN-${Date.now()}`, note || 'Admin credit');
  res.json({ok:true});
});

router.post('/product', (req, res) => {
  const { name, description, price_paise, stock, active } = req.body;
  if (!name || !price_paise) return res.status(400).json({error:'invalid_input'});
  const info = db.prepare('INSERT INTO products (name, description, price, stock, active) VALUES (?,?,?,?,?)')
    .run(name, description || '', price_paise, stock || 0, active ? 1 : 1);
  res.json({ ok:true, id: info.lastInsertRowid });
});

router.post('/announce', (req, res) => {
  const { title, body, visible } = req.body;
  db.prepare('INSERT INTO announcements (title, body, visible) VALUES (?,?,?)').run(title || 'Update', body || '', visible ? 1 : 1);
  res.json({ok:true});
});

router.get('/users', (req, res) => {
  const rows = db.prepare('SELECT id, username, email, role, created_at FROM users ORDER BY id DESC LIMIT 200').all();
  res.json(rows);
});

module.exports = router;
