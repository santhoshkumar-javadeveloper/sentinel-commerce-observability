#!/usr/bin/env bash
# Opens the live app + Grafana and prints step-by-step cues for a FRONTEND screen recording.
set -euo pipefail

APP_URL="${APP_URL:-http://localhost:8080}"
GRAFANA_URL="${GRAFANA_URL:-http://localhost:3000}"
PAUSE="${PAUSE:-12}"

step() {
  echo ""
  echo "════════════════════════════════════════════════════════════"
  echo "STEP $1"
  echo "════════════════════════════════════════════════════════════"
  echo "$2"
  echo ""
  echo "Press Enter when done (auto-continue in ${PAUSE}s)..."
  read -r -t "$PAUSE" || true
}

echo "OpsPulse LIVE frontend demo recorder"
echo "1. Start QuickTime: File → New Screen Recording"
echo "2. Select this display (or browser window)"
echo "3. Press Enter here when recording is ON"
read -r -p "Recording started? Press Enter..."

open "$APP_URL" 2>/dev/null || true
open "$GRAFANA_URL" 2>/dev/null || true

step "1 — Login UI" \
"In browser: $APP_URL
- Show email/password, Login, Register
- Point at observability sidebar (Prometheus, Loki, Tempo)
SAY: JWT auth protects CRUD; register or login with demo@example.com / secret123"

step "2 — Login & alert banner" \
"Click Login. Point at green alert banner at top.
SAY: We added success/error alert banners for user feedback."

step "3 — Summary cards & nav" \
"Show Products/Customers/Orders counts and Last event.
Click Swagger, Grafana, Prometheus links in header.
SAY: Summary cards load from live paginated APIs."

step "4 — Products: form + table" \
"Products tab: create 'Lens Cleaner' price 19.99 qty 25.
SAY: Hackathon UI — tables, forms, validation."

step "5 — Filter + Edit" \
"Type 'Lens' in filter. Click Edit on a row — form fills.
SAY: Server-side filtering and inline edit."

step "6 — Delete modal" \
"Click Delete — show confirmation dialog. Cancel once, then delete.
SAY: Delete uses a confirmation modal, not instant delete."

step "7 — Pagination" \
"Open Live Demo tab → click 'Seed 12 demo products'. Back to Products → Next/Previous.
SAY: Pagination wired to Spring Pageable — Page X of Y."

step "8 — Validation error" \
"Clear product name, submit — show RED error banner with field errors.
SAY: Bean validation surfaces in the UI."

step "9 — Customers" \
"Customers tab: create name + email. Filter by email.
SAY: Second CRUD entity with same patterns."

step "10 — Orders dropdown" \
"Orders tab: create order. Show status DROPDOWN and colored status pills in table.
SAY: Dropdown component and status pills for order state."

step "11 — Anomaly tab" \
"Anomaly tab: Trigger Latency/Errors (delay 750, error 30%). Then Slow DB Query.
SAY: We inject failures to prove observability — not a perfect app."

step "12 — Grafana Health" \
"Grafana → OpsPulse → Application Health. Explain EACH panel:
requests/min, error %, P95, slowest endpoints, active requests, login rate, business counters."

step "13 — Before/after anomaly" \
"Trigger anomaly again from UI while watching Error % and P95 panels move.
SAY: Metrics prove what changed after injection."

step "14 — Database dashboard" \
"Open Database Performance. Trigger Slow DB Query in app.
SAY: HikariCP pool and acquire time prove DB bottleneck."

step "15 — Logs dashboard" \
"Logout or wrong password login. Application Logs → Login failures panel.
Copy traceId into filter variable."

step "16 — Tempo trace" \
"Explore → Tempo → paste trace ID. Expand spans: HTTP → service → database.
SAY: Slowest span during slow-query is anomaly.database.slow-scan."

step "17 — k6 load test" \
"Split screen or switch to terminal: k6 run k6/load-test.js
Keep Grafana Health visible — show traffic spike."

step "18 — Close" \
"SAY: If this system slows at 2 AM, we prove where and why with metrics, logs, and traces.
Stop QuickTime. Save as hackathon-demo.mp4 in project root."

echo ""
echo "Done. Export video to: $(cd "$(dirname "$0")/.." && pwd)/hackathon-demo.mp4"
