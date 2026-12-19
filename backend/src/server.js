// --- Configuration and dependencies ---
import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { pool } from './db.js';

// --- Existing routes (auth and users) ---
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';

// --- Materials route ---
import materialsRoutes from './routes/materials.routes.js';

// --- Requests, favourites and chat routes ---
import requestsRouter from './routes/requests.routes.js';
import favoritesRouter from './routes/favorites.routes.js';
import registerChat from './sockets/chat.js'; // The .js extension is required in ES modules.

const app = express();

// --- Middleware and API routes ---
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Base routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);

// Materials route
app.use('/api/materials', materialsRoutes);

// Requests, favourites and chat routes
app.use('/api/requests', requestsRouter);
app.use('/api/favorites', favoritesRouter);

// Health check: confirms that the API and database are responding.
app.get('/api/health', async (_req, res) => {
  const { rows } = await pool.query('SELECT now()');
  res.json({ ok: true, dbTime: rows[0].now });
});

// --- HTTP server + Socket.IO (chat) ---
const server = http.createServer(app);

// Attach Socket.IO to the server.
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL },
});

// Register the chat logic (sockets/chat.js).
registerChat(io);

// --- Start the server ---
// Use server.listen (not app.listen), or Socket.IO will not work.
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));