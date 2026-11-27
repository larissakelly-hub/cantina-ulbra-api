const express = require('express');
const produtosRoutes = require('./routes/produtos.routes');
const pedidosRoutes = require('./routes/pedidos.routes');
const relatoriosRoutes = require('./routes/relatorios.routes');

const app = express();

app.use(express.json());

// O prefixo é aplicado aqui; as rotas em si ficam na pasta routes/.
app.use('/api/produtos', produtosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/relatorios', relatoriosRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Cantina ULBRA API rodando em http://localhost:${PORT}`);
});