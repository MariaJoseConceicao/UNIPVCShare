
// Rotas dos favoritos. Todas exigem login (middleware "auth"), porque os favoritos pertencem sempre ao utilizador que está autenticado.

import express from 'express';
import { pool } from '../db.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// ---------------------------------------------------------------
// POST /api/favourites/:materialId  -> adicionar um material aos favoritos
// ---------------------------------------------------------------
router.post('/:materialId', auth, async (req, res) => {
  try {
    // Tenta inserir o favorito. O INSERT ... SELECT só insere se o material existir, assim noa é nessário fazer uma query antes para verificar.
   
    const { rows } = await pool.query(
      `INSERT INTO favorites (user_id, material_id)
       SELECT $1, id FROM materials WHERE id = $2
       RETURNING *`,
      [req.user.id, req.params.materialId]
    );

    // Se não foi inserida nenhuma linha, é porque o material não existe.
    if (rows.length === 0)
      return res.status(404).json({ error: 'Material não encontrado' });

    res.status(201).json(rows[0]);
  } catch (err) {
    // 23505 = violação de unicidade: o utilizador já tinha este favorito.
    if (err.code === '23505')
      return res.status(409).json({ error: 'Este material já está nos favoritos' });

    // 22P02 = uuid mal formado no URL.
    if (err.code === '22P02')
      return res.status(400).json({ error: 'Id inválido' });

    // Qualquer outro erro é inesperado: mostra na consola e responde 500.
    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// ---------------------------------------------------------------
// DELETE /api/favourites/:materialId  -> remover dos favoritos
// ---------------------------------------------------------------
router.delete('/:materialId', auth, async (req, res) => {
  try {
    // Apaga só a linha deste utilizador para este material. Como filtramos pelo user_id do token, ninguém consegue remover favoritos de outra pessoa.
    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND material_id = $2',
      [req.user.id, req.params.materialId]
    );

    // 204 = feito, sem conteúdo para devolver. 
    res.status(204).send();
  } catch (err) {
    if (err.code === '22P02')
      return res.status(400).json({ error: 'Id inválido' });

    console.error(err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// ---------------------------------------------------------------
// GET /api/favourites  -> listar os favoritos do utilizador
// ---------------------------------------------------------------
router.get('/', auth, async (req, res) => {
  try {
    // Junta cada favorito aos dados do material (JOIN), para o frontend poder mostrar o cartão completo sem fazer um pedido por material.
    // Os favoritos mais recentes vêm primeiro.
    const { rows } = await pool.query(
      `SELECT f.created_at,
              m.id, m.title, m.description, m.category, m.mode,
              m.location, m.status, m.image_url, m.owner_id
         FROM favorites f
         JOIN materials m ON m.id = f.material_id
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