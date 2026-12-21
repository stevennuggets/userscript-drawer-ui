# userscript-drawer-ui

A settings panel for userscripts. One file, no dependencies, one global: `DrawerUI`.

- **Two shapes:** a drawer that slides in from the right over a dimmed page (default; `edge` picks left, top or bottom instead, and you drag its inner edge to resize it), or a floating window (`mode: 'float'`). You drag the window by its header and resize it from the corner. It can minimize to its title bar or fade while you aren't hovering over it, and it remembers where you left it. Either shape has a ⛶ fullscreen button. The open/close pill can also be dragged.
- **Controls:** pill switches, sliders (optionally with a number box), dropdowns, multi-select chips, color pickers and palette editors, key-combination recorders, and buttons that show a spinner, ✓ or ✕.
- **Layout:** controls stacked or side by side (`row`), an icon tab bar (top or side), one long scrolling list or one page per tab, and a search box that filters controls by name.
- **Extras:** a Logs tab (timestamps, levels, filter, clear, copy), stacking toast notifications, Dark / Light / Midnight / Follow-system themes, export / import / reset of settings, and userscript-manager menu commands.

It renders inside a shadow root, so the page's CSS can't restyle it and its CSS can't touch the page. Clicks, keys and scrolls inside it don't reach the page, which matters on game sites. It re-attaches itself if a single-page app wipes the document.

Settings are saved with `GM_getValue` / `GM_setValue` when the script `@grant`s them, else in the page's `localStorage`.

**Try it on any site:** with Tampermonkey or Violentmonkey installed, open [test.user.js](https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js) and click Install. On any page, click the "drawer-ui playground" pill (top right) or press `\`. The playground changes nothing on the page. Its Layout tab switches between the floating window and the drawer, which edge the drawer comes from, where the tab bar sits and how big its tabs are, pane sizes, whether the side-by-side panes line up under their tabs, whether tabs show names, and pages and scrolling, and the other tabs try every control, toast, log level and button state. Disable it when you're done.

Or, without installing anything: open `demo.html` in a browser and press `` ` ``. `example.user.js` uses every feature, and its `// === ADD NEW FEATURES HERE ===` comment shows where to add your own tabs and controls.

## Use it in a userscript

```js
// ==UserScript==
// @name     My script
// @match    https://example.com/*
// @require  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v1.16.0/drawer-ui.js
// @grant    none   (or GM_getValue, GM_setValue, GM_registerMenuCommand: see below)
// ==/UserScript==
const state = { speed: 1, mode: 'auto', enabled: true }; // your defaults

const ui = DrawerUI.create({
  title: 'My script',
  hotkey: 'Backquote',          // KeyboardEvent.code that toggles it (optional)
  storageKey: 'my-script',      // localStorage key: remembers values, open sections, open/closed (optional)
  state,                        // read and written in place
  onChange: (key, value, state, ui) => { /* apply the change */ },
  items: [                      // controls above the sections (optional)
    { type: 'toggle', key: 'enabled', label: 'Enabled' },
  ],
  sections: [                   // collapsible cards; 2+ sections also get an icon tab bar
    { id: 'main', icon: '⚙️', title: 'Main', open: true, items: [
      { type: 'slider', key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.25, format: (v) => `${v}x` },
      { type: 'select', key: 'mode', label: 'Mode', options: [['auto', 'Automatic'], ['manual', 'Manual']] },
      { type: 'button', label: 'Reset', onClick: (ui, state) => { state.speed = 1; ui.render(); } },
      { type: 'text', text: (state) => `Speed is ${state.speed}x` },
    ] },
  ],
});
```

Keep `@require` pointed at a version tag like `v1.3.0`, not `main`. Userscript managers keep the file they first downloaded, and GitHub caches `main` for 5 minutes, so a `main` link can leave a script running an older library than it was written for. Then the newer controls fail with "unknown item type" and their tabs won't open. A tag never changes, and moving to a new tag makes managers download it again.

Without `@require` (for example a private copy), paste the contents of `drawer-ui.js` at the top of the userscript instead.

## API

`DrawerUI.create(options)` returns `ui`.

