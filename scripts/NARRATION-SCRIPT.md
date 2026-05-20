# Narration script — live frontend recording

Use this while screen-recording the **real app** at http://localhost:8080.  
Coach mode: `./scripts/record-live-demo.sh`

---

## Intro (30 sec)

"This is **OpsPulse Commerce Observatory**. It is a Spring Boot 3 and Java 21 backend with a **live frontend** served from the same app. Everything runs in Docker: PostgreSQL, Prometheus, Grafana, Loki, Promtail, and Tempo. The hackathon focus is observability — but first I will walk through every UI component we built."

---

## Login & layout (45 sec)

"On the login screen we have **email and password fields**, **Login and Register buttons**, and an **authentication status pill**. The sidebar explains our three pillars: Prometheus for metrics, Loki for logs, and Tempo for traces."

*[Click Login]*

"After login, the **green alert banner** at the top is a component we added — it shows success and error messages for every action."

---

## Dashboard (30 sec)

"These **summary cards** show live counts for products, customers, and orders. **Last event** tracks the most recent operation. The header links open **Swagger**, **Grafana**, and **Prometheus**."

---

## Products — table, form, filter, modal (2 min)

"In the **Products** tab we have a **grid form** to create inventory, a **data table**, and a **filter** that queries the API."

*[Create a product]*

"I can **edit** a row — the form fills automatically. For **delete**, we show a **confirmation modal** — that is a required hackathon UI pattern."

*[Delete with modal]*

"For **pagination**, I seeded demo products from the Live Demo tab. **Previous and Next** move through pages — the label shows Page X of Y from the server."

*[Click Next]*

"If I submit invalid data, the **red error banner** lists validation fields from the backend."

*[Empty name submit]*

---

## Customers & Orders (1 min)

"**Customers** follows the same pattern with name, email, and filter."

"In **Orders**, the **status dropdown** lets me pick PAID, PENDING, or CANCELLED. The table uses **status pills** for quick reading."

---

## Anomaly injection (1 min)

"The **Anomaly** tab drives our observability demo. **Trigger Latency and Errors** adds sleep and random five-hundreds. **Trigger Slow DB Query** hammers the database with counted queries and pg_sleep. Both paths emit metrics, logs, and traces."

*[Trigger both]*

---

## Grafana — Application Health (2 min)

"In Grafana, folder OpsPulse, **Application Health**: requests per minute, error percentage, P95 latency, the five slowest endpoints, active in-flight requests, login success versus failure, and business counters for orders and products."

---

## Grafana — under load & anomalies (2 min)

"I will trigger anomalies again and watch **error rate and P95** move."

"**Database Performance** shows HikariCP — during slow query, pool usage and acquire time increase. That proves the slowdown is in the **database**, not only Java logic."

"**Application Logs** shows errors, **login failures** after a bad password, validation logs, severity counts, and **filter by trace ID**."

---

## Traces & k6 (2 min)

"I copy a trace ID into **Tempo Explore**. The waterfall goes from HTTP into custom spans — business logic and database. Under slow query, **anomaly.database.slow-scan** is the longest span."

"**k6** runs fifty-two hundred iterations with twenty-five virtual users — you can see throughput and latency change on the dashboard."

---

## Outro (20 sec)

"If this system breaks at two AM, we do not guess — we use **metrics, logs, and traces** to prove where and why. Thank you."

---

Save file as **`hackathon-demo.mp4`** at the repository root.
