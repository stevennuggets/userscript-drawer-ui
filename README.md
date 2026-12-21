# userscript-drawer-ui

A settings drawer for userscripts: a 340 px panel that slides in from the right over a dimmed, blurred page, with an icon tab bar, pill switches, sliders, dropdowns and buttons. One file, no dependencies, one global: `DrawerUI`.

It renders inside a shadow root, so the page's CSS can't restyle it and its CSS can't touch the page. Clicks, keys and scrolls inside the drawer don't reach the page, which matters on game sites.

Try it: open `demo.html` in a browser and press `` ` ``.

## Use it in a userscript

```js
// ==UserScript==
// @name     My script
// @match    https://example.com/*
// @require  https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/drawer-ui.js
// @grant    none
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
| `storageKey` | Save to `localStorage`. On load, a saved value only replaces a default of the same type. |
| `hotkey` / `hotkeyLabel` | `KeyboardEvent.code` that toggles the drawer, and how to show it in the header. Ignored while typing in a text field. |
| `open` | Start open (first run only when `storageKey` is set). |
| `onToggle(isOpen, ui)` | Called when it opens or closes. |
| `status` | Gray line under the title; change it with `ui.setStatus()`. |
| `width`, `accent` | Drawer width (`380` or `'24rem'`) and highlight color (default `#1a9fff`). |
| `handle: false` | Hide the closed-state pill (then open it with the hotkey or `ui.open()`). |

Item types (every one takes optional `info`, shown as an ⓘ tooltip):

| `type` | Fields | Value |
|---|---|---|
| `toggle` | `key`, `label` | boolean |
| `slider` | `key`, `label`, `min`, `max`, `step`, `format(v)` | number |
| `select` | `key`, `label`, `options` (`['a', 'b']` or `[[value, text]]`), `placeholder` (adds a `''` choice) | keeps the type of the current value: numbers stay numbers |
| `button` | `label`, `onClick(ui, state)` | none |
| `text` | `text` (string, or `(state) => string`) | none |

Any control may also have its own `onChange(value, state, ui)`.

`ui` methods: `open()`, `close()`, `toggle()`, `isOpen()`, `render()` (redraw after you change `state` or the item lists in code), `setStatus(text)`, `destroy()`. Also `ui.state` and `ui.host` (the element holding the shadow root).

Closing: Esc, clicking the dimmed page, or the hotkey. Closing hands the keyboard back to the page.

## For AI assistants

- Labels, options and text are set as text, never parsed as HTML. There is no HTML option, so don't build markup strings.
- Keep settings in one flat `state` object of booleans, numbers and strings. Do the work in `onChange`, plus once at startup for the restored values.
- Don't query the drawer with `document.querySelector`: it lives in `ui.host.shadowRoot`.
- After changing `state` from code, call `ui.render()`.
- Check changes with `test.html`. Open it in a browser, or run it headless, and read the PASS/FAIL lines: `msedge --headless=new --dump-dom test.html` (Chrome works the same way). It should end with `0 failed`.
