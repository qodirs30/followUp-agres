import {
  today,
  clock,
  addDays,
  formatDate,
  renderTemplate,
  uid,
  esc,
  makeInitialState,
  customerTemplates,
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
  ["projek", "Sales Projek", "briefcase"],
  ["coach", "AI Coach", "sparkles"],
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

const templateChoices = new Map();
function selected(c) {
  const options = customerTemplates(state,c);
  const age = (Date.parse(c.nextFollowUpDate)-Date.parse(c.purchaseDate))/86400000;
  return options.find(t=>t.id===templateChoices.get(c.id)) || options.find(t=>t.stage===age) || options.find(t=>t.id===state.selectedTemplate) || options[0];
}

const sugTime = () =>
  [state.profile.suggestedHour, state.profile.suggestedMinute]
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

function card(c, done, day) {
  const delay = Math.round(
    (Date.parse(day) - Date.parse(c.nextFollowUpDate)) / 86400000,
  );
  const isHold = c.status === "issue_hold";
  return `<article class="queue-card" data-id="${esc(c.id)}"><div class="person-row"><div class="person-icon">${icon("user-round", 20)}</div><div><h3>${esc(c.name)}</h3><div class="product">${icon("laptop", 15)} ${esc(c.product)}</div></div><span class="status-tag ${done ? "good" : isHold ? "late" : delay > 0 ? "late" : "due"}">${done ? "Sudah di-WA" : isHold ? "Hold: Kendala Unit" : delay > 0 ? `Terlambat ${delay} hari` : "Hari ini"}</span></div><div class="card-meta"><span>${icon("calendar-days", 14)} Beli <b class="mono">${esc(formatDate(c.purchaseDate))}</b></span>${c.company ? `<span class="note">${icon("building-2", 14)} ${esc(c.company)}</span>` : ""}${c.notes ? `<span class="note" title="${esc(c.notes)}">${icon("sticky-note", 14)} ${esc(c.notes)}</span>` : ""}</div>${done ? `<div class="done-line">${icon("check-check", 15)} ${c.status === "done" ? "Follow-up selesai" : `Follow-up berikutnya: ${esc(formatDate(c.nextFollowUpDate))}`}</div>` : `<label class="customer-template">${c.segment === 'b2b' ? 'Korporasi' : 'Retail'} · Template pesan<select data-template-choice aria-label="Template untuk ${esc(c.name)}">${customerTemplates(state,c).map(t=>`<option value="${esc(t.id)}" ${selected(c)?.id===t.id?'selected':''}>${esc(t.title)}</option>`).join('') || '<option>Tambahkan template segmen ini di Pengaturan</option>'}</select></label><div class="card-actions"><button class="btn primary" data-action="wa"><img src="./assets/whatsapp.png" alt="" width="20" height="20"> Kirim WA</button><button class="btn secondary" data-action="preview" aria-label="Preview pesan untuk ${esc(c.name)}">${icon("eye", 16)} <span>Preview</span></button><button class="btn secondary" data-action="mark" title="Tandai selesai hari ini" aria-label="Tandai selesai hari ini untuk ${esc(c.name)}">${icon("check", 17)}</button></div>`}</article>`;
}

function renderToday() {
  const { done, queue, day } = getDaily(state),
    target = state.profile.dailyTarget,
    pct = Math.min(100, Math.round((done.length * 100) / target)),
    isDone = dailyView === "done",
    reached = done.length >= target && !isDone && !showExtra;
  lastStamp = day;
  const items = isDone ? done : queue;
  root.innerHTML = `<div class="date-row"><span>${icon("calendar-days", 15)} ${esc(dateStamp())}</span><i></i><span class="live-clock">${icon("clock-3", 14)} <time id="clock" class="mono">${esc(clock())} WIB</time></span></div>
<section class="welcome"><div><h1>Halo, ${esc(state.profile.salesName)}<span class="green-dot">.</span></h1><p>Antrean follow-up retail dan korporasi hari ini.</p></div><button class="btn primary add-main" data-add>${icon("plus", 18)} Tambah Customer</button></section>
<section class="stats" aria-label="Ringkasan hari ini"><article class="progress-panel"><div class="progress-heading">${icon("goal", 19)}<span>Target Harian</span><span class="percent mono">${pct}%</span></div><div class="progress-number"><strong class="mono">${done.length}</strong><span class="mono">/ ${esc(String(target))}</span><small>customer</small></div><div class="rail" role="progressbar" aria-label="Target harian tercapai" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></article>${metric("Dalam Antrean", queue.length, "inbox", "mint", "Menunggu follow-up")}${metric("Lewat Jadwal", queue.filter((c) => c.nextFollowUpDate < day).length, "history", "sand", "Perlu diprioritaskan")}</section>
<div class="window-bar"><span class="window-badge"><i></i>Waktu Anjuran</span><span>Waktu ideal follow-up: <b class="mono">${sugTime()} WIB</b>.</span>${icon("info", 15)}</div>
<section class="queue-section"><div class="queue-heading"><div class="queue-title"><span class="heading-icon">${icon("list-checks", 21)}</span><h2>Antrean Follow-up</h2></div><small class="subtext">Purnajual · B2C & B2B</small></div>
<div class="queue-panel panel"><div class="queue-tabs" role="group" aria-label="Tampilkan antrean"><button data-view="queue" class="${isDone ? "" : "chosen"}" aria-pressed="${!isDone}">${icon("layers", 15)} Perlu dihubungi <b>${queue.length}</b></button><button data-view="done" class="${isDone ? "chosen" : ""}" aria-pressed="${isDone}">${icon("circle-check", 15)} Sudah di-WA <b>${done.length}</b></button></div>${reached || !items.length ? `<div class="empty-state">${illustration}<h3>${reached ? "Target hari ini tercapai!" : isDone ? "Belum ada follow-up tercatat" : "Belum ada antrean hari ini"}</h3><p>${reached ? "Sisa customer bisa dilanjutkan besok." : isDone ? "Customer yang sudah dikonfirmasi akan muncul di sini." : state.customers.length ? "Customer akan muncul di sini saat jadwal follow-up tiba." : "Tambahkan customer pertama Anda untuk mulai menjadwalkan follow-up."}</p>${reached && queue.length ? `<button class="btn secondary" id="continue">Lihat sisa antrean ${icon("arrow-right", 15)}</button>` : !isDone && !reached ? `<button class="btn secondary" data-add>${icon("plus", 16)} Tambah Customer</button>` : ""}</div>` : `<div class="cards">${items.map((c) => card(c, isDone, day)).join("")}</div>`}</div></section>`;
  root.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => openCustomer(ctx)));
  root.querySelectorAll("[data-view]").forEach(
    (b) =>
      (b.onclick = () => {
        dailyView = b.dataset.view;
        renderToday();
      }),
  );
  root.querySelectorAll('[data-template-choice]').forEach(el=>el.onchange=()=>templateChoices.set(el.closest('[data-id]').dataset.id,el.value));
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
        if (!selected(c)) return toast('Tambahkan template untuk segmen customer ini di Pengaturan.');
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
    `<div class="recipient"><img src="./assets/whatsapp.png" alt="WhatsApp" width="24" height="24"> <div><b>${esc(c.name)}</b><small class="mono">+${esc(c.phone)}</small></div></div><div class="preview-text">${esc(renderTemplate(selected(c).body, c, state.profile))}</div><button class="btn primary wide" id="launch"><img src="./assets/whatsapp.png" alt="" width="20" height="20"> Kirim WA</button>`,
  );
  s.querySelector("#launch").onclick = () => launchWA(c);
}

