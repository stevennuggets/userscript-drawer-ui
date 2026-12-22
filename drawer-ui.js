// drawer-ui.js: a settings panel for userscripts. No dependencies, one global: DrawerUI.
// A slide-in drawer by default, or a floating window (mode: 'float') you can drag, resize, minimize and fade.
// Lives in a shadow root, so page CSS can't restyle it and its CSS can't touch the page.
// Use: @require this file, then DrawerUI.create({ title, state, sections, ... }). See README.md.
(function (root) {
  'use strict';
  const VERSION = '2.9.0';

  // Themes are sets of CSS custom properties on the shadow host. Flat and boxy: --bg base panels, --card raised cards and headers,
  // --bd borders, --hi the hover/focus brighten.
  const LIGHT = '--ring:#15181e;--bg:#f3f5f7;--card:#ffffff;--bd:#cfd5dc;--hi:#e4e9ef;--fg:#15181e;--mut:#5d6675;--trk:#c6ccd6;--in:#fff;--opt:#fff;--knob:#fff';
  const CSS = `
:host{all:initial;--r:2px;--ring:#fff;--bg:#0e141b;--card:#1a2029;--bd:#2a3441;--hi:#232c38;--fg:#dcdedf;--mut:#8b929a;--trk:#2a3441;--in:#1a2029;--opt:#0e141b;--knob:#dcdedf;--font:"Motiva Sans","Inter",system-ui,-apple-system,"Segoe UI",sans-serif}
:host([data-theme=light]){${LIGHT}}
@media (prefers-color-scheme:light){:host([data-theme=system]){${LIGHT}}}
:host([data-theme=midnight]){--bg:#000;--card:#0b0e12;--bd:#1e252e;--hi:#161c24;--mut:#8a93a3;--trk:#1e252e;--in:#0b0e12;--opt:#000}
*{box-sizing:border-box}
.dim{position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .2s ease}
.dim.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;bottom:0;width:var(--w,340px);max-width:calc(100vw / var(--z,1));z-index:2147483647;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:14px/1.35 var(--font);letter-spacing:-.005em;user-select:none;border-left:1px solid var(--bd);transform:translateX(100%);visibility:hidden;transition:transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s linear .22s}
.drawer.e-left{right:auto;left:0;border-left:0;border-right:1px solid var(--bd);transform:translateX(-100%)}
.drawer.e-top,.drawer.e-bottom{left:0;right:0;width:auto;max-width:none;height:calc(75vh / var(--z,1));max-height:calc(100vh / var(--z,1));border-left:0}
.drawer.e-top{bottom:auto;border-bottom:1px solid var(--bd);transform:translateY(-100%)}
.drawer.e-bottom{top:auto;border-top:1px solid var(--bd);transform:translateY(100%)}
.drawer.open{transform:none;visibility:visible;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
.grip{position:absolute;left:-4px;top:0;bottom:0;width:8px;z-index:1;cursor:ew-resize;touch-action:none;outline:none}
.grip::after{content:'';position:absolute;left:3px;top:0;bottom:0;width:2px;background:var(--accent,#1a9fff);opacity:0;transition:opacity .12s}
.grip:hover::after,.grip:focus-visible::after,.grip.drag::after{opacity:1}
.e-left .grip{left:auto;right:-4px}
.e-top .grip,.e-bottom .grip{left:0;right:0;width:auto;height:8px;cursor:ns-resize}
.e-top .grip{top:auto;bottom:-4px}
.e-bottom .grip{top:-4px;bottom:auto}
.e-top .grip::after,.e-bottom .grip::after{left:0;right:0;top:3px;bottom:auto;width:auto;height:2px}
.drawer.float{top:calc(56px + var(--n,0) * 36px);right:calc(var(--n,0) * 36px);bottom:auto;height:var(--h,480px);max-height:calc(100vh / var(--z,1) - 56px - var(--n,0) * 36px);min-width:240px;min-height:140px;border:1px solid var(--bd);border-radius:calc(var(--r) * 2);overflow:hidden;resize:both;transform:scale(.98);opacity:0;transition:transform .15s,opacity .15s,visibility 0s linear .15s}
.drawer.float.open{transform:none;opacity:1;transition:transform .15s,opacity .15s}
.float .head{cursor:move;touch-action:none}
.float.min{height:auto!important;min-height:0;resize:none}
.min .main,.min .search,.min .hints{display:none}
.float.ghost.open:not(:hover):not(:focus-within){opacity:var(--ghost,.35)}
.drawer.full{inset:0!important;width:auto!important;height:auto!important;max-width:none;max-height:none;border:0;border-radius:0;resize:none}
.full .grip{display:none}
.full .head{cursor:default}
.head{padding:12px 10px 10px 16px;background:var(--card);border-bottom:1px solid var(--bd)}
.title{display:flex;align-items:center;gap:6px;font-weight:700;font-size:15px;letter-spacing:-.01em}
.name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.muted{color:var(--mut);font-size:12.5px;font-weight:400;letter-spacing:0}
.status{margin-top:4px}
.status:empty{display:none}
.wbtn{flex:none;width:28px;height:28px;border:1px solid transparent;border-radius:var(--r);background:transparent;color:var(--mut);font:15px/1 var(--font);cursor:pointer;transition:background .12s,color .12s,border-color .12s}
.wbtn:hover,.wbtn:focus-visible{background:var(--hi);color:var(--fg);border-color:var(--bd)}
.wbtn.on{color:var(--accent,#1a9fff)}
.search{padding:8px 10px;border-bottom:1px solid var(--bd)}
.q,.num,.txt{width:100%;padding:7px 10px;border-radius:var(--r);border:1px solid var(--bd);background:var(--in);color:var(--fg);font:inherit;outline:none;transition:border-color .12s,background .12s}
.q:hover,.num:hover,.txt:hover{background:var(--hi)}
.q:focus,.num:focus,.txt:focus{border-color:var(--accent,#1a9fff);background:var(--hi)}
.num{width:76px;padding:3px 6px;text-align:right;font-variant-numeric:tabular-nums}
.tabs{display:flex;gap:2px;padding:6px 8px;border-bottom:1px solid var(--bd);overflow:auto hidden;scrollbar-width:thin;scrollbar-color:var(--trk) transparent}
.tab{flex:1 0 48px;height:38px;display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;overflow:hidden;border:0;border-radius:var(--r);background:transparent;color:var(--mut);font:17px var(--font);cursor:pointer;transition:background .12s,color .12s,box-shadow .12s}
.tl{display:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 11px var(--font);letter-spacing:.08em;text-transform:uppercase}
.tx .tab{container-type:inline-size}
@container (min-width:96px){.tl{display:block}.letter{display:none}}
.tab:hover,.tab:focus-visible{background:var(--hi);color:var(--fg)}
.tab.on{background:var(--hi);color:var(--fg);box-shadow:inset 0 -2px 0 var(--accent,#1a9fff)}
.main{flex:1;min-height:0;display:flex;flex-direction:column}
.t-left .main,.t-right .main{flex-direction:row}
.t-right .main{flex-direction:row-reverse}
.t-bottom .main{flex-direction:column-reverse}
.t-left .tabs,.t-right .tabs{flex-direction:column;padding:8px 6px;border-bottom:0;overflow:hidden auto}
.t-left .tabs{border-right:1px solid var(--bd)}
.t-right .tabs{border-left:1px solid var(--bd)}
.t-bottom .tabs{border-bottom:0;border-top:1px solid var(--bd)}
.ts-fixed .tab{flex:0 0 var(--tabpx,48px)}
.t-left .tab,.t-right .tab{flex:0 0 var(--tabpx,38px);width:40px}
.ts-fill.t-left .tab,.ts-fill.t-right .tab{flex:1 0 38px}
.t-left .tab.on{box-shadow:inset 2px 0 0 var(--accent,#1a9fff)}
.t-right .tab.on{box-shadow:inset -2px 0 0 var(--accent,#1a9fff)}
.t-bottom .tab.on{box-shadow:inset 0 2px 0 var(--accent,#1a9fff)}
.body{flex:1;overflow:auto;padding:10px 10px 18px;scrollbar-width:thin;scrollbar-color:var(--trk) transparent}
.cols .body{display:flex;gap:8px;overflow:auto hidden;padding:10px}
.cols .body>.card{flex:1 0 var(--panemin,280px);margin:0;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:var(--trk) transparent}
.cols .phead{position:sticky;top:0;z-index:1;background:var(--card)}
.cols .empty{flex:1}
.follow.cols .tabs{gap:8px;padding-left:10px;padding-right:10px} /* same gap and sides as the pane row, so each tab sits over its pane */
.follow.cols .main{overflow:auto hidden;scrollbar-width:thin;scrollbar-color:var(--trk) transparent}
.follow.cols .tabs,.follow.cols .body{flex:none;width:max-content;min-width:100%;overflow:visible}
.follow.cols .body{flex:1;min-height:0}
.pfixed.cols .body>.card{flex:0 0 max(var(--panepx),var(--panemin,280px))}
.follow.ts-fixed.cols .body>.card,.follow.ts-fixed.cols .tab{flex:0 0 max(var(--tabpx,48px),var(--panemin,280px))}
.follow.ts-fill.cols .tab{flex:1 0 var(--panemin,280px)}
.in{animation:fadein .2s ease-out}
.card.flash{animation:flash .7s,fadein .2s ease-out}
@keyframes fadein{from{opacity:0}}
@keyframes flash{from{border-color:var(--accent,#1a9fff)}}
.hints{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px 14px;padding:7px 16px;background:var(--card);border-top:1px solid var(--bd);color:var(--mut);font-size:11px}
.hint{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;transition:opacity .12s}
.hint kbd{min-width:18px;padding:1px 5px;border:1px solid var(--mut);border-radius:var(--r);color:var(--fg);font:700 10px/14px var(--font);text-align:center}
.float:not(.full):not(:hover):not(:focus-within) .hint.aim,:host([data-onpad]) .float:not(.full):not(:focus-within) .hint.aim{opacity:.4}
.empty{padding:24px;text-align:center;color:var(--mut)}
.card{background:var(--card);border:1px solid var(--bd);border-radius:calc(var(--r) * 1.5);margin:0 0 8px;overflow:hidden}
summary,.phead{list-style:none;display:flex;align-items:center;gap:10px;padding:11px 14px;font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
summary{cursor:pointer;transition:background .12s,color .12s}
summary::-webkit-details-marker{display:none}
summary::after{content:'';margin-left:auto;width:6px;height:6px;border:solid var(--mut);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);transition:transform .15s}
details[open]>summary::after{transform:translateY(2px) rotate(-135deg)}
summary:hover{background:var(--hi);color:var(--fg)}
.row,.pad,.hrow{border-top:1px solid var(--bd)}
.hrow{display:flex;flex-wrap:wrap}
.hrow>*{flex:1 1 110px;min-width:0;border-top:0}
.hrow>*+*{border-left:1px solid var(--bd)}
.card>:first-child{border-top:0}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;cursor:pointer;transition:background .12s}
.row:hover,.row:focus-within{background:var(--hi)}
.row.col{flex-direction:column;align-items:stretch;gap:8px}
.pad{padding:10px 14px}
.card>.pad+.pad.btns{border-top:0;padding-top:0}
.line{display:flex;justify-content:space-between;align-items:center;gap:8px}
.val{color:var(--mut);font-weight:600;font-variant-numeric:tabular-nums}
.i{color:var(--mut);cursor:help}
.sw{appearance:none;-webkit-appearance:none;flex:none;width:40px;height:20px;margin:0;border:1px solid var(--bd);border-radius:var(--r);background:var(--trk);position:relative;cursor:pointer;transition:background .15s,border-color .15s}
.sw::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:calc(var(--r) / 2);background:var(--knob);transition:transform .15s cubic-bezier(.2,.8,.2,1)}
.sw:hover{border-color:var(--accent,#1a9fff)}
.sw:checked{background:var(--accent,#1a9fff);border-color:var(--accent,#1a9fff)}
.sw:checked::after{transform:translateX(20px);background:#fff}
input[type=range]{appearance:none;-webkit-appearance:none;width:100%;height:20px;margin:0;background:transparent;cursor:pointer}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:0;background:linear-gradient(to right,var(--accent,#1a9fff) var(--p,0%),var(--trk) var(--p,0%))}
input[type=range]::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:10px;height:18px;margin-top:-7px;border-radius:var(--r);background:var(--fg);transition:background .12s}
input[type=range]:hover::-webkit-slider-thumb,input[type=range]:focus-visible::-webkit-slider-thumb{background:#fff;outline:2px solid var(--accent,#1a9fff)}
input[type=range]::-moz-range-track{height:4px;border-radius:0;background:var(--trk)}
input[type=range]::-moz-range-progress{height:4px;border-radius:0;background:var(--accent,#1a9fff)}
input[type=range]::-moz-range-thumb{width:10px;height:18px;border:0;border-radius:var(--r);background:var(--fg)}
input[type=range]:hover::-moz-range-thumb,input[type=range]:focus-visible::-moz-range-thumb{background:#fff;outline:2px solid var(--accent,#1a9fff)}
select{width:100%;appearance:none;-webkit-appearance:none;padding:7px 30px 7px 10px;border-radius:var(--r);border:1px solid var(--bd);background:var(--in) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238b929a' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 11px center;color:var(--fg);font:inherit;cursor:pointer;transition:border-color .12s,background-color .12s}
select:hover,select:focus{background-color:var(--hi);border-color:var(--accent,#1a9fff)}
option{background:var(--opt);color:var(--fg)}
.chips{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.swatch{flex:none;width:28px;height:28px;padding:0;border:1px solid var(--bd);border-radius:var(--r);background:none;cursor:pointer}
.swatch:hover{border-color:var(--accent,#1a9fff)}
.swatch::-webkit-color-swatch-wrapper{padding:0}
.swatch::-webkit-color-swatch{border:0;border-radius:calc(var(--r) / 2)}
.swatch::-moz-color-swatch{border:0;border-radius:calc(var(--r) / 2)}
.hex{width:84px;text-align:left;font-family:ui-monospace,Consolas,monospace}
.swc{position:relative;display:inline-flex}
.swc .x{position:absolute;top:-6px;right:-6px;width:16px;height:16px;padding:0;border:1px solid var(--bd);border-radius:var(--r);background:var(--card);color:var(--fg);font:11px/14px var(--font);cursor:pointer;opacity:0;transition:opacity .12s}
.swc:hover .x,.swc .x:focus-visible{opacity:1}
.gate{transition:opacity .2s,filter .2s}
.gate.off{opacity:.4;filter:grayscale(1);pointer-events:none}
.chip,.key,.mini{padding:5px 10px;border-radius:var(--r);border:1px solid var(--bd);background:var(--in);color:var(--fg);font:inherit;font-size:12.5px;cursor:pointer;transition:background .12s,border-color .12s}
.chip:hover,.key:hover,.mini:hover{background:var(--hi);border-color:var(--accent,#1a9fff)}
.chip[aria-pressed=true]{background:var(--accent,#1a9fff);border-color:var(--accent,#1a9fff);color:#fff}
.key{flex:none;min-width:84px;font-family:ui-monospace,Consolas,monospace}
.key.rec{border-color:var(--accent,#1a9fff);color:var(--accent,#1a9fff)}
.mini.danger{background:#c23b3b;border-color:#c23b3b;color:#fff}
.mini.danger:hover{background:#d64545}
.btn{position:relative;display:block;width:100%;margin:0;padding:9px 34px 9px 12px;border-radius:var(--r);border:1px solid var(--bd);background:var(--in);color:var(--fg);font:inherit;font-weight:600;text-align:left;cursor:pointer;transition:background .12s,border-color .12s,opacity .12s}
.btn:hover{background:var(--hi);border-color:var(--accent,#1a9fff)}
.btn:active{background:var(--accent,#1a9fff);border-color:var(--accent,#1a9fff);color:#fff}
.btn:disabled{opacity:.6;cursor:progress}
.btn.busy::after{content:'';position:absolute;right:12px;top:50%;width:14px;height:14px;margin-top:-7px;border:2px solid var(--mut);border-top-color:transparent;border-radius:50%;animation:spin .7s linear infinite}
.btn.ok::after,.btn.err::after{position:absolute;right:13px;top:50%;transform:translateY(-50%);font-weight:700;color:var(--c)}
.btn.ok::after{content:'✓'}
.btn.err::after{content:'✕'}
.info{--c:#1a9fff}.warn{--c:#f5b942}.error,.err{--c:#ff5c5c}.success,.ok{--c:#59bf40}
.logbar{display:flex;gap:6px}
.logbar .q{flex:1;padding:5px 10px}
.log{--mut:#8b929a;margin:8px 14px 14px;max-height:50vh;min-height:60px;overflow:auto;padding:8px 10px;border:1px solid var(--bd);border-radius:var(--r);background:#0f2138;color:#dcdedf;font:12px/1.55 ui-monospace,Consolas,monospace;user-select:text;scrollbar-width:thin;scrollbar-color:#3a4656 transparent} /* dark blue in every theme */
.log div{white-space:pre-wrap;word-break:break-word}
.pad>.log{margin:6px 0 0;white-space:pre-wrap;word-break:break-word}
textarea.txt{display:block;resize:vertical;min-height:34px;user-select:text;scrollbar-width:thin}
.log time{color:var(--mut)}
.ver{padding:0 14px;font-size:11px;color:var(--mut);user-select:text}
.lv{color:var(--c)}
.ovls{position:fixed;top:calc(12px + var(--n,0) * 36px);left:calc(12px + var(--n,0) * 36px);z-index:2147483646;display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none}
.ovls.e-left{left:auto;right:12px;top:calc(56px + var(--n,0) * 42px);align-items:flex-end}
.ovls.e-top{top:auto;bottom:12px}
.ovl{min-width:150px;max-width:calc(100vw / var(--z,1));border:1px solid var(--bd);border-radius:calc(var(--r) * 2);background:var(--bg);color:var(--fg);font:13px/1.5 var(--font);opacity:.88;user-select:none}
.ovl[hidden]{display:none}
.ovl.moved{position:fixed}
.ovls.live .ovl{opacity:1;pointer-events:auto;cursor:move;touch-action:none}
.ovh{display:none;align-items:center;gap:2px;padding:2px 2px 2px 10px;background:var(--card);border-bottom:1px solid var(--bd);font-weight:700;font-size:12px}
.live .ovh{display:flex}
.ovt{padding:6px 10px;white-space:pre-wrap;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.toasts{position:fixed;right:16px;bottom:16px;z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.toast{pointer-events:auto;position:relative;overflow:hidden;max-width:320px;padding:10px 14px 12px;border-radius:calc(var(--r) * 1.5);border:1px solid var(--bd);border-left:3px solid var(--c);background:var(--card);color:var(--fg);font:13.5px/1.35 var(--font);cursor:pointer;animation:tin .15s ease-out}
.toast:hover{background:var(--hi)}
.toast i{position:absolute;left:0;bottom:0;width:100%;height:2px;background:var(--c);transform-origin:left;animation:bar linear forwards}
.toast:hover i{animation-play-state:paused}
.modal{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(0,0,0,.6);animation:fadein .2s ease-out}
.modal .box{animation:tin .2s ease-out}
.box{width:min(320px,90vw);padding:18px;border-radius:calc(var(--r) * 2);border:1px solid var(--bd);background:var(--card);color:var(--fg);font:14px/1.4 var(--font)}
.box p{margin:0 0 16px}
.acts{display:flex;justify-content:flex-end;gap:8px}
.pick{display:grid;gap:10px;margin-bottom:16px}
.pick+.acts{flex-direction:row-reverse;justify-content:flex-start}
.pick label{padding:4px 8px;border-radius:var(--r)}
.shade{height:40px;border:1px solid var(--bd);border-radius:var(--r)}
.hue::-webkit-slider-runnable-track{background:linear-gradient(to right,red,#ff0,lime,aqua,blue,#f0f,red)!important}
.hue::-moz-range-track{background:linear-gradient(to right,red,#ff0,lime,aqua,blue,#f0f,red)!important}
.hue::-moz-range-progress{background:none!important}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes bar{to{transform:scaleX(0)}}
@keyframes tin{from{opacity:0;transform:translateY(6px)}}
:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
:host([data-onpad]) :focus{outline:2px solid var(--ring);outline-offset:2px}
:host([data-onpad]) summary:focus{outline-offset:-2px}
/* data-onpad=fill: the control itself, or a switch's, slider's or dropdown's whole row, in the accent color. Swatches, lit chips and the log keep the
   ring, or you couldn't see their own color. --hl holds the accent, because rows turn --accent white for what sits on them. */
:host([data-onpad=fill]){--hl:var(--accent,#1a9fff)}
:host([data-onpad=fill]) :is(.btn,.chip:not([aria-pressed=true]),.key,.mini,.wbtn,.tab,summary):focus{outline:none;background:var(--hl);border-color:var(--hl);color:#fff;--mut:#fff}
:host([data-onpad=fill]) :is(.row:has(>:is(.sw,select,input[type=range]):focus),.pick label:has(:focus)){background:var(--hl);color:#fff;--accent:#fff;--mut:#fff;--trk:rgba(0,0,0,.4)}
:host([data-onpad=fill]) :is(.row:has(>:is(.sw,select,input[type=range]):focus),.pick label:has(:focus)) :is(.sw,select,input[type=range]):focus{outline:none}
:host([data-onpad=fill]) :is(.row:has(>:is(.sw,select,input[type=range]):focus),.pick label:has(:focus)) .sw:checked::after{background:var(--hl)}
:host([data-onpad=fill]) :is(.row:has(>:is(.sw,select,input[type=range]):focus),.pick label:has(:focus)) .chip[aria-pressed=true]{color:var(--hl)}
:host([data-onpad]) :focus{animation:ring .25s ease-out}
:host([data-onpad=fill]) :is(.btn,.chip:not([aria-pressed=true]),.key,.mini,.wbtn,.tab,summary):focus,:host([data-onpad=fill]) :is(.row:has(>:is(.sw,select,input[type=range]):focus),.pick label:has(:focus)){animation:fill .25s ease-out}
@keyframes ring{from{outline-color:transparent}}
@keyframes fill{from{background-color:#fff}}
.cols .row,.cols .pad{scroll-margin-top:40px}
summary:focus-visible{outline-offset:-2px;background:var(--hi);color:var(--fg)}
.handle{position:fixed;top:calc(12px + var(--n,0) * 42px);right:12px;z-index:2147483647;padding:7px 12px;border-radius:var(--r);border:1px solid var(--bd);background:var(--card);color:var(--fg);font:700 11px var(--font);letter-spacing:.08em;text-transform:uppercase;cursor:pointer;touch-action:none;transition:opacity .2s,transform .2s,background .12s,border-color .12s}
.handle:hover{background:var(--hi);border-color:var(--accent,#1a9fff)}
.handle.hide,.handle.off{opacity:0;pointer-events:none;transform:translateX(8px)}
:host([data-still]) :not(.toast>i),:host([data-still]) ::before,:host([data-still]) ::after{animation:none!important;transition:none!important}
:host([data-still]) .toast>i{opacity:0} /* its shrinking is the toast's timer: let it run, unseen */`;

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

  // Storage: GM_getValue/GM_setValue when the userscript @grants them, else localStorage. Values must be JSON-able.
  const gm = () => typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  const storage = {
    get(k, d) {
      try {
        if (gm()) { const v = GM_getValue(k); if (v !== undefined) return v; } // not there: maybe saved before the script had GM_*, so try localStorage
        const s = localStorage.getItem(k);
        return s == null ? d : JSON.parse(s);
      } catch { return d; }
    },
    set(k, v) { try { if (gm()) GM_setValue(k, v); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked: settings just won't survive a reload */ } },
    remove(k) { try { if (typeof GM_deleteValue === 'function') GM_deleteValue(k); localStorage.removeItem(k); } catch { /* blocked */ } },
  };

  const KEYS = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'paste', 'copy', 'cut', 'touchstart', 'touchmove', 'touchend', 'wheel', 'contextmenu'];
  const LEVELS = ['info', 'warn', 'error', 'success'];
  const SYM = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/' };
  // A key combination is stored as 'Ctrl+Alt+Shift+Meta+<KeyboardEvent.code>' (modifiers optional, in that order)
  const combo = (e) => [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', e.code].filter(Boolean).join('+');
  const keyLabel = (c) => c.split('+').map((k) => SYM[k] || k.replace(/^Key|^Digit/, '')).join('+');
  // Several userscripts may each put a panel on one page: each gets a slot (its own default spot), and the one
  // last clicked or opened goes on top. Every script @requires its own copy of this file, so the page is the only shared record.
  const panels = () => document.querySelectorAll('[data-drawer-ui]');
  const front = (host) => { for (const x of panels()) x.style.zIndex = x === host ? '2147483647' : '2147483646'; };
  // '#abc', 'abc' or '#aabbcc' -> '#aabbcc'; anything else -> null
  const hexOf = (x) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(x ?? '').trim()); return m ? '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase() : null; };
  // '#rrggbb' <-> [hue 0-360, saturation 0-100, lightness 0-100]
  const hslOf = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), l = mx - d / 2;
    const hue = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [hue * 60, d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l * 100].map(Math.round);
  };
  const hexOfHsl = (hue, s, l) => '#' + [0, 8, 4].map((n) => {
    const k = (n + hue / 30) % 12, a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    return Math.round((l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0');
  }).join('');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  const zoomOK = !!root.CSS?.supports?.('zoom', '2'); // CSS zoom: every current browser; Firefox only from 126
  const reduced = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const CSS_escape = (x) => (root.CSS?.escape ? root.CSS.escape(x) : String(x).replace(/["\\]/g, '\\$&'));
  const optVals = (it) => [...(it.type === 'select' && it.placeholder != null ? [''] : []), ...(it.options || []).map((x) => (Array.isArray(x) ? x[0] : x))];
  const isOpt = (it, v) => optVals(it).some((ov) => String(ov) === String(v));
  // The option that matches v (a dropdown only hands out text), in the default's type; the empty choice stays ''. undefined: not an option.
  const optOf = (it, v, def) => {
    const ov = optVals(it).find((x) => String(x) === String(v));
    return ov === undefined || ov === '' ? ov : typeof def === 'number' && Number.isFinite(+ov) ? +ov : typeof def === 'string' && def !== '' ? String(ov) : ov;
  };
  // A value from storage or an import file (the page can write its own localStorage, a file can say anything):
  // it must have the current value's type and fit the control. Returns the value to use, or undefined to keep the current one.
  function fit(it, cur, v) {
    if (it.type === 'select') return optOf(it, v, cur); // before the type check: '' (the placeholder) fits a number
    if (it.type === 'textbox') return typeof v === 'string' ? v.slice(0, it.max || undefined) : v === cur ? v : undefined; // also when the default is null or a number
    if (typeof v !== typeof cur || Array.isArray(v) !== Array.isArray(cur)) return undefined;
    if (it.type === 'slider') return Number.isFinite(v) ? clamp(v, it.min ?? 0, it.max ?? 100) : undefined;
    if (it.type === 'multi') return v.filter((x) => isOpt(it, x));
    if (it.type === 'color') return hexOf(v) ?? undefined;
    if (it.type === 'palette') return v.map(hexOf).filter(Boolean);
    return v;
  }

  // layout: true adds a Layout tab for the panel's shape. Those options are fixed in create(), so a change builds the panel again.
  // [state key, create() option, its first-run value from the script's own options, control]
  const side = (s) => s.uiTabs === 'left' || s.uiTabs === 'right';
  const tabsOf = (o) => (['top', 'bottom', 'right'].includes(o.tabs) ? o.tabs : 'left'); // 'side' is the old name for 'left'
  const tabSizeOf = (o) => (o.tabSize === 'fixed' ? 'fixed' : 'fill');
  const edgeOf = (o) => (['left', 'top', 'bottom'].includes(o.edge) ? o.edge : 'right');
  const LAYOUT = [
    ['uiMode', 'mode', (o) => (o.mode === 'float' ? 'float' : 'drawer'), { type: 'select', label: 'Panel', options: [['float', 'Floating window'], ['drawer', 'Slide-in drawer']] }],
    ['uiTabs', 'tabs', tabsOf, { type: 'select', label: 'Tab bar', options: [['left', 'Left'], ['top', 'Top'], ['right', 'Right'], ['bottom', 'Bottom']] }],
    ['uiEdge', 'edge', edgeOf, { type: 'select', label: 'Drawer slides in from', options: [['right', 'Right'], ['left', 'Left'], ['top', 'Top'], ['bottom', 'Bottom']], disabled: (s) => s.uiMode !== 'drawer' }],
    ['uiTabSize', 'tabSize', tabSizeOf, { type: 'select', label: 'Tab size', options: [['fill', 'Fill the bar'], ['fixed', 'Fixed']],
      info: 'Fill: tabs share the tab bar\'s width (or height on the side). Fixed: same size each. Tabs that don\'t fit scroll.' }],
    ['uiTabPx', 'tabPx', (o) => o.tabPx ?? 48, { type: 'slider', label: 'Fixed tab width, top/bottom bar (px)', min: 32, max: 480, step: 8, input: true, live: false, presets: [48, 160, 320], disabled: (s) => s.uiTabSize !== 'fixed' || side(s) }],
    ['uiSideTabPx', 'sideTabPx', (o) => o.sideTabPx ?? o.tabPx ?? 38, { type: 'slider', label: 'Fixed tab height, left/right bar (px)', min: 24, max: 240, step: 2, input: true, live: false, presets: [38, 60, 100], disabled: (s) => s.uiTabSize !== 'fixed' || !side(s) }],
    ['uiFollow', 'panesFollowTabs', (o) => !!o.panesFollowTabs, { type: 'toggle', label: 'Panes follow the tab size', disabled: (s, ui) => !ui.columns() || side(s),
      info: 'Side-by-side panes (top/bottom drawer, fullscreen): each pane is as wide as its tab and sits right under it. Needs the tab bar on top or bottom.' }],
    ['uiPanePx', 'panePx', (o) => o.panePx ?? 320, { type: 'slider', label: 'Pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [320, 480, 640], disabled: (s, ui) => !ui.columns() || s.uiTabSize !== 'fixed' || (s.uiFollow && !side(s)),
      info: 'Width of each side-by-side pane while tabs are fixed and panes don\'t follow the tabs' }],
    ['uiPaneMin', 'paneMin', (o) => o.paneMin ?? 280, { type: 'slider', label: 'Minimum pane size (px)', min: 120, max: 1200, step: 20, input: true, live: false, presets: [200, 280, 400], disabled: (s, ui) => !ui.columns(),
      info: 'Side-by-side panes are never narrower than this; ones that don\'t fit scroll sideways (Ctrl+wheel, Shift+wheel or the scrollbar)' }],
    ['uiTabText', 'tabText', (o) => !!o.tabText, { type: 'toggle', label: 'Show tab names when they fit', info: 'Tabs wider than about 96px show their section\'s name next to the icon' }],
    ['uiPages', 'pages', (o) => !!o.pages, { type: 'toggle', label: 'One page per tab', disabled: (s, ui) => ui.columns(),
      info: 'Off: all sections in one scrolling list, and tabs scroll to them. Side-by-side panes always show every page.' }],
  ];
  const LAYOUT_ITEMS = LAYOUT.map(([key, , , c]) => ({ key, ...c }));
  const LAYOUT_KEYS = new Set(LAYOUT.map(([k]) => k));
  const valuesOf = (saved) => (saved?.values && typeof saved.values === 'object' ? saved.values : {}); // the page may have written anything there
  // The script's options with the saved layout in place, read before create() builds anything. state gets the first-run values,
  // so create() records those as the defaults. A rebuild (o._saved) takes the values already in state.
  function withLayout(o, state) {
    const sv = o._saved ? {} : valuesOf(o.storageKey && storage.get(o.storageKey, null)), p = { ...o };
    for (const [k, opt, first, c] of LAYOUT) {
      if (!(k in state)) state[k] = first(o);
      const v = k in sv ? fit(c, state[k], sv[k]) : undefined;
      p[opt] = v !== undefined ? v : state[k];
    }
    return p;
  }

  function create(o) {
    if (!o || !o.title) throw new Error('DrawerUI.create: title is required');
    const o0 = o, state = o.state || {};
    if (o.layout) o = withLayout(o, state);
    const sections = o.sections || [], float = o.mode === 'float';

    // Built-in tabs, shown after the script's own sections
    const builtin = [];
    // Overlays: small windows outside the panel, each with a "show" and a "pinned" setting (pinned: stays when the panel closes)
    const perf = { text: 'Measuring…', raf: 0, prev: 0, n: 0, sum: 0, worst: 0 }; // frame times since the last tick
    const overlays = (o.overlays || []).map((x) => {
      const v = x === 'performance' ? { id: x } : x;
      if (v?.id === 'performance') return { title: 'Performance', text: () => perf.text, ...v };
      if (!v?.id || !v.text) throw new Error("DrawerUI: an overlay is 'performance' or { id, title, text }");
      return { title: v.id, ...v };
    }).map((v) => ({ ...v, show: `uiShow_${v.id}`, pin: `uiPin_${v.id}`, first: [v.show !== false, !!v.pinned] }));
    for (const v of overlays) { state[v.show] ??= v.first[0]; state[v.pin] ??= v.first[1]; }
    if (o.layout) builtin.push({ id: '_layout', icon: '🧩', title: 'Layout', items: LAYOUT_ITEMS });
    if (overlays.length) builtin.push({ id: '_overlays', icon: '📊', title: 'Overlays', items: [
      { type: 'text', text: 'Small windows over the page. Drag them while this panel is open. Pinned ones stay when it closes, and clicks go through them.' },
      ...overlays.map((v) => ({ type: 'row', items: [{ type: 'toggle', key: v.show, label: v.title }, { type: 'toggle', key: v.pin, label: 'Pinned', disabled: (s) => !s[v.show] }] })),
    ] });
    if (o.logs) builtin.push({ id: '_logs', icon: '📜', title: 'Logs', items: [{ type: 'log', label: 'Logs' }] });
    if (o.settings) {
      state.uiTheme ??= o.theme || 'midnight'; state.uiHotkey ??= o.hotkey || ''; state.uiOpacity ??= 35; state.uiAccent ??= o.accent || '#1a9fff'; state.uiScale ??= o.scale || 100; state.uiRadius ??= o.radius ?? 2; state.uiReduceMotion ??= !!o.reduceMotion;
      if (o.gamepad !== false) { state.uiPadFocus ??= o.padFocus === 'ring' ? 'ring' : 'fill'; state.uiPadTabs ??= !!o.padTabs; }
      builtin.push({ id: '_settings', icon: '🛠️', title: 'Settings', items: [
        { type: 'select', key: 'uiTheme', label: 'Theme', options: [['dark', 'Dark'], ['light', 'Light'], ['midnight', 'Midnight (OLED)'], ['system', 'Follow system']] },
        { type: 'slider', key: 'uiScale', label: 'Size (DPI scale, %)', min: 50, max: 200, step: 5, input: true, live: false, presets: [100, 125, 150], format: (v) => `${v}%`, disabled: !zoomOK,
          info: zoomOK ? 'Makes the whole panel bigger or smaller, like a display scaling setting' : 'Needs a newer browser (CSS zoom)' },
        { type: 'color', key: 'uiAccent', label: 'Accent color' },
        { type: 'slider', key: 'uiRadius', label: 'Corner radius (px)', min: 0, max: 12, step: 1, input: true, presets: [0, 2, 6], info: '0 is square; the window, cards and controls round together' },
        { type: 'toggle', key: 'uiReduceMotion', label: 'Reduce motion', info: 'Turns off every animation in the panel. Always so when your system asks for reduced motion.' },
        { type: 'hotkey', key: 'uiHotkey', label: 'Open / close panel' },
        ...(float ? [{ type: 'slider', key: 'uiOpacity', label: 'Faded opacity (◐)', min: 10, max: 100, step: 5, input: true }] : []),
        ...(o.gamepad !== false ? [
          { type: 'select', key: 'uiPadFocus', label: 'Gamepad highlight', options: [['ring', 'White outline'], ['fill', 'Filled with the accent color']] },
          { type: 'toggle', key: 'uiPadTabs', label: 'Gamepad can move onto the tabs', info: 'Off: the D-pad and stick skip the tab bar. LB / RB always switch tabs.' },
        ] : []),
        { type: 'button', label: 'Export settings (.json)', onClick: () => exportJson() },
        { type: 'button', label: 'Copy settings to clipboard', onClick: () => copyText(JSON.stringify({ values: values() }, null, 2)) },
        { type: 'button', label: 'Import settings (.json)…', onClick: () => importJson() },
        { type: 'button', label: 'Reset everything to defaults', confirm: 'Reset every setting, and the panel layout, to defaults?', onClick: () => reset() },
      ] });
    }
    const secs = () => [...sections, ...builtin];

    const flat = (its) => its.flatMap((it) => (it.type === 'row' ? flat(it.items || []) : [it])); // a row's controls are items too
    const blank = (it) => (it.type === 'toggle' ? false : it.type === 'slider' ? it.min ?? 0 : it.type === 'multi' || it.type === 'palette' ? [] : it.type === 'color' ? '#000000' : '');
    const accept = (k, v) => fit(byKey[k], defaults[k], v);
    const saved = o._saved || (o.storageKey ? storage.get(o.storageKey, null) : null); // _saved: a layout rebuild hands over the old panel's state
    const sv = valuesOf(saved);
    const known = o._known || {}; // key -> its value (JSON) as this tab last loaded or saved it, see save()
    const open = {}, defaults = o._defaults || {}; // a rebuild keeps the real defaults, so Reset still goes back to them
    let items = [], byKey = {}, keys = [];
    function refresh() { // collect the items again: render() calls this, so controls a script adds later get defaults, saved values and hotkeys
      items = flat([...(o.items || []), ...secs().flatMap((s) => s.items || [])]);
      byKey = Object.fromEntries(items.filter((it) => it.key).map((it) => [it.key, it]));
      keys = Object.keys(byKey);
      for (const k of keys) {
        if (k in defaults) continue; // seen before
        if (!(k in state)) state[k] = blank(byKey[k]);
        defaults[k] = structuredClone(state[k]);
        const v = k in sv ? accept(k, sv[k]) : undefined;
        if (v !== undefined) state[k] = v;
        known[k] = JSON.stringify(state[k]);
      }
      for (const s of secs()) if (!(s.id in open)) open[s.id] = saved?.sections?.[s.id] ?? !!s.open;
    }
    refresh();
    const okPos = (p) => (p && typeof p === 'object' ? p : null);
    const win = { pos: okPos(saved?.pos), hpos: okPos(saved?.hpos), min: !!saved?.min, ghost: !!saved?.ghost, size: {}, full: !!saved?.full, ov: { ...okPos(saved?.ov) } }; // ov: overlay id -> its position; window, pill, the drawer's size on each edge, fullscreen
    for (const [e, old] of [['right', 'dw'], ['left', 'dw'], ['top', 'dh'], ['bottom', 'dh']]) { // dw/dh: one size shared by two edges, saved before 1.11
      const v = saved?.size?.[e] ?? saved?.[old];
      if (Number.isFinite(v)) win.size[e] = v;
    }
    let page = saved?.page, isOpen = saved?.open ?? !!o.open, status = o.status || '', destroyed = false, query = '', dragged = 0;
    const values = () => ({ ...sv, ...Object.fromEntries(keys.map((k) => [k, state[k]])) });
    // Other tabs save here too: start from what is stored now and write only the settings this tab changed
    const save = () => {
      if (!o.storageKey) return;
      const vals = { ...valuesOf(storage.get(o.storageKey, null)) };
      for (const k of keys) {
        const j = JSON.stringify(state[k]);
        if (j !== known[k] || !(k in vals)) vals[k] = state[k];
        known[k] = j;
      }
      storage.set(o.storageKey, { values: vals, sections: open, page, open: isOpen, ...win });
    };
    const hot = () => (o.settings ? state.uiHotkey : o.hotkey) || '';

    // --- DOM ---
    const host = h('div', { 'data-drawer-ui': o.title }), sh = host.attachShadow({ mode: 'open' });
    const used = [...panels()].map((x) => +x.style.getPropertyValue('--n')); // older versions set none: that's slot 0
    let slot = 0;
    while (used.includes(slot)) slot++;
    host.style.cssText = `position:fixed;top:0;left:0;z-index:2147483647;--n:${slot}`; // a stacking context, so front() can order whole panels
    host.addEventListener('pointerdown', () => front(host), true);
    const dim = h('div', { class: 'dim', onclick: () => api.close() });
    const handle = h('button', { type: 'button', class: 'handle' + (o.handle === false ? ' off' : ''), onclick: () => Date.now() - dragged > 250 && api.open() }, o.title);
    const statusEl = h('div', { class: 'muted status' }, status);
    const wbtn = (icon, title, fn) => h('button', { type: 'button', class: 'wbtn', title, 'aria-label': title, onclick: fn }, icon);
    const minBtn = float && wbtn('–', 'Minimize', () => { win.min = !win.min; save(); layout(); });
    const ghostBtn = float && wbtn('◐', 'Fade when not hovered', () => { win.ghost = !win.ghost; save(); layout(); });
    const fullBtn = wbtn('⛶', 'Fullscreen', () => { win.full = !win.full; save(); layout(); render(); });
    const head = h('div', { class: 'head' }, h('div', { class: 'title' }, h('span', { class: 'name' }, o.title), minBtn, ghostBtn, fullBtn, wbtn('✕', 'Close', () => api.close())), statusEl);
    const q = h('input', { type: 'search', class: 'q', placeholder: 'Search…', 'aria-label': 'Search settings', oninput: () => { query = q.value.trim().toLowerCase(); body.scrollTop = 0; render(); } });
    const tabs = h('nav', { class: 'tabs', 'aria-label': 'Sections' }), body = h('div', { class: 'body' });
    const tabPos = tabsOf(o), edge = edgeOf(o); // edge: which screen edge the slide-in drawer comes from
    const tabSize = tabSizeOf(o);
    // panesFollowTabs: each side-by-side pane is as wide as its tab and sits under it (top/bottom tab bar only); the two rows scroll together
    const follow = !!o.panesFollowTabs && (tabPos === 'top' || tabPos === 'bottom');
    const main = h('div', { class: 'main' }, tabs, body); // following panes: the one scroller for the tab row and the pane row, so they move as one
    const panePx = tabSize === 'fixed' && !follow && Number.isFinite(o.panePx); // fixed tabs, panes of their own width
    const drawer = h('div', { class: `drawer t-${tabPos} ts-${tabSize}` + (follow ? ' follow' : '') + (panePx ? ' pfixed' : '') + (o.tabText ? ' tx' : '') + (float ? ' float' : ` e-${edge}`), role: 'dialog', 'aria-label': o.title },
      head, o.search && h('div', { class: 'search' }, q), main);
    const hints = o.hints === false ? null : h('div', { class: 'hints', 'aria-hidden': 'true' });
    if (hints) drawer.append(hints);
    let onPad = false; // the last input came from a gamepad: the hints name its buttons
    let padAt = null; // { el, r, i }: the control the gamepad is on, its region (header, tabs, body) and place in it, to find it again after a redraw
    const setPad = (v) => { if (!v) padAt = null; if (v !== onPad) { onPad = v; markPad(); drawHints(); } };
    const markPad = () => { if (onPad) host.dataset.onpad = (o.settings ? state.uiPadFocus : o.padFocus) === 'ring' ? 'ring' : 'fill'; else delete host.dataset.onpad; }; // how the control the pad is on looks
    // aim: binds a floating window only takes while the user is at it (dimmed otherwise, see aimed() and padAimed())
    function drawHints() {
      if (!hints) return;
      const hk = hot(), hint = (keys, text, aim) => h('span', { class: 'hint' + (aim ? ' aim' : '') }, keys.map((k) => h('kbd', {}, k)), text);
      hints.replaceChildren(...[
        onPad && hint(['D-pad'], 'Move', true), onPad && hint(['A'], 'Select', true),
        (onPad || o.tabKeys !== false) && tabs.children.length > 1 && hint(onPad ? ['LB', 'RB'] : ['Q', 'E'], 'Switch tab', true),
        hint([onPad ? 'B' : 'Esc'], 'Close', true),
        onPad ? hint(['View'], 'Open / close') : hk && hint([hotLabel(hk)], 'Open / close'),
      ].filter(Boolean));
    }
    const hotLabel = (hk) => (hk === o.hotkey && o.hotkeyLabel) || keyLabel(hk);
    const toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    if (o.width) drawer.style.setProperty('--w', typeof o.width === 'number' ? o.width + 'px' : o.width);
    const tabPx = tabPos === 'left' || tabPos === 'right' ? o.sideTabPx ?? o.tabPx : o.tabPx; // side bars have their own size; tabPx alone sets both
    if (Number.isFinite(tabPx)) drawer.style.setProperty('--tabpx', clamp(tabPx, 24, 600) + 'px'); // a fixed tab's size along the bar
    if (panePx) drawer.style.setProperty('--panepx', clamp(o.panePx, 120, 1200) + 'px');
    if (Number.isFinite(o.paneMin)) drawer.style.setProperty('--panemin', clamp(o.paneMin, 120, 1200) + 'px'); // side-by-side panes are never narrower
    // Slide-in drawer: drag its inner edge to resize it (arrow keys when focused, double-click for the default size).
    // A left/right drawer's size is its width, a top/bottom drawer's its height; each edge keeps its own (win.size[edge], CSS px).
    const zoom = () => (zoomOK ? clamp((o.settings ? state.uiScale : o.scale ?? 100) / 100, 0.5, 2) : 1);
    const across = edge === 'top' || edge === 'bottom';
    const cols = () => o.columns ?? ((!float && across) || win.full); // every section side by side, as its own pane
    const paged = () => o.pages && !cols();
    const dsClamp = (v) => Math.round(clamp(v, across ? 160 : 240, (across ? innerHeight : innerWidth) / zoom()));
    const setDs = (v) => { if (v == null) delete win.size[edge]; else win.size[edge] = dsClamp(v); save(); layout(); };
    const sizeOf = () => (across ? drawer.offsetHeight : drawer.offsetWidth);
    if (!float) {
      const grow = { right: 'ArrowLeft', left: 'ArrowRight', top: 'ArrowDown', bottom: 'ArrowUp' }[edge], shrink = { right: 'ArrowRight', left: 'ArrowLeft', top: 'ArrowUp', bottom: 'ArrowDown' }[edge];
      const fromPointer = (ev) => ({ right: innerWidth - ev.clientX, left: ev.clientX, top: ev.clientY, bottom: innerHeight - ev.clientY })[edge] / zoom();
      const grip = h('div', { class: 'grip', role: 'separator', 'aria-orientation': across ? 'horizontal' : 'vertical', 'aria-label': 'Resize panel', title: 'Drag to resize, double-click to reset', tabindex: 0,
        ondblclick: () => setDs(null),
        onkeydown: (e) => { const d = e.key === grow ? 20 : e.key === shrink ? -20 : 0; if (d) { e.preventDefault(); setDs(sizeOf() + d); } },
        onpointerdown: (e) => {
          if (e.button !== 0) return;
          e.preventDefault(); grip.classList.add('drag');
          track(grip, e, (ev) => { drawer.style[across ? 'height' : 'width'] = dsClamp(fromPointer(ev)) + 'px'; }, () => { grip.classList.remove('drag'); setDs(sizeOf()); });
        } });
      drawer.prepend(grip);
    }
    const ovBox = h('div', { class: `ovls e-${float ? 'right' : edge}` }, overlays.map((v) => {
      const flip = (k, on) => { set(byKey[k], on); render(); }; // render: the switch in the Overlays tab follows
      v.pinBtn = wbtn('📌', 'Pin: keep it when the panel closes', () => flip(v.pin, !state[v.pin]));
      v.out = h('div', { class: 'ovt' });
      return (v.el = h('div', { class: 'ovl', role: 'region', 'aria-label': v.title }, h('div', { class: 'ovh' }, h('span', { class: 'name' }, v.title), v.pinBtn, wbtn('✕', `Hide ${v.title}`, () => flip(v.show, false))), v.out));
    }));
    sh.append(h('style', {}, CSS), dim, ovBox, handle, drawer, toasts);

    // --- window layout: position, size, minimize, fade, theme ---
    function place(el, p) { // move el to p.x/p.y, kept on screen; no p: back to its CSS corner
      const ok = Number.isFinite(p?.x) && Number.isFinite(p?.y);
      el.classList.toggle('moved', ok);
      if (!ok) { el.style.left = el.style.top = el.style.right = ''; return; }
      const z = zoom(), x = clamp(p.x, 0, innerWidth - Math.min(el.offsetWidth * z, innerWidth)), y = clamp(p.y, 0, innerHeight - Math.min(el.offsetHeight * z, 40)); // p is in screen px
      Object.assign(el.style, { left: x / z + 'px', top: y / z + 'px', right: 'auto' });
    }
    const still = () => !!(o.settings ? state.uiReduceMotion : o.reduceMotion) || reduced(); // the user's switch, or the system's
    function layout() {
      host.toggleAttribute('data-still', !!still());
      host.dataset.theme = state.uiTheme || o.theme || 'midnight';
      host.style.zoom = zoom(); host.style.setProperty('--z', zoom()); // first: everything below measures the zoomed panel
      const accent = o.settings ? hexOf(state.uiAccent) : o.accent;
      if (accent) host.style.setProperty('--accent', accent);
      const rad = o.settings ? state.uiRadius : o.radius; // corners: controls get this, cards 1.5x, the window 2x
      if (Number.isFinite(rad)) host.style.setProperty('--r', clamp(rad, 0, 12) + 'px');
      drawHints(); markPad();
      drawer.classList.toggle('full', win.full); drawer.classList.toggle('cols', cols());
      fullBtn.classList.toggle('on', win.full); fullBtn.setAttribute('aria-pressed', String(win.full));
      fullBtn.title = fullBtn.ariaLabel = win.full ? 'Exit fullscreen' : 'Fullscreen';
      if (float) {
        drawer.classList.toggle('min', win.min && !win.full); minBtn.classList.toggle('on', win.min); minBtn.hidden = win.full;
        drawer.classList.toggle('ghost', win.ghost); ghostBtn.classList.toggle('on', win.ghost);
        drawer.style.setProperty('--ghost', (state.uiOpacity ?? 35) / 100);
        drawer.style.width = win.pos?.w ? win.pos.w + 'px' : '';
        drawer.style.height = win.pos?.h ? win.pos.h + 'px' : '';
        place(drawer, win.pos);
      } else {
        const ds = win.size[edge] ? dsClamp(win.size[edge]) + 'px' : '';
        drawer.style.width = across ? '' : ds;
        drawer.style.height = across ? ds : '';
      }
      place(handle, win.hpos);
      layoutOverlays();
    }
    // Overlay texts are functions of the settings, run once a second and after every change. Nothing runs while none is showing.
    let ovTimer = 0;
    const ovOn = (v) => !!state[v.show] && (isOpen || !!state[v.pin]);
    const ovText = () => { for (const v of overlays) if (ovOn(v)) {
      let t;
      try { t = String((typeof v.text === 'function' ? v.text(state, api) : v.text) ?? ''); } catch (err) { t = `⚠ ${err?.message || err}`; } // one broken overlay must not stop the others, or a setting from being applied
      if (v.out.textContent !== t) v.out.textContent = t;
    } };
    const frame = (t = performance.now()) => {
      perf.raf = requestAnimationFrame(frame);
      if (perf.prev) { const d = t - perf.prev; perf.n++; perf.sum += d; perf.worst = Math.max(perf.worst, d); }
      perf.prev = t;
    };
    const ovTick = () => {
      if (document.hidden) perf.prev = 0; // a background tab draws no frames: that gap isn't a slow one
      else if (perf.n) {
        const mem = performance.memory?.usedJSHeapSize; // Chromium only
        perf.text = `FPS: ${Math.round((perf.n * 1000) / perf.sum)}\nFrame: ${(perf.sum / perf.n).toFixed(1)} ms\nSlowest: ${perf.worst.toFixed(1)} ms${mem ? `\nMemory: ${Math.round(mem / 1048576)} MB` : ''}`;
      }
      perf.n = perf.sum = perf.worst = 0;
      ovText();
    };
    function layoutOverlays() {
      if (destroyed || !overlays.length) return;
      ovBox.classList.toggle('live', isOpen);
      for (const v of overlays) {
        v.el.hidden = !ovOn(v);
        v.pinBtn.classList.toggle('on', !!state[v.pin]); v.pinBtn.setAttribute('aria-pressed', String(!!state[v.pin]));
        if (!v.el.hidden) place(v.el, win.ov[v.id]); // a hidden one has no size to keep on screen
      }
      const any = overlays.some(ovOn), fps = overlays.some((v) => v.id === 'performance' && ovOn(v));
      if (any && !ovTimer) ovTimer = setInterval(ovTick, 1000); else if (!any) { clearInterval(ovTimer); ovTimer = 0; }
      if (fps && !perf.raf) { perf.prev = 0; perf.raf = requestAnimationFrame(frame); } else if (!fps && perf.raf) { cancelAnimationFrame(perf.raf); perf.raf = 0; }
      ovText();
    }
    function track(grip, e, move, end) { // follow one pointer drag that started on grip until it is released
      try { grip.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
      const up = () => { for (const [t, f] of on) grip.removeEventListener(t, f); end(); };
      const on = [['pointermove', move], ['pointerup', up], ['pointercancel', up]];
      for (const [t, f] of on) grip.addEventListener(t, f);
    }
    function draggable(grip, el, key, into = () => win) {
      grip.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || (el === drawer && win.full) || (e.target !== grip && e.target.closest('button,input,select'))) return;
        const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        let moved = false;
        track(grip, e, (ev) => {
          if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return; // a click, not a drag yet
          moved = true;
          place(el, { x: ev.clientX - dx, y: ev.clientY - dy });
        }, () => {
          if (!moved) return;
          dragged = Date.now(); // the click that ends a drag must not open or toggle anything
          const b = el.getBoundingClientRect(); // screen px, so a saved position means the same spot at any zoom
          into()[key] = { ...into()[key], x: Math.round(b.left), y: Math.round(b.top) };
          save();
        });
      });
    }
    draggable(handle, handle, 'hpos');
    for (const v of overlays) draggable(v.el, v.el, v.id, () => win.ov); // only while the panel is open: a pinned one lets clicks through
    if (float) draggable(head, drawer, 'pos');
    let sized = null; // last size seen, so only a real resize (CSS resize grip) is saved
    const ro = !float || !root.ResizeObserver ? null : new ResizeObserver(() => {
      const s = { w: drawer.offsetWidth, h: drawer.offsetHeight };
      if (win.full) return; // the screen's size, not one to remember
      if (win.min || !isOpen || !sized || (s.w === sized.w && s.h === sized.h)) { if (!win.min) sized = s; return; }
      const cs = getComputedStyle(drawer);
      if (s.h >= parseFloat(cs.maxHeight) - 1 || s.w >= parseFloat(cs.maxWidth) - 1) { sized = s; return; } // squeezed by a small browser window, not resized by the user
      sized = s; win.pos = { ...win.pos, ...s }; save();
    });
    ro?.observe(drawer);
    const onResize = () => { if (float) place(drawer, win.pos); place(handle, win.hpos); layoutOverlays(); };
    root.addEventListener('resize', onResize);

    // --- controls ---
    const set = (it, v) => { state[it.key] = v; delete known[it.key]; /* always written, even if this tab had the same value */ save(); layout(); regate(); if (o.layout && LAYOUT_KEYS.has(it.key)) relayout(); it.onChange?.(v, state, api); o.onChange?.(it.key, v, state, api); };
    // A new panel in place of this one, in the same ui object; the timer makes Reset or Import (many keys at once) one rebuild
    let relaid = 0;
    const relayout = () => { clearTimeout(relaid); relaid = setTimeout(() => {
      if (destroyed) return;
      const kept = [...toasts.children], snap = { values: values(), sections: open, page, open: isOpen, ...win };
      api.destroy();
      create({ ...o0, state, status, _api: api, _saved: snap, _defaults: defaults, _known: known, _logs: logs, _padAt: padAt, _padDown: padDown });
      api.host.shadowRoot.querySelector('.toasts').append(...kept);
    }); };
    // Greyed out: an item with disabled: true or (state) => boolean is dimmed and can't be used (inert) while it's true.
    const isOff = (it) => (typeof it.disabled === 'function' ? !!it.disabled(state, api) : !!it.disabled);
    let gates = []; // [element, item] for every rendered item that has `disabled`
    let texts = []; // [element, item] for every rendered text or box whose content is a function: kept up to date as settings change
    const retext = () => { for (const [el, it] of texts) { const t = String(it.text(state) ?? ''); if (el.textContent !== t) el.textContent = t; } };
    const regate = () => { retext(); for (const [el, it] of gates) { const off = isOff(it); el.classList.toggle('off', off); el.inert = off; } };
    const paint = (r) => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min || 1)) * 100}%`);
    const fmt = (it, v) => (it.format ? it.format(v) : String(v));
    const tip = (it) => (it.info ? h('span', { class: 'i', title: it.info }, ' ⓘ') : null);
    const blur = (e) => { if (!onPad) e.target.blur(); }; // (a gamepad needs the focus to stay) hand the keyboard back to the page (games) after a click on a switch or a pick from a list
    let recording = null; // { it, b } while a hotkey button waits for a key combination
    const stopRecording = (b) => { const r = recording; if (r && (!b || r.b === b)) { recording = null; showKey(r.it, r.b); } };
    const showKey = (it, b) => { const rec = recording?.b === b; b.textContent = rec ? 'Press keys…' : state[it.key] ? keyLabel(state[it.key]) : 'None'; b.classList.toggle('rec', rec); };
    const logs = o._logs || [];
    let logList = null, logFilter = '';
    const stamp = (l) => l.t.toTimeString().slice(0, 8);
    const logText = (l) => `[${stamp(l)}] ${l.level.toUpperCase()} ${l.msg}`;
    // GM_info needs no @grant; without a userscript manager (a plain page) only the library version is known
    const script = typeof GM_info === 'object' ? GM_info?.script : null;
    const versionLabel = (script?.name ? `${script.name}${script.version ? ' v' + script.version : ''} · ` : '') + `drawer-ui v${VERSION}`;
    const logMatch = (l) => !logFilter || logText(l).toLowerCase().includes(logFilter);
    const logRow = (l) => h('div', { class: l.level }, h('time', {}, stamp(l)), ' ', h('b', { class: 'lv' }, l.level.toUpperCase()), ' ', l.msg);

    function control(it) {
      const el = build(it);
      if (it.disabled != null) for (const e of [el].flat()) { e.classList.add('gate'); gates.push([e, it]); }
      return el;
    }
    function build(it) {
      const v = state[it.key];
      if (it.type === 'toggle') {
        return h('label', { class: 'row', title: it.info }, h('span', {}, it.label, tip(it)),
          h('input', { type: 'checkbox', class: 'sw', checked: !!v, onchange: (e) => { set(it, e.target.checked); blur(e); } }));
      }
      if (it.type === 'slider') {
        const min = it.min ?? 0, max = it.max ?? 100, step = it.step ?? 1;
        const r = h('input', { type: 'range', min, max, step, 'aria-label': it.label });
        const val = it.input ? h('input', { type: 'number', class: 'num', min, max, step, 'aria-label': it.label }) : h('b', { class: 'val' });
        const label = (v) => { if (it.input) val.value = v; else val.textContent = fmt(it, v); };
        // presets: one-click values under the slider; the one matching the current value is highlighted
        const chips = it.presets && h('div', { class: 'chips' }, it.presets.map((p) => h('button', { type: 'button', class: 'chip', 'data-v': p, onclick: (e) => { set(it, clamp(p, min, max)); show(); blur(e); } }, fmt(it, p))));
        const show = () => {
          r.value = state[it.key]; paint(r); label(state[it.key]);
          if (chips) for (const c of chips.children) c.setAttribute('aria-pressed', String(+c.dataset.v === state[it.key]));
        };
        // live: false applies the value when the slider is let go (for settings that move the panel itself, like the size)
        r.addEventListener('input', () => { if (it.live === false) { paint(r); label(+r.value); } else { set(it, +r.value); show(); } });
        if (it.live === false) r.addEventListener('change', () => { set(it, +r.value); show(); });
        if (it.input) val.addEventListener('change', () => { if (val.value !== '' && Number.isFinite(+val.value)) set(it, clamp(+val.value, min, max)); show(); });
        show();
        return h(it.input || chips ? 'div' : 'label', { class: 'row col', title: it.info }, h('span', { class: 'line' }, h('span', {}, it.label, tip(it)), val), r, chips);
      }
      if (it.type === 'select') {
        const opts = [...(it.placeholder != null ? [['', it.placeholder]] : []), ...(it.options || []).map((x) => (Array.isArray(x) ? x : [x, x]))];
        const s = h('select', { onchange: (e) => { set(it, optOf(it, s.value, defaults[it.key])); blur(e); } },
          opts.map(([ov, t]) => h('option', { value: ov, selected: String(v) === String(ov) }, t)));
        return h('label', { class: 'row col', title: it.info }, h('span', {}, it.label, tip(it)), s);
      }
      if (it.type === 'multi') {
        const cur = () => (Array.isArray(state[it.key]) ? state[it.key] : []);
        return h('div', { class: 'row col', title: it.info }, h('span', {}, it.label, tip(it)), h('div', { class: 'chips' },
          (it.options || []).map((x) => (Array.isArray(x) ? x : [x, x])).map(([ov, t]) => {
            const c = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(cur().includes(ov)), onclick: (e) => {
              set(it, cur().includes(ov) ? cur().filter((x) => x !== ov) : [...cur(), ov]);
              c.setAttribute('aria-pressed', String(cur().includes(ov))); blur(e);
            } }, t);
            return c;
          })));
      }
      if (it.type === 'hotkey') {
        const b = h('button', { type: 'button', class: 'key', onblur: () => stopRecording(b), onclick: () => {
          const prev = recording;
          recording = prev?.b === b ? null : { it, b };
          if (prev) showKey(prev.it, prev.b);
          showKey(it, b);
        } });
        showKey(it, b);
        return h('div', { class: 'row', title: it.info || 'Click, then press a key combination. Backspace clears, Esc cancels.' }, h('span', {}, it.label, tip(it)), b);
      }
      if (it.type === 'button') {
        // onClick may return a promise: spinner while it runs, then ✓, or ✕ plus an error toast if it throws
        const b = h('button', { type: 'button', class: 'btn', title: it.info, onclick: async () => {
          if (b.disabled || (it.confirm && !(await api.confirm(it.confirm)))) return;
          b.disabled = true; b.classList.remove('ok', 'err'); b.classList.add('busy');
          let done = 'ok';
          try { await it.onClick?.(api, state); } catch (err) {
            done = 'err';
            api.toast(err?.message || String(err), 'error'); api.log(`${it.label}: ${err?.message || err}`, 'error');
          }
          b.disabled = false; b.classList.replace('busy', done);
          setTimeout(() => b.classList.remove(done), 1200);
        } }, it.label);
        return h('div', { class: 'pad btns' }, b);
      }
      if (it.type === 'row') return h('div', { class: 'hrow' }, (it.items || []).map(control)); // controls side by side, wrapping when narrow
      if (it.type === 'color') {
        const pick = h('input', { type: 'color', class: 'swatch', value: hexOf(v) || '#000000', 'aria-label': it.label });
        const hex = h('input', { type: 'text', class: 'num hex', value: hexOf(v) || '', maxLength: 7, spellcheck: false, 'aria-label': `${it.label} (hex)` });
        pick.addEventListener('input', () => { set(it, pick.value); hex.value = pick.value; });
        hex.addEventListener('change', () => { const c = hexOf(hex.value); if (c) { set(it, c); pick.value = c; } hex.value = hexOf(state[it.key]) || ''; });
        return h('div', { class: 'row', title: it.info }, h('span', {}, it.label, tip(it)), h('span', { class: 'line' }, hex, pick));
      }
      if (it.type === 'palette') {
        const cur = () => (Array.isArray(state[it.key]) ? state[it.key] : []).map(hexOf).filter(Boolean);
        const box = h('div', { class: 'chips' });
        const draw = () => box.replaceChildren(...cur().map((c, i) => {
          const pick = h('input', { type: 'color', class: 'swatch', value: c, title: c, 'aria-label': `${it.label}: color ${i + 1}` });
          pick.addEventListener('input', () => { const a = cur(); a[i] = pick.value; pick.title = pick.value; set(it, a); }); // no redraw: it would close the picker
          return h('span', { class: 'swc' }, pick, h('button', { type: 'button', class: 'x', title: 'Remove', 'aria-label': `Remove color ${i + 1}`, onclick: () => { set(it, cur().filter((_, j) => j !== i)); draw(); } }, '×'));
        }), ...(cur().length < (it.max ?? 12) ? [h('button', { type: 'button', class: 'chip', title: 'Add a color', 'aria-label': `Add a color to ${it.label}`, onclick: () => { set(it, [...cur(), cur().at(-1) || '#1a9fff']); draw(); } }, '+')] : []));
        draw();
        return h('div', { class: 'row col', title: it.info }, h('span', {}, it.label, tip(it)), box);
      }
      if (it.type === 'textbox') { // rows: several lines. live: false applies the text on Enter or when the box is left, not on every key
        const t = h(it.rows ? 'textarea' : 'input', { type: it.rows ? null : 'text', class: 'txt', 'data-key': it.key, rows: it.rows, maxLength: it.max, placeholder: it.placeholder, value: String(v ?? ''), 'aria-label': it.label });
        // typed: text not applied yet. On blur too: after a redraw put the text back (see render()), the browser sends no 'change' for it
        const apply = () => { if (t.typed && !drawing) { t.typed = false; set(it, t.value); } };
        t.addEventListener('input', () => { t.typed = true; if (it.live !== false) apply(); });
        for (const ev of ['change', 'blur']) t.addEventListener(ev, apply);
        return h('label', { class: 'row col', title: it.info }, h('span', {}, it.label, tip(it)), t);
      }
      const filled = (el) => { if (typeof it.text === 'function') texts.push([el, it]); else el.textContent = it.text ?? ''; return el; }; // functions: retext(), at the end of render()
      if (it.type === 'text') return filled(h('div', { class: 'pad muted' }));
      if (it.type === 'box') return h('div', { class: 'pad', title: it.info }, h('span', {}, it.label, tip(it)), filled(h('div', { class: 'log', role: 'region', 'aria-label': it.label || 'Text', tabindex: 0 })));
      if (it.type === 'log') {
        const list = h('div', { class: 'log', role: 'log', 'aria-label': 'Logs', tabindex: 0 }, logs.filter(logMatch).map(logRow));
        logList = list;
        requestAnimationFrame(() => (list.scrollTop = list.scrollHeight));
        return [h('div', { class: 'pad logbar' },
          h('input', { type: 'search', class: 'q', 'data-key': '_logs', placeholder: 'Filter logs…', 'aria-label': 'Filter logs', value: logFilter, oninput: (e) => {
            logFilter = e.target.value.toLowerCase(); list.replaceChildren(...logs.filter(logMatch).map(logRow));
          } }),
          h('button', { type: 'button', class: 'mini', onclick: () => copyText([versionLabel, ...logs.map(logText)].join('\n')).catch((err) => api.toast(`Copy failed: ${err.message}`, 'error')) }, 'Copy'), // first: a gamepad lands here, and a quick A must not clear the log
          h('button', { type: 'button', class: 'mini', onclick: () => api.clearLog() }, 'Clear')),
        h('div', { class: 'ver' }, versionLabel), list];
      }
      throw new Error(`DrawerUI: unknown item type "${it.type}"`);
    }

    // --- settings file: export, import, reset ---
    async function copyText(text) {
      if (typeof GM_setClipboard === 'function') GM_setClipboard(text);
      else await navigator.clipboard.writeText(text); // throws on non-https pages; the caller shows the error
      api.toast('Copied to clipboard', 'success');
    }
    function exportJson() {
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ values: values() }, null, 2)], { type: 'application/json' })), download: `${o.storageKey || o.title}-settings.json` });
      sh.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    function importSettings(data) { // { values: {...} } (an export) or a plain { key: value } object; returns how many were applied
      const vals = data && typeof data.values === 'object' ? data.values : data;
      if (!vals || typeof vals !== 'object' || Array.isArray(vals)) throw new Error('not a settings file');
      const ok = keys.filter((k) => k in vals && accept(k, vals[k]) !== undefined);
      for (const k of ok) set(byKey[k], accept(k, vals[k]));
      render();
      return ok.length;
    }
    function importJson() {
      const f = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
        try {
          const n = importSettings(JSON.parse(await f.files[0].text()));
          api.toast(`Imported ${n} setting${n === 1 ? '' : 's'}`, 'success');
        } catch (err) { api.toast(`Import failed: ${err.message}`, 'error'); }
      } });
      f.click();
    }
    function reset() {
      for (const k of keys) set(byKey[k], structuredClone(defaults[k]));
      Object.assign(win, { pos: null, hpos: null, min: false, ghost: false, size: {}, full: false, ov: {} });
      for (const s of secs()) open[s.id] = !!s.open;
      page = undefined; query = q.value = '';
      save(); layout(); render();
      api.toast('Reset to defaults', 'success');
    }

    // --- sections, tabs, search ---
    const play = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }; // (re)start a CSS animation
    let stepped = null; // id of the tab last picked, for stepTab()
    const markTab = () => {
      let on = new Set([page]);
      if (!host.isConnected) return; // nothing has a position yet
      const br = (follow && cols() ? main : body).getBoundingClientRect();
      if (cols()) { // every pane that is mostly on screen
        on = new Set([...body.children].filter((c) => { const r = c.getBoundingClientRect(); return c.dataset.id && Math.min(r.right, br.right) - Math.max(r.left, br.left) > r.width / 2; }).map((c) => c.dataset.id));
      } else if (!paged()) {
        for (const d of body.querySelectorAll('details')) if (d.getBoundingClientRect().top <= br.top + 12) on = new Set([d.dataset.id]);
      }
      for (const b of tabs.children) b.classList.toggle('on', on.has(b.dataset.id));
      // keep the (first) lit tab in view when the tab bar scrolls; rects are screen px, scroll offsets CSS px
      const b = tabs.querySelector('.on'), tr = tabs.getBoundingClientRect(), z = zoom();
      if (!b || !tr.width) return;
      const r = b.getBoundingClientRect(), side = tabPos === 'left' || tabPos === 'right';
      const [lo, hi, tlo, thi] = side ? [r.top, r.bottom, tr.top, tr.bottom] : [r.left, r.right, tr.left, tr.right];
      const d = lo < tlo ? lo - tlo - 10 : hi > thi ? hi - thi + 10 : 0;
      if (d && !(follow && cols())) tabs[side ? 'scrollTop' : 'scrollLeft'] += d / z; // following panes: the bar scrolls with the panes
    };
    const hit = (it) => (it.type === 'row' ? (it.items || []).some(hit) : null) || [it.label, typeof it.text === 'string' && it.text].some((x) => x && String(x).toLowerCase().includes(query));
    let drawing = false; // render() is replacing the controls: a box that loses the focus to that wasn't left by the user
    function render() {
      const typing = body.contains(sh.activeElement) && sh.activeElement.dataset.key ? sh.activeElement : null;
      refresh();
      gates = []; texts = [];
      const scroll = body.scrollTop, scrollX = body.scrollLeft, all = secs();
      if (!o.pages) page = undefined;
      else if (!all.some((s) => s.id === page)) page = all[0]?.id; // first run, or the saved page is gone (kept while columns show every page)
      tabs.replaceChildren(...(all.length > 1 ? all.map((s) => h('button', { type: 'button', class: 'tab', title: s.title, 'aria-label': s.title, 'data-id': s.id, onclick: () => {
        if (query) { query = q.value = ''; render(); }
        stepped = s.id;
        if (cols()) { // bring that pane into view and flash it
          const c = body.querySelector(`.card[data-id="${CSS_escape(s.id)}"]`);
          c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still() ? 'auto' : 'smooth' });
          play(c, 'flash');
          return;
        }
        if (o.pages) {
          const other = page !== s.id;
          page = s.id; save(); body.scrollTop = 0; render();
          if (other) play(body.querySelector(`.card[data-id="${CSS_escape(s.id)}"]`), 'in');
          return;
        }
        const d = body.querySelector(`details[data-id="${CSS_escape(s.id)}"]`);
        d.open = open[s.id] = true; save(); // the details 'toggle' event comes a moment later
        play(d, 'in');
        d.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
      } }, h('span', { class: s.icon ? 'ic' : 'ic letter', 'aria-hidden': 'true' }, s.icon || s.title[0]), o.tabText ? h('span', { class: 'tl' }, s.title) : null)) : [])); // tabText: the name shows once the tab is wide enough
      tabs.style.display = all.length > 1 ? '' : 'none';
      drawHints();
      // While searching: every section, as flat cards holding only the matches (a section whose title matches keeps all its items)
      const its = (s) => (!query || s.title.toLowerCase().includes(query) ? s.items || [] : (s.items || []).filter(hit));
      const flat = (s) => h('div', { class: 'card', 'data-id': s.id }, h('div', { class: 'phead' }, s.icon ? h('span', { 'aria-hidden': 'true' }, s.icon) : null, s.title), its(s).map(control));
      const top = (o.items || []).filter((it) => !query || hit(it));
      const cards = query ? all.filter((s) => its(s).length).map(flat)
        : cols() ? all.map(flat)
        : o.pages ? all.filter((s) => s.id === page).map(flat)
        : all.map((s) => {
          const d = h('details', { class: 'card', open: open[s.id], 'data-id': s.id }, h('summary', {}, s.icon ? h('span', { 'aria-hidden': 'true' }, s.icon) : null, s.title), (s.items || []).map(control));
          d.addEventListener('toggle', () => { open[s.id] = d.open; save(); });
          return d;
        });
      const sel = typing && [typing.selectionStart, typing.selectionEnd, typing.scrollTop];
      drawing = true;
      body.replaceChildren(...[top.length ? h('div', { class: 'card' }, top.map(control)) : null, ...cards].filter(Boolean));
      drawing = false;
      regate(); ovText();
      if (query && !body.children.length) body.append(h('div', { class: 'empty' }, 'No matches'));
      const box = typing && [...body.querySelectorAll('[data-key]')].find((e) => e.dataset.key === typing.dataset.key);
      if (box) { // the user is typing in it: keep the text, the cursor and the focus
        if (typing.typed) { box.value = typing.value; box.typed = true; }
        box.focus({ preventScroll: true }); box.setSelectionRange(sel[0], sel[1]); box.scrollTop = sel[2];
      }
      body.scrollTop = scroll; body.scrollLeft = scrollX; // (.main keeps its own scroll: its children stay)
      markTab();
    }
    function show(v, quiet) { // quiet: a layout rebuild, nothing opened or closed
      if (destroyed) return;
      isOpen = v; save();
      if (!v) { cancelModal(); stopRecording(); padAt = null; }
      if (v) front(host);
      if (!host.isConnected) document.documentElement.append(host); // the page may have replaced <body>
      drawer.classList.toggle('open', v); dim.classList.toggle('on', v && !float); handle.classList.toggle('hide', v);
      layoutOverlays();
      if (v && float) place(drawer, win.pos); // the screen may have shrunk since
      markTab();
      if (!v && sh.activeElement) sh.activeElement.blur(); // keys go back to the page
      if (!quiet) o.onToggle?.(v, api);
    }

    // --- events ---
    body.addEventListener('scroll', markTab, { passive: true });
    main.addEventListener('scroll', markTab, { passive: true }); // following panes scroll here
    // the mouse wheel scrolls sideways where the content only scrolls sideways: a top/bottom tab bar, and the side-by-side
    // panes (over a gap, over a pane with nothing to scroll up or down, or anywhere with Ctrl held; a longer pane, log or box scrolls down first)
    const tall = (c) => c && c.scrollHeight > c.clientHeight + 1;
    for (const el of [tabs, body]) el.addEventListener('wheel', (e) => {
      const sc = follow && cols() ? main : el; // following panes: both rows scroll together in .main
      if ((el === tabs && (tabPos === 'left' || tabPos === 'right')) || (el === body && (!cols() || (!e.ctrlKey && (tall(e.target.closest('.log,textarea')) || tall(e.target.closest('.card')))))) || sc.scrollWidth <= sc.clientWidth || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      e.preventDefault(); sc.scrollLeft += e.deltaY;
    }, { passive: false });
    drawer.addEventListener('keydown', (e) => { if (e.key === 'Escape') api.close(); }); // from a text box in the panel; onKey does the rest
    // The page (often a game) must not see clicks, keys or scrolls aimed at the drawer.
    for (const ev of KEYS) host.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    const modal = () => sh.querySelector('.modal');
    const cancelModal = () => { const m = modal(); m?.querySelector('.no').click(); return !!m; }; // its Cancel button
    // buttons: [text, value, class]. Resolves to the pressed button's value; the class 'no' marks Cancel.
    const dialog = (label, content, buttons) => new Promise((resolve) => {
      const done = (v) => { m.remove(); resolve(v); };
      const m = h('div', { class: 'modal', onclick: (e) => e.target === m && done(false) },
        h('div', { class: 'box', role: 'alertdialog', 'aria-label': label }, content,
          h('div', { class: 'acts' }, buttons.map(([text, v, cls]) => h('button', { type: 'button', class: 'mini ' + cls, onclick: () => done(v) }, text)))));
      sh.append(m); (m.querySelector('input') || m.querySelector('.no')).focus(); // on Cancel: a double press must not confirm
    });
    // The browser's color picker can't be used with a gamepad: A on a swatch opens this instead
    async function padColor(sw) {
      let hex = sw.value;
      const x = sw.closest('.swc')?.querySelector('.x'), shade = h('div', { class: 'shade' }), text = h('span', { class: 'val' }), hsl = hslOf(hex);
      const show = () => { shade.style.background = hex; text.textContent = hex; };
      const sliders = [['Hue', 360, 5, 'hue'], ['Saturation', 100, 2, ''], ['Lightness', 100, 2, '']].map(([name, max, step, cls], i) => h('input', { type: 'range', class: cls, min: 0, max, value: hsl[i], 'data-step': step, 'aria-label': name,
        oninput: (e) => { paint(e.target); hex = hexOfHsl(...sliders.map((r) => +r.value)); show(); } }));
      sliders.forEach(paint); show();
      const v = await dialog('Pick a color', h('div', { class: 'pick' }, h('div', { class: 'line' }, 'Color', text), shade, sliders.map((r) => h('label', {}, r.getAttribute('aria-label'), r))),
        [['OK', 'ok', ''], x && ['Remove', 'remove', 'danger'], ['Cancel', false, 'no']].filter(Boolean)); // OK first: down from the sliders lands on it
      if (v === 'remove') x.click();
      else if (v && hex !== sw.value) { sw.value = hex; sw.dispatchEvent(new Event('input')); }
    }
    const onKey = (e) => {
      if (!e.code) return;
      setPad(false);
      if (recording) { // a hotkey button is waiting: this key is the new binding
        e.preventDefault(); e.stopPropagation();
        if (/^(Control|Alt|Shift|Meta|OS)/.test(e.code)) return; // a modifier alone: wait for the real key
        const r = recording;
        recording = null;
        if (e.code !== 'Escape') set(r.it, /^(Backspace|Delete)$/.test(e.code) ? '' : combo(e));
        return showKey(r.it, r.b);
      }
      if (e.repeat) return;
      const t = e.composedPath()[0];
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|range|radio|button)$/.test(t.type || ''))) return; // typing
      const c = combo(e);
      if (c === hot()) { e.preventDefault(); return api.toggle(); }
      let used = false;
      for (const it of items) if (it.type === 'hotkey' && it.onPress && state[it.key] === c && !isOff(it)) { e.preventDefault(); it.onPress(api, state); used = true; }
      if (!used && c === 'Escape' && (modal() || (isOpen && aimed()))) { e.preventDefault(); e.stopPropagation(); if (!cancelModal()) api.close(); return; } // focus is often on the page
      if (!used && isOpen && aimed() && !modal() && o.tabKeys !== false && (c === 'KeyQ' || c === 'KeyE')) { e.preventDefault(); e.stopPropagation(); stepTab(c === 'KeyE' ? 1 : -1); } // Q / E: previous / next tab
    };
    // A floating window can stay open over a game: Q / E and Esc are for it only while the mouse is over it or it has focus
    // The pad doesn't count the mouse: a pad player leaves it lying anywhere, and A would flip switches during the game
    const padAimed = () => !float || win.full || !!modal() || !!padAt || (!!sh.activeElement && sh.activeElement !== handle);
    const aimed = () => padAimed() || drawer.matches(':hover');
    // previous/next tab: from the last one picked, else the section with the focus, else the lit ones (several can be: the first going back, the last
    // going forward). Lit tabs alone get stuck: with every section on screen, nothing scrolls and they never change.
    for (const ev of ['focusin', 'pointerdown', 'wheel']) drawer.addEventListener(ev, () => { stepped = null; }, { passive: true, capture: true }); // the user went somewhere else
    function stepTab(d) {
      const b = [...tabs.children], on = b.map((x, i) => (x.classList.contains('on') ? i : -1)).filter((i) => i >= 0);
      if (b.length < 2) return;
      const from = paged() ? -1 : b.findIndex((x) => x.dataset.id === (stepped ?? sh.activeElement?.closest('.card')?.dataset.id));
      const i = from >= 0 ? (from + d + b.length) % b.length : !on.length ? (d > 0 ? 0 : b.length - 1) : d > 0 ? (Math.max(...on) + 1) % b.length : (Math.min(...on) - 1 + b.length) % b.length;
      const id = b[i].dataset.id;
      b[i].click();
      return id;
    }
    // Gamepad (standard layout): LB / RB previous / next tab and B closes while open, View/Back opens and closes.
    // Pads have no events for buttons, so poll once a frame, and only while one is connected.
    // View opens only the first panel on the page that has pad support: every script's copy sees the same press.
    const padTab = (d) => {
      if (!isOpen || !padAimed() || modal()) return;
      const id = stepTab(d);
      if (id) padFocus(navs().find((e) => body.contains(e) && e.closest('.card')?.dataset.id === id), false); // the tab click scrolls by itself
    };
    const padBack = () => {
      if (cancelModal() || !isOpen || !padAimed()) return;
      if (recording) stopRecording();
      else api.close();
    };
    const PAD = { 0: () => isOpen && padAimed() && padPress(), 1: padBack, 4: () => padTab(-1), 5: () => padTab(1),
      8: () => { if (isOpen) api.close(); else if (document.querySelector('[data-drawer-ui][data-pad]') === host) { api.open(); padFocus(padFirst()); } } };
    // What the pad can stand on. Not the small number and hex boxes (nothing to type with) or a palette's small × (Remove is in the color editor).
    const padTabs = () => !!(o.settings ? state.uiPadTabs : o.padTabs);
    const navs = () => [...(modal() || drawer).querySelectorAll('button,summary,select,input,.log,.txt')].filter((e) => !e.disabled && (e.matches('.txt') || !/^(text|number|search|file)$/.test(e.type)) && !e.matches('.x') && (padTabs() || !tabs.contains(e)) && !e.closest('[inert]') && e.getClientRects().length && (e.checkVisibility?.() ?? true));
    const padFirst = () => { const n = navs(); return n.find((e) => body.contains(e)) || n[0]; };
    const regions = [head, tabs, body], regionOf = (e) => regions.findIndex((r) => r.contains(e));
    function padFocus(e, scroll = true) {
      if (!e) return;
      e.focus({ preventScroll: true });
      if (scroll) (e.closest('.row,.pad') || e).scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = regionOf(e);
      if (r >= 0) padAt = { el: e, r, i: navs().filter((x) => regions[r].contains(x)).indexOf(e) }; // a dialog's buttons are in no region: keep the place under it
    }
    // The focused control was redrawn, removed or disabled: go back to it, or to the one in its place
    function padRestore() {
      if (!onPad || !isOpen || !padAt || sh.activeElement || document.activeElement !== document.body) return;
      if (modal()) return padFocus(navs()[0]);
      if (padAt.el.isConnected && padAt.el.disabled) return; // a button still busy: wait, so the next press can't hit its neighbor
      const n = navs(), at = n.filter((x) => regions[padAt.r].contains(x));
      padFocus(n.includes(padAt.el) ? padAt.el : at[Math.min(padAt.i, at.length - 1)] || padFirst());
    }
    let slid = null; // a slider being moved; 'change' is sent when the direction is let go, like a mouse drag
    function padMove(d) { // 'up' | 'down' | 'left' | 'right'
      const cur = sh.activeElement, n = navs(), v = d === 'up' || d === 'down', fwd = d === 'down' || d === 'right';
      if (!n.includes(cur)) return padFocus(padFirst());
      if (!v && cur.type === 'range') { cur[fwd ? 'stepUp' : 'stepDown'](+cur.dataset.step || 1); slid = cur; cur.dispatchEvent(new Event('input')); return; }
      if (!v && cur.tagName === 'SELECT') return padPick(cur, fwd ? 1 : -1);
      if (v && cur.matches('.log') && (fwd ? cur.scrollHeight - cur.clientHeight - cur.scrollTop > 1 : cur.scrollTop > 0)) { cur.scrollTop += cur.clientHeight * (fwd ? 0.4 : -0.4); return; } // at its end, move on
      const box = (e) => { const r = e.getBoundingClientRect(); return v ? [r.top, r.bottom, r.left, r.right] : [r.left, r.right, r.top, r.bottom]; };
      const [a, b, lo, hi] = box(cur), reg = regionOf(cur), card = cur.closest('.card');
      const best = (list) => list.map((e) => { // nearest in that direction; being off to the side counts double
        const [a2, b2, lo2, hi2] = box(e), gap = fwd ? a2 - b : a - b2;
        return { e, gap, level: lo2 < hi && hi2 > lo, score: gap + 2 * Math.max(0, lo2 - hi, lo - hi2) };
      }).filter((x) => x.e !== cur && x.gap >= -2 && (v || x.level || !card || x.e.closest('.card') !== card)).sort((x, y) => x.score - y.score)[0]?.e;
      const sideBar = tabPos === 'left' || tabPos === 'right';
      // Left/right stays level within a section (it may cross to another pane). The same region comes first (scrolled-away rows overlap the
      // header on paper); after that, up/down never jumps into a side tab bar, and left/right only goes between one and the body.
      const other = (r) => r !== reg && (v ? !(sideBar && r === 1) : sideBar && r > 0 && reg > 0);
      padFocus(best(n.filter((e) => regionOf(e) === reg)) || best(n.filter((e) => other(regionOf(e)))));
    }
    function padPick(sel, d) { // next/previous option, wrapping around
      if (!sel.options.length) return;
      sel.selectedIndex = (sel.selectedIndex + d + sel.options.length) % sel.options.length;
      sel.dispatchEvent(new Event('change'));
    }
    function padPress() {
      const cur = sh.activeElement;
      if (!navs().includes(cur)) return padFocus(padFirst());
      padFocus(cur, false); // reached with the mouse or keyboard: remember it too
      if (cur.tagName === 'SELECT') padPick(cur, 1); else if (cur.type === 'color') padColor(cur); else if (cur.type !== 'range') cur.click();
    }
    const padDir = (g) => { // D-pad, else the left stick
      const p = ['up', 'down', 'left', 'right'].find((_, i) => g.buttons[12 + i]?.pressed);
      const [x = 0, y = 0] = g.axes;
      return p || (Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
    };
    const padDown = o._padDown || {}; // a layout rebuild passes it on, so a button still held isn't a new press
    let padRaf = 0;
    const padLoop = () => {
      padRaf = 0;
      if (destroyed) return;
      let pads;
      try { pads = [...(navigator.getGamepads() || [])].filter((g) => g?.mapping === 'standard'); } catch { return; } // the site blocks gamepads (Permissions-Policy): stay off
      if (pads.length) padRaf = requestAnimationFrame(padLoop); // first, so an error in the script's onToggle can't end the loop
      if (pads.some((g) => g.buttons.some((b) => b.pressed))) setPad(true);
      else if (!pads.length) setPad(false); // unplugged
      for (const g of pads) for (const k in PAD) {
        const id = g.index + ':' + k, down = !!g.buttons[k]?.pressed;
        const was = padDown[id];
        padDown[id] = down;
        if (down && !was) PAD[k]();
      }
      let held = '';
      for (const g of pads) { // held: repeats after 400 ms, then every 90 ms
        const id = g.index + ':dir', d = padDir(g), was = padDown[id], now = performance.now();
        held ||= d;
        if (d && was?.d === d && now < was.next) continue;
        padDown[id] = d ? { d, next: now + (was?.d === d ? 90 : 400) } : null;
        if (d && isOpen && padAimed()) { setPad(true); padMove(d); }
      }
      if (slid && held !== 'left' && held !== 'right') { const r = slid; slid = null; r.dispatchEvent(new Event('change')); }
      padRestore();
    };
    const padStart = () => { if (!padRaf) padRaf = requestAnimationFrame(padLoop); };
    if (o.gamepad !== false && navigator.getGamepads) { host.dataset.pad = ''; root.addEventListener('gamepadconnected', padStart); padStart(); } // data-pad: older copies have no pad support, so View skips them
    root.addEventListener('keydown', onKey, true);
    const onMouse = () => setPad(false); // the mouse took over: stop holding the focus
    root.addEventListener('pointerdown', onMouse, true);
    // SPA resilience: if the page wipes <html>'s children, put the panel back
    const keep = new MutationObserver(() => { if (!destroyed && !host.isConnected) document.documentElement.append(host); });
    keep.observe(document.documentElement, { childList: true });
    let url = location.href;
    // shortcut: polls the URL twice a second; hooking history.pushState would be instant but patches the page's own globals
    const urlTimer = o.onUrlChange && setInterval(() => { if (location.href !== url) { url = location.href; o.onUrlChange(url, api); } }, 500);
    const menuIds = o.menu !== false && typeof GM_registerMenuCommand === 'function'
      ? [GM_registerMenuCommand(`Toggle ${o.title}`, () => api.toggle()), GM_registerMenuCommand(`Reset ${o.title} position`, () => api.resetPosition())] : [];

    const api = Object.assign(o._api || {}, { // a layout rebuild fills the script's existing ui object
      host, state,
      open: () => show(true),
      close: () => show(false),
      toggle: () => show(!isOpen),
      isOpen: () => isOpen,
      columns: () => cols(), // true while every section shows side by side (top/bottom drawer, fullscreen)
      render: () => { save(); render(); }, // after changing state or item lists yourself
      setStatus: (t) => { status = t == null ? '' : String(t); statusEl.textContent = status; },
      log: (msg, level = 'info') => {
        const l = { t: new Date(), level: LEVELS.includes(level) ? level : 'info', msg: String(msg) };
        logs.push(l);
        if (logs.length > 500) logs.shift(); // shortcut: last 500 lines, in memory only
        if (!logList?.isConnected || !logMatch(l)) return;
        const atEnd = logList.scrollHeight - logList.scrollTop - logList.clientHeight < 30;
        logList.append(logRow(l));
        if (logList.childElementCount > 500) logList.firstChild.remove();
        if (atEnd) logList.scrollTop = logList.scrollHeight;
      },
      clearLog: () => { logs.length = 0; logList?.replaceChildren(); },
      toast: (msg, type = 'info', ms = 4000) => { // ms 0: stays until clicked
        const t = h('div', { class: `toast ${LEVELS.includes(type) ? type : 'info'}`, role: type === 'error' ? 'alert' : 'status', title: 'Click to dismiss', onclick: () => t.remove() }, String(msg));
        if (ms > 0) {
          const bar = h('i', {});
          bar.style.animationDuration = ms + 'ms'; // the bar's shrink is the timer: hovering pauses both
          bar.addEventListener('animationend', () => t.remove());
          t.append(bar);
        }
        toasts.append(t);
        while (toasts.children.length > 5) toasts.firstChild.remove();
        return t;
      },
      confirm: (msg) => dialog(msg, h('p', {}, msg), [['Cancel', false, 'no'], ['OK', true, 'danger']]), // an in-page yes/no that doesn't block the page like window.confirm
      importSettings,
      resetPosition: () => { win.pos = win.hpos = null; win.size = {}; win.ov = {}; win.full = false; save(); layout(); render(); },
      destroy: () => {
        destroyed = true; keep.disconnect(); ro?.disconnect(); clearInterval(urlTimer); clearInterval(ovTimer); cancelAnimationFrame(perf.raf);
        root.removeEventListener('keydown', onKey, true); root.removeEventListener('pointerdown', onMouse, true); root.removeEventListener('resize', onResize);
        root.removeEventListener('gamepadconnected', padStart); cancelAnimationFrame(padRaf);
        if (typeof GM_unregisterMenuCommand === 'function') menuIds.forEach((id) => GM_unregisterMenuCommand(id));
        host.remove();
      },
    });
    render();
    document.documentElement.append(host);
    layout();
    show(isOpen, !!o._saved);
    if (o._padAt) { setPad(true); padAt = o._padAt; padRestore(); } // rebuilt from the Layout tab with a gamepad
    return api;
  }

  root.DrawerUI = { version: VERSION, create, storage };
})(globalThis); // @require shares the userscript's own global, so DrawerUI is visible to the script that loads it
