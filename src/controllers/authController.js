const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const config = require('../config');
const users = require('../services/users');
const { z } = require('../utils/validate');

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function signToken(user) {
  const payload = { sub: user.id, role: user.role };
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

async function register(req, res) {
  const parse = registerSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const { email, password, fullName, phone } = parse.data;

  const existing = await users.getUserByEmail(email);
  if (existing) return res.status(409).json({ error: 'Email already in use' });

  const user = await users.createUser({ email, password, fullName, phone, role: 'customer' });
  const token = signToken({ id: user.id, role: 'customer' });
  return res.status(201).json({ token, user });
}

async function login(req, res) {
  const parse = loginSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Invalid data', details: parse.error.flatten() });
  const { email, password } = parse.data;
  const user = await users.getUserByEmail(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = signToken(user);
  return res.json({ token, user: { id: user.id, email: user.email, fullName: user.full_name, phone: user.phone, role: user.role } });
}

async function me(req, res) {
  const user = await users.getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  return res.json({ id: user.id, email: user.email, fullName: user.full_name, phone: user.phone, role: user.role });
}

module.exports = { register, login, me };
