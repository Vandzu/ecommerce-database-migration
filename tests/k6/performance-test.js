/**
 * K6 Performance Test Script - Full Application Endpoints
 * 
 * Purpose: Compare PostgreSQL vs MongoDB database performance
 * 
 * Endpoints tested:
 * 
 * PUBLIC ENDPOINTS (web.php):
 * - Home: Homepage with featured products
 * - Products: Search, Product Details
 * 
 * AUTHENTICATED USER ENDPOINTS (web.php):
 * - Cart: Add to cart
 * - Checkout: Addresses (list, create, update), Payment, Summary, Finalize Order
 * - Payment Methods: Create, Update, Generate Bank Ticket, Generate PIX
 * - Orders: User orders list
 * - Reviews: Create, Update
 * 
 * ADMIN ENDPOINTS (admin.php):
 * - Dashboard: Overview, Orders by Status, Top Products, Low Stock, Top Customers
 * - Products: List, Create, Update, Delete
 * - Orders: List, Update Status
 * 
 * Usage:
 *   k6 run --out json=results/postgres-results.json tests/k6/performance-test.js
 *   k6 run --out json=results/mongodb-results.json tests/k6/performance-test.js
 * 
 * With HTML report (requires xk6-dashboard extension):
 *   k6 run --out dashboard tests/k6/performance-test.js
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';
import { randomString, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// ============================================================================
// CONFIGURATION
// ============================================================================

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';
const AUTH_EMAIL = __ENV.AUTH_EMAIL || 'admin@example.com';
const AUTH_PASSWORD = __ENV.AUTH_PASSWORD || 'password';
const DATABASE_TYPE = __ENV.DB_TYPE || 'mongodb'; // 'mongodb' or 'postgresql'
const RESULTS_DIR = __ENV.RESULTS_DIR || 'results';

// HTTP Client Configuration - CRITICAL for preventing timeouts
const httpTimeout = __ENV.HTTP_TIMEOUT || 30000; // 30 second timeout

// Global HTTP options with timeouts and connection pooling
export const httpOptions = {
    timeout: `${httpTimeout}ms`,
    maxRetries: 1,
    userAgent: 'K6-Performance-Test/1.0',
    headers: {
        'Accept-Encoding': 'gzip, deflate',
    },
};

// Test configuration - adjust based on your needs
export const options = {
    scenarios: {
        // Smoke test - quick validation
        smoke_test: {
            executor: 'constant-vus',
            vus: 1,
            duration: '20s',
            startTime: '0s',
            tags: { test_type: 'smoke' },
            exec: 'smokeTest'
        },

        // Load test - normal traffic simulation
        load_test: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '40s', target: 5 }, // Ramp up to 5 users
                { duration: '105s', target: 5 }, // Stay at 5 users
                { duration: '40s', target: 10 }, // Ramp up to 10 users
                { duration: '105s', target: 10 }, // Stay at 10 users
                { duration: '35s', target: 0 } // Ramp down
            ],
            startTime: '25s',
            tags: { test_type: 'load' },
            exec: 'loadTest'
        },

        // Stress test - find breaking point
        stress_test: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '65s', target: 15 }, // Ramp up aggressively
                { duration: '95s', target: 15 }, // Stay at peak
                { duration: '65s', target: 25 }, // Push further
                { duration: '95s', target: 25 }, // Stay at extreme load
                { duration: '65s', target: 0 } // Recovery
            ],
            startTime: '360s',
            tags: { test_type: 'stress' },
            exec: 'stressTest'
        },

        // Spike test - sudden traffic surge
        spike_test: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '10s', target: 5 }, // Normal load
                { duration: '10s', target: 25 }, // Sudden spike
                { duration: '55s', target: 25 }, // Stay at spike
                { duration: '10s', target: 5 }, // Return to normal
                { duration: '60s', target: 5 } // Recovery period
            ],
            startTime: '745s',
            tags: { test_type: 'spike' },
            exec: 'spikeTest'
        }

        // Soak test - endurance test (optional - long running)
        // Uncomment for extended testing
        // soak_test: {
        //     executor: 'constant-vus',
        //     vus: 15,
        //     duration: '1800s',
        //     startTime: '1500s',
        //     tags: { test_type: 'soak' },
        //     exec: 'soakTest',
        // },
    },

    thresholds: {
        // Global thresholds
        http_req_duration: ['p(95)<2000', 'p(99)<5000'],  // 95% under 2s, 99% under 5s
        http_req_failed: ['rate<0.05'],                   // Error rate < 5%

        // Dashboard endpoints
        'http_req_duration{endpoint:dashboard_overview}': ['p(95)<1000'],
        'http_req_duration{endpoint:dashboard_orders_status}': ['p(95)<1500'],
        'http_req_duration{endpoint:dashboard_top_products}': ['p(95)<2000'],
        'http_req_duration{endpoint:dashboard_low_stock}': ['p(95)<1000'],
        'http_req_duration{endpoint:dashboard_top_customers}': ['p(95)<2500'],

        // Products endpoints
        'http_req_duration{endpoint:products_list}': ['p(95)<1500'],
        'http_req_duration{endpoint:products_create}': ['p(95)<2000'],
        'http_req_duration{endpoint:products_update}': ['p(95)<2000'],
        'http_req_duration{endpoint:products_delete}': ['p(95)<1500'],

        // Orders endpoints (Admin)
        'http_req_duration{endpoint:orders_list}': ['p(95)<1500'],
        'http_req_duration{endpoint:orders_update_status}': ['p(95)<1500'],

        // Public endpoints (web.php)
        'http_req_duration{endpoint:home}': ['p(95)<1500'],
        'http_req_duration{endpoint:products_search}': ['p(95)<1500'],
        'http_req_duration{endpoint:product_details}': ['p(95)<1000'],

        // Cart endpoints
        'http_req_duration{endpoint:cart_sync}': ['p(95)<1000'],

        // Checkout endpoints
        'http_req_duration{endpoint:checkout_page}': ['p(95)<1500'],
        'http_req_duration{endpoint:checkout_addresses}': ['p(95)<1000'],
        'http_req_duration{endpoint:checkout_addresses_create}': ['p(95)<1500'],
        'http_req_duration{endpoint:checkout_payment}': ['p(95)<1000'],
        'http_req_duration{endpoint:checkout_summary}': ['p(95)<1500'],
        'http_req_duration{endpoint:checkout_finalize}': ['p(95)<3000'],

        // Payment Methods endpoints
        'http_req_duration{endpoint:payment_methods_create}': ['p(95)<1500'],
        'http_req_duration{endpoint:payment_methods_bank_ticket}': ['p(95)<2000'],
        'http_req_duration{endpoint:payment_methods_pix}': ['p(95)<2000'],

        // User Orders endpoint
        'http_req_duration{endpoint:user_orders}': ['p(95)<1500'],

        // Reviews endpoints
        'http_req_duration{endpoint:review_create}': ['p(95)<1500'],
        'http_req_duration{endpoint:review_update}': ['p(95)<1500'],
    },
};

// ============================================================================
// CUSTOM METRICS
// ============================================================================

// Response time trends per endpoint
const dashboardOverviewTrend = new Trend('dashboard_overview_duration', true);
const dashboardOrdersStatusTrend = new Trend('dashboard_orders_status_duration', true);
const dashboardTopProductsTrend = new Trend('dashboard_top_products_duration', true);
const dashboardLowStockTrend = new Trend('dashboard_low_stock_duration', true);
const dashboardTopCustomersTrend = new Trend('dashboard_top_customers_duration', true);

const productsListTrend = new Trend('products_list_duration', true);
const productsCreateTrend = new Trend('products_create_duration', true);
const productsUpdateTrend = new Trend('products_update_duration', true);
const productsDeleteTrend = new Trend('products_delete_duration', true);

const ordersListTrend = new Trend('orders_list_duration', true);
const ordersUpdateStatusTrend = new Trend('orders_update_status_duration', true);

// Public endpoints (web.php)
const homeTrend = new Trend('home_duration', true);
const productsSearchTrend = new Trend('products_search_duration', true);
const productDetailsTrend = new Trend('product_details_duration', true);

// Cart endpoints
const cartSyncTrend = new Trend('cart_sync_duration', true);

// Checkout endpoints
const checkoutAddressesTrend = new Trend('checkout_addresses_duration', true);
const checkoutAddressesCreateTrend = new Trend('checkout_addresses_create_duration', true);
const checkoutPaymentTrend = new Trend('checkout_payment_duration', true);
const checkoutSummaryTrend = new Trend('checkout_summary_duration', true);
const checkoutFinalizeTrend = new Trend('checkout_finalize_duration', true);

// Payment Methods endpoints
const paymentMethodsCreateTrend = new Trend('payment_methods_create_duration', true);
const paymentMethodsBankTicketTrend = new Trend('payment_methods_bank_ticket_duration', true);
const paymentMethodsPixTrend = new Trend('payment_methods_pix_duration', true);

// User Orders endpoint
const userOrdersTrend = new Trend('user_orders_duration', true);

// Reviews endpoints
const reviewCreateTrend = new Trend('review_create_duration', true);
const reviewUpdateTrend = new Trend('review_update_duration', true);

// Error rates per endpoint
const dashboardOverviewErrors = new Rate('dashboard_overview_errors');
const dashboardOrdersStatusErrors = new Rate('dashboard_orders_status_errors');
const dashboardTopProductsErrors = new Rate('dashboard_top_products_errors');
const dashboardLowStockErrors = new Rate('dashboard_low_stock_errors');
const dashboardTopCustomersErrors = new Rate('dashboard_top_customers_errors');

const productsListErrors = new Rate('products_list_errors');
const productsCreateErrors = new Rate('products_create_errors');
const productsUpdateErrors = new Rate('products_update_errors');
const productsDeleteErrors = new Rate('products_delete_errors');

const ordersListErrors = new Rate('orders_list_errors');
const ordersUpdateStatusErrors = new Rate('orders_update_status_errors');

// Public endpoints (web.php)
const homeErrors = new Rate('home_errors');
const productsSearchErrors = new Rate('products_search_errors');
const productDetailsErrors = new Rate('product_details_errors');

// Cart endpoints
const cartSyncErrors = new Rate('cart_sync_errors');

// Checkout endpoints
const checkoutAddressesErrors = new Rate('checkout_addresses_errors');
const checkoutAddressesCreateErrors = new Rate('checkout_addresses_create_errors');
const checkoutPaymentErrors = new Rate('checkout_payment_errors');
const checkoutSummaryErrors = new Rate('checkout_summary_errors');
const checkoutFinalizeErrors = new Rate('checkout_finalize_errors');

// Payment Methods endpoints
const paymentMethodsCreateErrors = new Rate('payment_methods_create_errors');
const paymentMethodsBankTicketErrors = new Rate('payment_methods_bank_ticket_errors');
const paymentMethodsPixErrors = new Rate('payment_methods_pix_errors');

// User Orders endpoint
const userOrdersErrors = new Rate('user_orders_errors');

// Reviews endpoints
const reviewCreateErrors = new Rate('review_create_errors');
const reviewUpdateErrors = new Rate('review_update_errors');

// Request counters
const totalRequests = new Counter('total_requests');
const successfulRequests = new Counter('successful_requests');
const failedRequests = new Counter('failed_requests');

// Database comparison metrics
// const dbQueryTime = new Trend('db_query_time', true);

// ============================================================================
// SCENARIO-BASED METRICS
// ============================================================================

// Track response times by scenario
const smokeDuration = new Trend('smoke_test_duration', true);
const loadDuration = new Trend('load_test_duration', true);
const stressDuration = new Trend('stress_test_duration', true);
const spikeDuration = new Trend('spike_test_duration', true);

// Track errors by scenario
const smokeErrors = new Rate('smoke_test_errors');
const loadErrors = new Rate('load_test_errors');
const stressErrors = new Rate('stress_test_errors');
const spikeErrors = new Rate('spike_test_errors');

// ============================================================================
// SETUP & TEARDOWN
// ============================================================================

export function setup() {
    console.log(`\n========================================`);
    console.log(`Starting Performance Tests`);
    console.log(`Database: ${DATABASE_TYPE.toUpperCase()}`);
    console.log(`Base URL: ${BASE_URL}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log(`========================================\n`);

    // Step 1: Get login page to receive session and XSRF-TOKEN cookies
    const preRes = http.get(`${BASE_URL}/login`, {
        headers: {
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'X-Requested-With': 'XMLHttpRequest',
        },
        redirects: 0,
        tags: { endpoint: 'auth_login_page', db: DATABASE_TYPE },
    });

    console.log('Login page status: ', preRes.status);

    if (preRes.status !== 200) {
        console.error('Failed to get login page. Status: ', preRes.status);
        throw new Error(`Failed to get login page: ${preRes.status}`);
    }

    // Collect all cookies from the initial request
    let allCookies = [];
    let xsrfTokenFromCookie = '';

    if (preRes.cookies) {
        for (const name in preRes.cookies) {
            const c = preRes.cookies[name][0];
            if (c && c.value) {
                allCookies.push(`${name}=${c.value}`);
                if (name === 'XSRF-TOKEN') {
                    // The XSRF-TOKEN cookie value is the encrypted token - use as-is
                    xsrfTokenFromCookie = decodeURIComponent(c.value);
                }
            }
        }
    }

    const cookieHeader = allCookies.join('; ');

    // Step 2: Authenticate - login route is CSRF-exempt
    const loginRes = http.post(`${BASE_URL}/login`, {
        email: AUTH_EMAIL,
        password: AUTH_PASSWORD,
        remember: 'on',
    }, {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Referer': `${BASE_URL}/login`,
            'Cookie': cookieHeader,
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfTokenFromCookie,
        },
        redirects: 0,
        tags: { endpoint: 'auth_login', db: DATABASE_TYPE },
    });

    console.log('Login response status: ', loginRes.status);

    // Check for login success - Laravel redirects (302) after successful login
    if (loginRes.status === 419) {
        console.error('CSRF verification failed (419) - check VerifyCsrfToken.php middleware');
        throw new Error('CSRF verification failed: 419 Page Expired');
    }

    if (loginRes.status === 401 || loginRes.status === 422) {
        console.error('Authentication failed - invalid credentials');
        console.error('Response body: ', loginRes.body.substring(0, 500));
        throw new Error(`Authentication failed: ${loginRes.status}`);
    }

    if (loginRes.status !== 200 && loginRes.status !== 302) {
        console.error('Login failed with status: ', loginRes.status);
        console.error('Response body: ', loginRes.body.substring(0, 500));
        throw new Error(`Login failed: ${loginRes.status}`);
    }

    console.log('Login successful!');

    // Merge cookies from login response with the original cookies
    let allSessionCookies = [...allCookies];
    let newXsrfToken = xsrfTokenFromCookie;

    if (loginRes.cookies) {
        for (const name in loginRes.cookies) {
            const c = loginRes.cookies[name][0];
            if (c && c.value) {
                // Remove old version of this cookie and add the new one
                allSessionCookies = allSessionCookies.filter(cookie => !cookie.startsWith(name + '='));
                allSessionCookies.push(`${name}=${c.value}`);

                if (name === 'XSRF-TOKEN') {
                    newXsrfToken = decodeURIComponent(c.value);
                }
            }
        }
    }

    const sessionCookie = allSessionCookies.join('; ');
    console.log('Session established with ' + allSessionCookies.length + ' cookies');

    const productsPageRandom = randomIntBetween(1, 12000);

    const productsRes = http.get(`${BASE_URL}/admin/api/products?page=${productsPageRandom}`, {
        headers: getAuthHeaders({ sessionCookie, xsrfToken: newXsrfToken }),
        tags: { endpoint: 'products_list', db: DATABASE_TYPE },
    });

    const ordersPageRandom = randomIntBetween(1, 20000);

    const ordersRes = http.get(`${BASE_URL}/admin/api/orders?page=${ordersPageRandom}`, {
        headers: getAuthHeaders({ sessionCookie, xsrfToken: newXsrfToken }),
        tags: { endpoint: 'orders_list', db: DATABASE_TYPE },
    });

    const reviewsRes = http.get(`${BASE_URL}/api/orders`, {
        headers: getAuthHeaders({ sessionCookie, xsrfToken: newXsrfToken }),
        tags: { endpoint: 'user_orders', db: DATABASE_TYPE },
    });

    // Parse Inertia JSON props
    let productId = null;
    let orderId = null;
    let orderItemId = null;
    let reviewId = null;
    let ordersArray = [];

    try {
        const pr = JSON.parse(productsRes.body);
        productId = pr?.props?.products?.data?.[0]?.id || null;
    } catch (e) {
        console.error('Failed to parse productsRes JSON props:', e);
    }

    try {
        const or = JSON.parse(ordersRes.body);
        orderId = or?.props?.orders?.data?.[0]?.id || null;
        orderItemId = or?.props?.orders?.data?.[0]?.items?.[0]?.id || null;
        ordersArray = or?.props?.orders?.data || [];
    } catch (e) {
        console.error('Failed to parse ordersRes JSON props:', e);
    }

    try {
        const rr = JSON.parse(reviewsRes.body);
        for (const order of rr?.props?.orders || []) {
            for (const item of order.items || []) {
                if (item.review) {
                    reviewId = item.review.id;
                    break;
                }
            }
        }
    } catch (e) {
        console.error('Failed to parse reviewsRes JSON props:', e);
    }


    return {
        sessionCookie,
        xsrfToken: newXsrfToken,
        sampleProductId: productId,
        sampleOrderId: orderId,
        sampleOrderItemId: orderItemId,
        sampleReviewId: reviewId,
        orders: ordersArray,
        databaseType: DATABASE_TYPE,
        startTime: Date.now(),
    };
}

export function teardown(data) {
    const duration = (Date.now() - data.startTime) / 1000;
    console.log(`\n========================================`);
    console.log(`Performance Tests Completed`);
    console.log(`Total Duration: ${duration.toFixed(2)}s`);
    console.log(`Database: ${data.databaseType.toUpperCase()}`);
    console.log(`========================================\n`);
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getAuthHeaders(data, includeJson = false) {
    const headers = {
        'Cookie': data.sessionCookie,
        'X-XSRF-TOKEN': data.xsrfToken,
        'X-Requested-With': 'XMLHttpRequest',
        'Connection': 'keep-alive',  // Enable connection reuse
    };

    if (includeJson) {
        headers['Content-Type'] = 'application/json';
        headers['Accept'] = 'application/json';
    }

    return headers;
}

function recordMetrics(response, trend, errorRate, scenarioDuration = null, scenarioErrorRate = null) {
    const success = response.status >= 200 && response.status < 400;

    trend.add(response.timings.duration);
    errorRate.add(!success);
    
    // Record scenario-based metrics if provided
    if (scenarioDuration) {
        scenarioDuration.add(response.timings.duration);
    }
    if (scenarioErrorRate) {
        scenarioErrorRate.add(!success);
    }
    
    totalRequests.add(1);

    if (success) {
        successfulRequests.add(1);
    } else {
        failedRequests.add(1);
    }

    // Explicitly discard response body to free memory
    if (response.body) {
        response.body = null;
    }

    return success;
}

function getHttpConfig() {
    const config = {
        headers: {
            'Connection': 'keep-alive',
        },
        timeout: '30s',
    };
    return config;
}

function generateProductData(data) {
    const productCreate = http.get(`${BASE_URL}/admin/api/products/create`, {
        headers: getAuthHeaders(data),
    })

    const productCreateJson = JSON.parse(productCreate.body);

    const randomCategoryIndex = randomIntBetween(0, productCreateJson.categories.length - 1);
    const randomBrandIndex = randomIntBetween(0, productCreateJson.brands.length - 1);

    return {
        name: `Test Product ${randomString(8)}`,
        description: `Performance test product description. ${randomString(50)}`,
        price: parseFloat((Math.random() * 1000).toFixed(2)),
        stock: randomIntBetween(1, 100),
        category_id: productCreateJson.categories[randomCategoryIndex].id,
        brand_id: productCreateJson.brands[randomBrandIndex].id,
        active: true,
    };
}

// ============================================================================
// TEST SCENARIOS
// ============================================================================

// Smoke Test - Basic functionality check
export function smokeTest(data, scenario = 'smokeTest') {
    // Public endpoints
    group('Smoke Test - Public', () => {
        testHome(data, scenario);
        sleep(0.3);
        testProductsSearch(data, scenario);
        sleep(0.3);
        testProductDetails(data, scenario);
        sleep(0.5);
    });

    // Admin endpoints
    group('Smoke Test - Dashboard', () => {
        testDashboardOverview(data, scenario);
        sleep(0.5);
    });

    group('Smoke Test - Products Admin', () => {
        testProductsList(data, scenario);
        sleep(0.5);
    });

    group('Smoke Test - Orders Admin', () => {
        testOrdersList(data, scenario);
        sleep(0.5);
    });

    // User authenticated endpoints
    group('Smoke Test - User Checkout', () => {
        testCheckoutAddresses(data, scenario);
        sleep(0.3);
        testCheckoutPayment(data, scenario);
        sleep(0.3);
        testUserOrders(data, scenario);
        sleep(0.5);
    });

    sleep(1);
}

// Load Test - Normal traffic simulation
export function loadTest(data, scenario = 'loadTest') {
    // 1. PUBLIC ENDPOINTS
    group('Load Test - Public Endpoints', () => {
        testHome(data, scenario);
        sleep(1);
        testProductsSearch(data, scenario);
        sleep(1);
        testProductDetails(data, scenario);
        sleep(1);
    });

    // 2. CART ENDPOINT
    group('Load Test - Cart', () => {
        testCartSync(data, scenario);
        sleep(1);
    });

    // 3. CHECKOUT ENDPOINTS
    group('Load Test - Checkout Flow', () => {
        testCheckoutAddresses(data, scenario);
        sleep(1);
        testCheckoutAddressesCreate(data, scenario);
        sleep(1);
        testCheckoutPayment(data, scenario);
        sleep(1);
        testCheckoutSummary(data, scenario);
        sleep(1);
        testCheckoutFinalize(data, scenario);
        sleep(1);
    });

    // 4. PAYMENT METHODS ENDPOINTS
    group('Load Test - Payment Methods', () => {
        testPaymentMethodCreditCard(data, scenario);
        sleep(1);
        testPaymentMethodsBankTicket(data, scenario);
        sleep(1);
        testPaymentMethodsPix(data, scenario);
        sleep(1);
    });

    // 5. USER ORDERS & REVIEWS ENDPOINTS
    group('Load Test - User Orders & Reviews', () => {
        testUserOrders(data, scenario);
        sleep(1);
        testReviewCreate(data, scenario);
        sleep(1);
        testReviewUpdate(data, data.sampleReviewId, scenario);
        sleep(1);
    });

    // 6. DASHBOARD ENDPOINTS
    group('Load Test - Dashboard', () => {
        testDashboardOverview(data, scenario);
        sleep(1);
        testDashboardOrdersByStatus(data, scenario);
        sleep(1);
        testDashboardTopProducts(data, scenario);
        sleep(1);
        testDashboardLowStock(data, scenario);
        sleep(1);
        testDashboardTopCustomers(data, scenario);
        sleep(1);
    });

    // 7. PRODUCTS MANAGEMENT ENDPOINTS
    group('Load Test - Products Management', () => {
        testProductsList(data, scenario);
        sleep(1);
        testProductsListWithPagination(data, scenario);
        sleep(1);
        testProductsListWithSearch(data, scenario);
        sleep(1);
        testProductCreate(data, scenario);
        sleep(1);
        testProductUpdate(data, data.sampleProductId, scenario);
        sleep(1);
        testProductDelete(data, scenario);
        sleep(1);
    });

    // 8. ORDERS MANAGEMENT ENDPOINTS
    group('Load Test - Orders Management', () => {
        testOrdersList(data, scenario);
        sleep(1);
        testOrdersUpdateStatus(data, scenario);
        sleep(2);
    });
}

// Stress Test - High load testing
export function stressTest(data, scenario = 'stressTest') {
    // More aggressive testing - all endpoints
    group('Stress Test - Public Endpoints', () => {
        testHome(data, scenario);
        testProductsSearch(data, scenario);
        testProductDetails(data, scenario);
    });

    group('Stress Test - User Endpoints', () => {
        testCheckoutAddresses(data, scenario);
        testCheckoutPayment(data, scenario);
        testCheckoutSummary(data, scenario);
        testCheckoutFinalize(data, scenario);
        testReviewCreate(data, scenario);
        testUserOrders(data, scenario);
    });

    group('Stress Test - Admin Endpoints', () => {
        testDashboardOverview(data, scenario);
        testDashboardOrdersByStatus(data, scenario);
        testDashboardTopProducts(data, scenario);
        testDashboardLowStock(data, scenario);
        testDashboardTopCustomers(data, scenario);
        testProductsList(data, scenario);
        testOrdersList(data, scenario);
    });

    sleep(0.5);
}

// Spike Test - Sudden traffic surge
export function spikeTest(data, scenario = 'spikeTest') {
    // Focus on most critical endpoints (public facing)
    group('Spike Test - Critical Public Endpoints', () => {
        testHome(data, scenario);
        testProductsSearch(data, scenario);
        testProductDetails(data, scenario);
    });

    group('Spike Test - Critical Admin Endpoints', () => {
        testDashboardOverview(data, scenario);
        testProductsList(data, scenario);
        testOrdersList(data, scenario);
        testDashboardOrdersByStatus(data, scenario);
    });

    sleep(0.2);
}

// Soak Test - Extended duration
export function soakTest(data, scenario = 'soakTest') {
    loadTest(data, scenario);
}

function getScenarioDurationByName(name) {
    switch (name) {
        case 'smokeTest':
            return smokeDuration;
        case 'loadTest':
            return loadDuration;
        case 'stressTest':
            return stressDuration;
        case 'spikeTest':
            return spikeDuration;
        default:
            return null;
    }
}

function getScenarioErrorRateByName(name) {
    switch (name) {
        case 'smokeTest':
            return smokeErrors;
        case 'loadTest':
            return loadErrors;
        case 'stressTest':
            return stressErrors;
        case 'spikeTest':
            return spikeErrors;
        default:
            return null;
    }
}

// ============================================================================
// PUBLIC ENDPOINT TESTS (web.php)
// ============================================================================

function testHome(data, scenario) {
    const res = http.get(`${BASE_URL}/`, {
        tags: { endpoint: 'home', db: data.databaseType },
    });

    const success = recordMetrics(res, homeTrend, homeErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Home - Status 200': (r) => r.status === 200,
        'Home - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testProductsSearch(data, scenario) {
    const searchTerms = ['ita', 'con', 'minu', 'non', 'qui'];
    const term = searchTerms[randomIntBetween(0, searchTerms.length - 1)];

    const res = http.get(`${BASE_URL}/products/search?q=${encodeURIComponent(term)}`, {
        tags: { endpoint: 'products_search', db: data.databaseType },
    });

    const success = recordMetrics(res, productsSearchTrend, productsSearchErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Products Search - Status 200': (r) => r.status === 200,
        'Products Search - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testProductDetails(data, scenario) {
    const productId = data.sampleProductId;

    const res = http.get(`${BASE_URL}/products/${productId}`, {
        tags: { endpoint: 'product_details', db: data.databaseType },
    });

    const success = recordMetrics(res, productDetailsTrend, productDetailsErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Product Details - Status 200': (r) => r.status === 200,
        'Product Details - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

// ============================================================================
// CART ENDPOINT TESTS (web.php)
// ============================================================================

function testCartSync(data, scenario) {
    const productId = data.sampleProductId;

    const res = http.post(`${BASE_URL}/api/cart`, JSON.stringify({
        items: [
            {
                product_id: productId,
                quantity: randomIntBetween(1, 3),
            }
        ]
    }), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'cart_sync', db: data.databaseType },
    });

    const success = recordMetrics(res, cartSyncTrend, cartSyncErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Cart Sync - Status 200/201': (r) => r.status === 200 || r.status === 201,
        'Cart Sync - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

// ============================================================================
// CHECKOUT ENDPOINT TESTS (web.php)
// ============================================================================

function testCheckoutAddresses(data, scenario) {
    const res = http.get(`${BASE_URL}/checkout/addresses`, {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'checkout_addresses', db: data.databaseType },
    });

    const success = recordMetrics(res, checkoutAddressesTrend, checkoutAddressesErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Checkout Addresses - Status 200': (r) => r.status === 200,
        'Checkout Addresses - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

function testCheckoutAddressesCreate(data, scenario) {
    const addressData = {
        street: `Rua Test ${randomString(8)}`,
        number: String(randomIntBetween(1, 9999)),
        complement: `Apt ${randomIntBetween(1, 100)}`,
        district: 'Centro',
        city: 'São Paulo',
        state: 'SP',
        zip_code: `${randomIntBetween(10000, 99999)}-${randomIntBetween(100, 999)}`,
        is_default: false,
    };

    const res = http.post(`${BASE_URL}/checkout/addresses`, JSON.stringify(addressData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'checkout_addresses_create', db: data.databaseType },
    });

    const success = recordMetrics(res, checkoutAddressesCreateTrend, checkoutAddressesCreateErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Checkout Addresses Create - Status 200/201/302': (r) => r.status === 200 || r.status === 201 || r.status === 302,
        'Checkout Addresses Create - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testCheckoutPayment(data, scenario) {
    const res = http.get(`${BASE_URL}/checkout/payment`, {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'checkout_payment', db: data.databaseType },
    });

    const success = recordMetrics(res, checkoutPaymentTrend, checkoutPaymentErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Checkout Payment - Status 200': (r) => r.status === 200,
        'Checkout Payment - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

function testCheckoutSummary(data, scenario) {
    const res = http.get(`${BASE_URL}/checkout/summary`, {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'checkout_summary', db: data.databaseType },
    });

    const success = recordMetrics(res, checkoutSummaryTrend, checkoutSummaryErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Checkout Summary - Status 200': (r) => r.status === 200,
        'Checkout Summary - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testCheckoutFinalize(data, scenario) {
    // Note: This creates a real order, use cautiously in tests
    const orderData = {
        address_id: data.sampleAddressId,
        payment_method_id: data.samplePaymentMethodId,
    };

    const res = http.post(`${BASE_URL}/checkout/order`, JSON.stringify(orderData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'checkout_finalize', db: data.databaseType },
    });

    const success = recordMetrics(res, checkoutFinalizeTrend, checkoutFinalizeErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Checkout Finalize - Status 200/201/302': (r) => r.status === 200 || r.status === 201 || r.status === 302,
        'Checkout Finalize - Response time < 3s': (r) => r.timings.duration < 3000,
    });

    return success;
}

// ============================================================================
// PAYMENT METHODS ENDPOINT TESTS (web.php)
// ============================================================================

function testPaymentMethodCreditCard(data, scenario) {
    const paymentData = {
        type: 1,
        card_number: '4111111111111111',
        card_holder_name: 'Test User',
        expiration_month: '12',
        expiration_year: '2028',
        brand: 'VISA',
    };

    const res = http.post(`${BASE_URL}/api/payment-methods`, JSON.stringify(paymentData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'payment_methods_create', db: data.databaseType },
    });

    const success = recordMetrics(res, paymentMethodsCreateTrend, paymentMethodsCreateErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Payment Methods Create - Status 200/201/302': (r) => r.status === 200 || r.status === 201 || r.status === 302,
        'Payment Methods Create - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testPaymentMethodsBankTicket(data, scenario) {
    const res = http.post(`${BASE_URL}/payment-methods/bank-ticket`, JSON.stringify({}), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'payment_methods_bank_ticket', db: data.databaseType },
    });

    const success = recordMetrics(res, paymentMethodsBankTicketTrend, paymentMethodsBankTicketErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Payment Methods Bank Ticket - Status 200/201': (r) => r.status === 200 || r.status === 201,
        'Payment Methods Bank Ticket - Response time < 2s': (r) => r.timings.duration < 2000,
    });

    return success;
}

function testPaymentMethodsPix(data, scenario) {
    const res = http.post(`${BASE_URL}/payment-methods/pix`, JSON.stringify({}), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'payment_methods_pix', db: data.databaseType },
    });

    const success = recordMetrics(res, paymentMethodsPixTrend, paymentMethodsPixErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Payment Methods PIX - Status 200/201': (r) => r.status === 200 || r.status === 201,
        'Payment Methods PIX - Response time < 2s': (r) => r.timings.duration < 2000,
    });

    return success;
}

// ============================================================================
// USER ORDERS ENDPOINT TESTS (web.php)
// ============================================================================

function testUserOrders(data, scenario) {
    const res = http.get(`${BASE_URL}/api/orders`, {
        headers: getAuthHeaders(data),
        tags: { endpoint: 'user_orders', db: data.databaseType },
    });

    const success = recordMetrics(res, userOrdersTrend, userOrdersErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'User Orders - Status 200': (r) => r.status === 200,
        'User Orders - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

// ============================================================================
// REVIEWS ENDPOINT TESTS (web.php)
// ============================================================================

function testReviewCreate(data, scenario) {
    const reviewData = {
        rating: randomIntBetween(1, 5),
        comment: `This is a performance test review. ${randomString(50)}`
    };

    const res = http.post(
        `${BASE_URL}/api/review/${data.sampleOrderItemId}`,
        JSON.stringify(reviewData),
        {
            headers: getAuthHeaders(data, true),
            tags: { endpoint: 'review_create', db: data.databaseType }
        }
    );

    const success = recordMetrics(
        res,
        reviewCreateTrend,
        reviewCreateErrors,
        getScenarioDurationByName(scenario),
        getScenarioErrorRateByName(scenario)
    );

    check(res, {
        'Review Create - Status 200/201/302': (r) =>
            r.status === 200 || r.status === 201 || r.status === 302,
        'Review Create - Response time < 1.5s': (r) => r.timings.duration < 1500
    });

    return success;
}

function testReviewUpdate(data, reviewId, scenario) {
    if (!reviewId) return false;

    const reviewData = {
        rating: randomIntBetween(1, 5),
        comment: `This is an updated performance test review. ${randomString(50)}`,
    };

    const res = http.put(`${BASE_URL}/api/review/${reviewId}`, JSON.stringify(reviewData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'review_update', db: data.databaseType },
    });

    const success = recordMetrics(res, reviewUpdateTrend, reviewUpdateErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Review Update - Status 200/201/302': (r) => r.status === 200  || r.status == 201 || r.status === 302,
        'Review Update - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

// ============================================================================
// DASHBOARD ENDPOINT TESTS
// ============================================================================

function testDashboardOverview(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/dashboard/overview`, {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'dashboard_overview', db: data.databaseType },
    });

    let parsedBody = null;
    try {
        parsedBody = JSON.parse(res.body);
    } catch (e) {
        console.error('Failed to parse dashboard overview response:', e);
    }

    const success = recordMetrics(res, dashboardOverviewTrend, dashboardOverviewErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Dashboard Overview - Status 200': (r) => r.status === 200,
        'Dashboard Overview - Has totalOrders': () => {
            return parsedBody && parsedBody.hasOwnProperty('totalOrders');
        },
        'Dashboard Overview - Has totalRevenue': () => {
            return parsedBody && parsedBody.hasOwnProperty('totalRevenue');
        },
        'Dashboard Overview - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

function testDashboardOrdersByStatus(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/dashboard/orders-by-status`, {
        ...getHttpConfig(),
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'dashboard_orders_status', db: data.databaseType },
    });

    let parsedBody = null;
    try {
        parsedBody = JSON.parse(res.body);
    } catch (e) {
        console.error('Failed to parse dashboard orders response:', e);
    }

    const success = recordMetrics(res, dashboardOrdersStatusTrend, dashboardOrdersStatusErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Orders by Status - Status 200': (r) => r.status === 200,
        'Orders by Status - Returns array': () => {
            return Array.isArray(parsedBody);
        },
        'Orders by Status - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testDashboardTopProducts(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/dashboard/top-products`, {
        ...getHttpConfig(),
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'dashboard_top_products', db: data.databaseType },
    });

    let parsedBody = null;
    try {
        parsedBody = JSON.parse(res.body);
    } catch (e) {
        console.error('Failed to parse top products response:', e);
    }

    const success = recordMetrics(res, dashboardTopProductsTrend, dashboardTopProductsErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Top Products - Status 200': (r) => r.status === 200,
        'Top Products - Returns array': () => {
            return Array.isArray(parsedBody);
        },
        'Top Products - Max 5 items': () => {
            return Array.isArray(parsedBody) && parsedBody.length <= 5;
        },
        'Top Products - Response time < 2s': (r) => r.timings.duration < 2000,
    });

    return success;
}

function testDashboardLowStock(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/dashboard/low-stock-products`, {
        ...getHttpConfig(),
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'dashboard_low_stock', db: data.databaseType },
    });

    // Parse body BEFORE recordMetrics nullifies it
    let parsedBody = null;
    try {
        parsedBody = JSON.parse(res.body);
    } catch (e) {
        console.error('Failed to parse low stock response:', e);
    }

    const success = recordMetrics(res, dashboardLowStockTrend, dashboardLowStockErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Low Stock Products - Status 200': (r) => r.status === 200,
        'Low Stock Products - Returns array': () => {
            return Array.isArray(parsedBody);
        },
        'Low Stock Products - Response time < 1s': (r) => r.timings.duration < 1000,
    });

    return success;
}

function testDashboardTopCustomers(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/dashboard/top-customers`, {
        ...getHttpConfig(),
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'dashboard_top_customers', db: data.databaseType },
    });

    let parsedBody = null;
    try {
        parsedBody = JSON.parse(res.body);
    } catch (e) {
        console.error('Failed to parse top customers response:', e);
    }

    const success = recordMetrics(res, dashboardTopCustomersTrend, dashboardTopCustomersErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Top Customers - Status 200': (r) => r.status === 200,
        'Top Customers - Returns array': () => {
            return Array.isArray(parsedBody);
        },
        'Top Customers - Max 10 items': () => {
            return Array.isArray(parsedBody) && parsedBody.length <= 10;
        },
        'Top Customers - Response time < 2.5s': (r) => r.timings.duration < 2500,
    });

    return success;
}

// ============================================================================
// PRODUCTS ENDPOINT TESTS
// ============================================================================

function testProductsList(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/products`, {
        headers: getAuthHeaders(data),
        tags: { endpoint: 'products_list', db: data.databaseType },
    });

    const success = recordMetrics(res, productsListTrend, productsListErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Products List - Status 200': (r) => r.status === 200,
        'Products List - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testProductsListWithPagination(data, scenario) {
    const pages = [1, 2, 3];

    for (const page of pages) {
        const res = http.get(`${BASE_URL}/admin/products?page=${page}`, {
            headers: getAuthHeaders(data),
            tags: { endpoint: 'products_list', db: data.databaseType },
        });

        recordMetrics(res, productsListTrend, productsListErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

        check(res, {
            [`Products List Page ${page} - Status 200`]: (r) => r.status === 200,
        });

        sleep(0.3);
    }
}

function testProductsListWithSearch(data, scenario) {
    const searchTerms = ['test', 'fac', 'a'];

    for (const term of searchTerms) {
        const res = http.get(`${BASE_URL}/admin/products?search=${encodeURIComponent(term)}`, {
            headers: getAuthHeaders(data),
            tags: { endpoint: 'products_list', db: data.databaseType },
        });

        recordMetrics(res, productsListTrend, productsListErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

        check(res, {
            [`Products Search "${term}" - Status 200`]: (r) => r.status === 200,
        });

        sleep(0.3);
    }
}

function testProductCreate(data, scenario) {
    const productData = generateProductData(data);

    const res = http.post(`${BASE_URL}/admin/products`, JSON.stringify(productData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'products_create', db: data.databaseType },
    });

    const success = recordMetrics(res, productsCreateTrend, productsCreateErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Product Create - Status 200/302': (r) => r.status === 200 || r.status === 302,
        'Product Create - Response time < 2s': (r) => r.timings.duration < 2000,
    });

    return success;
}

function testProductUpdate(data, productId, scenario) {
    if (!productId) return false;

    const productCreate = http.get(`${BASE_URL}/admin/api/products/create`, {
        headers: getAuthHeaders(data),
    })

    const productCreateJson = JSON.parse(productCreate.body);

    const randomCategoryIndex = randomIntBetween(0, productCreateJson.categories.length - 1);
    const randomBrandIndex = randomIntBetween(0, productCreateJson.brands.length - 1);

    const updateData = {
        name: `Updated Product ${randomString(8)}`,
        description: `Updated description ${randomString(50)}`,
        price: parseFloat((Math.random() * 1000).toFixed(2)),
        stock: randomIntBetween(1, 100),
        category_id: productCreateJson.categories[randomCategoryIndex].id,
        brand_id: productCreateJson.brands[randomBrandIndex].id,
        active: true,
    };

    const res = http.put(`${BASE_URL}/admin/products/${productId}`, JSON.stringify(updateData), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'products_update', db: data.databaseType },
    });

    const success = recordMetrics(res, productsUpdateTrend, productsUpdateErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Product Update - Status 200/302': (r) => r.status === 200 || r.status === 302,
        'Product Update - Response time < 2s': (r) => r.timings.duration < 2000,
    });

    return success;
}

function testProductDelete(data, scenario) {
    const productId = getRandomProductId(data);
    if (!productId) return false;

    const res = http.del(`${BASE_URL}/admin/products/${productId}`, null, {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'products_delete', db: data.databaseType },
    });

    const success = recordMetrics(res, productsDeleteTrend, productsDeleteErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Product Delete - Status 200/302': (r) => r.status === 200 || r.status === 302,
        'Product Delete - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function getRandomProductId(data) {
    const res = http.get(`${BASE_URL}/admin/api/products`, {
        headers: getAuthHeaders(data),
        tags: { endpoint: 'products_list', db: data.databaseType },
    });

    if (res.status === 200) {
        try {
            const body = JSON.parse(res.body);
            if (body.props?.products?.data && body.props.products.data.length > 0) {
                const randomIndex = randomIntBetween(0, body.props.products.data.length - 1);
                return body.props.products.data[randomIndex].id;
            }
        } catch {
            return null;
        }
    }

    return null;
}

// ============================================================================
// ORDERS ENDPOINT TESTS
// ============================================================================

function testOrdersList(data, scenario) {
    const res = http.get(`${BASE_URL}/admin/orders`, {
        headers: getAuthHeaders(data),
        tags: { endpoint: 'orders_list', db: data.databaseType },
    });

    const success = recordMetrics(res, ordersListTrend, ordersListErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Orders List - Status 200': (r) => r.status === 200,
        'Orders List - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

function testOrdersUpdateStatus(data, scenario) {
    const randomOrderIndex = randomIntBetween(0, data.orders.length - 1);
    const orderId = data.orders[randomOrderIndex]?.id ?? data.sampleOrderId;

    if (!orderId) return false;

    const statuses = ['pending', 'processing_payment', 'paid', 'processing_order', 'shipped', 'delivered'];
    const newStatus = statuses[randomIntBetween(0, statuses.length - 1)];

    const res = http.put(`${BASE_URL}/admin/orders/${orderId}/status`, JSON.stringify({
        status: newStatus,
    }), {
        headers: getAuthHeaders(data, true),
        tags: { endpoint: 'orders_update_status', db: data.databaseType },
    });

    const success = recordMetrics(res, ordersUpdateStatusTrend, ordersUpdateStatusErrors, getScenarioDurationByName(scenario), getScenarioErrorRateByName(scenario));

    check(res, {
        'Order Status Update - Status 200/302': (r) => r.status === 200 || r.status === 302,
        'Order Status Update - Response time < 1.5s': (r) => r.timings.duration < 1500,
    });

    return success;
}

// ============================================================================
// DEFAULT FUNCTION (for simple runs)
// ============================================================================

export default function (data) {
    loadTest(data);
}

// ============================================================================
// CUSTOM SUMMARY HANDLER
// ============================================================================

export function handleSummary(data) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const dbType = DATABASE_TYPE;

    // Helper function to extract stats from metrics
    function getMetricStats(metric) {
        if (!metric?.values) return null;
        return {
            avg: metric.values.avg?.toFixed(2),
            min: metric.values.min?.toFixed(2),
            max: metric.values.max?.toFixed(2),
            p50: metric.values['p(50)']?.toFixed(2),
            p90: metric.values['p(90)']?.toFixed(2),
            p95: metric.values['p(95)']?.toFixed(2),
            p99: metric.values['p(99)']?.toFixed(2),
            count: metric.values.count,
        };
    }

    // Alias for backward compatibility
    const getEndpointStats = getMetricStats;

    // Create a detailed summary object
    const summary = {
        timestamp: new Date().toISOString(),
        database: dbType,
        configuration: {
            baseUrl: BASE_URL,
            scenarios: Object.keys(options.scenarios),
        },
        overview: {
            totalRequests: data.metrics.total_requests?.values?.count || 0,
            successfulRequests: data.metrics.successful_requests?.values?.count || 0,
            failedRequests: data.metrics.failed_requests?.values?.count || 0,
            errorRate: data.metrics.http_req_failed?.values?.rate || 0,
        },
        responseTimesMs: {
            overall: {
                avg: data.metrics.http_req_duration?.values?.avg?.toFixed(2),
                min: data.metrics.http_req_duration?.values?.min?.toFixed(2),
                max: data.metrics.http_req_duration?.values?.max?.toFixed(2),
                p50: data.metrics.http_req_duration?.values?.['p(50)']?.toFixed(2),
                p90: data.metrics.http_req_duration?.values?.['p(90)']?.toFixed(2),
                p95: data.metrics.http_req_duration?.values?.['p(95)']?.toFixed(2),
                p99: data.metrics.http_req_duration?.values?.['p(99)']?.toFixed(2),
            },
            byScenario: {
                smoke: getMetricStats(data.metrics.smoke_test_duration),
                load: getMetricStats(data.metrics.load_test_duration),
                stress: getMetricStats(data.metrics.stress_test_duration),
                spike: getMetricStats(data.metrics.spike_test_duration),
            },
            byEndpoint: {
                dashboardOverview: getEndpointStats(data.metrics.dashboard_overview_duration),
                dashboardOrdersStatus: getEndpointStats(data.metrics.dashboard_orders_status_duration),
                dashboardTopProducts: getEndpointStats(data.metrics.dashboard_top_products_duration),
                dashboardLowStock: getEndpointStats(data.metrics.dashboard_low_stock_duration),
                dashboardTopCustomers: getEndpointStats(data.metrics.dashboard_top_customers_duration),
                productsList: getEndpointStats(data.metrics.products_list_duration),
                productsCreate: getEndpointStats(data.metrics.products_create_duration),
                productsUpdate: getEndpointStats(data.metrics.products_update_duration),
                productsDelete: getEndpointStats(data.metrics.products_delete_duration),
                ordersList: getEndpointStats(data.metrics.orders_list_duration),
                ordersUpdateStatus: getEndpointStats(data.metrics.orders_update_status_duration),
                reviewCreate: getEndpointStats(data.metrics.review_create_duration),
                reviewUpdate: getEndpointStats(data.metrics.review_update_duration),
                home: getEndpointStats(data.metrics.home_duration),
                productsSearch: getEndpointStats(data.metrics.products_search_duration),
                productDetails: getEndpointStats(data.metrics.product_details_duration),
                cartSync: getEndpointStats(data.metrics.cart_sync_duration),
                checkoutAddresses: getEndpointStats(data.metrics.checkout_addresses_duration),
                checkoutPayment: getEndpointStats(data.metrics.checkout_payment_duration),
                checkoutSummary: getEndpointStats(data.metrics.checkout_summary_duration),
                checkoutFinalize: getEndpointStats(data.metrics.checkout_finalize_duration),
                paymentMethodsCreate: getEndpointStats(data.metrics.payment_methods_create_duration),
                paymentMethodsBankTicket: getEndpointStats(data.metrics.payment_methods_bank_ticket_duration),
                paymentMethodsPix: getEndpointStats(data.metrics.payment_methods_pix_duration),
                userOrders: getEndpointStats(data.metrics.user_orders_duration),
            },
        },
        errorRates: {
            dashboardOverview: data.metrics.dashboard_overview_errors?.values?.rate?.toFixed(4),
            dashboardOrdersStatus: data.metrics.dashboard_orders_status_errors?.values?.rate?.toFixed(4),
            dashboardTopProducts: data.metrics.dashboard_top_products_errors?.values?.rate?.toFixed(4),
            dashboardLowStock: data.metrics.dashboard_low_stock_errors?.values?.rate?.toFixed(4),
            dashboardTopCustomers: data.metrics.dashboard_top_customers_errors?.values?.rate?.toFixed(4),
            productsList: data.metrics.products_list_errors?.values?.rate?.toFixed(4),
            productsCreate: data.metrics.products_create_errors?.values?.rate?.toFixed(4),
            productsUpdate: data.metrics.products_update_errors?.values?.rate?.toFixed(4),
            productsDelete: data.metrics.products_delete_errors?.values?.rate?.toFixed(4),
            ordersList: data.metrics.orders_list_errors?.values?.rate?.toFixed(4),
            ordersUpdateStatus: data.metrics.orders_update_status_errors?.values?.rate?.toFixed(4),
            reviewCreate: data.metrics.review_create_errors?.values?.rate?.toFixed(4),
            reviewUpdate: data.metrics.review_update_errors?.values?.rate?.toFixed(4),
            home: data.metrics.home_errors?.values?.rate?.toFixed(4),
            productsSearch: data.metrics.products_search_errors?.values?.rate?.toFixed(4),
            productDetails: data.metrics.product_details_errors?.values?.rate?.toFixed(4),
            cartSync: data.metrics.cart_sync_errors?.values?.rate?.toFixed(4),
            checkoutAddresses: data.metrics.checkout_addresses_errors?.values?.rate?.toFixed(4),
            checkoutPayment: data.metrics.checkout_payment_errors?.values?.rate?.toFixed(4),
            checkoutSummary: data.metrics.checkout_summary_errors?.values?.rate?.toFixed(4),
            checkoutFinalize: data.metrics.checkout_finalize_errors?.values?.rate?.toFixed(4),
            paymentMethodsCreate: data.metrics.payment_methods_create_errors?.values?.rate?.toFixed(4),
            paymentMethodsBankTicket: data.metrics.payment_methods_bank_ticket_errors?.values?.rate?.toFixed(4),
            paymentMethodsPix: data.metrics.payment_methods_pix_errors?.values?.rate?.toFixed(4),
            userOrders: data.metrics.user_orders_errors?.values?.rate?.toFixed(4),
            byScenario: {
                smoke: data.metrics.smoke_test_errors?.values?.rate?.toFixed(4),
                load: data.metrics.load_test_errors?.values?.rate?.toFixed(4),
                stress: data.metrics.stress_test_errors?.values?.rate?.toFixed(4),
                spike: data.metrics.spike_test_errors?.values?.rate?.toFixed(4),
            },
        },
        thresholds: data.thresholds,
    };

    // Generate text report
    const textReport = generateTextReport(summary);

    return {
        'stdout': textReport,
        [`${RESULTS_DIR}/${dbType}-results-${timestamp}.json`]: JSON.stringify(summary, null, 2),
        [`${RESULTS_DIR}/${dbType}-full-${timestamp}.json`]: JSON.stringify(data, null, 2),
    };
}

function generateTextReport(summary) {
    let report = `
╔══════════════════════════════════════════════════════════════════════════════╗
║                    K6 PERFORMANCE TEST RESULTS                               ║
║                    Database: ${summary.database.toUpperCase().padEnd(49)}    ║
║                    Time: ${summary.timestamp.padEnd(53)}                     ║
╚══════════════════════════════════════════════════════════════════════════════╝

┌──────────────────────────────────────────────────────────────────────────────┐
│ OVERVIEW                                                                     │
├──────────────────────────────────────────────────────────────────────────────┤
│ Total Requests:      ${String(summary.overview.totalRequests).padEnd(56)}│
│ Successful Requests: ${String(summary.overview.successfulRequests).padEnd(56)}│
│ Failed Requests:     ${String(summary.overview.failedRequests).padEnd(56)}│
│ Error Rate:          ${((summary.overview.errorRate || 0) * 100).toFixed(2)}%${' '.repeat(52)}│
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ RESPONSE TIMES (ms) - Overall                                                │
├──────────────────────────────────────────────────────────────────────────────┤
│ Average: ${String(summary.responseTimesMs.overall.avg || 'N/A').padEnd(12)} Min: ${String(summary.responseTimesMs.overall.min || 'N/A').padEnd(12)} Max: ${String(summary.responseTimesMs.overall.max || 'N/A').padEnd(21)}│
│ P50: ${String(summary.responseTimesMs.overall.p50 || 'N/A').padEnd(15)} P90: ${String(summary.responseTimesMs.overall.p90 || 'N/A').padEnd(15)} P95: ${String(summary.responseTimesMs.overall.p95 || 'N/A').padEnd(18)}│
│ P99: ${String(summary.responseTimesMs.overall.p99 || 'N/A').padEnd(69)}│
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ RESPONSE TIMES (ms) - By Scenario                                            │
├────────────────┬──────────┬──────────┬──────────┬──────────┬─────────────────┤
│ Scenario       │ Avg (ms) │ P95 (ms) │ P99 (ms) │ Count    │ Error Rate      │
├────────────────┼──────────┼──────────┼──────────┼──────────┼─────────────────┤`;

    // Add scenario rows
    const scenarios = ['smoke', 'load', 'stress', 'spike'];
    for (const scenario of scenarios) {
        const scenarioStats = summary.responseTimesMs.byScenario[scenario];
        const scenarioErrors = summary.errorRates.byScenario[scenario];
        
        if (scenarioStats) {
            report += `
│ ${scenario.padEnd(14)} │ ${String(scenarioStats.avg || 'N/A').padStart(8)} │ ${String(scenarioStats.p95 || 'N/A').padStart(8)} │ ${String(scenarioStats.p99 || 'N/A').padStart(8)} │ ${String(scenarioStats.count || 0).padStart(8)} │ ${String((parseFloat(scenarioErrors || 0) * 100).toFixed(2) + '%').padStart(15)} │`;
        }
    }

    report += `
└────────────────┴──────────┴──────────┴──────────┴──────────┴─────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ ENDPOINT PERFORMANCE BREAKDOWN                                               │
├───────────────────────────────┬──────────┬──────────┬──────────┬─────────────┤
│ Endpoint                      │ Avg (ms) │ P95 (ms) │ P99 (ms) │ Error Rate  │
├───────────────────────────────┼──────────┼──────────┼──────────┼─────────────┤
`;

    const endpoints = [
        { name: 'Dashboard Overview', key: 'dashboardOverview' },
        { name: 'Dashboard Orders Status', key: 'dashboardOrdersStatus' },
        { name: 'Dashboard Top Products', key: 'dashboardTopProducts' },
        { name: 'Dashboard Low Stock', key: 'dashboardLowStock' },
        { name: 'Dashboard Top Customers', key: 'dashboardTopCustomers' },
        { name: 'Products List', key: 'productsList' },
        { name: 'Products Create', key: 'productsCreate' },
        { name: 'Products Update', key: 'productsUpdate' },
        { name: 'Products Delete', key: 'productsDelete' },
        { name: 'Orders List', key: 'ordersList' },
        { name: 'Orders Update Status', key: 'ordersUpdateStatus' },
        { name: 'Review Create', key: 'reviewCreate' },
        { name: 'Review Update', key: 'reviewUpdate' },
        { name: 'Home', key: 'home' },
        { name: 'Products Search', key: 'productsSearch' },
        { name: 'Product Details', key: 'productDetails' },
        { name: 'Cart Sync', key: 'cartSync' },
        { name: 'Checkout Addresses', key: 'checkoutAddresses' },
        { name: 'Checkout Payment', key: 'checkoutPayment' },
        { name: 'Checkout Summary', key: 'checkoutSummary' },
        { name: 'Checkout Finalize', key: 'checkoutFinalize' },
        { name: 'Payment Methods Create', key: 'paymentMethodsCreate' },
        { name: 'Payment Methods Bank Ticket', key: 'paymentMethodsBankTicket' },
        { name: 'Payment Methods PIX', key: 'paymentMethodsPix' },
        { name: 'User Orders', key: 'userOrders' },
    ];

    for (const endpoint of endpoints) {
        const stats = summary.responseTimesMs.byEndpoint[endpoint.key];
        const errorRate = summary.errorRates[endpoint.key];

        if (stats) {
            report += `│ ${endpoint.name.padEnd(29)} │ ${String(stats.avg || 'N/A').padStart(8)} │ ${String(stats.p95 || 'N/A').padStart(8)} │ ${String(stats.p99 || 'N/A').padStart(8)} │ ${String((parseFloat(errorRate || 0) * 100).toFixed(2) + '%').padStart(11)} │\n`;
        }
    }

    report += `└───────────────────────────────┴──────────┴──────────┴──────────┴─────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ THRESHOLD RESULTS                                                            │
├──────────────────────────────────────────────────────────────────────────────┤
`;

    for (const [threshold, result] of Object.entries(summary.thresholds || {})) {
        const status = result.ok ? '✓ PASS' : '✗ FAIL';
        report += `│ ${status} │ ${threshold.substring(0, 68).padEnd(68)}│\n`;
    }

    report += `└──────────────────────────────────────────────────────────────────────────────┘
`;

    return report;
}
