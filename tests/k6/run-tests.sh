#!/bin/bash

# ============================================================================
# K6 Performance Test Runner Script
# ============================================================================
# This script runs performance tests against PostgreSQL and MongoDB databases
# and generates comparison reports for your final year project.
# ============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RESULTS_DIR="${SCRIPT_DIR}/results"
K6_SCRIPT="${SCRIPT_DIR}/performance-test.js"
COMPARE_SCRIPT="${SCRIPT_DIR}/compare-results.js"

# Default values
BASE_URL="${BASE_URL:-http://localhost:8000}"
AUTH_EMAIL="${AUTH_EMAIL:-admin@example.com}"
AUTH_PASSWORD="${AUTH_PASSWORD:-password}"
TEST_SCENARIOS="${TEST_SCENARIOS:-smoke_test,load_test}"

# Create results directory
mkdir -p "${RESULTS_DIR}"

# Print banner
print_banner() {
    echo -e "${BLUE}"
    echo "╔══════════════════════════════════════════════════════════════════╗"
    echo "║           K6 Database Performance Test Runner                    ║"
    echo "║              PostgreSQL vs MongoDB Comparison                    ║"
    echo "╚══════════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
}

# Print usage
usage() {
    echo "Usage: $0 [OPTIONS] COMMAND"
    echo ""
    echo "Commands:"
    echo "  postgres    Run tests against PostgreSQL database"
    echo "  mongodb     Run tests against MongoDB database"
    echo "  both        Run tests against both databases sequentially"
    echo "  compare     Compare results from both databases"
    echo "  quick       Run quick smoke tests against both databases"
    echo "  full        Run full test suite against both databases"
    echo ""
    echo "Options:"
    echo "  -u, --url URL           Base URL (default: http://localhost:8000)"
    echo "  -e, --email EMAIL       Admin email (default: admin@example.com)"
    echo "  -p, --password PASS     Admin password (default: password)"
    echo "  -s, --scenarios LIST    Comma-separated scenarios to run"
    echo "  -h, --help              Show this help message"
    echo ""
    echo "Scenarios available:"
    echo "  smoke_test    Quick validation (30s)"
    echo "  load_test     Normal traffic simulation (9m)"
    echo "  stress_test   High load testing (12m)"
    echo "  spike_test    Sudden traffic surge (2.5m)"
    echo ""
    echo "Examples:"
    echo "  $0 postgres                    # Test PostgreSQL only"
    echo "  $0 mongodb                     # Test MongoDB only"
    echo "  $0 both                        # Test both databases"
    echo "  $0 -s smoke_test postgres      # Run smoke test on PostgreSQL"
    echo "  $0 quick                       # Quick smoke test on both DBs"
    echo "  $0 full                        # Full test suite on both DBs"
    echo "  $0 compare                     # Compare latest results"
}

# Parse arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -u|--url)
                BASE_URL="$2"
                shift 2
                ;;
            -e|--email)
                AUTH_EMAIL="$2"
                shift 2
                ;;
            -p|--password)
                AUTH_PASSWORD="$2"
                shift 2
                ;;
            -s|--scenarios)
                TEST_SCENARIOS="$2"
                shift 2
                ;;
            -h|--help)
                usage
                exit 0
                ;;
            postgres|mongodb|both|compare|quick|full)
                COMMAND="$1"
                shift
                ;;
            *)
                echo -e "${RED}Unknown option: $1${NC}"
                usage
                exit 1
                ;;
        esac
    done
}

# Check if k6 is installed
check_k6() {
    if ! command -v k6 &> /dev/null; then
        echo -e "${RED}Error: k6 is not installed.${NC}"
        echo ""
        echo "Install k6 using one of these methods:"
        echo ""
        echo "  # Ubuntu/Debian"
        echo "  sudo gpg -k"
        echo "  sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69"
        echo "  echo \"deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main\" | sudo tee /etc/apt/sources.list.d/k6.list"
        echo "  sudo apt-get update"
        echo "  sudo apt-get install k6"
        echo ""
        echo "  # macOS"
        echo "  brew install k6"
        echo ""
        echo "  # Docker"
        echo "  docker pull grafana/k6"
        echo ""
        exit 1
    fi
    echo -e "${GREEN}✓ k6 is installed: $(k6 version)${NC}"
}

