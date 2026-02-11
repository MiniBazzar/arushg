
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, name, description, price, stock, active FROM products WHERE active=1 ORDER BY id DESC').all();
  res.json(rows);
});

module.exports = router;
