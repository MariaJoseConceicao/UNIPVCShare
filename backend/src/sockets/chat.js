import { pool } from '../db.js';
import jwt from 'jsonwebtoken';

// Request statuses in which the chat still accepts messages.
const CHAT_STATUSES = ['pending', 'accepted'];

// Returns the request if the user is the owner or requester; otherwise, returns null.
// The try/catch prevents an invalid ID (not a UUID) from crashing the server.
async function getRequestIfParticipant(requestId, userId) {
  try {
    const { rows } = await pool.query(
      `SELECT id, owner_id, requester_id, status
         FROM requests
        WHERE id = $1 AND (owner_id = $2 OR requester_id = $2)`,
      [requestId, userId]
    );
    return rows[0] || null;
  } catch {
    return null;
  }
}

export default function registerChat(io) {
  // --- JWT authentication: runs once per connection, before any events ---
  // This is the same token used for login (stored in the frontend's localStorage).
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Sem token'));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = payload.id; // The ID comes from the token, not the client.
      next();
    } catch {
      next(new Error('Sessão inválida ou expirada. Faz login outra vez.'));
    }
  });

  io.on('connection', (socket) => {
    // --- Personal user room ---
    // Used to send new-message notices on any app page,
    // even when the user is not inside the conversation.
    socket.join(`user:${socket.userId}`);

    // --- Join a request room and receive its message history ---
    socket.on('request:join', async (requestId, ack) => {
      try {
        const request = await getRequestIfParticipant(requestId, socket.userId);
        if (!request) return ack?.({ ok: false, error: 'Sem acesso a este pedido' });

        // One room per request.
        socket.join(`request:${requestId}`);

        // Message history in chronological order.
        const { rows: messages } = await pool.query(
          `SELECT id, sender_id, text, created_at
             FROM messages
            WHERE request_id = $1
            ORDER BY created_at ASC`,
          [requestId]
        );

        // The other person's name and picture, and the material title (for the chat header).
        const { rows: info } = await pool.query(
          `SELECT u.name AS other_name, u.avatar_url AS other_avatar_url, m.title AS material_title
             FROM requests r
             JOIN users u ON u.id = CASE WHEN r.owner_id = $2 THEN r.requester_id ELSE r.owner_id END
             JOIN materials m ON m.id = r.material_id
            WHERE r.id = $1`,
          [requestId, socket.userId]
        );

        ack?.({
          ok: true,
          me: socket.userId, // The frontend uses this to identify my messages.
          messages,
          status: request.status,
          other: info[0]?.other_name,
          otherAvatarUrl: info[0]?.other_avatar_url,
          material: info[0]?.material_title,
        });
      } catch {
        ack?.({ ok: false, error: 'Erro ao carregar mensagens' });
      }
    });

    // --- Send a message: validate, save, and broadcast it to the room ---
    socket.on('message:send', async ({ requestId, text } = {}, ack) => {
      try {
        // Validate (the database enforces a limit of 1–1000 characters).
        const clean = typeof text === 'string' ? text.trim() : '';
        if (clean.length < 1 || clean.length > 1000) {
          return ack?.({ ok: false, error: 'Mensagem deve ter 1 a 1000 caracteres' });
        }

        // Revalidate permissions on every send (the request status may have changed).
        const request = await getRequestIfParticipant(requestId, socket.userId);
        if (!request) return ack?.({ ok: false, error: 'Sem acesso a este pedido' });
        if (!CHAT_STATUSES.includes(request.status)) {
          return ack?.({ ok: false, error: 'Este pedido já não aceita mensagens' });
        }

        // Save the message to the database and retrieve the created message.
        const { rows } = await pool.query(
          `INSERT INTO messages (request_id, sender_id, text)
           VALUES ($1, $2, $3)
           RETURNING id, sender_id, text, created_at`,
          [requestId, socket.userId, clean]
        );

        // Send to everyone in the room (including the sender).
        io.to(`request:${requestId}`).emit('message:new', { requestId, ...rows[0] });

        // Notify the other participant in their personal room.
        // It has its own try/catch: if the notice fails, the message is already saved
        // and the sender should not see an error.
        try {
          const otherId =
            request.owner_id === socket.userId ? request.requester_id : request.owner_id;
          const { rows: sender } = await pool.query(
            'SELECT name FROM users WHERE id = $1',
            [socket.userId]
          );
          io.to(`user:${otherId}`).emit('message:notify', {
            requestId: request.id,
            senderName: sender[0]?.name || 'Alguém',
            text: clean.slice(0, 100), // Only the beginning, to keep the notice small.
          });
        } catch (err) {
          console.error('Erro ao enviar aviso de mensagem:', err);
        }

        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: 'Erro ao gravar mensagem' });
      }
    });
  });
}