| Option | Meaning |
|---|---|
| `title` | Required. Header text and the closed-state pill. |
| `state` | Object holding the values; controls read and write `state[key]`. Missing keys get a default (toggle `false`, slider `min`, others `''`). |
| `items` | Controls shown above the sections. |
| `sections` | `[{ id, icon, title, open, items }]`. `open` is the first-run state; after that the user's choice is remembered. |
| `onChange(key, value, state, ui)` | Called after any control changes. |
| `storageKey` | Save to `localStorage`. On load and on import, a saved value only replaces the default if it has the same type and fits the control: slider values are clamped to `min`/`max`, and dropdown and multi-select values must be among the options. |
| `hotkey` / `hotkeyLabel` | Key combination that toggles the panel, like `'Backquote'` or `'Alt+Shift+KeyS'` (modifiers `Ctrl+Alt+Shift+Meta+` in that order, then a `KeyboardEvent.code`), and how to show it in the header. Ignored while typing in a text field. |
| `tabKeys: false` | Turns off Q / E. By default, while the panel is open, Q and E switch to the previous / next tab (wrapping around; with side-by-side panes, past the panes on screen). Not while typing in a text field, and not when a `hotkey` control uses that key. While the panel is open, the page doesn't get Q / E. |
| `gamepad: false` | Turns off the gamepad binds. By default, on a controller with the standard layout (Xbox-style): LB / RB switch to the previous / next tab and B closes the panel while it's open, and View (Back) opens and closes it. The page still sees those buttons, so a game that uses View gets both. |
| `open` | Start open (first run only when `storageKey` is set). |
| `onToggle(isOpen, ui)` | Called when it opens or closes. |
| `status` | Gray line under the title; change it with `ui.setStatus()`. |
| `tabs` | Where the tab bar sits: `'top'` (default), `'bottom'`, `'left'` or `'right'`. Left and right show a column of icons. `'side'` still works and means `'left'`. Tabs that don't fit scroll, with a thin scrollbar (the mouse wheel scrolls a top or bottom bar sideways). |
| `tabSize` | `'fill'`: tabs share the bar's width, or its height on the left or right (default for top and bottom). `'fixed'`: every tab is the same small size (default for left and right). |
| `tabPx` / `sideTabPx` | Size of a fixed tab in px, 24–600. `tabPx`: its width in a top or bottom bar (default 48). `sideTabPx`: its height in a left or right bar (default 38). Without `sideTabPx`, `tabPx` sets both. |
| `tabText: true` | Show each section's name next to its icon in tabs wide enough for it (about 96 px or wider); narrower tabs keep just the icon. |
| `panePx` | Width of every side-by-side pane in px (120–1200), while `tabSize` is `'fixed'` and `panesFollowTabs` is off. |
| `paneMin` | Side-by-side panes are never narrower than this, in px (120–1200, default 280). Following panes (and their tabs) respect it too. |
| `panesFollowTabs: true` | With side-by-side panes (see `columns`) and the tab bar on top or bottom: every pane is as wide as its tab and sits right under it, like column headers, and the tab bar and panes are one scrolling row with one scrollbar, so they always move together. With `tabSize: 'fixed'` the panes are `tabPx` wide; with `'fill'`, tabs and panes share the width evenly (280 px or wider each). |
| `edge` | Which screen edge the slide-in drawer comes from: `'right'` (default), `'left'`, `'top'` or `'bottom'`. Top and bottom drawers span the screen width, start at 75% of the screen height and are resized in height, and show every section side by side (see `columns`). Ignored with `mode: 'float'`. |
| `columns` | Show every section at once as side-by-side panes, each with its own header and scrolling, that scroll left and right when they don't fit (280 px or wider each). A tab button brings its pane into view, and every pane on screen has its tab lit. To scroll the panes sideways: Ctrl+wheel anywhere over them (instead of zooming the page), the mouse wheel over a gap or over a pane with nothing to scroll up or down (a longer pane scrolls down first), Shift+wheel, a trackpad, or the scrollbar. Default: on in a top or bottom drawer and in fullscreen, off otherwise. `true` or `false` forces it. While it's on, `pages` has no effect. |
| `pages: true` | Show one section at a time: a tab switches to its section (remembered with `storageKey`) instead of scrolling to it. |
| `mode: 'float'` | Floating window instead of the drawer: drag the header, resize from the bottom-right corner, – minimize, ◐ fade when not hovered. Position, size and both toggles are remembered. |
| `search: true` | Search box that filters controls by label. A section whose title matches shows all its controls. |
| `logs: true` | Adds a Logs tab. Write to it with `ui.log()`. It shows the script's name and version (from the userscript manager's `GM_info`, which needs no `@grant`) and the library version, and Copy puts that line first, so pasted logs in a bug report say which versions they came from. |
| `settings: true` | Adds a Settings tab with the theme, a recorder to rebind the panel hotkey, the fade opacity (float mode), and Export (.json download), Copy to clipboard, Import (.json) and Reset to defaults (asks first). It also has an accent-color picker and a Size (DPI scale) slider, 50–200%, that makes the whole panel bigger or smaller. It has 100% / 125% / 150% preset buttons and applies a dragged value when you let go, so the panel doesn't jump while you drag. It stores `uiTheme`, `uiAccent`, `uiScale`, `uiHotkey` and `uiOpacity` in `state`. |
| `theme` | `'dark'` (default), `'light'`, `'midnight'` or `'system'`. With `settings: true` this is only the first-run choice. |
| `onUrlChange(url, ui)` | Called when the URL changes without a page load (single-page apps). Checked twice a second. |
| `menu: false` | Don't add "Toggle …" and "Reset … position" to the userscript manager's menu (only added when the script grants `GM_registerMenuCommand`). |
| `scale` | Panel size in percent, 50–200 (default 100). It scales the drawer or window, the pill, notifications and dialogs together, like display scaling. With `settings: true` it's only the first-run value, and the user changes it with the Size slider. Needs CSS `zoom`, which every current browser has; Firefox only from version 126. |
| `width`, `accent` | Starting drawer width (`380` or `'24rem'`; 340 px by default) and highlight color (default `#1a9fff`). The user can resize the drawer by dragging its inner edge, or by focusing that edge and pressing the arrow keys. Double-clicking the edge restores the starting size. Each edge (right, left, top, bottom) remembers its own size. |
| `handle: false` | Hide the closed-state pill (then open it with the hotkey or `ui.open()`). |

