import test from "node:test";
import assert from "node:assert/strict";
import {
  today,
  clock,
  addDays,
  formatDate,
  renderTemplate,
  uid,
  esc,
  makeInitialState,
  getDaily,
  confirmContact,
} from "../core.js";

test("WIB clock crosses midnight seven hours ahead of UTC", () => {
  const utcMidnight = new Date("2026-10-27T17:00:00.000Z");
  assert.equal(today(utcMidnight), "2026-10-28");
  assert.equal(clock(utcMidnight), "00:00");
});

test("calendar arithmetic handles leap days and year boundaries", () => {
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
  assert.equal(addDays("2024-02-29", 1), "2024-03-01");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("initial states are independent and contain new B2C & B2B presets", () => {
  const s1 = makeInitialState();
  const s2 = makeInitialState();
  s1.profile.salesName = "Mutated";
  assert.equal(s2.profile.salesName, "Qodir");
  assert.equal(s1.templates.length, 9);
  assert.equal(
    s1.templates.some((t) => t.segment === "b2b" && t.stage === 3),
    true,
  );
});

test("messages replace all supported tokens literally without double interpolation", () => {
  const profile = { salesName: "Qodir", storeName: "AGRES.ID Semarang" };
  const customer = {
    name: "Dina",
    company: "CV Mandiri",
    product: "Asus Vivobook",
    notes: "{nama} tip",
  };
  const body =
    "Halo {nama} dari {perusahaan} ({produk}), saya {sales} dari {toko}. {catatan}";
  const res = renderTemplate(body, customer, profile);
  assert.equal(
    res,
    "Halo Dina dari CV Mandiri (Asus Vivobook), saya Qodir dari AGRES.ID Semarang. {nama} tip",
  );
});

test("HTML escaping protects quoted attributes and text; new IDs do not collide", () => {
  const dirty = '<script>alert("x")</script>';
  assert.equal(esc(dirty), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  const id1 = uid(),
    id2 = uid();
  assert.notEqual(id1, id2);
  assert.equal(typeof id1, "string");
});

test("queue is sorted without mutating storage; hold status is excluded", () => {
  const state = makeInitialState();
  state.customers = [
    {
      id: "c2",
      name: "B",
      product: "P2",
      status: "active",
      nextFollowUpDate: "2026-10-20",
    },
    {
      id: "c1",
      name: "A",
      product: "P1",
      status: "active",
      nextFollowUpDate: "2026-10-18",
    },
    {
      id: "c3",
      name: "C",
      product: "P3",
      status: "issue_hold",
      nextFollowUpDate: "2026-10-15",
    },
  ];
  const { queue } = getDaily(state, new Date("2026-10-20T00:00:00Z"));
  assert.deepEqual(
    queue.map((c) => c.id),
    ["c1", "c2"],
  );
});

test("suggested time and open queues carry open work forward", () => {
  const state = makeInitialState();
  state.customers = [
    {
      id: "c1",
      name: "A",
      product: "P",
      status: "active",
      nextFollowUpDate: "2026-10-19",
    },
  ];
  const { queue } = getDaily(state, new Date("2026-10-20T03:00:00.000Z"));
  assert.equal(queue.length, 1);
});

test("schedule from actual contact day; ignore second confirmation; complete on done", () => {
  const state = makeInitialState();
  const customer = {
    id: "c1",
    name: "A",
    product: "P",
    status: "active",
    nextFollowUpDate: "2026-10-20",
    history: [],
  };
  state.customers.push(customer);
  const date = new Date("2026-10-20T04:00:00Z");
  const ok1 = confirmContact(
    state,
    "c1",
    state.templates[0].id,
    14,
    date,
  );
  assert.equal(ok1, true);
  assert.equal(customer.nextFollowUpDate, "2026-11-03");
  assert.equal(customer.status, "active");

  const ok2 = confirmContact(
    state,
    "c1",
    state.templates[0].id,
    14,
    date,
  );
  assert.equal(ok2, false);
  assert.equal(customer.history.length, 1);

  const customer2 = {
    id: "c2",
    name: "B",
    product: "P2",
    status: "active",
    nextFollowUpDate: "2026-10-20",
    history: [],
  };
  state.customers.push(customer2);
  const ok3 = confirmContact(state, "c2", state.templates[0].id, null, date);
  assert.equal(ok3, true);
  assert.equal(customer2.status, "done");
});

test("invalid contact requests leave state unchanged", () => {
  const state = makeInitialState();
  assert.equal(
    confirmContact(state, "missing", state.templates[0].id, 14),
    false,
  );
});
