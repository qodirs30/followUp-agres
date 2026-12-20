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
} from "./core.js";
import {
  renderDatabase,
  renderSettings,
  openCustomer,
  parseBackup,
} from "./manage.js";
import { icon } from "./icons.js";

const $ = (s) => document.querySelector(s),
  root = $("#main"),
  sheet = $("#sheet");
const KEY = "agres-followup:v1";
let state = makeInitialState(),
  lastSaved = "",
  storageError = "",
  toastTimer,
  dailyView = "queue",
  showExtra = false,
  lastStamp = "";
function readState(raw) {
  return parseBackup(JSON.parse(raw));
}
try {
  const raw = localStorage.getItem(KEY);
  if (raw) state = readState(raw);
  lastSaved = JSON.stringify(state);
} catch {
  storageError =
    "Penyimpanan lokal tidak dapat dibaca. Data lama tidak akan ditimpa.";
}
const tabs = [
  ["hari-ini", "Hari Ini", "layout-dashboard"],
  ["database", "Database", "users-round"],
  ["pengaturan", "Pengaturan", "settings-2"],
];
function tab() {
  return tabs.find(([id]) => location.hash === "#" + id) || tabs[0];
}
function toast(text) {
  clearTimeout(toastTimer);
  const el = $("#notification");
  el.textContent = text;
  el.classList.add("visible");
  toastTimer = setTimeout(() => el.classList.remove("visible"), 4100);
}
function save(restore = false) {
  try {
    if (storageError && !restore) throw Error();
    const raw = JSON.stringify(state);
    localStorage.setItem(KEY, raw);
    storageError = "";
    lastSaved = raw;
    render();
    return true;
  } catch {
    if (lastSaved) state = JSON.parse(lastSaved);
    ctx.state = state;
    toast(
      storageError || "Gagal menyimpan. Periksa ruang penyimpanan browser.",
    );
    render();
    return false;
  }
}
function close() {
  if (sheet.open) sheet.close();
  document.body.classList.remove("sheet-open");
}
function modal(title, html) {
  sheet.innerHTML = `<div class="sheet-head"><h2 id="sheet-title">${esc(title)}</h2><button type="button" class="icon-btn" data-dismiss aria-label="Tutup">${icon("x")}</button></div><div class="sheet-body">${html}</div>`;
  sheet.querySelector("[data-dismiss]").onclick = close;
  if (!sheet.open) sheet.showModal();
  document.body.classList.add("sheet-open");
  sheet.scrollTop = 0;
  return sheet;
}
sheet.addEventListener("click", (e) => {
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  }
});
sheet.addEventListener("close", () => {
  if (!sheet.open) document.body.classList.remove("sheet-open");
});
const ctx = {
  state,
  root,
  save,
  modal,
  close,
  toast,
  today,
  addDays,
  esc,
  icon,
  renderTemplate,
  formatDate,
  uid,
};
const selected = () =>
  state.templates.find((t) => t.id === state.selectedTemplate) ||
  state.templates[0];
const cutTime = () =>
  [state.profile.cutoffHour, state.profile.cutoffMinute]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