Item types (every one takes optional `info`, shown as an ⓘ tooltip):

| `type` | Fields | Value |
|---|---|---|
| `toggle` | `key`, `label` | boolean |
| `slider` | `key`, `label`, `min`, `max`, `step`, `format(v)`, `input: true` (editable number box instead of the formatted value), `presets: [..]` (one-click values shown under it, the current one highlighted), `live: false` (apply the value when the slider is let go, not while dragging) | number |
| `select` | `key`, `label`, `options` (`['a', 'b']` or `[[value, text]]`), `placeholder` (adds a `''` choice) | keeps the type of the current value: numbers stay numbers |
| `multi` | `key`, `label`, `options` (same forms as `select`) | array of the chosen values |
| `hotkey` | `key`, `label`, `onPress(ui, state)` | key combination string. Click it, press keys; Backspace clears, Esc cancels. `onPress` runs when the combination is pressed anywhere on the page. |
| `button` | `label`, `onClick(ui, state)`, `confirm` (question to ask first) | none. If `onClick` returns a promise, the button shows a spinner until it settles, then ✓. If it throws, the button shows ✕ and the error goes to a toast and the log. |
| `color` | `key`, `label` | `'#rrggbb'`. A swatch that opens the browser's color picker, plus a box for typing a hex code (`#f80` works). |
| `palette` | `key`, `label`, `max` (default 12) | array of `'#rrggbb'`. Click a swatch to edit it; hover it for × to remove; + adds a color. |
| `row` | `items` (any of the controls above) | none. Shows its controls side by side; they wrap onto more lines when the panel is too narrow. Their keys work like any other. |
| `log` | none | none. The log viewer, if you want it somewhere other than the `logs: true` tab. |
| `text` | `text` (string, or `(state) => string`) | none |

Any control may also have its own `onChange(value, state, ui)`.

