// Database and settings views. Persistence, dialogs and the shell are owned by ctx.
const segments = Object.freeze({ b2c: "B2C Retail", b2b: "B2B Korporasi" });
const statuses = Object.freeze({
  active: "Aktif",
  issue_hold: "Hold: Kendala Unit",
  done: "Selesai",
});
const dbViews = new WeakMap();
const vars = ["nama", "perusahaan", "produk", "sales", "toko", "catatan"];
const wibFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const logFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  dateStyle: "medium",
  timeStyle: "short",
});
const pad = (n) => String(n).padStart(2, "0");
const isYmd = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const isInstant = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
    v,
  ) &&
  isYmd(v.slice(0, 10)) &&
  Number.isFinite(Date.parse(v));

function normalizePhone(raw) {
  if (typeof raw !== "string" || !/^\+?[\d\s().-]+$/.test(raw.trim()))
    return "";
  const digits = raw.replace(/\D/g, "").replace(/^0/, "62");
  return /^628\d{7,11}$/.test(digits) ? digits : "";
}

function statusOf(c, today) {
  if (c.status === "done" || c.status === "issue_hold") return c.status;
  const date = new Date(c.lastContactedAt);
  if (!Number.isNaN(date.valueOf()) && wibFormatter.format(date) === today)
    return "contacted_today";
  return "active";
}

function commit(ctx, change, message, close = true, restore = false) {
  const prev = Object.fromEntries(
    Object.keys(change).map((k) => [k, ctx.state[k]]),
  );
  Object.assign(ctx.state, change);
  let ok = false;
  try {
    ok = ctx.save(restore);
  } catch {
    /* Includes disabled storage and quota errors. */
  }
  if (!ok) {
    Object.assign(ctx.state, prev);
    ctx.toast(
      "Data belum tersimpan. Periksa ruang penyimpanan browser.",
    );
    return false;
  }
  if (close) ctx.close();
  ctx.toast(message);
  return true;
}

function field(label, control, wide = false) {
  return `<label class="mg-field${wide ? " mg-full" : ""}"><span>${label}</span>${control}</label>`;
}

function input(ctx, name, value, attrs = "") {
  return `<input name="${name}" value="${ctx.esc(String(value ?? ""))}" ${attrs}>`;
}

function err(form, message) {
  form.querySelector(".mg-error").textContent = message;
}

function heading(tag, title, subtitle, action = "") {
  return `<header class="mg-head"><div><div class="eyebrow">${tag}</div><h1 class="page-heading">${title}</h1><p>${subtitle}</p></div>${action}</header>`;
}

function sectionTitle(ctx, glyph, title, sub) {
  return `<div class="mg-section-head"><span class="mg-icon">${ctx.icon(glyph, 20)}</span><div><h2>${title}</h2><p>${sub}</p></div></div>`;
}

