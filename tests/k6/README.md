# K6 Performance Testing Suite

## Database Performance Comparison: PostgreSQL vs MongoDB

This test suite is designed to compare the performance of PostgreSQL and MongoDB databases for a Laravel e-commerce application.

## 📋 Prerequisites

### Install k6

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

**Docker:**

```bash
docker pull grafana/k6
```

## 🚀 Quick Start

### Make the runner script executable

```bash
chmod +x tests/k6/run-tests.sh
```

### Run quick smoke tests on both databases

```bash
./tests/k6/run-tests.sh quick
```

### Run full test suite

```bash
./tests/k6/run-tests.sh full
```

## 📊 Test Scenarios

| Scenario      | Duration | Description               | VUs    |
| ------------- | -------- | ------------------------- | ------ |
| `smoke_test`  | 30s      | Quick validation          | 1      |
| `load_test`   | ~9m      | Normal traffic simulation | 10-20  |
| `stress_test` | ~12m     | High load testing         | 50-100 |
| `spike_test`  | ~2.5m    | Sudden traffic surge      | 5-100  |

## 🔧 Configuration

### Environment Variables

| Variable        | Default                 | Description                     |
| --------------- | ----------------------- | ------------------------------- |
| `BASE_URL`      | `http://localhost:8000` | Application base URL            |
| `AUTH_EMAIL`    | `admin@example.com`     | Admin user email                |
| `AUTH_PASSWORD` | `password`              | Admin user password             |
| `DB_TYPE`       | `mongodb`               | Database identifier for reports |

### Running Individual Scenarios

```bash
# Run only smoke test
k6 run --env BASE_URL=http://localhost:8000 \
       --env DB_TYPE=mongodb \
       tests/k6/performance-test.js

# Run specific scenarios
k6 run --env BASE_URL=http://localhost:8000 \
       --env DB_TYPE=postgresql \
       -s smoke_test \
       tests/k6/performance-test.js
```

## 📁 Endpoints Tested

### Dashboard Endpoints (Read/Aggregation Operations)

| Endpoint                                  | Type        | Complexity | Description                       |
| ----------------------------------------- | ----------- | ---------- | --------------------------------- |
| `GET /admin/dashboard/overview`           | Read        | Simple     | Total orders, revenue, avg ticket |
| `GET /admin/dashboard/orders-by-status`   | Aggregation | Medium     | Order count by status             |
| `GET /admin/dashboard/top-products`       | Aggregation | Complex    | Best selling products             |
| `GET /admin/dashboard/low-stock-products` | Read        | Simple     | Products with stock ≤ 5           |
| `GET /admin/dashboard/top-customers`      | Aggregation | Complex    | Customers with highest spending   |

### Products Endpoints (CRUD Operations)

| Endpoint                         | Type  | Description                   |
| -------------------------------- | ----- | ----------------------------- |
| `GET /admin/products`            | Read  | List products with pagination |
| `GET /admin/products?search=...` | Read  | Search products               |
| `POST /admin/products`           | Write | Create new product            |
| `PUT /admin/products/{id}`       | Write | Update product                |
| `DELETE /admin/products/{id}`    | Write | Delete product                |

### Orders Endpoints

| Endpoint                        | Type  | Description                 |
| ------------------------------- | ----- | --------------------------- |
| `GET /admin/orders`             | Read  | List orders with pagination |
| `PUT /admin/orders/{id}/status` | Write | Update order status         |

## 📈 Metrics Collected

### Per-Request Metrics

- **Response Time (ms)**: avg, min, max, p50, p90, p95, p99
- **Error Rate**: Percentage of failed requests
- **Request Count**: Total requests per endpoint
- **Throughput**: Requests per second

### Custom Metrics per Endpoint

Each endpoint has dedicated trend and error rate metrics for detailed analysis:

- `dashboard_overview_duration`
- `dashboard_orders_status_duration`
- `dashboard_top_products_duration`
- `dashboard_low_stock_duration`
- `dashboard_top_customers_duration`
- `products_list_duration`
- `products_create_duration`
- `products_update_duration`
- `products_delete_duration`
- `orders_list_duration`
- `orders_update_status_duration`