function launchWA(c) {
  const msg = renderTemplate(selected(c).body, c, state.profile);
  window.open(
    `https://wa.me/${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`,
    "_blank",
    "noopener,noreferrer",
  );
  confirmation(c);
}

function confirmation(c) {
  const t = selected(c);
  const stages =
    c.segment === "b2b" ? [30, 90, null] : [14, 30, 180, null];
  const s = modal(
    "Konfirmasi follow-up",
    `<p class="confirm-q">Sudah kirim pesan ke <b>${esc(c.name)}</b>?</p><p class="subtext">Target harian bertambah setelah Anda mengonfirmasi.</p><label class="schedule">Jadwal follow-up berikutnya<select id="days">${stages.map((d) => `<option value="${d || "done"}">${d ? `+${d} hari lagi` : "Selesai total"}</option>`).join("")}</select></label><div class="confirm-actions"><button class="btn primary" id="schedule">${icon("calendar-check", 16)} Sudah — Jadwalkan Berikutnya</button><button class="btn ghost" id="cancel">Batal / Belum Jadi</button></div>`,
  );
  const d = s.querySelector("#days");
  s.querySelector("#schedule").onclick = () => {
    const val = d.value === "done" ? null : Number(d.value);
    if (!confirmContact(state, c.id, t.id, val)) {
      close();
      toast("Gagal konfirmasi.");
      return;
    }
    if (save()) {
      close();
      toast(
        val === null
          ? "Follow-up selesai total."
          : `Tercatat. Berikutnya ${formatDate(c.nextFollowUpDate)}.`,
      );
    }
  };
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
  $("#local-state").innerHTML = `${icon("hard-drive", 14)} ${storageError ? "Penyimpanan bermasalah" : "Penyimpanan lokal"}`;
  if (id === "database") renderDatabase(ctx);
  else if (id === "projek") renderProject(ctx);
  else if (id === "coach") renderCoach(ctx);
  else if (id === "pengaturan") renderSettings(ctx);
  else renderToday();
}

