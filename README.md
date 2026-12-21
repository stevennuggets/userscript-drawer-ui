# userscript-drawer-ui

A settings panel for userscripts. One file, no dependencies, one global: `DrawerUI`.

- **Two shapes:** a drawer that slides in from the right over a dimmed page (default; drag its left edge to make it wider or narrower), or a floating window (`mode: 'float'`). You drag the window by its header and resize it from the corner. It can minimize to its title bar or fade while you aren't hovering over it, and it remembers where you left it. The open/close pill can also be dragged.
- **Controls:** pill switches, sliders (optionally with a number box), dropdowns, multi-select chips, color pickers and palette editors, key-combination recorders, and buttons that show a spinner, ✓ or ✕.
- **Layout:** controls stacked or side by side (`row`), an icon tab bar (top or side), one long scrolling list or one page per tab, and a search box that filters controls by name.
- **Extras:** a Logs tab (timestamps, levels, filter, clear, copy), stacking toast notifications, Dark / Light / Midnight / Follow-system themes, export / import / reset of settings, and userscript-manager menu commands.

It renders inside a shadow root, so the page's CSS can't restyle it and its CSS can't touch the page. Clicks, keys and scrolls inside it don't reach the page, which matters on game sites. It re-attaches itself if a single-page app wipes the document.

Settings are saved with `GM_getValue` / `GM_setValue` when the script `@grant`s them, else in the page's `localStorage`.

**Try it on any site:** with Tampermonkey or Violentmonkey installed, open [test.user.js](https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/test.user.js) and click Install. On any page, click the "drawer-ui playground" pill (top right) or press `\`. The playground changes nothing on the page. Its Layout tab switches between the floating window and the drawer, side and top tabs, and pages and scrolling, and the other tabs try every control, toast, log level and button state. Disable it when you're done.

Or, without installing anything: open `demo.html` in a browser and press `` ` ``. `example.user.js` uses every feature, and its `// === ADD NEW FEATURES HERE ===` comment shows where to add your own tabs and controls.

## Use it in a userscript

```js
// ==UserScript==
// @name     My script
// @match    https://example.com/*
// @require  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v1.6.0/drawer-ui.js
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
| `open` | Start open (first run only when `storageKey` is set). |
| `onToggle(isOpen, ui)` | Called when it opens or closes. |
| `status` | Gray line under the title; change it with `ui.setStatus()`. |
| `tabs: 'side'` | Put the icon tab bar down the left side of the drawer instead of across the top. |
| `pages: true` | Show one section at a time: a tab switches to its section (remembered with `storageKey`) instead of scrolling to it. |
| `mode: 'float'` | Floating window instead of the drawer: drag the header, resize from the bottom-right corner, – minimize, ◐ fade when not hovered. Position, size and both toggles are remembered. |
| `search: true` | Search box that filters controls by label. A section whose title matches shows all its controls. |
| `logs: true` | Adds a Logs tab. Write to it with `ui.log()`. |
| `settings: true` | Adds a Settings tab with the theme, a recorder to rebind the panel hotkey, the fade opacity (float mode), and Export (.json download), Copy to clipboard, Import (.json) and Reset to defaults (asks first). It also has an accent-color picker. It stores `uiTheme`, `uiAccent`, `uiHotkey` and `uiOpacity` in `state`. |
| `theme` | `'dark'` (default), `'light'`, `'midnight'` or `'system'`. With `settings: true` this is only the first-run choice. |
| `onUrlChange(url, ui)` | Called when the URL changes without a page load (single-page apps). Checked twice a second. |
| `menu: false` | Don't add "Toggle …" and "Reset … position" to the userscript manager's menu (only added when the script grants `GM_registerMenuCommand`). |
| `width`, `accent` | Starting drawer width (`380` or `'24rem'`; 340 px by default) and highlight color (default `#1a9fff`). The user can resize the drawer by dragging its left edge, or by focusing the edge and pressing ← →. Double-clicking the edge restores the starting width. The chosen width is remembered. |
| `handle: false` | Hide the closed-state pill (then open it with the hotkey or `ui.open()`). |

Item types (every one takes optional `info`, shown as an ⓘ tooltip):

| `type` | Fields | Value |
|---|---|---|
| `toggle` | `key`, `label` | boolean |
| `slider` | `key`, `label`, `min`, `max`, `step`, `format(v)`, `input: true` (editable number box instead of the formatted value) | number |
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

Any item, including a `row`, can be greyed out with `disabled: true`, or `disabled: (state) => boolean` to follow other settings. For example, `disabled: (s) => !s.autoRun` greys a slider out while the `autoRun` switch is off and brings it back as soon as the switch is turned on. A greyed-out item can't be clicked, focused or typed into, and a greyed-out `hotkey` doesn't fire. If you change `state` in code, call `ui.render()` to update it.

`ui` methods:

- `open()`, `close()`, `toggle()`, `isOpen()`
- `render()`: save and redraw after you change `state` or the item lists in code
- `setStatus(text)`
- `log(text, level)`: `level` is `'info'` (default), `'warn'`, `'error'` or `'success'`. Keeps the last 500 lines, in memory only.
- `clearLog()`
- `toast(text, level, ms)`: corner notification, 4 s by default; `ms: 0` keeps it until clicked. Hovering pauses it.
- `confirm(question)`: resolves to `true`/`false` from an in-panel dialog
- `importSettings(data)`: apply settings from an export (`{ values: {...} }`) or a plain `{ key: value }` object, with the same checks as Import. Returns how many were applied; throws if `data` isn't an object.
- `resetPosition()`: put the window and the pill back in their corners, and the drawer back to its starting width
- `destroy()`

Also `ui.state` and `ui.host` (the element holding the shadow root).

`DrawerUI.storage.get(key, default)` / `.set(key, value)` / `.remove(key)` is the same GM-or-localStorage store, for your script's own data.

Closing: Esc, ✕, clicking the dimmed page (drawer mode), or the hotkey. Closing hands the keyboard back to the page.

## For AI assistants

- Labels, options and text are set as text, never parsed as HTML. There is no HTML option, so don't build markup strings.
- Keep settings in one flat `state` object of booleans, numbers, strings and (for `multi`) arrays. Do the work in `onChange`, plus once at startup for the restored values.
- Don't query the drawer with `document.querySelector`: it lives in `ui.host.shadowRoot`.
- After changing `state` from code, call `ui.render()`: it saves and redraws.
- Report progress with `ui.log()` and `ui.toast()`. Let a long button action return a promise instead of managing its own spinner.
- When you change `drawer-ui.js`, bump `VERSION`, commit, and push a matching tag (`git tag v1.4.0 && git push origin main v1.4.0`). Wait until `https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/v1.6.0/drawer-ui.js` returns 200, which takes about a minute. Only then point the `@require` lines in `example.user.js`, `test.user.js` and this README at the new tag, and push that. Otherwise people who install in between get a cached 404, and managers report "Error loading dependencies".
- Check changes with `test.html`. Open it in a browser, or run it headless, and read the PASS/FAIL lines: `msedge --headless=new --dump-dom test.html` (Chrome works the same way). It should end with `0 failed`.