Any item, including a `row`, can be greyed out with `disabled: true`, or `disabled: (state, ui) => boolean` to follow other settings or the panel (`ui.columns()`). For example, `disabled: (s) => !s.autoRun` greys a slider out while the `autoRun` switch is off and brings it back as soon as the switch is turned on. A greyed-out item can't be clicked, focused or typed into, and a greyed-out `hotkey` doesn't fire. If you change `state` in code, call `ui.render()` to update it.

`ui` methods:

- `open()`, `close()`, `toggle()`, `isOpen()`
- `columns()`: true while every section shows side by side as its own pane (a top or bottom drawer, or fullscreen). Fullscreen redraws the panel, so `disabled: (s, ui) => !ui.columns()` greys a pane-only setting out everywhere else.
- `render()`: save and redraw after you change `state` or the item lists in code
- `setStatus(text)`
- `log(text, level)`: `level` is `'info'` (default), `'warn'`, `'error'` or `'success'`. Keeps the last 500 lines, in memory only.
- `clearLog()`
- `toast(text, level, ms)`: corner notification, 4 s by default; `ms: 0` keeps it until clicked. Hovering pauses it.
- `confirm(question)`: resolves to `true`/`false` from an in-panel dialog
- `importSettings(data)`: apply settings from an export (`{ values: {...} }`) or a plain `{ key: value }` object, with the same checks as Import. Returns how many were applied; throws if `data` isn't an object.
- `resetPosition()`: put the window and the pill back in their corners, the drawer back to its starting size, and leave fullscreen
- `destroy()`

Also `ui.state` and `ui.host` (the element holding the shadow root).

`DrawerUI.storage.get(key, default)` / `.set(key, value)` / `.remove(key)` is the same GM-or-localStorage store, for your script's own data.

Closing: Esc, ✕, clicking the dimmed page (drawer mode), or the hotkey. Closing hands the keyboard back to the page.

## For AI assistants

### A prompt to give your AI

Copy this into your AI chat and fill in the last two lines. If your AI can't open links, paste this README's "For AI assistants" section after the prompt.

```text
Write a userscript (Violentmonkey/Tampermonkey) that uses the drawer-ui library for its settings panel.
First read https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/README.md, mainly the "For AI assistants" section.
- Start from its starter template and keep the @require line exactly as the template has it.
- Keep the Layout tab and `logs: true, settings: true`, so I can change the panel's shape, theme and size.
- Follow every rule in its Rules list: its own storageKey and hotkey, one flat `state` object, grey out dependent settings with `disabled`, call apply() at startup and on change.
- Put every option the script has in the panel, each with a sensible default.
- Give me the whole script in one code block.

The script should run on: <the site, e.g. https://example.com/*>
It should: <what you want it to do>
```

### Start a new script from the playground's setup

`test.user.js` (the playground) uses every option. To give a new script the same panel, copy this and fill in the sections. Keep the `@require` tag as it is: it's the current release, and the release steps below keep it up to date.