import { renderProject } from './projects.js';

async function renderCoach(ctx) {
  const { root, icon } = ctx;
  root.innerHTML = `<div class="mg-page coach-page">
    <header class="mg-head">
      <div>
        <div class="eyebrow">MARKETING COACH</div>
        <h1 class="page-heading">Tanya Qodirs Coach</h1>
        <p>Konsultasi strategi follow-up, copywriting, dan bisnis profesional.</p>
      </div>
    </header>
    <div class="coach-container panel">
      <div id="chat-history" class="chat-history" role="log" aria-label="Percakapan dengan AI Coach" aria-relevant="additions text" tabindex="0">
        <div class="chat-msg ai">
          <div class="avatar">${icon("sparkles", 16)}</div>
          <div class="bubble">Halo! Saya Qodirs AI Coach. Ada yang bisa saya bantu soal strategi bisnis, follow-up, atau bikin template pesan yang lebih profesional hari ini?</div>
        </div>
      </div>
      <form id="chat-form" class="chat-input-row">
        <textarea maxlength="4000" aria-label="Pertanyaan untuk AI Coach" aria-describedby="coach-hint" enterkeyhint="send" id="chat-input" placeholder="Tanya soal copywriting atau strategi closing..." rows="1" required></textarea>
        <button type="submit" class="btn primary icon-btn" id="send-btn" aria-label="Kirim pesan" title="Kirim pesan">${icon("send", 18)}</button>
      </form>
      <p id="coach-hint">Enter untuk kirim · Ctrl + Shift + Enter untuk baris baru.</p>
    </div>
  </div>`;

  const form = root.querySelector("#chat-form");
  const input = root.querySelector("#chat-input");
  const history = root.querySelector("#chat-history");

  input.oninput = () => {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
  };

  input.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (e.repeat) { e.preventDefault(); return; }
    if (e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (input.value.length - (input.selectionEnd - input.selectionStart) < input.maxLength) {
        input.setRangeText('\n', input.selectionStart, input.selectionEnd, 'end');
        input.oninput();
      }
    } else if (!e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (input.value.trim()) form.requestSubmit();
    }
  };

  const clock = new Intl.DateTimeFormat('id-ID', {hour: '2-digit', minute: '2-digit'});
  function stamp(bubble) {
    const now = new Date();
    const time = document.createElement('time');
    time.dateTime = now.toISOString();
    time.textContent = clock.format(now);
    bubble.append(time);
  }
  stamp(history.querySelector('.bubble'));

  function formatReply(bubble, text) {
    // Treat markup as text tokens: never parse a response as browser HTML or copy attributes.
    let listMarker = '- ';
    const lines = text.replace(/\r\n?/g, '\n')
      .replace(/<!--[^]*?-->|<(script|style)\b[^>]*>[^]*?<\/\1\s*>/gi, '')
      .replace(/<(\/?)([a-z][\w:-]*)(?:\s+(?:[^'"<>]|"[^"]*"|'[^']*')*?)?\s*\/?>/gi, (_, end, name) => {
        const tag = name.toLowerCase();
        if (tag === 'strong' || tag === 'b') return '**';
        if (tag === 'em' || tag === 'i') return '*';
        if (/^h[1-6]$/.test(tag)) return end ? '\n' : '\n## ';
        if (tag === 'ul' || tag === 'ol') { listMarker = tag === 'ol' ? '1. ' : '- '; return '\n'; }
        if (tag === 'li') return end ? '' : '\n' + listMarker;
        if (/^(br|div|p|blockquote|hr)$/.test(tag)) return '\n';
        if (/^(a|span|img|input|button|iframe|svg|path|code|pre|html|body|table|tbody|tr|td|th|u|font|small|section|article|script|style)$/.test(tag)) return '';
        return _; // Unknown tag-like text may be a comparison (e.g. x<y and z>w).
      }).split('\n');

    function inline(node, line) {
      let start = 0;
      const marks = /\*\*([^*\n]+)\*\*|(?<!\w)__([^_\n]+)__(?!\w)|\*([^*\n]+)\*|(?<!\w)_([^_\n]+)_(?!\w)/g;
      for (const match of line.matchAll(marks)) {
        const emphasis = document.createElement(match[1] || match[2] ? 'strong' : 'em');
        emphasis.textContent = match[1] || match[2] || match[3] || match[4];
        node.append(line.slice(start, match.index), emphasis);
        start = match.index + match[0].length;
      }
      // Drop a stranded closing emphasis mark, but keep multiplication (2 * 3).
      node.append(line.slice(start).replace(/(\p{L})\*{1,2}(?=\s|[.,!?;:]|$)/gu, '$1'));
    }

    const content = document.createDocumentFragment();
    let list, paragraph;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { list = paragraph = null; continue; }
      const item = line.match(/^(?:([-+*•])|(\d{1,9})[.)])\s+(.+)$/);
      if (item) {
        const type = item[1] ? 'ul' : 'ol';
        if (list?.localName !== type) {
          list = document.createElement(type);
          if (item[2]) list.start = Number(item[2]);
          content.append(list);
        }
        const li = document.createElement('li');
        inline(li, item[3]);
        list.append(li);
        paragraph = null;
      } else {
        list = null;
        const heading = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
        if (heading) {
          const h = document.createElement('h3');
          inline(h, heading[1]);
          content.append(h);
          paragraph = null;
        } else {
          if (!paragraph) { paragraph = document.createElement('p'); content.append(paragraph); }
          else paragraph.append(document.createElement('br'));
          inline(paragraph, line);
        }
      }
    }
    bubble.replaceChildren(content);
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    const msg = input.value.trim();
    const send = form.querySelector('button');
    if (!msg || send.disabled) return;
    if (!navigator.onLine) return ctx.toast('AI Coach memerlukan koneksi internet.');
    send.disabled = true;

    // Add user message
    const userDiv = document.createElement("div");
    userDiv.className = "chat-msg user";
    const userBubble = document.createElement('div');
    userBubble.className = 'bubble';
    userBubble.textContent = msg;
    stamp(userBubble);
    userDiv.append(userBubble);
    history.appendChild(userDiv);
    input.value = "";
    input.style.height = "auto";
    history.scrollTop = history.scrollHeight;

    // Add AI loading state
    const aiDiv = document.createElement("div");
    aiDiv.className = "chat-msg ai";
    aiDiv.innerHTML = `<div class="avatar">${icon("sparkles", 16)}</div><div class="bubble typing">Mengetik...</div>`;
    history.appendChild(aiDiv);
    history.scrollTop = history.scrollHeight;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({message:msg}), signal:AbortSignal.timeout(57000)
      });
      const data = await response.json();
      const bubble = aiDiv.querySelector('.bubble');
      if (response.ok && typeof data?.text === 'string' && data.text.trim()) {
        formatReply(bubble, data.text);
      } else {
        bubble.textContent = (typeof data?.error === 'string' && data.error) || 'AI Coach belum tersedia. Coba lagi nanti.';
      }
    } catch {
      aiDiv.querySelector('.bubble').textContent = 'AI Coach tidak dapat dijangkau. Periksa koneksi dan coba lagi beberapa saat lagi.';
    } finally {
      send.disabled = false;
      const reply = aiDiv.querySelector('.bubble');
      reply.classList.remove('typing');
      stamp(reply);
    }
    history.scrollTop = history.scrollHeight;
  };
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
    lastSaved = e.newValue;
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
    stamp = today(d);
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
