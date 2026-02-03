# E-commerce Migration - PostgreSQL vs MongoDB

Este projeto é uma aplicação Laravel de e-commerce desenvolvida para comparar o desempenho entre PostgreSQL e MongoDB em operações de leitura, agregação e escrita.

## 📋 Índice

- [Pré-requisitos](#-pré-requisitos)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Configuração Inicial](#-configuração-inicial)
- [Branch Main (PostgreSQL)](#-branch-main-postgresql)
- [Branch Migration-MongoDB](#-branch-migration-mongodb)
- [Testes de Performance com K6](#-testes-de-performance-com-k6)
- [Comparação de Resultados](#-comparação-de-resultados)

## 🛠 Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Docker** e **Docker Compose**
- **PHP 8.2+**
- **Composer**
- **Node.js 18+** e **npm**
- **K6** (para testes de performance)

### Instalando o K6

**Ubuntu/Debian:**

```bash
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
    --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
    | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

**macOS:**

```bash
brew install k6
```

## 📁 Estrutura do Projeto

```
├── app/                          # Código da aplicação Laravel
│   ├── Models/                   # Modelos Eloquent
│   ├── Services/                 # Serviços de negócio
│   └── Http/Controllers/         # Controladores
├── database/
│   ├── migrations/               # Migrações do banco de dados
│   ├── seeders/                  # Seeders para popular dados
│   └── factories/                # Factories para geração de dados
├── tests/k6/                     # Scripts de teste de performance
│   ├── performance-test.js       # Script principal de testes
│   ├── run-tests.sh             # Script para executar testes
│   └── compare-results.cjs      # Script de comparação
├── docker-compose.yml           # Configuração Docker principal
└── docker-compose.override.yml  # Configuração Docker estendida
```

## ⚙ Configuração Inicial

### 1. Clone o repositório

```bash
git clone <url-do-repositorio>
cd ecommerce-migration
```

### 2. Configure o arquivo .env

```bash
cp .env.example .env
```

Edite o arquivo `.env` com as configurações necessárias:

```env
APP_NAME="E-commerce Migration"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost:8000

# PostgreSQL Configuration
DB_CONNECTION=pgsql
DB_HOST=pgsql
DB_PORT=5432
DB_DATABASE=ecommerce
DB_USERNAME=sail
DB_PASSWORD=password

# MongoDB Configuration (usado na branch migration-mongodb)
MONGODB_CONNECTION=mongodb
MONGODB_HOST=mongo
MONGODB_PORT=27017
MONGODB_DATABASE=ecommerce
MONGODB_USERNAME=
MONGODB_PASSWORD=
```

### 3. Instale as dependências

```bash
composer install
npm install
```

### 4. Gere a chave da aplicação

```bash
php artisan key:generate
```

## 🐘 Branch Main (PostgreSQL)

### 1. Certifique-se de estar na branch main

```bash
git checkout main
```

### 2. Inicie os containers Docker

```bash
docker compose up -d
```

Isso irá iniciar os seguintes serviços:

- **app**: Aplicação Laravel (PHP-FPM)
- **nginx**: Servidor web
- **pgsql**: Banco de dados PostgreSQL
- **minio**: Armazenamento de objetos (opcional)

### 3. Acesse o container da aplicação

```bash
docker compose exec app bash
```

### 4. Execute as migrations para criar as tabelas no PostgreSQL

```bash
php artisan migrate:fresh
```

Isso criará as seguintes tabelas:

- users
- brands
- categories
- products
- product_images
- addresses
- payment_methods
- credit_card_details
- pix_details
- bank_ticket_details
- carts
- cart_items
- orders
- order_items
- payments
- reviews
- cache, jobs, sessions (tabelas do sistema)

### 5. Execute os seeders para popular o banco PostgreSQL

```bash
php artisan db:seed
```

Os seguintes seeders serão executados:

- **UserSeeder**: Cria usuários (incluindo admin)
- **ProductSeeder**: Cria produtos, marcas, categorias e imagens
- **AddressSeeder**: Cria endereços para usuários
- **CartSeeder**: Cria carrinhos de compras
- **CartItemSeeder**: Adiciona itens aos carrinhos
- **OrderSeeder**: Cria pedidos
- **PaymentSeeder**: Cria pagamentos (cartão, PIX, boleto)
- **ReviewSeeder**: Cria avaliações de produtos

### 6. Compile os assets frontend

```bash
npm run build
```

### 7. Acesse a aplicação

Abra o navegador e acesse: `http://localhost:8000`

**Credenciais de Admin:**

- Email: `admin@example.com`
- Senha: `password`

### 8. Execute os testes de performance

Antes de executar os testes, certifique-se de que a aplicação está funcionando:

```bash
# Torne o script executável
chmod +x tests/k6/run-tests.sh

# Execute testes rápidos (smoke tests)
./tests/k6/run-tests.sh quick

# OU execute a suite completa de testes
./tests/k6/run-tests.sh full
```

Os resultados serão salvos em `tests/k6/results/postgresql/`

## 🍃 Branch Migration-MongoDB

### 1. Mude para a branch migration-mongodb

```bash
git checkout migration-mongodb
```

### 2. Atualize as dependências (se necessário)

```bash
composer install
npm install
```

### 3. Atualize o arquivo .env

Certifique-se de que a conexão MongoDB está configurada:

```env
DB_CONNECTION=mongodb
DB_HOST=mongo
DB_PORT=27017
DB_DATABASE=ecommerce
```

### 4. Reinicie os containers (se necessário)

```bash
docker compose down
docker compose up -d
```

Isso iniciará adicionalmente:

- **mongo**: Banco de dados MongoDB (replica set)
- **mongo-init**: Container de inicialização do replica set

### 5. Execute as migrations de criação das collections MongoDB

```bash
docker compose exec app bash
php artisan migrate:fresh
```

Isso criará as collections no MongoDB através da migration:

- `2024_01_01_000001_create_mongodb_collections.php`

### 6. Popular dados no PostgreSQL (origem)

Como a migração copia dados do PostgreSQL para o MongoDB, primeiro precisamos popular o PostgreSQL:

```bash
# Execute os seeders no PostgreSQL (se ainda não fez)
php artisan db:seed
```

### 7. Execute as migrations de migração de dados

Agora execute as migrations que transferem os dados do PostgreSQL para o MongoDB:

```bash
php artisan migrate
```

As seguintes migrations copiarão os dados:

- `migrate_pgsql_brands_to_mongodb` - Migra marcas
- `migrate_pgsql_categories_to_mongodb` - Migra categorias
- `migrate_pgsql_products_to_mongodb` - Migra produtos (com imagens embedded)
- `migrate_pgsql_users_to_mongodb` - Migra usuários (com endereços embedded)
- `migrate_pgsql_orders_to_mongodb` - Migra pedidos (com itens e pagamentos embedded)
- `migrate_pgsql_reviews_to_mongodb` - Migra avaliações
- `migrate_pgsql_sessions_to_mongodb` - Migra sessões
- `migrate_pgsql_cache_to_mongodb` - Migra cache
- Outras migrations de sistema

### 8. Verifique a migração

Você pode verificar se os dados foram migrados corretamente:

```bash
# Conecte ao MongoDB
docker compose exec mongo mongosh

# No shell do MongoDB
use ecommerce

# Verifique as collections
show collections

# Conte documentos
db.products.countDocuments()
db.users.countDocuments()
db.orders.countDocuments()
```

### 9. Execute os testes de performance

```bash
# Execute testes rápidos (smoke tests)
./tests/k6/run-tests.sh quick

# OU execute a suite completa de testes
./tests/k6/run-tests.sh full
```

Os resultados serão salvos em `tests/k6/results/mongodb/`

## 📊 Testes de Performance com K6

### Cenários de Teste

A suite de testes K6 inclui 4 cenários diferentes:

| Cenário         | Duração | Descrição                   | VUs (Usuários Virtuais) |
| --------------- | ------- | --------------------------- | ----------------------- |
| **smoke_test**  | 30s     | Validação rápida            | 1                       |
| **load_test**   | ~9min   | Simulação de tráfego normal | 10-20                   |
| **stress_test** | ~12min  | Teste sob alta carga        | 50-100                  |
| **spike_test**  | ~2.5min | Pico súbito de tráfego      | 5-100                   |

### Endpoints Testados

Os testes cobrem operações de:

**Dashboard (Operações de Leitura e Agregação):**

- `GET /admin/dashboard/overview` - Visão geral (total de pedidos, receita)
- `GET /admin/dashboard/orders-by-status` - Pedidos por status
- `GET /admin/dashboard/top-products` - Produtos mais vendidos
- `GET /admin/dashboard/low-stock-products` - Produtos com estoque baixo
- `GET /admin/dashboard/top-customers` - Melhores clientes

**Produtos (Operações CRUD):**

- `GET /admin/products` - Listagem de produtos
- `POST /admin/products` - Criar produto
- `GET /admin/products/{id}` - Detalhes do produto
- `PUT /admin/products/{id}` - Atualizar produto
- `DELETE /admin/products/{id}` - Deletar produto

### Executar Testes Individuais

```bash
# Apenas smoke test
k6 run --env BASE_URL=http://localhost:8000 \
       --env DB_TYPE=postgresql \
       -s smoke_test \
       tests/k6/performance-test.js

# Apenas load test
k6 run --env BASE_URL=http://localhost:8000 \
       --env DB_TYPE=mongodb \
       -s load_test \
       tests/k6/performance-test.js
```

### Parâmetros de Configuração

| Variável        | Padrão                  | Descrição                          |
| --------------- | ----------------------- | ---------------------------------- |
| `BASE_URL`      | `http://localhost:8000` | URL base da aplicação              |
| `AUTH_EMAIL`    | `admin@example.com`     | Email do usuário admin             |
| `AUTH_PASSWORD` | `password`              | Senha do admin                     |
| `DB_TYPE`       | `mongodb`               | Identificador do banco nos reports |

## 📈 Comparação de Resultados

### 1. Executar testes em ambas as branches

**Na branch main (PostgreSQL):**

```bash
git checkout main
docker compose up -d
php artisan migrate:fresh --seed
./tests/k6/run-tests.sh full
```

**Na branch migration-mongodb:**

```bash
git checkout migration-mongodb
docker compose up -d
php artisan migrate:fresh
php artisan db:seed
php artisan migrate
./tests/k6/run-tests.sh full
```

### 2. Comparar os resultados

Os resultados são salvos automaticamente em:

- `tests/k6/results/postgresql/`
- `tests/k6/results/mongodb/`

Cada execução gera arquivos JSON com métricas detalhadas:

- Tempo de resposta (p95, p99, média)
- Taxa de requisições
- Taxa de falhas
- Throughput

### 3. Script de Comparação

Um script Node.js está disponível para comparar os resultados:

```bash
cd tests/k6
node compare-results.cjs
```

Este script analisará os arquivos JSON e gerará um relatório comparativo mostrando:

- Diferenças percentuais de performance
- Gráficos de comparação
- Recomendações baseadas nos resultados

### Métricas Analisadas

- **http_req_duration**: Tempo total de resposta
- **http_req_waiting**: Tempo de espera no servidor
- **http_reqs**: Taxa de requisições por segundo
- **iteration_duration**: Duração de cada iteração
- **http_req_failed**: Taxa de falhas

## 🔍 Estrutura dos Dados

### PostgreSQL (Normalizado)

Os dados seguem uma estrutura relacional normalizada com múltiplas tabelas relacionadas através de chaves estrangeiras.

```
users (1) ──┬── (N) addresses
            └── (N) orders (1) ──┬── (N) order_items
                                 └── (N) payments

products (1) ──┬── (N) product_images
               ├── (N) reviews
               └── (N) cart_items
```

### MongoDB (Desnormalizado)

Os dados foram estruturados para otimizar consultas comuns, com documentos embedded:

```javascript
// Produto com imagens embedded
{
  "_id": ObjectId,
  "name": "Produto X",
  "price": 199.90,
  "images": [
    { "url": "...", "is_primary": true }
  ]
}

// Usuário com endereços embedded
{
  "_id": ObjectId,
  "name": "João Silva",
  "addresses": [
    { "street": "...", "city": "...", "is_default": true }
  ]
}

// Pedido com itens e pagamentos embedded
{
  "_id": ObjectId,
  "user_id": ObjectId,
  "items": [
    { "product_id": ObjectId, "quantity": 2, "price": 199.90 }
  ],
  "payments": [
    { "method": "credit_card", "amount": 399.80, "status": "paid" }
  ]
}
```

## 🚀 Comandos Úteis

### Limpeza e Rebuild

```bash
# Limpar tudo e recomeçar
docker compose down -v
docker compose up -d
php artisan migrate:fresh --seed
```

### Logs

```bash
# Ver logs da aplicação
docker compose logs -f app

# Ver logs do PostgreSQL
docker compose logs -f pgsql

# Ver logs do MongoDB
docker compose logs -f mongo
```

### Acessar Bancos de Dados

**PostgreSQL:**

```bash
docker compose exec pgsql psql -U sail -d ecommerce
```

**MongoDB:**

```bash
docker compose exec mongo mongosh
```

## 📝 Notas Importantes

1. **Seeders**: Os seeders criam dados aleatórios usando Faker. A quantidade de dados pode ser ajustada nos próprios seeders.

2. **Migrations de Transferência**: As migrations de transferência (prefixo `2024_01_01_100*`) copiam dados do PostgreSQL para o MongoDB. Elas devem ser executadas APÓS popular o PostgreSQL.

3. **Replica Set**: O MongoDB é configurado como replica set (necessário para transações). O container `mongo-init` inicializa automaticamente o replica set.

4. **Performance**: Os testes de performance completos podem levar até 30 minutos para executar. Use `quick` para testes rápidos durante o desenvolvimento.

5. **Ambiente de Produção**: Esta configuração é para desenvolvimento/teste. Para produção, ajuste as configurações de segurança, recursos e otimizações.

## 🤝 Contribuindo

Para contribuir com este projeto:

1. Faça um fork do repositório
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT.

## 👨‍💻 Autor

Vanderson Gomes

---

**Dúvidas?** Consulte a documentação adicional em `/tests/k6/README.md` para mais detalhes sobre os testes de performance.
