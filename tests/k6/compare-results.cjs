/**
 * K6 Database Comparison Analysis Script
 * 
 * This script compares the results from PostgreSQL and MongoDB performance tests
 * and generates a detailed comparative analysis report.
 * 
 * Usage:
 *   node tests/k6/compare-results.js results/postgresql-results.json results/mongodb-results.json
 */

const { REFUSED } = require('dns');
const fs = require('fs');
const path = require('path');

// Get file paths from command line arguments
const args = process.argv.slice(2);

if (args.length < 2) {
    console.log('Usage: node compare-results.js <postgresql-results.json> <mongodb-results.json>');
    console.log('Example: node compare-results.js results/postgresql-results.json results/mongodb-results.json');
    process.exit(1);
}

const postgresFile = args[0];
const mongodbFile = args[1];

// Load results
let postgresResults, mongodbResults;

try {
    postgresResults = JSON.parse(fs.readFileSync(postgresFile, 'utf8'));
    mongodbResults = JSON.parse(fs.readFileSync(mongodbFile, 'utf8'));
} catch (error) {
    console.error('Error loading result files:', error.message);
    process.exit(1);
}

// Generate comparison report
function generateComparison() {
    const report = {
        generatedAt: new Date().toISOString(),
        testConfiguration: {
            postgresql: {
                timestamp: postgresResults.timestamp,
                baseUrl: postgresResults.configuration?.baseUrl,
            },
            mongodb: {
                timestamp: mongodbResults.timestamp,
                baseUrl: mongodbResults.configuration?.baseUrl,
            },
        },
        overallComparison: compareOverall(),
        endpointComparison: compareEndpoints(),
        recommendations: generateRecommendations(),
        overallByScenario: compareOverallByScenario(),
    };

    return report;
}

function compareOverallByScenario() {
    const pgScenarios = postgresResults.responseTimesMs?.byScenario;
    const mongoScenarios = mongodbResults.responseTimesMs?.byScenario;

    const comparison = {};

    for (const scenario in pgScenarios) {
        const pgStats = pgScenarios[scenario];
        const mongoStats = mongoScenarios[scenario];

        if (!pgStats && !mongoStats) continue;

        comparison[scenario] = {
            postgresql: {
                avgMs: pgStats?.avg ? parseFloat(pgStats.avg) : null,
                p90Ms: pgStats?.p90 ? parseFloat(pgStats.p90) : null,
                p95Ms: pgStats?.p95 ? parseFloat(pgStats.p95) : null,
                minMs: pgStats?.min ? parseFloat(pgStats.min) : null,
                maxMs: pgStats?.max ? parseFloat(pgStats.max) : null,
            },
            mongodb: {
                avgMs: mongoStats?.avg ? parseFloat(mongoStats.avg) : null,
                p90Ms: mongoStats?.p90 ? parseFloat(mongoStats.p90) : null,
                p95Ms: mongoStats?.p95 ? parseFloat(mongoStats.p95) : null,
                minMs: mongoStats?.min ? parseFloat(mongoStats.min) : null,
                maxMs: mongoStats?.max ? parseFloat(mongoStats.max) : null,
            },
        };
    }

    return comparison;
}

