/* Avatar builder + themes, shared by index.html and monitor.html */
(function () {
  const CHARS = ['🦄', '🐱', '🦊', '🐼', '🐬', '🦋', '🐨', '🦁', '🐰', '🐮', '🐄', '🐸', '🐧', '🦉', '🐻', '🐯', '👧', '👩', '👩‍🦱', '👩‍🦰', '👱‍♀️', '🧕', '👩‍🏫', '👨', '🧑', '🤖', '👽', '🐲', '🌸', '⭐', '🚀'];
  const BGS = ['#E0E7FF', '#FCE7F3', '#DBEAFE', '#D1FAE5', '#FEF3C7', '#FFE4E6', '#EDE9FE', '#CCFBF1', '#FDE68A', '#1E293B'];
  const ACCS = ['', '👓', '👑', '🎀', '🕶️', '🎧', '⭐', '🌈', '🎩', '🌸', '✨', '❤️', '🧢'];
  const DEFAULT = { c: '🦄', bg: '#FCE7F3', a: '👑' };

  const norm = (v) => (v && typeof v === 'object' && CHARS.includes(v.c) ? { c: v.c, bg: BGS.includes(v.bg) ? v.bg : DEFAULT.bg, a: ACCS.includes(v.a) ? v.a : '' } : { ...DEFAULT });

  // size in px
  function html(v, size = 48) {
    v = norm(v);
    return `<span class="avatar" style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;background:${v.bg};font-size:${Math.round(size * 0.58)}px;line-height:1;flex-shrink:0;box-shadow:0 0 0 ${Math.max(2, size / 24)}px #fff, 0 2px 6px rgba(15,23,42,.15)">${v.c}${v.a === '👓' ? `<span style="position:absolute;left:50%;top:${size * 0.42}px;transform:translate(-50%,-50%);font-size:${Math.round(size * 0.54)}px;line-height:1">👓</span>` : v.a ? `<span style="position:absolute;top:${-size * 0.18}px;right:${-size * 0.12}px;font-size:${Math.round(size * 0.4)}px;transform:rotate(15deg)">${v.a}</span>` : ''}</span>`;
  }

  // Builder markup; buttons carry data-av-c / data-av-bg / data-av-a
  function builder(v) {
    v = norm(v);
    const grid = (items, key, render, cols) => `<div class="grid gap-2" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${items.map((it) => `<button type="button" data-av-${key}="${it}" aria-label="${key} ${it || 'none'}" class="rounded-2xl aspect-square grid place-items-center text-2xl transition ${v[key] === it ? 'ring-4 ring-indigo-500 bg-indigo-50' : 'bg-slate-50'}">${render(it)}</button>`).join('')}</div>`;
    return `<div class="flex justify-center py-3">${html(v, 104)}</div>
      <h3 class="font-bold text-sm text-slate-500 mt-3 mb-2">CHARACTER</h3>${grid(CHARS, 'c', (x) => x, 6)}
      <h3 class="font-bold text-sm text-slate-500 mt-4 mb-2">BACKGROUND</h3>${grid(BGS, 'bg', (x) => `<span style="width:70%;height:70%;border-radius:50%;background:${x};box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)"></span>`, 5)}
      <h3 class="font-bold text-sm text-slate-500 mt-4 mb-2">ACCESSORY</h3>${grid(ACCS, 'a', (x) => x || '<span class="text-sm text-slate-400">none</span>', 6)}`;
  }
  // apply a builder click; returns new avatar or null
  function onClick(v, btn) {
    v = norm(v); const d = btn.dataset;
    if (d.avC != null) return { ...v, c: d.avC };
    if (d.avBg != null) return { ...v, bg: d.avBg };
    if (d.avA != null) return { ...v, a: d.avA };
    return null;
  }

  // ---------- themes (student app) ----------
  // Each theme remaps the "indigo" palette the app is built with, plus the page background.
  const THEMES = {
    classic: { name: 'Galaxy', icon: '🌌', bg: 'linear-gradient(180deg,#EEF2FF 0%,#F8FAFC 320px)', p: { 50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 300: '#A5B4FC', 400: '#818CF8', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA', 800: '#3730A3' } },
    unicorn: { name: 'Unicorn', icon: '🦄', bg: 'linear-gradient(180deg,#FCE7F3 0%,#FDF4FF 360px)', p: { 50: '#FDF2F8', 100: '#FCE7F3', 200: '#FBCFE8', 300: '#F9A8D4', 400: '#F472B6', 500: '#EC4899', 600: '#DB2777', 700: '#BE185D', 800: '#9D174D' } },
    ocean: { name: 'Ocean', icon: '🐬', bg: 'linear-gradient(180deg,#E0F2FE 0%,#F0F9FF 360px)', p: { 50: '#F0F9FF', 100: '#E0F2FE', 200: '#BAE6FD', 300: '#7DD3FC', 400: '#38BDF8', 500: '#0EA5E9', 600: '#0284C7', 700: '#0369A1', 800: '#075985' } },
    forest: { name: 'Forest', icon: '🌿', bg: 'linear-gradient(180deg,#DCFCE7 0%,#F0FDF4 360px)', p: { 50: '#F0FDF4', 100: '#DCFCE7', 200: '#BBF7D0', 300: '#86EFAC', 400: '#4ADE80', 500: '#22C55E', 600: '#16A34A', 700: '#15803D', 800: '#166534' } },
    sunset: { name: 'Sunset', icon: '🌅', bg: 'linear-gradient(180deg,#FFEDD5 0%,#FFF7ED 360px)', p: { 50: '#FFF7ED', 100: '#FFEDD5', 200: '#FED7AA', 300: '#FDBA74', 400: '#FB923C', 500: '#F97316', 600: '#EA580C', 700: '#C2410C', 800: '#9A3412' } },
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
  function applyTheme(key) {
    const t = THEMES[key] || THEMES.classic, r = document.documentElement;
    Object.entries(t.p).forEach(([k, v]) => r.style.setProperty(`--p${k}`, rgb(v)));
    document.body && (document.body.style.background = t.bg);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t.p[600]);
  }
  // Tailwind config: "indigo-*" classes read the CSS variables above
  function tailwindColors() {
    const o = {}; [50, 100, 200, 300, 400, 500, 600, 700, 800].forEach((k) => (o[k] = `rgb(var(--p${k}) / <alpha-value>)`)); return { indigo: o };
  }
  function themePicker(current) {
    return `<div class="grid grid-cols-5 gap-2">${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-theme="${k}" class="rounded-2xl p-2 flex flex-col items-center gap-1 ${current === k ? 'ring-4 ring-offset-2' : ''}" style="background:${t.bg};${current === k ? `--tw-ring-color:${t.p[500]}` : ''}">
      <span class="text-2xl">${t.icon}</span><span class="w-full h-2 rounded-full" style="background:linear-gradient(90deg,${t.p[400]},${t.p[700]})"></span><span class="text-xs font-bold" style="color:${t.p[800]}">${t.name}</span></button>`).join('')}</div>`;
  }

  window.Avatar = { CHARS, BGS, ACCS, DEFAULT, norm, html, builder, onClick, THEMES, applyTheme, tailwindColors, themePicker };
  applyTheme('classic');
})();
