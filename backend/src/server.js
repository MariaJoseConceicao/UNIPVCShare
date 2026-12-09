import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool } from './db.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import requestsRouter from './routes/requests.routes.js';
import favouritesRouter from './routes/favorites.routes.js';
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);

app.use('/api/requests', requestsRouter);
app.use('/api/favourites', favouritesRouter);

app.get('/api/health', async (_req, res) => {
  const { rows } = await pool.query('SELECT now()');
  res.json({ ok: true, dbTime: rows[0].now });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));