function compareOverall() {
    const pg = postgresResults.overview;
    const mongo = mongodbResults.overview;
    const pgTimes = postgresResults.responseTimesMs?.overall || {};
    const mongoTimes = mongodbResults.responseTimesMs?.overall || {};

    return {
        totalRequests: {
            postgresql: pg?.totalRequests || 0,
            mongodb: mongo?.totalRequests || 0,
        },
        successRate: {
            postgresql: pg?.totalRequests ? ((pg.successfulRequests / pg.totalRequests) * 100).toFixed(2) + '%' : 'N/A',
            mongodb: mongo?.totalRequests ? ((mongo.successfulRequests / mongo.totalRequests) * 100).toFixed(2) + '%' : 'N/A',
        },
        errorRate: {
            postgresql: ((pg?.errorRate || 0) * 100).toFixed(2) + '%',
            mongodb: ((mongo?.errorRate || 0) * 100).toFixed(2) + '%',
            winner: (pg?.errorRate || 0) <= (mongo?.errorRate || 0) ? 'PostgreSQL' : 'MongoDB',
        },
        avgResponseTime: {
            postgresql: pgTimes.avg ? parseFloat(pgTimes.avg) : null,
            mongodb: mongoTimes.avg ? parseFloat(mongoTimes.avg) : null,
            difference: calculateDifference(pgTimes.avg, mongoTimes.avg),
            winner: determineWinner(pgTimes.avg, mongoTimes.avg, 'lower'),
        },
        p95ResponseTime: {
            postgresql: pgTimes.p95 ? parseFloat(pgTimes.p95) : null,
            mongodb: mongoTimes.p95 ? parseFloat(mongoTimes.p95) : null,
            difference: calculateDifference(pgTimes.p95, mongoTimes.p95),
            winner: determineWinner(pgTimes.p95, mongoTimes.p95, 'lower'),
        },
        p99ResponseTime: {
            postgresql: pgTimes.p99 ? parseFloat(pgTimes.p99) : null,
            mongodb: mongoTimes.p99 ? parseFloat(mongoTimes.p99) : null,
            difference: calculateDifference(pgTimes.p99, mongoTimes.p99),
            winner: determineWinner(pgTimes.p99, mongoTimes.p99, 'lower'),
        },
    };
}

