# Live frontend demo — screen recording guide

Record a **real screen capture** of the running app (not the TTS slideshow). Target length: **12–15 minutes**.

## Before you record

```bash
cd ~/Desktop/sentinel-commerce-observability
docker compose up --build -d
./scripts/verify-stack.sh
```

**macOS:** QuickTime → File → New Screen Recording  
**Windows:** Xbox Game Bar or OBS  

Optional coach script in a second monitor:

```bash
chmod +x scripts/record-live-demo.sh
./scripts/record-live-demo.sh
```

Or follow the **Live Demo** tab inside the app after login.

---

## Part 1 — Frontend (6 min)

### 1. Login screen (`http://localhost:8080`)

| Show on screen | What to say |
|----------------|-------------|
| Email + password inputs | "This is OpsPulse Commerce Observatory — a Spring Boot commerce API with a vanilla JS frontend." |
| Login / Register buttons | "Authentication uses JWT; all CRUD routes require a bearer token." |
| Auth status pill (Not authenticated) | "Status pill shows session state." |
| Right sidebar: Prometheus, Loki, Tempo | "Observability is the hackathon focus — metrics, logs, and traces." |

**Action:** Click **Register** (or Login with `demo@example.com` / `secret123`).

### 2. Alert banner (component we added)

| Show | Say |
|------|-----|
| Green banner after login | "We added a global alert banner for success, info, and error feedback." |

### 3. Dashboard summary cards

| Show | Say |
|------|-----|
| Products / Customers / Orders counts | "Summary cards read totals from paginated REST APIs." |
| Last event | "Last event mirrors the latest user action." |

### 4. Products tab — tables, forms, filters

| Show | Say |
|------|-----|
| Grid form: Name, Price, Quantity | "Hackathon requires forms — create a product." |
| Data table with Edit / Delete | "Tables list records with row actions." |
| Filter input | "Filtering hits the API with a name query parameter." |

**Actions:** Create product → filter → **Edit** (form fills) → **Delete** → **modal appears** → confirm delete.

| Show | Say |
|------|-----|
| Delete confirmation dialog | "We added a delete confirmation modal — a required UI component." |

### 5. Pagination (component we added)

**Action:** Open **Live Demo** tab → **Seed 12 demo products** → return to **Products** → click **Next**.

| Show | Say |
|------|-----|
| "Page 2 of …" label | "Pagination is server-side via Spring Pageable, not client-only." |

### 6. Validation errors (component we added)

**Action:** Clear product name → Submit.

| Show | Say |
|------|-----|
| Red error banner with field messages | "Validation failures from the backend appear in the alert banner." |

### 7. Customers tab

Create a customer; filter by email. Brief narration — same CRUD pattern.

### 8. Orders tab — dropdown & status pills

| Show | Say |
|------|-----|
| Status **dropdown** (PAID / PENDING / CANCELLED) | "Orders use a dropdown for status — another required component." |
| Colored pills in table | "Status pills give quick visual state." |

### 9. Anomaly tab (observability demo UI)

| Show | Say |
|------|-----|
| Delay ms + Error % + Trigger button | "We inject latency and random 500 errors for demo purposes." |
| Slow query loops + Trigger button | "Slow DB query stresses PostgreSQL and HikariCP." |
| Alert after trigger | "Each action generates traces and structured logs." |

**Actions:** Trigger both buttons; point at success/error banner.

### 10. Header links

Open **Grafana** from the top nav (new tab).

---

## Part 2 — Grafana (5 min)

Login: `admin` / `admin` → folder **OpsPulse**.

### Application Health

Walk **each panel** slowly:

1. Requests per minute  
2. Error rate %  
3. P95 latency by endpoint  
4. Slowest endpoints (top 5)  
5. Active requests  
6. Login success vs failure rate  
7. Business throughput (orders/products created)

**Say:** "Before load, note baseline values."

### Database Performance

Trigger **Slow DB Query** from the app again.

Explain: active/idle connections, pending, pool %, acquire time, anomaly vs CRUD latency.

**Say:** "The bottleneck moves to the database layer — not just application code."

### Application Logs

1. Error logs  
2. Login failures — perform a **wrong password** login in the app first  
3. Validation failures  
4. Log count by severity  
5. Paste a **trace ID** into the variable filter  

---

## Part 3 — Traces & load (3 min)

### Tempo

Grafana → **Explore** → **Tempo** → paste trace ID from logs.

Expand waterfall: HTTP → `product.database.*` / `anomaly.database.slow-scan`.

**Say:** "Custom spans show where time is spent; under slow-query, the database span dominates."

### k6

```bash
k6 run k6/load-test.js
```

Show Grafana Health while k6 runs — request rate and P95 rising.

**Say:** "Over five thousand requests with twenty-five virtual users."

---

## Part 4 — Closing (30 sec)

**Say:** "If this system slows down in production, we can prove exactly where and why using metrics, logs, and traces — not guesswork."

Stop recording → save as:

```
sentinel-commerce-observability/hackathon-demo.mp4
```

---

## Component checklist (mention all in the video)

- [ ] Tables  
- [ ] Forms  
- [ ] Modals (delete confirm)  
- [ ] Dropdowns (order status)  
- [ ] Alerts (success / error banner)  
- [ ] Error messages (validation)  
- [ ] Pagination (prev/next + page label)  
- [ ] Tabs (Products / Customers / Orders / Anomaly / Live Demo)  
- [ ] Status pills  
- [ ] Anomaly injection UI  
- [ ] Grafana dashboards (3)  
- [ ] Trace correlation (Loki → Tempo)  
- [ ] k6 load test  
