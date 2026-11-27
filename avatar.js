/* Avatar builder + themes, shared by index.html and monitor.html */
(function () {
  const CHARS = ['🦄', '🐱', '🦊', '🐼', '🐬', '🦋', '🐨', '🦁', '🐰', '🐮', '🐄', '🐸', '🐧', '🦉', '🐻', '🐯', '👧', '👩', '👩‍🦱', '👩‍🦰', '👱‍♀️', '🧕', '👩‍🏫', '👨', '🧑', '🤖', '👽', '🐲', '🌸', '⭐', '🚀'];
  const BGS = ['#E0E7FF', '#FCE7F3', '#DBEAFE', '#D1FAE5', '#FEF3C7', '#FFE4E6', '#EDE9FE', '#CCFBF1', '#FDE68A', '#1E293B'];
  const ACCS = ['', '👓', '👑', '🎀', '🕶️', '🎧', '⭐', '🌈', '🎩', '🌸', '✨', '❤️', '🧢'];
  const DEFAULT = { c: '🦄', bg: '#FCE7F3', a: '👑' };

  // ---------- v2: build-your-own character (DiceBear "Avataaars", MIT) ----------
  const LIB = { core: 'https://cdn.jsdelivr.net/npm/@dicebear/core@9.2.2/+esm', style: 'https://cdn.jsdelivr.net/npm/@dicebear/avataaars@9.2.2/+esm' };
  const P = {   // part → choices (kid-friendly subset)
    skin: ['ffdbb4', 'edb98a', 'f8d25c', 'fd9841', 'd08b5b', 'ae5d29', '614335'],
    top: ['bigHair', 'bob', 'bun', 'curly', 'curvy', 'frida', 'fro', 'froBand', 'longButNotTooLong', 'miaWallace', 'straight01', 'straight02', 'straightAndStrand', 'dreads', 'dreads01', 'dreads02', 'frizzle', 'shaggy', 'shaggyMullet', 'shortCurly', 'shortFlat', 'shortRound', 'shortWaved', 'sides', 'theCaesar', 'theCaesarAndSidePart', 'shavedSides', 'hijab', 'turban', 'hat', 'winterHat1', 'winterHat02', 'winterHat03', 'winterHat04'],
    hair: ['2c1b18', '4a312c', '724133', 'a55728', 'b58143', 'd6b370', 'c93305', 'ecdcbf', 'e8e1e1', 'f59797', '65c9ff', 'ff488e', 'a7ffc4', '5199e4'],
    eyes: ['default', 'happy', 'wink', 'hearts', 'surprised', 'side', 'squint', 'closed', 'eyeRoll', 'winkWacky', 'cry'],
    brows: ['default', 'defaultNatural', 'raisedExcited', 'raisedExcitedNatural', 'flatNatural', 'upDown', 'upDownNatural', 'sadConcerned', 'angryNatural', 'unibrowNatural'],
    mouth: ['smile', 'twinkle', 'default', 'tongue', 'eating', 'serious', 'disbelief', 'concerned', 'screamOpen', 'grimace', 'sad'],
    glasses: ['', 'prescription01', 'prescription02', 'round', 'kurt', 'wayfarers', 'sunglasses'],
    glassColor: ['262e33', '3c4f5c', '25557c', '5199e4', 'ff488e', 'ff5c5c', 'a7ffc4', 'ffffb1', 'e6e6e6'],
    beard: ['', 'beardLight', 'beardMedium', 'beardMajestic', 'moustacheFancy', 'moustacheMagnum'],
    cloth: ['hoodie', 'shirtCrewNeck', 'shirtScoopNeck', 'shirtVNeck', 'graphicShirt', 'overall', 'collarAndSweater', 'blazerAndShirt', 'blazerAndSweater'],
    clothColor: ['ff488e', 'ffafb9', 'ff5c5c', 'ffffb1', 'a7ffc4', '65c9ff', '5199e4', '25557c', '3c4f5c', '262e33', '929598', 'e6e6e6', 'ffffff'],
    graphic: ['bear', 'deer', 'diamond', 'pizza', 'hola', 'cumbia'],
    bg: ['FCE7F3', 'E0E7FF', 'DBEAFE', 'D1FAE5', 'FEF3C7', 'FFE4E6', 'EDE9FE', 'CCFBF1', 'FDE68A', '1E293B'],
  };
  const TABS = [ // [key, label, kind]  kind: shape = thumbnail previews, color = swatches
    ['skin', '🖐️ Skin', 'color'], ['top', '💇 Hair & hats', 'shape'], ['hair', '🎨 Hair colour', 'color'], ['eyes', '👀 Eyes', 'shape'], ['brows', '🤨 Eyebrows', 'shape'],
    ['mouth', '👄 Mouth', 'shape'], ['glasses', '👓 Glasses', 'shape'], ['glassColor', '🎨 Glasses colour', 'color'], ['beard', '🧔 Beard', 'shape'],
    ['cloth', '👕 Clothes', 'shape'], ['clothColor', '🎨 Clothes colour', 'color'], ['graphic', '🐻 T-shirt picture', 'shape'], ['bg', '🖼️ Background', 'color'],
  ];
  const DEFAULT2 = { v: 2, skin: 'edb98a', top: 'longButNotTooLong', hair: '2c1b18', eyes: 'happy', brows: 'defaultNatural', mouth: 'smile', glasses: '', glassColor: '262e33', beard: '', cloth: 'hoodie', clothColor: 'ff488e', graphic: 'bear', bg: 'FCE7F3' };
  let lib = null, ui = { tab: 'top' }; const waiters = [], cacheUri = new Map();
  const ready = Promise.all([import(LIB.core), import(LIB.style)]).then(([core, style]) => { lib = { create: core.createAvatar, style }; waiters.splice(0).forEach((f) => { try { f(); } catch (e) { console.warn(e); } }); }).catch((e) => console.warn('avatar library failed to load', e));
  const onReady = (f) => (lib ? f() : waiters.push(f));
  const norm2 = (v) => { const o = { ...DEFAULT2 }; for (const k of Object.keys(P)) if (P[k].includes(v?.[k])) o[k] = v[k]; return o; };
  function uri(v) {
    const key = JSON.stringify(v); if (cacheUri.has(key)) return cacheUri.get(key);
    const u = lib.create(lib.style, {
      seed: 'studio', skinColor: [v.skin], top: [v.top], topProbability: 100, hairColor: [v.hair], hatColor: [v.clothColor],
      eyes: [v.eyes], eyebrows: [v.brows], mouth: [v.mouth], nose: ['default'],
      accessories: v.glasses ? [v.glasses] : ['round'], accessoriesProbability: v.glasses ? 100 : 0, accessoriesColor: [v.glassColor],
      facialHair: v.beard ? [v.beard] : ['beardLight'], facialHairProbability: v.beard ? 100 : 0, facialHairColor: [v.hair],
      clothing: [v.cloth], clothesColor: [v.clothColor], clothingGraphic: [v.graphic], backgroundColor: [v.bg],
    }).toDataUri();
    if (cacheUri.size > 600) cacheUri.clear(); cacheUri.set(key, u); return u;
  }

  // ---------- v3: ready-made pictures (github.com/alohe/avatars, MIT; pinned commit) ----------
  const PIC_BASE = 'https://cdn.jsdelivr.net/gh/alohe/avatars@a2ab6d008876133ac16a5484bf29aef22d42e4a0/png/';
  const seq = (p, n) => Array.from({ length: n }, (_, i) => `${p}_${i + 1}`);
  const PICS = [
    ['✨ 3D', [...seq('memo', 35), ...seq('3d', 5)]],
    ['🎨 Colourful', [...seq('vibrent', 27), ...seq('upstream', 22), ...seq('teams', 9)]],
    ['😄 Cartoon', seq('toon', 10)],
    ['✏️ Sketch', [...seq('notion', 15), ...seq('bluey', 10)]],
  ];
  const ALL_PICS = new Set(PICS.flatMap((c) => c[1]));
  const picUrl = (id) => PIC_BASE + id + '.png';

  const norm = (v) => (v && v.v === 3 ? { v: 3, id: ALL_PICS.has(v.id) ? v.id : 'memo_17' } : v && v.v === 2 ? norm2(v) : v && typeof v === 'object' && CHARS.includes(v.c) ? { c: v.c, bg: BGS.includes(v.bg) ? v.bg : DEFAULT.bg, a: ACCS.includes(v.a) ? v.a : '' } : { ...DEFAULT });
  const ring = (size) => `box-shadow:0 0 0 ${Math.max(2, size / 24)}px #fff, 0 2px 6px rgba(15,23,42,.15)`;

  // size in px
  function html(v, size = 48) {
    v = norm(v);
    if (v.v === 3) return `<span class="avatar" style="display:inline-block;width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;background:#EEF2FF;flex-shrink:0;${ring(size)}"><img src="${picUrl(v.id)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block" draggable="false"></span>`;
    if (v.v === 2) {
      const inner = lib ? `<img src="${uri(v)}" alt="" style="width:100%;height:100%;display:block" draggable="false">` : `<span style="font-size:${Math.round(size * 0.4)}px;opacity:.5">⏳</span>`;
      return `<span class="avatar" style="display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;overflow:hidden;background:#${v.bg};flex-shrink:0;${ring(size)}">${inner}</span>`;
    }
    return `<span class="avatar" style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;background:${v.bg};font-size:${Math.round(size * 0.58)}px;line-height:1;flex-shrink:0;box-shadow:0 0 0 ${Math.max(2, size / 24)}px #fff, 0 2px 6px rgba(15,23,42,.15)">${v.c}${v.a === '👓' ? `<span style="position:absolute;left:50%;top:${size * 0.42}px;transform:translate(-50%,-50%);font-size:${Math.round(size * 0.54)}px;line-height:1">👓</span>` : v.a ? `<span style="position:absolute;top:${-size * 0.18}px;right:${-size * 0.12}px;font-size:${Math.round(size * 0.4)}px;transform:rotate(15deg)">${v.a}</span>` : ''}</span>`;
  }

  // Builder markup; buttons carry data-av-c / data-av-bg / data-av-a
  function builder(v) {
    v = norm(v);
    const cur = String(v.v || 1);
    const mode = `<div class="flex gap-2 mb-2">${[['3', '🖼️ Pictures'], ['2', '🧑 Build'], ['1', '😀 Emoji']].map(([m, l]) => `<button type="button" data-av-mode="${m}" class="flex-1 py-2.5 rounded-xl text-sm font-bold ${cur === m ? 'bg-indigo-600 text-white' : 'bg-slate-100'}">${l}</button>`).join('')}</div>`;
    return mode + (v.v === 3 ? builder3(v) : v.v === 2 ? builder2(v) : builder1(v));
  }
  function builder3(v) {
    const cat = PICS.find((c) => c[0] === ui.cat) || PICS.find((c) => c[1].includes(v.id)) || PICS[0];
    return `<div class="flex justify-center py-3">${html(v, 132)}</div>
      <div class="flex gap-1.5 overflow-x-auto pb-2">${PICS.map(([name]) => `<button type="button" data-av3-cat="${name}" class="shrink-0 px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap ${name === cat[0] ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}">${name}</button>`).join('')}</div>
      <div class="grid grid-cols-4 gap-2 mt-1">${cat[1].map((id) => `<button type="button" data-av3-id="${id}" aria-label="${id}" class="aspect-square rounded-full overflow-hidden bg-indigo-50 ${v.id === id ? 'ring-4 ring-indigo-500 ring-offset-2' : ''}"><img src="${picUrl(id)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover"></button>`).join('')}</div>`;
  }
  function builder2(v) {
    if (!lib) return `<div class="text-center py-10 text-slate-500">⏳ Loading the character builder…</div>`;
    const t = TABS.find((x) => x[0] === ui.tab) || TABS[1], [key, , kind] = t;
    const hidden = (k) => (k === 'glassColor' && !v.glasses) || (k === 'graphic' && v.cloth !== 'graphicShirt');
    const tabs = `<div class="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">${TABS.filter((x) => !hidden(x[0])).map(([k, l]) => `<button type="button" data-av2-tab="${k}" class="shrink-0 px-3 py-2 rounded-full text-sm font-bold whitespace-nowrap ${k === key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}">${l}</button>`).join('')}</div>`;
    const opts = P[key].map((val) => {
      const on = v[key] === val;
      const face = kind === 'color' ? `<span style="width:72%;height:72%;border-radius:50%;background:#${val};box-shadow:inset 0 0 0 2px rgba(0,0,0,.1)"></span>`
        : val === '' ? '<span class="text-sm font-semibold text-slate-400">none</span>'
        : `<img src="${uri({ ...v, [key]: val })}" alt="${val}" style="width:100%;height:100%;border-radius:14px" loading="lazy">`;
      return `<button type="button" data-av2-key="${key}" data-av2-val="${val}" aria-label="${key} ${val || 'none'}" class="aspect-square rounded-2xl grid place-items-center overflow-hidden ${on ? 'ring-4 ring-indigo-500' : 'bg-slate-50'}">${face}</button>`;
    }).join('');
    return `<div class="flex justify-center py-3">${html(v, 132)}</div>
      <div class="flex justify-center mb-3"><button type="button" data-av2-random="1" class="px-4 py-2 rounded-full bg-amber-100 text-amber-800 text-sm font-bold">🎲 Surprise me</button></div>
      ${tabs}<div class="grid gap-2 mt-1" style="grid-template-columns:repeat(${kind === 'color' ? 5 : 4},minmax(0,1fr))">${opts}</div>`;
  }
  function builder1(v) {
    const grid = (items, key, render, cols) => `<div class="grid gap-2" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${items.map((it) => `<button type="button" data-av-${key}="${it}" aria-label="${key} ${it || 'none'}" class="rounded-2xl aspect-square grid place-items-center text-2xl transition ${v[key] === it ? 'ring-4 ring-indigo-500 bg-indigo-50' : 'bg-slate-50'}">${render(it)}</button>`).join('')}</div>`;
    return `<div class="flex justify-center py-3">${html(v, 104)}</div>
      <h3 class="font-bold text-sm text-slate-500 mt-3 mb-2">CHARACTER</h3>${grid(CHARS, 'c', (x) => x, 6)}
      <h3 class="font-bold text-sm text-slate-500 mt-4 mb-2">BACKGROUND</h3>${grid(BGS, 'bg', (x) => `<span style="width:70%;height:70%;border-radius:50%;background:${x};box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)"></span>`, 5)}
      <h3 class="font-bold text-sm text-slate-500 mt-4 mb-2">ACCESSORY</h3>${grid(ACCS, 'a', (x) => x || '<span class="text-sm text-slate-400">none</span>', 6)}`;
  }
  // apply a builder click; returns new avatar or null
  function onClick(v, btn) {
    v = norm(v); const d = btn.dataset;
    if (d.avMode != null) {
      const m = +d.avMode, cur = v.v || 1; if (m === cur) return v;
      last[cur] = v; return last[m] || (m === 3 ? { v: 3, id: 'memo_17' } : m === 2 ? { ...DEFAULT2 } : { ...DEFAULT });
    }
    if (d.av3Cat != null) { ui.cat = d.av3Cat; return { ...v }; }
    if (d.av3Id != null) return { v: 3, id: d.av3Id };
    if (d.av2Tab != null) { ui.tab = d.av2Tab; return { ...v }; }
    if (d.av2Key != null) { const nv = { ...v, [d.av2Key]: d.av2Val }; if (d.av2Key === 'glasses' && d.av2Val) ui.tab = 'glasses'; return nv; }
    if (d.av2Random != null) { const r = (a) => a[Math.floor(Math.random() * a.length)]; const nv = { v: 2 }; for (const k of Object.keys(P)) nv[k] = r(P[k]); nv.beard = Math.random() < 0.15 ? nv.beard : ''; nv.glasses = Math.random() < 0.4 ? nv.glasses : ''; return norm2(nv); }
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
    // unlocked by player level (free rewards)
    candy: { name: 'Candy Cloud', icon: '🍭', level: 5, bg: 'linear-gradient(180deg,#CCFBF1 0%,#FDF2F8 360px)', p: { 50: '#F0FDFA', 100: '#CCFBF1', 200: '#99F6E4', 300: '#5EEAD4', 400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488', 700: '#0F766E', 800: '#115E59' } },
    royal: { name: 'Royal Gold', icon: '👑', level: 10, bg: 'linear-gradient(180deg,#FEF3C7 0%,#FFFBEB 360px)', p: { 50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309', 800: '#92400E' } },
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
  // level = the player's level; locked themes show a 🔒 and can't be picked
  function themePicker(current, level = 99) {
    return `<div class="grid grid-cols-4 sm:grid-cols-7 gap-2">${Object.entries(THEMES).map(([k, t]) => { const locked = (t.level || 0) > level;
      return `<button type="button" ${locked ? `data-themelocked="${t.level}"` : `data-theme="${k}"`} class="relative rounded-2xl p-2 flex flex-col items-center gap-1 ${current === k ? 'ring-4 ring-offset-2' : ''} ${locked ? 'opacity-60 grayscale' : ''}" style="background:${t.bg};${current === k ? `--tw-ring-color:${t.p[500]}` : ''}">
      <span class="text-2xl">${t.icon}</span><span class="w-full h-2 rounded-full" style="background:linear-gradient(90deg,${t.p[400]},${t.p[700]})"></span><span class="text-[11px] font-bold leading-tight text-center" style="color:${t.p[800]}">${t.name}</span>
      ${locked ? `<span class="absolute -top-2 -right-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-slate-800 text-amber-300">🔒 Lv ${t.level}</span>` : ''}</button>`; }).join('')}</div>`;
  }

  const last = {};   // remembers the last avatar made in each mode while switching tabs
  window.Avatar = { CHARS, BGS, ACCS, DEFAULT, DEFAULT2, norm, html, builder, onClick, onReady, ready, THEMES, applyTheme, tailwindColors, themePicker };
  applyTheme('classic');
})();
