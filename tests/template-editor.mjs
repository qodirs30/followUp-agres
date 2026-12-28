// Run with a local server on TEST_URL and an isolated Playwright/Chrome install.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PW_CORE_PATH ? pathToFileURL(process.env.PW_CORE_PATH).href : 'playwright-core');
const browser=await chromium.launch({channel:'chrome'});
try {
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});
  const page=await ctx.newPage(); let response='Halo {nama}, apakah produk Anda sudah berfungsi dengan baik?';
  await page.route('**/api/chat', async route=>{
    const data=route.request().postDataJSON(); assert.equal(data.mode,'polish'); assert.equal(data.segment,'b2c');
    assert.deepEqual(Object.keys(data).sort(),['message','mode','segment']);
    await route.fulfill({json:{text:response}});
  });
  await page.goto((process.env.TEST_URL || 'http://localhost:4173')+'/#pengaturan');
  await page.click('[data-new]'); await page.fill('[name=title]','Cek unit');
  const body=page.locator('[name=body]'); const draft='Halo {nama}, unitnya aman?'; await body.fill(draft);
  await page.click('[data-polish]');await page.locator('[data-apply]').waitFor();assert.equal(await body.inputValue(),draft);
  await page.click('[data-discard]');assert.equal(await body.inputValue(),draft);
  response='Tanpa variabel.';await page.click('[data-polish]');await page.getByText(/Variabel usulan berbeda/).waitFor();assert.equal(await body.inputValue(),draft);
  response='Halo {nama}, bagaimana kondisi unit Anda?'; await page.click('[data-polish]'); await page.click('[data-apply]');assert.equal(await body.inputValue(),response);
  await page.click('#sheet [type=submit]');await page.reload();await page.getByText('Cek unit',{exact:false}).first().waitFor();
  console.log('PASS: template AI preview, discard, variable guard, apply, save and reload.');
  await page.unroute('**/api/chat');
  const messages=[];
  await page.route('**/api/chat', async route=>{
    messages.push(route.request().postDataJSON().message);
    await route.fulfill({json:{text:'**Berhasil**'}});
  });
  await page.getByRole('tab',{name:'AI Coach'}).click();
  const quick=page.locator('#quick-coach input');
  await quick.fill('Halo'); await quick.press('Enter');
  await page.locator('.bubble strong').waitFor();
  assert.equal(await quick.inputValue(),'');
  await quick.fill('Satu'); await quick.press('Control+Shift+Enter');
  assert.equal(await page.locator('#chat-input').inputValue(),'Satu\n');
  await page.keyboard.type('Dua'); await page.keyboard.press('Enter');
  await page.locator('.bubble strong').nth(1).waitFor();
  assert.deepEqual(messages,['Halo','Satu\nDua']);
  console.log('PASS: mobile agent bar, multiline handoff and send.');
} finally {await browser.close();}