```js
// ==UserScript==
// @name         My script
// @namespace    https://example.com/my-script
// @version      1.0
// @match        https://example.com/*
// @noframes
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v1.16.0/drawer-ui.js
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
(() => {
  const STORAGE = 'my-script'; // unique per script
  // Every setting, with its default. Saved values replace these on load.
  const state = {
    mode: 'float', tabs: 'left', tabSize: 'fixed', tabPx: 48, sideTabPx: 38, panePx: 320, paneMin: 280, follow: false, tabText: false, edge: 'right', pages: true, // Layout tab
    enabled: true, interval: 1000,            // your own settings
  };
  // Layout options are fixed when the panel is created, so read their saved values before creating it
  const LAYOUT = ['mode', 'tabs', 'tabSize', 'tabPx', 'sideTabPx', 'panePx', 'paneMin', 'follow', 'tabText', 'edge', 'pages'];
  const saved = DrawerUI.storage.get(STORAGE, null)?.values || {};
  for (const k of LAYOUT) if (typeof saved[k] === typeof state[k]) state[k] = saved[k];

  let ui;
  const build = (open) => {
    ui = DrawerUI.create({
      title: 'My script',
      mode: state.mode, tabs: state.tabs, tabSize: state.tabSize, tabPx: state.tabPx, sideTabPx: state.sideTabPx, panePx: state.panePx, paneMin: state.paneMin, panesFollowTabs: state.follow, tabText: state.tabText, edge: state.edge, pages: state.pages,
      search: true, logs: true, settings: true,
      hotkey: 'F8',          // pick one no other script on the same sites uses
      storageKey: STORAGE,
      state,
      onChange: (key, value) => {
        if (LAYOUT.includes(key)) return setTimeout(() => { ui.destroy(); build(true); }); // new layout = new panel
        apply();
      },
      onUrlChange: () => apply(), // single-page sites
      sections: [
        { id: 'main', icon: '🏠', title: 'Main', items: [
          { type: 'toggle', key: 'enabled', label: 'Enabled' },
          { type: 'slider', key: 'interval', label: 'Every (ms)', min: 100, max: 5000, step: 100, input: true, disabled: (s) => !s.enabled },
        ] },
        // Always include this tab, last, so it sits next to Logs and Settings. Copied from the playground.
        { id: 'layout', icon: '🧩', title: 'Layout', items: [
          { type: 'select', key: 'mode', label: 'Panel', options: [['float', 'Floating window'], ['drawer', 'Slide-in drawer']] },
          { type: 'select', key: 'tabs', label: 'Tab bar', options: [['left', 'Left'], ['top', 'Top'], ['right', 'Right'], ['bottom', 'Bottom']] },
          { type: 'select', key: 'edge', label: 'Drawer slides in from', options: [['right', 'Right'], ['left', 'Left'], ['top', 'Top'], ['bottom', 'Bottom']], disabled: (s) => s.mode !== 'drawer' },
          { type: 'select', key: 'tabSize', label: 'Tab size', options: [['fill', 'Fill the bar'], ['fixed', 'Fixed']], info: 'Fill: tabs share the tab bar\'s width (or height on the side). Fixed: same small size each. Tabs that don\'t fit scroll.' },
          { type: 'slider', key: 'tabPx', label: 'Fixed tab width, top/bottom bar (px)', min: 32, max: 480, step: 8, input: true, live: false, presets: [48, 160, 320], disabled: (s) => s.tabSize !== 'fixed' || s.tabs === 'left' || s.tabs === 'right' },
          { type: 'slider', key: 'sideTabPx', label: 'Fixed tab height, left/right bar (px)', min: 24, max: 240, step: 2, input: true, live: false, presets: [38, 60, 100], disabled: (s) => s.tabSize !== 'fixed' || (s.tabs !== 'left' && s.tabs !== 'right') },
          { type: 'toggle', key: 'follow', label: 'Panes follow the tab size', disabled: (s) => s.tabs === 'left' || s.tabs === 'right', info: 'Side-by-side panes: each pane is as wide as its tab and sits right under it. Needs the tab bar on top or bottom.' },
          { type: 'slider', key: 'panePx', label: 'Pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [320, 480, 640], disabled: (s, ui) => !ui.columns() || s.tabSize !== 'fixed' || (s.follow && s.tabs !== 'left' && s.tabs !== 'right') },
          { type: 'slider', key: 'paneMin', label: 'Minimum pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [200, 280, 400], disabled: (s, ui) => !ui.columns() },
          { type: 'toggle', key: 'tabText', label: 'Show tab names when they fit' },
          { type: 'toggle', key: 'pages', label: 'One page per tab', disabled: (s) => s.mode === 'drawer' && (s.edge === 'top' || s.edge === 'bottom') },
        ] },
      ],
    });
    if (open) ui.open();
  };
  const apply = () => { /* do the script's work from `state` */ };

  build(false);
  apply(); // once at startup, for the restored values
})();
```

`logs: true` and `settings: true` add the Logs and Settings tabs after your own, so the template's Layout tab sits right before them. Layout holds the panel's shape (floating or drawer, tab bar side, tab and pane sizes, pages) and rebuilds the panel on each change. Settings holds the theme, size (DPI scale), accent color, panel hotkey, fade opacity, and export / import / reset.

### Every control in one line

