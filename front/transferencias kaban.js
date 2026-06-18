const router = require('express').Router();
const db = require('../config/db');

// ===== TRANSFERÊNCIAS =====

// GET /api/transferencias
router.get('/transferencias', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT t.*, c.nome AS cliente_nome
      FROM transferencias t
      LEFT JOIN clientes c ON c.id = t.cliente_id
      ORDER BY t.criado_em DESC LIMIT 100
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/transferencias
router.post('/transferencias', async (req, res) => {
  const { tipo, origem, destino, cliente_id, valor, observacao } = req.body;
  if (!tipo || !origem || !destino || !valor)
    return res.status(400).json({ erro: 'Campos obrigatórios faltando.' });
  try {
    const [r] = await db.query(
      'INSERT INTO transferencias (tipo, origem, destino, cliente_id, valor, observacao) VALUES (?,?,?,?,?,?)',
      [tipo, origem, destino, cliente_id||null, valor, observacao||null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ===== KANBAN =====

// GET /api/kanban
router.get('/kanban', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT k.*, c.nome AS cliente_nome
      FROM kanban_cards k
      LEFT JOIN clientes c ON c.id = k.cliente_id
      ORDER BY k.criado_em ASC
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/kanban
router.post('/kanban', async (req, res) => {
  const { titulo, cliente_id, valor, coluna, prioridade } = req.body;
  if (!titulo) return res.status(400).json({ erro: 'Título é obrigatório.' });
  try {
    const [r] = await db.query(
      'INSERT INTO kanban_cards (titulo, cliente_id, valor, coluna, prioridade) VALUES (?,?,?,?,?)',
      [titulo, cliente_id||null, valor||null, coluna||'Novo', prioridade||'Média']
    );
    res.status(201).json({ id: r.insertId });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// PATCH /api/kanban/:id/coluna — mover card
router.patch('/kanban/:id/coluna', async (req, res) => {
  const { coluna } = req.body;
  try {
    await db.query('UPDATE kanban_cards SET coluna=? WHERE id=?', [coluna, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// DELETE /api/kanban/:id
router.delete('/kanban/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM kanban_cards WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;