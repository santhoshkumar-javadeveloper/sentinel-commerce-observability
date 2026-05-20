#!/usr/bin/env bash
# Run this script WHILE screen-recording (QuickTime, OBS, etc.).
# It drives the API and prints narration cues with pauses.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080}"
PAUSE="${PAUSE:-8}"
EMAIL="demo-walkthrough@example.com"
PASSWORD="secret123"

pause() {
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "NARRATE: $1"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "(continuing in ${PAUSE}s — press Enter to skip wait)"
  read -r -t "$PAUSE" || true
  echo ""
}

curl_json() {
  curl -sS -H "Content-Type: application/json" "$@"
}

echo "OpsPulse hackathon demo — ensure docker compose is up and Grafana is open."
pause "Intro: This is OpsPulse Commerce Observatory — Spring Boot with Prometheus, Loki, Tempo, and Grafana."

echo "=== 1. Health check ==="
curl -sS "$BASE_URL/actuator/health" | head -c 200
echo ""
pause "Show the app at ${BASE_URL} — login UI, Swagger, and Grafana links."

echo "=== 2. Register & login ==="
curl_json -X POST "$BASE_URL/api/auth/register" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" || true
TOKEN=$(curl_json -X POST "$BASE_URL/api/auth/login" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))")
if [[ -z "$TOKEN" ]]; then
  echo "Login failed — is the backend running?"
  exit 1
fi
echo "Token acquired."
pause "In the browser: register or login, then open Products tab and create a record."

echo "=== 3. Failed login (for Loki login_failures panel) ==="
curl -sS -o /dev/null -w "HTTP %{http_code}\n" \
  -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"'"$EMAIL"'","password":"wrong-password"}' || true
pause "Open Grafana → Application Logs → Login failures panel. Mention structured login_failed logs."

echo "=== 4. CRUD via API ==="
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json")
PRODUCT=$(curl_json -X POST "$BASE_URL/api/products" "${AUTH[@]}" \
  -d '{"name":"Demo Lens","price":29.99,"quantity":10}')
PRODUCT_ID=$(echo "$PRODUCT" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")
curl_json "${AUTH[@]}" "$BASE_URL/api/products?page=0&size=5" | head -c 300
echo ""
curl_json -X POST "$BASE_URL/api/customers" "${AUTH[@]}" \
  -d '{"name":"Walkthrough Customer","email":"walkthrough@example.com"}' | head -c 200
echo ""
curl_json -X POST "$BASE_URL/api/orders" "${AUTH[@]}" \
  -d '{"customerName":"Walkthrough Customer","totalAmount":199.99,"status":"PAID"}' | head -c 200
echo ""
pause "Show Application Health dashboard: request rate, error %, P95, slowest endpoints, active requests."

echo "=== 5. Baseline metrics (note values) ==="
curl -sS "$BASE_URL/actuator/prometheus" | grep -E "sentinel_active_requests|sentinel_auth_login|sentinel_orders_created" | head -10 || true
pause "Open Database Performance dashboard — note HikariCP pool before load."

echo "=== 6. Latency / error anomaly ==="
for i in 1 2 3; do
  curl -sS "$BASE_URL/api/anomaly?delayMs=800&errorPercent=25" || echo "(expected some 500s)"
done
pause "Show error % and P95 spiking on Application Health. Check Anomaly And Error logs."

echo "=== 7. Slow DB anomaly ==="
curl -sS "$BASE_URL/api/anomaly/slow-query?iterations=40" | python3 -m json.tool
pause "Show Database Performance — pool usage and acquire time increased. In Tempo, find anomaly.database.slow-scan span."

echo "=== 8. Load test ==="
if command -v k6 >/dev/null 2>&1; then
  k6 run "$(dirname "$0")/../k6/load-test.js"
else
  echo "k6 not installed — run: k6 run k6/load-test.js"
  echo "Or: docker run --rm --network host -i grafana/k6 run - < k6/load-test.js"
fi
pause "Show dashboards during/after k6 — throughput, latency, errors."

echo "=== 9. Trace correlation ==="
echo "Pick a trace ID from Loki (Application Logs dashboard, trace ID variable)."
pause "Grafana → Explore → Tempo → paste trace ID. Show HTTP → service → database spans and name the bottleneck."

echo "=== Demo script complete ==="
echo "Stop recording. Export as hackathon-demo.mp4 at repo root and push to GitHub."
