import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { AVATAR_UPLOAD, deleteImage, imageUpload, uploadImage } from '../config/cloudinary.js';

const router = Router();
router.use(requireAuth);

const PUBLIC_USER = 'id, name, email, school, avatar_url, created_at';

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

// PUT /api/users/me/password  { currentPassword, newPassword } -> 204
// A wrong current password returns 400 (not 401), because the frontend treats
// any 401 as an expired token and logs the user out.
router.put('/me/password', async (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password are required' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must have at least 6 characters' });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ error: 'New password must be different from the current one' });
  }

  try {
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });

    if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, req.user.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not change password' });
  }
});

// Saves the new picture URL (null removes it) and deletes the old picture from Cloudinary.
// Returns the updated user, or null when the user does not exist.
async function saveAvatar(userId, avatarUrl) {
  const { rows } = await pool.query(
    `UPDATE users
        SET avatar_url = $1
       FROM (SELECT id AS old_id, avatar_url AS old_avatar_url
               FROM users WHERE id = $2 FOR UPDATE) old
      WHERE id = old_id
      RETURNING ${PUBLIC_USER}, old_avatar_url`,
    [avatarUrl, userId],
  );
  if (!rows[0]) return null;
  const { old_avatar_url: oldAvatarUrl, ...user } = rows[0];
  if (oldAvatarUrl) await deleteImage(oldAvatarUrl);
  return user;
}

// PUT /api/users/me/avatar  multipart/form-data { image (file) } -> user
router.put('/me/avatar', imageUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose an image first' });

  let avatarUrl;
  try {
    avatarUrl = await uploadImage(req.file.buffer, AVATAR_UPLOAD);
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: 'Could not upload image' });
  }

  try {
    const user = await saveAvatar(req.user.id, avatarUrl);
    if (!user) {
      await deleteImage(avatarUrl);
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    await deleteImage(avatarUrl); // do not leave an unused image on Cloudinary
    res.status(500).json({ error: 'Could not save profile picture' });
  }
});

// DELETE /api/users/me/avatar -> user (without a picture)
router.delete('/me/avatar', async (req, res) => {
  try {
    const user = await saveAvatar(req.user.id, null);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not remove profile picture' });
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
                u.id AS other_user_id, u.name AS other_user_name,
                u.avatar_url AS other_user_avatar_url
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
                u.id AS other_user_id, u.name AS other_user_name,
                u.avatar_url AS other_user_avatar_url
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/users/:id -> public profile { id, name, school, avatar_url, created_at, materials }
// No email: other users only see what is needed to know who they trade with.
// Materials that are already closed are left out.
// Keep this route last, so it does not catch /me, /me/history, ...
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    return res.status(404).json({ error: 'User not found' });
  }

  try {
    const [user, materials] = await Promise.all([
      pool.query('SELECT id, name, school, avatar_url, created_at FROM users WHERE id = $1', [id]),
      pool.query(
        `SELECT id, title, category, mode, location, image_url, status, created_at
           FROM materials
          WHERE owner_id = $1 AND status <> 'closed'
          ORDER BY created_at DESC`,
        [id],
      ),
    ]);
    if (!user.rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ ...user.rows[0], materials: materials.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load user' });
  }
});

export default router;
