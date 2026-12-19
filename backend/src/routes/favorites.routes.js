
// Favourites routes. All require login (the "auth" middleware), because favourites always belong to the authenticated user.

import express from 'express';
import { pool } from '../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// ---------------------------------------------------------------
// POST /api/favourites/:materialId  -> add a material to favourites
// ---------------------------------------------------------------
router.post('/:materialId', auth, async (req, res) => {
  try {
    // Try to insert the favourite. INSERT ... SELECT only inserts it if the material exists,
    // so no separate query is needed to verify it.
   
    const { rows } = await pool.query(
      `INSERT INTO favorites (user_id, material_id)
       SELECT $1, id FROM materials WHERE id = $2
       RETURNING *`,
      [req.user.id, req.params.materialId]
    );

    // If no row was inserted, the material does not exist.
    if (rows.length === 0)
      return res.status(404).json({ error: 'Material não encontrado' });

    res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = unique constraint violation: the user already had this favourite.
    if (err.code === '23505')
      return res.status(409).json({ error: 'Este material já está nos favoritos' });

    // 22P02 = malformed UUID in the URL.
    if (err.code === '22P02')
      return res.status(400).json({ error: 'Id inválido' });

    // Any other error is unexpected: log it and return 500.
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// ---------------------------------------------------------------
// DELETE /api/favourites/:materialId  -> remove a material from favourites
// ---------------------------------------------------------------
router.delete('/:materialId', auth, async (req, res) => {
  try {
    // Delete only this user's row for this material. Filtering by the token's user_id
    // prevents users from removing someone else's favourites.
    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND material_id = $2',
      [req.user.id, req.params.materialId]
    );

    // 204 = done, with no content to return.
    res.status(204).send();
  } catch (err) {
    if (err.code === '22P02')
      return res.status(400).json({ error: 'Id inválido' });

    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});
// ---------------------------------------------------------------
// GET /api/favorites  -> list the user's favourites
// ---------------------------------------------------------------
router.get('/', auth, async (req, res) => {
  try {
    // Join each favourite with the material data and owner name,
    // so the frontend can display the complete card without one request per material.
    // The newest favourites come first.
    const { rows } = await pool.query(
      `SELECT f.created_at,
              m.id, m.title, m.description, m.category, m.mode,
              m.location, m.status, m.image_url, m.owner_id,
              u.name AS owner_name
         FROM favorites f
         JOIN materials m ON m.id = f.material_id
         JOIN users u ON u.id = m.owner_id
        WHERE f.user_id = $1
        ORDER BY f.created_at DESC`,
      [req.user.id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

export default router;