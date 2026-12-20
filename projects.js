const stages = { prospek: 'Prospek', proposal: 'Proposal', negosiasi: 'Negosiasi', menang: 'Menang', gagal: 'Gagal' };
const closed = stage => stage === 'menang' || stage === 'gagal';
const views = new WeakMap();
const stageOptions = selected => Object.entries(stages).map(([key, label]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`).join('');

function openDraft(ctx, project) {
  const templates = ctx.state.templates.filter(t => ['b2b-prospect', 'b2b-followup-proposal'].includes(t.id));
  if (!templates.length) return ctx.toast('Template prospek belum tersedia.');
  const preferred = project.stage === 'prospek' ? 'b2b-prospect' : 'b2b-followup-proposal';
  const box = ctx.modal(`Draf pesan · ${project.company}`, `<div class="mg-form"><label class="mg-field"><span>Template</span><select>${templates.map(t => `<option value="${ctx.esc(t.id)}" ${t.id === preferred ? 'selected' : ''}>${ctx.esc(t.title)}</option>`).join('')}</select></label>
    <label class="mg-field"><span>Pratinjau pesan</span><textarea readonly rows="10"></textarea></label><p>Pesan tidak dikirim otomatis.</p><div class="mg-actions"><button type="button" class="btn primary" data-copy>Salin draf</button></div></div>`);
  const select = box.querySelector('select'), preview = box.querySelector('textarea');
  const update = () => { preview.value = ctx.renderTemplate(templates.find(t => t.id === select.value).body, project, ctx.state.profile); };
  select.onchange = update;
  update();
  box.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(preview.value); ctx.toast('Draf disalin.'); }
    catch { preview.focus(); preview.select(); ctx.toast('Salin teks yang dipilih secara manual.'); }
  };
}

function openProject(ctx, existing, schedule = false) {
  const { esc } = ctx;
  const p = existing || { company: '', name: '', stage: 'prospek', nextDate: '', notes: '' };
  const box = ctx.modal(existing ? 'Edit prospek' : 'Tambah Prospek', `<form class="mg-form">
    <div class="mg-grid pj-fields">
      <label class="mg-field mg-full"><span>Perusahaan</span><input name="company" maxlength="300" required value="${esc(p.company)}"></label>
      <label class="mg-field"><span>Nama PIC (opsional)</span><input name="name" maxlength="200" value="${esc(p.name)}"></label>
      <label class="mg-field"><span>Tahap</span><select name="stage">${stageOptions(p.stage)}</select></label>
      <label class="mg-field mg-full"><span>Tindak lanjut berikutnya (opsional)</span><input type="date" max="9999-12-31" name="nextDate" value="${esc(p.nextDate)}"><small data-closed>Jadwal dikosongkan saat prospek ditutup.</small></label>
      <label class="mg-field mg-full"><span>Catatan (opsional)</span><textarea name="notes" maxlength="10000" rows="3">${esc(p.notes)}</textarea></label>
    </div><div class="mg-error" role="alert"></div><div class="mg-actions"><button type="button" class="btn secondary" data-cancel>Batal</button><button class="btn primary" type="submit">Simpan prospek</button></div></form>`);
  const form = box.querySelector('form');
  const f = form.elements;
  const sync = () => {
    const isClosed = closed(f.stage.value);
    f.nextDate.disabled = isClosed;
    box.querySelector('[data-closed]').hidden = !isClosed;
  };
  sync();
  f.stage.onchange = sync;
  box.querySelector('[data-cancel]').onclick = ctx.close;
  (schedule ? f.nextDate : f.company).focus();
  form.onsubmit = event => {
    event.preventDefault();
    const company = f.company.value.trim(), stage = f.stage.value;
    const nextDate = closed(stage) ? '' : f.nextDate.value;
    const error = form.querySelector('[role="alert"]');
    if (!company) { f.company.focus(); error.textContent = 'Perusahaan wajib diisi.'; return; }
    if (!Object.hasOwn(stages, stage) || (nextDate && !/^\d{4}-\d{2}-\d{2}$/.test(nextDate))) {
      error.textContent = 'Periksa tahap dan tanggal tindak lanjut.'; return;
    }
    const record = { id: existing ? p.id : ctx.uid(), company, name: f.name.value.trim(), stage, notes: f.notes.value.trim(), nextDate };
    const state = ctx.state, previous = state.projects;
    state.projects = existing ? previous.map(row => row.id === p.id ? record : row) : [record, ...previous];
    let saved = false;
    try { saved = ctx.save(); } finally { if (!saved) state.projects = previous; }
    if (!saved) { error.textContent = 'Prospek belum tersimpan. Coba lagi.'; return; }
    ctx.close();
    ctx.toast(existing ? 'Prospek diperbarui.' : 'Prospek ditambahkan.');
  };
}

export function renderProject(ctx) {
  const { root, icon, esc } = ctx;
  const view = views.get(root) || { query: '', stage: '' };
  views.set(root, view);
  root.innerHTML = `<div class="mg-page"><header class="mg-head"><div><div class="eyebrow">PENJUALAN B2B</div><h1 class="page-heading">Sales Projek</h1><p>Pantau peluang korporasi dari kontak pertama hingga keputusan akhir.</p></div><button type="button" class="btn primary" id="add-prospect">${icon('plus', 17)} Tambah Prospek</button></header>
    <section class="panel mg-db"><div class="mg-tools"><label class="mg-search">${icon('search', 18)}<input type="search" aria-label="Cari prospek" placeholder="Cari perusahaan, PIC, atau catatan..." value="${esc(view.query)}"></label><select class="pj-filter" aria-label="Filter tahap"><option value="">Semua tahap</option>${stageOptions(view.stage)}</select></div>
    <div class="mg-results-meta"><span>DAFTAR PROSPEK</span><span class="mono" aria-live="polite" data-count></span></div><div data-list></div></section></div>`;
  const list = root.querySelector('[data-list]');
  const draw = () => {
    const query = view.query.trim().toLocaleLowerCase('id-ID'), today = ctx.today();
    const rank = p => closed(p.stage) ? '2' : p.nextDate ? '0' + p.nextDate : '1';
    const rows = ctx.state.projects.filter(p => (!view.stage || p.stage === view.stage) && [p.company, p.name, p.notes].some(v => v.toLocaleLowerCase('id-ID').includes(query))).sort((a,b) => rank(a).localeCompare(rank(b)));
    root.querySelector('[data-count]').textContent = `${rows.length} prospek`;
    list.innerHTML = rows.map((p,i) => {
      const isClosed = closed(p.stage), due = p.nextDate && !isClosed && p.nextDate <= today;
      const date = isClosed ? 'Prospek ditutup' : !p.nextDate ? 'Belum dijadwalkan' : `${due ? p.nextDate < today ? 'Terlambat · ' : 'Hari ini · ' : ''}${ctx.formatDate(p.nextDate)}`;
      return `<article class="pj-row"><div class="pj-detail"><span class="pj-stage" data-stage="${esc(p.stage)}">${stages[p.stage]}</span><h2>${esc(p.company)}</h2>${p.name ? `<p>PIC: ${esc(p.name)}</p>` : ''}${p.notes ? `<p class="pj-notes">${esc(p.notes)}</p>` : ''}</div><div class="pj-follow"><span class="pj-date${due ? ' pj-due' : ''}">${icon(isClosed ? 'briefcase' : 'calendar-days', 16)} ${date}</span><div class="pj-buttons"><button type="button" class="btn secondary" data-draft data-row="${i}">Draf pesan</button>${!isClosed ? `<button type="button" class="btn secondary" data-schedule data-row="${i}">Jadwalkan</button>` : ''}<button type="button" class="btn secondary" data-row="${i}" aria-label="Edit prospek ${esc(p.company)}">Edit</button></div></div></article>`;
    }).join('') || `<div class="mg-empty">${icon('briefcase', 32)}<h3>${ctx.state.projects.length ? 'Tidak ada prospek yang cocok' : 'Belum ada prospek'}</h3><p>${ctx.state.projects.length ? 'Ubah kata kunci atau filter tahap.' : 'Tambahkan perusahaan pertama untuk mulai memantau peluang.'}</p></div>`;
    list.onclick = event => {
      const button = event.target.closest('button[data-row]');
      if (!button) return;
      const project = rows[Number(button.dataset.row)];
      if (button.hasAttribute('data-draft')) openDraft(ctx, project);
      else openProject(ctx, project, button.hasAttribute('data-schedule'));
    };
  };
  root.querySelector('#add-prospect').onclick = () => openProject(ctx);
  root.querySelector('input[type="search"]').oninput = e => { view.query = e.target.value; draw(); };
  root.querySelector('.pj-filter').onchange = e => { view.stage = e.target.value; draw(); };
  draw();
}
