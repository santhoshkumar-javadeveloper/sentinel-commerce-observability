#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
BASE_URL="${BASE_URL:-http://localhost:8080}"

echo "==> Building and starting stack..."
docker compose up --build -d

echo "==> Waiting for backend health..."
for i in $(seq 1 60); do
  if curl -sf "$BASE_URL/actuator/health" >/dev/null 2>&1; then
    echo "Backend healthy."
    break
  fi
  sleep 2
  if [[ "$i" -eq 60 ]]; then
    echo "Backend did not become healthy in time."
    docker compose logs backend --tail 40
    exit 1
  fi
done

echo "==> Anomaly endpoints"
curl -sf "$BASE_URL/api/anomaly?delayMs=100&errorPercent=0" | head -c 120
echo ""
curl -sf "$BASE_URL/api/anomaly/slow-query?iterations=5" | head -c 200
echo ""

echo "==> Prometheus targets"
curl -sf "http://localhost:9090/-/healthy" && echo " Prometheus OK"

echo "==> Grafana"
curl -sf "http://localhost:3000/api/health" && echo " Grafana OK"

echo "==> Dashboard files"
ls -1 observability/grafana/dashboards/

echo ""
echo "All checks passed. Open:"
echo "  App:        $BASE_URL"
echo "  Grafana:    http://localhost:3000 (admin/admin)"
echo "  Prometheus: http://localhost:9090"
echo ""
echo "Record video: ./scripts/demo-walkthrough.sh"
