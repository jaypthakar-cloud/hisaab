// Manual/CI browser smoke for a disposable local dev database only.
// Run the server on 127.0.0.1 with AUTH_PROVIDER=local and an isolated PGLITE_DATA_DIR.
// No production accounts or records are used.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.HISAAB_SMOKE_URL || "http://127.0.0.1:3001";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const binary = process.env.HISAAB_CHROMIUM;
const browser = await chromium.launch(binary ? { executablePath: binary, args: ["--no-sandbox"] } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
page.setDefaultTimeout(90_000);
page.on("pageerror", error => console.error("Browser error:", error.message));
const fill = (name, value) => page.locator(`[name="${name}"]`).fill(value);
const waitPath = (pattern) => page.waitForURL(pattern, { timeout: 120_000 });
const account = `qa${Date.now()}@example.test`;
try {
  await page.goto(base + "/register", { timeout: 120_000 });
  await fill("organizationName", "Synthetic Broker");
  await fill("fullName", "QA Broker");
  await fill("email", account);
  await fill("password", "SyntheticTest123!");
  await page.locator('button[type=submit]').click();
  await waitPath(/\/finance(?:\?|$)/);
  await page.locator("main").waitFor();
  console.log("PASS: fresh account -> dashboard");
  await page.goto(base + "/finance/shipments/new", { timeout: 120_000 });
  await page.getByRole("button", { name: "Save trip", exact: true }).click();
  await page.getByRole("alert").first().waitFor();
  console.log("PASS: missing required fields explained");
  await fill("dealerFreight", "20000");
  await fill("truckOwnerFreight", "25000");
  const add = async (button, name, value) => {
    await page.getByRole("button", { name: button, exact: true }).click();
    await page.locator(`dialog [name="${name}"]`).fill(value);
    await page.locator("dialog").getByRole("button", { name: "Save", exact: true }).click();
    await page.locator("dialog").waitFor({ state: "detached" });
  };
  await add("Add dealer", "name", "Synthetic Dealer");
  await add("Add owner", "name", "Synthetic Owner");
  await add("Add truck", "registrationNumber", "GJ06QA1234");
  const selected = {};
  for (const name of ["dealerContactId", "truckOwnerContactId", "truckId"]) {
    selected[name] = await page.locator(`[name="${name}"]`).inputValue();
    assert.ok(selected[name], name + " automatically selected");
  }
  assert.equal(await page.locator('[name=dealerFreight]').inputValue(), "20000");
  assert.equal(await page.locator('[name=truckOwnerFreight]').inputValue(), "25000");
  console.log("PASS: add dealer/owner/truck without losing amounts");
  const more = page.locator("main details summary").first();
  await more.scrollIntoViewIfNeeded();
  if (!(await more.evaluate(el => el.parentElement.open))) await more.click();
  await page.locator("[name=referenceNumber]").waitFor({state:"visible",timeout:15_000});
  await fill("referenceNumber", "QA-TRIP-1");
  await page.getByRole("button", { name: "Save trip", exact: true }).click();
  await waitPath(/\/finance\/shipments\/[\w-]+\?ok=/);
  const trip = page.url().split("?")[0];
  await page.locator("main").getByText("Synthetic Dealer", { exact: true }).first().waitFor();
  let ui = await page.locator("main").innerText();
  assert.match(ui, /20,000/);
  assert.match(ui, /25,000/);
  console.log("PASS: trip saved with distinct ₹20,000 receive / ₹25,000 pay");
  await page.goto(base + "/finance/shipments/new", { timeout: 120_000 });
  await page.locator('[name=dealerContactId]').selectOption(selected.dealerContactId);
  await page.locator('[name=truckOwnerContactId]').selectOption(selected.truckOwnerContactId);
  await page.locator('[name=truckId]').selectOption(selected.truckId);
  console.log("PASS: repeat dealer, owner and truck selectable again");
  await fill("dealerFreight", "0");
  await fill("truckOwnerFreight", "25000");
  const moreAgain = page.locator("main details summary").first();
  await moreAgain.scrollIntoViewIfNeeded();
  if (!(await moreAgain.evaluate(el => el.parentElement.open))) await moreAgain.click();
  await page.locator("[name=referenceNumber]").waitFor({state:"visible",timeout:15_000});
  await fill("referenceNumber", "QA-TRIP-1");
  await page.getByRole("button", { name: "Save trip", exact: true }).click();
  await page.getByRole("alert").first().waitFor();
  assert.match(page.url(), /shipments\/new/);
  assert.equal(await page.locator('[name=dealerFreight]').inputValue(), "0");
  assert.equal(await page.locator('[name=truckOwnerFreight]').inputValue(), "25000");
  assert.equal(await page.locator('[name=referenceNumber]').inputValue(), "QA-TRIP-1");
  console.log("PASS: rejected duplicate reference keeps all draft details, including valid zero");
  await page.goto(trip, { timeout: 120_000 });
  await page.getByRole("link", { name: /record payment/i }).click();
  await page.locator('[name=amount]').waitFor();
  await fill("amount", "25001");
  assert.equal(await page.getByRole("button", { name: "Record payment", exact: true }).last().isDisabled(), true);
  await fill("amount", "22500");
  await page.getByRole("button", { name: "Record payment", exact: true }).last().click();
  await waitPath(/\/finance\/shipments\/[\w-]+\?ok=/);
  ui = await page.locator("main").innerText();
  assert.match(ui, /2,500/);
  assert.match(ui, /20,000/);
  await page.reload(); ui = await page.locator("main").innerText();
  assert.match(ui, /2,500/);
  assert.match(ui, /20,000/);
  console.log("PASS: overpayment blocked; ₹22,500 paid once; ₹2,500 payable and ₹20,000 receivable persist on reload");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  console.log("PASS: no horizontal overflow at 390px");
} catch (error) {
  console.error("Failed at", page.url(), await page.locator("main").innerText().catch(() => ""));
  if(process.env.HISAAB_SMOKE_SCREENSHOT) await page.screenshot({path:process.env.HISAAB_SMOKE_SCREENSHOT,fullPage:true}).catch(()=>{});
  throw error;
} finally {
  await browser.close();
}
