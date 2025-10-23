const { v4: uuidv4 } = require('uuid');
const { query } = require('../db');

async function createPayment({ reservationId, amount, method = 'test', transactionRef = null }) {
  const id = uuidv4();
  await query(
    `INSERT INTO payments (id, reservation_id, amount, method, status, transaction_ref)
     VALUES (?,?,?,?,?,?)`,
    [id, reservationId, amount, method, 'paid', transactionRef]
  );
  return getPaymentById(id);
}

async function getPaymentById(id) {
  const rows = await query('SELECT * FROM payments WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function listPayments({ reservationId }) {
  if (reservationId) {
    return query('SELECT * FROM payments WHERE reservation_id = ? ORDER BY created_at DESC', [reservationId]);
  }
  return query('SELECT * FROM payments ORDER BY created_at DESC LIMIT 500');
}

module.exports = { createPayment, getPaymentById, listPayments };