## 📑 Reports Generated

### After each test run:

1. **JSON Summary** (`results/{db}-results-{timestamp}.json`)
   - Structured performance data
   - Easy to parse programmatically
   - Contains all metrics and thresholds

2. **Full JSON Data** (`results/{db}-full-{timestamp}.json`)
   - Complete k6 output
   - All raw metrics

3. **Console Report**
   - Pretty-printed table with key metrics
   - Threshold pass/fail status

### After comparison:

1. **Comparison JSON** (`results/comparison-{timestamp}.json`)
   - Side-by-side metrics
   - Winner per endpoint
   - Recommendations

2. **Comparison Text Report** (`results/comparison-{timestamp}.txt`)
   - Human-readable format
   - Ready for inclusion in thesis

### Recommended Test Procedure

1. **Prepare the environment**

   ```bash
   # Ensure both databases have the same dataset
   # Run migrations and seeders for PostgreSQL
   php artisan migrate:fresh --seed --database=pgsql

   # Run migrations and seeders for MongoDB
   php artisan migrate:fresh --seed --database=mongodb
   ```

2. **Run baseline tests**

   ```bash
   # Quick validation
   ./tests/k6/run-tests.sh quick
   ```

3. **Run comprehensive tests**

   ```bash
   # Full suite for accurate comparison
   ./tests/k6/run-tests.sh full
   ```

4. **Analyze results**
   ```bash
   # Compare latest results
   ./tests/k6/run-tests.sh compare
   ```

### Data for Your Thesis

The comparison report includes:

- **Overall Performance**: Which database is faster overall
- **Operation Type Analysis**: Read vs Write vs Aggregation performance
- **Endpoint Breakdown**: Detailed comparison per endpoint
- **Recommendations**: Based on workload patterns

### Statistical Considerations

1. **Multiple test runs**: Run each test 3-5 times
2. **Consistent environment**: Same hardware, network conditions
3. **Same dataset**: Identical data in both databases
4. **Warm-up period**: Discard first run results
5. **Document configuration**: Record all environment details

### Suggested Thesis Sections

1. **Methodology**
   - Test environment description
   - K6 configuration and scenarios
   - Metrics collected

2. **Results**
   - Response time comparison tables
   - Throughput graphs
   - Error rate analysis

3. **Analysis**
   - Read vs Write performance
   - Simple vs Complex query performance
   - Scalability implications

4. **Conclusions**
   - When to use PostgreSQL
   - When to use MongoDB
   - Trade-offs and recommendations

## 🔍 Troubleshooting

### Authentication Issues

If tests fail with 401/403 errors:

```bash
# Verify admin user exists
php artisan tinker
>>> User::where('email', 'admin@example.com')->first()

# Check middleware
# Ensure the 'admin' middleware allows the test user
```

### High Error Rates

1. Check application logs: `tail -f storage/logs/laravel.log`
2. Verify database connections
3. Check for rate limiting

### Performance Issues

1. Ensure database indexes are created
2. Check PHP-FPM worker count
3. Monitor server resources during tests

## 📝 Customization

### Adding New Endpoints

1. Add test function in `performance-test.js`:

   ```javascript
   function testNewEndpoint(data) {
     const res = http.get(`${BASE_URL}/admin/new-endpoint`, {
       headers: getAuthHeaders(data),
       tags: { endpoint: "new_endpoint", db: data.databaseType }
     });
     // ... checks and metrics
   }
   ```

2. Add custom metrics:

   ```javascript
   const newEndpointTrend = new Trend("new_endpoint_duration", true);
   const newEndpointErrors = new Rate("new_endpoint_errors");
   ```

3. Include in test scenarios.

### Modifying Test Duration

Edit `options.scenarios` in `performance-test.js`:

```javascript
load_test: {
    stages: [
        { duration: '2m', target: 10 },  // Adjust duration
        { duration: '5m', target: 10 },  // Adjust VUs
        // ...
    ],
},
```

## 📧 Support

For issues or questions about this test suite, refer to:

- [k6 Documentation](https://k6.io/docs/)
- [Laravel Documentation](https://laravel.com/docs)
