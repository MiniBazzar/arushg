
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const balRow = db.prepare('SELECT balance FROM wallet_balances WHERE user_id=?').get(req.user.id);
  const balance = balRow?.balance || 0;
  const txns = db.prepare('SELECT * FROM wallet_txns WHERE user_id=? ORDER BY id DESC LIMIT 100').all(req.user.id);
  res.json({ balance, txns });
});

module.exports = router;
