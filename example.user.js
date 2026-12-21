// ==UserScript==
// @name         drawer-ui example
// @namespace    local.drawer-ui-example
// @version      1.0
// @description  Shows every drawer-ui control. Press ` to open.
// @match        https://example.com/*
// @require      https://raw.githubusercontent.com/stevennuggets/userscript-drawer-ui/main/drawer-ui.js
// @grant        none
// ==/UserScript==
(() => {
  const state = { zoom: 100, theme: 'auto', hideAds: false, speed: 1 }; // defaults; saved values replace them

  const apply = () => {
    document.body.style.zoom = state.zoom / 100;
    document.documentElement.style.filter = state.theme === 'dark' ? 'invert(1) hue-rotate(180deg)' : '';
    document.querySelectorAll('[class*="ad-"]').forEach((el) => (el.style.display = state.hideAds ? 'none' : ''));
  };

  const ui = DrawerUI.create({
    title: 'Page tweaks',
    hotkey: 'Backquote', // a KeyboardEvent.code
    storageKey: 'page-tweaks', // remembers values, open sections and open/closed
    state,
    onChange: apply,
    items: [ // above the sections
      { type: 'toggle', key: 'hideAds', label: 'Hide ads', info: 'Hides elements whose class contains "ad-"' },
    ],
    sections: [
      { id: 'look', icon: '🎨', title: 'Look', open: true, items: [
        { type: 'slider', key: 'zoom', label: 'Zoom', min: 50, max: 200, step: 10, format: (v) => `${v}%` },
        { type: 'select', key: 'theme', label: 'Theme', options: [['auto', 'Site default'], ['dark', 'Force dark']] },
      ] },
      { id: 'video', icon: '▶️', title: 'Video', items: [
        { type: 'slider', key: 'speed', label: 'Playback speed', min: 0.5, max: 3, step: 0.25, format: (v) => `${v}x`,
          onChange: (v) => document.querySelectorAll('video').forEach((el) => (el.playbackRate = v)) },
        { type: 'text', text: (s) => `Videos on this page: ${document.querySelectorAll('video').length}` },
        { type: 'button', label: 'Reset to defaults', onClick: (api) => { Object.assign(state, { zoom: 100, theme: 'auto', speed: 1 }); apply(); api.render(); } },
      ] },
    ],
  });
  ui.setStatus('ready');
  apply();
})();