function compareEndpoints() {
    const endpoints = [
        { name: 'Dashboard Overview', key: 'dashboardOverview', type: 'read', complexity: 'simple' },
        { name: 'Dashboard Orders Status', key: 'dashboardOrdersStatus', type: 'aggregation', complexity: 'medium' },
        { name: 'Dashboard Top Products', key: 'dashboardTopProducts', type: 'aggregation', complexity: 'complex' },
        { name: 'Dashboard Low Stock', key: 'dashboardLowStock', type: 'read', complexity: 'simple' },
        { name: 'Dashboard Top Customers', key: 'dashboardTopCustomers', type: 'aggregation', complexity: 'complex' },
        { name: 'Products List', key: 'productsList', type: 'read', complexity: 'simple' },
        { name: 'Products Create', key: 'productsCreate', type: 'write', complexity: 'medium' },
        { name: 'Products Update', key: 'productsUpdate', type: 'write', complexity: 'medium' },
        { name: 'Products Delete', key: 'productsDelete', type: 'write', complexity: 'simple' },
        { name: 'Orders List', key: 'ordersList', type: 'read', complexity: 'medium' },
        { name: 'Orders Update Status', key: 'ordersUpdateStatus', type: 'write', complexity: 'simple' },
        { name: 'Review Create', key: 'reviewCreate', type: 'write', complexity: 'simple' },
        { name: 'Review Update', key: 'reviewUpdate', type: 'write', complexity: 'simple' },
        { name: 'Home', key: 'home', type: 'aggregation', complexity: 'complex' },
        { name: 'Products Search', key: 'productsSearch', type: 'read', complexity: 'medium' },
        { name: 'Product Details', key: 'productDetails', type: 'aggregation', complexity: 'medium' },
        { name: 'Cart Sync', key: 'cartSync', type: 'write', complexity: 'medium' },
        { name: 'Checkout Addresses', key: 'checkoutAddresses', type: 'write', complexity: 'medium' },
        { name: 'Checkout Payment', key: 'checkoutPayment', type: 'write', complexity: 'medium' },
        { name: 'Checkout Summary', key: 'checkoutSummary', type: 'read', complexity: 'medium' },
        { name: 'Checkout Finalize', key: 'checkoutFinalize', type: 'write', complexity: 'medium' },
        { name: 'Payment Methods Create', key: 'paymentMethodsCreate', type: 'write', complexity: 'medium' },
        { name: 'Payment Methods Bank Ticket', key: 'paymentMethodsBankTicket', type: 'write', complexity: 'medium' },
        { name: 'Payment Methods PIX', key: 'paymentMethodsPix', type: 'write', complexity: 'medium' },
        { name: 'User Orders', key: 'userOrders', type: 'read', complexity: 'medium' },
    ];

    const comparison = [];

    for (const endpoint of endpoints) {
        const pgStats = postgresResults.responseTimesMs?.byEndpoint?.[endpoint.key];
        const mongoStats = mongodbResults.responseTimesMs?.byEndpoint?.[endpoint.key];
        const pgError = postgresResults.errorRates?.[endpoint.key];
        const mongoError = mongodbResults.errorRates?.[endpoint.key];

        if (!pgStats && !mongoStats) continue;

        comparison.push({
            endpoint: endpoint.name,
            operationType: endpoint.type,
            complexity: endpoint.complexity,
            postgresql: {
                avgMs: pgStats?.avg ? parseFloat(pgStats.avg) : null,
                p50Ms: pgStats?.p50 ? parseFloat(pgStats.p50) : null,
                p95Ms: pgStats?.p95 ? parseFloat(pgStats.p95) : null,
                p99Ms: pgStats?.p99 ? parseFloat(pgStats.p99) : null,
                minMs: pgStats?.min ? parseFloat(pgStats.min) : null,
                maxMs: pgStats?.max ? parseFloat(pgStats.max) : null,
                count: pgStats?.count || 0,
                errorRate: pgError ? parseFloat(pgError) : 0,
            },
            mongodb: {
                avgMs: mongoStats?.avg ? parseFloat(mongoStats.avg) : null,
                p50Ms: mongoStats?.p50 ? parseFloat(mongoStats.p50) : null,
                p95Ms: mongoStats?.p95 ? parseFloat(mongoStats.p95) : null,
                p99Ms: mongoStats?.p99 ? parseFloat(mongoStats.p99) : null,
                minMs: mongoStats?.min ? parseFloat(mongoStats.min) : null,
                maxMs: mongoStats?.max ? parseFloat(mongoStats.max) : null,
                count: mongoStats?.count || 0,
                errorRate: mongoError ? parseFloat(mongoError) : 0,
            },
            analysis: {
                avgDifferenceMs: calculateDifference(pgStats?.avg, mongoStats?.avg),
                avgDifferencePercent: calculatePercentDifference(pgStats?.avg, mongoStats?.avg),
                p95DifferenceMs: calculateDifference(pgStats?.p95, mongoStats?.p95),
                p95DifferencePercent: calculatePercentDifference(pgStats?.p95, mongoStats?.p95),
                winner: determineWinner(pgStats?.avg, mongoStats?.avg, 'lower'),
                performanceRatio: calculateRatio(pgStats?.avg, mongoStats?.avg),
            },
        });
    }

    return comparison;
}

