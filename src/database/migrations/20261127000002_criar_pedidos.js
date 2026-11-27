exports.up = function (knex) {
  return knex.schema.createTable('pedidos', (table) => {
    table.increments('id');
    table.string('aluno_nome', 100).notNullable();
    table
      .integer('produto_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('produtos')
      .onDelete('RESTRICT');
    table.integer('quantidade').notNullable();
    table.decimal('valor_total', 8, 2).notNullable();
    table.timestamps(true, true);
    table.check('?? >= 1', ['quantidade']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTable('pedidos');
};