export function renderDatabase(ctx) {
  const { root, state, icon, esc } = ctx;
  const view = dbViews.get(root) || { query: "", status: "all" };
  dbViews.set(root, view);
  root.innerHTML = `<div class="mg-page">${heading("MANAJEMEN CUSTOMER", "Database Customer", "Pelanggan yang sudah membeli, baik perorangan maupun perusahaan. Belum ada transaksi? Catat di Sales Projek.", `<button type="button" class="btn primary mg-add" data-add>${icon("plus", 17)} Tambah Customer</button>`)}
    <section class="crm-overview" aria-label="Ringkasan CRM lokal"><div><small>Customer pembelian</small><strong>${state.customers.length}</strong></div><div><small>Hold kendala unit</small><strong>${state.customers.filter(c=>c.status==='issue_hold').length}</strong></div><a href="#projek"><small>Prospek B2B terbuka ↗</small><strong>${state.projects.filter(p=>!['menang','gagal'].includes(p.stage)).length}</strong></a></section>
    <section class="panel mg-db"><div class="mg-tools"><label class="mg-search">${icon("search", 18)}<input type="search" aria-label="Cari customer" placeholder="Cari nama, perusahaan, nomor WA, atau tipe laptop..." value="${esc(view.query)}"></label>
    <div class="mg-filters" aria-label="Filter status">${Object.entries({ all: "Semua", active: "Aktif", issue_hold: "Hold Kendala", done: "Selesai" })
      .map(
        ([key, label]) =>
          `<button type="button" data-filter="${key}" aria-pressed="${view.status === key}">${label}</button>`,
      )
      .join("")}</div></div>
    <div class="mg-results-meta"><span>DAFTAR CUSTOMER</span><span class="mono" data-count aria-live="polite"></span></div><div data-list></div></section></div>`;
  const list = root.querySelector("[data-list]");
  function draw() {
    const query = view.query.trim().toLocaleLowerCase("id-ID");
    const numberQuery = /^[+\d\s().-]+$/.test(query)
      ? query.replace(/\D/g, "").replace(/^0/, "62")
      : "";
    const today = ctx.today();
    const rows = state.customers.filter((c) => {
      // Contacted today is an activity, not a closed customer lifecycle.
      const matchesStatus = view.status === 'all' || c.status === view.status;
      const matchesQuery =
        [c.name, c.company, c.product, c.phone].some((v) =>
          v?.toLocaleLowerCase("id-ID").includes(query),
        ) ||
        (numberQuery && c.phone.includes(numberQuery));
      return matchesStatus && matchesQuery;
    });
    root.querySelector("[data-count]").textContent = `${rows.length} customer`;
    if (!rows.length) {
      const empty = !state.customers.length;
      list.innerHTML = `<div class="mg-empty"><span class="mg-icon mg-empty-icon">${icon(empty ? "users" : "search", 26)}</span><h3>${empty ? "Belum ada customer" : "Customer tidak ditemukan"}</h3><p>${empty ? "Tambahkan customer pertama untuk mulai menjadwalkan follow-up." : "Coba kata kunci lain atau tampilkan semua status."}</p><button type="button" class="btn secondary" ${empty ? "data-add" : "data-reset"}>${empty ? "Tambah Customer" : "Reset pencarian"}</button></div>`;
      return;
    }
    list.innerHTML = rows
      .map((c) => {
        const st = statusOf(c, today);
        const initials = c.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => [...w][0])
          .join("")
          .toLocaleUpperCase("id-ID");
        const badgeText =
          c.status === "issue_hold"
            ? "Hold: Kendala Unit"
            : c.status === "done"
              ? "Selesai"
              : st === "contacted_today"
                ? "Sudah di-WA"
                : "Aktif";
        const badgeClass =
          c.status === "issue_hold"
            ? "late"
            : c.status === "done" || st === "contacted_today"
              ? "good"
              : "due";
        return `<button class="mg-row" type="button" data-customer="${esc(c.id)}"><span class="mg-avatar" aria-hidden="true">${esc(initials)}</span><span class="mg-row-main"><strong>${esc(c.name)}</strong> ${c.company ? `<small class="mg-comp">· ${esc(c.company)}</small>` : ""}<span>${esc(c.product)}</span><small class="mono">${esc(c.phone)}</small></span><span class="mg-row-end"><span class="mg-badge ${badgeClass}">${badgeText}</span><small>${c.status === "done" ? "Selesai total" : c.status === "issue_hold" ? "Dalam penanganan" : `Berikut: <span class="mono">${esc(ctx.formatDate(c.nextFollowUpDate))}</span>`}</small></span><span class="mg-chevron" aria-hidden="true">›</span></button>`;
      })
      .join("");
  }
  const page = root.querySelector(".mg-page");
  page.querySelector("input").addEventListener("input", (e) => {
    view.query = e.target.value;
    draw();
  });
  page.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.hasAttribute("data-add")) return openCustomer(ctx);
    if (btn.hasAttribute("data-customer"))
      return openCustomer(
        ctx,
        state.customers.find((c) => c.id === btn.dataset.customer),
      );
    if (btn.hasAttribute("data-reset")) {
      view.status = "all";
      view.query = "";
      page.querySelector("input").value = "";
    } else if (btn.hasAttribute("data-filter"))
      view.status = btn.dataset.filter;
    else return;
    page
      .querySelectorAll("[data-filter]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.filter === view.status),
      );
    draw();
  });
  draw();
}

