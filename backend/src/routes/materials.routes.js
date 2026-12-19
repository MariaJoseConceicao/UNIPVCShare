import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { deleteImage, imageUpload, uploadImage } from '../config/cloudinary.js';

const router = Router();

const CATEGORIES = ['book', 'notes', 'calculator', 'other'];
const MODES = ['give', 'lend', 'swap'];
const LOCATIONS = ['Viana do Castelo', 'Ponte de Lima', 'Melgaço', 'Arcos de Valdevez'];
const STATUSES = ['available', 'reserved', 'closed'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// image_url is the Cloudinary URL of the material's picture (null when it has none).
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
// Closed materials (their request was completed) are never listed.
router.get('/', async (req, res) => {
  const search = String(req.query.search ?? '').trim();
  const location = String(req.query.location ?? '').trim();
  const category = String(req.query.category ?? '').trim();
  const mode = String(req.query.mode ?? '').trim();

  if (location && !LOCATIONS.includes(location)) return badRequest(res, 'Invalid location');
  if (category && !CATEGORIES.includes(category)) return badRequest(res, 'Invalid category');
  if (mode && !MODES.includes(mode)) return badRequest(res, 'Invalid mode');

  const conditions = ["m.status <> 'closed'"];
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

  const where = `WHERE ${conditions.join(' AND ')}`;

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

// POST /api/materials  multipart/form-data (or JSON without image)
//   { title, description?, category, mode, location, image? (file) } -> material
router.post('/', requireAuth, imageUpload, async (req, res) => {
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

  // The image is only uploaded after the fields are valid.
  let imageUrl = null;
  if (req.file) {
    try {
      imageUrl = await uploadImage(req.file.buffer);
    } catch (err) {
      console.error(err);
      return res.status(502).json({ error: 'Could not upload image' });
    }
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO materials (owner_id, title, description, category, mode, location, image_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'available')
       RETURNING id`,
      [req.user.id, title, description, category, mode, location, imageUrl],
    );
    res.status(201).json(await findMaterial(rows[0].id));
  } catch (err) {
    console.error(err);
    if (imageUrl) await deleteImage(imageUrl); // do not leave an unused image on Cloudinary
    res.status(500).json({ error: 'Could not create material' });
  }
});

// PUT /api/materials/:id  multipart/form-data (or JSON)
//   { title?, description?, category?, mode?, location?, status?, image? (file), removeImage? } -> material
// Sending a new image replaces the old one; removeImage=true removes it.
router.put('/:id', requireAuth, imageUpload, async (req, res) => {
  if (!isUuid(req.params.id)) return badRequest(res, 'Invalid material id');

  const { title, description, category, mode, location, status } = req.body ?? {};
  const removeImage = String(req.body?.removeImage ?? '') === 'true';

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

  let oldImageUrl;
  try {
    const existing = await pool.query('SELECT owner_id, image_url FROM materials WHERE id = $1', [
      req.params.id,
    ]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Material not found' });
    if (existing.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own materials' });
    }
    oldImageUrl = existing.rows[0].image_url;
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Could not update material' });
  }

  // undefined = keep the current image, null = remove it, string = new image.
  let newImageUrl;
  if (req.file) {
    try {
      newImageUrl = await uploadImage(req.file.buffer);
    } catch (err) {
      console.error(err);
      return res.status(502).json({ error: 'Could not upload image' });
    }
  } else if (removeImage) {
    newImageUrl = null;
  }
  const imageChanged = newImageUrl !== undefined;

  try {
    const { rows } = await pool.query(
      `UPDATE materials
          SET title = COALESCE($1, title),
              description = COALESCE($2, description),
              category = COALESCE($3, category),
              mode = COALESCE($4, mode),
              location = COALESCE($5, location),
              status = COALESCE($6, status),
              image_url = CASE WHEN $7 THEN $8 ELSE image_url END
        WHERE id = $9
        RETURNING id`,
      [
        title === undefined ? null : String(title).trim(),
        description === undefined ? null : String(description).trim(),
        category === undefined ? null : String(category),
        mode === undefined ? null : String(mode),
        location === undefined ? null : String(location),
        status === undefined ? null : String(status),
        imageChanged,
        imageChanged ? newImageUrl : null,
        req.params.id,
      ],
    );
    if (imageChanged && oldImageUrl) await deleteImage(oldImageUrl);
    res.json(await findMaterial(rows[0].id));
  } catch (err) {
    console.error(err);
    if (newImageUrl) await deleteImage(newImageUrl);
    res.status(500).json({ error: 'Could not update material' });
  }
});

// DELETE /api/materials/:id -> 204
router.delete('/:id', requireAuth, async (req, res) => {
  if (!isUuid(req.params.id)) return badRequest(res, 'Invalid material id');

  try {
    const existing = await pool.query('SELECT owner_id, image_url FROM materials WHERE id = $1', [
      req.params.id,
    ]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Material not found' });
    if (existing.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own materials' });
    }

    await pool.query('DELETE FROM materials WHERE id = $1', [req.params.id]);
    await deleteImage(existing.rows[0].image_url); // also remove its picture from Cloudinary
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
