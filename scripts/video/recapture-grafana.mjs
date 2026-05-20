import { chromium } from "playwright";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const FRAMES = path.join(ROOT, "target/ai-video-build/frames");
const GRAFANA = process.env.GRAFANA_URL || "http://localhost:3000";

const boards = [
  ["12-grafana-health", "/d/sentinel-health/application-health?orgId=1&refresh=5s"],
  ["13-grafana-database", "/d/sentinel-database/database-performance?orgId=1&refresh=5s"],
  ["14-grafana-logs", "/d/sentinel-logs/application-logs?orgId=1&refresh=10s"],
];

const browser = await chromium.launch({ headless: true });
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
await page.goto(`${GRAFANA}/login`);
await page.locator('input[name="user"]').fill("admin");
await page.locator('input[type="password"]').fill("admin");
await page.getByRole("button", { name: /log in/i }).click();
await page.waitForTimeout(2500);

for (const [id, route] of boards) {
  await page.goto(`${GRAFANA}${route}`);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: path.join(FRAMES, `${id}.png`) });
  console.log(`  refreshed ${id}.png`);
}

await page.goto(`${GRAFANA}/explore?orgId=1`);
await page.waitForTimeout(3500);
await page.screenshot({ path: path.join(FRAMES, "15-traces.png") });
console.log("  refreshed 15-traces.png");

await browser.close();
