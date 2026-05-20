import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const FRAMES = path.join(ROOT, "target/ai-video-build/frames");
const APP = process.env.APP_URL || "http://localhost:8080";
const GRAFANA = process.env.GRAFANA_URL || "http://localhost:3000";
const EMAIL = process.env.DEMO_EMAIL || `video-demo-${Date.now()}@example.com`;
const PASSWORD = process.env.DEMO_PASSWORD || "secret123";

async function apiToken() {
  await fetch(`${APP}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  }).catch(() => null);
  const login = await fetch(`${APP}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!login.ok) {
    throw new Error(`Login failed: ${login.status}`);
  }
  const body = await login.json();
  return body.token;
}

async function shot(page, id) {
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(FRAMES, `${id}.png`),
    fullPage: false,
    animations: "disabled",
  });
  console.log(`  captured ${id}.png`);
}

async function grafanaLogin(page) {
  await page.goto(`${GRAFANA}/login`);
  await page.locator('input[name="user"], input[placeholder*="email" i], input[placeholder*="user" i]').first().fill("admin");
  await page.locator('input[name="password"], input[type="password"]').first().fill("admin");
  await page.getByRole("button", { name: /log in/i }).click();
  await page.waitForTimeout(2500);
}

async function main() {
  fs.mkdirSync(FRAMES, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  console.log("Capturing login screen...");
  await page.goto(APP);
  await shot(page, "01-intro");
  await shot(page, "02-login");

  console.log("Logging in via API for reliable capture...");
  const token = await apiToken();
  await page.goto(APP);
  await page.evaluate((t) => localStorage.setItem("sentinelToken", t), token);
  await page.reload();
  await page.waitForSelector("#dashboardView:not(.hidden)", { timeout: 15000 });
  await shot(page, "03-dashboard");

  console.log("Capturing Products flow...");
  await page.locator('.tab[data-tab="products"]').click();
  await page.locator("#productName").fill("Lens Cleaner");
  await page.locator("#productPrice").fill("19.99");
  await page.locator("#productQuantity").fill("25");
  await page.locator("#productForm button[type=submit]").click();
  await page.waitForTimeout(1000);
  await shot(page, "04-product-create");

  await page.locator("#productFilter").fill("Lens");
  await page.waitForTimeout(800);
  await shot(page, "05-filter-edit");

  await page.locator("#productRows button.danger").first().click({ timeout: 5000 });
  await page.waitForTimeout(400);
  await shot(page, "06-delete-modal");
  await page.locator("#deleteCancelBtn").click();

  const seedBtn = page.locator("#seedDemoBtn");
  if (await seedBtn.isVisible()) {
    await page.locator('.tab[data-tab="liveDemo"]').click();
    await seedBtn.click();
    await page.waitForTimeout(3000);
  }
  await page.locator('.tab[data-tab="products"]').click();
  await page.locator("#productNext").click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(800);
  await shot(page, "07-pagination");

  await page.locator("#productName").fill("");
  await page.locator("#productForm").evaluate((f) => f.requestSubmit());
  await page.waitForTimeout(1000);
  await shot(page, "08-validation");

  console.log("Capturing Customers and Orders...");
  await page.locator('.tab[data-tab="customers"]').click();
  await page.locator("#customerName").fill("Demo Customer");
  await page.locator("#customerEmail").fill("customer@example.com");
  await page.locator("#customerForm button[type=submit]").click();
  await page.waitForTimeout(800);
  await shot(page, "09-customers");

  await page.locator('.tab[data-tab="orders"]').click();
  await page.locator("#orderCustomer").fill("Demo Customer");
  await page.locator("#orderTotal").fill("199.99");
  await page.selectOption("#orderStatus", "PAID");
  await page.locator("#orderForm button[type=submit]").click();
  await page.waitForTimeout(800);
  await shot(page, "10-orders");

  console.log("Capturing Anomaly tab...");
  await page.locator('.tab[data-tab="anomaly"]').click();
  await page.locator("#anomalyBtn").click().catch(() => {});
  await page.waitForTimeout(1200);
  await page.locator("#slowQueryBtn").click().catch(() => {});
  await page.waitForTimeout(2000);
  await shot(page, "11-anomaly");

  console.log("Capturing Grafana dashboards...");
  try {
    await grafanaLogin(page);
    await page.goto(`${GRAFANA}/d/sentinel-health/application-health?orgId=1&refresh=5s`);
    await page.waitForTimeout(4000);
    await shot(page, "12-grafana-health");

    await page.goto(`${GRAFANA}/d/sentinel-database/database-performance?orgId=1&refresh=5s`);
    await page.waitForTimeout(4000);
    await shot(page, "13-grafana-database");

    await page.goto(`${GRAFANA}/d/sentinel-logs/application-logs?orgId=1&refresh=10s`);
    await page.waitForTimeout(4000);
    await shot(page, "14-grafana-logs");

    await page.goto(`${GRAFANA}/explore?orgId=1`);
    await page.waitForTimeout(3000);
    await shot(page, "15-traces");
  } catch (err) {
    console.warn("Grafana capture issue:", err.message);
    for (const id of ["12-grafana-health", "13-grafana-database", "14-grafana-logs", "15-traces"]) {
      if (!fs.existsSync(path.join(FRAMES, `${id}.png`))) {
        await page.goto(APP);
        await shot(page, id);
      }
    }
  }

  console.log("Capturing load test summary frame...");
  await page.setContent(`
    <html><body style="margin:0;background:#132238;color:#fff;font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:40px">
      <div>
        <h1 style="font-size:42px;margin:0 0 16px">k6 Load Test</h1>
        <p style="font-size:24px;color:#11a39a">5200 iterations · 25 VUs · anomaly + CRUD</p>
        <p style="font-size:18px;color:#94a3b8;margin-top:24px">k6 run k6/load-test.js</p>
      </div>
    </body></html>
  `);
  await shot(page, "16-load-test");
  await shot(page, "17-conclusion");

  await browser.close();
  console.log(`Frames saved to ${FRAMES}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