```js
{ type: 'toggle',  key: 'on',    label: 'Switch' }
{ type: 'slider',  key: 'n',     label: 'Amount', min: 0, max: 100, step: 5, input: true }   // input: editable number box
{ type: 'slider',  key: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.25, format: (v) => `${v}x`, presets: [1, 1.5, 2] }
{ type: 'select',  key: 'mode',  label: 'Mode', options: [['a', 'Option A'], ['b', 'Option B']] }
{ type: 'multi',   key: 'picks', label: 'Pick any', options: ['x', 'y', 'z'] }               // value: array
{ type: 'color',   key: 'hl',    label: 'Highlight' }                                         // value: '#rrggbb'
{ type: 'palette', key: 'pal',   label: 'Palette', max: 8 }                                   // value: array of '#rrggbb'
{ type: 'hotkey',  key: 'runKey', label: 'Run shortcut', onPress: (ui, state) => run() }      // value: 'Alt+Shift+KeyR'
{ type: 'button',  label: 'Run now', onClick: async (ui) => { await run(); ui.toast('Done', 'success'); } }
{ type: 'button',  label: 'Clear data', confirm: 'Really clear?', onClick: () => clear() }
{ type: 'text',    text: (s) => `Status: ${s.on ? 'on' : 'off'}` }
{ type: 'row',     items: [ /* controls side by side */ ] }
// any item: info: 'tooltip', disabled: (s, ui) => !s.on (greyed out while true), onChange: (value, state, ui) => {}
```

### Rules

- A script people install from a link needs `@downloadURL` and `@updateURL` set to that link (the playground and example have them). Without them, a copy installed by pasting or from a file never updates: Violentmonkey says "no update found". Bump `@version` with every change, or no update is offered.
- Every script gets the template's Layout tab along with `settings: true`, so users can pick the panel's shape themselves. Keep its keys in `state` and `LAYOUT`, and read their saved values before `create()` as the template does. Leave it out only if the user asks for a fixed layout.
- Every script needs its own `storageKey` and its own `hotkey`. Two scripts on one site with the same hotkey open together. The playground uses `\` and the example uses `` ` ``.
- With `settings: true`, the keys `uiTheme`, `uiAccent`, `uiScale`, `uiHotkey` and `uiOpacity` belong to the panel. Don't use them for your own settings. Each key holds one value, so use each key once in the whole panel.
- `mode`, `tabs`, `tabSize`, `tabPx`, `sideTabPx`, `tabText`, `panePx`, `paneMin`, `panesFollowTabs`, `edge`, `columns`, `pages`, `search`, `logs`, `settings`, `storageKey` and `hotkey` are read once, in `create()`. To change them while the script runs, `destroy()` the panel and create a new one, like the template's Layout tab.
- Labels, options and text are set as text, never parsed as HTML. There is no HTML option, so don't build markup strings.
- Keep settings in one flat `state` object of booleans, numbers, strings and arrays (`multi`, `palette`). Do the work in `onChange`, plus once at startup for the restored values.
- Saved and imported values are checked against each control (slider range, dropdown options, hex colors), so don't validate them again. Do validate anything your script reads from the page.
- Grey out settings that only matter when another is on with `disabled: (s) => …`, instead of hiding them.
- Don't query the panel with `document.querySelector`: it lives in `ui.host.shadowRoot`.
- After changing `state` from code, call `ui.render()`: it saves and redraws. Controls added to `sections` later also need a `ui.render()`.
- Report progress with `ui.log()` and `ui.toast()`. Let a long button action return a promise instead of managing its own spinner.
- Don't put a filter or transform on `<html>`: the panel lives there, so it would be inverted or come unpinned from the screen. Use `<body>` instead.

### Changing the library

- `@require` must point at a version tag, never `main` (see "Use it in a userscript").
- When you change `drawer-ui.js`, bump `VERSION`, commit, and push a matching tag: `git tag vX.Y.Z && git push origin main vX.Y.Z`. Wait until `https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/vX.Y.Z/drawer-ui.js` returns 200, which takes about a minute. Only then point the `@require` lines in `example.user.js`, `test.user.js` and this README (both places) at the new tag, bump those scripts' `@version`, and push that. Otherwise people who install in between get a cached 404 and managers report "Error loading dependencies". A script whose `@version` doesn't change never downloads the new library.
- Check changes with `test.html`. Open it in a browser, or run it headless, and read the PASS/FAIL lines: `msedge --headless=new --dump-dom test.html` (Chrome works the same way). It should end with `0 failed`.
