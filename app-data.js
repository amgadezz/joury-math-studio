/* Joury's Math Studio — curriculum, question generators, visual engine, answer checker */
(function () {
  'use strict';

  // ---------- helpers ----------
  const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (a) => a[ri(0, a.length - 1)];
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rd = (n, d = 6) => Math.round(n * 10 ** d) / 10 ** d;
  const fmt = (n) => Number(rd(n)).toLocaleString('en-US', { maximumFractionDigits: 6 });
  const uniq = (a) => [...new Set(a.map(String))];
  const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const factors = (n) => { const f = []; for (let i = 1; i <= n; i++) if (n % i === 0) f.push(i); return f; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const opts = (correct, distractors) => shuffle(uniq([correct, ...distractors]).filter((x) => x !== '' && x !== 'NaN').slice(0, 4));
  const near = (n, spread, k = 3) => { const s = new Set(); let guard = 0; while (s.size < k && guard++ < 50) { const d = n + pick([-1, 1]) * ri(1, spread); if (d !== n) s.add(d); } return [...s]; };

  // ---------- chapters (from syllabus scan) ----------
  const CHAPTERS = [
    { id: 'ch1', num: 1, term: 1, icon: '🔢', title: 'Even, Odd, Prime & Square', lessons: ['Odd & even (operations)', 'Prime numbers', 'Square numbers', 'Negative numbers – comparing'] },
    { id: 'ch2', num: 2, term: 1, icon: '🏛️', title: 'Place Value & Negative Numbers', lessons: ['Read & write numbers (12 digits)', 'Place value & value (incl. decimals)', 'Multiply & divide by 10, 100, 1000'] },
    { id: 'ch3', num: 3, term: 1, icon: '🎯', title: 'Rounding', lessons: ['Nearest 10, 100, 1000', 'Nearest whole number', 'Nearest tenth, hundredth, thousandth', 'Round up & round down'] },
    { id: 'ch4', num: 4, term: 1, icon: '🌳', title: 'Multiples & Factors', lessons: ['Doubles & halves', 'Multiples', 'Factors', 'Prime factors', 'HCF & LCM', 'Divisibility'] },
    { id: 'ch5', num: 5, term: 2, icon: '🧮', title: 'Order of Operations', lessons: ['BIDMAS'] },
    { id: 'ch6', num: 6, term: 1, icon: '➕', title: 'Adding & Subtracting', lessons: ['Add & subtract', 'Story problems', 'Missing numbers', 'Use the facts'] },
    { id: 'ch7', num: 7, term: 1, icon: '✖️', title: 'Multiplying Whole Numbers', lessons: ['Times tables', "Adding zero's", 'Multiplication grid', 'Missing digits', 'Story problems', 'Use the facts'] },
    { id: 'ch8', num: 8, term: 1, icon: '➗', title: 'Dividing Whole Numbers', lessons: ['Simple division', "Removing zero's", 'Story problems', 'Missing digits'] },
    { id: 'ch9', num: 9, term: 2, icon: '🍕', title: 'Fractions', lessons: ['Types of fractions', 'Converting', 'Equivalent decimals', 'Comparing & ordering', 'Operations (+ and −)', 'Operations (× and ÷)', 'Facts', 'Story problems'] },
    { id: 'ch10', num: 10, term: 1, icon: '🔟', title: 'Decimals', lessons: ['Meaning of decimals – place value', 'Converting into decimals', 'Story problems ("of")', 'Comparing & ordering', 'Operations (+ and −)', 'Operations (× and ÷)', 'Facts', 'Story problems'] },
    { id: 'ch11', num: 11, term: 2, icon: '⚖️', title: 'Ratio & Proportion', lessons: ['Meaning of ratio', 'Simplifying ratio', 'Story problems'] },
    { id: 'ch12', num: 12, term: 2, icon: '💯', title: 'Percentages', lessons: ['Converting into percentage', 'As a percentage of', 'Increase & decrease (profit & loss)', 'Mental percentages'] },
    { id: 'ch13', num: 13, term: 2, icon: '📏', title: 'Measurements', lessons: ['Converting units', 'Reading scales', 'Time (12 & 24 hour)', 'Calendar', 'Story problems'] },
    { id: 'ch14', num: 14, term: 2, icon: '⭕', title: 'Sets', lessons: ['Venn diagram', 'Story problems'] },
    { id: 'ch15', num: 15, term: 1, icon: '🔤', title: 'Letters for Numbers', lessons: ['Constant', 'Variable', 'Substitution'] },
    { id: 'ch16', num: 16, term: 1, icon: '🪜', title: 'Sequences', lessons: ['Meaning of sequence', 'Rule for the sequence', 'Position-to-term rule', 'Term-to-term rule', 'Mapping & functions'] },
    { id: 'ch17', num: 17, term: 3, icon: '📍', title: 'Coordinates', lessons: ['Ordered pair', 'Plotting points', 'Lines of symmetry'] },
    { id: 'ch18', num: 18, term: 3, icon: '🧭', title: 'Directions', lessons: ['Main directions', 'Story problems'] },
    { id: 'ch19', num: 19, term: 3, icon: '📈', title: 'Practical Graphs', lessons: ['Reading graphs'] },
    { id: 'ch20', num: 20, term: 3, icon: '📐', title: 'Lines & Angles', lessons: ['Types of angles', 'Drawing angles', 'Measuring angles', 'Types of lines', 'Angles on a line (180°)', 'Angles at a point (360°)'] },
    { id: 'ch21', num: 21, term: 3, icon: '🔺', title: 'Triangles', lessons: ['Types of triangle', 'Angle sum (180°)', 'Exterior angle', 'Area of triangle'] },
    { id: 'ch22', num: 22, term: 1, icon: '🔷', title: 'Quadrilaterals & Polygons', lessons: ['Meaning of polygons', 'Types of polygons', 'Properties of quadrilaterals', 'Angles in a quadrilateral'] },
    { id: 'ch23', num: 23, term: 1, icon: '⚪', title: 'The Circle', lessons: ['Parts of a circle', 'Radius & diameter'] },
    { id: 'ch24', num: 24, term: 3, icon: '🧊', title: 'Solid Geometry', lessons: ['Solids', 'Nets', 'Area & perimeter', 'Compound shapes', 'Prisms', 'Surface area'] },
    { id: 'ch25', num: 25, term: 3, icon: '🔄', title: 'Transformation', lessons: ['Types of transformation', 'Translation & vectors', 'Reflection', 'Rotation', 'Lines of symmetry', 'Rotational symmetry'] },
    { id: 'ch26', num: 26, term: 3, icon: '📊', title: 'Statistical Representation', lessons: ['Bar charts, dot plots, pie charts', 'Frequency, line & scatter graphs', 'Pictograms', 'Tally & frequency', 'Carroll diagrams'] },
    { id: 'ch27', num: 27, term: 1, icon: '📉', title: 'Averages', lessons: ['Mean', 'Median', 'Mode', 'Range', 'Missing number from mean'] },
    { id: 'ch28', num: 28, term: 3, icon: '🎲', title: 'Probability', lessons: ['Likelihood', 'Mutually exclusive events', 'Probability experiments'] },
  ];

  const KEYWORDS = {
    add: ['add', 'sum', 'total', 'more than', 'altogether', 'increase'],
    subtract: ['subtract', 'difference', 'less than', 'fewer', 'left', 'decrease'],
    multiply: ['product', 'twice', 'double', 'times', 'each'],
    divide: ['quotient', 'share', 'split', 'per', 'half'],
  };

  // ---------- visual config builders ----------
  const PV_INT = ['O', 'T', 'H', 'Th', 'TTh', 'HTh', 'M', 'TM', 'HM', 'B', 'TB', 'HB'];
  const PV_DEC = ['t', 'h', 'th'];
  function pv(nums, badge, highlight) {
    const strs = nums.map((n) => (typeof n === 'string' ? n : String(rd(n))));
    let ints = 1, decs = 0;
    strs.forEach((s) => { const [i, d = ''] = s.replace('-', '').split('.'); ints = Math.max(ints, i.length); decs = Math.max(decs, d.length); });
    const cols = PV_INT.slice(0, ints).reverse().concat(decs ? ['•'] : [], PV_DEC.slice(0, decs));
    const rows = strs.map((s) => { const [i, d = ''] = s.replace('-', '').split('.'); const r = Array(ints - i.length).fill('').concat(i.split('')); if (decs) r.push('•'); return r.concat(d.padEnd(decs, ' ').split('').map((c) => c.trim())); });
    return { type: 'placevalue', cols, rows, badge, highlight };
  }

  // ---------- generators: GEN[chapterId][lessonIndex] = () => question ----------
  // question: { type:'mcq'|'input', prompt, answer, options?, accept?, steps[], visual, keyword? }
  const GEN = {};

  GEN.ch1 = [
    () => {
      const a = ri(101, 999), b = ri(101, 999), op = pick(['+', '−', '×']);
      const v = op === '+' ? a + b : op === '−' ? Math.abs(a - b) : a * b;
      const [x, y] = op === '−' ? [Math.max(a, b), Math.min(a, b)] : [a, b];
      const pa = x % 2 ? 'odd' : 'even', pb = y % 2 ? 'odd' : 'even', ans = v % 2 ? 'Odd' : 'Even';
      return { type: 'mcq', prompt: `Without calculating, is ${fmt(x)} ${op} ${fmt(y)} odd or even?`, answer: ans, options: ['Odd', 'Even'],
        steps: [`Only the ones digit decides odd/even.`, `${fmt(x)} is ${pa}, ${fmt(y)} is ${pb}.`, op === '×' ? `odd × odd = odd; anything × even = even.` : `same + same = even; odd ± even = odd.`, `So the answer is ${ans.toLowerCase()}.`],
        visual: { type: 'function', input: `${pa} ${op} ${pb}`, rule: 'odd/even rule', output: ans.toLowerCase(), summary: `${pa} ${op} ${pb} = ${ans.toLowerCase()}` } };
    },
    () => {
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
      const comps = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 77, 81, 85, 87, 91, 93, 95];
      const p = pick(primes.slice(3)), d = shuffle(comps).slice(0, 3);
      const lo = Math.floor(Math.min(p, ...d) / 10) * 10;
      return { type: 'mcq', prompt: 'Which of these is a prime number?', answer: String(p), options: opts(String(p), d.map(String)),
        steps: ['A prime number has exactly 2 factors: 1 and itself.', ...d.slice(0, 2).map((c) => `${c} = ${factors(c)[1]} × ${c / factors(c)[1]}, so it is not prime.`), `${p} can only be divided by 1 and ${p}, so it is prime.`],
        visual: { type: 'numberline', min: lo, max: lo + 100 > 100 ? 100 : lo + 100, step: 10, points: [{ v: p, label: `${p} prime`, color: '#10B981' }, ...d.map((c) => ({ v: c, label: String(c), color: '#F43F5E' }))] } };
    },
    () => {
      const n = ri(4, 15);
      if (Math.random() < 0.5) {
        return { type: 'input', prompt: `What is ${n}² (${n} squared)?`, answer: String(n * n),
          steps: [`"Squared" means multiply the number by itself.`, `${n}² = ${n} × ${n}`, `= ${n * n}`],
          visual: { type: 'areagrid', colHeads: [`${n} wide`], rowHeads: [`${n} tall`], cells: [[`${n} × ${n} = ${n * n}`]], summary: `A square with side ${n} has ${n * n} unit squares` } };
      }
      const sq = n * n, d = near(sq, 6).filter((x) => !Number.isInteger(Math.sqrt(x)));
      return { type: 'mcq', prompt: 'Which of these is a square number?', answer: String(sq), options: opts(String(sq), d.map(String)),
        steps: ['A square number = a whole number × itself.', `Check: ${n} × ${n} = ${sq}.`, `So ${sq} is a square number.`],
        visual: { type: 'areagrid', colHeads: [String(n)], rowHeads: [String(n)], cells: [[String(sq)]], summary: `${n} × ${n} = ${sq}` } };
    },
    () => {
      if (Math.random() < 0.5) {
        const t = -ri(2, 12), rise = ri(4, 18), ans = t + rise;
        return { type: 'input', prompt: `The temperature at night was ${t}°C. By midday it rose by ${rise} degrees. What was the midday temperature (°C)?`, answer: String(ans),
          steps: [`Start at ${t} on the number line.`, `"Rose" means move ${rise} steps to the right.`, `${t} + ${rise} = ${ans}°C`],
          visual: { type: 'numberline', min: Math.min(t, 0) - 2, max: Math.max(ans, 0) + 2, step: 2, points: [{ v: t, label: `${t}`, color: '#F43F5E' }, { v: ans, label: `${ans}`, color: '#10B981' }], jumps: [{ from: t, to: ans, label: `+${rise}` }] } };
      }
      const a = -ri(1, 15); let b = -ri(1, 15); while (b === a) b = -ri(1, 15);
      const ans = Math.min(a, b);
      return { type: 'mcq', prompt: `Which temperature is colder: ${a}°C or ${b}°C?`, answer: `${ans}°C`, options: [`${a}°C`, `${b}°C`],
        steps: ['On a number line, colder (smaller) numbers are further left.', `${ans} is further from zero on the negative side.`, `So ${ans}°C is colder.`],
        visual: { type: 'numberline', min: -16, max: 2, step: 2, points: [{ v: a, label: String(a), color: '#4F46E5' }, { v: b, label: String(b), color: '#F59E0B' }] } };
    },
  ];

  GEN.ch2 = [
    () => {
      const len = ri(7, 12), digs = [ri(1, 9), ...Array.from({ length: len - 1 }, () => ri(0, 9))];
      const pos = ri(0, len - 1); digs[pos] = ri(1, 9);
      const num = digs.join(''), place = len - 1 - pos, val = digs[pos] * 10 ** place;
      const names = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions', 'ten millions', 'hundred millions', 'billions', 'ten billions', 'hundred billions'];
      return { type: 'mcq', prompt: `What is the value of the digit ${digs[pos]} in ${fmt(+num)}?`, answer: fmt(val), options: opts(fmt(val), [fmt(val * 10), fmt(val / 10 >= 1 ? val / 10 : val * 100), fmt(digs[pos])]),
        steps: ['Put the number in a place value table.', `The ${digs[pos]} is in the ${names[place]} column.`, `Value = ${digs[pos]} × ${fmt(10 ** place)} = ${fmt(val)}`],
        visual: pv([num], `${digs[pos]} → ${names[place]}`, PV_INT[place]) };
    },
    () => {
      const n = rd(ri(1, 99) + ri(1, 999) / 1000, 3), s = String(n), dp = s.split('.')[1] || '';
      if (!dp.length) return GEN.ch2[1]();
      const k = ri(0, dp.length - 1), d = dp[k];
      if (d === '0') return GEN.ch2[1]();
      const val = rd(+d / 10 ** (k + 1), 3), nm = ['tenths', 'hundredths', 'thousandths'][k];
      return { type: 'mcq', prompt: `What is the value of the digit ${d} in ${s}?`, answer: String(val), options: opts(String(val), [String(rd(val * 10)), String(rd(val / 10, 4)), d]),
        steps: ['After the decimal point: tenths, hundredths, thousandths.', `The ${d} is in the ${nm} column.`, `Value = ${d} ${nm} = ${val}`],
        visual: pv([s], `${d} → ${nm}`, PV_DEC[k]) };
    },
    () => {
      const p = pick([10, 100, 1000]), mul = Math.random() < 0.5, z = String(p).length - 1;
      const n = mul ? rd(ri(1, 999) / pick([10, 100]), 3) : ri(2, 9999);
      const ans = mul ? rd(n * p) : rd(n / p);
      return { type: 'input', prompt: `${fmt(n)} ${mul ? '×' : '÷'} ${fmt(p)} = ?`, answer: String(ans),
        steps: [`${mul ? '×' : '÷'} ${p} moves every digit ${z} place${z > 1 ? 's' : ''} to the ${mul ? 'left' : 'right'}.`, `The decimal point stays still — the digits move.`, `${fmt(n)} ${mul ? '×' : '÷'} ${fmt(p)} = ${fmt(ans)}`],
        visual: pv([String(n), String(ans)], `${mul ? '×' : '÷'}${p}: ${z} place${z > 1 ? 's' : ''} ${mul ? '←' : '→'}`) };
    },
  ];

  GEN.ch3 = [
    () => {
      const to = pick([10, 100, 1000]), n = ri(to + 1, to * 99) + (Math.random() < 0.2 ? to / 2 - (ri(0, 1) ? 0 : 0) : 0);
      const ans = Math.round(n / to) * to, lo = Math.floor(n / to) * to;
      return { type: 'input', prompt: `Round ${fmt(n)} to the nearest ${fmt(to)}.`, answer: String(ans),
        steps: [`${fmt(n)} is between ${fmt(lo)} and ${fmt(lo + to)}.`, `The halfway point is ${fmt(lo + to / 2)}.`, `${fmt(n)} is ${n >= lo + to / 2 ? 'at or above' : 'below'} halfway, so round ${ans > lo ? 'up' : 'down'}.`, `Answer: ${fmt(ans)}`],
        visual: { type: 'numberline', min: lo, max: lo + to, step: to / 2, points: [{ v: n, label: fmt(n), color: '#4F46E5' }, { v: ans, label: fmt(ans), color: '#10B981' }], mid: lo + to / 2 } };
    },
    () => {
      const n = rd(ri(1, 99) + ri(1, 99) / 100, 2), ans = Math.round(n), lo = Math.floor(n);
      return { type: 'input', prompt: `Round ${n} to the nearest whole number.`, answer: String(ans),
        steps: [`${n} is between ${lo} and ${lo + 1}.`, `Look at the tenths digit: ${String(n).split('.')[1]?.[0] || 0}.`, `5 or more → round up; less than 5 → round down.`, `Answer: ${ans}`],
        visual: { type: 'numberline', min: lo, max: lo + 1, step: 0.5, points: [{ v: n, label: String(n), color: '#4F46E5' }, { v: ans, label: String(ans), color: '#10B981' }], mid: lo + 0.5 } };
    },
    () => {
      const k = ri(1, 3), n = rd(ri(1, 50) + ri(1, 9999) / 10000, 4), nm = ['tenth', 'hundredth', 'thousandth'][k - 1];
      const ans = rd(Math.round(n * 10 ** k) / 10 ** k, k), lo = rd(Math.floor(n * 10 ** k) / 10 ** k, k), st = 1 / 10 ** k;
      return { type: 'input', prompt: `Round ${n} to the nearest ${nm}.`, answer: String(ans), accept: [ans.toFixed(k)],
        steps: [`Nearest ${nm} = keep ${k} digit${k > 1 ? 's' : ''} after the point.`, `Look at the next digit: ${String(n).split('.')[1]?.[k] || 0}.`, `5 or more → round up; less than 5 → keep it.`, `Answer: ${ans.toFixed(k)}`],
        visual: { type: 'numberline', min: lo, max: rd(lo + st, k), step: rd(st / 2, k + 1), points: [{ v: n, label: String(n), color: '#4F46E5' }, { v: ans, label: ans.toFixed(k), color: '#10B981' }], mid: rd(lo + st / 2, k + 1) } };
    },
    () => {
      const cap = pick([12, 24, 30, 40, 45, 50]), total = cap * ri(3, 9) + ri(1, cap - 1);
      const up = Math.random() < 0.5, q = Math.floor(total / cap), ans = up ? q + 1 : q;
      const prompt = up ? `${total} students go on a trip. Each bus carries ${cap} students. How many buses are needed?` : `A box holds ${cap} pencils. There are ${total} pencils. How many boxes can be completely filled?`;
      return { type: 'input', prompt, answer: String(ans),
        steps: [`${total} ÷ ${cap} = ${q} remainder ${total - q * cap}.`, up ? `The leftover ${total - q * cap} students still need a bus → round UP.` : `The leftover pencils can't fill a box → round DOWN.`, `Answer: ${ans}`],
        visual: { type: 'numberline', min: q * cap - cap, max: (q + 1) * cap, step: cap, points: [{ v: total, label: String(total), color: '#4F46E5' }, { v: (up ? q + 1 : q) * cap, label: `${ans} × ${cap}`, color: '#10B981' }] } };
    },
  ];

  GEN.ch4 = [
    () => {
      const dbl = Math.random() < 0.5, n = rd(ri(11, 99) / pick([1, 10]), 1), ans = rd(dbl ? n * 2 : n / 2, 2);
      return { type: 'input', prompt: `${dbl ? 'Double' : 'Half of'} ${n} = ?`, answer: String(ans),
        steps: [`Split ${n} into parts: ${Math.floor(n)} and ${rd(n - Math.floor(n), 1)}.`, `${dbl ? 'Double' : 'Halve'} each part: ${rd(dbl ? Math.floor(n) * 2 : Math.floor(n) / 2, 2)} and ${rd(dbl ? (n - Math.floor(n)) * 2 : (n - Math.floor(n)) / 2, 2)}.`, `Add them: ${ans}`],
        visual: { type: 'areagrid', colHeads: [String(Math.floor(n)), String(rd(n - Math.floor(n), 1))], rowHeads: [dbl ? '× 2' : '÷ 2'], cells: [[String(rd(dbl ? Math.floor(n) * 2 : Math.floor(n) / 2, 2)), String(rd(dbl ? (n - Math.floor(n)) * 2 : (n - Math.floor(n)) / 2, 2))]], summary: `${dbl ? 'Double' : 'Half of'} ${n} = ${ans}` } };
    },
    () => {
      const m = ri(3, 12), a = m * ri(3, 12), d = near(a, m - 1).filter((x) => x % m);
      return { type: 'mcq', prompt: `Which number is a multiple of ${m}?`, answer: String(a), options: opts(String(a), d.map(String)),
        steps: [`A multiple of ${m} is in the ${m} times table.`, `${a} = ${m} × ${a / m}`, `So ${a} is a multiple of ${m}.`],
        visual: { type: 'numberline', min: 0, max: m * Math.max(6, a / m + 1), step: m, points: [{ v: a, label: String(a), color: '#10B981' }], jumps: Array.from({ length: a / m }, (_, i) => ({ from: i * m, to: (i + 1) * m, label: `+${m}` })) } };
    },
    () => {
      const n = pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 60, 64, 72]), f = factors(n);
      const pairs = f.filter((x) => x * x <= n).map((x) => `${x} × ${n / x}`);
      return { type: 'input', prompt: `How many factors does ${n} have?`, answer: String(f.length),
        steps: ['Find factor pairs, starting from 1.', pairs.join(',  '), `Factors: ${f.join(', ')}`, `That is ${f.length} factors.`],
        visual: { type: 'areagrid', colHeads: ['×'], rowHeads: pairs.map((p) => p.split(' × ')[0]), cells: pairs.map((p) => [p.split(' × ')[1]]), summary: `${n} has ${f.length} factors` } };
    },
    () => {
      const n = pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 60, 72, 84, 90]);
      const pf = []; let m = n; for (let p = 2; m > 1; p++) while (m % p === 0) { pf.push(p); m /= p; }
      const ans = pf.join(' × '), wrong = [pf.slice(0, -1).concat(pf[pf.length - 1] * 2).join(' × '), `2 × ${n / 2}`, pf.length > 2 ? `${pf[0] * pf[1]} × ${pf.slice(2).join(' × ')}` : `1 × ${n}`];
      return { type: 'mcq', prompt: `Write ${n} as a product of prime factors.`, answer: ans, options: opts(ans, wrong),
        steps: ['Keep dividing by the smallest prime that works.', pf.map((p, i) => `${n / pf.slice(0, i).reduce((a, b) => a * b, 1)} ÷ ${p}`).join(' → '), `Every factor must be prime: ${ans}`],
        visual: { type: 'function', input: String(n), rule: 'split into primes', output: ans, summary: `${n} = ${ans}` } };
    },
    () => {
      const isH = Math.random() < 0.5;
      const a = isH ? pick([12, 18, 24, 30, 36, 40, 48]) : ri(3, 12), b = isH ? pick([16, 20, 27, 32, 42, 45, 54, 60]) : ri(3, 12);
      if (a === b) return GEN.ch4[4]();
      if (isH) {
        const fa = factors(a), fb = factors(b), both = fa.filter((x) => fb.includes(x)), ans = Math.max(...both);
        return { type: 'input', prompt: `Find the HCF (Highest Common Factor) of ${a} and ${b}.`, answer: String(ans),
          steps: [`Factors of ${a}: ${fa.join(', ')}`, `Factors of ${b}: ${fb.join(', ')}`, `Common factors: ${both.join(', ')}`, `Highest = ${ans}`],
          visual: { type: 'venn', leftLabel: `Factors of ${a}`, rightLabel: `Factors of ${b}`, left: fa.filter((x) => !both.includes(x)), both, right: fb.filter((x) => !both.includes(x)) } };
      }
      const ans = lcm(a, b), ma = Array.from({ length: Math.min(ans / a, 8) }, (_, i) => a * (i + 1)), mb = Array.from({ length: Math.min(ans / b, 8) }, (_, i) => b * (i + 1));
      return { type: 'input', prompt: `Find the LCM (Lowest Common Multiple) of ${a} and ${b}.`, answer: String(ans),
        steps: [`Multiples of ${a}: ${ma.join(', ')}…`, `Multiples of ${b}: ${mb.join(', ')}…`, `The first number in both lists is ${ans}.`],
        visual: { type: 'venn', leftLabel: `Multiples of ${a}`, rightLabel: `Multiples of ${b}`, left: ma.filter((x) => x !== ans), both: [ans], right: mb.filter((x) => x !== ans) } };
    },
    () => {
      const rules = { 2: 'the last digit is even', 3: 'the digit sum is divisible by 3', 4: 'the last two digits are divisible by 4', 5: 'it ends in 0 or 5', 6: 'it is divisible by both 2 and 3', 9: 'the digit sum is divisible by 9', 10: 'it ends in 0' };
      const d = pick([2, 3, 4, 5, 6, 9, 10]), yes = Math.random() < 0.5;
      let n = d * ri(100, 999); if (!yes) n += ri(1, d - 1);
      const ds = String(n).split('').reduce((s, c) => s + +c, 0), ok = n % d === 0;
      return { type: 'mcq', prompt: `Is ${fmt(n)} divisible by ${d}?`, answer: ok ? 'Yes' : 'No', options: ['Yes', 'No'],
        steps: [`Rule for ${d}: ${rules[d]}.`, [3, 9, 6].includes(d) ? `Digit sum: ${String(n).split('').join(' + ')} = ${ds}.` : `Look at the end: …${String(n).slice(-2)}.`, `So ${fmt(n)} is ${ok ? '' : 'NOT '}divisible by ${d}.`],
        visual: { type: 'function', input: fmt(n), rule: `÷ ${d} test`, output: ok ? 'Yes ✓' : 'No ✗', summary: `Rule: ${rules[d]}` } };
    },
  ];

  GEN.ch6 = [
    () => {
      const add = Math.random() < 0.5, a = ri(10000, 99999), b = ri(1000, add ? 99999 : a - 1000), ans = add ? a + b : a - b;
      return { type: 'input', prompt: `${fmt(a)} ${add ? '+' : '−'} ${fmt(b)} = ?`, answer: String(ans),
        steps: ['Line up the digits by place value (ones under ones).', `${add ? 'Add' : 'Subtract'} column by column from the right, ${add ? 'carrying' : 'exchanging'} when needed.`, `Answer: ${fmt(ans)}`, `Check with the inverse: ${fmt(ans)} ${add ? '−' : '+'} ${fmt(b)} = ${fmt(a)} ✓`],
        visual: pv([String(a), String(b), String(ans)], add ? 'add columns' : 'subtract columns') };
    },
    () => {
      const t = pick([
        () => { const a = ri(200, 900), b = ri(100, 800); return [`A shop sold ${a} red pens and ${b} blue pens. What is the total number of pens sold?`, a + b, 'total → add', `${a} + ${b}`]; },
        () => { const a = ri(500, 999), b = ri(100, 499); return [`What is the difference between ${a} and ${b}?`, a - b, 'difference → subtract', `${a} − ${b}`]; },
        () => { const a = ri(1000, 5000), b = ri(100, 999); return [`Sara has ${fmt(a)} points. Omar has ${b} more than Sara. How many points does Omar have?`, a + b, 'more than → add', `${a} + ${b}`]; },
        () => { const a = ri(1000, 5000), b = ri(100, 999); return [`A school has ${fmt(a)} books. The library has ${b} fewer books than the school. How many books are in the library?`, a - b, 'fewer / less than → subtract', `${a} − ${b}`]; },
      ])();
      return { type: 'input', prompt: t[0], answer: String(t[1]), keyword: t[2],
        steps: [`Find the keyword: ${t[2]}.`, `Write the calculation: ${t[3]}.`, `Answer: ${fmt(t[1])}`],
        visual: { type: 'function', input: t[3], rule: t[2], output: fmt(t[1]), summary: `${t[3]} = ${fmt(t[1])}` } };
    },
    () => {
      const total = ri(2000, 9999), b = ri(500, total - 500), add = Math.random() < 0.5;
      const prompt = add ? `□ + ${fmt(b)} = ${fmt(total)}. What is □?` : `${fmt(total)} − □ = ${fmt(b)}. What is □?`;
      const ans = total - b;
      return { type: 'input', prompt, answer: String(ans),
        steps: ['Use the inverse operation.', add ? `□ = ${fmt(total)} − ${fmt(b)}` : `□ = ${fmt(total)} − ${fmt(b)}`, `□ = ${fmt(ans)}`],
        visual: { type: 'areagrid', colHeads: ['□', fmt(b)], rowHeads: ['bar'], cells: [[fmt(ans), fmt(b)]], summary: `Whole = ${fmt(total)}` } };
    },
    () => {
      const a = ri(200, 900), b = ri(100, 900), s = a + b, k = pick(['sub', 'sub2', 'add']);
      const [q, ans] = k === 'sub' ? [`${s} − ${b}`, a] : k === 'sub2' ? [`${s} − ${a}`, b] : [`${a + 10} + ${b}`, s + 10];
      return { type: 'input', prompt: `Use the fact ${a} + ${b} = ${s} to find ${q}.`, answer: String(ans),
        steps: [`Fact: ${a} + ${b} = ${s}.`, k === 'add' ? `${a + 10} is 10 more than ${a}, so the answer is 10 more than ${s}.` : `Subtraction is the inverse of addition.`, `${q} = ${ans}`],
        visual: { type: 'areagrid', colHeads: [String(a), String(b)], rowHeads: ['parts'], cells: [[String(a), String(b)]], summary: `whole = ${s}` } };
    },
  ];

  GEN.ch7 = [
    () => { const a = ri(2, 12), b = ri(2, 12); return { type: 'input', prompt: `${a} × ${b} = ?`, answer: String(a * b), steps: [`Think of ${a} groups of ${b}.`, `${a} × ${b} = ${a * b}`], visual: { type: 'areagrid', colHeads: [String(b)], rowHeads: [String(a)], cells: [[String(a * b)]], summary: `${a} × ${b} = ${a * b}` } }; },
    () => {
      const a = ri(2, 9) * pick([10, 100]), b = ri(2, 9) * pick([10, 100, 1000]), za = String(a).length - 1, zb = String(b).length - 1, sa = a / 10 ** za, sb = b / 10 ** zb;
      return { type: 'input', prompt: `${fmt(a)} × ${fmt(b)} = ?`, answer: String(a * b),
        steps: [`Remove the zeros: ${sa} × ${sb} = ${sa * sb}.`, `Count the zeros removed: ${za} + ${zb} = ${za + zb}.`, `Put them back: ${fmt(a * b)}`],
        visual: { type: 'function', input: `${sa} × ${sb}`, rule: `+ ${za + zb} zeros`, output: fmt(a * b), summary: `${fmt(a)} × ${fmt(b)} = ${fmt(a * b)}` } };
    },
    () => {
      const a = ri(12, 99), b = ri(12, 99), at = Math.floor(a / 10) * 10, ao = a % 10, bt = Math.floor(b / 10) * 10, bo = b % 10;
      return { type: 'input', prompt: `Use the grid method: ${a} × ${b} = ?`, answer: String(a * b),
        steps: [`Split: ${a} = ${at} + ${ao}, ${b} = ${bt} + ${bo}.`, `Multiply each part: ${at * bt}, ${at * bo}, ${ao * bt}, ${ao * bo}.`, `Add: ${at * bt} + ${at * bo} + ${ao * bt} + ${ao * bo} = ${a * b}`],
        visual: { type: 'areagrid', colHeads: [String(bt), String(bo)], rowHeads: [String(at), String(ao)], cells: [[String(at * bt), String(at * bo)], [String(ao * bt), String(ao * bo)]], summary: `${a} × ${b} = ${a * b}` } };
    },
    () => {
      const a = ri(3, 9), b = ri(11, 99) * 10 + ri(1, 9), p = a * b, s = String(b), k = ri(0, s.length - 1), miss = s.slice(0, k) + '□' + s.slice(k + 1);
      return { type: 'input', prompt: `${miss} × ${a} = ${fmt(p)}. What digit is □?`, answer: s[k],
        steps: ['Use the inverse: divide the answer by the number you know.', `${fmt(p)} ÷ ${a} = ${b}`, `So □ = ${s[k]}`],
        visual: { type: 'function', input: miss, rule: `× ${a}`, output: fmt(p), summary: `${fmt(p)} ÷ ${a} = ${b}` } };
    },
    () => {
      const t = pick([
        () => { const a = ri(12, 48), b = ri(6, 25); return [`A cinema has ${b} rows with ${a} seats in each row. How many seats are there?`, a * b, 'each → multiply', `${b} × ${a}`]; },
        () => { const a = ri(120, 950); return [`Ali scored ${a} points. Mona scored twice as many. How many points did Mona score?`, a * 2, 'twice → × 2', `${a} × 2`]; },
        () => { const a = ri(13, 99), b = ri(3, 9); return [`What is the product of ${a} and ${b}?`, a * b, 'product → multiply', `${a} × ${b}`]; },
      ])();
      return { type: 'input', prompt: t[0], answer: String(t[1]), keyword: t[2], steps: [`Keyword: ${t[2]}.`, `Calculation: ${t[3]}.`, `Answer: ${fmt(t[1])}`], visual: { type: 'function', input: t[3], rule: t[2], output: fmt(t[1]), summary: `${t[3]} = ${fmt(t[1])}` } };
    },
    () => {
      const a = ri(12, 49), b = ri(11, 39), p = a * b, k = pick([2, 10, 'half']);
      const [q, ans, why] = k === 2 ? [`${a} × ${b * 2}`, p * 2, `${b * 2} is double ${b}, so double ${p}.`] : k === 10 ? [`${a * 10} × ${b}`, p * 10, `${a * 10} is ${a} × 10, so ${p} × 10.`] : [`${fmt(p)} ÷ ${a}`, b, 'Division is the inverse of multiplication.'];
      return { type: 'input', prompt: `${a} × ${b} = ${fmt(p)}. Use this fact to find ${q}.`, answer: String(ans), steps: [`Fact: ${a} × ${b} = ${fmt(p)}.`, why, `${q} = ${fmt(ans)}`], visual: { type: 'function', input: `${a} × ${b} = ${fmt(p)}`, rule: k === 'half' ? 'inverse' : k === 2 ? '× 2' : '× 10', output: fmt(ans), summary: `${q} = ${fmt(ans)}` } };
    },
  ];

  GEN.ch8 = [
    () => { const d = ri(3, 9), q = ri(12, 99), n = d * q; return { type: 'input', prompt: `${n} ÷ ${d} = ?`, answer: String(q), steps: [`How many ${d}s fit into ${n}?`, `Chunk it: ${d} × ${Math.floor(q / 10) * 10} = ${d * Math.floor(q / 10) * 10}, leaving ${n - d * Math.floor(q / 10) * 10}.`, `${n - d * Math.floor(q / 10) * 10} ÷ ${d} = ${q % 10}.`, `Total: ${q}`], visual: { type: 'areagrid', colHeads: [String(Math.floor(q / 10) * 10), String(q % 10)], rowHeads: [String(d)], cells: [[String(d * Math.floor(q / 10) * 10), String(d * (q % 10))]], summary: `${n} ÷ ${d} = ${q}` } }; },
    () => {
      const d = ri(2, 9) * pick([10, 100]), q = ri(2, 12) * pick([1, 10]), n = d * q, z = String(d).length - 1;
      return { type: 'input', prompt: `${fmt(n)} ÷ ${fmt(d)} = ?`, answer: String(q),
        steps: [`Cross out the same number of zeros from both: ${z}.`, `${fmt(n / 10 ** z)} ÷ ${d / 10 ** z}`, `= ${q}`],
        visual: pv([String(n), String(n / 10 ** z)], `remove ${z} zero${z > 1 ? 's' : ''} from both`) };
    },
    () => {
      const d = ri(3, 12), q = ri(5, 30), r = ri(1, d - 1), n = d * q + r, item = pick(['sweets', 'stickers', 'marbles']);
      return { type: 'input', prompt: `${n} ${item} are shared equally between ${d} children. How many ${item} does each child get?`, answer: String(q), keyword: 'share → divide',
        steps: [`Keyword "shared equally" → divide.`, `${n} ÷ ${d} = ${q} remainder ${r}.`, `Each child gets ${q} (${r} left over).`],
        visual: { type: 'function', input: `${n} ÷ ${d}`, rule: 'share', output: `${q} r ${r}`, summary: `${d} × ${q} + ${r} = ${n}` } };
    },
    () => {
      const d = ri(3, 9), q = ri(11, 99), n = d * q;
      return { type: 'input', prompt: `□ ÷ ${d} = ${q}. What is □?`, answer: String(n),
        steps: ['Use the inverse: multiply.', `□ = ${q} × ${d}`, `□ = ${n}`],
        visual: { type: 'function', input: '□', rule: `÷ ${d}`, output: String(q), summary: `${q} × ${d} = ${n}` } };
    },
  ];

  GEN.ch10 = [
    () => GEN.ch2[1](),
    () => {
      const [fr, dec] = pick([['1/2', 0.5], ['1/4', 0.25], ['3/4', 0.75], ['1/5', 0.2], ['2/5', 0.4], ['3/5', 0.6], ['4/5', 0.8], ['1/10', 0.1], ['3/10', 0.3], ['7/10', 0.7], ['9/10', 0.9], ['7/100', 0.07], ['23/100', 0.23], ['1/8', 0.125], ['3/8', 0.375], ['9/20', 0.45], ['3/50', 0.06]]);
      const [a, b] = fr.split('/').map(Number), mult = b <= 100 && 100 % b === 0 ? 100 / b : 1000 / b, den = b <= 100 && 100 % b === 0 ? 100 : 1000;
      return { type: 'input', prompt: `Write ${fr} as a decimal.`, answer: String(dec),
        steps: [`Make the denominator 10, 100 or 1000.`, `${fr} = ${a * mult}/${den} (multiply top and bottom by ${mult}).`, `${a * mult}/${den} = ${dec}`],
        visual: pv([String(dec)], `${fr} = ${dec}`) };
    },
    () => {
      const p = pick([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.25, 0.75]), n = pick([20, 30, 40, 50, 60, 80, 120, 200, 240]), ans = rd(p * n);
      return { type: 'input', prompt: `What is ${p} of ${n}?`, answer: String(ans),
        steps: ['"of" means multiply.', `${p} of ${n} = ${p} × ${n}`, `${p} = ${Math.round(p * 100)}/100, so ${n} ÷ 100 × ${Math.round(p * 100)} = ${ans}`],
        visual: { type: 'areagrid', colHeads: [`${p} of ${n}`, 'rest'], rowHeads: [String(n)], cells: [[String(ans), String(rd(n - ans))]], summary: `${p} × ${n} = ${ans}` } };
    },
    () => {
      const base = ri(1, 9), vals = shuffle(uniq([base + ri(1, 9) / 10, base + ri(10, 99) / 100, base + ri(100, 999) / 1000, base + ri(1, 9) / 100]).map(Number)).slice(0, 4);
      const big = Math.random() < 0.5, ans = big ? Math.max(...vals) : Math.min(...vals);
      return { type: 'mcq', prompt: `Which is the ${big ? 'largest' : 'smallest'} number?`, answer: String(ans), options: opts(String(ans), vals.map(String)),
        steps: ['Write them with the same number of decimal places.', vals.map((v) => v.toFixed(3)).join(',  '), `Compare digit by digit from the left.`, `${big ? 'Largest' : 'Smallest'}: ${ans}`],
        visual: { type: 'numberline', min: base, max: base + 1, step: 0.1, points: vals.map((v) => ({ v, label: String(v), color: v === ans ? '#10B981' : '#94A3B8' })) } };
    },
    () => {
      const add = Math.random() < 0.5, a = rd(ri(10, 999) / 10, 1), b = rd(ri(10, 999) / 100, 2), [x, y] = add ? [a, b] : [Math.max(a, b), Math.min(a, b)], ans = rd(add ? x + y : x - y, 2);
      return { type: 'input', prompt: `${x} ${add ? '+' : '−'} ${y} = ?`, answer: String(ans),
        steps: ['Line up the decimal points.', `Fill gaps with zeros: ${x.toFixed(2)} ${add ? '+' : '−'} ${y.toFixed(2)}.`, `Answer: ${ans}`],
        visual: pv([x.toFixed(2), y.toFixed(2), ans.toFixed(2)], 'line up the points') };
    },
    () => {
      const mul = Math.random() < 0.5, a = rd(ri(2, 9) / 10 + ri(0, 9), 1), b = ri(2, 9);
      if (mul) { const ans = rd(a * b, 2); return { type: 'input', prompt: `${a} × ${b} = ?`, answer: String(ans), steps: [`Ignore the point: ${a * 10} × ${b} = ${a * 10 * b}.`, 'There is 1 decimal place in the question, so 1 in the answer.', `Answer: ${ans}`], visual: { type: 'function', input: `${a * 10} × ${b} = ${a * 10 * b}`, rule: '÷ 10', output: String(ans), summary: `${a} × ${b} = ${ans}` } }; }
      const q = rd(ri(11, 99) / 10, 1), n = rd(q * b, 1);
      return { type: 'input', prompt: `${n} ÷ ${b} = ?`, answer: String(q), steps: [`Think ${rd(n * 10)} ÷ ${b} = ${rd(q * 10)}.`, 'Put the decimal point back (÷ 10).', `Answer: ${q}`], visual: { type: 'function', input: `${n}`, rule: `÷ ${b}`, output: String(q), summary: `${b} × ${q} = ${n}` } };
    },
    () => {
      const a = rd(ri(11, 99) / 10, 1), b = rd(ri(11, 99) / 10, 1), s = rd(a + b, 1);
      return { type: 'input', prompt: `${a} + ${b} = ${s}. Use this fact to find ${s} − ${a}.`, answer: String(b), steps: ['Subtraction is the inverse of addition.', `${s} − ${a} = ${b}`], visual: { type: 'areagrid', colHeads: [String(a), String(b)], rowHeads: ['parts'], cells: [[String(a), String(b)]], summary: `whole = ${s}` } };
    },
    () => {
      const price = rd(ri(15, 95) / 10, 2), n = ri(3, 8), paid = Math.ceil(price * n / 10) * 10 + (price * n % 10 === 0 ? 10 : 0), ans = rd(paid - price * n, 2);
      return { type: 'input', prompt: `A notebook costs $${price.toFixed(2)}. Joury buys ${n} notebooks and pays with $${paid}. How much change does she get ($)?`, answer: String(ans), accept: [ans.toFixed(2)],
        steps: [`Cost: ${n} × ${price.toFixed(2)} = ${(price * n).toFixed(2)}.`, `Change: ${paid} − ${(price * n).toFixed(2)}.`, `= $${ans.toFixed(2)}`],
        visual: { type: 'areagrid', colHeads: ['cost', 'change'], rowHeads: [`$${paid}`], cells: [[(price * n).toFixed(2), ans.toFixed(2)]], summary: `$${paid} − $${(price * n).toFixed(2)} = $${ans.toFixed(2)}` } };
    },
  ];

  GEN.ch15 = [
    () => {
      const a = ri(2, 9), b = ri(1, 20), v = pick(['n', 'x', 'y', 'a']);
      return { type: 'mcq', prompt: `In the expression ${a}${v} + ${b}, which part is the constant?`, answer: String(b), options: opts(String(b), [v, `${a}${v}`, String(a)]),
        steps: ['A constant is a number that never changes.', `${v} is a variable — it can change.`, `The constant is ${b}.`],
        visual: { type: 'function', input: v, rule: `${a}${v} + ${b}`, output: '?', summary: `variable: ${v}   constant: ${b}` } };
    },
    () => {
      const n = ri(2, 12), t = pick([
        [`${n} more than x`, `x + ${n}`, [`${n}x`, `x − ${n}`, `${n} − x`]],
        [`${n} less than x`, `x − ${n}`, [`${n} − x`, `x + ${n}`, `${n}x`]],
        [`x multiplied by ${n}`, `${n}x`, [`x + ${n}`, `x${n}${n}`, `x ÷ ${n}`]],
        [`x divided by ${n}`, `x ÷ ${n}`, [`${n} ÷ x`, `${n}x`, `x − ${n}`]],
        [`double x, then add ${n}`, `2x + ${n}`, [`2(x + ${n})`, `x + 2 + ${n}`, `${n}x + 2`]],
      ]);
      t[2] = t[2].filter((s) => s !== t[1]);
      return { type: 'mcq', prompt: `Write as an expression: "${t[0]}"`, answer: t[1], options: opts(t[1], t[2]),
        steps: ['Find the operation word (more, less, multiplied, divided).', `"${t[0]}" → ${t[1]}`, 'Remember: "less than" switches the order!'],
        visual: { type: 'function', input: 'x', rule: t[0], output: t[1], summary: t[1] } };
    },
    () => {
      const a = ri(2, 9), b = ri(1, 15), x = ri(2, 12), sub = Math.random() < 0.4, val = sub ? a * x - b : a * x + b;
      return { type: 'input', prompt: `If n = ${x}, what is ${a}n ${sub ? '−' : '+'} ${b}?`, answer: String(val),
        steps: [`${a}n means ${a} × n.`, `Replace n with ${x}: ${a} × ${x} = ${a * x}.`, `${a * x} ${sub ? '−' : '+'} ${b} = ${val}`],
        visual: { type: 'function', input: `n = ${x}`, rule: `${a}n ${sub ? '−' : '+'} ${b}`, output: String(val), summary: `${a} × ${x} ${sub ? '−' : '+'} ${b} = ${val}` } };
    },
  ];

  GEN.ch16 = [
    () => {
      const s = ri(1, 20), d = pick([2, 3, 4, 5, 6, 7, 9, 10, 25]), dec = Math.random() < 0.3, seq = Array.from({ length: 5 }, (_, i) => dec ? s + 60 - i * d : s + i * d), nxt = dec ? s + 60 - 5 * d : s + 5 * d;
      return { type: 'input', prompt: `What is the next term? ${seq.join(', ')}, …`, answer: String(nxt),
        steps: ['A sequence is a list of numbers that follows a rule.', `Find the gap: ${seq[1]} − ${seq[0]} = ${seq[1] - seq[0]}.`, `Next term: ${seq[4]} ${dec ? '−' : '+'} ${d} = ${nxt}`],
        visual: { type: 'numberline', min: Math.min(...seq, nxt), max: Math.max(...seq, nxt), step: d, points: [...seq.map((v) => ({ v, label: String(v), color: '#4F46E5' })), { v: nxt, label: '?', color: '#10B981' }], jumps: seq.map((v, i) => ({ from: v, to: i < 4 ? seq[i + 1] : nxt, label: `${dec ? '−' : '+'}${d}` })) } };
    },
    () => {
      const s = ri(1, 15), d = ri(2, 9), seq = Array.from({ length: 5 }, (_, i) => s + i * d), ans = `Add ${d}`;
      return { type: 'mcq', prompt: `What is the term-to-term rule? ${seq.join(', ')}, …`, answer: ans, options: opts(ans, [`Add ${d + 1}`, `Multiply by ${d}`, `Add ${s}`]),
        steps: ['Look at how you get from one term to the next.', `${seq[0]} → ${seq[1]} → ${seq[2]}: each time +${d}.`, `Rule: ${ans.toLowerCase()}.`],
        visual: { type: 'numberline', min: seq[0], max: seq[4], step: d, points: seq.map((v) => ({ v, label: String(v), color: '#4F46E5' })), jumps: seq.slice(0, 4).map((v, i) => ({ from: v, to: seq[i + 1], label: `+${d}` })) } };
    },
    () => {
      const a = ri(2, 9), b = ri(-3, 9), pos = pick([10, 12, 20, 50, 100]), ans = a * pos + b, rule = `${a}n${b ? (b > 0 ? ' + ' + b : ' − ' + -b) : ''}`;
      return { type: 'input', prompt: `The position-to-term rule is ${rule}. What is the ${pos}th term?`, answer: String(ans),
        steps: [`n is the position, so n = ${pos}.`, `${a} × ${pos} = ${a * pos}.`, `${a * pos}${b ? (b > 0 ? ' + ' + b : ' − ' + -b) : ''} = ${ans}`],
        visual: { type: 'function', input: `n = ${pos}`, rule, output: String(ans), summary: `term ${pos} = ${ans}` } };
    },
    () => {
      const s = ri(2, 30), d = ri(3, 12), seq = Array.from({ length: 4 }, (_, i) => s + i * d), k = ri(6, 10), ans = s + (k - 1) * d;
      return { type: 'input', prompt: `The sequence starts ${seq.join(', ')}, … What is the ${k}th term?`, answer: String(ans),
        steps: [`Term-to-term rule: +${d}.`, `From term 1 to term ${k} is ${k - 1} jumps of ${d}.`, `${s} + ${k - 1} × ${d} = ${ans}`],
        visual: { type: 'numberline', min: s, max: ans, step: d, points: [{ v: s, label: `T1 = ${s}`, color: '#4F46E5' }, { v: ans, label: `T${k}`, color: '#10B981' }], jumps: Array.from({ length: k - 1 }, (_, i) => ({ from: s + i * d, to: s + (i + 1) * d, label: '' })) } };
    },
    () => {
      const m = ri(2, 9), c = ri(1, 15), x = ri(2, 12), out = m * x + c, rev = Math.random() < 0.5;
      return { type: 'input', prompt: rev ? `A function machine does × ${m} then + ${c}. The output is ${out}. What was the input?` : `A function machine does × ${m} then + ${c}. The input is ${x}. What is the output?`, answer: String(rev ? x : out),
        steps: rev ? ['Work backwards using the inverse operations.', `${out} − ${c} = ${out - c}`, `${out - c} ÷ ${m} = ${x}`] : [`${x} × ${m} = ${m * x}`, `${m * x} + ${c} = ${out}`],
        visual: { type: 'function', input: rev ? '?' : String(x), rule: `× ${m}, + ${c}`, output: rev ? String(out) : '?', summary: rev ? `(${out} − ${c}) ÷ ${m} = ${x}` : `${x} × ${m} + ${c} = ${out}` } };
    },
  ];

  const POLY = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' };
  const QUADS = {
    square: ['4 equal sides', '4 right angles', '2 pairs of parallel sides', 'diagonals equal & perpendicular'],
    rectangle: ['opposite sides equal', '4 right angles', '2 pairs of parallel sides', 'diagonals equal'],
    rhombus: ['4 equal sides', 'opposite angles equal', '2 pairs of parallel sides', 'diagonals perpendicular'],
    parallelogram: ['opposite sides equal', 'opposite angles equal', '2 pairs of parallel sides', 'no right angles'],
    trapezium: ['exactly 1 pair of parallel sides'],
    kite: ['2 pairs of equal adjacent sides', '1 pair of equal opposite angles', 'diagonals perpendicular', 'no parallel sides'],
  };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  GEN.ch22 = [
    () => {
      const n = ri(3, 10), poly = Math.random() < 0.5;
      if (poly) return { type: 'mcq', prompt: 'Which of these shapes is a polygon?', answer: 'Hexagon', options: shuffle(['Hexagon', 'Circle', 'Semicircle', 'Oval']),
        steps: ['A polygon is a closed 2-D shape with only straight sides.', 'Circles, semicircles and ovals have curved edges.', 'A hexagon has 6 straight sides → polygon.'], visual: { type: 'polygon', sides: 6, label: 'hexagon — 6 straight sides' } };
      return { type: 'input', prompt: `How many sides does a ${POLY[n]} have?`, answer: String(n), steps: [`${cap(POLY[n])}: ${n} sides, ${n} vertices.`], visual: { type: 'polygon', sides: n, label: `${POLY[n]} — ${n} sides` } };
    },
    () => {
      const n = ri(5, 10), names = Object.values(POLY).slice(2);
      return { type: 'mcq', prompt: `A polygon has ${n} sides. What is it called?`, answer: cap(POLY[n]), options: opts(cap(POLY[n]), shuffle(names.filter((x) => x !== POLY[n])).slice(0, 3).map(cap)),
        steps: ['Count the sides.', 'penta = 5, hexa = 6, hepta = 7, octa = 8, nona = 9, deca = 10', `${n} sides → ${POLY[n]}.`], visual: { type: 'polygon', sides: n, label: `${n} sides = ${POLY[n]}` } };
    },
    () => {
      const shape = pick(Object.keys(QUADS)), props = QUADS[shape], clue = props.slice(0, shape === 'trapezium' ? 1 : 2).join(' and ');
      return { type: 'mcq', prompt: `I am a quadrilateral with ${clue}. What am I?`, answer: cap(shape), options: opts(cap(shape), shuffle(Object.keys(QUADS).filter((s) => s !== shape)).slice(0, 3).map(cap)),
        steps: ['Check each property against the clues.', ...props.slice(0, 3).map((p) => `${cap(shape)}: ${p} ✓`)], visual: { type: 'quadrilateral', shape, props } };
    },
    () => {
      const a = ri(60, 130), b = ri(50, 130), c = ri(50, Math.min(130, 360 - a - b - 40)), d = 360 - a - b - c;
      if (d < 30 || d > 200) return GEN.ch22[3]();
      return { type: 'input', prompt: `Three angles of a quadrilateral are ${a}°, ${b}°, and ${c}°. What is the fourth angle (°)?`, answer: String(d),
        steps: ['Angles in a quadrilateral add up to 360°.', `${a} + ${b} + ${c} = ${a + b + c}`, `360 − ${a + b + c} = ${d}°`],
        visual: { type: 'quadrilateral', shape: 'trapezium', props: [`${a}° + ${b}° + ${c}° + ? = 360°`, `? = ${d}°`], angles: [a, b, c, '?'] } };
    },
  ];

  GEN.ch23 = [
    () => {
      const parts = { Radius: 'centre to the edge', Diameter: 'edge to edge through the centre', Chord: 'edge to edge, NOT through the centre', Circumference: 'the distance all the way around', Centre: 'the middle point' };
      const k = pick(Object.keys(parts));
      return { type: 'mcq', prompt: `Which part of a circle is ${parts[k]}?`, answer: k, options: opts(k, shuffle(Object.keys(parts).filter((x) => x !== k)).slice(0, 3)),
        steps: Object.entries(parts).slice(0, 4).map(([n, d]) => `${n}: ${d}`), visual: { type: 'circle', r: 5, show: k.toLowerCase() } };
    },
    () => {
      const r = ri(2, 25) * pick([1, 1, 0.5]), t = ri(0, 2);
      if (t === 0) return { type: 'input', prompt: `A circle has a radius of ${r} cm. What is its diameter (cm)?`, answer: String(r * 2), steps: ['The diameter is 2 radii end to end.', `d = 2 × r = 2 × ${r}`, `d = ${r * 2} cm`], visual: { type: 'circle', r, show: 'diameter' } };
      if (t === 1) return { type: 'input', prompt: `A circle has a diameter of ${r * 2} cm. What is its radius (cm)?`, answer: String(r), steps: ['The radius is half the diameter.', `r = ${r * 2} ÷ 2`, `r = ${r} cm`], visual: { type: 'circle', r, show: 'radius' } };
      return { type: 'input', prompt: `Joury wants to draw a circle with a diameter of ${r * 2} cm. How wide should she open her compass (cm)?`, answer: String(r), steps: ['The compass width is the radius.', `radius = diameter ÷ 2 = ${r * 2} ÷ 2`, `Open the compass to ${r} cm.`], visual: { type: 'circle', r, show: 'radius' } };
    },
  ];

  function dataSet(n = ri(5, 7), lo = 1, hi = 20) { return Array.from({ length: n }, () => ri(lo, hi)); }
  GEN.ch27 = [
    () => {
      let v = dataSet(ri(4, 6), 2, 20); const s = v.reduce((a, b) => a + b, 0), r = s % v.length; v[0] += r ? v.length - r : 0;
      const sum = v.reduce((a, b) => a + b, 0), m = sum / v.length;
      return { type: 'input', prompt: `Find the mean of: ${v.join(', ')}`, answer: String(m), steps: ['Mean = total ÷ how many.', `Total: ${v.join(' + ')} = ${sum}`, `${sum} ÷ ${v.length} = ${m}`], visual: { type: 'averages', values: v, mode: 'mean', result: m } };
    },
    () => {
      const v = dataSet(pick([5, 7, 6])), s = [...v].sort((a, b) => a - b), n = s.length, med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
      return { type: 'input', prompt: `Find the median of: ${v.join(', ')}`, answer: String(med), steps: ['Sort the numbers first!', s.join(', '), n % 2 ? `The middle number is ${med}.` : `Two middle numbers: ${s[n / 2 - 1]} and ${s[n / 2]}. Halfway = ${med}.`], visual: { type: 'averages', values: s, mode: 'median', result: med } };
    },
    () => {
      const m = ri(2, 15); let v = shuffle([m, m, m, ...uniq(dataSet(5)).map(Number).filter((x) => x !== m).slice(0, 4)]);
      return { type: 'input', prompt: `Find the mode of: ${v.join(', ')}`, answer: String(m), steps: ['Mode = the most common value.', `${m} appears 3 times.`, `Mode = ${m}`], visual: { type: 'averages', values: [...v].sort((a, b) => a - b), mode: 'mode', result: m } };
    },
    () => {
      const v = dataSet(6, 1, 50), mx = Math.max(...v), mn = Math.min(...v);
      return { type: 'input', prompt: `Find the range of: ${v.join(', ')}`, answer: String(mx - mn), steps: ['Range = largest − smallest.', `Largest ${mx}, smallest ${mn}.`, `${mx} − ${mn} = ${mx - mn}`], visual: { type: 'averages', values: v, mode: 'range', result: mx - mn } };
    },
    () => {
      const n = ri(4, 5), m = ri(5, 15), v = Array.from({ length: n - 1 }, () => ri(m - 4, m + 4)), miss = m * n - v.reduce((a, b) => a + b, 0);
      if (miss < 1) return GEN.ch27[4]();
      return { type: 'input', prompt: `The mean of ${n} numbers is ${m}. Four of them are ${v.join(', ')}${n === 5 ? '' : ''}. What is the missing number?`.replace('Four', n - 1 === 4 ? 'Four' : 'Three'), answer: String(miss),
        steps: [`Total of all ${n} = mean × count = ${m} × ${n} = ${m * n}.`, `Total of the known numbers = ${v.reduce((a, b) => a + b, 0)}.`, `Missing = ${m * n} − ${v.reduce((a, b) => a + b, 0)} = ${miss}`], visual: { type: 'averages', values: [...v, miss], mode: 'mean', result: m } };
    },
  ];

  const CURRICULA = { 'math:6': CHAPTERS.map((c) => Object.assign(c, { subject: 'math', grade: 6 })) };
  const CH_MAP = new Map(CHAPTERS.map((c) => [c.id, c]));
  function registerCurriculum(subject, grade, list, merge = false) {
    const key = `${subject}:${grade}`;
    const norm = (list || []).map((c, idx) => ({
      id: String(c.id || c.chapter_id),
      num: Number(c.num) || idx + 1,
      term: Number(c.term) || 1,
      icon: c.icon || '📘',
      title: String(c.title || ''),
      lessons: Array.isArray(c.lessons) ? c.lessons.map(String) : [],
      subject,
      grade: Number(grade) || 6,
    })).filter((c) => c.id && c.title);
    if (merge && CURRICULA[key]) {
      const existing = new Map(CURRICULA[key].map((c) => [c.id, c]));
      norm.forEach((c) => existing.set(c.id, c));
      CURRICULA[key] = [...existing.values()].sort((a, b) => a.num - b.num);
    } else {
      CURRICULA[key] = norm;
    }
    CURRICULA[key].forEach((c) => CH_MAP.set(c.id, c));
    return CURRICULA[key];
  }
  const findChapter = (id) => CH_MAP.get(id) || CHAPTERS.find((c) => c.id === id) || null;
  const chaptersFor = (subject = 'math', grade = 6) => CURRICULA[`${subject}:${grade}`] || [];
  const allChapters = () => [...CH_MAP.values()];
  function defaultTargetSec(q) {
    const t = Number(q && q.target_time_sec);
    if (t >= 5 && t <= 900) return Math.round(t);
    const d = Number(q && q.difficulty) || 2;
    return d === 1 ? 30 : d === 3 ? 75 : 45;
  }
  function speedScore(timeMs, targetMs) {
    const t = Math.max(1000, Math.min(Number(timeMs) || 45000, 600000));
    const tgt = Math.max(5000, Number(targetMs) || 45000);
    return t <= tgt ? 100 : Math.max(10, Math.round((100 * tgt) / t));
  }

  function generate(chId, lessonIdx) {
    const g = GEN[chId]; if (!g) return null;
    const avail = g.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
    if (!avail.length) return null;
    const li = lessonIdx == null ? pick(avail) : lessonIdx;
    if (!g[li]) return null;
    const chObj = findChapter(chId);
    for (let tries = 0; tries < 5; tries++) {
      try {
        const q = g[li]();
        q.chapter = chId; q.lesson = li;
        q.subject = q.subject || (chObj && chObj.subject) || 'math';
        q.grade = q.grade || (chObj && chObj.grade) || 6;
        q.difficulty = q.difficulty || (q.steps && q.steps.length >= 4 ? 3 : q.type === 'mcq' ? 1 : 2);
        q.target_time_sec = defaultTargetSec(q);
        q.id = `${chId}-${li}-${Date.now().toString(36)}${ri(0, 999)}`;
        return q;
      } catch (e) { console.warn('gen fail', chId, li, e); }
    }
    return null;
  }

  // ---------- answer checker ----------
  function normalizeAnswer(s) {
    return String(s ?? '').trim().toLowerCase().replace(/[−–]/g, '-').replace(/[,\s$£€°]|cm|degrees?/g, '').replace(/^\+/, '');
  }
  const asNum = (s) => (/^-?\d*\.?\d+$/.test(s) ? parseFloat(s) : null);
  const asFrac = (s) => { const m = /^(-?\d+)\/(\d+)$/.exec(s); return m && +m[2] ? +m[1] / +m[2] : null; };
  function checkAnswer(user, q) {
    const u = normalizeAnswer(user); if (!u) return false;
    return [q.answer, ...(q.accept || [])].some((a) => {
      const c = normalizeAnswer(a);
      if (u === c) return true;
      const un = asNum(u), cn = asNum(c);
      if (un != null && cn != null) return Math.abs(un - cn) < 1e-9;
      const cf = asFrac(c); if (cf != null) { const uf = asFrac(u) ?? un; return uf != null && Math.abs(uf - cf) < 1e-9; }
      return u.replace(/[×*]/g, 'x') === c.replace(/[×*]/g, 'x');
    });
  }

  // ---------- SVG visual engine ----------
  const C = { ink: '#1E293B', mute: '#64748B', line: '#CBD5E1', pri: '#4F46E5', ok: '#10B981', amb: '#F59E0B', rose: '#F43F5E', soft: '#EEF2FF' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;height:auto;display:block;margin:auto;font-family:Inter,system-ui,sans-serif" role="img">${body}</svg>`;
  const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.size || 14}" font-weight="${o.w || 500}" fill="${o.fill || C.ink}">${esc(s)}</text>`;

  const R = {};
  R.numberline = (v) => {
    const W = 600, H = 150, pad = 40, y = 95, span = v.max - v.min || 1, X = (n) => pad + ((n - v.min) / span) * (W - 2 * pad);
    let b = `<line x1="${pad - 10}" y1="${y}" x2="${W - pad + 10}" y2="${y}" stroke="${C.ink}" stroke-width="2"/>`;
    const step = v.step || span / 10, nt = Math.round(span / step), every = Math.ceil(nt / 12);
    for (let i = 0; i <= nt; i++) { const n = rd(v.min + i * step, 6); b += `<line x1="${X(n)}" y1="${y - 6}" x2="${X(n)}" y2="${y + 6}" stroke="${C.ink}"/>`; if (i % every === 0) b += txt(X(n), y + 24, fmt(n), { size: 12, fill: C.mute }); }
    if (v.mid != null) b += `<line x1="${X(v.mid)}" y1="${y - 40}" x2="${X(v.mid)}" y2="${y + 8}" stroke="${C.amb}" stroke-dasharray="4 4" stroke-width="2"/>` + txt(X(v.mid), y + 42, 'halfway', { size: 11, fill: C.amb, w: 700 });
    (v.jumps || []).forEach((j) => { const x1 = X(j.from), x2 = X(j.to), mx = (x1 + x2) / 2, hgt = Math.min(45, Math.abs(x2 - x1) / 2 + 10); b += `<path d="M${x1} ${y - 4} Q${mx} ${y - hgt * 1.6} ${x2} ${y - 4}" fill="none" stroke="${C.pri}" stroke-width="2"/>`; if (j.label) b += txt(mx, y - hgt * 0.8 - 6, j.label, { size: 12, fill: C.pri, w: 700 }); });
    (v.points || []).forEach((p, i) => { b += `<circle cx="${X(p.v)}" cy="${y}" r="7" fill="${p.color || C.pri}" stroke="#fff" stroke-width="2"/>`; if (!v.jumps) b += txt(X(p.v), y - 16 - (i % 2) * 16, p.label, { size: 13, fill: p.color || C.pri, w: 700 }); else if (p.label === '?' || i === v.points.length - 1) b += txt(X(p.v), y + 44, p.label, { size: 13, fill: p.color, w: 700 }); });
    return svg(W, H, b);
  };
  R.placevalue = (v) => {
    const cw = Math.min(56, 560 / v.cols.length), W = cw * v.cols.length + 20, rh = 40, H = 50 + v.rows.length * rh + (v.badge ? 46 : 10);
    let b = '';
    v.cols.forEach((c, i) => { const x = 10 + i * cw, hl = c === v.highlight; b += `<rect x="${x}" y="10" width="${cw - 4}" height="32" rx="6" fill="${c === '•' ? 'none' : hl ? C.amb : c === c.toLowerCase() ? '#D1FAE5' : C.soft}"/>` + txt(x + cw / 2 - 2, 31, c, { size: 13, w: 700, fill: hl ? '#fff' : C.ink }); });
    v.rows.forEach((r, ri_) => r.forEach((d, i) => { const x = 10 + i * cw, y = 50 + ri_ * rh, hl = v.cols[i] === v.highlight; if (v.cols[i] !== '•') b += `<rect x="${x}" y="${y}" width="${cw - 4}" height="${rh - 6}" rx="6" fill="${hl ? '#FEF3C7' : '#fff'}" stroke="${C.line}"/>`; b += txt(x + cw / 2 - 2, y + 24, d, { size: v.cols[i] === '•' ? 22 : 18, w: 700, fill: ri_ === v.rows.length - 1 && v.rows.length > 1 ? C.ok : C.ink }); }));
    if (v.badge) b += `<rect x="${W / 2 - 150}" y="${H - 40}" width="300" height="30" rx="15" fill="${C.pri}"/>` + txt(W / 2, H - 20, v.badge, { size: 13, w: 700, fill: '#fff' });
    return svg(Math.max(W, 320), H, b);
  };
  R.areagrid = (v) => {
    const nc = v.colHeads.length, nr = v.rowHeads.length, cw = Math.min(140, 480 / nc), rh = 50, lw = 80, W = lw + cw * nc + 20, H = 50 + nr * rh + 50;
    let b = '';
    v.colHeads.forEach((h, i) => (b += txt(lw + i * cw + cw / 2, 32, h, { w: 700, fill: C.pri })));
    v.rowHeads.forEach((h, j) => { b += txt(lw / 2, 50 + j * rh + rh / 2 + 5, h, { w: 700, fill: C.pri }); v.cells[j].forEach((c, i) => (b += `<rect x="${lw + i * cw}" y="${45 + j * rh}" width="${cw - 4}" height="${rh - 4}" rx="8" fill="${[C.soft, '#D1FAE5', '#FEF3C7', '#FCE7F3'][(i + j) % 4]}" stroke="${C.line}"/>` + txt(lw + i * cw + cw / 2 - 2, 45 + j * rh + rh / 2 + 3, c, { size: 15, w: 700 }))); });
    if (v.summary) b += `<rect x="10" y="${H - 42}" width="${W - 20}" height="34" rx="17" fill="${C.ok}"/>` + txt(W / 2, H - 20, v.summary, { size: 14, w: 700, fill: '#fff' });
    return svg(Math.max(W, 320), H, b);
  };
  R.venn = (v) => {
    const W = 560, H = 270, list = (arr, x, y) => arr.slice(0, 8).map((n, i) => txt(x, y + i * 18 - (Math.min(arr.length, 8) - 1) * 9, n, { size: 14, w: 600 })).join('');
    return svg(W, H, `<circle cx="200" cy="140" r="115" fill="${C.pri}" fill-opacity=".12" stroke="${C.pri}" stroke-width="2"/><circle cx="360" cy="140" r="115" fill="${C.ok}" fill-opacity=".12" stroke="${C.ok}" stroke-width="2"/>` +
      txt(170, 18, v.leftLabel, { w: 700, fill: C.pri }) + txt(390, 18, v.rightLabel, { w: 700, fill: C.ok }) + list(v.left, 140, 145) + list(v.right, 420, 145) + `<rect x="250" y="${140 - 12 - Math.min(v.both.length, 8) * 9}" width="60" height="${Math.min(v.both.length, 8) * 18 + 10}" rx="8" fill="${C.amb}" fill-opacity=".25"/>` + list(v.both, 280, 145));
  };
  R.function = (v) => {
    const W = 600, H = 170, box = (x, w, label, val, fill) => `<rect x="${x}" y="40" width="${w}" height="64" rx="12" fill="${fill}" stroke="${C.line}"/>` + txt(x + w / 2, 30, label, { size: 12, fill: C.mute, w: 600 }) + txt(x + w / 2, 79, val, { size: val.length > 16 ? 12 : 16, w: 700 });
    const arr = (x) => `<path d="M${x} 72 l26 0 m-8 -7 l8 7 l-8 7" stroke="${C.ink}" stroke-width="2.5" fill="none"/>`;
    return svg(W, H, box(10, 150, 'INPUT', v.input, C.soft) + arr(166) + box(200, 200, 'RULE', v.rule, '#FEF3C7') + arr(406) + box(440, 150, 'OUTPUT', v.output, '#D1FAE5') + (v.summary ? `<rect x="60" y="122" width="480" height="34" rx="17" fill="${C.pri}"/>` + txt(300, 144, v.summary, { w: 700, fill: '#fff', size: 14 }) : ''));
  };
  R.polygon = (v) => {
    const n = v.sides, cx = 150, cy = 120, r = 90, pts = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    return svg(300, 250, `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${C.soft}" stroke="${C.pri}" stroke-width="3"/>` + pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${C.amb}"/>`).join('') + txt(150, 240, v.label, { w: 700, fill: C.pri }));
  };
  R.quadrilateral = (v) => {
    const P = { square: '40,40 160,40 160,160 40,160', rectangle: '20,60 200,60 200,150 20,150', rhombus: '110,20 190,100 110,180 30,100', parallelogram: '60,50 210,50 160,160 10,160', trapezium: '70,50 160,50 210,160 20,160', kite: '110,20 170,80 110,190 50,80' }[v.shape] || '40,40 160,40 160,160 40,160';
    const pts = P.split(' ').map((p) => p.split(',').map(Number));
    let b = `<polygon points="${P}" fill="${C.soft}" stroke="${C.pri}" stroke-width="3"/>` + txt(115, 225, cap(v.shape), { w: 700, fill: C.pri, size: 16 });
    if (v.angles) pts.forEach((p, i) => (b += txt(p[0] + (p[0] < 110 ? 22 : -22), p[1] + (p[1] < 100 ? 22 : -10), v.angles[i] + (v.angles[i] === '?' ? '' : '°'), { size: 13, w: 700, fill: v.angles[i] === '?' ? C.rose : C.ink })));
    (v.props || []).forEach((p, i) => (b += `<circle cx="262" cy="${40 + i * 36}" r="10" fill="${C.ok}"/>` + txt(262, 45 + i * 36, '✓', { size: 12, fill: '#fff', w: 700 }) + txt(282, 45 + i * 36, p, { a: 'start', size: 13 })));
    return svg(560, 240, b);
  };
  R.circle = (v) => {
    const cx = 150, cy = 130, r = 100, s = v.show || 'radius';
    let b = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.soft}" stroke="${s === 'circumference' ? C.rose : C.pri}" stroke-width="${s === 'circumference' ? 6 : 3}"/><circle cx="${cx}" cy="${cy}" r="5" fill="${C.ink}"/>`;
    if (s === 'radius' || s === 'centre') b += `<line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${C.amb}" stroke-width="4"/>` + txt(cx + r / 2, cy - 10, `r = ${v.r ?? ''}`, { w: 700, fill: C.amb });
    if (s === 'diameter') b += `<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${C.ok}" stroke-width="4"/>` + txt(cx, cy - 12, `d = ${v.r != null ? v.r * 2 : ''}`, { w: 700, fill: C.ok });
    if (s === 'chord') b += `<line x1="${cx - 80}" y1="${cy - 60}" x2="${cx + 90}" y2="${cy - 44}" stroke="${C.rose}" stroke-width="4"/>` + txt(cx, cy - 64, 'chord', { w: 700, fill: C.rose });
    if (s === 'centre') b += txt(cx, cy + 22, 'centre', { w: 700 });
    const card = (y, t, sub, col) => `<rect x="290" y="${y}" width="200" height="58" rx="12" fill="#fff" stroke="${col}" stroke-width="2"/>` + txt(390, y + 25, t, { w: 700, fill: col }) + txt(390, y + 45, sub, { size: 12, fill: C.mute });
    return svg(500, 260, b + card(40, 'radius r', 'centre → edge', C.amb) + card(110, 'diameter d = 2r', 'edge → edge via centre', C.ok) + card(180, 'r = d ÷ 2', 'compass width = r', C.pri));
  };
  R.averages = (v) => {
    const vals = v.values, W = 560, H = 230, mx = Math.max(...vals, 1), bw = Math.min(60, 480 / vals.length), x0 = (W - bw * vals.length) / 2, mxV = Math.max(...vals), mnV = Math.min(...vals);
    const cnt = {}; vals.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1));
    let b = '';
    vals.forEach((x, i) => {
      const h = (x / mx) * 140, X = x0 + i * bw; let col = '#C7D2FE';
      if (v.mode === 'median' && (i === (vals.length - 1) / 2 || (vals.length % 2 === 0 && (i === vals.length / 2 || i === vals.length / 2 - 1)))) col = C.ok;
      if (v.mode === 'range' && (x === mxV || x === mnV)) col = x === mxV ? C.rose : C.amb;
      if (v.mode === 'mode' && x === v.result) col = C.ok;
      b += `<rect x="${X + 4}" y="${170 - h}" width="${bw - 8}" height="${h}" rx="6" fill="${col}"/>` + txt(X + bw / 2, 165 - h, x, { size: 13, w: 700 });
    });
    b += `<line x1="${x0 - 10}" y1="170" x2="${x0 + bw * vals.length + 10}" y2="170" stroke="${C.ink}" stroke-width="2"/>`;
    if (v.mode === 'mean') { const y = 170 - (v.result / mx) * 140; b += `<line x1="${x0 - 10}" y1="${y}" x2="${x0 + bw * vals.length + 10}" y2="${y}" stroke="${C.ok}" stroke-width="3" stroke-dasharray="8 5"/>`; }
    const lab = { mean: `Mean = total ÷ count = ${fmt(v.result)}`, median: `Median = middle of sorted list = ${fmt(v.result)}`, mode: `Mode = most common = ${v.result}`, range: `Range = ${mxV} − ${mnV} = ${v.result}` }[v.mode];
    return svg(W, H, b + `<rect x="80" y="186" width="400" height="34" rx="17" fill="${C.pri}"/>` + txt(280, 208, lab, { w: 700, fill: '#fff' }));
  };
  function renderVisualSVG(v) { try { return v && R[v.type] ? R[v.type](v) : ''; } catch (e) { console.warn('visual fail', e); return ''; } }

  // Chapter progress = average lesson progress across ALL practisable lessons.
  // A lesson is complete after LESSON_TARGET correct first-try answers. Accuracy is reported separately.
  const LESSON_TARGET = 10;
  // how many DIFFERENT questions a lesson can produce (random generators → many; small fixed banks → few). Cached.
  const poolCache = {};
  function lessonPool(chId, i) {
    const k = chId + '|' + i; if (poolCache[k] != null) return poolCache[k];
    const f = GEN[chId] && GEN[chId][i]; if (!f) return (poolCache[k] = 0);
    const seen = new Set(); for (let t = 0; t < 60 && seen.size < LESSON_TARGET; t++) { try { const q = f(); if (q && q.prompt) seen.add(q.prompt + "|" + q.answer + "|" + (q.options || []).slice().sort().join(",")); } catch (e) { break; } }
    return (poolCache[k] = seen.size);
  }
  function chapterProgress(chId, lessonStats, extraLessons) {
    const ch = findChapter(chId); if (!ch) return null;
    const st = lessonStats || {}, extra = extraLessons || [];
    const lessons = ch.lessons.map((name, i) => {
      const s = st[i] || { a: 0, c: 0 }, available = !!(GEN[chId] && GEN[chId][i]) || extra.includes(i) || s.a > 0;
      const target = Math.max(1, Math.min(LESSON_TARGET, lessonPool(chId, i) + extra.filter((x) => x === i).length || LESSON_TARGET));
      return { i, name, available, target, a: s.a, c: s.c, done: Math.min(s.c, target), progress: Math.round((100 * Math.min(s.c, target)) / target), accuracy: s.a ? Math.round((100 * s.c) / s.a) : null };
    });
    const av = lessons.filter((l) => l.available), a = av.reduce((n, l) => n + l.a, 0), c = av.reduce((n, l) => n + l.c, 0);
    return { lessons, available: av.length, progress: av.length ? Math.round(av.reduce((n, l) => n + l.progress, 0) / av.length) : 0, accuracy: a ? Math.round((100 * c) / a) : null, attempts: a, completeLessons: av.filter((l) => l.progress >= 100).length };
  }

  function subjectReady(subject, grade, customQs) {
    const chs = chaptersFor(subject, grade);
    if (!chs.length) return false;
    const cq = customQs || [];
    return chs.some((c) => !!(GEN[c.id] && GEN[c.id].some(Boolean)) || cq.some((q) => q.chapter === c.id));
  }

  window.MathStudioData = { CHAPTERS, CURRICULA, registerCurriculum, findChapter, chaptersFor, allChapters, subjectReady, defaultTargetSec, speedScore, LESSON_TARGET, chapterProgress, KEYWORDS, GEN, R, generate, normalizeAnswer, checkAnswer, renderVisualSVG, hasGenerator: (id) => !!(GEN[id] && GEN[id].some(Boolean)), hasLesson: (id, i) => !!(GEN[id] && GEN[id][i]), fmt,
    _h: { ri, pick, shuffle, rd, fmt, uniq, opts, near, gcd, lcm, factors, isPrime, pv, svg, txt, esc, C, cap } };
})();
