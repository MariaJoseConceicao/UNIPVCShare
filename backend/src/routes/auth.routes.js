import { createHmac, randomInt } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { sendMail } from '../lib/mailer.js';
import { signToken } from '../middleware/auth.js';

const router = Router();

// Only IPVC addresses can create an account (the email is lowercased first).
const IPVC_EMAIL_RE = /^[^\s@]+@ipvc\.pt$/;
const PUBLIC_USER = 'id, name, email, school, avatar_url, created_at';

const CODE_MINUTES = 15; // how long a code is valid
const MAX_ATTEMPTS = 5; // wrong codes allowed before a new one is needed
const RESEND_SECONDS = 60; // minimum time between two emails to the same address

// Only a hash of the code is stored. It is keyed with the server secret, because a
// plain hash of 6 digits could be guessed by trying them all.
function hashCode(email, code) {
  return createHmac('sha256', process.env.JWT_SECRET).update(`${email}:${code}`).digest('hex');
}

// POST /api/auth/register  { name, email, password, school? } -> 202 { email }
// Does not create the account yet: it emails a 6-digit code, which is confirmed in
// /register/verify. Sending the same form again (after RESEND_SECONDS) sends a new code.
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

  const code = String(randomInt(1_000_000)).padStart(6, '0');
  const codeHash = hashCode(email, code);

  try {
    const existing = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (existing.rows[0]) return res.status(409).json({ error: 'Email already registered' });

    // Old sign-ups that were never confirmed are not kept.
    await pool.query("DELETE FROM pending_registrations WHERE expires_at < now() - interval '1 day'");

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO pending_registrations AS p (email, name, school, password_hash, code_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, now() + make_interval(mins => $6))
       ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name, school = EXCLUDED.school,
             password_hash = EXCLUDED.password_hash, code_hash = EXCLUDED.code_hash,
             expires_at = EXCLUDED.expires_at, attempts = 0, last_sent_at = now()
         WHERE p.last_sent_at <= now() - make_interval(secs => $7)
       RETURNING email`,
      [email, name, school, passwordHash, codeHash, CODE_MINUTES, RESEND_SECONDS],
    );
    if (!rows[0]) {
      return res.status(429).json({ error: 'A code was just sent. Wait a minute before asking for a new one' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Could not create account' });
  }

  try {
    await sendMail({
      to: email,
      subject: `${code} is your UNIPVC Share code`,
      text: [
        `Your UNIPVC Share confirmation code is: ${code}`,
        `It is valid for ${CODE_MINUTES} minutes.`,
        'If you did not try to create an account, ignore this email and do not share the code.',
        'UNIPVC Share is a student project at IPVC.',
      ].join('\n\n'),
    });
    res.status(202).json({ email });
  } catch (err) {
    console.error(err);
    // Forget this code, so the user can try again without waiting.
    await pool
      .query('DELETE FROM pending_registrations WHERE email = $1 AND code_hash = $2', [email, codeHash])
      .catch(console.error);
    res.status(502).json({ error: 'Could not send the email with the code. Try again later' });
  }
});

// POST /api/auth/register/verify  { email, password, code } -> 201 { token, user }
// The password is checked again, so a code only confirms the sign-up of the person who
// chose that password, and not one that somebody else started with the same email.
router.post('/register/verify', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const code = String(req.body?.code ?? '').trim();

  if (!email || !password || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter the 6-digit code from the email' });
  }

  try {
    // Every try is counted before it is checked, so parallel guesses cannot pass the limit.
    const { rows } = await pool.query(
      `UPDATE pending_registrations
          SET attempts = attempts + 1
        WHERE email = $1 AND attempts < $2 AND expires_at > now()
        RETURNING password_hash, code_hash, attempts`,
      [email, MAX_ATTEMPTS],
    );
    const pending = rows[0];
    if (!pending) {
      return res.status(400).json({ error: 'This code is no longer valid. Ask for a new one' });
    }

    const codeHash = hashCode(email, code);
    if (pending.code_hash !== codeHash) {
      const left = MAX_ATTEMPTS - pending.attempts;
      return res.status(400).json({
        error: left > 0 ? `Wrong code. Attempts left: ${left}` : 'Wrong code. Ask for a new one',
      });
    }
    if (!(await bcrypt.compare(password, pending.password_hash))) {
      return res.status(400).json({ error: 'The registration data changed. Fill in the form again' });
    }

    // Moves the sign-up to users in one step: the code cannot be used twice.
    const created = await pool.query(
      `WITH confirmed AS (
         DELETE FROM pending_registrations
          WHERE email = $1 AND code_hash = $2 AND password_hash = $3
          RETURNING name, email, password_hash, school
       )
       INSERT INTO users (name, email, password_hash, school)
       SELECT name, email, password_hash, school FROM confirmed
       RETURNING ${PUBLIC_USER}`,
      [email, codeHash, pending.password_hash],
    );
    const user = created.rows[0];
    if (!user) return res.status(400).json({ error: 'This code is no longer valid. Ask for a new one' });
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