# Run tests for a specific database
run_tests() {
    local db_type=$1
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local output_file="${RESULTS_DIR}/${db_type}-results-${timestamp}.json"
    
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}Running tests against ${db_type^^} database${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "Base URL:    ${BASE_URL}"
    echo -e "Auth Email:  ${AUTH_EMAIL}"
    echo -e "Scenarios:   ${TEST_SCENARIOS}"
    echo -e "Output:      ${output_file}"
    echo ""

    # Build scenario options if specified
    local scenario_opts=""
    if [ -n "${TEST_SCENARIOS}" ]; then
        # Convert comma-separated list to k6 scenario options
        IFS=',' read -ra SCENARIOS <<< "${TEST_SCENARIOS}"
        for scenario in "${SCENARIOS[@]}"; do
            scenario_opts="${scenario_opts} --env SCENARIO_${scenario}=true"
        done
    fi

    # Ensure we run from the script directory so relative paths resolve
    pushd "${SCRIPT_DIR}" >/dev/null

    # Run k6
    k6 run \
        --env BASE_URL="${BASE_URL}" \
        --env AUTH_EMAIL="${AUTH_EMAIL}" \
        --env AUTH_PASSWORD="${AUTH_PASSWORD}" \
        --env DB_TYPE="${db_type}" \
        --env RESULTS_DIR="${RESULTS_DIR}" \
        --out json="${output_file}" \
        ${scenario_opts} \
        "${K6_SCRIPT}"

    echo ""
    echo -e "${GREEN}✓ Tests completed for ${db_type^^}${NC}"
    echo -e "${GREEN}✓ Results saved to: ${output_file}${NC}"
    
    # Store latest result path
    echo "${output_file}" > "${RESULTS_DIR}/.latest_${db_type}"

    popd >/dev/null
}

# Compare results
compare_results() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}Comparing Database Performance Results${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""

    # Find latest results
    local pg_latest=""
    local mongo_latest=""

    if [ -f "${RESULTS_DIR}/.latest_postgresql" ]; then
        pg_latest=$(cat "${RESULTS_DIR}/.latest_postgresql")
    fi

    if [ -f "${RESULTS_DIR}/.latest_mongodb" ]; then
        mongo_latest=$(cat "${RESULTS_DIR}/.latest_mongodb")
    fi

    # If not found, look for most recent files
    if [ -z "$pg_latest" ] || [ ! -f "$pg_latest" ]; then
        pg_latest=$(ls -t "${RESULTS_DIR}"/postgresql-results-*.json 2>/dev/null | head -1)
    fi

    if [ -z "$mongo_latest" ] || [ ! -f "$mongo_latest" ]; then
        mongo_latest=$(ls -t "${RESULTS_DIR}"/mongodb-results-*.json 2>/dev/null | head -1)
    fi

    if [ -z "$pg_latest" ]; then
        echo -e "${RED}Error: No PostgreSQL results found.${NC}"
        echo "Run tests first: $0 postgres"
        exit 1
    fi

    if [ -z "$mongo_latest" ]; then
        echo -e "${RED}Error: No MongoDB results found.${NC}"
        echo "Run tests first: $0 mongodb"
        exit 1
    fi

    echo "PostgreSQL results: ${pg_latest}"
    echo "MongoDB results:    ${mongo_latest}"
    echo ""

    node "${COMPARE_SCRIPT}" "${pg_latest}" "${mongo_latest}"
}

# Main execution
main() {
    print_banner
    parse_args "$@"

    if [ -z "${COMMAND}" ]; then
        usage
        exit 1
    fi

    check_k6

    case ${COMMAND} in
        postgres)
            run_tests "postgresql"
            ;;
        mongodb)
            run_tests "mongodb"
            ;;
        both)
            run_tests "postgresql"
            echo ""
            echo -e "${YELLOW}Waiting 30 seconds before next test...${NC}"
            sleep 30
            run_tests "mongodb"
            compare_results
            ;;
        quick)
            TEST_SCENARIOS="smoke_test"
            run_tests "postgresql"
            sleep 10
            run_tests "mongodb"
            compare_results
            ;;
        full)
            TEST_SCENARIOS="smoke_test,load_test,stress_test,spike_test"
            run_tests "postgresql"
            echo ""
            echo -e "${YELLOW}Waiting 60 seconds before next test...${NC}"
            sleep 60
            run_tests "mongodb"
            compare_results
            ;;
        compare)
            compare_results
            ;;
        *)
            echo -e "${RED}Unknown command: ${COMMAND}${NC}"
            usage
            exit 1
            ;;
    esac

    echo ""
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}                    All operations complete!                ${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

main "$@"
