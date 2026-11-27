# Cantina ULBRA API

API REST para controlar produtos, pedidos e relatórios da cantina do campus. Trabalho prático da disciplina de Desenvolvimento Back-End (ULBRA), Aula 6, professor Victor Costa Melo.

**Integrante:**
- Larissa Kelly Silva

## Tecnologias utilizadas

- Node.js
- Express (rotas isoladas com `express.Router()`)
- Knex.js (Query Builder, migrations e seeds)
- SQLite3

## Instalação

```bash
npm install
```

## Como executar

1. Criar o banco (tabelas):

```bash
npx knex migrate:latest
```

2. Popular o banco (8 produtos em 3 categorias e 7 pedidos de teste):

```bash
npx knex seed:run
```

3. Iniciar o servidor:

```bash
npm start
```

O servidor sobe em `http://localhost:3000`. Para desenvolvimento, com reinício automático, use `npm run dev`.

## Estrutura do projeto

```
src/
├── controllers/   (lógica das regras de negócio)
├── routes/        (somente definição de endpoints)
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── connection.js
└── server.js
```

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/produtos` | Lista produtos. Filtros opcionais: `categoria` e `ativo` |
| GET | `/api/produtos/:id` | Retorna um produto (404 se não existir) |
| POST | `/api/produtos` | Cria produto (400 se faltar campo, 409 se o nome já existir) |
| PUT | `/api/produtos/:id` | Atualiza produto, inclusive o campo `ativo` |
| DELETE | `/api/produtos/:id` | Remove produto (409 se houver pedidos vinculados) |
| GET | `/api/pedidos` | Lista pedidos com paginação (`limit`, `offset`) e filtro `aluno` |
| GET | `/api/pedidos/:id` | Retorna o pedido com o nome do produto (join) |
| POST | `/api/pedidos` | Cria pedido: calcula o valor, valida estoque e produto ativo |
| DELETE | `/api/pedidos/:id` | Cancela pedido e devolve a quantidade ao estoque |
| GET | `/api/relatorios/vendas-por-categoria` | Total vendido e itens por categoria |
| GET | `/api/relatorios/top-produtos` | Os 5 produtos mais vendidos |
| GET | `/api/relatorios/faturamento` | Faturamento no período (`data_inicio` e `data_fim`) |

### Exemplos

**GET /api/produtos?categoria=Bebidas**

```json
[
  { "id": 4, "nome": "Suco de Laranja", "categoria": "Bebidas", "preco": 6, "estoque": 25, "ativo": true },
  { "id": 5, "nome": "Refrigerante Lata", "categoria": "Bebidas", "preco": 5.5, "estoque": 60, "ativo": true },
  { "id": 6, "nome": "Água Mineral", "categoria": "Bebidas", "preco": 3, "estoque": 80, "ativo": true }
]
```

**POST /api/produtos**

Requisição:

```json
{ "nome": "Café", "categoria": "Bebidas", "preco": 4.5, "estoque": 30 }
```

Resposta (201):

```json
{ "id": 9, "nome": "Café", "categoria": "Bebidas", "preco": 4.5, "estoque": 30, "ativo": true }
```

Se o nome já existir, a resposta é 409:

```json
{ "erro": "Já existe um produto com esse nome." }
```

**GET /api/pedidos?limit=3&offset=0&aluno=ana**

```json
{
  "total": 2,
  "limit": 3,
  "offset": 0,
  "dados": [
    { "id": 1, "aluno_nome": "Ana Souza", "produto_id": 1, "quantidade": 2, "valor_total": 15, "created_at": "2026-11-03 09:15:00" },
    { "id": 5, "aluno_nome": "Ana Souza", "produto_id": 7, "quantidade": 1, "valor_total": 6.5, "created_at": "2026-11-18 11:20:00" }
  ]
}
```

**GET /api/pedidos/1**

```json
{
  "id": 1,
  "aluno_nome": "Ana Souza",
  "produto_id": 1,
  "produto_nome": "Coxinha",
  "quantidade": 2,
  "valor_total": 15,
  "created_at": "2026-11-03 09:15:00",
  "updated_at": "2026-11-03 09:15:00"
}
```

**POST /api/pedidos**

Requisição (se `valor_total` for enviado, é ignorado):

```json
{ "aluno_nome": "Larissa", "produto_id": 1, "quantidade": 2, "valor_total": 999 }
```

Resposta (201), com o valor calculado pela API:

```json
{
  "id": 8,
  "aluno_nome": "Larissa",
  "produto_id": 1,
  "produto_nome": "Coxinha",
  "quantidade": 2,
  "valor_total": 15,
  "created_at": "2026-11-27 22:33:21",
  "updated_at": "2026-11-27 22:33:21"
}
```

Erros possíveis:

- 409 (estoque insuficiente): `{ "erro": "Estoque insuficiente. Disponível: 38, solicitado: 999." }`
- 400 (produto inativo): `{ "erro": "Produto inativo não pode ser vendido." }`

**DELETE /api/pedidos/8**: resposta 204, sem corpo. O estoque é devolvido.

**DELETE /api/produtos/1**: resposta 409 quando o produto tem pedidos:

```json
{ "erro": "Não é possível excluir: existem pedidos vinculados a este produto." }
```

**GET /api/relatorios/vendas-por-categoria**

```json
[
  { "categoria": "Salgados", "total_vendido": 66.5, "itens_vendidos": 10, "total_pedidos": 4 },
  { "categoria": "Bebidas", "total_vendido": 17, "itens_vendidos": 3, "total_pedidos": 2 },
  { "categoria": "Doces", "total_vendido": 6.5, "itens_vendidos": 1, "total_pedidos": 1 }
]
```

**GET /api/relatorios/top-produtos**

```json
[
  { "id": 3, "nome": "Pão de Queijo", "total_vendido": 4, "faturamento": 20 },
  { "id": 2, "nome": "Pastel de Queijo", "total_vendido": 3, "faturamento": 24 },
  { "id": 1, "nome": "Coxinha", "total_vendido": 3, "faturamento": 22.5 },
  { "id": 5, "nome": "Refrigerante Lata", "total_vendido": 2, "faturamento": 11 },
  { "id": 7, "nome": "Brownie", "total_vendido": 1, "faturamento": 6.5 }
]
```

**GET /api/relatorios/faturamento?data_inicio=2026-11-01&data_fim=2026-11-15**

```json
{ "data_inicio": "2026-11-01", "data_fim": "2026-11-15", "total_pedidos": 4, "faturamento": 56 }
```

Sem as datas, ou com formato inválido, a resposta é 400:

```json
{ "erro": "Informe data_inicio e data_fim no formato AAAA-MM-DD (ex.: 2026-11-01)." }
```

## Regras de negócio

- **R1:** o preço vem do banco. O `valor_total` é calculado pela API (preço × quantidade) e o valor enviado pelo cliente é ignorado.
- **R2:** pedido só é criado se houver estoque suficiente; caso contrário, 409.
- **R3:** criar pedido debita o estoque; cancelar devolve.
- **R4:** produto inativo não vende; retorna 400.
- **R5:** produto com pedidos vinculados não pode ser excluído; retorna 409.

## Uso da transação do Knex

A transação (`db.transaction()`) foi usada em **dois lugares** do `pedidosController.js`:

1. **`POST /api/pedidos`**: criar um pedido exige duas operações no banco: debitar o estoque do produto e inserir o pedido. Sem transação, se a inserção falhasse depois do débito, o estoque ficaria reduzido sem nenhum pedido registrado. Dentro da transação, qualquer erro (estoque insuficiente, produto inativo, falha do banco) desfaz tudo (rollback), e o banco volta ao estado anterior.

2. **`DELETE /api/pedidos/:id`**: cancelar exige devolver a quantidade ao estoque e apagar o pedido. A transação garante que as duas coisas aconteçam juntas ou nenhuma aconteça, evitando estoque devolvido sem o pedido ter sido removido (ou o contrário).

Além disso, o débito do estoque é feito com `UPDATE ... WHERE estoque >= quantidade`. Assim a checagem e o débito acontecem em um único comando atômico, o que impede que duas compras simultâneas deixem o estoque negativo.

## Segurança

Todas as consultas usam o Knex com parâmetros, e nenhuma query é montada por concatenação de strings, o que evita SQL Injection. Os relatórios usam `select()` com campos específicos, sem `select('*')`.
