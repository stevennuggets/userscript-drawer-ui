// drawer-ui.js: a right-side settings drawer for userscripts. No dependencies, one global: DrawerUI.
// Lives in a shadow root, so page CSS can't restyle it and its CSS can't touch the page.
// Use: @require this file, then DrawerUI.create({ title, state, sections, ... }). See README.md.
(function (root) {
  'use strict';
  const VERSION = '1.0.0';

  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.dim{position:fixed;inset:0;z-index:2147483645;background:rgba(6,8,12,.45);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .25s ease}
.dim.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;bottom:0;width:var(--w,340px);max-width:100vw;z-index:2147483647;display:flex;flex-direction:column;background:rgba(26,29,36,.94);color:#fff;font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;border-left:1px solid rgba(255,255,255,.08);box-shadow:-12px 0 32px rgba(0,0,0,.45);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);transform:translateX(100%);visibility:hidden;transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s linear .28s}
.drawer.open{transform:none;visibility:visible;transition:transform .28s cubic-bezier(.2,.8,.2,1)}
.head{padding:16px 18px 12px;border-bottom:1px solid rgba(255,255,255,.06)}
.title{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-weight:600;font-size:15px}
.muted{color:#9aa3b2;font-size:12.5px;font-weight:400}
.status{margin-top:4px}
.status:empty{display:none}
.tabs{display:flex;gap:4px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.06)}
.tab{flex:1;height:38px;border:0;border-radius:8px;background:transparent;color:#9aa3b2;font:17px system-ui,sans-serif;cursor:pointer;transition:background .15s,box-shadow .15s,transform .1s}
.tab:hover{background:rgba(255,255,255,.07)}
.tab:active{transform:scale(.94)}
.tab.on{background:rgba(255,255,255,.12);box-shadow:inset 0 -2px 0 var(--accent,#1a9fff)}
.body{flex:1;overflow:auto;padding:10px 10px 18px;scrollbar-width:thin;scrollbar-color:#3a404c transparent}
.card{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);border-radius:10px;margin:0 0 8px;overflow:hidden}
summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 14px;font-weight:600;cursor:pointer;transition:background .15s}
summary::-webkit-details-marker{display:none}
summary::after{content:'';margin-left:auto;width:7px;height:7px;border:solid #9aa3b2;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);transition:transform .2s}
details[open]>summary::after{transform:translateY(2px) rotate(-135deg)}
summary:hover{background:rgba(255,255,255,.05)}
.row,.pad{border-top:1px solid rgba(255,255,255,.05)}
.card>:first-child{border-top:0}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;cursor:pointer;transition:background .15s}
.row:hover,.row:focus-within{background:rgba(255,255,255,.055)}
.row.col{flex-direction:column;align-items:stretch;gap:8px}
.pad{padding:10px 14px}
.pad+.pad.btns{border-top:0;padding-top:0}
.line{display:flex;justify-content:space-between;gap:8px}
.val{color:#9aa3b2;font-weight:500;font-variant-numeric:tabular-nums}
.i{color:#9aa3b2;cursor:help}
.sw{appearance:none;-webkit-appearance:none;flex:none;width:40px;height:22px;margin:0;border-radius:11px;background:#3a404c;position:relative;cursor:pointer;transition:background .2s}
.sw::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#dfe3ea;transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.sw:checked{background:var(--accent,#1a9fff)}
.sw:checked::after{transform:translateX(18px);background:#fff}
input[type=range]{appearance:none;-webkit-appearance:none;width:100%;height:20px;margin:0;background:transparent;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(to right,var(--accent,#1a9fff) var(--p,0%),#3a404c var(--p,0%))}
input[type=range]::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:18px;height:18px;margin-top:-7px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(26,159,255,.35);transition:transform .12s}
input[type=range]:active::-webkit-slider-thumb{transform:scale(1.15)}
input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:#3a404c}
input[type=range]::-moz-range-progress{height:4px;border-radius:2px;background:var(--accent,#1a9fff)}
input[type=range]::-moz-range-thumb{width:18px;height:18px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(26,159,255,.35)}
select{width:100%;appearance:none;-webkit-appearance:none;padding:8px 30px 8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:#252a33 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%239aa3b2' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 11px center;color:#fff;font:inherit;cursor:pointer;transition:border-color .15s,background-color .15s}
select:hover{background-color:#2e3440;border-color:rgba(255,255,255,.16)}
option{background:#1a1d24}
.btn{display:block;width:100%;margin:0;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:#252a33;color:#fff;font:inherit;text-align:left;cursor:pointer;transition:background .15s,transform .08s}
.btn:hover{background:#2e3440}
.btn:active{transform:scale(.98)}
:focus-visible{outline:2px solid var(--accent,#1a9fff);outline-offset:2px}
summary:focus-visible{outline-offset:-2px;background:rgba(255,255,255,.07)}
.handle{position:fixed;top:12px;right:12px;z-index:2147483647;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(26,29,36,.9);color:#fff;font:600 12.5px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);transition:opacity .2s,transform .2s,background .15s}
.handle:hover{background:rgba(40,45,56,.95)}
.handle.hide,.handle.off{opacity:0;pointer-events:none;transform:translateX(8px)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}`;

  // h('tag', { class, title, onclick, ...props }, ...children): text children are set as text, never parsed as HTML
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kids.flat(Infinity).filter((x) => x != null && x !== false).map((x) => (x instanceof Node ? x : String(x))));
    return e;
  }
  const KEYS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keyup', 'wheel', 'contextmenu'];
  const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function create(o) {
    if (!o || !o.title) throw new Error('DrawerUI.create: title is required');
    const state = o.state || {}, sections = o.sections || [];
    const items = [...(o.items || []), ...sections.flatMap((s) => s.items || [])], keys = items.filter((it) => it.key).map((it) => it.key);
    for (const it of items) if (it.key && !(it.key in state)) state[it.key] = it.type === 'toggle' ? false : it.type === 'slider' ? it.min ?? 0 : '';
    let saved = null;
    if (o.storageKey) try { saved = JSON.parse(localStorage.getItem(o.storageKey) || 'null'); } catch { saved = null; }
    if (saved && saved.values) for (const k of keys) if (k in saved.values && typeof saved.values[k] === typeof state[k]) state[k] = saved.values[k];
    const open = {};
    for (const s of sections) open[s.id] = saved?.sections?.[s.id] ?? !!s.open;
    let isOpen = saved?.open ?? !!o.open, status = o.status || '', destroyed = false;
    const save = () => {
      if (!o.storageKey) return;
      try { localStorage.setItem(o.storageKey, JSON.stringify({ values: Object.fromEntries(keys.map((k) => [k, state[k]])), sections: open, open: isOpen })); } catch { /* storage full or blocked: settings just won't survive a reload */ }
    };

    const host = h('div', { 'data-drawer-ui': o.title }), sh = host.attachShadow({ mode: 'open' });
    const SYM = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
    const hint = o.hotkey ? `${o.hotkeyLabel || SYM[o.hotkey] || o.hotkey.replace(/^Key|^Digit/, '')} or Esc closes` : 'Esc closes';
    const dim = h('div', { class: 'dim', onclick: () => api.close() });
    const handle = h('button', { type: 'button', class: 'handle' + (o.handle === false ? ' off' : ''), onclick: () => api.open() }, o.title);
    const statusEl = h('div', { class: 'muted status' }, status);
    const tabs = h('nav', { class: 'tabs', 'aria-label': 'Sections' }), body = h('div', { class: 'body' });
    const drawer = h('div', { class: 'drawer', role: 'dialog', 'aria-label': o.title },
      h('div', { class: 'head' }, h('div', { class: 'title' }, o.title, h('span', { class: 'muted' }, hint)), statusEl), tabs, body);
    if (o.width) drawer.style.setProperty('--w', typeof o.width === 'number' ? o.width + 'px' : o.width);
    if (o.accent) host.style.setProperty('--accent', o.accent);
    sh.append(h('style', {}, CSS), dim, handle, drawer);

    const set = (it, v) => { state[it.key] = v; save(); it.onChange?.(v, state, api); o.onChange?.(it.key, v, state, api); };
    const paint = (r) => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min || 1)) * 100}%`);
    const fmt = (it, v) => (it.format ? it.format(v) : String(v));
    const tip = (it) => (it.info ? h('span', { class: 'i', title: it.info }, ' ⓘ') : null);
    const blur = (e) => e.target.blur(); // hand the keyboard back to the page (games) after a click on a switch or a pick from a list
    function control(it) {
      const v = state[it.key];
      if (it.type === 'toggle') {
        return h('label', { class: 'row', title: it.info }, h('span', {}, it.label, tip(it)),
          h('input', { type: 'checkbox', class: 'sw', checked: !!v, onchange: (e) => { set(it, e.target.checked); blur(e); } }));
      }
      if (it.type === 'slider') {
        const val = h('b', { class: 'val' }, fmt(it, v));
        const r = h('input', { type: 'range', min: it.min ?? 0, max: it.max ?? 100, step: it.step ?? 1 });
        r.value = v; paint(r);
        r.addEventListener('input', () => { set(it, +r.value); val.textContent = fmt(it, state[it.key]); paint(r); });
        return h('label', { class: 'row col', title: it.info }, h('span', { class: 'line' }, h('span', {}, it.label, tip(it)), val), r);
      }
      if (it.type === 'select') {
        const opts = [...(it.placeholder != null ? [['', it.placeholder]] : []), ...(it.options || []).map((x) => (Array.isArray(x) ? x : [x, x]))];
        const s = h('select', { onchange: (e) => { set(it, typeof state[it.key] === 'number' ? +s.value : s.value); blur(e); } },
          opts.map(([ov, t]) => h('option', { value: ov, selected: String(v) === String(ov) }, t)));
        return h('label', { class: 'row col', title: it.info }, h('span', {}, it.label, tip(it)), s);
      }
      if (it.type === 'button') return h('div', { class: 'pad btns' }, h('button', { type: 'button', class: 'btn', title: it.info, onclick: () => it.onClick?.(api, state) }, it.label));
      if (it.type === 'text') return h('div', { class: 'pad muted' }, typeof it.text === 'function' ? it.text(state) : it.text);
      throw new Error(`DrawerUI: unknown item type "${it.type}"`);
    }
    const CSS_escape = (x) => (root.CSS?.escape ? root.CSS.escape(x) : String(x).replace(/["\\]/g, '\\$&'));
    const markTab = () => {
      if (!host.isConnected) return; // nothing has a position yet
      const top = body.getBoundingClientRect().top + 12;
      let on = null;
      for (const d of body.querySelectorAll('details')) if (d.getBoundingClientRect().top <= top) on = d.dataset.id;
      for (const b of tabs.children) b.classList.toggle('on', b.dataset.id === on);
    };
    function render() {
      const scroll = body.scrollTop;
      tabs.replaceChildren(...(sections.length > 1 ? sections.map((s) => h('button', { type: 'button', class: 'tab', title: s.title, 'aria-label': s.title, 'data-id': s.id, onclick: () => {
        const d = body.querySelector(`details[data-id="${CSS_escape(s.id)}"]`);
        d.open = open[s.id] = true; save(); // the details 'toggle' event comes a moment later
        d.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
      } }, s.icon || s.title[0])) : []));
      tabs.style.display = sections.length > 1 ? '' : 'none';
      body.replaceChildren(...[
        o.items?.length ? h('div', { class: 'card' }, o.items.map(control)) : null,
        ...sections.map((s) => {
          const d = h('details', { class: 'card', open: open[s.id], 'data-id': s.id }, h('summary', {}, s.icon ? h('span', { 'aria-hidden': 'true' }, s.icon) : null, s.title), (s.items || []).map(control));
          d.addEventListener('toggle', () => { open[s.id] = d.open; save(); });
          return d;
        })].filter(Boolean));
      body.scrollTop = scroll;
      markTab();
    }
    function show(v) {
      if (destroyed) return;
      isOpen = v; save();
      if (!host.isConnected) document.documentElement.append(host); // the page may have replaced <body>
      drawer.classList.toggle('open', v); dim.classList.toggle('on', v); handle.classList.toggle('hide', v);
      markTab();
      if (!v && sh.activeElement) sh.activeElement.blur(); // keys go back to the page
      o.onToggle?.(v, api);
    }
    body.addEventListener('scroll', markTab, { passive: true });
    drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') api.close(); });
    // The page (often a game) must not see clicks, keys or scrolls aimed at the drawer.
    for (const ev of KEYS) host.addEventListener(ev, (e) => e.stopPropagation());
    const onKey = (e) => {
      if (e.code !== o.hotkey || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.composedPath()[0];
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|range|radio|button)$/.test(t.type || ''))) return; // typing
      e.preventDefault();
      api.toggle();
    };
    if (o.hotkey) root.addEventListener('keydown', onKey, true);

    const api = {
      host, state,
      open: () => show(true),
      close: () => show(false),
      toggle: () => show(!isOpen),
      isOpen: () => isOpen,
      render, // after changing state or item lists yourself
      setStatus: (t) => { status = t == null ? '' : String(t); statusEl.textContent = status; },
      destroy: () => { destroyed = true; root.removeEventListener('keydown', onKey, true); host.remove(); },
    };
    render();
    document.documentElement.append(host);
    show(isOpen);
    return api;
  }

  root.DrawerUI = { version: VERSION, create };
})(globalThis); // @require shares the userscript's own global, so DrawerUI is visible to the script that loads it
