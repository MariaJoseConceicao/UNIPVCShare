import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const PUBLIC_USER = 'id, name, email, school, created_at';

// GET /api/users/me -> user
router.get('/me', async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${PUBLIC_USER} FROM users WHERE id = $1`, [req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load profile' });
  }
});

// PUT /api/users/me  { name?, school? } -> user
router.put('/me', async (req, res) => {
  const { name, school } = req.body ?? {};

  if (name !== undefined && !String(name).trim()) {
    return res.status(400).json({ error: 'Name cannot be empty' });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE users
         SET name = COALESCE($1, name),
             school = COALESCE($2, school)
       WHERE id = $3
       RETURNING ${PUBLIC_USER}`,
      [
        name === undefined ? null : String(name).trim(),
        school === undefined ? null : String(school).trim(),
        req.user.id,
      ],
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update profile' });
  }
});

// GET /api/users/me/history -> { materials, requestsMade, requestsReceived }
router.get('/me/history', async (req, res) => {
  const userId = req.user.id;
  try {
    const [materials, made, received] = await Promise.all([
      pool.query(
        `SELECT id, title, category, mode, location, image_url, status, created_at
           FROM materials
          WHERE owner_id = $1
          ORDER BY created_at DESC`,
        [userId],
      ),
      pool.query(
        `SELECT r.id, r.status, r.note, r.created_at, r.updated_at,
                m.id AS material_id, m.title AS material_title,
                u.id AS other_user_id, u.name AS other_user_name
           FROM requests r
           JOIN materials m ON m.id = r.material_id
           JOIN users u ON u.id = r.owner_id
          WHERE r.requester_id = $1
          ORDER BY r.created_at DESC`,
        [userId],
      ),
      pool.query(
        `SELECT r.id, r.status, r.note, r.created_at, r.updated_at,
                m.id AS material_id, m.title AS material_title,
                u.id AS other_user_id, u.name AS other_user_name
           FROM requests r
           JOIN materials m ON m.id = r.material_id
           JOIN users u ON u.id = r.requester_id
          WHERE r.owner_id = $1
          ORDER BY r.created_at DESC`,
        [userId],
      ),
    ]);

    res.json({
      materials: materials.rows,
      requestsMade: made.rows,
      requestsReceived: received.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load history' });
  }
});

export default router;