function dateStamp() {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}
const illustration = `<svg class="folder-art" viewBox="0 0 184 96" fill="none" aria-hidden="true"><defs><pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#b3c8bb"/></pattern></defs><rect x="18" y="15" width="148" height="65" rx="30" fill="url(#dots)" opacity=".55"/><ellipse cx="92" cy="81" rx="42" ry="3" fill="#dfebe4"/><path d="M54 73V30a4 4 0 0 1 4-4h17l8 8h37a4 4 0 0 1 4 4v35" fill="#b4ddc4" stroke="#569d78" stroke-width="1.5"/><g transform="rotate(9 99 44)"><rect x="76" y="14" width="48" height="52" rx="4" fill="#eef8f1" stroke="#80b695" stroke-width="1.5"/></g><g transform="rotate(-7 84 47)"><rect x="61" y="22" width="48" height="50" rx="4" fill="white" stroke="#609b78" stroke-width="1.5"/><circle cx="72" cy="34" r="3.2" fill="#82b99a"/><path d="M66 42c0-7 12-7 12 0" fill="#82b99a"/><path d="M82 33h17m-17 6h10" stroke="#b4cebf" stroke-width="2.4" stroke-linecap="round"/></g><path d="M52 46a4 4 0 0 1 4-4h19l7 5h46a3 3 0 0 1 3 4l-5 23a5 5 0 0 1-5 4H59a5 5 0 0 1-5-4z" fill="#d9f1e2" stroke="#4d926c" stroke-width="1.6"/><path d="M88 60h14" stroke="#6ea782" stroke-width="2.5" stroke-linecap="round"/><path d="M141 24v8m-4-4h8M41 53v5m-2.5-2.5h5" stroke="#78ad8b" stroke-width="1.6" stroke-linecap="round"/></svg>`;
function metric(label, n, ico, theme, caption) {
  return `<article class="metric panel"><div class="metric-top"><span class="tile-icon ${theme}">${icon(ico, 19)}</span><span>${label}</span></div><strong class="metric-value mono">${n}</strong><small>${caption}</small></article>`;
}
function card(c, done, day, cutoff) {
  const delay = Math.round(
    (Date.parse(day) - Date.parse(c.nextFollowUpDate)) / 86400000,
  );
  return `<article class="queue-card" data-id="${esc(c.id)}"><div class="person-row"><div class="person-icon">${icon("user-round", 20)}</div><div><h3>${esc(c.name)}</h3><div class="product">${icon("laptop", 15)} ${esc(c.product)}</div></div><span class="status-tag ${done ? "good" : delay > 0 ? "late" : "due"}">${done ? "Sudah di-WA" : delay > 0 ? `Terlambat ${delay} hari` : "Hari ini"}</span></div><div class="card-meta"><span>${icon("calendar-days", 14)} Beli <b class="mono">${esc(formatDate(c.purchaseDate))}</b></span>${c.notes ? `<span class="note" title="${esc(c.notes)}">${icon("sticky-note", 14)} ${esc(c.notes)}</span>` : ""}</div>${done ? `<div class="done-line">${icon("check-check", 15)} ${c.status === "completed" ? "Follow-up selesai" : `Follow-up berikutnya: ${esc(formatDate(c.nextFollowUpDate))}`}</div>` : `<div class="card-actions"><button class="btn ${cutoff ? "override" : "primary"}" data-action="wa">${icon("message-circle", 16)} ${cutoff ? "Kirim Tetap" : "Kirim WA"}</button><button class="btn secondary" data-action="preview" aria-label="Preview pesan untuk ${esc(c.name)}">${icon("eye", 16)} <span>Preview</span></button><button class="btn secondary" data-action="mark" title="Tandai selesai hari ini" aria-label="Tandai selesai hari ini untuk ${esc(c.name)}">${icon("check", 17)}</button></div>`}</article>`;
}
function renderToday() {
  const { done, queue, cutoff, day } = getDaily(state),
    target = state.profile.dailyTarget,
    pct = Math.min(100, Math.round((done.length * 100) / target)),
    isDone = dailyView === "done",
    reached = done.length >= target && !isDone && !showExtra;
  lastStamp = [day, cutoff].join(":");
  const items = isDone ? done : queue;
  root.innerHTML = `<div class="date-row"><span>${icon("calendar-days", 15)} ${esc(dateStamp())}</span><i></i><span class="live-clock">${icon("clock-3", 14)} <time id="clock" class="mono">${esc(clock())} WIB</time></span></div>
<section class="welcome"><div><h1>Halo, ${esc(state.profile.salesName)}<span class="green-dot">.</span></h1><p>Pantau target dan antrean follow-up Anda hari ini.</p></div><button class="btn primary add-main" data-add>${icon("plus", 18)} Tambah Customer</button></section>
<section class="stats" aria-label="Ringkasan hari ini"><article class="progress-panel"><div class="progress-heading">${icon("goal", 19)}<span>Target Harian</span><span class="percent mono">${pct}%</span></div><div class="progress-number"><strong class="mono">${done.length}</strong><span class="mono">/ ${esc(String(target))}</span><small>customer</small></div><div class="rail" role="progressbar" aria-label="Target harian tercapai" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></article>${metric("Dalam Antrean", queue.length, "inbox", "mint", "Menunggu follow-up")}${metric("Lewat Jadwal", queue.filter((c) => c.nextFollowUpDate < day).length, "history", "sand", "Perlu diprioritaskan")}</section>
<div class="window-bar ${cutoff ? "closed" : ""}"><span class="window-badge"><i></i>${cutoff ? "Jam cutoff" : "Sesi aktif"}</span><span>${cutoff ? `Lewat ${cutTime()} WIB. Sisa antrean dilanjutkan besok pagi.` : `Follow-up aktif hingga <b class="mono">${cutTime()} WIB</b>.`}</span>${icon("clock-3", 15)}</div>
<section class="queue-section"><div class="queue-heading"><div class="queue-title"><span class="heading-icon">${icon("list-checks", 21)}</span><h2>Antrean Follow-up</h2></div><label class="template-picker">${icon("message-square-text", 15)}<select aria-label="Template pesan WhatsApp">${state.templates.map((t) => `<option value="${esc(t.id)}" ${selected().id === t.id ? "selected" : ""}>${esc(t.title)}</option>`).join("")}</select>${icon("chevron-down", 14)}</label></div>
<div class="queue-panel panel"><div class="queue-tabs" role="group" aria-label="Tampilkan antrean"><button data-view="queue" class="${isDone ? "" : "chosen"}" aria-pressed="${!isDone}">${icon("layers", 15)} Perlu dihubungi <b>${queue.length}</b></button><button data-view="done" class="${isDone ? "chosen" : ""}" aria-pressed="${isDone}">${icon("circle-check", 15)} Sudah di-WA <b>${done.length}</b></button></div>${reached || !items.length ? `<div class="empty-state">${illustration}<h3>${reached ? "Target hari ini tercapai!" : isDone ? "Belum ada follow-up tercatat" : "Belum ada antrean hari ini"}</h3><p>${reached ? "Sisa customer bisa dilanjutkan besok." : isDone ? "Customer yang sudah dikonfirmasi akan muncul di sini." : state.customers.length ? "Customer akan muncul di sini saat jadwal follow-up tiba." : "Tambahkan customer pertama Anda untuk mulai menjadwalkan follow-up."}</p>${reached && queue.length ? `<button class="btn secondary" id="continue">Lihat sisa antrean ${icon("arrow-right", 15)}</button>` : !isDone && !reached ? `<button class="btn secondary" data-add>${icon("plus", 16)} Tambah Customer</button>` : ""}</div>` : `<div class="cards">${items.map((c) => card(c, isDone, day, cutoff)).join("")}</div>`}</div></section>`;
  root
    .querySelectorAll("[data-add]")
    .forEach((b) => (b.onclick = () => openCustomer(ctx)));
  root.querySelectorAll("[data-view]").forEach(
    (b) =>
      (b.onclick = () => {
        dailyView = b.dataset.view;
        renderToday();
      }),
  );
  root.querySelector(".template-picker select").onchange = (e) => {
    state.selectedTemplate = e.target.value;
    save();
  };
  if ($("#continue"))
    $("#continue").onclick = () => {
      showExtra = true;
      renderToday();
    };
  root.querySelectorAll("[data-action]").forEach(
    (b) =>
      (b.onclick = () => {
        const c = state.customers.find(
          (c) => c.id === b.closest("[data-id]").dataset.id,
        );
        const a = b.dataset.action;
        if (a === "preview") preview(c);
        else if (a === "wa") launchWA(c);
        else confirmation(c);
      }),
  );
}
function preview(c) {
  const s = modal(
    "Preview pesan",
    `<div class="recipient">${icon("message-circle", 18)} <div><b>${esc(c.name)}</b><small class="mono">+${esc(c.phone)}</small></div></div><div class="preview-text">${esc(renderTemplate(selected().body, c, state.profile))}</div><button class="btn ${getDaily(state).cutoff ? "override" : "primary"} wide" id="launch">${icon("message-circle", 16)} ${getDaily(state).cutoff ? "Kirim Tetap" : "Kirim WA"}</button>`,
  );
  s.querySelector("#launch").onclick = () => launchWA(c);
}
function launchWA(c) {
  const msg = renderTemplate(selected().body, c, state.profile);
  window.open(
    `https://wa.me/${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`,
    "_blank",
    "noopener,noreferrer",
  );
  confirmation(c);
}
function confirmation(c) {
  const t = selected();
  const s = modal(
    "Konfirmasi follow-up",
    `<p class="confirm-q">Sudah kirim pesan ke <b>${esc(c.name)}</b>?</p><p class="subtext">Target harian bertambah setelah Anda mengonfirmasi.</p><label class="schedule">Jadwal follow-up berikutnya<select id="days"><option value="14">14 hari lagi</option><option value="30">30 hari lagi</option><option value="90">90 hari lagi</option></select></label><div class="confirm-actions"><button class="btn primary" id="schedule">${icon("calendar-check", 16)} Sudah — Jadwalkan +14 Hari</button><button class="btn secondary" id="complete">${icon("check-check", 16)} Sudah — Selesai Total</button><button class="btn ghost" id="cancel">Batal / Belum Jadi</button></div>`,
  );
  const d = s.querySelector("#days");
  d.onchange = () =>
    (s.querySelector("#schedule").innerHTML =
      `${icon("calendar-check", 16)} Sudah — Jadwalkan +${d.value} Hari`);
  const finish = (days) => {
    if (!confirmContact(state, c.id, t.id, days)) {
      close();
      toast("Tidak ada perubahan. Periksa riwayat follow-up customer.");
      return;
    }
    if (save()) {
      close();
      toast(
        days === null
          ? "Follow-up selesai total."
          : `Tercatat. Follow-up berikutnya ${formatDate(c.nextFollowUpDate)}.`,
      );
    }
  };
  s.querySelector("#schedule").onclick = () => finish(Number(d.value));
  s.querySelector("#complete").onclick = () => finish(null);
  s.querySelector("#cancel").onclick = close;
}
function render() {
  const [id, name] = tab();
  document.title = `${name} · Agres FollowUp`;
  $("#navigation").innerHTML = tabs
    .map(
      ([key, label, ico]) =>
        `<a href="#${key}" ${id === key ? 'aria-current="page"' : ""}>${icon(ico, 17)}<span>${label}</span></a>`,
    )
    .join("");
  $("#avatar").textContent = state.profile.salesName
    .trim()
    .slice(0, 1)
    .toUpperCase();
  $("#profile-name").textContent = state.profile.salesName;
  $("#profile-chevron").innerHTML = icon("chevron-down", 14);
  $("#local-state").innerHTML =
    `${icon("hard-drive", 14)} ${storageError ? "Penyimpanan bermasalah" : "Penyimpanan lokal"}`;
  if (id === "database") renderDatabase(ctx);
  else if (id === "pengaturan") renderSettings(ctx);
  else renderToday();
}
$("#profile").onclick = () => (location.hash = "pengaturan");
window.addEventListener("hashchange", () => {
  close();
  render();
  window.scrollTo(0, 0);
});
window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  try {
    state = e.newValue ? readState(e.newValue) : makeInitialState();
    lastSaved = JSON.stringify(state);
    ctx.state = state;
    close();
    render();
    toast("Data diperbarui dari tab lain.");
  } catch {
    toast("Perubahan dari tab lain tidak dapat dibaca.");
  }
});
function tick() {
  if (tab()[0] !== "hari-ini") return;
  const d = new Date(),
    stamp = [today(d), clock(d) >= cutTime()].join(":");
  if (lastStamp !== stamp) {
    showExtra = false;
    renderToday();
  } else if ($("#clock")) $("#clock").textContent = clock(d) + " WIB";
}
render();
if (storageError) toast(storageError);
setInterval(tick, 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() =>
      toast("Mode offline belum tersedia. Muat ulang saat terhubung."),
    );
}
