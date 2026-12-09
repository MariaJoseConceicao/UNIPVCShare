
// Rotas dos pedidos. Esta parte trata de mudar o estado de um pedido (aceitar, recusar, cancelar, concluir).

import express from 'express';
import { pool } from '../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Define que transições de estado são permitidas e quem as pode fazer.
const TRANSITIONS = {
  pending:  { accepted: 'owner', declined: 'owner', cancelled: 'requester' },
  accepted: { completed: 'owner', cancelled: 'requester' },
};

// Define o estado que o material passa a ter consoante o novo estado
// do pedido. p.ex, ao aceitar, o material fica reservado.
const MATERIAL_STATUS = {
  accepted: 'reserved',
  declined: 'available',
  cancelled: 'available',
  completed: 'closed',
};


function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

// ---------------------------------------------------------------
// PATCH /api/requests/:id/status  -> mudar o estado de um pedido
// ---------------------------------------------------------------
router.patch('/:id/status', auth, async (req, res) => {
  // Lê o novo estado enviado no corpo e o id do utilizador autenticado
  const newStatus = req.body?.status;
  const userId = req.user.id;
  const client = await pool.connect();

  try {
   
    await client.query('BEGIN');

    const { rows } = await client.query(
      'SELECT * FROM requests WHERE id = $1 FOR UPDATE',
      [req.params.id]
    );
    const request = rows[0];
    if (!request) fail(404, 'Pedido não encontrado');

    // Descobre o papel do utilizador neste pedido: dono do material, quem pediu, ou nenhum. Quem não faz parte do pedido recebe 403.
    let role = null;
    if (request.owner_id === userId) role = 'owner';
    else if (request.requester_id === userId) role = 'requester';
    if (!role) fail(403, 'Sem permissão para este pedido');

    const allowedRole = TRANSITIONS[request.status]?.[newStatus];
    if (!allowedRole) fail(400, `Transição inválida: ${request.status} → ${newStatus}`);
    if (allowedRole !== role) fail(403, 'Não podes fazer esta alteração');

    // Atualiza o estado do pedido e a data de atualização.
    const { rows: updatedRows } = await client.query(
      'UPDATE requests SET status = $1, updated_at = now() WHERE id = $2 RETURNING *',
      [newStatus, request.id]
    );

    // Atualiza o estado do material (p.ex: fica "reserved").
    await client.query(
      'UPDATE materials SET status = $1 WHERE id = $2',
      [MATERIAL_STATUS[newStatus], request.material_id]
    );

    // Quando um pedido é aceite, os outros pedidos pendentes para o mesmo material são recusados automaticamente, porque já está reservado.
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
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  } finally {
    client.release();
  }
});

export default router;