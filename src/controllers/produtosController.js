const db = require('../database/connection');

const CAMPOS = ['id', 'nome', 'categoria', 'preco', 'estoque', 'ativo'];

// O SQLite guarda boolean como 0/1; aqui devolvemos true/false.
const formatar = (p) => ({ ...p, ativo: Boolean(p.ativo) });

const vazio = (v) => v === undefined || v === null || v === '';

function validar(body) {
  const { nome, categoria, preco, estoque, ativo } = body;

  if (typeof nome !== 'string' || !nome.trim()) return 'O campo nome é obrigatório.';
  if (nome.trim().length > 80) return 'O nome deve ter no máximo 80 caracteres.';
  if (typeof categoria !== 'string' || !categoria.trim()) return 'O campo categoria é obrigatório.';
  if (categoria.trim().length > 30) return 'A categoria deve ter no máximo 30 caracteres.';
  if (vazio(preco) || Number.isNaN(Number(preco)) || Number(preco) < 0) {
    return 'O campo preco é obrigatório e deve ser um número maior ou igual a 0.';
  }
  if (vazio(estoque) || !Number.isInteger(Number(estoque)) || Number(estoque) < 0) {
    return 'O campo estoque é obrigatório e deve ser um inteiro maior ou igual a 0.';
  }
  if (ativo !== undefined && typeof ativo !== 'boolean') {
    return 'O campo ativo deve ser true ou false.';
  }
  return null;
}

exports.listar = async (req, res) => {
  try {
    const { categoria, ativo } = req.query;
    const query = db('produtos').select(CAMPOS);

    if (categoria) query.where('categoria', categoria);
    if (ativo !== undefined) query.where('ativo', ativo === 'true' ? 1 : 0);

    const produtos = await query.orderBy('id');
    return res.status(200).json(produtos.map(formatar));
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao listar produtos.' });
  }
};

exports.buscarPorId = async (req, res) => {
  try {
    const produto = await db('produtos').select(CAMPOS).where({ id: req.params.id }).first();
    if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
    return res.status(200).json(formatar(produto));
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao buscar produto.' });
  }
};

exports.criar = async (req, res) => {
  try {
    const body = req.body || {};
    const erro = validar(body);
    if (erro) return res.status(400).json({ erro });

    const nome = body.nome.trim();
    const duplicado = await db('produtos').where({ nome }).first();
    if (duplicado) {
      return res.status(409).json({ erro: 'Já existe um produto com esse nome.' });
    }

    const [id] = await db('produtos').insert({
      nome,
      categoria: body.categoria.trim(),
      preco: Number(body.preco),
      estoque: Number(body.estoque),
      ativo: body.ativo === undefined ? true : body.ativo,
    });

    const criado = await db('produtos').select(CAMPOS).where({ id }).first();
    return res.status(201).json(formatar(criado));
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao criar produto.' });
  }
};

exports.atualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const existente = await db('produtos').where({ id }).first();
    if (!existente) return res.status(404).json({ erro: 'Produto não encontrado.' });

    const body = req.body || {};
    const erro = validar(body);
    if (erro) return res.status(400).json({ erro });

    const nome = body.nome.trim();
    const duplicado = await db('produtos').where({ nome }).whereNot({ id }).first();
    if (duplicado) {
      return res.status(409).json({ erro: 'Já existe outro produto com esse nome.' });
    }

    await db('produtos').where({ id }).update({
      nome,
      categoria: body.categoria.trim(),
      preco: Number(body.preco),
      estoque: Number(body.estoque),
      ativo: body.ativo === undefined ? existente.ativo : body.ativo,
    });

    const atualizado = await db('produtos').select(CAMPOS).where({ id }).first();
    return res.status(200).json(formatar(atualizado));
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao atualizar produto.' });
  }
};

exports.remover = async (req, res) => {
  try {
    const { id } = req.params;
    const existente = await db('produtos').where({ id }).first();
    if (!existente) return res.status(404).json({ erro: 'Produto não encontrado.' });

    // R5: produto com histórico de pedidos não pode ser apagado.
    const [{ total }] = await db('pedidos').where({ produto_id: id }).count({ total: 'id' });
    if (total > 0) {
      return res.status(409).json({
        erro: 'Não é possível excluir: existem pedidos vinculados a este produto.',
      });
    }

    await db('produtos').where({ id }).del();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao remover produto.' });
  }
};