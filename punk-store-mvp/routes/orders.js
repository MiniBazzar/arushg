
const express = require('express');
const { requireAuth } = require('../middleware/auth');
const db = require('../db');

const router = express.Router();

function getBalance(userId) {
  const row = db.prepare('SELECT balance FROM wallet_balances WHERE user_id=?').get(userId);
  return row?.balance || 0;
}

router.get('/', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT o.*, p.name AS product_name
    FROM orders o JOIN products p ON o.product_id=p.id
    WHERE o.user_id=? ORDER BY o.id DESC
  `).all(req.user.id);
  res.json(rows);
});

router.post('/', requireAuth, (req, res) => {
  const { product_id, qty } = req.body;
  if (!product_id || !qty || qty < 1) return res.status(400).json({error:'invalid_input'});
  const product = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(product_id);
  if (!product) return res.status(404).json({error:'product_not_found'});
  if (product.stock < qty) return res.status(400).json({error:'out_of_stock'});
  const amount = product.price * qty;
  const balance = getBalance(req.user.id);
  if (balance < amount) return res.status(400).json({error:'insufficient_balance', balance});

  const txn = db.transaction(() => {
    db.prepare('INSERT INTO wallet_txns (user_id, type, amount, ref, note) VALUES (?,?,?,?,?)')
      .run(req.user.id, 'debit', amount, `ORDER-${Date.now()}`, `Purchase: ${product.name} x${qty}`);
    db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(qty, product.id);
    const info = db.prepare('INSERT INTO orders (user_id, product_id, qty, amount, status, note) VALUES (?,?,?,?,?,?)')
      .run(req.user.id, product.id, qty, amount, 'completed', 'Delivery will be provided by admin panel.');
    return info.lastInsertRowid;
  });
  const orderId = txn();
  res.json({ok:true, order_id: orderId});
});

module.exports = router;