export function openCustomer(ctx, customer = null) {
  const { esc, state } = ctx;
  const c = customer || {};
  const purchase = c.purchaseDate || ctx.today();
  const history = (c.history || []).slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const box = ctx.modal(
    customer ? "Detail customer" : "Tambah Customer",
    `<form class="mg-form mg-customer-form"><div class="mg-customer-fields"><div class="mg-grid">
    ${field("Segmen", `<select name="segment"><option value="b2c" ${c.segment === "b2b" ? "" : "selected"}>B2C (Retail / Perorangan)</option><option value="b2b" ${c.segment === "b2b" ? "selected" : ""}>B2B (Korporasi / Instansi)</option></select>`)}
    ${field("Status customer", `<select name="status"><option value="active" ${c.status === "issue_hold" || c.status === "done" ? "" : "selected"}>Aktif (Normal)</option><option value="issue_hold" ${c.status === "issue_hold" ? "selected" : ""}>Hold: Kendala Unit (Kecualikan Antrean)</option><option value="done" ${c.status === "done" ? "selected" : ""}>Selesai Total</option></select>`)}
    ${field("Nama customer", input(ctx, "name", c.name, 'required maxlength="160" autocomplete="name" placeholder="Nama lengkap"'), true)}
    ${field("Perusahaan <small>Opsional untuk B2B</small>", input(ctx, "company", c.company, 'maxlength="160" placeholder="Nama PT / Instansi"'))}
    ${field("Nomor WhatsApp", input(ctx, "phone", c.phone, 'type="tel" required maxlength="36" autocomplete="tel" placeholder="0812 3456 7890"'))}
    ${field("Produk", input(ctx, "product", c.product, 'required maxlength="300" placeholder="Merek dan tipe laptop"'), true)}
    ${field("Tanggal pembelian", input(ctx, "purchaseDate", purchase, 'type="date" required'))}
    ${field("Follow-up berikutnya", input(ctx, "nextFollowUpDate", c.nextFollowUpDate || ctx.addDays(purchase, 3), 'type="date" required'))}
    ${field("Catatan <small>Opsional</small>", `<textarea name="notes" rows="2" maxlength="10000" placeholder="Catatan servis atau permintaan khusus">${esc(c.notes || "")}</textarea>`, true)}</div>
    ${customer ? `<details class="mg-history"><summary>Riwayat follow-up <span class="mono">${history.length}</span></summary>${history.length ? `<ol>${history.map((l) => `<li><strong>${esc(l.templateUsed)}</strong><small class="mono">${esc(logFormatter.format(new Date(l.date)))} WIB</small>${l.note ? `<p>${esc(l.note)}</p>` : ""}`).join("")}</ol>` : "<p>Belum ada follow-up yang tercatat.</p>"}</details>` : ""}
    </div><div class="mg-customer-footer"><div class="mg-error" role="alert"></div><div class="mg-actions">${customer ? '<button type="button" class="btn ghost mg-danger-link" data-delete>Hapus</button>' : ""}<button type="button" class="btn secondary" data-cancel>Batal</button><button type="submit" class="btn primary">${customer ? "Simpan perubahan" : "Simpan customer"}</button></div></div></form>`,
  );
  const form = box.querySelector("form"),
    f = form.elements;
  box.querySelector("[data-cancel]").onclick = () => ctx.close();
  let autoDate = !customer;
  f.nextFollowUpDate.oninput = () => {
    autoDate = !f.nextFollowUpDate.value;
  };
  f.purchaseDate.oninput = () => {
    if (autoDate && isYmd(f.purchaseDate.value))
      f.nextFollowUpDate.value = ctx.addDays(f.purchaseDate.value, 3);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const phone = normalizePhone(f.phone.value),
      name = f.name.value.trim(),
      product = f.product.value.trim();
    if (!name || !product)
      return err(form, "Nama customer dan produk wajib diisi.");
    if (!phone) {
      f.phone.focus();
      return err(
        form,
        "Masukkan nomor WhatsApp Indonesia yang valid, misalnya 0812 3456 7890.",
      );
    }
    if (
      !isYmd(f.purchaseDate.value) ||
      !isYmd(f.nextFollowUpDate.value) ||
      f.nextFollowUpDate.value < f.purchaseDate.value
    )
      return err(
        form,
        "Tanggal follow-up tidak boleh sebelum tanggal pembelian.",
      );
    const record = {
      ...(customer || {
        id: ctx.uid(),
        createdAt: new Date().toISOString(),
        history: [],
      }),
      segment: f.segment.value,
      status: f.status.value,
      name,
      company: f.company.value.trim(),
      phone,
      product,
      purchaseDate: f.purchaseDate.value,
      nextFollowUpDate: f.nextFollowUpDate.value,
      notes: f.notes.value.trim(),
    };
    const customers = customer
      ? state.customers.map((old) => (old.id === c.id ? record : old))
      : [record, ...state.customers];
    commit(
      ctx,
      { customers },
      customer ? "Perubahan customer tersimpan." : "Customer ditambahkan.",
    );
  };
  if (customer)
    box.querySelector("[data-delete]").onclick = () => {
      const dialog = ctx.modal(
        "Hapus customer?",
        `<div class="mg-form"><p class="mg-copy">Data <strong>${esc(c.name)}</strong> beserta seluruh riwayat follow-up akan dihapus dari perangkat ini. Tindakan ini tidak bisa dibatalkan.</p><div class="mg-actions"><button type="button" class="btn secondary" data-back>Batal</button><button type="button" class="btn mg-danger" data-confirm>Ya, hapus customer</button></div></div>`,
      );
      dialog.querySelector("[data-back]").onclick = () =>
        openCustomer(ctx, customer);
      dialog.querySelector("[data-confirm]").onclick = () =>
        commit(
          ctx,
          { customers: state.customers.filter((old) => old.id !== c.id) },
          "Customer dihapus.",
        );
    };
}

