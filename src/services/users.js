const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db');

async function createUser({ email, password, fullName, phone, role = 'customer' }) {
  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);
  const lowerEmail = email.toLowerCase();
  await query(
    `INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES (?,?,?,?,?,?)`,
    [id, lowerEmail, passwordHash, fullName, phone || null, role]
  );
  return { id, email: lowerEmail, fullName, phone, role };
}

async function getUserByEmail(email) {
  const rows = await query(`SELECT * FROM users WHERE email = ? LIMIT 1`, [email.toLowerCase()]);
  return rows[0] || null;
}

async function getUserById(id) {
  const rows = await query(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

module.exports = { createUser, getUserByEmail, getUserById };
