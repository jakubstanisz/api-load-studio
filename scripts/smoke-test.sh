#!/usr/bin/env bash
set -euo pipefail

api="${1:-http://localhost:3000}/api"

load_test_id=$(curl -fsS "$api/load-tests" -H 'Content-Type: application/json' -d '{
  "name": "Smoke test",
  "targetUrl": "http://localhost:8080/api/demo/simulate?delayMs=20",
  "httpMethod": "GET",
  "concurrency": 5,
  "requestTimeoutMs": 5000,
  "totalRequests": 500
}' | jq -er .id)

run_id=$(curl -fsS -X POST "$api/load-tests/$load_test_id/runs" | jq -er .id)
events=$(curl -fsSN --max-time 60 "$api/runs/$run_id/stream")
grep -q '^event:completed' <<<"$events"

curl -fsS "$api/runs/$run_id" |
  jq -e '.run.status == "COMPLETED" and .run.totals.successCount == 500' >/dev/null
curl -fsS "$api/runs/$run_id/export?format=csv" | grep -q '^sequence,'

echo "Smoke test passed: run $run_id completed 500 requests"