function editTemplate(ctx, template = null) {
  const { esc, state } = ctx;
  const box = ctx.modal(
    template ? "Edit template" : "Tambah template",
    `<form class="mg-form">${field("Segmen", `<select name="segment"><option value="b2c" ${template?.segment === "b2b" ? "" : "selected"}>B2C Retail</option><option value="b2b" ${template?.segment === "b2b" ? "selected" : ""}>B2B Korporasi</option></select>`)}
    ${field("Tahap hari", `<input type="number" name="stage" min="1" max="999" value="${template?.stage || 3}" required>`)}
    ${field("Judul template", input(ctx, "title", template?.title, 'required maxlength="180" placeholder="Misalnya: B2C Cek Kondisi (H+3)"'))}
    ${field("Isi pesan", `<textarea name="body" required rows="5" maxlength="16000" placeholder="Halo Kak {nama}...">${esc(template?.body || "")}</textarea>`)}<div class="mg-var-list" aria-label="Sisipkan variabel">${vars.map((v) => `<button type="button" data-var="${v}" title="Sisipkan {${v}}">{${v}}</button>`).join("")}</div>
    <section class="template-assist"><button type="button" class="btn secondary" data-polish>${ctx.icon('sparkles',16)} Rapikan dengan AI</button><p class="subtext">Hanya draf dan segmen dikirim ke Gemini. Gunakan variabel, bukan data pribadi.</p><p role="status" data-ai-status></p><div data-suggestion hidden><strong>Usulan AI</strong><p data-result></p><button type="button" class="btn secondary" data-apply>Gunakan usulan</button> <button type="button" class="btn ghost" data-discard>Abaikan</button></div></section>
    <div class="mg-preview"><span class="mg-kicker">PRATINJAU · DATA CONTOH</span><p data-preview></p></div><div class="mg-error" role="alert"></div><div class="mg-actions"><button type="button" class="btn secondary" data-cancel>Batal</button><button type="submit" class="btn primary">Simpan template</button></div></form>`,
  );
  const form = box.querySelector("form"),
    f = form.elements,
    body = f.body;
  const preview = () => {
    box.querySelector("[data-preview]").textContent = body.value
      ? ctx.renderTemplate(
          body.value,
          {
            name: "Dina",
            company: "CV Mandiri",
            product: "Asus Vivobook 14",
            notes: "untuk kuliah",
          },
          {
            ...state.profile,
            salesName: state.profile.salesName || "Sales",
          },
        )
      : "Pratinjau pesan akan muncul di sini.";
  };
  const polish = form.querySelector('[data-polish]'), suggestion = form.querySelector('[data-suggestion]'), status = form.querySelector('[data-ai-status]'), result = form.querySelector('[data-result]');
  const snapshot = () => JSON.stringify([body.value,f.segment.value]);
  let original;
  function clearProposal() { suggestion.hidden = true; result.textContent = ''; status.textContent = ''; }
  body.oninput = () => { clearProposal(); preview(); };
  f.segment.onchange = clearProposal;
  form.querySelector('[data-discard]').onclick = clearProposal;
  form.querySelector('[data-apply]').onclick = () => {
    if (snapshot() !== original) { clearProposal(); return; }
    body.value = result.textContent; body.oninput(); body.focus();
  };
  polish.onclick = async () => {
    clearProposal();
    const message = body.value.trim();
    if (!message || message.length > 4000) { status.textContent = 'Tulis draf 1–4000 karakter terlebih dahulu.'; return; }
    if (!navigator.onLine) { status.textContent = 'AI perlu internet. Draf tetap bisa diedit dan disimpan.'; return; }
    original = snapshot(); polish.disabled = true; status.textContent = 'Sedang merapikan draf…';
    try {
      const response = await fetch('/api/chat', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'polish',message,segment:f.segment.value}),signal:AbortSignal.timeout(57000)});
      const data = await response.json();
      if (!form.isConnected || !box.open || snapshot() !== original) { status.textContent='Draf berubah. Klik Rapikan untuk membuat usulan baru.'; return; }
      if (!response.ok || typeof data.text !== 'string' || !data.text.trim() || data.text.length > body.maxLength) throw Error(typeof data.error === 'string' ? data.error : 'AI belum dapat merapikan draf.');
      const tokens = text => [...new Set(text.match(/\{[^{}\s]+\}/g) || [])].sort().join('|');
      if (tokens(message) !== tokens(data.text)) throw Error('Variabel usulan berbeda dari draf. Coba lagi atau lanjutkan menyunting manual.');
      result.textContent = data.text.trim(); suggestion.hidden = false; status.textContent = 'Bandingkan dengan draf di atas sebelum memakai usulan.';
    } catch (error) { status.textContent = `${error.name==='Error' ? error.message : 'Tidak dapat terhubung ke AI.'} Draf asli tetap tersimpan di editor.`; }
    finally { polish.disabled = false; }
  };
  preview();
  box.querySelectorAll("[data-var]").forEach((chip) => {
    chip.onclick = () => {
      const val = `{${chip.dataset.var}}`;
      if (
        body.value.length -
          (body.selectionEnd - body.selectionStart) +
          val.length >
        body.maxLength
      )
        return;
      body.setRangeText(val, body.selectionStart, body.selectionEnd, "end");
      body.focus();
      body.oninput();
    };
  });
  box.querySelector("[data-cancel]").onclick = () => ctx.close();
  form.onsubmit = (e) => {
    e.preventDefault();
    const title = f.title.value.trim(),
      text = body.value.trim();
    if (!title || !text)
      return err(form, "Nama template dan isi pesan wajib diisi.");
    const next = {
      id: template?.id || ctx.uid(),
      segment: f.segment.value,
      stage: Number(f.stage.value) || 3,
      title,
      body: text,
    };
    const templates = template
      ? state.templates.map((t) => (t.id === template.id ? next : t))
      : [...state.templates, next];
    commit(ctx, {
      templates,
      selectedTemplate: state.selectedTemplate || next.id,
    }, "Template pesan tersimpan.");
  };
}

