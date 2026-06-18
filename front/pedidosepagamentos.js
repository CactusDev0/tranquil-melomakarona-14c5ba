const router = require('express').Router();
const db = require('../config/db');

// GET /api/pedidos
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, c.nome AS cliente_nome, c.codigo AS cliente_codigo,
        DATEDIFF(p.vencimento, CURDATE()) AS dias_venc
      FROM pedidos p
      JOIN clientes c ON c.id = p.cliente_id
      ORDER BY p.vencimento ASC
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/pedidos
router.post('/', async (req, res) => {
  const { cliente_id, codigo, descricao, valor_total, vencimento } = req.body;
  if (!cliente_id || !codigo || !descricao || !valor_total || !vencimento)
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios.' });
  try {
    const [r] = await db.query(
      'INSERT INTO pedidos (cliente_id, codigo, descricao, valor_total, vencimento) VALUES (?,?,?,?,?)',
      [cliente_id, codigo, descricao, valor_total, vencimento]
    );
    res.status(201).json({ id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Código de pedido já existe.' });
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/pedidos/:id
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM pedidos WHERE id=?', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// POST /api/pedidos/:id/pagamento — registra pagamento parcial ou total
router.post('/:id/pagamento', async (req, res) => {
  const { valor, observacao } = req.body;
  if (!valor || valor <= 0) return res.status(400).json({ erro: 'Valor inválido.' });
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[ped]] = await conn.query('SELECT * FROM pedidos WHERE id=? FOR UPDATE', [req.params.id]);
    if (!ped) { await conn.rollback(); return res.status(404).json({ erro: 'Pedido não encontrado.' }); }
    const restante = parseFloat(ped.valor_total) - parseFloat(ped.valor_pago);
    if (parseFloat(valor) > restante + 0.01) {
      await conn.rollback();
      return res.status(400).json({ erro: 'Valor maior que o saldo restante.' });
    }
    const novo_pago = Math.min(parseFloat(ped.valor_total), parseFloat(ped.valor_pago) + parseFloat(valor));
    const status = novo_pago >= parseFloat(ped.valor_total) ? 'quitado' : 'parcial';
    await conn.query('UPDATE pedidos SET valor_pago=?, status=? WHERE id=?', [novo_pago, status, req.params.id]);
    await conn.query('INSERT INTO pagamentos (pedido_id, valor, observacao) VALUES (?,?,?)', [req.params.id, valor, observacao||null]);
    await conn.commit();
    res.json({ ok: true, valor_pago: novo_pago, status });
  } catch (e) {
    await conn.rollback();
    res.status(500).json({ erro: e.message });
  } finally { conn.release(); }
});

// GET /api/pedidos/financeiro — resumo para aba financeiro
router.get('/financeiro', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COALESCE(SUM(valor_total - valor_pago),0)                                        AS total_receber,
        COALESCE(SUM(CASE WHEN status='quitado' THEN valor_pago ELSE 0 END),0)           AS total_recebido,
        COALESCE(SUM(CASE WHEN DATEDIFF(vencimento,CURDATE()) < -30 AND status!='quitado' THEN valor_total - valor_pago ELSE 0 END),0) AS debitos_atraso,
        COALESCE(SUM(CASE WHEN DATEDIFF(vencimento,CURDATE()) > 60  AND status!='quitado' THEN valor_total - valor_pago ELSE 0 END),0) AS futuros
      FROM pedidos
    `);
    const [atraso] = await db.query(`
      SELECT c.nome, p.codigo, p.valor_total - p.valor_pago AS valor, DATEDIFF(CURDATE(), p.vencimento) AS dias_atraso
      FROM pedidos p JOIN clientes c ON c.id=p.cliente_id
      WHERE DATEDIFF(p.vencimento, CURDATE()) < -30 AND p.status != 'quitado'
      ORDER BY dias_atraso DESC
    `);
    const [breve] = await db.query(`
      SELECT c.nome, p.codigo, p.valor_total - p.valor_pago AS valor, DATEDIFF(p.vencimento, CURDATE()) AS dias_restantes
      FROM pedidos p JOIN clientes c ON c.id=p.cliente_id
      WHERE DATEDIFF(p.vencimento, CURDATE()) BETWEEN 0 AND 30 AND p.status != 'quitado'
      ORDER BY dias_restantes ASC
    `);
    const [futuro] = await db.query(`
      SELECT c.nome, p.codigo, p.valor_total - p.valor_pago AS valor, DATEDIFF(p.vencimento, CURDATE()) AS dias_restantes
      FROM pedidos p JOIN clientes c ON c.id=p.cliente_id
      WHERE DATEDIFF(p.vencimento, CURDATE()) > 60 AND p.status != 'quitado'
      ORDER BY dias_restantes ASC
    `);
    res.json({ resumo: rows[0], atraso, breve, futuro });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;