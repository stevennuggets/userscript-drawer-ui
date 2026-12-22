// ==UserScript==
// @name         drawer-ui example
// @namespace    local.drawer-ui-example
// @version      2.33
// @downloadURL  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/example.user.js
// @updateURL    https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/example.user.js
// @description  Shows every drawer-ui feature in a slide-in drawer. Press ` to open.
// @match        https://example.com/*
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v2.9.0/drawer-ui.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
// The @grant lines are optional: without them settings go to the page's localStorage and the menu commands are skipped.
(() => {
  // Defaults. Saved values replace them on load. Every control reads and writes one key here.
  const state = {
    hideAds: false, zoom: 100, theme: 'auto', speed: 1, // page tweaks
    autoRun: false, interval: 2000, targets: ['links'], strategy: 'oldest', runKey: 'Alt+Shift+KeyR', // automation
  };

  // --- the script's own work ---
  const apply = () => {
    document.body.style.zoom = state.zoom / 100;
    // on <body>, not <html>: the panel sits next to <body>, and a filter on <html> would invert the panel and unpin it from the screen
    document.body.style.filter = state.theme === 'dark' ? 'invert(1) hue-rotate(180deg)' : '';
    document.querySelectorAll('[class*="ad-"]').forEach((el) => (el.style.display = state.hideAds ? 'none' : ''));
    document.querySelectorAll('video').forEach((el) => (el.playbackRate = state.speed));
  };
  const runOnce = () => {
    const found = state.targets.reduce((n, t) => n + document.querySelectorAll({ links: 'a', images: 'img', videos: 'video' }[t]).length, 0);
    ui.log(`Scanned ${state.targets.join(', ') || 'nothing'} (${state.strategy} first): ${found} found`, found ? 'success' : 'warn');
    return found;
  };
  let timer = 0;
  const schedule = () => { clearInterval(timer); if (state.autoRun) timer = setInterval(runOnce, state.interval); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const ui = DrawerUI.create({
    title: 'Page tweaks',
    // mode: 'float',            // floating window instead of the drawer from the right: drag the header, resize from the corner, – minimize, ◐ fade
    // tabs: 'top',              // tab bar: 'left' (default), 'top', 'right' or 'bottom'
    pages: true,                 // one tab at a time instead of one long scrolling list
    layout: true,                // built-in Layout tab: the user picks window or drawer, tab bar, sizes, pages (the lines above are first-run values)
    search: true,                // search box that filters controls by label
    overlays: ['performance'],   // small windows over the page (FPS, or your own text); 📌 keeps one when the panel closes
    logs: true,                  // built-in Logs tab; write to it with ui.log()
    settings: true,              // built-in Settings tab: theme, panel hotkey, fade opacity, export / import / reset
    hotkey: 'Backquote',         // default panel hotkey; the user can rebind it in Settings
    storageKey: 'page-tweaks',   // where everything is saved
    state,
    onChange: (key) => { apply(); if (['autoRun', 'interval'].includes(key)) schedule(); },
    onUrlChange: (url) => { ui.log(`Page changed: ${url}`); apply(); }, // single-page apps
    sections: [
      // === ADD NEW FEATURES HERE ===
      // Each section is a tab: { id, icon, title, items: [...] }. Each item is one control:
      //   { type: 'toggle', key, label }                         boolean
      //   { type: 'slider', key, label, min, max, step, input }  number (input: true adds an editable box)
      //   { type: 'select', key, label, options }                one choice
      //   { type: 'multi',  key, label, options }                array of choices
      //   { type: 'hotkey', key, label, onPress(ui, state) }     recordable shortcut
      //   { type: 'color',  key, label }                         '#rrggbb'
      //   { type: 'palette', key, label, max }                   array of '#rrggbb'
      //   { type: 'row',    items: [...] }                       any controls side by side
      //   { type: 'button', label, onClick(ui, state), confirm } async onClick gets a spinner and ✓
      //   { type: 'textbox', key, label, placeholder, rows }    string (rows: several lines)
      //   { type: 'box',    label, text }                       dark box like the log, text or (state) => text
      //   { type: 'text',   text }                                note, or (state) => text
      // Any item can take disabled: true or (state) => boolean to grey it out.
      // Add the key's default to `state` above and do the work in onChange.
      { id: 'main', icon: '🏠', title: 'Main', items: [
        { type: 'toggle', key: 'hideAds', label: 'Hide ads', info: 'Hides elements whose class contains "ad-"' },
        { type: 'button', label: 'Scan page now', onClick: async () => { await sleep(600); ui.toast(`${runOnce()} items found`, 'success'); } },
        { type: 'text', text: () => `Videos on this page: ${document.querySelectorAll('video').length}` },
      ] },
      { id: 'auto', icon: '🤖', title: 'Automation', items: [
        { type: 'toggle', key: 'autoRun', label: 'Scan automatically' },
        // disabled: greyed out and unusable while the function returns true, here while the switch above is off
        { type: 'slider', key: 'interval', label: 'Every (ms)', min: 250, max: 10000, step: 250, input: true, disabled: (s) => !s.autoRun },
        { type: 'multi', key: 'targets', disabled: (s) => !s.autoRun, label: 'Look for', options: [['links', 'Links'], ['images', 'Images'], ['videos', 'Videos']] },
        { type: 'select', key: 'strategy', disabled: (s) => !s.autoRun, label: 'Order', options: [['oldest', 'Oldest first'], ['newest', 'Newest first'], ['random', 'Random']] },
        { type: 'hotkey', key: 'runKey', label: 'Scan shortcut', onPress: () => runOnce() },
      ] },
      { id: 'look', icon: '🎨', title: 'Visuals', items: [
        { type: 'slider', key: 'zoom', label: 'Zoom', min: 50, max: 200, step: 10, format: (v) => `${v}%` },
        { type: 'select', key: 'theme', label: 'Page colors', options: [['auto', 'Site default'], ['dark', 'Force dark']] },
        { type: 'slider', key: 'speed', label: 'Video speed', min: 0.5, max: 3, step: 0.25, format: (v) => `${v}x` },
        { type: 'button', label: 'Reset visuals', confirm: 'Reset zoom, colors and video speed?',
          onClick: (api) => { Object.assign(state, { zoom: 100, theme: 'auto', speed: 1 }); apply(); api.render(); } },
      ] },
    ],
  });

  ui.setStatus('ready');
  ui.log('Script loaded', 'success');
  apply();
  schedule();
})();
