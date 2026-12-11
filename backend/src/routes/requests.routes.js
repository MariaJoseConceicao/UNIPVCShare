// Request routes: create a request and change its status
// (accept, decline, cancel, complete).

import express from 'express';
import { pool } from '../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Defines which status transitions are allowed and who can perform them.
const TRANSITIONS = {
  pending:  { accepted: 'owner', declined: 'owner', cancelled: 'requester' },
  accepted: { completed: 'owner', cancelled: 'requester' },
};

// Defines the material's status based on the request's new status.
// For example, accepting a request reserves the material.
const MATERIAL_STATUS = {
  accepted: 'reserved',
  declined: 'available',
  cancelled: 'available',
  completed: 'closed',
};

// Throws an error with an HTTP status code
function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

// ---------------------------------------------------------------
// PATCH /api/requests/:id/status  -> change a request's status
// ---------------------------------------------------------------
router.patch('/:id/status', auth, async (req, res) => {
  // Read the new status from the request body and the authenticated user's ID.
  const newStatus = req.body?.status;
  const userId = req.user.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the request row for the duration of the transaction.
    const { rows } = await client.query(
      'SELECT * FROM requests WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    const request = rows[0];
    if (!request) fail(404, 'Pedido não encontrado');

    // Determine the user's role in this request: material owner, requester, or neither.
    // Users who are not part of the request receive a 403.
    let role = null;
    if (request.owner_id === userId) role = 'owner';
    else if (request.requester_id === userId) role = 'requester';
    if (!role) fail(403, 'Sem permissão para este pedido');

    // Check that the transition exists and that this role is allowed to perform it.
    const allowedRole = TRANSITIONS[request.status]?.[newStatus];
    if (!allowedRole) fail(400, `Transição inválida: ${request.status} → ${newStatus}`);
    if (allowedRole !== role) fail(403, 'Não podes fazer esta alteração');

    // Update the request status and its updated timestamp.
    const { rows: updatedRows } = await client.query(
      'UPDATE requests SET status = $1, updated_at = now() WHERE id = $2 RETURNING *',
      [newStatus, request.id]
    );

    // Update the material status (for example, to "reserved").
    await client.query(
      'UPDATE materials SET status = $1 WHERE id = $2',
      [MATERIAL_STATUS[newStatus], request.material_id]
    );

    // When a request is accepted, automatically decline other pending requests
    // for the same material because it is now reserved.
    if (newStatus === 'accepted') {
      await client.query(
        `UPDATE requests
            SET status = 'declined', updated_at = now()
          WHERE material_id = $1 AND status = 'pending' AND id <> $2`,
        [request.material_id, request.id]
      );
    }

    await client.query('COMMIT');
    res.json(updatedRows[0]);
  } catch (err) {
    await client.query('ROLLBACK');

    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.code === '22P02') return res.status(400).json({ error: 'Id inválido' });

    // Unique index violation (one_accepted_per_material):
    // another request for this material has already been accepted.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este material já tem um pedido aceite' });
    }

    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  } finally {
    client.release();
  }
});

// ---------------------------------------------------------------
// POST /api/requests  -> create a request for a material
// Body: { material_id, note? }
// ---------------------------------------------------------------
router.post('/', auth, async (req, res) => {
  // The requester is ALWAYS the authenticated user (never taken from the body),
  // so nobody can create requests on someone else's behalf.
  const userId = req.user.id;
  const materialId = req.body?.material_id;
  const note = req.body?.note?.trim() || null;
  const client = await pool.connect();

  try {
    // --- Validate the body before accessing the database ---
    if (!materialId) fail(400, 'material_id é obrigatório');
    if (note && note.length > 500) fail(400, 'A nota não pode ter mais de 500 caracteres');

    await client.query('BEGIN');

    // Lock the material row during the transaction so two simultaneous requests
    // from the same user cannot both pass validation.
    const { rows: materialRows } = await client.query(
      'SELECT id, owner_id, status FROM materials WHERE id = $1 FOR UPDATE',
      [materialId]
    );
    const material = materialRows[0];

    // --- Business rules ---
    if (!material) fail(404, 'Material não encontrado');
    if (material.owner_id === userId) fail(403, 'Não podes pedir um material teu');
    if (material.status !== 'available') fail(409, 'Este material já não está disponível');

    // Prevent duplicate pending requests from the same user for the same material.
    const { rows: existing } = await client.query(
      `SELECT id FROM requests
        WHERE material_id = $1 AND requester_id = $2 AND status = 'pending'`,
      [materialId, userId]
    );
    if (existing.length > 0) fail(409, 'Já tens um pedido pendente para este material');

    // --- Create the request (the owner is copied from the material) ---
    const { rows } = await client.query(
      `INSERT INTO requests (material_id, requester_id, owner_id, status, note)
       VALUES ($1, $2, $3, 'pending', $4)
       RETURNING *`,
      [material.id, userId, material.owner_id, note]
    );

    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');

    if (err.status) return res.status(err.status).json({ error: err.message });
    if (err.code === '22P02') return res.status(400).json({ error: 'Id inválido' });
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  } finally {
    client.release();
  }
});

export default router;