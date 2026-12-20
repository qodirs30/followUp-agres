import { test } from "node:test";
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

const instant = new Date("2026-12-19T17:00:00Z"); // Sunday at midnight in Semarang
const customer = (id, due = "2026-12-20", fields = {}) => ({
  id,
  name: id,
  product: "Laptop",
  phone: "6281212345678",
  purchaseDate: "2026-12-14",
  nextFollowUpDate: due,
  createdAt: "2026-12-14T02:00:00Z",
  history: [],
  status: "pending",
  ...fields,
});
const ids = (rows) => rows.map((row) => row.id);

test("WIB clock crosses midnight seven hours ahead of UTC", () => {
  const before = new Date(+instant - 1);
  assert.deepEqual([today(before), clock(before)], ["2026-12-19", "23:59"]);
  assert.deepEqual([today(instant), clock(instant)], ["2026-12-20", "00:00"]);
});

test("calendar arithmetic handles leap days and year boundaries", () => {
  assert.equal(addDays("2024-03-01", -1), "2024-02-29");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.throws(() => addDays("2026-02-30", 1), RangeError);
  assert.equal(formatDate("2026-12-20"), "20 Des 2026");
  assert.equal(formatDate(""), "—");
});

test("initial states are independent and contain only PRD presets", () => {
  const a = makeInitialState(),
    b = makeInitialState();
  assert.deepEqual(a.profile, {
    salesName: "Qodir",
    storeName: "AGRES.ID Semarang",
    dailyTarget: 10,
    cutoffHour: 15,
    cutoffMinute: 0,
  });
  assert.deepEqual(a.customers, []);
  assert.equal(a.selectedTemplate, a.templates[0].id);
  assert.deepEqual(
    a.templates.map((t) => t.title.match(/H\+\d+/)?.[0]),
    ["H+3", "H+14", "H+90"],
  );
  a.templates[0].body = "";
  assert.notEqual(a.templates[0].body, b.templates[0].body);
});

test("messages replace all supported tokens literally without double interpolation", () => {
  const profile = makeInitialState().profile;
  assert.equal(
    renderTemplate(
      "{nama}/{nama} {produk} {sales}@{toko} [{catatan}] {lain}",
      { name: "$&{sales}", product: "A & B" },
      profile,
    ),
    "$&{sales}/$&{sales} A & B Qodir@AGRES.ID Semarang [] {lain}",
  );
  assert.equal(
    renderTemplate("{catatan}", { notes: "Office" }, profile),
    "Office",
  );
});

test("HTML escaping protects quoted attributes and text; new IDs do not collide", () => {
  assert.equal(esc(`<&>"'`), "&lt;&amp;&gt;&quot;&#39;");
  assert.equal(esc(null), "");
  assert.equal(new Set(Array.from({ length: 100 }, uid)).size, 100);
});

test("queue is sorted without mutating storage; stale contacts return when due", () => {
  const s = makeInitialState();
  s.customers = [
    customer("due"),
    customer("done", undefined, {
      status: "completed",
      lastContactedAt: instant.toISOString(),
    }),
    customer("future", "2026-12-21"),
    customer("closed", undefined, { status: "completed" }),
    customer("recent", undefined, {
      history: [{ date: instant.toISOString(), templateUsed: "Review" }],
    }),
    customer("old", "2026-12-18", {
      status: "contacted_today",
      lastContactedAt: "2026-12-19T16:59:59Z",
    }),
  ];
  const before = JSON.stringify(s);
  const daily = getDaily(s, instant);
  assert.equal(daily.day, "2026-12-20");
  assert.deepEqual(ids(daily.done), ["done", "recent"]);
  assert.deepEqual(ids(daily.queue), ["old", "due"]);
  assert.equal(JSON.stringify(s), before);
});

test("cutoff starts at the configured WIB minute and carries open work forward", () => {
  const s = makeInitialState();
  s.profile.cutoffMinute = 30;
  s.customers.push(customer("due"));
  assert.equal(getDaily(s, new Date("2026-12-20T08:29:59Z")).cutoff, false);
  assert.equal(getDaily(s, new Date("2026-12-20T08:30:00Z")).cutoff, true);
  assert.deepEqual(ids(getDaily(s, new Date("2026-12-20T17:00:00Z")).queue), [
    "due",
  ]);
});

test("schedule from actual contact day; ignore second confirmation; complete on next due day", () => {
  const s = makeInitialState(),
    c = customer("id", "2026-12-17");
  s.customers.push(c);
  const confirm = (days, when) =>
    confirmContact(s, c.id, s.selectedTemplate, days, when);
  assert.equal(confirm(14, instant), true);
  assert.equal(c.nextFollowUpDate, "2027-01-03");
  assert.equal(c.status, "contacted_today");
  assert.equal(c.lastContactedAt, instant.toISOString());
  assert.deepEqual(c.history, [
    { date: instant.toISOString(), templateUsed: s.templates[0].title },
  ]);
  const snapshot = JSON.stringify(s);
  assert.equal(confirm(null, instant), false);
  assert.equal(JSON.stringify(s), snapshot);
  const next = new Date("2027-01-03T01:00:00Z");
  assert.deepEqual(ids(getDaily(s, next).queue), ["id"]);
  assert.equal(confirm(null, next), true);
  assert.equal(c.status, "completed");
  assert.equal(c.history.length, 2);
  assert.deepEqual(ids(getDaily(s, next).done), ["id"]);
  assert.deepEqual(
    ids(getDaily(s, new Date("2027-01-04T01:00:00Z")).queue),
    [],
  );
});

test("invalid contact requests leave state unchanged", () => {
  const s = makeInitialState();
  s.customers.push(customer("id"));
  const before = JSON.stringify(s);
  for (const args of [
    ["missing", s.selectedTemplate, null],
    ["id", "missing", 14],
    ["id", s.selectedTemplate, -2],
  ]) {
    assert.equal(confirmContact(s, ...args, instant), false);
  }
  assert.equal(JSON.stringify(s), before);
});
