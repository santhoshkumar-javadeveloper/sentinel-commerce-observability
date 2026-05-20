# OpsPulse Commerce Observatory

Fast Spring Boot 3 + Java 21 hackathon backend focused on production observability.

## What Is Included

- JWT register/login
- CRUD APIs for products, customers, and orders
- Pagination, filtering, validation, global exception handling
- JSON structured logs with `traceId` and `spanId`
- Spring Actuator + Micrometer Prometheus metrics
- OpenTelemetry tracing exported to Tempo
- Prometheus, Grafana, Loki, Tempo, PostgreSQL, Promtail
- Three Grafana dashboards: Application Health, Database Performance, Application Logs
- Anomaly endpoints: latency/errors and slow DB query
- k6 script generating 5000+ requests

## Run

```bash
cd ~/Desktop/sentinel-commerce-observability
docker compose up --build
```

## URLs

- Backend: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui/index.html
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000, login `admin` / `admin`
- Loki API: http://localhost:3100
- Tempo API: http://localhost:3200
- Metrics endpoint: http://localhost:8080/actuator/prometheus

## Test The API

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"secret123"}' | jq -r .token)

curl -X POST http://localhost:8080/api/products \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Lens Cleaner","price":19.99,"quantity":25}'

curl -H "Authorization: Bearer $TOKEN" \
  'http://localhost:8080/api/products?page=0&size=10&name=Lens'
```

## Anomaly Demo

```bash
curl 'http://localhost:8080/api/anomaly?delayMs=1200&errorPercent=40'
curl 'http://localhost:8080/api/anomaly/slow-query?iterations=50'
```

Use latency/errors to spike HTTP metrics and logs. Use slow-query to stress the database pool and show `anomaly.database.slow-scan` as the dominant trace span.

## Grafana Dashboards

After `docker compose up`, open Grafana (http://localhost:3000, `admin` / `admin`) → folder **OpsPulse**:

1. **Application Health** — request rate, error %, P95, slowest endpoints, active requests, login rate, business counters
2. **Database Performance** — HikariCP pool usage, acquire time, anomaly vs CRUD latency
3. **Application Logs** — errors, login failures, validation failures, severity counts, trace ID filter

## Hackathon Video — Full AI narrated demo (automated)

Generates **`hackathon-demo.mp4`** with **real UI screenshots** (app + Grafana) and **AI voice** narration (macOS `say`):

```bash
chmod +x scripts/generate-full-ai-video.sh
./scripts/generate-full-ai-video.sh
```

Uses **Microsoft neural TTS** (`en-US-AriaNeural`) for a natural human-like voice.  
Voice-only rebuild (keeps same screenshots): `SKIP_CAPTURE=1 ./scripts/generate-full-ai-video.sh`  
Male voice: `VOICE=en-US-GuyNeural SKIP_CAPTURE=1 ./scripts/generate-full-ai-video.sh`

### Manual screen recording (optional, higher score)

```bash
./scripts/record-live-demo.sh
```

Guides: [`scripts/LIVE-FRONTEND-DEMO.md`](scripts/LIVE-FRONTEND-DEMO.md) · [`scripts/NARRATION-SCRIPT.md`](scripts/NARRATION-SCRIPT.md) · **Live Demo** tab in the app

### Recording checklist

1. **Application** — register/login, create/edit/delete one product, customer, and order; show pagination and filters
2. **Grafana Health** — explain each panel; note baseline request rate and P95
3. **Run k6** — `k6 run k6/load-test.js`; show throughput and latency change on dashboards
4. **Inject anomalies** — UI Anomaly tab + `curl` slow-query; compare before/after metrics
5. **Database dashboard** — show pool/acquire spikes during slow-query
6. **Logs dashboard** — show error, login failure (wrong password), validation failure (bad form); copy a trace ID
7. **Tempo** — Explore → paste trace ID → show end-to-end spans and slowest span
8. **Conclusion** — state which layer was the bottleneck and what data proves it

## Run k6

Install k6 locally, then run:

```bash
k6 run k6/load-test.js
```

Or with Docker:

```bash
docker run --rm --network host -i grafana/k6 run - < k6/load-test.js
```

## Grafana Queries

Request rate:

```promql
sum(rate(http_server_requests_seconds_count{application="sentinel-commerce-observability"}[1m])) by (uri, method)
```

Error percentage:

```promql
100 * sum(rate(http_server_requests_seconds_count{application="sentinel-commerce-observability",status=~"5.."}[1m]))
/ clamp_min(sum(rate(http_server_requests_seconds_count{application="sentinel-commerce-observability"}[1m])), 0.001)
```

P95 latency:

```promql
histogram_quantile(0.95, sum(rate(http_server_requests_seconds_bucket{application="sentinel-commerce-observability"}[5m])) by (le, uri))
```

Slow endpoints:

```promql
topk(5, histogram_quantile(0.95, sum(rate(http_server_requests_seconds_bucket{application="sentinel-commerce-observability"}[5m])) by (le, uri)))
```

Active requests:

```promql
sentinel_active_requests{application="sentinel-commerce-observability"}
```

## Trace And Log Correlation

1. Hit `/api/anomaly` or run k6.
2. Open Grafana -> Explore -> Tempo.
3. Search recent traces for `sentinel-commerce-observability`.
4. Open a trace and inspect custom spans like `product.database.create`, `order.business.assign-fields`, and `anomaly.business.inject-delay`.
5. Use the trace ID in Grafana Explore -> Loki:

```logql
{service="backend"} | json | traceId="TRACE_ID_HERE"
```

Logs are JSON and include `timestamp`, `level`, `traceId`, `spanId`, and `message`.
