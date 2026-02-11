
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: function(req, file, cb){ cb(null, uploadDir); },
  filename: function(req, file, cb){ 
    const unique = Date.now() + '-' + Math.round(Math.random()*1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// User creates a manual payment request
router.post('/create', requireAuth, upload.single('proof'), (req, res) => {
  const { method, amount_paise, note } = req.body;
  if (!method || !amount_paise) return res.status(400).json({error:'invalid_input'});
  const proof_path = req.file ? ('/uploads/' + req.file.filename) : null;
  const info = db.prepare('INSERT INTO payments (user_id, method, amount, status, proof_path, note) VALUES (?,?,?,?,?,?)')
    .run(req.user.id, method, Number(amount_paise), 'pending', proof_path, note || '');
  res.json({ok:true, payment_id: info.lastInsertRowid});
});

router.get('/mine', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM payments WHERE user_id=? ORDER BY id DESC').all(req.user.id);
  res.json(rows);
});

// Admin approves/rejects
router.post('/:id/approve', requireAuth, requireAdmin, (req, res) => {
  const id = req.params.id;
  const payment = db.prepare('SELECT * FROM payments WHERE id=?').get(id);
  if (!payment) return res.status(404).json({error:'not_found'});
  if (payment.status !== 'pending') return res.status(400).json({error:'already_processed'});
  db.transaction(() => {
    db.prepare('UPDATE payments SET status=? WHERE id=?').run('approved', id);
    db.prepare('INSERT INTO wallet_txns (user_id, type, amount, ref, note) VALUES (?,?,?,?,?)')
      .run(payment.user_id, 'credit', payment.amount, `PAY-${id}`, `Manual payment approved (${payment.method})`);
  })();
  res.json({ok:true});
});

router.post('/:id/reject', requireAuth, requireAdmin, (req, res) => {
  const id = req.params.id;
  const payment = db.prepare('SELECT * FROM payments WHERE id=?').get(id);
  if (!payment) return res.status(404).json({error:'not_found'});
  if (payment.status !== 'pending') return res.status(400).json({error:'already_processed'});
  db.prepare('UPDATE payments SET status=?, note=? WHERE id=?').run('rejected', req.body.note || '', id);
  res.json({ok:true});
});

module.exports = router;
