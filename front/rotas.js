const router = require('express').Router();
const db = require('../config/db');

// GET /api/clientes
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*,
        COUNT(p.id) AS total_pedidos,
        COALESCE(SUM(p.valor_total - p.valor_pago),0) AS saldo_devedor
      FROM clientes c
      LEFT JOIN pedidos p ON p.cliente_id = c.id
      GROUP BY c.id
      ORDER BY c.nome
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/clientes
router.post('/', async (req, res) => {
  const { codigo, nome, email, telefone, cidade } = req.body;
  if (!codigo || !nome) return res.status(400).json({ erro: 'codigo e nome são obrigatórios.' });
  try {
    const [r] = await db.query(
      'INSERT INTO clientes (codigo, nome, email, telefone, cidade) VALUES (?,?,?,?,?)',
      [codigo, nome, email||null, telefone||null, cidade||null]
    );
    res.status(201).json({ id: r.insertId, codigo, nome, email, telefone, cidade });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Código já existe.' });
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/clientes/:id
router.put('/:id', async (req, res) => {
  const { nome, email, telefone, cidade } = req.body;
  try {
    await db.query(
      'UPDATE clientes SET nome=?, email=?, telefone=?, cidade=? WHERE id=?',
      [nome, email||null, telefone||null, cidade||null, req.params.id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// DELETE /api/clientes/:id
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM clientes WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;