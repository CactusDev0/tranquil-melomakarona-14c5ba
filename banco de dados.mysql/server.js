require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());

// Rotas
app.use('/api/clientes',      require('./routes/clientes'));
app.use('/api/pedidos',       require('./routes/pedidos'));
app.use('/api',               require('./routes/extras'));  // transferencias + kanban

// Health check
app.get('/api/ping', (_, res) => res.json({ ok: true, ts: new Date() }));

// Erro genérico
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅  API rodando em http://localhost:${PORT}`));