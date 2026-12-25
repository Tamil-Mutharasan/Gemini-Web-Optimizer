// ==UserScript==
// @name         Gemini Web Turbo Optimizer
// @namespace    local.gemini.turbo
// @version      1.0.0
// @description  Lighter gemini.google.com with rounded code blocks, native chat spacing, old-turn trimming and a draggable ON/OFF button.
// @match        https://gemini.google.com/*
// @run-at       document-start
// @noframes
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function () {
  'use strict';

  // ---------------- Config ----------------
  const DEFAULTS = {
    enabled: true,
    noAnim: true,          // No backdrop blur (the expensive effect); animations stay
    capCodeHeight: true,   // Cap tall code blocks to 58vh
    compactOldCode: true,  // 190px preview for large code in older turns
    trimOldTurns: true,    // Hide turns older than keepTurns
    scrollLimit: true,     // Stop upward scroll at the first visible turn
    keepTurns: 5,
    firstPaintTurns: 2,    // Turns drawn first when a chat opens
    largeSpanCount: 200,
    largeCharCount: 2500,
    btnX: null,
    btnY: null,
  };

  function getCfg(key) {
    try {
      return typeof GM_getValue === 'function' ? GM_getValue(key, DEFAULTS[key]) : DEFAULTS[key];
    } catch {
      return DEFAULTS[key];
    }
  }

  function setCfg(key, val) {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(key, val);
    } catch { /* storage unavailable */ }
  }

  const state = {};
  for (const key of Object.keys(DEFAULTS)) state[key] = getCfg(key);
  state.keepTurns = Math.max(2, Number(state.keepTurns) || DEFAULTS.keepTurns);
  state.largeSpanCount = Math.max(40, Number(state.largeSpanCount) || DEFAULTS.largeSpanCount);
  state.largeCharCount = Math.max(500, Number(state.largeCharCount) || DEFAULTS.largeCharCount);

  // ---------------- CSS ----------------
  // Layout rule: never set display, margin, border or min-height on Gemini's own
  // elements. Gemini keeps collapsed code (for example behind "Show code") in the
  // DOM, and any of those properties turns a hidden block into a line or a gap.
  const CSS = `
    html.vm-enabled {
      --vm-code-bg: #1e1f20;
      --vm-code-line: rgba(255, 255, 255, 0.10);
      --vm-radius: 18px;
      --vm-inset: 18px;
    }
    html.vm-enabled body.light-theme {
      --vm-code-bg: #f0f4f9;
      --vm-code-line: rgba(0, 0, 0, 0.09);
    }

    /* Performance */
    html.vm-enabled.vm-no-blur * {
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    html.vm-enabled infinite-scroller.chat-history,
    html.vm-enabled chat-window infinite-scroller {
      overscroll-behavior: contain;
    }
    html.vm-enabled.vm-trim .conversation-container.vm-trimmed {
      display: none !important;
    }

    /* Code block: the shell is the wrapper inside <code-block> that holds the code.
       It only paints a background and corners, so it vanishes when collapsed. */
    html.vm-enabled code-block {
      position: relative;
      border-radius: var(--vm-radius) !important;
    }
    html.vm-enabled code-block > div:has(pre) {
      position: relative;
      background: var(--vm-code-bg) !important;
      border: 0 !important;
      border-radius: var(--vm-radius) !important;
      overflow: hidden;
      overflow: clip; /* clips the corners and keeps a sticky header working */
    }
    html.vm-enabled code-block > div:has(pre) div:has(pre) {
      background: transparent !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }

    html.vm-enabled code-block :is(.code-block-decoration, .header-formatted) {
      padding-left: var(--vm-inset) !important;
      padding-right: 10px !important;
      border-radius: 0 !important;
      background: var(--vm-code-bg) !important;
      box-shadow: inset 0 -1px var(--vm-code-line);
    }

    html.vm-enabled code-block pre {
      box-sizing: border-box !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 14px var(--vm-inset) 18px !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      font-variant-ligatures: none;
      overscroll-behavior-x: contain;
      scrollbar-width: thin;
      scrollbar-color: rgba(150, 150, 150, 0.4) transparent;
    }
    html.vm-enabled code-block pre > code {
      background: transparent !important;
    }

    html.vm-enabled.vm-cap-code code-block:not(.vm-code-uncapped):not(.vm-code-compact) pre {
      max-height: 58vh !important;
      overflow: auto !important;
    }
    html.vm-enabled code-block.vm-code-compact pre {
      max-height: 190px !important;
      overflow: auto !important;
    }

    /* Preview / Full buttons */
    html:not(.vm-enabled) .vm-code-controls { display: none !important; }
    html.vm-enabled .vm-has-ctrl {
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
    }
    .vm-code-controls {
      display: inline-flex;
      gap: 8px;
      margin: 0 6px 0 auto;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .vm-code-controls.vm-floating {
      position: absolute;
      top: 10px;
      right: 56px;
      z-index: 4;
    }
    .vm-code-btn {
      font: 500 12px/1 system-ui, sans-serif;
      height: 28px;
      padding: 0 12px;
      color: inherit;
      background: rgba(128, 128, 128, 0.14);
      border: 1px solid rgba(128, 128, 128, 0.3);
      border-radius: 999px;
      cursor: pointer;
    }
    .vm-code-btn:hover {
      background: rgba(128, 128, 128, 0.28);
      border-color: rgba(128, 128, 128, 0.5);
    }

    /* Floating ON/OFF pill */
    #vm-opt-fab {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 2147483640;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      width: max-content;
      white-space: nowrap;
      padding: 9px 16px;
      border-radius: 999px;
      font: 600 12px/1.2 system-ui, sans-serif;
      color: #e8eaed;
      background: rgba(30, 31, 32, 0.96);
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
      user-select: none;
      touch-action: none;
      cursor: grab;
    }
    #vm-opt-fab.vm-dragging, #vm-opt-fab.vm-dragging button { cursor: grabbing; }
    #vm-opt-fab.vm-fab-on { border-color: rgba(74, 222, 128, 0.55); }
    #vm-opt-fab.vm-fab-off { opacity: 0.8; }
    #vm-opt-fab.vm-fab-off:hover { opacity: 1; }
    #vm-opt-fab button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font: inherit;
      color: inherit;
      background: none;
      border: 0;
      margin: 0;
      padding: 0;
      cursor: pointer;
    }
    #vm-opt-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #9aa0a6;
    }
    #vm-opt-fab.vm-fab-on #vm-opt-dot { background: #4ade80; }
    #vm-opt-fab #vm-opt-trim-btn {
      display: none;
      color: #8ab4f8;
      padding-left: 10px;
      border-left: 1px solid rgba(255, 255, 255, 0.18);
    }
    #vm-opt-fab #vm-opt-trim-btn.vm-visible { display: inline-flex; }
  `;

  if (typeof GM_addStyle === 'function') {
    GM_addStyle(CSS);
  } else {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.documentElement.appendChild(style);
  }

  function applyClasses() {
    const cl = document.documentElement.classList;
    cl.toggle('vm-enabled', !!state.enabled);
    cl.toggle('vm-no-blur', !!(state.enabled && state.noAnim));
    cl.toggle('vm-cap-code', !!(state.enabled && state.capCodeHeight));
    cl.toggle('vm-trim', !!(state.enabled && state.trimOldTurns));
  }

  // ---------------- Upward Scroll Limit ----------------
  let scroller = null;
  let scrollFrame = 0;
  let hiddenCount = 0;
  let totalCount = 0;

  function clampScroll() {
    scrollFrame = 0;
    if (!state.enabled || !state.scrollLimit || !state.trimOldTurns || !hiddenCount) return;
    if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 2) return;
    const first = scroller.querySelector('.conversation-container:not(.vm-trimmed)');
    if (!first) return;
    const offset = first.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const minTop = Math.max(0, Math.floor(scroller.scrollTop + offset - 16));
    if (scroller.scrollTop < minTop - 1) scroller.scrollTop = minTop;
  }

  // Passive + one check per frame, so scrolling is never blocked
  function onScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(clampScroll);
  }

  function bindScroller() {
    if (scroller && scroller.isConnected) return;
    scroller = document.querySelector('infinite-scroller.chat-history, chat-window infinite-scroller');
    if (scroller) scroller.addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------------- Floating Button ----------------
  let fab, fabLabel, trimBtn;

  function placeFab(x, y) {
    const pad = 16;
    const maxX = Math.max(pad, window.innerWidth - fab.offsetWidth - pad);
    const maxY = Math.max(pad, window.innerHeight - fab.offsetHeight - pad);
    fab.style.left = `${Math.min(Math.max(pad, x), maxX)}px`;
    fab.style.top = `${Math.min(Math.max(pad, y), maxY)}px`;
    fab.style.right = fab.style.bottom = 'auto';
  }

  function restoreFab() {
    if (fab && typeof state.btnX === 'number' && typeof state.btnY === 'number') {
      placeFab(state.btnX, state.btnY);
    }
  }

  // Write only on change, so the MutationObserver doesn't retrigger itself
  function setText(el, text) {
    if (el.textContent === text) return false;
    el.textContent = text;
    return true;
  }

  function updateFab() {
    if (!fab) return;
    fab.classList.toggle('vm-fab-on', !!state.enabled);
    fab.classList.toggle('vm-fab-off', !state.enabled);
    let changed = setText(fabLabel, `Optimize Gemini UI: ${state.enabled ? 'ON' : 'OFF'}`);
    const showTrim = !!state.enabled && totalCount > state.keepTurns;
    if (trimBtn.classList.contains('vm-visible') !== showTrim) {
      trimBtn.classList.toggle('vm-visible', showTrim);
      changed = true;
    }
    if (showTrim) {
      const label = state.trimOldTurns && hiddenCount ? `+${hiddenCount} hidden` : 'Hide older';
      changed = setText(trimBtn, label) || changed;
    }
    if (changed) restoreFab();
  }

  function ensureFab() {
    if (!document.body) return;
    if (fab) {
      if (!fab.isConnected) document.body.appendChild(fab);
      return;
    }
    fab = document.createElement('div');
    fab.id = 'vm-opt-fab';
    fab.title = 'Click to toggle (Alt+Shift+O). Drag to move.';

    const main = document.createElement('button');
    main.type = 'button';
    const dot = document.createElement('span');
    dot.id = 'vm-opt-dot';
    fabLabel = document.createElement('span');
    main.append(dot, fabLabel);

    trimBtn = document.createElement('button');
    trimBtn.type = 'button';
    trimBtn.id = 'vm-opt-trim-btn';
    trimBtn.title = 'Show or hide older turns (Alt+Shift+T)';

    fab.append(main, trimBtn);
    document.body.appendChild(fab);

    let drag = null;
    let dragged = false;

    fab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const rect = fab.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      dragged = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) <= 6) return;
      dragged = true;
      fab.classList.add('vm-dragging');
      placeFab(drag.left + dx, drag.top + dy);
    }, { passive: true });

    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      if (!dragged) return;
      fab.classList.remove('vm-dragging');
      const rect = fab.getBoundingClientRect();
      state.btnX = Math.round(rect.left);
      state.btnY = Math.round(rect.top);
      setCfg('btnX', state.btnX);
      setCfg('btnY', state.btnY);
      setTimeout(() => { dragged = false; }, 50);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', restoreFab, { passive: true });

    main.addEventListener('click', () => { if (!dragged) toggle('enabled'); });
    trimBtn.addEventListener('click', () => { if (!dragged) toggle('trimOldTurns'); });

    updateFab();
    restoreFab();
  }

  // ---------------- Code Block Controls ----------------
  function codeWeight(pre) {
    const code = pre.querySelector('code') || pre;
    const spans = code.childElementCount;
    if (spans) {
      return { large: spans >= state.largeSpanCount, meta: `${spans} tokens`, short: `${spans}` };
    }
    const chars = code.textContent.length;
    const kb = `${Math.round(chars / 1024)} KB`;
    return { large: chars >= state.largeCharCount, meta: kb, short: kb };
  }

  function syncButtons(block) {
    const [mode, cap] = block.querySelectorAll('.vm-code-btn');
    if (!cap) return;
    const compact = block.classList.contains('vm-code-compact');
    const uncapped = block.classList.contains('vm-code-uncapped');
    mode.textContent = compact ? `Expand (${mode.dataset.short})` : 'Preview';
    mode.title = `${compact ? 'Expand' : 'Shrink'} code view (${mode.dataset.meta})`;
    cap.textContent = !compact && uncapped ? 'Cap' : 'Full';
    cap.title = !compact && uncapped ? 'Cap height to 58vh' : 'Show full height';
  }

  function makeButton(onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vm-code-btn';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    return btn;
  }

  function mountBar(block, pre, bar) {
    const header = block.querySelector('.code-block-decoration, .header-formatted');
    if (!header) {
      // Stay inside the wrapper, so the buttons hide together with the code
      let shell = pre;
      while (shell.parentElement && shell.parentElement !== block) shell = shell.parentElement;
      bar.classList.add('vm-floating');
      (shell === pre ? block : shell).appendChild(bar);
      return;
    }
    const buttons = header.querySelector('[class*="buttons"]');
    const parent = buttons ? buttons.parentNode : header;
    parent.classList.add('vm-has-ctrl');
    parent.insertBefore(bar, buttons || header.querySelector(':scope > button'));
  }

  function attachControls(block, startCompact) {
    const pre = block.querySelector('pre');
    if (!pre || !pre.textContent) return;
    const { large, meta, short } = codeWeight(pre);
    block.dataset.vmCtrl = large ? '1' : '0';
    if (!large || block.querySelector('.vm-code-controls')) return;

    const bar = document.createElement('div');
    bar.className = 'vm-code-controls';

    const mode = makeButton(() => {
      if (block.classList.toggle('vm-code-compact')) block.classList.remove('vm-code-uncapped');
      syncButtons(block);
    });
    mode.dataset.meta = meta;
    mode.dataset.short = short;

    const cap = makeButton(() => {
      if (block.classList.contains('vm-code-compact')) {
        block.classList.remove('vm-code-compact');
        block.classList.add('vm-code-uncapped');
      } else {
        block.classList.toggle('vm-code-uncapped');
      }
      syncButtons(block);
    });

    bar.append(mode, cap);
    mountBar(block, pre, bar);
    if (startCompact) block.classList.add('vm-code-compact');
    syncButtons(block);
  }

  function setAllCompact(compact) {
    document.querySelectorAll('code-block[data-vm-ctrl="1"]').forEach((block) => {
      block.classList.toggle('vm-code-compact', compact);
      if (compact) block.classList.remove('vm-code-uncapped');
      syncButtons(block);
    });
  }

  // ---------------- Fast Chat Opening ----------------
  const seenTurns = new WeakSet();
  let firstPaint = false;
  let revealTimer = 0;

  // A chat was just opened if none of its turns have been seen before
  function detectNewChat(turns) {
    const fresh = turns.length > 0 && !Array.from(turns).some((t) => seenTurns.has(t));
    turns.forEach((t) => seenTurns.add(t));
    if (!fresh || turns.length <= state.firstPaintTurns) return;
    firstPaint = true;
    clearTimeout(revealTimer);
    revealTimer = setTimeout(revealRest, 400);
  }

  // Bring back the other kept turns without moving what you are reading
  function revealRest() {
    firstPaint = false;
    const el = scroller;
    const fromBottom = el ? el.scrollHeight - el.scrollTop - el.clientHeight : 0;
    runMaintenance();
    if (el && el.isConnected && fromBottom < 80) {
      el.scrollTop = el.scrollHeight - el.clientHeight - fromBottom;
    }
  }

  // ---------------- Maintenance ----------------
  function runMaintenance() {
    ensureFab();
    if (!state.enabled || document.hidden) return updateFab();
    bindScroller();

    const turns = document.querySelectorAll('.conversation-container');
    totalCount = turns.length;
    detectNewChat(turns);
    const keep = firstPaint ? Math.min(state.firstPaintTurns, state.keepTurns) : state.keepTurns;
    const keepStart = Math.max(0, totalCount - keep);
    hiddenCount = state.trimOldTurns ? keepStart : 0;

    turns.forEach((turn, i) => {
      turn.classList.toggle('vm-trimmed', i < hiddenCount);
      if (i < totalCount - 2 && !turn.dataset.vmMedia) {
        turn.dataset.vmMedia = '1';
        turn.querySelectorAll('img').forEach((img) => {
          img.loading = 'lazy';
          img.decoding = 'async';
        });
      }
    });
    updateFab();

    if (!state.compactOldCode) return;
    const streaming = !!document.querySelector(
      'button[aria-label*="Stop" i], [data-test-id="stop-button"], mat-icon[fonticon="stop"]'
    );
    for (let i = hiddenCount; i < totalCount; i++) {
      const latest = i === totalCount - 1;
      if (latest && streaming) continue;
      turns[i]
        .querySelectorAll('code-block:not([data-vm-ctrl])')
        .forEach((block) => attachControls(block, !latest));
    }
  }

  // New turns or code blocks are handled at once, before the browser paints them
  function hasNewContent(records) {
    const wanted = '.conversation-container, code-block';
    return records.some((r) =>
      Array.from(r.addedNodes).some(
        (n) => n.nodeType === 1 && (n.matches(wanted) || n.querySelector(wanted))
      )
    );
  }

  // Everything else is batched, at most ~5 times per second
  let pending = 0;
  function schedule() {
    if (pending || document.hidden) return;
    pending = setTimeout(() => {
      pending = 0;
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(runMaintenance, { timeout: 500 });
      } else {
        runMaintenance();
      }
    }, 200);
  }

  // ---------------- Toggles ----------------
  function toggle(key) {
    state[key] = !state[key];
    setCfg(key, state[key]);
    applyClasses();
    runMaintenance();
  }

  if (typeof GM_registerMenuCommand === 'function') {
    const menu = GM_registerMenuCommand;
    menu('Optimize Gemini UI: ON / OFF (Alt+Shift+O)', () => toggle('enabled'));
    menu('Toggle: Trim Old Turns (Alt+Shift+T)', () => toggle('trimOldTurns'));
    menu('Toggle: Upward Scroll Limit', () => toggle('scrollLimit'));
    menu('Toggle: No Backdrop Blur (Alt+Shift+G)', () => toggle('noAnim'));
    menu('Toggle: Cap Code Height 58vh', () => toggle('capCodeHeight'));
    menu('Toggle: Compact Preview on Old Code', () => toggle('compactOldCode'));
    menu('Compact All Large Code Blocks (Alt+Shift+F)', () => setAllCompact(true));
    menu('Expand All Large Code Blocks', () => setAllCompact(false));
    menu('Reset Floating Button Position', () => {
      state.btnX = state.btnY = null;
      setCfg('btnX', null);
      setCfg('btnY', null);
      if (fab) fab.style.left = fab.style.top = fab.style.right = fab.style.bottom = '';
    });
  }

  let allCompact = false;
  document.addEventListener('keydown', (e) => {
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
    // e.code works on macOS too, where Alt changes e.key
    if (e.code === 'KeyO') toggle('enabled');
    else if (e.code === 'KeyT') toggle('trimOldTurns');
    else if (e.code === 'KeyG') toggle('noAnim');
    else if (e.code === 'KeyF') setAllCompact((allCompact = !allCompact));
  });

  applyClasses();
  new MutationObserver((records) => {
    if (state.enabled && hasNewContent(records)) runMaintenance();
    else schedule();
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('visibilitychange', schedule);
  schedule();
})();
