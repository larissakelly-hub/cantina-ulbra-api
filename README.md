# Cantina ULBRA API

API REST para controlar produtos, pedidos e relatórios da cantina do campus. Trabalho prático da disciplina de Desenvolvimento Back-End (ULBRA), Aula 6, professor Victor Costa Melo.

**Integrantes da dupla:**
- Larissa (sobrenome)
- Nome do(a) colega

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
  { "id": 4, "nome": "Suco de Laranja", "categoria": "Bebidas", "preco": 6, "estoque": 25, "ativo": true }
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
    { "id": 1, "aluno_nome": "Ana Souza", "produto_id": 1, "quantidade": 2, "valor_total": 15, "created_at": "2026-11-03 09:15:00" }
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
{ "aluno_nome":