function generateRecommendations() {
    const recommendations = [];
    const endpointComparison = compareEndpoints();

    // Analyze patterns
    let pgWins = 0;
    let mongoWins = 0;
    let readPgTotal = 0, readMongoTotal = 0, readCount = 0;
    let writePgTotal = 0, writeMongoTotal = 0, writeCount = 0;
    let aggregationPgTotal = 0, aggregationMongoTotal = 0, aggregationCount = 0;

    for (const endpoint of endpointComparison) {
        if (endpoint.analysis.winner === 'PostgreSQL') pgWins++;
        if (endpoint.analysis.winner === 'MongoDB') mongoWins++;

        if (endpoint.operationType === 'read' && endpoint.postgresql.avgMs && endpoint.mongodb.avgMs) {
            readPgTotal += endpoint.postgresql.avgMs;
            readMongoTotal += endpoint.mongodb.avgMs;
            readCount++;
        }
        if (endpoint.operationType === 'write' && endpoint.postgresql.avgMs && endpoint.mongodb.avgMs) {
            writePgTotal += endpoint.postgresql.avgMs;
            writeMongoTotal += endpoint.mongodb.avgMs;
            writeCount++;
        }
        if (endpoint.operationType === 'aggregation' && endpoint.postgresql.avgMs && endpoint.mongodb.avgMs) {
            aggregationPgTotal += endpoint.postgresql.avgMs;
            aggregationMongoTotal += endpoint.mongodb.avgMs;
            aggregationCount++;
        }
    }

    // Overall winner
    if (pgWins > mongoWins) {
        recommendations.push({
            category: 'Overall Performance',
            finding: `PostgreSQL performed better in ${pgWins} out of ${pgWins + mongoWins} endpoints.`,
            recommendation: 'PostgreSQL may be the better choice for this workload profile.',
        });
    } else if (mongoWins > pgWins) {
        recommendations.push({
            category: 'Overall Performance',
            finding: `MongoDB performed better in ${mongoWins} out of ${pgWins + mongoWins} endpoints.`,
            recommendation: 'MongoDB may be the better choice for this workload profile.',
        });
    } else {
        recommendations.push({
            category: 'Overall Performance',
            finding: 'Both databases performed similarly across endpoints.',
            recommendation: 'Consider other factors like data consistency requirements, scaling needs, and team expertise.',
        });
    }

    // Read operations analysis
    if (readCount > 0) {
        const readPgAvg = readPgTotal / readCount;
        const readMongoAvg = readMongoTotal / readCount;
        recommendations.push({
            category: 'Read Operations',
            finding: `PostgreSQL avg: ${readPgAvg.toFixed(2)}ms, MongoDB avg: ${readMongoAvg.toFixed(2)}ms`,
            recommendation: readPgAvg < readMongoAvg
                ? 'PostgreSQL shows better read performance for simple queries.'
                : 'MongoDB shows better read performance for simple queries.',
        });
    }

    // Write operations analysis
    if (writeCount > 0) {
        const writePgAvg = writePgTotal / writeCount;
        const writeMongoAvg = writeMongoTotal / writeCount;
        recommendations.push({
            category: 'Write Operations',
            finding: `PostgreSQL avg: ${writePgAvg.toFixed(2)}ms, MongoDB avg: ${writeMongoAvg.toFixed(2)}ms`,
            recommendation: writePgAvg < writeMongoAvg
                ? 'PostgreSQL shows better write performance.'
                : 'MongoDB shows better write performance.',
        });
    }

    // Aggregation operations analysis
    if (aggregationCount > 0) {
        const aggPgAvg = aggregationPgTotal / aggregationCount;
        const aggMongoAvg = aggregationMongoTotal / aggregationCount;
        recommendations.push({
            category: 'Aggregation Operations',
            finding: `PostgreSQL avg: ${aggPgAvg.toFixed(2)}ms, MongoDB avg: ${aggMongoAvg.toFixed(2)}ms`,
            recommendation: aggPgAvg < aggMongoAvg
                ? 'PostgreSQL shows better aggregation/analytics performance.'
                : 'MongoDB aggregation pipeline shows better performance for complex queries.',
        });
    }

    return recommendations;
}

function calculateDifference(val1, val2) {
    if (!val1 || !val2) return null;
    return (parseFloat(val1) - parseFloat(val2)).toFixed(2);
}

function calculatePercentDifference(val1, val2) {
    if (!val1 || !val2) return null;
    const v1 = parseFloat(val1);
    const v2 = parseFloat(val2);
    const diff = ((v1 - v2) / v2 * 100).toFixed(2);
    return diff + '%';
}

function calculateRatio(val1, val2) {
    if (!val1 || !val2) return null;
    return (parseFloat(val1) / parseFloat(val2)).toFixed(2);
}

