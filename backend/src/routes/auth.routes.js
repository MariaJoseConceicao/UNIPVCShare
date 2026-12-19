import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { signToken } from '../middleware/auth.js';

const router = Router();

// Only IPVC addresses can create an account (the email is lowercased first).
const IPVC_EMAIL_RE = /^[^\s@]+@ipvc\.pt$/;
const PUBLIC_USER = 'id, name, email, school, avatar_url, created_at';

// POST /api/auth/register  { name, email, password, school? } -> { token, user }
router.post('/register', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const school = String(req.body?.school ?? '').trim();

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (!IPVC_EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Only IPVC emails (@ipvc.pt) can register' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must have at least 6 characters' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, school)
       VALUES ($1, $2, $3, $4)
       RETURNING ${PUBLIC_USER}`,
      [name, email, passwordHash, school],
    );
    const user = rows[0];
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not create account' });
  }
});

// POST /api/auth/login  { email, password } -> { token, user }
router.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT ${PUBLIC_USER}, password_hash FROM users WHERE email = $1`,
      [email],
    );
    const row = rows[0];
    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const { password_hash: _hash, ...user } = row;
    res.json({ token: signToken(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not log in' });
  }
});

export default router;
