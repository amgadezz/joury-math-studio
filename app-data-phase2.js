/* Phase 2+ generators: chapters 5, 9, 11, 12, 13, 14, 17, 18, 20, 21, 24, 28 + extra visuals.
   Lesson indices match CHAPTERS[].lessons; null = no generator yet (use parent-pushed questions). */
(function () {
  'use strict';
  const D = window.MathStudioData, { ri, pick, shuffle, rd, fmt, uniq, opts, near, gcd, svg, txt, C, cap } = D._h, GEN = D.GEN, R = D.R;
  const simp = (n, d) => { const g = gcd(Math.abs(n), Math.abs(d)); return [n / g, d / g]; };
  const fr = (n, d) => { const [a, b] = simp(n, d); return b === 1 ? String(a) : `${a}/${b}`; };

  // ---------- new visuals ----------
  R.fraction = (v) => {
    const W = 520, bh = 38, H = v.bars.length * (bh + 30) + 10;
    let b = '';
    v.bars.forEach((f, j) => {
      const y = 10 + j * (bh + 30), w = 380 / f.d;
      for (let i = 0; i < f.d; i++) b += `<rect x="${120 + i * w}" y="${y}" width="${w}" height="${bh}" fill="${i < f.n ? (f.color || C.pri) : '#fff'}" fill-opacity="${i < f.n ? 0.85 : 1}" stroke="${C.ink}" stroke-width="1.5"/>`;
      b += txt(60, y + bh / 2 + 5, f.label || `${f.n}/${f.d}`, { w: 800, size: 16, fill: f.color || C.pri });
    });
    return svg(W, H, b);
  };
  R.angle = (v) => {
    const cx = 200, cy = 170, L = 140, rad = (d) => (d * Math.PI) / 180;
    let b = '';
    if (v.parts) { // angles on a line / at a point
      let a0 = 0; const cols = [C.pri, C.amb, C.ok, C.rose];
      v.parts.forEach((p, i) => {
        const a1 = a0 + (p.deg ?? 0), r = 50 + (i % 2) * 14, large = a1 - a0 > 180 ? 1 : 0;
        b += `<path d="M${cx} ${cy} L${cx + r * Math.cos(rad(a0))} ${cy - r * Math.sin(rad(a0))} A${r} ${r} 0 ${large} 0 ${cx + r * Math.cos(rad(a1))} ${cy - r * Math.sin(rad(a1))} Z" fill="${cols[i % 4]}" fill-opacity=".25" stroke="${cols[i % 4]}"/>`;
        const m = (a0 + a1) / 2; b += txt(cx + (r + 28) * Math.cos(rad(m)), cy - (r + 28) * Math.sin(rad(m)) + 5, p.label, { w: 800, fill: cols[i % 4] });
        b += `<line x1="${cx}" y1="${cy}" x2="${cx + L * Math.cos(rad(a1))}" y2="${cy - L * Math.sin(rad(a1))}" stroke="${C.ink}" stroke-width="3"/>`;
        a0 = a1;
      });
      b += `<line x1="${cx}" y1="${cy}" x2="${cx + L}" y2="${cy}" stroke="${C.ink}" stroke-width="3"/>`;
      return svg(400, v.total === 180 ? 200 : 340, b);
    }
    const d = v.deg, large = d > 180 ? 1 : 0;
    b += `<path d="M${cx} ${cy} L${cx + 50} ${cy} A50 50 0 ${large} 0 ${cx + 50 * Math.cos(rad(d))} ${cy - 50 * Math.sin(rad(d))} Z" fill="${C.amb}" fill-opacity=".35" stroke="${C.amb}"/>`;
    if (d === 90) b += `<rect x="${cx}" y="${cy - 22}" width="22" height="22" fill="none" stroke="${C.ink}" stroke-width="2"/>`;
    b += `<line x1="${cx}" y1="${cy}" x2="${cx + L}" y2="${cy}" stroke="${C.ink}" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${cx + L * Math.cos(rad(d))}" y2="${cy - L * Math.sin(rad(d))}" stroke="${C.ink}" stroke-width="3"/>`;
    b += txt(cx + 80 * Math.cos(rad(d / 2)), cy - 80 * Math.sin(rad(d / 2)) + 5, `${d}°`, { w: 800, size: 16 });
    b += `<rect x="90" y="${cy + 110}" width="220" height="34" rx="17" fill="${C.pri}"/>` + txt(200, cy + 132, v.label || '', { w: 700, fill: '#fff' });
    return svg(400, cy + 150, b);
  };
  R.grid = (v) => {
    const n = v.size || 10, s = 30, o = 40, H = o + n * s + 30;
    let b = '';
    for (let i = 0; i <= n; i++) { b += `<line x1="${o + i * s}" y1="${o}" x2="${o + i * s}" y2="${o + n * s}" stroke="${C.line}"/><line x1="${o}" y1="${o + i * s}" x2="${o + n * s}" y2="${o + i * s}" stroke="${C.line}"/>`; b += txt(o + i * s, o + n * s + 18, i, { size: 11, fill: C.mute }) + txt(o - 14, o + (n - i) * s + 4, i, { size: 11, fill: C.mute }); }
    b += `<line x1="${o}" y1="${o + n * s}" x2="${o + n * s + 10}" y2="${o + n * s}" stroke="${C.ink}" stroke-width="2"/><line x1="${o}" y1="${o + n * s}" x2="${o}" y2="${o - 10}" stroke="${C.ink}" stroke-width="2"/>`;
    b += txt(o + n * s + 22, o + n * s + 4, 'x', { w: 700 }) + txt(o, o - 16, 'y', { w: 700 });
    (v.points || []).forEach((p) => { const X = o + p.x * s, Y = o + (n - p.y) * s; if (p.guide) b += `<line x1="${X}" y1="${o + n * s}" x2="${X}" y2="${Y}" stroke="${C.amb}" stroke-dasharray="4 3" stroke-width="2"/><line x1="${o}" y1="${Y}" x2="${X}" y2="${Y}" stroke="${C.ok}" stroke-dasharray="4 3" stroke-width="2"/>`; b += `<circle cx="${X}" cy="${Y}" r="7" fill="${p.color || C.pri}" stroke="#fff" stroke-width="2"/>` + txt(X + 14, Y - 8, p.label, { w: 800, fill: p.color || C.pri }); });
    return svg(o + n * s + 40, H, b);
  };
  R.compass = (v) => {
    const cx = 160, cy = 150, r = 100, dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], ang = (k) => ((dirs.indexOf(k) * 45 - 90) * Math.PI) / 180;
    let b = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.soft}" stroke="${C.pri}" stroke-width="2"/>`;
    dirs.forEach((k) => { const a = ang(k), main = k.length === 1; b += `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="${C.line}" stroke-width="${main ? 2 : 1}"/>` + txt(cx + (r + 22) * Math.cos(a), cy + (r + 22) * Math.sin(a) + 5, k, { w: main ? 800 : 500, size: main ? 16 : 12, fill: k === v.to ? C.ok : k === v.from ? C.pri : C.ink }); });
    const a0 = ang(v.from), a1 = ang(v.to);
    b += `<line x1="${cx}" y1="${cy}" x2="${cx + 80 * Math.cos(a0)}" y2="${cy + 80 * Math.sin(a0)}" stroke="${C.pri}" stroke-width="5" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${cx + 80 * Math.cos(a1)}" y2="${cy + 80 * Math.sin(a1)}" stroke="${C.ok}" stroke-width="5" stroke-linecap="round"/>`;
    return svg(320, 300 + (v.label ? 40 : 0), b + (v.label ? `<rect x="40" y="295" width="240" height="32" rx="16" fill="${C.pri}"/>` + txt(160, 316, v.label, { w: 700, fill: '#fff', size: 13 }) : ''));
  };

  // free-form shape from exact corner points (0–10 grid): concave shapes, irregular polygons, triangles
  R.shape = (v) => {
    const pts = v.points || []; if (pts.length < 3) return '';
    const W = 340, H = 300, pad = 40, sx = (x) => pad + (x / 10) * (W - 2 * pad), sy = (y) => H - 50 - (y / 10) * (H - 50 - pad);
    const P = pts.map(([x, y]) => [sx(x), sy(y)]), cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
    let b = `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="${C.soft}" stroke="${C.pri}" stroke-width="3" stroke-linejoin="round"/>`;
    P.forEach(([x, y], i) => {
      b += `<circle cx="${x}" cy="${y}" r="4.5" fill="${C.amb}"/>`;
      const lab = (v.vertexLabels || [])[i]; if (lab) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1; b += txt(x + (dx / d) * 18, y + (dy / d) * 18 + 5, lab, { w: 800, size: 13, fill: C.rose }); }
      const sl = (v.sideLabels || [])[i]; if (sl) { const [x2, y2] = P[(i + 1) % P.length], mx = (x + x2) / 2, my = (y + y2) / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1; b += txt(mx + (dx / d) * 16, my + (dy / d) * 16 + 5, sl, { size: 12, w: 700, fill: C.ink }); }
    });
    if (v.label) b += txt(W / 2, H - 14, v.label, { w: 700, fill: C.pri, size: 14 });
    return svg(W, H, b);
  };

  // ---------- ch5 BIDMAS ----------
  GEN.ch5 = [() => {
    const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9), d = ri(1, 20), t = ri(0, 3);
    const [expr, ans, steps] = [
      [`${d} + ${a} × ${b}`, d + a * b, [`Multiplication before addition.`, `${a} × ${b} = ${a * b}`, `${d} + ${a * b} = ${d + a * b}`]],
      [`(${d} + ${a}) × ${b}`, (d + a) * b, [`Brackets first: ${d} + ${a} = ${d + a}`, `${d + a} × ${b} = ${(d + a) * b}`]],
      [`${a * b * c} ÷ ${b} − ${c}`, a * c - c, [`Division before subtraction.`, `${a * b * c} ÷ ${b} = ${a * c}`, `${a * c} − ${c} = ${a * c - c}`]],
      [`${a}² + ${b} × ${c}`, a * a + b * c, [`Indices first: ${a}² = ${a * a}`, `Then multiply: ${b} × ${c} = ${b * c}`, `${a * a} + ${b * c} = ${a * a + b * c}`]],
    ][t];
    return { type: 'input', prompt: `Calculate: ${expr}`, answer: String(ans), steps: ['BIDMAS: Brackets, Indices, Division/Multiplication, Addition/Subtraction.', ...steps],
      visual: { type: 'function', input: expr, rule: 'B → I → D/M → A/S', output: String(ans), summary: `${expr} = ${ans}` } };
  }];

  // ---------- ch9 Fractions ----------
  const fbar = (n, d, label, color) => ({ n, d, label: label || `${n}/${d}`, color });
  GEN.ch9 = [
    () => { const t = pick(['proper', 'improper', 'mixed']), d = ri(3, 9), f = t === 'proper' ? `${ri(1, d - 1)}/${d}` : t === 'improper' ? `${ri(d + 1, d * 3)}/${d}` : `${ri(1, 5)} ${ri(1, d - 1)}/${d}`;
      return { type: 'mcq', prompt: `What type of fraction is ${f}?`, answer: cap(t) + ' fraction', options: ['Proper fraction', 'Improper fraction', 'Mixed number'].map((x) => x === 'Mixed number' && t === 'mixed' ? 'Mixed fraction' : x).concat(t === 'mixed' ? [] : []),
        steps: ['Proper: top smaller than bottom (e.g. 3/5).', 'Improper: top bigger than bottom (e.g. 7/4).', 'Mixed: a whole number and a fraction (e.g. 2 1/3).'], visual: { type: 'fraction', bars: [fbar(1, 2, '½'), fbar(5, 4 > 5 ? 5 : 5, '')].slice(0, 1) } }; },
    () => { const d = ri(2, 9), w = ri(1, 4), n = ri(1, d - 1), imp = w * d + n, ans = `${w} ${n}/${d}`;
      return { type: 'mcq', prompt: `Write ${imp}/${d} as a mixed number.`, answer: ans, options: opts(ans, [`${w + 1} ${n}/${d}`, `${w} ${Math.max(1, n - 1)}/${d}`, `${n} ${w}/${d}`]),
        steps: [`How many whole ${d}s fit in ${imp}? ${imp} ÷ ${d} = ${w} remainder ${n}.`, `${w} wholes and ${n}/${d} left over.`, `${imp}/${d} = ${ans}`], visual: { type: 'fraction', bars: [...Array(w)].map(() => fbar(d, d, '1')).concat([fbar(n, d)]) } }; },
    () => { const q = D.GEN.ch10[1](); return q; },
    () => { const pool = shuffle([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [5, 6], [3, 8], [5, 8], [7, 10]]).slice(0, 3), big = Math.random() < 0.5, val = (f) => f[0] / f[1], ans = pool.reduce((m, f) => (big ? val(f) > val(m) : val(f) < val(m)) ? f : m), a = `${ans[0]}/${ans[1]}`;
      return { type: 'mcq', prompt: `Which fraction is the ${big ? 'largest' : 'smallest'}?`, answer: a, options: opts(a, pool.map((f) => `${f[0]}/${f[1]}`)),
        steps: ['Change them to decimals (or a common denominator).', pool.map((f) => `${f[0]}/${f[1]} = ${rd(val(f), 3)}`).join(',  '), `${big ? 'Largest' : 'Smallest'}: ${a}`], visual: { type: 'fraction', bars: pool.map((f) => fbar(f[0], f[1], `${f[0]}/${f[1]}`, f === ans ? C.ok : C.pri)) } }; },
    () => { const d = pick([4, 6, 8, 10, 12]), d2 = pick([2, d / 2].filter((x) => d % x === 0 && x < d)), a = ri(1, d - 1), b = ri(1, d2 - 1), add = Math.random() < 0.6, bb = b * (d / d2);
      if (!add && a <= bb) return GEN.ch9[4]();
      const res = add ? a + bb : a - bb, ans = fr(res, d);
      return { type: 'input', prompt: `${a}/${d} ${add ? '+' : '−'} ${b}/${d2} = ? (simplify if you can)`, answer: ans,
        steps: [`Make the denominators the same: ${b}/${d2} = ${bb}/${d}.`, `${a}/${d} ${add ? '+' : '−'} ${bb}/${d} = ${res}/${d}.`, `Simplify: ${ans}`], visual: { type: 'fraction', bars: [fbar(a, d), fbar(bb, d, `${b}/${d2}`, C.amb), fbar(Math.min(res, d), d, ans, C.ok)] } }; },
    () => { const d = ri(2, 9), n = ri(1, d - 1), w = ri(2, 6), mul = Math.random() < 0.5;
      if (mul) { const ans = fr(n * w, d); return { type: 'input', prompt: `${n}/${d} × ${w} = ?`, answer: ans, steps: ['Multiply the top by the whole number.', `${n} × ${w} = ${n * w}, so ${n * w}/${d}.`, `Simplify: ${ans}`], visual: { type: 'fraction', bars: [...Array(w)].map(() => fbar(n, d)) } }; }
      const ans = fr(n, d * w); return { type: 'input', prompt: `${n}/${d} ÷ ${w} = ?`, answer: ans, steps: ['Dividing by a whole number makes each piece smaller.', `Multiply the bottom: ${d} × ${w} = ${d * w}.`, `${n}/${d} ÷ ${w} = ${ans}`], visual: { type: 'fraction', bars: [fbar(n, d), fbar(n, d * w, ans, C.ok)] } }; },
    () => { const [a, b] = pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [1, 4]]), k = ri(2, 6);
      return { type: 'input', prompt: `${a}/${b} = □/${b * k}. What is □?`, answer: String(a * k), steps: ['Equivalent fractions: multiply top and bottom by the same number.', `${b} × ${k} = ${b * k}, so multiply the top by ${k} too.`, `${a} × ${k} = ${a * k}`], visual: { type: 'fraction', bars: [fbar(a, b), fbar(a * k, b * k, `${a * k}/${b * k}`, C.ok)] } }; },
    () => { const d = pick([3, 4, 5, 6, 8]), n = ri(1, d - 1), total = d * ri(3, 12), ans = (total / d) * n, item = pick(['sweets', 'stickers', 'cards']);
      return { type: 'input', prompt: `Joury has ${total} ${item}. She gives away ${n}/${d} of them. How many does she give away?`, answer: String(ans), keyword: '"of" → multiply',
        steps: [`Find 1/${d}: ${total} ÷ ${d} = ${total / d}.`, `Then ${n}/${d}: ${total / d} × ${n} = ${ans}.`], visual: { type: 'areagrid', colHeads: [...Array(d)].map((_, i) => i < n ? 'give' : 'keep'), rowHeads: [String(total)], cells: [[...Array(d)].map(() => String(total / d))], summary: `${n}/${d} of ${total} = ${ans}` } }; },
  ];
  // fix type-of-fraction options (keep exactly 3 clear choices)
  GEN.ch9[0] = () => { const t = pick(['Proper fraction', 'Improper fraction', 'Mixed number']), d = ri(3, 9), f = t[0] === 'P' ? `${ri(1, d - 1)}/${d}` : t[0] === 'I' ? `${ri(d + 1, d * 3)}/${d}` : `${ri(1, 5)} ${ri(1, d - 1)}/${d}`;
    return { type: 'mcq', prompt: `What type of fraction is ${f}?`, answer: t, options: ['Proper fraction', 'Improper fraction', 'Mixed number'],
      steps: ['Proper: top smaller than bottom (e.g. 3/5).', 'Improper: top bigger than bottom (e.g. 7/4).', 'Mixed number: a whole number and a fraction (e.g. 2 1/3).'], visual: { type: 'fraction', bars: [fbar(3, 5, '3/5 proper'), fbar(4, 4, '7/4 →'), fbar(3, 4, 'improper', C.amb)] } }; };

  // ---------- ch11 Ratio ----------
  GEN.ch11 = [
    () => { const r = ri(1, 6), b = ri(1, 6); if (r === b) return GEN.ch11[0](); const ans = `${r}:${b}`;
      return { type: 'mcq', prompt: `A bag has ${r} red beads and ${b} blue beads. What is the ratio of red to blue?`, answer: ans, options: opts(ans, [`${b}:${r}`, `${r}:${r + b}`, `${r + b}:${b}`]),
        steps: ['A ratio compares one part to another part.', 'Order matters: red first, then blue.', `red : blue = ${ans}`], visual: { type: 'areagrid', colHeads: ['red', 'blue'], rowHeads: ['beads'], cells: [[String(r), String(b)]], summary: `ratio ${ans}` } }; },
    () => { const [a, b] = pick([[1, 2], [2, 3], [3, 4], [1, 3], [2, 5], [3, 5], [4, 5], [1, 4]]), k = ri(2, 9), ans = `${a}:${b}`;
      return { type: 'input', prompt: `Simplify the ratio ${a * k}:${b * k}`, answer: ans, steps: ['Divide both numbers by their highest common factor.', `HCF of ${a * k} and ${b * k} is ${k}.`, `${a * k} ÷ ${k} = ${a}, ${b * k} ÷ ${k} = ${b} → ${ans}`], visual: { type: 'function', input: `${a * k}:${b * k}`, rule: `÷ ${k} both`, output: ans, summary: `${a * k}:${b * k} = ${ans}` } }; },
    () => { const a = ri(1, 5), b = ri(2, 6), k = ri(2, 10), tot = (a + b) * k, who = pick(['Ali', 'Sara']);
      return { type: 'input', prompt: `Ali and Sara share ${tot} dollars in the ratio ${a}:${b}. How much does ${who} get?`, answer: String((who === 'Ali' ? a : b) * k),
        steps: [`Total parts: ${a} + ${b} = ${a + b}.`, `One part: ${tot} ÷ ${a + b} = ${k}.`, `${who}: ${who === 'Ali' ? a : b} × ${k} = ${(who === 'Ali' ? a : b) * k}`], visual: { type: 'areagrid', colHeads: [...Array(a)].map(() => 'Ali').concat([...Array(b)].map(() => 'Sara')), rowHeads: [`$${tot}`], cells: [[...Array(a + b)].map(() => String(k))], summary: `1 part = ${k}` } }; },
  ];

  // ---------- ch12 Percentages ----------
  GEN.ch12 = [
    () => { const [f, p] = pick([['1/2', 50], ['1/4', 25], ['3/4', 75], ['1/5', 20], ['2/5', 40], ['3/10', 30], ['7/10', 70], ['9/20', 45], ['3/25', 12], ['0.35', 35], ['0.6', 60], ['0.08', 8], ['37/100', 37]]);
      return { type: 'input', prompt: `Write ${f} as a percentage.`, answer: String(p), accept: [p + '%'], steps: ['Per cent means "out of 100".', f.includes('/') ? `Make the denominator 100: ${f} = ${p}/100.` : `Multiply by 100: ${f} × 100 = ${p}.`, `= ${p}%`], visual: { type: 'fraction', bars: [{ n: p / 10, d: 10, label: `${p}%`, color: C.ok }] } }; },
    () => { const tot = pick([20, 25, 40, 50, 80, 200]), p = pick([10, 20, 25, 40, 50, 60, 75, 80]), n = (tot * p) / 100; if (!Number.isInteger(n)) return GEN.ch12[1]();
      return { type: 'input', prompt: `Joury scored ${n} out of ${tot} in a test. What percentage is that?`, answer: String(p), accept: [p + '%'], steps: ['Percentage = (number ÷ total) × 100.', `${n} ÷ ${tot} = ${rd(n / tot, 3)}`, `× 100 = ${p}%`], visual: { type: 'function', input: `${n}/${tot}`, rule: '× 100', output: `${p}%`, summary: `${n} ÷ ${tot} × 100 = ${p}%` } }; },
    () => { const price = pick([40, 60, 80, 120, 150, 200, 240]), p = pick([10, 20, 25, 50]), up = Math.random() < 0.5, ch = (price * p) / 100, ans = up ? price + ch : price - ch;
      return { type: 'input', prompt: up ? `A bike costs $${price}. The price goes up by ${p}%. What is the new price ($)?` : `A jacket costs $${price}. It is in a ${p}% off sale. What is the sale price ($)?`, answer: String(ans),
        steps: [`${p}% of ${price} = ${ch}.`, up ? `Increase: ${price} + ${ch}.` : `Decrease: ${price} − ${ch}.`, `= $${ans}`], visual: { type: 'areagrid', colHeads: [up ? 'price' : 'pay', up ? `+${p}%` : `−${p}%`], rowHeads: [`$${price}`], cells: [[String(up ? price : ans), String(ch)]], summary: `new price = $${ans}` } }; },
    () => { const p = pick([1, 5, 10, 25, 50, 75]), n = pick([20, 40, 60, 80, 120, 200, 300, 400, 500, 640, 800]), ans = rd((n * p) / 100, 2);
      const how = { 1: `÷ 100`, 5: `10% ÷ 2`, 10: `÷ 10`, 25: `÷ 4`, 50: `÷ 2`, 75: `25% × 3` }[p];
      return { type: 'input', prompt: `What is ${p}% of ${n}?`, answer: String(ans), steps: [`Mental trick for ${p}%: ${how}.`, p === 5 ? `10% of ${n} = ${n / 10}, half of that = ${ans}.` : p === 75 ? `25% of ${n} = ${n / 4}, × 3 = ${ans}.` : `${n} ${how} = ${ans}`], visual: { type: 'function', input: String(n), rule: how, output: String(ans), summary: `${p}% of ${n} = ${ans}` } }; },
  ];

  // ---------- ch13 Measurements ----------
  GEN.ch13 = [
    () => { const [big, small, k] = pick([['km', 'm', 1000], ['m', 'cm', 100], ['cm', 'mm', 10], ['kg', 'g', 1000], ['l', 'ml', 1000]]), toSmall = Math.random() < 0.5, v = toSmall ? rd(ri(1, 99) / pick([1, 10, 100]), 2) : ri(1, 9999) * pick([1, 10]), ans = toSmall ? rd(v * k) : rd(v / k, 4);
      return { type: 'input', prompt: `Convert ${fmt(v)} ${toSmall ? big : small} into ${toSmall ? small : big}.`, answer: String(ans), steps: [`1 ${big} = ${k} ${small}.`, toSmall ? `Big → small unit: multiply by ${k}.` : `Small → big unit: divide by ${k}.`, `${fmt(v)} ${toSmall ? '×' : '÷'} ${k} = ${fmt(ans)}`], visual: D._h.pv([String(v), String(ans)], `${toSmall ? '×' : '÷'} ${k}`) }; },
    () => { const step = pick([2, 5, 10, 20, 25, 50, 100]), divs = pick([4, 5, 10]), span = step * divs, start = ri(0, 5) * span, idx = ri(1, divs - 1), ans = start + idx * step, unit = pick(['g', 'ml', 'cm']);
      return { type: 'input', prompt: `A scale goes from ${start} ${unit} to ${start + span} ${unit} in ${divs} equal divisions. What value is at the ${idx}${idx === 1 ? 'st' : idx === 2 ? 'nd' : idx === 3 ? 'rd' : 'th'} mark after ${start} ${unit}?`, answer: String(ans),
        steps: [`Find the gap: ${start + span} − ${start} = ${span} ${unit} split into ${divs} equal parts.`, `Each division = ${span} ÷ ${divs} = ${step} ${unit}.`, `${start} + (${idx} × ${step}) = ${ans} ${unit}`],
        visual: { type: 'numberline', min: start, max: start + span, step, points: [{ v: ans, label: '?', color: C.rose }] } }; },
    () => { const h = ri(1, 11), m = pick([0, 5, 15, 20, 30, 45, 50]), pm = Math.random() < 0.6, mm = String(m).padStart(2, '0'), ans = `${String(pm ? h + 12 : h).padStart(2, '0')}:${mm}`;
      return { type: 'input', prompt: `Write ${h}:${mm} ${pm ? 'pm' : 'am'} in 24-hour time.`, answer: ans, accept: [ans.replace(':', '')], steps: ['am times stay the same (add a 0 in front if needed).', 'pm times: add 12 to the hours.', `${h}:${mm} ${pm ? 'pm' : 'am'} → ${ans}`], visual: { type: 'function', input: `${h}:${mm} ${pm ? 'pm' : 'am'}`, rule: pm ? '+12 hours' : 'add 0 in front', output: ans, summary: ans } }; },
    () => { const months = [['January', 31], ['February', 28], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30], ['December', 31]], [m, d] = pick(months);
      return { type: 'input', prompt: `How many days are there in ${m} (not a leap year)?`, answer: String(d), steps: ['"30 days has September, April, June and November."', 'All the rest have 31, except February (28, or 29 in a leap year).', `${m}: ${d} days`], visual: { type: 'areagrid', colHeads: ['30 days', '31 days', '28/29'], rowHeads: ['months'], cells: [['Apr Jun Sep Nov', 'Jan Mar May Jul Aug Oct Dec', 'Feb']], summary: `${m} = ${d} days` } }; },
    () => { const sh = ri(8, 15), sm = pick([0, 10, 15, 20, 30, 40, 45]), dur = ri(25, 150), e = sh * 60 + sm + dur, eh = Math.floor(e / 60), em = e % 60, f = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      return { type: 'input', prompt: `A film starts at ${f(sh, sm)} and ends at ${f(eh, em)}. How many minutes long is it?`, answer: String(dur), steps: [`Count up to the next hour: ${f(sh, sm)} → ${f(sh + 1, 0)} = ${60 - sm} min.`, `Then to ${f(eh, em)}: ${dur - (60 - sm)} min more.`, `Total: ${dur} minutes`], visual: { type: 'numberline', min: sh * 60 + sm, max: e, step: Math.max(5, Math.round(dur / 6 / 5) * 5), points: [{ v: sh * 60 + sm, label: f(sh, sm), color: C.pri }, { v: e, label: f(eh, em), color: C.ok }] } }; },
  ];

  // ---------- ch14 Sets ----------
  GEN.ch14 = [
    () => { const A = shuffle([...Array(20)].map((_, i) => i + 1)).slice(0, 7).sort((a, b) => a - b), B = shuffle([...Array(20)].map((_, i) => i + 1)).slice(0, 7).sort((a, b) => a - b), both = A.filter((x) => B.includes(x));
      if (!both.length) return GEN.ch14[0]();
      return { type: 'input', prompt: `A = {${A.join(', ')}}  B = {${B.join(', ')}}. How many numbers are in BOTH A and B?`, answer: String(both.length), steps: ['"Both" means the overlap in the middle of the Venn diagram.', `Common numbers: ${both.join(', ')}.`, `That is ${both.length}.`], visual: { type: 'venn', leftLabel: 'A', rightLabel: 'B', left: A.filter((x) => !both.includes(x)), both, right: B.filter((x) => !both.includes(x)) } }; },
    () => { const tot = ri(25, 35), both = ri(3, 8), a = both + ri(4, 10), b = both + ri(3, 9), nei = tot - (a + b - both); if (nei < 0) return GEN.ch14[1]();
      return { type: 'input', prompt: `In a class of ${tot}, ${a} like football, ${b} like tennis, and ${both} like both. How many like neither?`, answer: String(nei), steps: [`Football only: ${a} − ${both} = ${a - both}. Tennis only: ${b} − ${both} = ${b - both}.`, `In the circles: ${a - both} + ${both} + ${b - both} = ${a + b - both}.`, `Neither: ${tot} − ${a + b - both} = ${nei}`], visual: { type: 'venn', leftLabel: 'Football', rightLabel: 'Tennis', left: [a - both], both: [both], right: [b - both] } }; },
  ];

  // ---------- ch17 Coordinates ----------
  GEN.ch17 = [
    () => { const x = ri(1, 9), y = ri(1, 9), ans = `(${x}, ${y})`;
      return { type: 'mcq', prompt: 'What are the coordinates of point P?', answer: ans, options: opts(ans, [`(${y}, ${x})`, `(${x}, ${Math.max(0, y - 1)})`, `(${x + 1}, ${y})`]), steps: ['Along the corridor (x), then up the stairs (y).', `Go across to x = ${x}, then up to y = ${y}.`, `P = ${ans}`], visual: { type: 'grid', size: 10, points: [{ x, y, label: 'P' }] } }; },
    () => { const pts = shuffle(['A', 'B', 'C', 'D']).map((l) => ({ x: ri(1, 9), y: ri(1, 9), label: l })), t = pts[0];
      if (new Set(pts.map((p) => p.x + ',' + p.y)).size < 4 || pts.some((p) => p !== t && p.x === t.y && p.y === t.x)) return GEN.ch17[1]();
      return { type: 'mcq', prompt: `Which point is at (${t.x}, ${t.y})?`, answer: t.label, options: ['A', 'B', 'C', 'D'], steps: [`x = ${t.x}: go across ${t.x}.`, `y = ${t.y}: go up ${t.y}.`, `Point ${t.label}.`], visual: { type: 'grid', size: 10, points: pts.map((p) => ({ ...p, guide: p === t, color: p === t ? C.ok : C.pri })) } }; },
    () => { const vert = Math.random() < 0.5, m = 5, x = ri(1, 4), y = ri(1, 9), p0 = vert ? [x, y] : [y, x], p1 = vert ? [2 * m - x, y] : [y, 2 * m - x], ans = `(${p1[0]}, ${p1[1]})`;
      return { type: 'mcq', prompt: `Point A is at (${p0[0]}, ${p0[1]}). It is reflected across the mirror line ${vert ? `x = ${m}` : `y = ${m}`}. What are the new coordinates?`, answer: ans,
        options: opts(ans, [`(${p1[1]}, ${p1[0]})`, `(${p0[0]}, ${2 * m - p0[1]})`, `(${2 * m - p0[0]}, ${2 * m - p0[1]})`, `(${p0[0] + m}, ${p0[1]})`]),
        steps: [`Count the distance from A to the mirror line ${vert ? `x = ${m}` : `y = ${m}`}.`, `It is ${m - x} units away, so go ${m - x} units to the other side (${m} + ${m - x} = ${2 * m - x}).`, `Reflected point = ${ans}`],
        visual: { type: 'grid', size: 10, points: [{ x: p0[0], y: p0[1], label: 'A', color: C.pri }] } }; },
  ];

  // ---------- ch19 Practical graphs ----------
  GEN.ch19 = [
    () => { const rate = pick([[5, 8, 'miles', 'km'], [1, 50, 'USD', 'EGP'], [2, 15, 'hours', 'km cycled'], [3, 45, 'kg', 'EGP']]), mult = ri(2, 9), x = rate[0] * mult, y = rate[1] * mult;
      const askY = Math.random() < 0.5;
      return { type: 'input', prompt: `A straight-line conversion graph passes through (0, 0) and (${rate[0]} ${rate[2]}, ${rate[1]} ${rate[3]}). Using this graph, how many ${askY ? rate[3] : rate[2]} equal ${askY ? `${x} ${rate[2]}` : `${y} ${rate[3]}`}?`, answer: String(askY ? y : x),
        steps: [`Find the scale factor from the known point (${rate[0]}, ${rate[1]}).`, askY ? `${x} ÷ ${rate[0]} = ${mult}, so multiply ${rate[1]} × ${mult}.` : `${y} ÷ ${rate[1]} = ${mult}, so multiply ${rate[0]} × ${mult}.`, `Answer: ${askY ? y : x}`],
        visual: { type: 'function', input: `${askY ? x : y} ${askY ? rate[2] : rate[3]}`, rule: `${rate[0]} ${rate[2]} ↔ ${rate[1]} ${rate[3]}`, output: '?', summary: 'Linear conversion graph' } }; },
  ];

  // ---------- ch18 Directions ----------
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], NAMES = { N: 'North', NE: 'North-East', E: 'East', SE: 'South-East', S: 'South', SW: 'South-West', W: 'West', NW: 'North-West' };
  GEN.ch18 = [
    () => { const from = pick(['N', 'E', 'S', 'W']), turn = pick([90, 180, 270]), cw = Math.random() < 0.5, to = DIRS[(DIRS.indexOf(from) + (cw ? 1 : -1) * (turn / 45) + 8) % 8], tn = { 90: 'a quarter turn (90°)', 180: 'a half turn (180°)', 270: 'a three-quarter turn (270°)' }[turn];
      return { type: 'mcq', prompt: `Joury faces ${NAMES[from]}. She makes ${tn} ${cw ? 'clockwise' : 'anticlockwise'}. Which way does she face now?`, answer: NAMES[to], options: opts(NAMES[to], ['North', 'East', 'South', 'West'].filter((x) => x !== NAMES[to])),
        steps: ['Clockwise = the way clock hands move (N → E → S → W).', `${turn}° = ${turn / 90} quarter turn${turn > 90 ? 's' : ''}.`, `From ${NAMES[from]}, ${turn / 90} step${turn > 90 ? 's' : ''} ${cw ? 'clockwise' : 'anticlockwise'} → ${NAMES[to]}.`], visual: { type: 'compass', from, to, label: `${from} → ${to}` } }; },
    () => { const from = pick(DIRS), to = DIRS[(DIRS.indexOf(from) + pick([1, 2, 3, 4, 5, 6, 7])) % 8], steps45 = (DIRS.indexOf(to) - DIRS.indexOf(from) + 8) % 8, deg = steps45 * 45;
      return { type: 'input', prompt: `How many degrees clockwise is it from ${NAMES[from]} to ${NAMES[to]}?`, answer: String(deg), steps: ['Each step between the 8 compass points is 45°.', `Count clockwise from ${from} to ${to}: ${steps45} step${steps45 > 1 ? 's' : ''}.`, `${steps45} × 45° = ${deg}°`], visual: { type: 'compass', from, to, label: `${steps45} × 45° = ${deg}°` } }; },
  ];

  // ---------- ch20 Lines & angles ----------
  GEN.ch20 = [
    () => { const t = pick(['Acute', 'Right', 'Obtuse', 'Straight', 'Reflex']), deg = { Acute: ri(10, 85), Right: 90, Obtuse: ri(95, 175), Straight: 180, Reflex: ri(190, 350) }[t];
      return { type: 'mcq', prompt: `What type of angle is ${deg}°?`, answer: t, options: opts(t, ['Acute', 'Right', 'Obtuse', 'Reflex', 'Straight'].filter((x) => x !== t).slice(0, 3)), steps: ['Acute < 90° · Right = 90° · Obtuse between 90° and 180°.', 'Straight = 180° · Reflex between 180° and 360°.', `${deg}° is ${t.toLowerCase()}.`], visual: { type: 'angle', deg, label: `${t} angle` } }; },
    () => { const refl = ri(195, 340), acute = 360 - refl;
      return { type: 'input', prompt: `To draw a reflex angle of ${refl}° using a 180° protractor, you can draw the smaller angle of ___° and mark the outside turn. What is that smaller angle (°)?`, answer: String(acute),
        steps: ['A full turn around a point is 360°.', `Subtract the reflex angle from 360°: 360 − ${refl}.`, `Draw ${acute}° and mark the outer reflex angle.`], visual: { type: 'angle', deg: refl, label: 'reflex turn' } }; },
    () => { const a = pick([15, 20, 25, 30, 35, 40, 45, 50]), b = a + ri(35, 125), ans = b - a;
      return { type: 'input', prompt: `On a protractor, one arm of an angle points to ${a}° and the other arm points to ${b}° on the same scale. What is the size of the angle (°)?`, answer: String(ans),
        steps: ['Find the difference between the two protractor readings on the same scale.', `Subtract the smaller reading from the larger reading: ${b} − ${a}.`, `Angle = ${ans}°`], visual: { type: 'angle', deg: ans, label: '?' } }; },
    () => { const t = pick(['parallel', 'perpendicular']);
      return { type: 'mcq', prompt: t === 'parallel' ? 'Lines that never meet and stay the same distance apart are called…' : 'Lines that meet at a right angle (90°) are called…', answer: cap(t), options: ['Parallel', 'Perpendicular', 'Diagonal', 'Curved'], steps: ['Parallel lines: like railway tracks — they never meet.', 'Perpendicular lines: meet at 90°, like the corner of a page.'], visual: { type: 'angle', deg: 90, label: 'perpendicular = 90°' } }; },
    () => { const a = ri(20, 160);
      return { type: 'input', prompt: `Two angles sit on a straight line. One is ${a}°. What is the other (°)?`, answer: String(180 - a), steps: ['Angles on a straight line add up to 180°.', `180 − ${a} = ${180 - a}°`], visual: { type: 'angle', total: 180, parts: [{ deg: a, label: `${a}°` }, { deg: 180 - a, label: '?' }] } }; },
    () => { const a = ri(60, 150), b = ri(50, 140), c = 360 - a - b; if (c < 30) return GEN.ch20[5]();
      return { type: 'input', prompt: `Three angles meet at a point: ${a}°, ${b}° and one missing angle. What is the missing angle (°)?`, answer: String(c), steps: ['Angles at a point add up to 360°.', `${a} + ${b} = ${a + b}`, `360 − ${a + b} = ${c}°`], visual: { type: 'angle', total: 360, parts: [{ deg: a, label: `${a}°` }, { deg: b, label: `${b}°` }, { deg: c, label: '?' }] } }; },
  ];

  // ---------- ch21 Triangles ----------
  GEN.ch21 = [
    () => { const t = pick([['Equilateral', 'all 3 sides equal and all angles 60°'], ['Isosceles', '2 equal sides and 2 equal angles'], ['Scalene', 'no equal sides and no equal angles'], ['Right-angled', 'one angle of exactly 90°']]);
      return { type: 'mcq', prompt: `A triangle has ${t[1]}. What type is it?`, answer: t[0], options: ['Equilateral', 'Isosceles', 'Scalene', 'Right-angled'], steps: ['Equilateral: 3 equal sides.', 'Isosceles: 2 equal sides.', 'Scalene: no equal sides.', 'Right-angled: one 90° angle.'], visual: { type: 'polygon', sides: 3, label: t[0].toLowerCase() } }; },
    () => { const a = ri(30, 100), b = ri(20, 150 - a), c = 180 - a - b;
      return { type: 'input', prompt: `Two angles of a triangle are ${a}° and ${b}°. What is the third angle (°)?`, answer: String(c), steps: ['Angles in a triangle add up to 180°.', `${a} + ${b} = ${a + b}`, `180 − ${a + b} = ${c}°`], visual: { type: 'angle', total: 180, parts: [{ deg: a, label: `${a}°` }, { deg: b, label: `${b}°` }, { deg: c, label: '?' }] } }; },
    () => { const a = ri(30, 80), b = ri(30, 80);
      return { type: 'input', prompt: `A triangle has interior angles ${a}° and ${b}°. What is the exterior angle next to the third angle (°)?`, answer: String(a + b), steps: ['The exterior angle = the sum of the two opposite interior angles.', `${a} + ${b} = ${a + b}°`, `(Check: third angle = ${180 - a - b}°, and 180 − ${180 - a - b} = ${a + b}°)`], visual: { type: 'angle', total: 180, parts: [{ deg: 180 - a - b, label: `${180 - a - b}°` }, { deg: a + b, label: 'exterior ?' }] } }; },
    () => { const b = ri(2, 12) * 2, h = ri(2, 12), ans = (b * h) / 2;
      return { type: 'input', prompt: `A triangle has base ${b} cm and height ${h} cm. What is its area (cm²)?`, answer: String(ans), steps: ['Area of a triangle = ½ × base × height.', `${b} × ${h} = ${b * h}`, `½ of ${b * h} = ${ans} cm²`], visual: { type: 'areagrid', colHeads: [`base ${b}`], rowHeads: [`height ${h}`], cells: [[`${b * h} ÷ 2`]], summary: `Area = ${ans} cm²` } }; },
  ];

  // ---------- ch24 Solid geometry ----------
  GEN.ch24 = [
    () => { const s = pick([['cube', 6, 12, 8], ['cuboid', 6, 12, 8], ['triangular prism', 5, 9, 6], ['square-based pyramid', 5, 8, 5], ['tetrahedron', 4, 6, 4], ['cylinder', 3, 2, 0]]), k = pick([['faces', 1], ['edges', 2], ['vertices', 3]]);
      if (s[0] === 'cylinder' && k[0] !== 'faces') return GEN.ch24[0]();
      return { type: 'input', prompt: `How many ${k[0]} does a ${s[0]} have?`, answer: String(s[k[1]]), steps: ['Faces = flat or curved surfaces. Edges = where faces meet. Vertices = corners.', `A ${s[0]} has ${s[1]} faces, ${s[2]} edges, ${s[3]} vertices.`], visual: { type: 'areagrid', colHeads: ['faces', 'edges', 'vertices'], rowHeads: [s[0]], cells: [[String(s[1]), String(s[2]), String(s[3])]], summary: `${s[0]}: ${k[0]} = ${s[k[1]]}` } }; },
    () => { const net = pick([
        ['Cube', '6 identical squares'],
        ['Square-based pyramid', '1 square and 4 triangles'],
        ['Triangular prism', '2 triangles and 3 rectangles'],
        ['Tetrahedron (triangular pyramid)', '4 triangles'],
        ['Cylinder', '2 circles and 1 rectangle'],
        ['Pentagonal prism', '2 pentagons and 5 rectangles'],
      ]);
      return { type: 'mcq', prompt: `A 2D net is made of ${net[1]}. Which 3D solid does it fold into?`, answer: net[0],
        options: opts(net[0], ['Cube', 'Square-based pyramid', 'Triangular prism', 'Tetrahedron (triangular pyramid)', 'Cylinder', 'Pentagonal prism'].filter((x) => x !== net[0]).slice(0, 3)),
        steps: ['Count and match the 2D faces in the net to the 3D solid.', `Prisms have 2 matching ends + rectangles; pyramids have 1 base + triangles.`, `${net[1]} folds into a ${net[0].toLowerCase()}.`] }; },
    () => { const l = ri(3, 15), w = ri(2, 12), per = Math.random() < 0.5;
      return { type: 'input', prompt: `A rectangle is ${l} cm long and ${w} cm wide. What is its ${per ? 'perimeter (cm)' : 'area (cm²)'}?`, answer: String(per ? 2 * (l + w) : l * w), steps: per ? ['Perimeter = distance all the way around.', `${l} + ${w} + ${l} + ${w}`, `= ${2 * (l + w)} cm`] : ['Area = length × width.', `${l} × ${w} = ${l * w} cm²`], visual: { type: 'areagrid', colHeads: [`${l} cm`], rowHeads: [`${w} cm`], cells: [[per ? `P = ${2 * (l + w)}` : `A = ${l * w}`]], summary: per ? `2 × (${l} + ${w}) = ${2 * (l + w)} cm` : `${l} × ${w} = ${l * w} cm²` } }; },
    () => { const a = ri(6, 12), b = ri(2, 5), c = ri(2, a - 2), d = ri(2, 6), ans = a * b + c * d;
      return { type: 'input', prompt: `An L-shape is made of two rectangles: ${a} cm × ${b} cm and ${c} cm × ${d} cm. What is the total area (cm²)?`, answer: String(ans), steps: ['Split the compound shape into rectangles.', `${a} × ${b} = ${a * b}`, `${c} × ${d} = ${c * d}`, `Total: ${a * b} + ${c * d} = ${ans} cm²`], visual: { type: 'areagrid', colHeads: ['rect A', 'rect B'], rowHeads: ['area'], cells: [[`${a}×${b} = ${a * b}`, `${c}×${d} = ${c * d}`]], summary: `Total = ${ans} cm²` } }; },
    () => { const [name, sides] = pick([['triangular', 3], ['pentagonal', 5], ['hexagonal', 6], ['octagonal', 8]]);
      return { type: 'input', prompt: `How many faces does a ${name} prism have?`, answer: String(sides + 2), steps: [`A prism has 2 identical end faces (${name}s).`, `Plus one rectangle for each side of the end: ${sides}.`, `${sides} + 2 = ${sides + 2} faces`], visual: { type: 'polygon', sides, label: `end face: ${sides} sides` } }; },
    () => { const l = ri(2, 8), w = ri(2, 6), h = ri(2, 6), ans = 2 * (l * w + l * h + w * h);
      return { type: 'input', prompt: `A cuboid is ${l} cm × ${w} cm × ${h} cm. What is its surface area (cm²)?`, answer: String(ans), steps: ['A cuboid has 3 pairs of matching faces.', `${l}×${w} = ${l * w}, ${l}×${h} = ${l * h}, ${w}×${h} = ${w * h}`, `2 × (${l * w} + ${l * h} + ${w * h}) = ${ans} cm²`], visual: { type: 'areagrid', colHeads: ['top/bottom', 'front/back', 'sides'], rowHeads: ['× 2'], cells: [[String(l * w), String(l * h), String(w * h)]], summary: `Surface area = ${ans} cm²` } }; },
  ];

  // ---------- ch25 Transformation ----------
  GEN.ch25 = [
    () => { const t = pick([
        ['Translation', 'slides a shape to a new position without turning or flipping it'],
        ['Reflection', 'flips a shape across a mirror line to make a mirror image'],
        ['Rotation', 'turns a shape through an angle around a fixed centre point'],
      ]);
      return { type: 'mcq', prompt: `Which transformation ${t[1]}?`, answer: t[0], options: ['Translation', 'Reflection', 'Rotation', 'Enlargement'],
        steps: ['Slide = translation · Flip = reflection · Turn = rotation.', `Here the shape ${t[1]}.`, `Answer: ${t[0]}`] }; },
    () => { const x = ri(2, 7), y = ri(2, 7), dx = pick([-3, -2, -1, 2, 3]), dy = pick([-3, -2, 1, 2, 3]), nx = x + dx, ny = y + dy, ans = `(${nx}, ${ny})`;
      const hDir = dx > 0 ? `${dx} right` : `${-dx} left`, vDir = dy > 0 ? `${dy} up` : `${-dy} down`;
      return { type: 'mcq', prompt: `Point P(${x}, ${y}) is translated ${hDir} and ${vDir}. What are the coordinates of the image P'?`, answer: ans,
        options: opts(ans, [`(${x - dx}, ${y - dy})`, `(${ny}, ${nx})`, `(${x + dy}, ${y + dx})`, `(${nx + 1}, ${ny})`]),
        steps: [`Right/left changes x; up/down changes y.`, `x: ${x} ${dx > 0 ? '+' : '−'} ${Math.abs(dx)} = ${nx};  y: ${y} ${dy > 0 ? '+' : '−'} ${Math.abs(dy)} = ${ny}.`, `New coordinates: ${ans}`],
        visual: { type: 'grid', size: 10, points: [{ x, y, label: 'P', color: C.pri }] } }; },
    () => { const axis = pick(['x-axis', 'y-axis']), x = ri(1, 8), y = ri(1, 8), ans = axis === 'x-axis' ? `(${x}, -${y})` : `(-${x}, ${y})`;
      return { type: 'mcq', prompt: `Point A(${x}, ${y}) is reflected in the ${axis}. What are the coordinates of the reflected point?`, answer: ans,
        options: opts(ans, [`(-${x}, -${y})`, axis === 'x-axis' ? `(-${x}, ${y})` : `(${x}, -${y})`, `(${y}, ${x})`]),
        steps: [axis === 'x-axis' ? 'Reflecting in the x-axis keeps x the same and flips the sign of y.' : 'Reflecting in the y-axis keeps y the same and flips the sign of x.', `(${x}, ${y}) → ${ans}.`, `Answer: ${ans}`] }; },
    () => { const x = ri(1, 6), y = ri(1, 6); if (x === y) return GEN.ch25[3]();
      const rot = pick([['180°', `(-${x}, -${y})`], ['90° clockwise', `(${y}, -${x})`], ['90° anticlockwise', `(-${y}, ${x})`]]);
      return { type: 'mcq', prompt: `Point B(${x}, ${y}) is rotated ${rot[0]} about the origin (0, 0). Where does B land?`, answer: rot[1],
        options: opts(rot[1], [`(-${x}, -${y})`, `(${y}, -${x})`, `(-${y}, ${x})`, `(${x}, -${y})`]),
        steps: ['180°: (x, y) → (−x, −y) · 90° clockwise: (x, y) → (y, −x) · 90° anticlockwise: (x, y) → (−y, x).', `Apply ${rot[0]} to (${x}, ${y}).`, `Image = ${rot[1]}`] }; },
    () => { const s = pick([['equilateral triangle', 3], ['isosceles triangle (not equilateral)', 1], ['scalene triangle', 0], ['square', 4], ['rectangle (not square)', 2], ['rhombus (not square)', 2], ['parallelogram (no equal sides/right angles)', 0], ['regular pentagon', 5], ['regular octagon', 8]]);
      return { type: 'input', prompt: `How many lines of symmetry does a ${s[0]} have?`, answer: String(s[1]),
        steps: ['A line of symmetry folds the shape into two identical matching halves.', `Regular n-sided polygons have n lines of symmetry; a general parallelogram has 0.`, `A ${s[0]} has ${s[1]}.`] }; },
    () => { const s = pick([['square', 4], ['rectangle (not square)', 2], ['parallelogram', 2], ['equilateral triangle', 3], ['regular hexagon', 6], ['regular pentagon', 5], ['kite (not a rhombus)', 1]]);
      return { type: 'input', prompt: `What is the order of rotational symmetry of a ${s[0]}?`, answer: String(s[1]),
        steps: ['Order of rotational symmetry = how many times a shape matches itself in one full 360° turn.', `If it only matches at 360°, its order is 1.`, `Order for a ${s[0]} = ${s[1]}.`] }; },
  ];

  // ---------- ch26 Statistical representation ----------
  GEN.ch26 = [
    () => { const frac = pick([[1, 4, 90], [1, 2, 180], [1, 3, 120], [3, 4, 270], [1, 6, 60], [1, 5, 72], [2, 5, 144], [3, 10, 108]]);
      return { type: 'input', prompt: `In a pie chart, ${frac[0]}/${frac[1]} of the students chose football. What is the angle of the football sector (°)?`, answer: String(frac[2]),
        steps: ['A full pie chart circle is 360°.', `Find ${frac[0]}/${frac[1]} of 360°: (360 ÷ ${frac[1]}) × ${frac[0]}.`, `Sector angle = ${frac[2]}°`],
        visual: { type: 'angle', deg: frac[2], label: `${frac[0]}/${frac[1]} of pie` } }; },
    () => { const corr = pick([
        ['Positive correlation', 'As outdoor temperature increases, ice-cream sales increase'],
        ['Negative correlation', 'As the age of a car increases, its resale value decreases'],
        ['No correlation', 'Comparing students\' shoe sizes with their maths test scores'],
      ]);
      return { type: 'mcq', prompt: `On a scatter graph, what type of correlation would you expect for: "${corr[1]}"?`, answer: corr[0],
        options: ['Positive correlation', 'Negative correlation', 'No correlation', 'Equal frequency'],
        steps: ['Both go up together = positive; one up while other goes down = negative; unrelated = no correlation.', `Check the relationship described.`, `Answer: ${corr[0]}`] }; },
    () => { const key = pick([4, 8, 12, 20]), whole = ri(2, 6), half = Math.random() < 0.7 ? 0.5 : 0.25, ans = whole * key + half * key;
      return { type: 'input', prompt: `In a pictogram, 1 full star symbol represents ${key} books. Monday shows ${whole} full stars and ${half === 0.5 ? 'half (1/2) of a star' : 'a quarter (1/4) of a star'}. How many books is that?`, answer: String(ans),
        steps: [`${whole} full stars = ${whole} × ${key} = ${whole * key}.`, `${half === 0.5 ? 'Half' : 'Quarter'} of a star = ${key} ÷ ${half === 0.5 ? 2 : 4} = ${half * key}.`, `Total = ${whole * key} + ${half * key} = ${ans}`] }; },
    () => { const fives = ri(2, 7), extra = ri(1, 4), ans = fives * 5 + extra;
      return { type: 'input', prompt: `In a tally chart, a row shows ${fives} five-bar gates (卌) and ${extra} single tally mark${extra > 1 ? 's' : ''}. What is the frequency?`, answer: String(ans),
        steps: ['Each five-bar gate stands for 5.', `${fives} × 5 = ${fives * 5}, plus ${extra} more.`, `Frequency = ${ans}`] }; },
    () => { const pp = ri(2, 6), pn = ri(3, 8), np = ri(4, 9), nn = ri(3, 7), tot = pp + pn + np + nn;
      return { type: 'input', prompt: `In a Carroll diagram sorting ${tot} numbers by "Even / Not even" and "Multiple of 3 / Not a multiple of 3": (Even & Mult of 3) = ${pp}, (Even & Not mult of 3) = ${pn}, (Not even & Mult of 3) = ${np}. How many are (Not even & Not mult of 3)?`, answer: String(nn),
        steps: ['All four cells of the Carroll diagram add up to the total.', `Known cells: ${pp} + ${pn} + ${np} = ${pp + pn + np}.`, `Missing cell: ${tot} − ${pp + pn + np} = ${nn}`],
        visual: { type: 'areagrid', colHeads: ['Mult of 3', 'Not mult of 3'], rowHeads: ['Even', 'Not even'], cells: [[String(pp), String(pn)], [String(np), '?']], summary: `Total = ${tot}` } }; },
  ];

  // ---------- ch28 Probability ----------
  GEN.ch28 = [
    () => { const t = pick([['Certain', 'The sun will rise tomorrow.'], ['Impossible', 'You roll a 7 on a normal 1–6 dice.'], ['Even chance', 'A fair coin lands on heads.'], ['Likely', 'You pick a red sweet from a bag of 9 red and 1 green.'], ['Unlikely', 'You pick a green sweet from a bag of 9 red and 1 green.']]);
      return { type: 'mcq', prompt: `How likely is this? "${t[1]}"`, answer: t[0], options: opts(t[0], ['Impossible', 'Unlikely', 'Even chance', 'Likely', 'Certain'].filter((x) => x !== t[0]).slice(0, 3)), steps: ['Impossible (0) → Unlikely → Even chance (½) → Likely → Certain (1).', `This one is ${t[0].toLowerCase()}.`], visual: { type: 'numberline', min: 0, max: 1, step: 0.25, points: [{ v: { Impossible: 0, Unlikely: 0.1, 'Even chance': 0.5, Likely: 0.9, Certain: 1 }[t[0]], label: t[0], color: C.ok }] } }; },
    () => { const pairs = [['rolling a 2', 'rolling a 5', 'Yes'], ['rolling an even number', 'rolling a 4', 'No'], ['getting heads', 'getting tails', 'Yes'], ['picking a red card', 'picking a king', 'No']], p = pick(pairs);
      return { type: 'mcq', prompt: `Are these events mutually exclusive? "${p[0]}" and "${p[1]}"`, answer: p[2], options: ['Yes', 'No'], steps: ['Mutually exclusive = they CANNOT happen at the same time.', p[2] === 'Yes' ? 'They can never both happen together.' : 'They CAN both happen at once.', `Answer: ${p[2]}`], visual: { type: 'venn', leftLabel: p[0], rightLabel: p[1], left: [], both: p[2] === 'Yes' ? ['none'] : ['both!'], right: [] } }; },
    () => { const r = ri(1, 7), b = ri(1, 7), g = ri(0, 4), tot = r + b + g, ans = fr(r, tot);
      return { type: 'input', prompt: `A bag has ${r} red, ${b} blue${g ? ` and ${g} green` : ''} counters. What is the probability of picking red? (as a fraction)`, answer: ans, accept: [`${r}/${tot}`], steps: ['Probability = favourable outcomes ÷ total outcomes.', `Red: ${r}. Total: ${tot}.`, `P(red) = ${r}/${tot}${ans !== `${r}/${tot}` ? ` = ${ans}` : ''}`], visual: { type: 'fraction', bars: [{ n: r, d: tot, label: `${r}/${tot}`, color: C.rose }] } }; },
  ];
})();
