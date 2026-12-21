// ==UserScript==
// @name         drawer-ui playground
// @namespace    https://github.com/stevennuggets/userscript-drawer-ui
// @version      1.17
// @downloadURL  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js
// @updateURL    https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js
// @description  Try every drawer-ui feature on any site. Click the "drawer-ui playground" pill (top right) or press \.
// @match        *://*/*
// @noframes
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v1.16.0/drawer-ui.js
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
    mode: 'float', tabs: 'left', tabSize: 'fixed', tabPx: 48, sideTabPx: 38, panePx: 320, paneMin: 280, follow: false, tabText: false, edge: 'right', pages: true, // Layout tab: rebuilds the panel
    on: true, amount: 40, choice: 'b', picks: ['x'], combo: 'Alt+Shift+KeyT', // Controls tab
    color: '#ff6b6b', palette: ['#1a9fff', '#3ecf8e', '#f5b942'], bold: false, size: 'm', // Colors tab
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const LAYOUT = ['mode', 'tabs', 'tabSize', 'tabPx', 'sideTabPx', 'panePx', 'paneMin', 'follow', 'tabText', 'edge', 'pages'];
  let ui;

  const build = (open) => {
    ui = DrawerUI.create({
      title: 'drawer-ui playground',
      mode: state.mode, tabs: state.tabs, tabSize: state.tabSize, tabPx: state.tabPx, sideTabPx: state.sideTabPx, panePx: state.panePx, paneMin: state.paneMin, panesFollowTabs: state.follow, tabText: state.tabText, edge: state.edge, pages: state.pages,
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
          { type: 'select', key: 'tabs', label: 'Tab bar', options: [['left', 'Left'], ['top', 'Top'], ['right', 'Right'], ['bottom', 'Bottom']] },
          { type: 'select', key: 'edge', label: 'Drawer slides in from', options: [['right', 'Right'], ['left', 'Left'], ['top', 'Top'], ['bottom', 'Bottom']], disabled: (s) => s.mode !== 'drawer' },
          { type: 'select', key: 'tabSize', label: 'Tab size', options: [['fill', 'Fill the bar'], ['fixed', 'Fixed']], info: 'Fill: tabs share the tab bar\'s width (or height on the side). Fixed: same small size each. Tabs that don\'t fit scroll.' },
          { type: 'slider', key: 'tabPx', label: 'Fixed tab width, top/bottom bar (px)', min: 32, max: 480, step: 8, input: true, live: false, presets: [48, 160, 320], disabled: (s) => s.tabSize !== 'fixed' || s.tabs === 'left' || s.tabs === 'right',
            info: 'Width of each tab when the tab bar is on the top or bottom' },
          { type: 'slider', key: 'sideTabPx', label: 'Fixed tab height, left/right bar (px)', min: 24, max: 240, step: 2, input: true, live: false, presets: [38, 60, 100], disabled: (s) => s.tabSize !== 'fixed' || (s.tabs !== 'left' && s.tabs !== 'right'),
            info: 'Height of each tab when the tab bar is on the left or right' },
          { type: 'toggle', key: 'follow', label: 'Panes follow the tab size', disabled: (s) => s.tabs === 'left' || s.tabs === 'right',
            info: 'Side-by-side panes (top/bottom drawer, fullscreen): each pane is as wide as its tab and sits right under it, and they scroll together. Needs the tab bar on top or bottom.' },
          { type: 'slider', key: 'panePx', label: 'Pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [320, 480, 640], disabled: (s, ui) => !ui.columns() || s.tabSize !== 'fixed' || (s.follow && s.tabs !== 'left' && s.tabs !== 'right'),
            info: 'Width of each side-by-side pane while tabs are fixed and panes don\'t follow the tabs' },
          { type: 'slider', key: 'paneMin', label: 'Minimum pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [200, 280, 400], disabled: (s, ui) => !ui.columns(),
            info: 'Side-by-side panes are never narrower than this; ones that don\'t fit scroll sideways (Ctrl+wheel, wheel over a short pane or a gap, Shift+wheel, or the scrollbar)' },
          { type: 'toggle', key: 'tabText', label: 'Show tab names when they fit', info: 'Tabs wider than about 96px show their section\'s name next to the icon' },
          { type: 'toggle', key: 'pages', label: 'One page per tab', info: 'Off: all sections in one scrolling list, and tabs scroll to them. Top/bottom drawers and fullscreen always show every page side by side.', disabled: (s) => s.mode === 'drawer' && (s.edge === 'top' || s.edge === 'bottom') },
          { type: 'text', text: 'Floating window: drag the header, resize from the bottom-right corner, – minimizes, ◐ fades it when not hovered, ⛶ makes it fullscreen. The pill can be dragged too. Q / E (or gamepad LB / RB) switch tabs, gamepad View opens and closes, B closes. Slide-in drawer: drag its inner edge to resize it, double-click the edge to reset.' },
        ] },
        { id: 'controls', icon: '🎛️', title: 'Controls', items: [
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
    if (open) ui.open();
  };

  // The layout options are needed before create() loads the saved values, so read those three first
  const saved = DrawerUI.storage.get('drawer-ui-playground', null)?.values || {};
  if (saved.tabs === 'side') saved.tabs = 'left'; // saved by playground 1.8 and older
  for (const k of LAYOUT) if (typeof saved[k] === typeof state[k]) state[k] = saved[k];
  build(false);
  ui.log('Playground loaded', 'success');
})();
