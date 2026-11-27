const db = require('../database/connection');

const arredondar = (n) => Math.round(Number(n || 0) * 100) / 100;

// Aceita só YYYY-MM-DD e confere se a data existe de verdade.
function dataValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto || '')) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}

exports.vendasPorCategoria = async (req, res) => {
  try {
    const linhas = await db('pedidos')
      .join('produtos', 'produtos.id', 'pedidos.produto_id')
      .select('produtos.categoria')
      .sum({ total_vendido: 'pedidos.valor_total' })
      .sum({ itens_vendidos: 'pedidos.quantidade' })
      .count({ total_pedidos: 'pedidos.id' })
      .groupBy('produtos.categoria')
      .orderBy('total_vendido', 'desc');

    const dados = linhas.map((l) => ({
      categoria: l.categoria,
      total_vendido: arredondar(l.total_vendido),
      itens_vendidos: Number(l.itens_vendidos),
      total_pedidos: Number(l.total_pedidos),
    }));

    return res.status(200).json(dados);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao gerar o relatório de vendas por categoria.' });
  }
};

exports.topProdutos = async (req, res) => {
  try {
    const linhas = await db('pedidos')
      .join('produtos', 'produtos.id', 'pedidos.produto_id')
      .select('produtos.id', 'produtos.nome')
      .sum({ total_vendido: 'pedidos.quantidade' })
      .sum({ faturamento: 'pedidos.valor_total' })
      .groupBy('produtos.id', 'produtos.nome')
      .orderBy([
        { column: 'total_vendido', order: 'desc' },
        { column: 'faturamento', order: 'desc' },
      ])
      .limit(5);

    const dados = linhas.map((l) => ({
      id: l.id,
      nome: l.nome,
      total_vendido: Number(l.total_vendido),
      faturamento: arredondar(l.faturamento),
    }));

    return res.status(200).json(dados);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao gerar o relatório de top produtos.' });
  }
};

exports.faturamento = async (req, res) => {
  try {
    const { data_inicio, data_fim } = req.query;

    if (!dataValida(data_inicio) || !dataValida(data_fim)) {
      return res.status(400).json({
        erro: 'Informe data_inicio e data_fim no formato AAAA-MM-DD (ex.: 2026-11-01).',
      });
    }
    if (data_inicio > data_fim) {
      return res.status(400).json({ erro: 'data_inicio não pode ser maior que data_fim.' });
    }

    // Os valores vão como parâmetros do Knex, nunca concatenados no SQL.
    const resultado = await db('pedidos')
      .whereBetween('created_at', [`${data_inicio} 00:00:00`, `${data_fim} 23:59:59`])
      .sum({ faturamento: 'valor_total' })
      .count({ total_pedidos: 'id' })
      .first();

    return res.status(200).json({
      data_inicio,
      data_fim,
      total_pedidos: Number(resultado.total_pedidos),
      faturamento: arredondar(resultado.faturamento),
    });
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao calcular o faturamento.' });
  }
};