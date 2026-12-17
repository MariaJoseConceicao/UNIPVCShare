import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const CATEGORIES = ['book', 'notes', 'calculator', 'other'];
const MODES = ['give', 'lend', 'swap'];
const LOCATIONS = ['Viana do Castelo', 'Ponte de Lima', 'Melgaço', 'Arcos de Valdevez'];
const STATUSES = ['available', 'reserved', 'closed'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// image_url stays null until the Cloudinary upload step.
const MATERIAL_FIELDS = `
  m.id, m.owner_id, m.title, m.description, m.category, m.mode,
  m.location, m.image_url, m.status, m.created_at, u.name AS owner_name
`;
const MATERIAL_FROM = `
  FROM materials m
  JOIN users u ON u.id = m.owner_id
`;

function badRequest(res, error) {
  return res.status(400).json({ error });
}

function isUuid(value) {
  return UUID_RE.test(String(value ?? ''));
}

async function findMaterial(id) {
  const { rows } = await pool.query(
    `SELECT ${MATERIAL_FIELDS} ${MATERIAL_FROM} WHERE m.id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

// Escapes the LIKE wildcards (% and _) so the user's text is matched literally.
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// GET /api/materials?search=&location=&category=&mode= -> material[]
// Every filter is optional and they can be combined.
// search looks for the text in the title and in the description (case insensitive).
router.get('/', async (req, res) => {
  const search = String(req.query.search ?? '').trim();
  const location = String(req.query.location ?? '').trim();
  const category = String(req.query.category ?? '').trim();
  const mode = String(req.query.mode ?? '').trim();

  if (location && !LOCATIONS.includes(location)) return badRequest(res, 'Invalid location');
  if (category && !CATEGORIES.includes(category)) return badRequest(res, 'Invalid category');
  if (mode && !MODES.includes(mode)) return badRequest(res, 'Invalid mode');

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${escapeLike(search)}%`);
    conditions.push(`(m.title ILIKE $${params.length} OR m.description ILIKE $${params.length})`);
  }
  if (location) {
    params.push(location);
    conditions.push(`m.location = $${params.length}`);
  }
  if (category) {
    params.push(category);
    conditions.push(`m.category = $${params.length}`);
  }
  if (mode) {
    params.push(mode);
    conditions.push(`m.mode = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const { rows } = await pool.query(
      `SELECT ${MATERIAL_FIELDS} ${MATERIAL_FROM} ${where} ORDER BY m.created_at DESC`,
      params,
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not list materials' });
  }
});

// GET /api/materials/:id -> material
router.get('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) return badRequest(res, 'Invalid material id');

  try {
    const material = await findMaterial(req.params.id);
    if (!material) return res.status(404).json({ error: 'Material not found' });
    res.json(material);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load material' });
  }
});

// POST /api/materials  { title, description?, category, mode, location } -> material
router.post('/', requireAuth, async (req, res) => {
  const title = String(req.body?.title ?? '').trim();
  const description = String(req.body?.description ?? '').trim();
  const category = String(req.body?.category ?? '').trim();
  const mode = String(req.body?.mode ?? '').trim();
  const location = String(req.body?.location ?? '').trim();

  if (!title) return badRequest(res, 'Title is required');
  if (title.length > 120) return badRequest(res, 'Title is too long');
  if (description.length > 2000) return badRequest(res, 'Description is too long');
  if (!CATEGORIES.includes(category)) return badRequest(res, 'Invalid category');
  if (!MODES.includes(mode)) return badRequest(res, 'Invalid mode');
  if (!LOCATIONS.includes(location)) return badRequest(res, 'Invalid location');

  try {
    const { rows } = await pool.query(
      `INSERT INTO materials (owner_id, title, description, category, mode, location, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'available')
       RETURNING id`,
      [req.user.id, title, description, category, mode, location],
    );
    res.status(201).json(await findMaterial(rows[0].id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create material' });
  }
});

// PUT /api/materials/:id  { title?, description?, category?, mode?, location?, status? } -> material
router.put('/:id', requireAuth, async (req, res) => {
  if (!isUuid(req.params.id)) return badRequest(res, 'Invalid material id');

  const { title, description, category, mode, location, status } = req.body ?? {};

  if (title !== undefined && !String(title).trim()) return badRequest(res, 'Title cannot be empty');
  if (title !== undefined && String(title).trim().length > 120) return badRequest(res, 'Title is too long');
  if (description !== undefined && String(description).trim().length > 2000) {
    return badRequest(res, 'Description is too long');
  }
  if (category !== undefined && !CATEGORIES.includes(String(category))) {
    return badRequest(res, 'Invalid category');
  }
  if (mode !== undefined && !MODES.includes(String(mode))) return badRequest(res, 'Invalid mode');
  if (location !== undefined && !LOCATIONS.includes(String(location))) {
    return badRequest(res, 'Invalid location');
  }
  if (status !== undefined && !STATUSES.includes(String(status))) return badRequest(res, 'Invalid status');

  try {
    const existing = await pool.query('SELECT owner_id FROM materials WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Material not found' });
    if (existing.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own materials' });
    }

    const { rows } = await pool.query(
      `UPDATE materials
          SET title = COALESCE($1, title),
              description = COALESCE($2, description),
              category = COALESCE($3, category),
              mode = COALESCE($4, mode),
              location = COALESCE($5, location),
              status = COALESCE($6, status)
        WHERE id = $7
        RETURNING id`,
      [
        title === undefined ? null : String(title).trim(),
        description === undefined ? null : String(description).trim(),
        category === undefined ? null : String(category),
        mode === undefined ? null : String(mode),
        location === undefined ? null : String(location),
        status === undefined ? null : String(status),
        req.params.id,
      ],
    );
    res.json(await findMaterial(rows[0].id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update material' });
  }
});

// DELETE /api/materials/:id -> 204
router.delete('/:id', requireAuth, async (req, res) => {
  if (!isUuid(req.params.id)) return badRequest(res, 'Invalid material id');

  try {
    const existing = await pool.query('SELECT owner_id FROM materials WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Material not found' });
    if (existing.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own materials' });
    }

    await pool.query('DELETE FROM materials WHERE id = $1', [req.params.id]);
    res.status(204).end();
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'Material is in use and cannot be deleted' });
    }
    console.error(err);
    res.status(500).json({ error: 'Could not delete material' });
  }
});

export default router;
