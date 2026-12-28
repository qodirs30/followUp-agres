// Start the static site on localhost:4173, then run `node tests/browser-smoke.mjs`.
// Requires playwright-core and installed Chrome. PW_CORE_PATH may point to its index.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
const {chromium} = await import(process.env.PW_CORE_PATH ? pathToFileURL(process.env.PW_CORE_PATH).href : 'playwright-core');

test('local follow-up workflows in a disposable Chrome profile', async t => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  t.after(() => browser.close());
  const context = await browser.newContext({acceptDownloads:true});
  await context.addInitScript(() => { window.waOpens = []; window.open = (...args) => { window.waOpens.push(args); return null; }; });
  const p = await context.newPage();
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror', e => errors.push(e.message));
  const $ = selector => p.locator(selector);
  const click = selector => $(selector).first().click();
  const fill = (name, value) => $(`[name="${name}"]`).fill(value);
  const nav = async id => {
    const labels = {'hari-ini':'Hari Ini', database:'Database', projek:'Sales Projek', pengaturan:'Pengaturan', coach:'AI Coach'};
    await p.getByRole('tab',{name:labels[id],exact:true}).click();
    await p.waitForURL('**/#'+id);
    await p.getByRole('tab',{name:labels[id],selected:true}).waitFor();
  };
  const state = () => p.evaluate(()=>JSON.parse(localStorage.getItem('agres-followup:v1')));
  const add = async (name,phone) => {
    await click('[data-add]');
    await fill('name',name); await fill('phone',phone); await fill('product','Smoke Laptop');
    const day = await $('[name=purchaseDate]').inputValue();
    await fill('nextFollowUpDate',day); await click('#sheet [type=submit]');
    await $('.queue-card h3').filter({hasText:name}).waitFor(); return day;
  };
  await p.goto((process.env.TEST_URL || 'http://localhost:4173')+'/');
  await t.test('save profile, create template, select it and reload', async () => {
    await nav('pengaturan'); await fill('salesName','Smoke Sales'); await fill('dailyTarget','8'); await fill('suggestedTime','13:59'); await click('[data-profile] [type=submit]');
    await click('[data-new]'); await fill('title','Smoke template'); await fill('body','Hi {nama} from {sales}: {produk}');
    assert.match(await $('[data-preview]').innerText(), /Hi Dina from Smoke Sales/);
    await click('#sheet [type=submit]'); await nav('hari-ini');
    await p.reload(); assert.match(await $('h1').innerText(),/Smoke Sales/); const s=await state();
    assert.equal(s.profile.dailyTarget,8); assert.equal(s.profile.suggestedHour,13); assert.equal(s.profile.suggestedMinute,59);
    assert.ok(s.templates.some(v=>v.title==='Smoke template'));
  });
  await t.test('add due today, preview, simulated WhatsApp and cancel', async () => {
    await add('Smoke One','081200000001'); const before = await state();
    await $('[data-template-choice]').selectOption(before.templates.find(v=>v.title==='Smoke template').id);
    await click('[data-action=preview]');
    assert.equal(await $('.preview-text').innerText(),'Hi Smoke One from Smoke Sales: Smoke Laptop');
    await click('#launch'); await click('#cancel'); const opens=await p.evaluate(()=>window.waOpens);
    assert.equal(opens.length,1); const url=new URL(opens[0][0]);
    assert.equal(url.origin+url.pathname,'https://wa.me/6281200000001'); assert.equal(url.searchParams.get('text'),'Hi Smoke One from Smoke Sales: Smoke Laptop');
    assert.deepEqual(await state(),before); assert.equal(await $('.queue-card').count(),1);
  });
  await t.test('confirm +30 days, repeat confirmation handler, and mark another fully done', async () => {
    await click('[data-action=wa]'); await $('#days').selectOption('30');
    // Keep the actual confirmation button reference and deliver two immediate clicks.
    await $('#schedule').evaluate(b=>{b.click(); b.click();});
    const c=(await state()).customers[0]; assert.equal(c.history.length,1); assert.equal(c.status,'active');
    assert.equal(c.history[0].templateUsed,'Smoke template'); const next = new Date(c.purchaseDate); next.setUTCDate(next.getUTCDate()+30);
    assert.equal(c.nextFollowUpDate,next.toISOString().slice(0,10));
    assert.equal(await $('.queue-card').count(),0);
    await add('Smoke Two','081200000002'); await click('[data-action=mark]'); await $('#days').selectOption('done'); await click('#schedule');
    const c2=(await state()).customers.find(c=>c.name==='Smoke Two'); assert.equal(c2.history.length,1); assert.equal(c2.status,'done');
    await click('.queue-picker button:last-child'); assert.equal(await $('.queue-card').count(),2); assert.equal(await $('.progress-number strong').innerText(),'2');
  });
  await t.test('project, customer filters, search, cancel deletion', async () => {
    await nav('projek'); await click('#add-prospect'); await fill('company','PT Smoke'); await click('#sheet [type=submit]');
    await $('.pj-row').waitFor(); assert.equal((await state()).customers.length,2);
    await nav('database'); await click('.glass-search .lg-bar button:nth-child(2)');
    assert.equal(await $('[data-customer]').count(),1); assert.match(await $('[data-customer]').innerText(),/Smoke One/);
    await $('input[type=search]').fill('Two'); await click('[data-reset]'); assert.equal(await $('[data-customer]').count(),2);
    await click('[data-customer]'); await click('[data-delete]'); await p.getByRole('alertdialog').getByRole('button',{name:'Batal'}).click();
    await click('[data-cancel]'); assert.equal((await state()).customers.length,2);
  });
  await t.test('export JSON and CSV, restore JSON after a profile change, reload', async () => {
    await nav('pengaturan'); const before=await state();
    const download = async selector => {const [d]=await Promise.all([p.waitForEvent('download'),click(selector)]); return d.path();};
    const file=await download('[data-json]'); const json=JSON.parse(await readFile(file,'utf8')); const {version,...contents}=json;
    assert.equal(version,3); before.lastBackupAt=contents.lastBackupAt; assert.deepEqual(contents,before); const csv=await readFile(await download('[data-csv]'),'utf8'); assert.match(csv,/Smoke One/); assert.match(csv,/Smoke Two/);
    await fill('salesName','Temporary profile'); await click('[data-profile] [type=submit]'); assert.equal((await state()).profile.salesName,'Temporary profile');
    await $('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:await readFile(file)}); await p.getByRole('alertdialog').getByText('Pulihkan backup',{exact:true}).click();
    await p.reload(); assert.deepEqual(await state(),before); assert.equal(await $('[name=salesName]').inputValue(),'Smoke Sales');
  });
  await t.test('mobile and tablet: all tabs and customer dialog have no horizontal scroll', async () => {
    const failures=[];
    const check=async label=>{
      const dims=await p.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,dialog:document.querySelector('dialog[open]') && [document.querySelector('dialog').scrollWidth,document.querySelector('dialog').clientWidth]}));
      if (dims.page>dims.viewport || (dims.dialog && dims.dialog[0]>dims.dialog[1])) {
        const protrusions = await p.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+'.'+e.className).slice(0,6));
        failures.push({label,...dims,protrusions});
      }
    };
    for(const width of [320,390,768,960]) { await p.setViewportSize({width,height:800}); for (const tab of ['hari-ini','pengaturan','projek','coach','database']) { await nav(tab); if(tab==='hari-ini') await click('.queue-picker button:last-child'); await check(tab); } await click('[data-customer]'); await check('customer dialog'); await click('[data-cancel]'); }
    assert.deepEqual(failures,[]);
  });
  await t.test('offline reload from service worker retains customers and renders all tabs', async () => {
    await nav('database'); await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const cdp=await context.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await context.setOffline(true);
    try { const response=await p.reload(); assert.equal(response.fromServiceWorker(),true); assert.equal(await p.evaluate(()=>navigator.onLine),false);
      assert.equal(await $('[data-customer]').count(),2); await nav('pengaturan'); assert.equal(await $('[name=salesName]').inputValue(),'Smoke Sales');
      await nav('hari-ini'); await click('.queue-picker button:last-child'); assert.equal(await $('.queue-card').count(),2);
    } finally { await context.setOffline(false); }
  });
  assert.deepEqual(errors,[]);
});
