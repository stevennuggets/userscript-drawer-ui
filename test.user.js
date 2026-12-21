// ==UserScript==
// @name         drawer-ui playground
// @namespace    https://github.com/stevennuggets/userscript-drawer-ui
// @version      1.1
// @description  Try every drawer-ui feature on any site. Click the "drawer-ui playground" pill (top right) or press \.
// @match        *://*/*
// @noframes
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/drawer-ui.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
// Changes nothing on the page. Uninstall or disable it when you're done.
(() => {
  const state = {
    mode: 'float', tabs: 'side', pages: true, // Layout tab: rebuilds the panel
    on: true, amount: 40, choice: 'b', picks: ['x'], combo: 'Alt+Shift+KeyT', // Controls tab
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const LAYOUT = ['mode', 'tabs', 'pages'];
  let ui;

  const build = (open) => {
    ui = DrawerUI.create({
      title: 'drawer-ui playground',
      mode: state.mode, tabs: state.tabs, pages: state.pages,
      search: true, logs: true, settings: true,
      hotkey: 'Backslash', // not ` like example.user.js, so on example.com the two don't both toggle
      storageKey: 'drawer-ui-playground',
      state,
      onChange: (key, value) => {
        ui.log(`${key} = ${JSON.stringify(value)}`);
        if (LAYOUT.includes(key)) setTimeout(() => { ui.destroy(); build(true); }); // options are fixed at create(), so make a new panel
      },
      onUrlChange: (url) => ui.log(`URL changed: ${url}`),
      sections: [
        { id: 'layout', icon: '🧩', title: 'Layout', items: [
          { type: 'select', key: 'mode', label: 'Panel', options: [['float', 'Floating window'], ['drawer', 'Slide-in drawer']] },
          { type: 'select', key: 'tabs', label: 'Tab bar', options: [['side', 'Side'], ['top', 'Top']] },
          { type: 'toggle', key: 'pages', label: 'One page per tab', info: 'Off: all sections in one scrolling list, and tabs scroll to them' },
          { type: 'text', text: 'Floating window: drag the header, resize from the bottom-right corner, – minimizes, ◐ fades it when not hovered. The pill can be dragged too.' },
        ] },
        { id: 'controls', icon: '🎛️', title: 'Controls', items: [
          { type: 'toggle', key: 'on', label: 'A switch' },
          { type: 'slider', key: 'amount', label: 'Slider with a number box', min: 0, max: 100, step: 5, input: true },
          { type: 'select', key: 'choice', label: 'Dropdown', options: [['a', 'Option A'], ['b', 'Option B'], ['c', 'Option C']] },
          { type: 'multi', key: 'picks', label: 'Multi-select', options: [['x', 'X'], ['y', 'Y'], ['z', 'Z']] },
          { type: 'hotkey', key: 'combo', label: 'Shortcut (click to rebind)', onPress: () => ui.toast('Your shortcut works', 'success') },
          { type: 'text', text: (s) => `Values: ${JSON.stringify({ on: s.on, amount: s.amount, choice: s.choice, picks: s.picks })}` },
        ] },
        { id: 'feedback', icon: '🔔', title: 'Feedback', items: [
          { type: 'button', label: 'Toast: info', onClick: () => ui.toast('Something happened') },
          { type: 'button', label: 'Toast: success', onClick: () => ui.toast('It worked', 'success') },
          { type: 'button', label: 'Toast: warning', onClick: () => ui.toast('Careful', 'warn') },
          { type: 'button', label: 'Toast: error (stays until clicked)', onClick: () => ui.toast('It broke', 'error', 0) },
          { type: 'button', label: 'Slow action (2 s spinner)', onClick: () => sleep(2000) },
          { type: 'button', label: 'Failing action', onClick: async () => { await sleep(800); throw new Error('This action failed on purpose'); } },
          { type: 'button', label: 'Action that asks first', confirm: 'Really do the thing?', onClick: () => ui.toast('Did the thing', 'success') },
          { type: 'button', label: 'Write 20 log lines', onClick: () => { for (let i = 1; i <= 20; i++) ui.log(`Line ${i}`, ['info', 'warn', 'error', 'success'][i % 4]); } },
        ] },
      ],
    });
    ui.setStatus(`on ${location.hostname || 'this page'}`);
    if (open) ui.open();
  };

  // The layout options are needed before create() loads the saved values, so read those three first
  const saved = DrawerUI.storage.get('drawer-ui-playground', null)?.values || {};
  for (const k of LAYOUT) if (typeof saved[k] === typeof state[k]) state[k] = saved[k];
  build(false);
  ui.log('Playground loaded', 'success');
})();
