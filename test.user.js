// ==UserScript==
// @name         drawer-ui playground
// @namespace    https://github.com/stevennuggets/userscript-drawer-ui
// @version      1.34
// @downloadURL  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js
// @updateURL    https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js
// @description  Try every drawer-ui feature on any site. Click the "drawer-ui playground" pill (top right) or press \.
// @match        *://*/*
// @noframes
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v2.9.0/drawer-ui.js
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
    on: true, amount: 40, choice: 'b', picks: ['x'], combo: 'Alt+Shift+KeyT', // Controls tab
    color: '#ff6b6b', palette: ['#1a9fff', '#3ecf8e', '#f5b942'], bold: false, size: 'm', // Colors tab
    name: '', notes: '', // Text tab
    overlayText: 'Hello from my script', // Overlay demo tab
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let count = 0; // shown in "My overlay"
  const ui = DrawerUI.create({
    title: 'drawer-ui playground',
    pages: true, // the rest of the look is the library's default: the Layout and Settings tabs change it
    layout: true, search: true, logs: true, settings: true,
    overlays: [ // small windows over the page: drag them; 📌 keeps one when the panel closes
      'performance', // built in: FPS, frame times, memory
      { id: 'page', title: 'Clock and page', text: () => `${new Date().toLocaleTimeString()}\n${document.images.length} images, ${document.links.length} links` },
      { id: 'mine', title: 'My overlay', text: (s) => `${s.overlayText}\nCounted to ${count}` }, // its controls are in the Overlay demo tab
    ],
    hotkey: 'Backslash', // not ` like example.user.js, so on example.com the two don't both toggle
    storageKey: 'drawer-ui-playground',
    state,
    onChange: (key, value) => ui.log(`${key} = ${JSON.stringify(value)}`),
    onUrlChange: (url) => ui.log(`URL changed: ${url}`),
    sections: [
      { id: 'controls', icon: '🎛️', title: 'Controls', items: [
        { type: 'text', text: 'Slide-in drawer: drag its inner edge to resize it, double-click the edge to reset. Floating window (pick it in Layout 🧩): drag the header, resize from the bottom-right corner, – minimizes, ◐ fades it when not hovered, ⛶ makes it fullscreen. The pill can be dragged too. Q / E (or gamepad LB / RB) switch tabs, gamepad View opens and closes, B closes; over a floating window, only while the mouse is on it.' },
        { type: 'row', items: [ // side by side
          { type: 'toggle', key: 'on', label: 'A switch' },
          { type: 'button', label: 'Next to it', onClick: () => ui.toast('Buttons fit in rows too') },
        ] },
        { type: 'slider', key: 'amount', label: 'Slider (greyed out while the switch is off)', min: 0, max: 100, step: 5, input: true, disabled: (s) => !s.on },
        { type: 'select', key: 'choice', label: 'Dropdown', options: [['a', 'Option A'], ['b', 'Option B'], ['c', 'Option C']] },
        { type: 'multi', key: 'picks', disabled: (s) => !s.on, label: 'Multi-select (also needs the switch)', options: [['x', 'X'], ['y', 'Y'], ['z', 'Z']] },
        { type: 'hotkey', key: 'combo', label: 'Shortcut (click to rebind)', onPress: () => ui.toast('Your shortcut works', 'success') },
        { type: 'text', text: (s) => `Values: ${JSON.stringify({ on: s.on, amount: s.amount, choice: s.choice, picks: s.picks })}` },
      ] },
      { id: 'text', icon: '📝', title: 'Text', items: [
        { type: 'textbox', key: 'name', label: 'Text box', placeholder: 'Type your name', max: 40 },
        { type: 'textbox', key: 'notes', label: 'Big text box', placeholder: 'Several lines', rows: 4, live: false, info: 'live: false: applied when you leave the box, not on every key' },
        { type: 'box', label: 'Box (like the log, shows any text)', text: (s) => `Hello ${s.name || 'stranger'}!\n\nYour notes:\n${s.notes || '(none yet)'}` },
      ] },
      { id: 'overlay', icon: '🪟', title: 'Overlay demo', items: [
        { type: 'text', text: 'Changes "My overlay" on the page. Press 📌 on it, then close this panel: it stays. Show, hide and pin all of them in the Overlays tab 📊.' },
        { type: 'textbox', key: 'overlayText', label: 'Text in the overlay', max: 80 },
        { type: 'button', label: 'Count up', onClick: () => { count++; ui.render(); } }, // render: show it now, not at the next second
      ] },
      { id: 'colors', icon: '🎨', title: 'Colors', items: [
        { type: 'color', key: 'color', label: 'One color', info: 'Pick it, or type a hex code like #f80' },
        { type: 'palette', key: 'palette', label: 'Palette (click a swatch to edit, × removes, + adds)', max: 8 },
        { type: 'row', items: [
          { type: 'toggle', key: 'bold', label: 'Bold' },
          { type: 'select', key: 'size', label: 'Size', options: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']] },
        ] },
        { type: 'text', text: (s) => `Palette: ${s.palette.join(' ') || 'empty'}` },
        { type: 'text', text: 'The panel\'s own accent color is in Settings 🛠️.' },
      ] },
      { id: 'feedback', icon: '🔔', title: 'Feedback', items: [
        { type: 'row', items: [ // four buttons in a row: they wrap to two lines when the panel is narrow
          { type: 'button', label: 'Info', onClick: () => ui.toast('Something happened') },
          { type: 'button', label: 'Success', onClick: () => ui.toast('It worked', 'success') },
          { type: 'button', label: 'Warning', onClick: () => ui.toast('Careful', 'warn') },
          { type: 'button', label: 'Error', info: 'Stays until clicked', onClick: () => ui.toast('It broke', 'error', 0) },
        ] },
        { type: 'button', label: 'Slow action (2 s spinner)', onClick: () => sleep(2000) },
        { type: 'button', label: 'Failing action', onClick: async () => { await sleep(800); throw new Error('This action failed on purpose'); } },
        { type: 'button', label: 'Action that asks first', confirm: 'Really do the thing?', onClick: () => ui.toast('Did the thing', 'success') },
        { type: 'button', label: 'Write 20 log lines', onClick: () => { for (let i = 1; i <= 20; i++) ui.log(`Line ${i}`, ['info', 'warn', 'error', 'success'][i % 4]); } },
      ] },
    ],
  });
  ui.setStatus(`on ${location.hostname || 'this page'}`);
  ui.log('Playground loaded', 'success');
})();