function determineWinner(val1, val2, preferLower = true) {
    if (!val1 && !val2) return 'Tie';
    if (!val1) return 'MongoDB';
    if (!val2) return 'PostgreSQL';

    const v1 = parseFloat(val1);
    const v2 = parseFloat(val2);

    if (v1 === v2) return 'Tie';

    if (preferLower) {
        return v1 < v2 ? 'PostgreSQL' : 'MongoDB';
    } else {
        return v1 > v2 ? 'PostgreSQL' : 'MongoDB';
    }
}

function generateTextReport(comparison) {
    let report = `
╔══════════════════════════════════════════════════════════════════════════════════════════════════╗
║                          DATABASE PERFORMANCE COMPARISON REPORT                                  ║
║                              PostgreSQL vs MongoDB                                               ║
║                          Generated: ${comparison.generatedAt.padEnd(55)}║
╚══════════════════════════════════════════════════════════════════════════════════════════════════╝

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TEST CONFIGURATION                                                                               │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ PostgreSQL Test: ${comparison.testConfiguration.postgresql.timestamp || 'N/A'}
│ MongoDB Test:    ${comparison.testConfiguration.mongodb.timestamp || 'N/A'}
└──────────────────────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ OVERALL COMPARISON                                                                               │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Metric                    │ PostgreSQL      │ MongoDB         │ Difference      │ Winner         │
├───────────────────────────┼─────────────────┼─────────────────┼─────────────────┼────────────────┤
`;

    const overall = comparison.overallComparison;

    report += formatRow('Total Requests', overall.totalRequests.postgresql, overall.totalRequests.mongodb, 'N/A', 'N/A');
    report += formatRow('Success Rate', overall.successRate.postgresql, overall.successRate.mongodb, 'N/A', 'N/A');
    report += formatRow('Error Rate', overall.errorRate.postgresql, overall.errorRate.mongodb, 'N/A', overall.errorRate.winner);
    report += formatRow('Avg Response (ms)', overall.avgResponseTime.postgresql, overall.avgResponseTime.mongodb, overall.avgResponseTime.difference, overall.avgResponseTime.winner);
    report += formatRow('P95 Response (ms)', overall.p95ResponseTime.postgresql, overall.p95ResponseTime.mongodb, overall.p95ResponseTime.difference, overall.p95ResponseTime.winner);
    report += formatRow('P99 Response (ms)', overall.p99ResponseTime.postgresql, overall.p99ResponseTime.mongodb, overall.p99ResponseTime.difference, overall.p99ResponseTime.winner);

    report += `└───────────────────────────┴─────────────────┴─────────────────┴─────────────────┴────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ OVERALL BY SCENARIO COMPARISON                                                                   │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Metric                    │ PostgreSQL      │ MongoDB         │ Difference      │ Winner         │
├───────────────────────────┼─────────────────┼─────────────────┼─────────────────┼────────────────┤

`;

    const byScenario = comparison.overallByScenario;
    for (const scenario in byScenario) {
        const stats = byScenario[scenario];
        report += formatRow(`Avg Response (ms) [${scenario}]`, stats.postgresql.avgMs, stats.mongodb.avgMs, calculateDifference(stats.postgresql.avgMs, stats.mongodb.avgMs), determineWinner(stats.postgresql.avgMs, stats.mongodb.avgMs, 'lower'));
        report += formatRow(`P90 Response (ms) [${scenario}]`, stats.postgresql.p90Ms, stats.mongodb.p90Ms, calculateDifference(stats.postgresql.p90Ms, stats.mongodb.p90Ms), determineWinner(stats.postgresql.p90Ms, stats.mongodb.p90Ms, 'lower'));
        report += formatRow(`P95 Response (ms) [${scenario}]`, stats.postgresql.p95Ms, stats.mongodb.p95Ms, calculateDifference(stats.postgresql.p95Ms, stats.mongodb.p95Ms), determineWinner(stats.postgresql.p95Ms, stats.mongodb.p95Ms, 'lower'));
        report += formatRow(`Min Response (ms) [${scenario}]`, stats.postgresql.minMs, stats.mongodb.minMs, calculateDifference(stats.postgresql.minMs, stats.mongodb.minMs), determineWinner(stats.postgresql.minMs, stats.mongodb.minMs, 'lower'));
        report += formatRow(`Max Response (ms) [${scenario}]`, stats.postgresql.maxMs, stats.mongodb.maxMs, calculateDifference(stats.postgresql.maxMs, stats.mongodb.maxMs), determineWinner(stats.postgresql.maxMs, stats.mongodb.maxMs, 'lower'));
    }

    report += `└───────────────────────────┴─────────────────┴─────────────────┴─────────────────┴────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ ENDPOINT-BY-ENDPOINT COMPARISON                                                                  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
`;

    for (const endpoint of comparison.endpointComparison) {
        report += `
│ 📊 ${endpoint.endpoint} (${endpoint.operationType}, ${endpoint.complexity})
│ ├── PostgreSQL: avg=${endpoint.postgresql.avgMs?.toFixed(2) || 'N/A'}ms, p95=${endpoint.postgresql.p95Ms?.toFixed(2) || 'N/A'}ms, errors=${(endpoint.postgresql.errorRate * 100).toFixed(2)}%
│ ├── MongoDB:    avg=${endpoint.mongodb.avgMs?.toFixed(2) || 'N/A'}ms, p95=${endpoint.mongodb.p95Ms?.toFixed(2) || 'N/A'}ms, errors=${(endpoint.mongodb.errorRate * 100).toFixed(2)}%
│ └── Winner: ${endpoint.analysis.winner} (${endpoint.analysis.avgDifferencePercent || 'N/A'} difference)
`;
    }

    report += `└──────────────────────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ RECOMMENDATIONS                                                                                  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
`;

    for (const rec of comparison.recommendations) {
        report += `│ 
│ 📌 ${rec.category}
│    Finding: ${rec.finding}
│    Recommendation: ${rec.recommendation}
`;
    }

    report += `│
└──────────────────────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ SUMMARY                                                                                          │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                                  │
│ This analysis compares PostgreSQL (relational database) with MongoDB (document database)         │
│ across various operation types:                                                                  │
│                                                                                                  │
│ • READ OPERATIONS: Simple data retrieval from single collections/tables                          │
│ • WRITE OPERATIONS: Insert, update, and delete operations                                        │
│ • AGGREGATION: Complex queries involving joins, grouping, and calculations                       │
│                                                                                                  │
│ Key Metrics Explained:                                                                           │
│ • Average Response Time: Mean time to complete requests                                          │
│ • P95/P99: 95th/99th percentile - worst-case performance for most requests                       │
│ • Error Rate: Percentage of failed requests                                                      │
│                                                                                                  │
│ For your thesis, consider discussing:                                                            │
│ 1. How database schema design affects performance (normalized vs denormalized)                   │
│ 2. Query optimization strategies for each database                                               │
│ 3. Scalability implications based on these results                                               │
│ 4. Use case suitability based on operation type performance                                      │
│                                                                                                  │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
`;

    return report;
}

function formatRow(metric, pg, mongo, diff, winner) {
    return `│ ${metric.padEnd(25)} │ ${String(pg || 'N/A').padEnd(15)} │ ${String(mongo || 'N/A').padEnd(15)} │ ${String(diff || 'N/A').padEnd(15)} │ ${String(winner || 'N/A').padEnd(14)} │\n`;
}

// Generate and output the comparison
const comparison = generateComparison();
const textReport = generateTextReport(comparison);

console.log(textReport);

// Save JSON report
const outputPath = path.join(path.dirname(postgresFile), `comparison-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
fs.writeFileSync(outputPath, JSON.stringify(comparison, null, 2));
console.log(`\n📁 JSON report saved to: ${outputPath}`);

// Save text report
const textOutputPath = outputPath.replace('.json', '.txt');
fs.writeFileSync(textOutputPath, textReport);
console.log(`📁 Text report saved to: ${textOutputPath}`);
