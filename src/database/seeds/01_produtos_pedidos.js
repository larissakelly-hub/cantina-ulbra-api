exports.seed = async function (knex) {
  // Limpa primeiro os pedidos (filhos) e depois os produtos (pais),
  // senão a chave estrangeira impede a exclusão.
  await knex('pedidos').del();
  await knex('produtos').del();

  await knex('produtos').insert([
    { id: 1, nome: 'Coxinha', categoria: 'Salgados', preco: 7.5, estoque: 40, ativo: true },
    { id: 2, nome: 'Pastel de Queijo', categoria: 'Salgados', preco: 8.0, estoque: 30, ativo: true },
    { id: 3, nome: 'Pão de Queijo', categoria: 'Salgados', preco: 5.0, estoque: 50, ativo: true },
    { id: 4, nome: 'Suco de Laranja', categoria: 'Bebidas', preco: 6.0, estoque: 25, ativo: true },
    { id: 5, nome: 'Refrigerante Lata', categoria: 'Bebidas', preco: 5.5, estoque: 60, ativo: true },
    { id: 6, nome: 'Água Mineral', categoria: 'Bebidas', preco: 3.0, estoque: 80, ativo: true },
    { id: 7, nome: 'Brownie', categoria: 'Doces', preco: 6.5, estoque: 20, ativo: true },
    { id: 8, nome: 'Torta de Limão', categoria: 'Doces', preco: 9.0, estoque: 10, ativo: false },
  ]);

  await knex('pedidos').insert([
    { aluno_nome: 'Ana Souza', produto_id: 1, quantidade: 2, valor_total: 15.0, created_at: '2026-11-03 09:15:00', updated_at: '2026-11-03 09:15:00' },
    { aluno_nome: 'Bruno Lima', produto_id: 4, quantidade: 1, valor_total: 6.0, created_at: '2026-11-05 12:30:00', updated_at: '2026-11-05 12:30:00' },
    { aluno_nome: 'Carla Mendes', produto_id: 2, quantidade: 3, valor_total: 24.0, created_at: '2026-11-10 10:00:00', updated_at: '2026-11-10 10:00:00' },
    { aluno_nome: 'Diego Alves', produto_id: 5, quantidade: 2, valor_total: 11.0, created_at: '2026-11-14 15:45:00', updated_at: '2026-11-14 15:45:00' },
    { aluno_nome: 'Ana Souza', produto_id: 7, quantidade: 1, valor_total: 6.5, created_at: '2026-11-18 11:20:00', updated_at: '2026-11-18 11:20:00' },
    { aluno_nome: 'Eduarda Rocha', produto_id: 3, quantidade: 4, valor_total: 20.0, created_at: '2026-11-21 08:50:00', updated_at: '2026-11-21 08:50:00' },
    { aluno_nome: 'Bruno Lima', produto_id: 1, quantidade: 1, valor_total: 7.5, created_at: '2026-11-25 13:10:00', updated_at: '2026-11-25 13:10:00' },
  ]);
};
