/* =====================================================================
   leemgs.github.io — shared site theme controller
   ---------------------------------------------------------------------
   · Single storage key: localStorage['site-theme']
   · Migrates legacy keys: 'leemgs-theme' (aqua|midnight|sepia|forest|academic)
     and 'theme' (dark|light) — and keeps them in sync for older pages.
   · Loaded synchronously in <head> so data-theme is set before first paint.
   · Mounts the top-right Theme Switcher (Light/Dark quick toggle + preset
     <select>) into every element carrying [data-site-theme-slot].
   ===================================================================== */
(function () {
  'use strict';

  var KEY = 'site-theme';
  var LEGACY_KEY = 'leemgs-theme';
  var LEGACY_MODE_KEY = 'theme';
  var PREV_LIGHT_KEY = 'site-theme-prev-light';

  var DEFAULT_THEME = 'aqua';
  var DARK_THEME = 'midnight';
  // Keep the last light preset even when localStorage is blocked.
  var lastLightTheme = null;

  /* order shown in the dropdown */
  var THEMES = ['light', 'aqua', 'midnight', 'sepia', 'forest', 'academic'];

  var LABELS = {
    light: 'Light · Clean',
    aqua: 'Aqua Blue · Default',
    midnight: 'Midnight Dark',
    sepia: 'Warm Paper · Sepia',
    forest: 'Forest Mint',
    academic: 'Classic Academic'
  };

  var META_COLORS = {
    light: '#ffffff',
    aqua: '#39619b',
    midnight: '#070b10',
    sepia: '#806540',
    forest: '#356a50',
    academic: '#263648'
  };

  function normalize(value) {
    if (!value) return null;
    var v = String(value).toLowerCase();
    if (THEMES.indexOf(v) !== -1) return v;
    if (v === 'dark') return 'midnight';
    if (v === 'light-mode' || v === 'lightmode') return 'light';
    if (v === 'default' || v === 'aqua-blue') return 'aqua';
    return null;
  }

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  /* Resolve the active theme: site-theme -> legacy leemgs-theme -> legacy theme -> default */
  function resolveTheme() {
    var t = normalize(readStorage(KEY));
    if (t) return t;
    var legacy = normalize(readStorage(LEGACY_KEY));
    if (legacy) return legacy;
    var mode = readStorage(LEGACY_MODE_KEY);
    if (mode === 'dark') return 'midnight';
    if (mode === 'light') return 'aqua';
    return DEFAULT_THEME;
  }

  function updateMeta(theme) {
    var color = META_COLORS[theme] || META_COLORS[DEFAULT_THEME];
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) {
      var m = document.createElement('meta');
      m.setAttribute('name', 'theme-color');
      m.setAttribute('content', color);
      document.head.appendChild(m);
      return;
    }
    for (var i = 0; i < metas.length; i++) {
      metas[i].removeAttribute('media');
      metas[i].setAttribute('content', color);
    }
  }

  function currentTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    return normalize(attr) || DEFAULT_THEME;
  }

  function renderToggle(btn, theme) {
    var dark = theme === DARK_THEME;
    var icon = btn.querySelector('.site-theme-icon');
    var label = btn.querySelector('.site-theme-label');
    if (icon) icon.textContent = dark ? '🌙' : '☀️';
    if (label) label.textContent = dark ? 'Dark' : 'Light';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.setAttribute('aria-label', dark ? 'Switch to Light theme' : 'Switch to Dark theme');
    btn.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
  }

  function syncUI(theme) {
    var selects = document.querySelectorAll('[data-site-theme-select]');
    for (var i = 0; i < selects.length; i++) selects[i].value = theme;
    var toggles = document.querySelectorAll('[data-site-theme-toggle]');
    for (var j = 0; j < toggles.length; j++) renderToggle(toggles[j], theme);
  }

  /* Apply a theme. persist=true writes every storage key (new + legacy). */
  function applyTheme(theme, persist) {
    theme = normalize(theme) || DEFAULT_THEME;
    if (theme !== DARK_THEME) lastLightTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    updateMeta(theme);
    if (persist) {
      writeStorage(KEY, theme);
      writeStorage(LEGACY_KEY, theme);
      writeStorage(LEGACY_MODE_KEY, theme === DARK_THEME ? 'dark' : 'light');
      if (theme !== DARK_THEME) writeStorage(PREV_LIGHT_KEY, theme);
    }
    syncUI(theme);
    try {
      document.dispatchEvent(new CustomEvent('site-theme-change', { detail: { theme: theme } }));
    } catch (e) {}
    return theme;
  }

  function toggleDarkLight() {
    var cur = currentTheme();
    if (cur === DARK_THEME) {
      var prev = lastLightTheme || normalize(readStorage(PREV_LIGHT_KEY));
      if (!prev || prev === DARK_THEME) prev = 'light';
      applyTheme(prev, true);
    } else {
      lastLightTheme = cur;
      writeStorage(PREV_LIGHT_KEY, cur);
      applyTheme(DARK_THEME, true);
    }
  }

  /* Build the switcher markup inside every [data-site-theme-slot] placeholder. */
  function mountSwitchers() {
    var slots = document.querySelectorAll('[data-site-theme-slot]');
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (slot.querySelector('.site-theme')) continue;

      var wrap = document.createElement('div');
      wrap.className = 'site-theme';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'site-theme-toggle';
      btn.setAttribute('data-site-theme-toggle', '');
      var icon = document.createElement('span');
      icon.className = 'site-theme-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '☀️';
      var lbl = document.createElement('span');
      lbl.className = 'site-theme-label';
      lbl.textContent = 'Light';
      btn.appendChild(icon);
      btn.appendChild(lbl);
      btn.addEventListener('click', toggleDarkLight);

      var picker = document.createElement('label');
      picker.className = 'theme-picker';
      picker.setAttribute('title', 'Design theme');
      var picon = document.createElement('span');
      picon.className = 'theme-picker-icon';
      picon.setAttribute('aria-hidden', 'true');
      picon.textContent = '🎨';
      var select = document.createElement('select');
      select.className = 'theme-select';
      select.id = 'site-theme-select';
      select.setAttribute('data-site-theme-select', '');
      select.setAttribute('aria-label', 'Design theme');
      for (var t = 0; t < THEMES.length; t++) {
        var opt = document.createElement('option');
        opt.value = THEMES[t];
        opt.textContent = LABELS[THEMES[t]];
        select.appendChild(opt);
      }
      select.addEventListener('change', function () {
        applyTheme(this.value, true);
      });
      picker.appendChild(picon);
      picker.appendChild(select);

      wrap.appendChild(btn);
      wrap.appendChild(picker);
      slot.innerHTML = '';
      slot.appendChild(wrap);
    }
    syncUI(currentTheme());
  }

  /* ---- 1) apply immediately (before first paint) ---- */
  var initial = resolveTheme();
  if (initial !== DARK_THEME) lastLightTheme = initial;
  document.documentElement.setAttribute('data-theme', initial);
  updateMeta(initial);
  /* migrate legacy preference to the new shared key */
  if (!readStorage(KEY)) {
    writeStorage(KEY, initial);
    writeStorage(LEGACY_KEY, initial);
    writeStorage(LEGACY_MODE_KEY, initial === DARK_THEME ? 'dark' : 'light');
  }

  /* ---- 2) mount the switcher once the DOM is ready ---- */
  function boot() {
    mountSwitchers();
    if (!readStorage(PREV_LIGHT_KEY) && initial !== DARK_THEME) {
      writeStorage(PREV_LIGHT_KEY, initial);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* ---- 3) keep multiple tabs in sync ---- */
  window.addEventListener('storage', function (e) {
    if (e.key === KEY || e.key === LEGACY_KEY || e.key === LEGACY_MODE_KEY || e.key === null) {
      var next = resolveTheme();
      if (next === DARK_THEME) {
        var previous = normalize(readStorage(PREV_LIGHT_KEY));
        if (previous && previous !== DARK_THEME) lastLightTheme = previous;
      }
      if (next !== currentTheme()) applyTheme(next, false);
      else syncUI(currentTheme());
    }
  });

  /* public API (debugging / page scripts) */
  window.SiteTheme = {
    key: KEY,
    themes: THEMES.slice(),
    defaultTheme: DEFAULT_THEME,
    darkTheme: DARK_THEME,
    get: currentTheme,
    apply: function (theme) { return applyTheme(theme, true); },
    toggle: toggleDarkLight,
    refresh: function () { return applyTheme(resolveTheme(), false); }
  };
}());