function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

function toCsv(customers) {
  const keys = [
    "id",
    "segment",
    "status",
    "name",
    "company",
    "phone",
    "product",
    "purchaseDate",
    "nextFollowUpDate",
    "notes",
    "lastContactedAt",
    "createdAt",
    "history",
  ];
  function cell(value) {
    let text = String(value ?? "");
    if (/^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return (
    "\uFEFF" +
    [
      keys,
      ...customers.map((c) =>
        keys.map((k) => (k === "history" ? JSON.stringify(c.history) : c[k])),
      ),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}

export function parseBackup(raw) {
  const fail = (field) => {
    throw new Error(`Data backup tidak valid: ${field}.`);
  };
  const object = (v, k) =>
    v && typeof v === "object" && !Array.isArray(v) ? v : fail(k);
  const text = (v, k, max, empty = false) =>
    typeof v === "string" && v.length <= max && (empty || v.trim())
      ? v
      : fail(k);
  const num = (v, k, min, max) =>
    Number.isInteger(v) && v >= min && v <= max ? v : fail(k);
  const date = (v, k) => (isYmd(v) ? v : fail(k));
  const stamp = (v, k) => (isInstant(v) || v === null ? v : fail(k));
  const array = (v, k, max) => (Array.isArray(v) && v.length <= max ? v : fail(k));
  const distinct = (seen, id, k) => {
    text(id, k, 256);
    if (seen.has(id)) fail(k + " duplikat");
    seen.add(id);
    return id;
  };
  object(raw, "struktur file");
  const p = object(raw.profile, "profil");
  const profile = {
    salesName: text(p.salesName, "nama sales", 160),
    storeName: text(p.storeName, "nama toko", 200),
    dailyTarget: num(p.dailyTarget, "target harian", 1, 9999),
    suggestedHour: num(p.suggestedHour, "jam anjuran", 0, 23),
    suggestedMinute: num(p.suggestedMinute, "menit anjuran", 0, 59),
  };
  const templateIds = new Set(),
    customerIds = new Set();
  const templates = array(raw.templates, "daftar template", 10000).map((t) => {
    object(t, "template");
    return {
      id: distinct(templateIds, t.id, "ID template"),
      segment: t.segment === "b2b" ? "b2b" : "b2c",
      stage: Number.isInteger(t.stage) ? t.stage : 3,
      title: text(t.title, "judul template", 180),
      body: text(t.body, "isi template", 16000),
    };
  });
  if (!templates.length) fail("daftar template kosong");
  const selectedTemplate = raw.selectedTemplate ?? templates[0].id;
  if (!templateIds.has(selectedTemplate)) fail("template terpilih");
  const customers = array(raw.customers, "daftar customer", 100000).map((c) => {
    object(c, "customer");
    const phone = normalizePhone(c.phone);
    if (
      !phone ||
      !["active", "issue_hold", "done"].includes(c.status) ||
      typeof c.status !== "string"
    )
      fail("nomor WA atau status customer");
    const record = {
      id: distinct(customerIds, c.id, "ID customer"),
      segment: c.segment === "b2b" ? "b2b" : "b2c",
      status: c.status,
      name: text(c.name, "nama customer", 160),
      company: c.company !== undefined ? text(c.company, "perusahaan", 160, true) : "",
      phone,
      product: text(c.product, "produk", 300),
      purchaseDate: date(c.purchaseDate, "tanggal pembelian"),
      nextFollowUpDate: date(c.nextFollowUpDate, "jadwal follow-up"),
      createdAt: stamp(c.createdAt, "waktu pembuatan"),
      history: array(c.history, "riwayat follow-up", 100000).map((l) => {
        object(l, "entri riwayat");
        const log = {
          date: stamp(l.date, "waktu follow-up"),
          templateUsed: text(l.templateUsed, "template riwayat", 16000),
        };
        if (l.note !== undefined)
          log.note = text(l.note, "catatan riwayat", 10000, true);
        return log;
      }),
    };
    if (c.notes !== undefined)
      record.notes = text(c.notes, "catatan customer", 10000, true);
    if (c.lastContactedAt !== undefined && c.lastContactedAt !== null)
      record.lastContactedAt = stamp(c.lastContactedAt, "waktu kontak terakhir");
    if (record.nextFollowUpDate < record.purchaseDate)
      fail("urutan tanggal customer");
    return record;
  });
  const lastBackupAt = raw.lastBackupAt !== undefined ? stamp(raw.lastBackupAt, "waktu backup terakhir") : null;
  // Older backups contain purchases only. A B2B purchase is not a sales lead.
  const projectIds = new Set();
  const projects = array(raw.projects === undefined ? [] : raw.projects, "prospek projek", 100000).map(item => {
    const v = object(item, "prospek");
    if (!["prospek", "proposal", "negosiasi", "menang", "gagal"].includes(v.stage)) fail("tahap prospek");
    return { id: distinct(projectIds, v.id, "ID prospek"), company: text(v.company, "perusahaan prospek", 300),
      name: text(v.name ?? '', "PIC prospek", 200, true), stage: v.stage,
      notes: text(v.notes ?? '', "catatan prospek", 10000, true), nextDate: v.nextDate ? date(v.nextDate, "jadwal prospek") : '' };
  });
  return { profile, templates, customers, projects, selectedTemplate, lastBackupAt };
}

export function renderSettings(ctx) {
  const { root, state, esc, icon } = ctx,
    p = state.profile;
  const backupAge = state.lastBackupAt
    ? Math.round((Date.now() - Date.parse(state.lastBackupAt)) / 60000)
    : null;
  const backupText =
    backupAge === null
    ? "Belum pernah dibackup di perangkat ini."
    : backupAge < 1
      ? "Baru saja dibackup."
      : backupAge < 60
        ? `Terakhir dibackup ${backupAge} menit yang lalu.`
        : `${Math.round(backupAge / 60)} jam yang lalu.`;

  root.innerHTML = `<div class="mg-page">${heading("PREFERENSI", "Pengaturan", "Atur profil sales, template pesan, dan cadangan data lokal.")}
    <section class="mg-card panel">${sectionTitle(ctx, "user", "Profil & Target", "Personalisasi pesan dan ritme follow-up harian.")}<form class="mg-form" data-profile><div class="mg-grid">
    ${field("Nama sales", input(ctx, "salesName", p.salesName, 'required maxlength="160" autocomplete="given-name" placeholder="Nama sales"'))}${field("Nama toko", input(ctx, "storeName", p.storeName, 'required maxlength="200" autocomplete="organization"'))}
    ${field("Target harian <small>customer / hari</small>", input(ctx, "dailyTarget", p.dailyTarget, 'type="number" min="1" max="9999" step="1" required'))}${field("Jam anjuran <small>WIB</small>", input(ctx, "suggestedTime", `${pad(p.suggestedHour)}:${pad(p.suggestedMinute)}`, 'type="time" step="60" required'))}</div>
    <div class="mg-error" role="alert"></div><div class="mg-actions"><button type="submit" class="btn primary">Simpan profil</button></div></form></section>
    <section class="mg-card panel">${sectionTitle(ctx, "message-square", "Template Pesan WA B2C & B2B", "Siapkan pesan personal per segmen dan tahap.")}<div class="mg-templates">${state.templates
      .map(
        (t, i) =>
          `<button type="button" data-template="${i}" class="mg-template"><span class="mg-index mono">${pad(i + 1)}</span><span class="mg-row-main"><strong>[${t.segment.toUpperCase()}] ${esc(t.title)}</strong><small>${esc(t.body)}</small></span><span class="mg-edit">Edit</span></button>`,
      )
      .join("")}</div><button type="button" class="btn secondary" data-new>${icon("plus", 16)} Tambah template</button></section>
    <section class="mg-card panel">${sectionTitle(ctx, "database", "Backup & Restore Data", "Simpan salinan data atau pindahkan ke perangkat lain.")}<p class="mg-local">Data tersimpan lokal di perangkat. <b>${backupText}</b></p><div class="mg-backup-actions"><button type="button" class="btn secondary" data-json>Export JSON</button><button type="button" class="btn secondary" data-import>Import JSON</button><button type="button" class="btn secondary" data-csv>Export CSV</button><input type="file" accept="application/json,.json" hidden></div></section></div>`;
  const profile = root.querySelector("[data-profile]");
  profile.onsubmit = (e) => {
    e.preventDefault();
    const f = profile.elements,
      [suggestedHour, suggestedMinute] = f.suggestedTime.value
        .split(":")
        .map(Number);
    const next = {
      salesName: f.salesName.value.trim(),
      storeName: f.storeName.value.trim(),
      dailyTarget: f.dailyTarget.valueAsNumber,
      suggestedHour,
      suggestedMinute,
    };
    if (!next.salesName || !next.storeName)
      return err(profile, "Nama sales dan toko wajib diisi.");
    commit(ctx, { profile: next }, "Profil dan target harian tersimpan.", false);
  };
  root
    .querySelectorAll("[data-template]")
    .forEach((b) =>
      b.onclick = () =>
        editTemplate(ctx, state.templates[Number(b.dataset.template)]),
    );
  root.querySelector("[data-new]").onclick = () => editTemplate(ctx);
  root.querySelector("[data-json]").onclick = () => {
    const { profile, templates, customers, selectedTemplate, lastBackupAt } = state;
    const nowISO = new Date().toISOString();
    const slug = profile.salesName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    state.lastBackupAt = nowISO;
    ctx.save();
    download(
      JSON.stringify(
        { version: 3, profile, templates, customers, projects:state.projects, selectedTemplate, lastBackupAt: nowISO },
        null,
        2,
      ),
      `followup-${slug}-${ctx.today()}.json`,
      "application/json;charset=utf-8",
    );
    renderSettings(ctx);
    ctx.toast("Backup JSON berhasil di-export.");
  };
  root.querySelector("[data-csv]").onclick = () =>
    download(
      toCsv(state.customers),
      `agres-customer-${ctx.today()}.csv`,
      "text/csv;charset=utf-8",
    );
  const fileInput = root.querySelector("input[type=file]");
  root.querySelector("[data-import]").onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    try {
      if (file.size > 32 * 1024 * 1024)
        throw new Error("File terlalu besar. Maksimal 32 MB.");
      const raw = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
      const restored = parseBackup(raw);
      if (!fileInput.isConnected) return;
      const box = ctx.modal(
        "Pulihkan backup?",
        `<div class="mg-form"><p class="mg-copy">Backup berisi <strong>${restored.customers.length} customer</strong> , <strong>${restored.projects.length} prospek projek</strong>, dan <strong>${restored.templates.length} template</strong>. Seluruh data saat ini, termasuk pipeline projek, akan diganti.</p><p class="mg-copy">Export JSON terlebih dahulu jika ingin menyimpan data saat ini.</p><div class="mg-actions"><button type="button" class="btn secondary" data-cancel>Batal</button><button type="button" class="btn primary" data-restore>Pulihkan backup</button></div></div>`,
      );
      box.querySelector("[data-cancel]").onclick = () => ctx.close();
      box.querySelector("[data-restore]").onclick = () =>
        commit(ctx, restored, "Backup berhasil dipulihkan.", true, true);
    } catch (error) {
      ctx.toast(
        error instanceof SyntaxError
          ? "File bukan JSON yang valid. Data tidak diubah."
          : error.message || "Backup tidak dapat dibaca.",
      );
    }
  };
}