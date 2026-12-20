import test from "node:test";
import assert from "node:assert/strict";
import { makeInitialState, getDaily, customerTemplates } from "../core.js";
import { parseBackup } from "../manage.js";

const example = () => ({
  ...makeInitialState(),
  customers: [
    {
      id: "contoh",
      name: "Customer uji",
      product: "Laptop uji",
      phone: "+62 812-3456-7890",
      purchaseDate: "2026-12-17",
      nextFollowUpDate: "2026-12-20",
      createdAt: "2026-12-17T03:00:00Z",
      status: "active",
      history: [],
    },
  ],
});

test("backup round-trip keeps profile, selected template and normalized contacts", () => {
  const state = example();
  state.selectedTemplate = state.templates[2].id;
  const restored = parseBackup(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.customers[0].phone, "6281234567890");
  assert.equal(restored.selectedTemplate, state.selectedTemplate);
  assert.deepEqual(restored.profile, state.profile);
  assert.deepEqual(parseBackup(restored), restored);
});
test('projects survive backup, stay outside after-sales and legacy B2B customers remain purchases', () => {
  const state = example(); state.customers[0].segment = 'b2b';
  delete state.projects;
  const old = parseBackup(state);
  assert.deepEqual(old.projects, []); assert.equal(old.customers[0].segment,'b2b');
  const p = {id:'p1',company:'Instansi uji',name:'PIC',stage:'proposal',notes:'Kirim penawaran',nextDate:'2026-12-20'};
  old.projects = [p];
  const restored = parseBackup(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(restored.projects,[p]);
  assert.deepEqual(getDaily(restored,new Date('2026-12-20T01:00:00Z')).queue.map(c=>c.id),['contoh']);
  for(const segment of ['b2c','b2b']) {
    const choices = customerTemplates(restored,{segment});
    assert.ok(choices.length); assert.ok(choices.every(t=>t.segment===segment && !['b2b-prospect','b2b-followup-proposal'].includes(t.id)));
  }
  assert.throws(()=>parseBackup({...old,projects:[{...p,stage:'unknown'}]}));
});
test("invalid records fail validation before restore", () => {
  for (const mutate of [
    (s) => (s.profile.suggestedHour = 24),
    (s) => (s.customers[0].nextFollowUpDate = "2026-02-31"),
    (s) => s.customers.push({ ...s.customers[0] }),
    (s) => (s.customers[0].history = [{ date: "bad" }]),
    (s) => (s.selectedTemplate = "missing"),
    (s) => (s.customers[0].phone = "not a WA number"),
  ]) {
    const state = example();
    mutate(state);
    assert.throws(() => parseBackup(state));
  }
});
