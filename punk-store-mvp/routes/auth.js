
const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

router.post('/register',
  body('username').isLength({min:3}).trim(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({min:6}),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({errors: errors.array()});
    const { username, email, password } = req.body;
    try {
      const exists = db.prepare('SELECT id FROM users WHERE email=? OR username=?').get(email, username);
      if (exists) return res.status(400).json({error: 'user_exists'});
      const hash = bcrypt.hashSync(password, 10);
      const info = db.prepare('INSERT INTO users (username,email,password_hash) VALUES (?,?,?)').run(username, email, hash);
      const user = { id: info.lastInsertRowid, username, email, role:'user' };
      const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
      res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
      res.json(user);
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'server_error'});
    }
  }
);

router.post('/login',
  body('email').isString(),
  body('password').isString(),
  (req, res) => {
    const { email, password } = req.body;
    const row = db.prepare('SELECT * FROM users WHERE email=? OR username=?').get(email, email);
    if (!row) return res.status(400).json({error:'invalid_credentials'});
    if (!bcrypt.compareSync(password, row.password_hash)) return res.status(400).json({error:'invalid_credentials'});
    const user = { id: row.id, username: row.username, email: row.email, role: row.role };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
    res.json(user);
  }
);

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ok:true});
});

router.get('/me', (req, res) => {
  const token = req.cookies?.token || req.headers['authorization']?.replace('Bearer ','').trim();
  if (!token) return res.json(null);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    res.json(payload);
  } catch (e) {
    res.json(null);
  }
});

module.exports = router;
