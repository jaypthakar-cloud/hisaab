// Dev-only fault injection. The test server must use an isolated synthetic DB.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base=process.env.HISAAB_SMOKE_URL || "http://127.0.0.1:3001";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch(process.env.HISAAB_CHROMIUM ? {executablePath:process.env.HISAAB_CHROMIUM,args:["--no-sandbox"]} : {});
const page=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true});
page.setDefaultTimeout(60_000);
const fill=(name,value)=>page.locator(`[name="${name}"]`).fill(value);
try {
  await page.goto(base+"/register",{timeout:120_000});
  for(const [field,value] of Object.entries({organizationName:"Synthetic Resilience",fullName:"QA Broker",email:`resilience${Date.now()}@example.test`,password:"SyntheticTest123!"})) await fill(field,value);
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/\/finance(?:\?|$)/,{timeout:120_000});
  await page.goto(base+"/finance/shipments/new",{timeout:120_000});
  const add=async (button,field,value)=>{
    await page.getByRole("button",{name:button,exact:true}).click();
    await page.locator(`dialog [name="${field}"]`).fill(value);
    await page.locator("dialog").getByRole("button",{name:"Save",exact:true}).click();
    await page.locator("dialog").waitFor({state:"detached"});
  };
  await add("Add dealer","name","Resilience Dealer");
  await add("Add owner","name","Resilience Owner");
  await add("Add truck","registrationNumber","GJ06QA7811");
  await fill("dealerFreight","20,00"); // malformed grouping must NOT silently become zero.
  await fill("truckOwnerFreight","₹ ૨૫,૦૦૦");
  const save=page.getByRole("button",{name:"Save trip",exact:true});
  await save.click();
  await page.getByRole("alert").filter({hasText:"valid amount"}).waitFor();
  assert.equal(await page.locator('[name=dealerFreight]').inputValue(),"20,00");
  assert.match(page.url(),/shipments\/new/);
  console.log("PASS: invalid grouping rejected, draft preserved");
  await fill("dealerFreight","₹ ३०,०००");
  let posts=0;
  const slow=async route=>{
    if(route.request().method()==="POST") {posts++; await new Promise(r=>setTimeout(r,2500));}
    await route.continue();
  };
  await page.route(/\/finance\/shipments\/new(?:\?|$)/,slow);
  await save.click();
  const pending=page.getByRole("button",{name:"Saving…",exact:true});
  await pending.waitFor({timeout:1500});
  assert.equal(await pending.isDisabled(),true);
  // Simulate a repeated form submit while the slow first request is in flight.
  await page.locator("main form[data-broker-draft]").evaluate(form=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  await page.waitForURL(/\/finance\/shipments\/[\w-]+\?ok=/,{timeout:120_000});
  assert.equal(posts,1);
  await page.unroute(/\/finance\/shipments\/new(?:\?|$)/,slow);
  const trip=page.url().split("?")[0];
  let ui=await page.locator("main").innerText();
  assert.match(ui,/30,000/);assert.match(ui,/25,000/);
  console.log("PASS: 2.5 sec delayed request, immediate Saving label, one request only; Gujarati/Hindi formatted amounts saved exactly");
  await page.getByRole("link",{name:/record payment/i}).click();
  await page.locator('[name=amount]').waitFor();
  await fill("amount","23,400");
  let committed=0;
  const dropped=async route=>{
    if(route.request().method()!=="POST") return route.continue();
    const response=await route.fetch();
    assert.equal(response.status(),200);
    committed++;
    // Drop the response AFTER the actual action completed.
    await route.abort("failed");
  };
  await page.route(/\/finance\/money\?/,dropped);
  await page.getByRole("button",{name:"Record payment",exact:true}).last().click();
  const error=page.getByRole("alert").filter({hasText:"Could not confirm the save"});
  await error.waitFor({timeout:60_000});
  assert.equal(committed,1);
  assert.equal(await page.locator('[name=amount]').inputValue(),"23,400");
  await page.unroute(/\/finance\/money\?/,dropped);
  await page.getByRole("link",{name:"Check saved records",exact:true}).click();
  await page.waitForURL(url=>url.pathname===new URL(trip).pathname);
  ui=await page.locator("main").innerText();
  assert.match(ui,/1,600/);assert.match(ui,/30,000/);
  await page.reload();
  ui=await page.locator("main").innerText();assert.match(ui,/1,600/);assert.match(ui,/30,000/);
  console.log("PASS: response lost after payment commit; clear check-records recovery, no duplicate write, correct balances after reload");
  await page.goto(base+"/finance/shipments/new",{timeout:120_000});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  console.log("PASS: 360px small-screen form has no horizontal overflow");
} catch(error) {
  console.error("FAIL at",page.url(),await page.locator("main").innerText().catch(()=>""));
  if(process.env.HISAAB_SMOKE_SCREENSHOT) await page.screenshot({path:process.env.HISAAB_SMOKE_SCREENSHOT,fullPage:true}).catch(()=>{});
  throw error;
} finally {await browser.close();}
