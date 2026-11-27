const db = require('../database/connection');

// Erro com status HTTP, lançado de dentro da transação para forçar o rollback.
class ErroDeNegocio extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

const CAMPOS_PEDIDO = [
  'pedidos.id',
  'pedidos.aluno_nome',
  'pedidos.produto_id',
  'produtos.nome as produto_nome',
  'pedidos.quantidade',
  'pedidos.valor_total',
  'pedidos.created_at',
  'pedidos.updated_at',
];

// Busca um pedido já com o nome do produto (join).
function buscarComProduto(conexao, id) {
  return conexao('pedidos')
    .join('produtos', 'produtos.id', 'pedidos.produto_id')
    .select(CAMPOS_PEDIDO)
    .where('pedidos.id', id)
    .first();
}

exports.listar = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const { aluno } = req.query;

    const base = db('pedidos');
    // O valor vai como parâmetro do Knex (?), nunca concatenado no SQL.
    if (aluno) base.where('aluno_nome', 'like', `%${aluno}%`);

    const [{ total }] = await base.clone().count({ total: 'id' });

    const dados = await base
      .clone()
      .select('id', 'aluno_nome', 'produto_id', 'quantidade', 'valor_total', 'created_at')
      .orderBy('id')
      .limit(limit)
      .offset(offset);

    return res.status(200).json({ total, limit, offset, dados });
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao listar pedidos.' });
  }
};

exports.buscarPorId = async (req, res) => {
  try {
    const pedido = await buscarComProduto(db, req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    return res.status(200).json(pedido);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao buscar pedido.' });
  }
};

exports.criar = async (req, res) => {
  try {
    // R1: só lemos estes três campos. Se o cliente mandar valor_total, é ignorado.
    const { aluno_nome, produto_id, quantidade } = req.body || {};

    if (typeof aluno_nome !== 'string' || !aluno_nome.trim()) {
      return res.status(400).json({ erro: 'O campo aluno_nome é obrigatório.' });
    }
    if (aluno_nome.trim().length > 100) {
      return res.status(400).json({ erro: 'O aluno_nome deve ter no máximo 100 caracteres.' });
    }
    const produtoId = Number(produto_id);
    if (!Number.isInteger(produtoId) || produtoId < 1) {
      return res.status(400).json({ erro: 'O campo produto_id é obrigatório e deve ser um inteiro válido.' });
    }
    const qtd = Number(quantidade);
    if (!Number.isInteger(qtd) || qtd < 1) {
      return res.status(400).json({ erro: 'O campo quantidade é obrigatório e deve ser um inteiro maior ou igual a 1.' });
    }

    // Transação: criar o pedido e debitar o estoque acontecem juntos, ou nenhum acontece.
    const pedido = await db.transaction(async (trx) => {
      const produto = await trx('produtos')
        .select('id', 'preco', 'estoque', 'ativo')
        .where({ id: produtoId })
        .first();

      if (!produto) throw new ErroDeNegocio(404, 'Produto não encontrado.');

      // R4: produto inativo não vende.
      if (!produto.ativo) throw new ErroDeNegocio(400, 'Produto inativo não pode ser vendido.');

      // R1: o preço vem do banco.
      const valorTotal = Math.round(produto.preco * qtd * 100) / 100;

      // R2 + R3: debita só se houver estoque suficiente, em um único comando atômico.
      const atualizados = await trx('produtos')
        .where({ id: produto.id })
        .andWhere('estoque', '>=', qtd)
        .decrement('estoque', qtd);

      if (atualizados === 0) {
        throw new ErroDeNegocio(
          409,
          `Estoque insuficiente. Disponível: ${produto.estoque}, solicitado: ${qtd}.`
        );
      }

      const [id] = await trx('pedidos').insert({
        aluno_nome: aluno_nome.trim(),
        produto_id: produto.id,
        quantidade: qtd,
        valor_total: valorTotal,
      });

      return buscarComProduto(trx, id);
    });

    return res.status(201).json(pedido);
  } catch (error) {
    if (error instanceof ErroDeNegocio) {
      return res.status(error.status).json({ erro: error.message });
    }
    return res.status(500).json({ erro: 'Erro interno ao criar pedido.' });
  }
};

exports.remover = async (req, res) => {
  try {
    const { id } = req.params;

    // R3: apagar o pedido e devolver o estoque também numa transação só.
    await db.transaction(async (trx) => {
      const pedido = await trx('pedidos')
        .select('id', 'produto_id', 'quantidade')
        .where({ id })
        .first();

      if (!pedido) throw new ErroDeNegocio(404, 'Pedido não encontrado.');

      await trx('produtos').where({ id: pedido.produto_id }).increment('estoque', pedido.quantidade);
      await trx('pedidos').where({ id }).del();
    });

    return res.status(204).send();
  } catch (error) {
    if (error instanceof ErroDeNegocio) {
      return res.status(error.status).json({ erro: error.message });
    }
    return res.status(500).json({ erro: 'Erro interno ao remover pedido.' });
  }
};