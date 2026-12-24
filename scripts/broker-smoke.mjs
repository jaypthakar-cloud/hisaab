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
  // A receipt must not reduce the truck owner's balance.
  await page.getByRole("link", { name: /record receipt/i }).click();
  await page.locator('[name=amount]').waitFor();
  await fill("amount", "5000");
  await page.getByRole("button", { name: "Record receipt", exact: true }).last().click();
  await waitPath(/\/finance\/shipments\/[\w-]+\?ok=/);
  ui = await page.locator("main").innerText();
  assert.match(ui, /15,000/);
  assert.match(ui, /2,500/);
  console.log("PASS: ₹5,000 receipt affects only the dealer side");
  await page.goto(base + "/finance", { timeout: 120_000 });
  await page.locator("main input[name=q]").fill("Synthetic Dealer");
  await page.locator("main").getByRole("button", { name: "Search", exact: true }).click();
  await waitPath(/\/finance\/find/);
  await page.locator("main").getByRole("link", { name: /Synthetic Dealer/ }).first().click();
  await waitPath(/\/finance\/people\//);
  assert.match(await page.locator("main").innerText(), /15,000/);
  console.log("PASS: repeat party search exposes the outstanding receipt");
  await page.goto(base + "/finance/expenses/new", { timeout: 120_000 });
  await fill("amount", "450");
  await fill("paidTo", "Synthetic Toll");
  await page.getByRole("button", { name: "Save expense", exact: true }).click();
  await waitPath(/\/finance\/expenses\?ok=/);
  assert.match(await page.locator("main").innerText(), /450/);
  console.log("PASS: expense saved and visible");
  await page.goto(base + "/finance/trucks", { timeout: 120_000 });
  for (const plate of ["GJ06QA2345", "GJ06QA3456"]) {
    await fill("registrationNumber", plate);
    await page.locator('[name=ownerContactId]').selectOption(selected.truckOwnerContactId);
    const before = page.url();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForURL(url => url.href !== before && url.pathname.endsWith("/trucks") && url.searchParams.has("saved"));
    await page.locator("main ul").getByText(plate, { exact: true }).first().waitFor();
    await page.locator('[name=registrationNumber]').waitFor({state:"visible"});
    assert.equal(await page.locator('[name=registrationNumber]').inputValue(), "");
  }
  console.log("PASS: two consecutive truck saves reset the form");
  const routes=["/finance","/finance/shipments","/finance/shipments/new","/finance/owners","/finance/dealers","/finance/people","/finance/trucks","/finance/drivers","/finance/money","/finance/transactions","/finance/expenses","/finance/summary","/finance/profile"];
  for (const [language,label,script] of [["gu","ગુજરાતી",/[\u0A80-\u0AFF]/],["hi","हिंदी",/[\u0900-\u097F]/]]) {
    await page.locator("header button[aria-haspopup=dialog]").first().click();
    await page.getByRole("button",{name:label,exact:true}).click();
    await page.locator("header").getByText(label,{exact:true}).waitFor();
    for (const route of routes) {
      const response=await page.goto(base+route,{timeout:120_000});
      assert.equal(response?.status(),200,language+" "+route);
      const body=await page.locator("main").innerText();
      assert.match(body,script,language+" "+route);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,language+" overflow "+route);
    }
    console.log("PASS: "+language+" 13 mobile routes render, language persists and no horizontal overflow");
  }
  await page.setViewportSize({width:1440,height:900});
  for (const route of ["/finance","/finance/shipments/new","/finance/money","/finance/trucks","/finance/summary"]) {
    const response=await page.goto(base+route,{timeout:120_000});
    assert.equal(response?.status(),200,route);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,route);
  }
  console.log("PASS: five major desktop screens render without overflow");
} catch (error) {
  console.error("Failed at", page.url(), await page.locator("main").innerText().catch(() => ""));
  if(process.env.HISAAB_SMOKE_SCREENSHOT) await page.screenshot({path:process.env.HISAAB_SMOKE_SCREENSHOT,fullPage:true}).catch(()=>{});
  throw error;
} finally {
  await browser.close();
}
