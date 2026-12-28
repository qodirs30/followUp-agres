import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import {
  GlassNav, GlassAgentTabBar, GlassInput, GlassButton, GlassSegmented,
  GlassCard, GlassSheet, GlassAlert,
} from '@zakisheriff/liquid-glass';
import '@zakisheriff/liquid-glass/styles.css';
import './glass-theme.css';

const red = '#bd1824';
const nav = createRoot(document.querySelector('#navigation'));
const overlay = createRoot(document.body.appendChild(document.createElement('div')));
const pages = new Map();

// The CRM owns the route. Unmount islands before replacing its DOM so that
// the glass library can release its observers and pointer listeners.
export function clearPage() {
  for (const root of pages.values()) root.unmount();
  pages.clear();
  overlay.render(null);
}

function mount(host, element) {
  if (!pages.has(host)) pages.set(host, createRoot(host));
  const root = pages.get(host);
  flushSync(() => root.render(element));
}

// Only the local SVG icon catalog supplies markup. All application data is text.
const glyph = svg => <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
let navigation;
export function navigate(tabs, id, icon) {
  navigation = {
    items: tabs.map(([, label, name]) => ({ label, icon: glyph(icon(name, 21)) })),
    activeIndex: tabs.findIndex(([key]) => key === id),
    onChange: index => { location.hash = tabs[index][0]; },
    'aria-label': 'Navigasi utama',
  };
  nav.render(<GlassNav {...navigation} />);
}

export function addButton(host, label, icon, onClick, attrs) {
  mount(host, <GlassButton type="button" variant="filled" tint={red} icon={glyph(icon('plus',18))}
    onClick={onClick} {...attrs}>{label}</GlassButton>);
}

export function metric(host, label, value, svg, theme, caption) {
  mount(host, <GlassCard className="metric" padding="var(--metric-pad)" radius="20px">
    <div className="metric-top"><span className={`tile-icon ${theme}`}>{glyph(svg)}</span>{label}</div>
    <strong className="metric-value mono">{value}</strong><small>{caption}</small>
  </GlassCard>);
}

export function queueTabs(host, queue, done, isDone, onChange) {
  mount(host, <GlassSegmented aria-label="Tampilkan antrean" value={Number(isDone)}
    options={[`Antrean (${queue})`, `Sudah di-WA (${done})`]} onChange={onChange} />);
}

const statuses = ['all', 'active', 'issue_hold', 'done'];
export function search(host, view, draw) {
  const customer = 'status' in view;
  function update(query, status) {
    view.query = query;
    if (customer) view.status = status;
    render();
    draw();
  }
  function render() {
    mount(host, <>
      <GlassInput type="search" tint={red} aria-label={customer ? 'Cari customer' : 'Cari prospek'}
        placeholder={customer ? 'Nama, perusahaan, WA, atau laptop' : 'Perusahaan, PIC, atau catatan'}
        value={view.query} onChange={e => update(e.target.value, view.status)} />
      {customer && <GlassSegmented aria-label="Filter status" options={['Semua','Aktif','Kendala','Selesai']}
        value={statuses.indexOf(view.status)} onChange={i => update(view.query, statuses[i])} />}
    </>);
  }
  render();
  return () => update('', 'all');
}

export function confirmAction(title, message, label, onSelect) {
  overlay.render(<GlassAlert open title={title} message={message} onClose={() => overlay.render(null)}
    actions={[{label:'Batal', role:'cancel'}, {label,role:'destructive',onSelect}]} />);
}

export function previewMessage(name, phone, message, send) {
  const trigger = document.activeElement;
  const background = document.querySelectorAll('.topbar, #navigation, #main, .app-footer, .skip');
  function Preview() {
    React.useEffect(() => {
      background.forEach(el => el.inert = true);
      return () => {
        background.forEach(el => el.inert = false);
        if (!document.querySelector('dialog[open]')) trigger?.focus({preventScroll:true});
      };
    }, []);
    const close = () => overlay.render(null);
    return <GlassSheet open onClose={close} aria-label="Pratinjau WhatsApp">
      <div className="recipient"><img src="./assets/whatsapp.png" alt="WhatsApp" width="24" height="24" />
        <div><b>{name}</b><small className="mono">+{phone}</small></div></div>
      <div className="preview-text">{message}</div>
      <div className="preview-actions"><GlassButton onClick={close}>Batal</GlassButton>
        <GlassButton id="launch" variant="filled" tint={red} onClick={() => { flushSync(close); send(); }}>Kirim WA</GlassButton></div>
    </GlassSheet>;
  }
  overlay.render(<Preview />);
}

// The package's single-line agent field is for quick mobile questions. The
// full composer remains available for multiline messages and keyboard users.
export function mobileCoach(host, form, input, icon) {
  function Agent() {
    const [draft, setDraft] = useState(input.value);
    const expand = (newline = false) => {
      const field = host.querySelector('input');
      host.hidden = true;
      input.focus();
      input.setSelectionRange(field.selectionStart, field.selectionEnd);
      if (newline && input.value.length < input.maxLength) input.setRangeText('\n',input.selectionStart,input.selectionEnd,'end');
      input.oninput();
    };
    React.useEffect(() => {
      const sync = () => {
        if (input.value.includes('\n')) host.hidden = true;
        setDraft(input.value);
      };
      input.addEventListener('input', sync);
      return () => input.removeEventListener('input', sync);
    }, []);
    return <div onKeyDownCapture={e => {
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      if (e.repeat || e.nativeEvent.isComposing || e.shiftKey || e.ctrlKey) e.preventDefault();
      if (!e.repeat && !e.nativeEvent.isComposing && e.ctrlKey && e.shiftKey) expand(true);
    }}>
      <GlassAgentTabBar {...navigation} fade={false} value={draft}
        items={navigation.items.map(item => ({...item, activeIcon:item.icon, leading:glyph(icon('plus',20)), placeholder:'Tanya AI Coach…'}))}
        onLeadingClick={() => expand()} onValueChange={text => {
          input.value = text.slice(0, input.maxLength);
          setDraft(input.value);
        }} onSubmit={() => form.requestSubmit()} />
    </div>;
  }
  mount(host, <Agent />);
}
