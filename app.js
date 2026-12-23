{
const C = Calc, { CROPS, USES, SYS, SOILS, CLIM } = C, $ = i => document.getElementById(i), KEY = 'agri-plan-v1';
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const f = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('th-TH-u-nu-latn', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rai = a => { const w = Math.round(a / 4); return `${f(Math.floor(w / 400))}-${Math.floor(w % 400 / 100)}-${w % 100}` };
const hm = h => { const m = Math.round(h * 60); return m < 60 ? `${m} นาที` : `${Math.floor(m / 60)} ชม.${m % 60 ? ` ${m % 60} นาที` : ''}` };
// ราคาตั้งต้น (บาท) เป็นตัวอย่าง แก้ได้ในหน้า "วัสดุและงบ"
const PRICE = { drip: 2, mini: 18, spr: 120, 'PE 16 มม.': 5, 'PE 20 มม.': 8, 'PE 25 มม.': 13, 'PE 32 มม.': 21, 'PVC ¾"': 48, 'PVC 1"': 72, 'PVC 1¼"': 96, 'PVC 1½"': 124, 'PVC 2"': 188, 'PVC 2½"': 288, 'PVC 3"': 392, 'PVC 4"': 620, 'PVC 5"': 920, 'PVC 6"': 1280, valve: 650, filter: 4500, pump: 6000, f46: 900, f18: 1400, f046: 1200, f60: 950, f15: 1100, f16: 950, f8: 1300, f13: 1300 };

const sysDef = (k, z) => { const s = SYS[k]; return { sys: k, q: s.q, h: s.h, ea: s.ea, se: s.se || Math.max(z.ps, 3), sl: s.sl || (k === 'mini' ? Math.max(z.rs, 3) : z.rs) } };
const cropDef = k => { const c = CROPS[k], z = { crop: k, rs: c.rs, ps: c.ps, kc: c.kc, cov: c.cov, root: c.root, p: c.p, m0: c.m0, len: c.len, fn: C.NPK[k][0], fp: C.NPK[k][1], fk: C.NPK[k][2] }; return Object.assign(z, sysDef(c.sys, z)) };
const mk = (id, name, use, pts, o = {}) => Object.assign({ id, name, use, pts, d: 3, slope: 1.5, ang: 0, feed: 'start', sets: 1, int: 1, dz: 0, hrs: 6, so: 'low', sp: 'low', sk: 'low', fc: 'none', fs: 4 }, cropDef('mango'), o);
const opDef = k => { const { w, s, e, d, hire } = C.OPS[k]; return { op: k, on: 'all', w, s, e, d, n: 1, hire } };
const base = () => ({ tank: 200, psh: C.PSH.ne.slice(), bg: null, mach: { hp: 50, price: 850000, life: 12, int: 6, fuel: 32, wage: 60, hd: 7 }, sol: { pr: 75, wp: 550, vmp: 41.5, voc: 49.5, vmin: 280, vmax: 450, cost: 28000, vs: 'grid' },
  ops: [{ ...opDef('plow'), on: 'z3' }, { ...opDef('disk'), on: 'z3' }, { ...opDef('plant'), on: 'z3' }, { ...opDef('mow'), on: 'z1', n: 4 }],
  name: 'ฟาร์มตัวอย่าง', farm: [[0, 0], [210, 0], [225, 140], [0, 150]], src: [168, 48], soil: 'sl', qsrc: 20, hours: 10, suction: 3, eff: 55, tariff: 4.5, catch: 12, runoff: 25, inflow: 0, seep: 2, clim: 'ne', eto: CLIM.ne.eto.slice(), rain: CLIM.ne.rain.slice(), price: {}, zones: [
  mk('z1', 'สวนมะม่วง', 'crop', [[5, 62], [120, 62], [120, 143], [5, 146]], { sets: 3, int: 2, feed: 'end', fs: 6 }),
  mk('z2', 'แปลงพริก', 'crop', [[5, 5], [75, 5], [75, 54], [5, 54]], { ...cropDef('chili'), sets: 2, feed: 'end' }),
  mk('z3', 'ข้าวโพดหลังนา', 'crop', [[128, 62], [212, 62], [219, 135], [128, 138]], { ...cropDef('corn'), sets: 4, feed: 'mid' }),
  mk('z4', 'บ่อเก็บน้ำ', 'pond', [[120, 5], [206, 5], [208, 48], [120, 48]], { d: 4 }),
  mk('z5', 'บ้านและโรงเก็บ', 'house', [[82, 5], [112, 5], [112, 48], [82, 48]])] });

// ตรวจและเติมค่าที่อ่านจากไฟล์หรือเครื่อง ให้ใช้คำนวณได้เสมอ
function norm(o) {
  const b = base(), num = (v, d, lo = -1e6, hi = 1e7) => v !== null && v !== '' && Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  const poly = p => Array.isArray(p) && p.length > 2 && p.every(a => Array.isArray(a) && Number.isFinite(a[0]) && Number.isFinite(a[1])) ? p.map(a => [+a[0], +a[1]]) : null;
  if (!o || !Array.isArray(o.zones) || !poly(o.farm)) throw Error('bad');
  const r = { name: String(o.name ?? b.name).slice(0, 80), farm: poly(o.farm), src: Array.isArray(o.src) ? [num(o.src[0], 0), num(o.src[1], 0)] : b.src, soil: SOILS[o.soil] ? o.soil : b.soil, clim: CLIM[o.clim] ? o.clim : 'ne', price: {} };
  for (const k of ['qsrc', 'hours', 'suction', 'eff', 'tariff', 'catch', 'runoff', 'inflow', 'seep', 'tank']) r[k] = num(o[k], b[k], k === 'qsrc' || k === 'hours' ? .1 : k === 'eff' || k === 'tank' ? 1 : 0);
  for (const g in GL) { r[g] = {}; for (const k in GL[g]) r[g][k] = num(o[g]?.[k], b[g][k], ...GL[g][k]) } r.sol.vs = o.sol?.vs === 'diesel' ? 'diesel' : 'grid';
  r.psh = C.PSH[r.clim].map((d, i) => num(o.psh?.[i], d, .5, 9));
  r.bg = o.bg && +o.bg.w > 0 && +o.bg.h > 0 && +o.bg.m > 0 ? { x: num(o.bg.x, 0), y: num(o.bg.y, 0), w: +o.bg.w, h: +o.bg.h, m: +o.bg.m, rot: num(o.bg.rot, 0, -180, 180), op: num(o.bg.op, 100, 10, 100) } : null;
  for (const k of ['eto', 'rain']) r[k] = b[k].map((d, i) => num(o[k]?.[i], d, 0, 2000));
  for (const k in PRICE) if (o.price && o.price[k] != null) r.price[k] = num(o.price[k], PRICE[k], 0);
  r.zones = o.zones.filter(z => z && poly(z.pts)).slice(0, 60).map((z, i) => {
    const d = mk('z' + (i + 1), '', 'crop', [], cropDef(CROPS[z.crop] ? z.crop : 'mango')), n = { ...d, name: String(z.name ?? '').slice(0, 60), use: z.use === 'crop' || USES[z.use] ? z.use : 'other', pts: poly(z.pts), sys: SYS[z.sys] ? z.sys : d.sys, feed: ['start', 'mid', 'end'].includes(z.feed) ? z.feed : 'start' };
    for (const k of ['so', 'sp', 'sk']) if (C.LEVEL[z[k]]) n[k] = z[k]; if (C.FERT[z.fc]) n.fc = z.fc; n.old = z.id;
    for (const k in LIM) if (k in d) n[k] = num(z[k], d[k], ...LIM[k]); n.sets = Math.round(n.sets); n.m0 = Math.round(n.m0); n.len = Math.round(n.len); return n;
  });
  r.ops = (Array.isArray(o.ops) ? o.ops : []).filter(p => p && C.OPS[p.op]).slice(0, 20).map(p => { const d = opDef(p.op), n = { ...d }; for (const k in OL) n[k] = num(p[k], d[k], ...OL[k]); n.on = r.zones.find(z => z.old === p.on)?.id || 'all'; return n }); r.zones.forEach(z => delete z.old);
  return r;
}
const GL = { mach: { hp: [5, 500], price: [0, 2e7], life: [1, 40], int: [0, 30], fuel: [0, 200], wage: [0, 2000], hd: [1, 24] }, sol: { pr: [30, 95], wp: [50, 900], vmp: [10, 100], voc: [10, 120], vmin: [10, 1500], vmax: [20, 1500], cost: [0, 200000] } };
const OL = { w: [.2, 40], s: [.5, 25], e: [10, 100], d: [.1, 60], n: [1, 50], hire: [0, 5000] };
const LIM = { fn: [0, 200], fp: [0, 200], fk: [0, 200], fs: [1, 100], rs: [.1, 50], ps: [.05, 50], kc: [.1, 2], cov: [5, 100], root: [.1, 3], p: [.1, .9], m0: [0, 11], len: [1, 12], q: [.1, 50000], h: [1, 80], ea: [20, 100], se: [.1, 60], sl: [.2, 60], d: [.3, 15], slope: [0, 5], ang: [-90, 90], sets: [1, 60], int: [1, 30], dz: [-50, 200], hrs: [.5, 24] };

let BG = null, S, sel = 'z1', tab = 'dash', tool = 'sel', V = { x: 0, y: 0, s: 3 }, draft = null, hist = [], fut = [], last = '';
const zone = () => S.zones.find(z => z.id === sel);
const persist = () => { try { localStorage.setItem(KEY, last) } catch { } window.Cloud?.changed() };
function commit() { const j = JSON.stringify(S); if (j === last) return; hist.push(last); if (hist.length > 100) hist.shift(); fut = []; last = j; persist(); btns() }
function step(from, to) { if (!from.length) return; to.push(last); last = from.pop(); S = JSON.parse(last); persist(); draft = null; all() }
const btns = () => { $('chip').textContent = `${S.zones.length} แปลง · ${rai(C.area(S.farm))} ไร่`; $('undo').disabled = !hist.length; $('redo').disabled = !fut.length };
let mt; const say = t => { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(mt); mt = setTimeout(() => $('msg').hidden = true, 4000) };

/* ---------- ผัง ---------- */
const svg = $('plan'), px = p => [(p[0] - V.x) * V.s, (V.y - p[1]) * V.s], wd = (x, y) => [x / V.s + V.x, V.y - y / V.s], snap = p => p.map(v => Math.round(v * 2) / 2), P = a => a.map(p => px(p).map(v => v.toFixed(1)).join()).join(' ');
const color = z => z.use === 'crop' ? CROPS[z.crop].c : USES[z.use].c;
function fit() {
  const p = [S.farm, ...S.zones.map(z => z.pts), [S.src]].flat(), xs = p.map(a => a[0]), ys = p.map(a => a[1]), W = svg.clientWidth || 600, H = svg.clientHeight || 440, x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  V.s = Math.min((W - 60) / (x1 - x0 || 1), (H - 90) / (y1 - y0 || 1)); V.x = (x0 + x1) / 2 - W / 2 / V.s; V.y = (y0 + y1) / 2 + H / 2 / V.s - 8 / V.s; draw();
}
function zoom(k, cx = svg.clientWidth / 2, cy = svg.clientHeight / 2) { const w = wd(cx, cy); V.s = Math.min(80, Math.max(.05, V.s * k)); V.x = w[0] - cx / V.s; V.y = w[1] + cy / V.s; draw() }
function draw() {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return; let h = '';
  const gs = [1, 5, 10, 20, 50, 100, 200, 500, 1000, 5000].find(g => g * V.s > 45) || 10000, a = wd(0, H), b = wd(W, 0);
  const bg = S.bg && BG, im = $('bgi'); im.hidden = !bg; if (bg) { const b = S.bg, k = b.m * V.s, c = px([b.x, b.y]); im.style.cssText = `width:${b.w}px;height:${b.h}px;opacity:${b.op / 100};transform:translate(${c[0]}px,${c[1]}px) rotate(${b.rot}deg) scale(${k}) translate(-50%,-50%)` }
  h += `<polygon points="${P(S.farm)}" fill="var(--farm)" fill-opacity="${bg ? 0 : 1}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="14 4 3 4" data-z="farm"/><g stroke="var(--ink)" stroke-opacity=".08">`;
  for (let x = Math.ceil(a[0] / gs) * gs; x < b[0]; x += gs) h += `<path d="M${px([x, 0])[0]} 0V${H}"/>`;
  for (let y = Math.ceil(a[1] / gs) * gs; y < b[1]; y += gs) h += `<path d="M0 ${px([0, y])[1]}H${W}"/>`;
  h += '</g>';
  for (const z of S.zones) {
    h += `<polygon points="${P(z.pts)}" fill="${color(z)}" fill-opacity="${tab === 'water' && z.use === 'crop' ? .35 : bg ? .45 : .8}" stroke="${z.id === sel ? 'var(--ink)' : color(z)}" stroke-width="${z.id === sel ? 2.5 : 1}" data-z="${z.id}"/>`;
    if (z.use === 'pond' && !bg) { const c = C.centroid(z.pts); h += `<polygon points="${P(z.pts.map(p => [c[0] + (p[0] - c[0]) * .8, c[1] + (p[1] - c[1]) * .8]))}" fill="#2b739a" pointer-events="none"/>` }
  }
  if (tab === 'water') for (const z of S.zones) if (z.use === 'crop') {
    const r = C.design(z, S), on = z.id === sel, k = Math.max(1, Math.ceil(4 / (z.sl * V.s)));
    h += `<g pointer-events="none" fill="none" stroke="var(--water)" opacity="${on ? 1 : .45}"><path stroke-width="1" d="${r.lines.filter((_, i) => i % k === 0).map(l => 'M' + P([l[0]]) + 'L' + P([l[1]])).join('')}"/>${r.man.map((m, i) => `<polyline points="${P(m)}" stroke-width="4" stroke-opacity="${i % 2 ? .6 : 1}"/><circle cx="${px(m[0])[0]}" cy="${px(m[0])[1]}" r="4.5" fill="var(--bg)" stroke-width="2"/>`).join('')}<polyline points="${P(r.main)}" stroke="var(--hot)" stroke-width="${on ? 2.5 : 1.5}"/></g>`;
  }
  for (const z of S.zones) {
    const c = px(C.centroid(z.pts)), w = (Math.max(...z.pts.map(p => p[0])) - Math.min(...z.pts.map(p => p[0]))) * V.s; if (w > 60) h += `<text x="${c[0]}" y="${c[1]}" text-anchor="middle" font-size="15" font-weight="600" pointer-events="none">${esc(w < z.name.length * 7.5 ? z.name.slice(0, Math.floor(w / 8)) + '…' : z.name)}<tspan x="${c[0]}" dy="19" font-size="13" font-weight="400">${rai(C.area(z.pts))} ไร่</tspan></text>`;
  }
  const pts = sel === 'farm' ? S.farm : zone()?.pts;
  if (pts && tab === 'plan') pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], m = px([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), c = px(p), l = C.dist(p, q);
    if (l * V.s > 34) h += `<text x="${m[0]}" y="${m[1] - 9}" text-anchor="middle" font-size="13" pointer-events="none">${f(l, 1)} ม.</text><circle cx="${m[0]}" cy="${m[1]}" r="5" fill="var(--bg)" stroke="var(--ink)" data-m="${i}"/>`;
    h += `<circle cx="${c[0]}" cy="${c[1]}" r="16" fill="transparent" data-v="${i}"/><rect x="${c[0] - 6}" y="${c[1] - 6}" width="12" height="12" fill="var(--hot)" stroke="var(--bg)" stroke-width="2" pointer-events="none"/>`;
  });
  const s = px(S.src); h += `<g data-src="1" style="cursor:move"><circle cx="${s[0]}" cy="${s[1]}" r="15" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/><path d="M${s[0]} ${s[1] - 8}c8 9 5 15 0 15s-8-6 0-15" fill="var(--bg)"/></g><text x="${s[0]}" y="${s[1] + 30}" text-anchor="middle" font-size="13" pointer-events="none">จุดสูบน้ำ</text>`;
  if (draft?.m) h += `<polyline points="${P(draft.m)}" stroke="var(--hot)" stroke-width="3"/>` + draft.m.map(p => `<circle cx="${px(p)[0]}" cy="${px(p)[1]}" r="7" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/>`).join('');
  else if (draft) h += draft.r ? `<polygon points="${P(rectPts(draft.r))}" fill="var(--hot)" fill-opacity=".2" stroke="var(--hot)" stroke-width="2"/><text x="${px(draft.r[1])[0]}" y="${px(draft.r[1])[1] - 12}" text-anchor="middle" font-size="14">${f(Math.abs(draft.r[0][0] - draft.r[1][0]), 1)} × ${f(Math.abs(draft.r[0][1] - draft.r[1][1]), 1)} ม.</text>` : `<polyline points="${P([...draft.p, ...(draft.c ? [draft.c] : [])])}" fill="var(--hot)" fill-opacity=".15" stroke="var(--hot)" stroke-width="2"/>` + draft.p.map(p => `<circle cx="${px(p)[0]}" cy="${px(p)[1]}" r="6" fill="var(--hot)"/>`).join('');
  h += `<g stroke="var(--ink)" stroke-width="2" fill="none"><path d="M16 ${H - 22}v6h${gs * V.s}v-6"/><path d="M${W - 26} 44V16l-6 10m6-10l6 10"/></g><text x="20" y="${H - 26}" font-size="13">${f(gs)} ม.</text><text x="${W - 26}" y="60" text-anchor="middle" font-size="13">น.</text>`;
  svg.innerHTML = h;
}
const rectPts = ([a, b]) => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
function add(pts) {
  let i = 1; while (S.zones.some(z => z.id === 'z' + i)) i++;
  S.zones.push(mk('z' + i, 'แปลงที่ ' + (S.zones.length + 1), 'crop', pts)); sel = 'z' + i; draft = null; setTool('sel'); commit(); all();
}
function setTool(t) { tool = t; draft = null; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); svg.classList.toggle('draw', t !== 'sel'); $('done').hidden = t !== 'poly'; $('calbar').hidden = true; hint(); draw() }
const hint = () => $('hint').textContent = tool === 'cal' ? 'แตะ 2 จุดบนภาพที่รู้ระยะจริง เช่น ความยาวรั้วหรือถนน แล้วใส่ระยะ' : tool === 'bgm' ? 'ลากเพื่อเลื่อนภาพให้ตรงกับผัง เสร็จแล้วกด "เลือก / ย้าย"' : tool === 'rect' ? 'ลากบนผังจากมุมหนึ่งไปอีกมุมหนึ่ง' : tool === 'poly' ? 'แตะทีละมุม แล้วแตะมุมแรกหรือกด "ปิดรูป" เพื่อจบ' : tab === 'plan' ? 'ลากมุมสีส้มเพื่อปรับรูป ลากจุดกลางเส้นเพื่อเพิ่มมุม ดับเบิลคลิกมุมเพื่อลบ ลากพื้นว่างเพื่อเลื่อนผัง' : 'วงกลมขาวคือวาล์ว เส้นหนาคือท่อรอง เส้นบางคือท่อย่อย เส้นส้มคือท่อเมน ลากจุดสูบน้ำได้';
const closePoly = () => { if (draft?.p?.length > 2 && C.area(draft.p) > 1) add(draft.p); else say('ต้องมีอย่างน้อย 3 มุม') };
const ptr = new Map(); let drag = null, pinch = 0;
const loc = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
svg.addEventListener('pointerdown', e => {
  const p = loc(e), w = wd(...p), t = e.target.closest('[data-v],[data-m],[data-src],[data-z]'), d = t?.dataset || {}; svg.setPointerCapture(e.pointerId); ptr.set(e.pointerId, p);
  if (ptr.size === 2) { if (drag?.moved && drag.k !== 'pan') commit(); drag = null; if (draft?.r) draft = null; const [a, b] = [...ptr.values()]; pinch = C.dist(a, b); return }
  if (tool === 'rect') { const q = snap(w); draft = { r: [q, q] }; drag = { k: 'rect' }; return }
  if (tool === 'poly') { drag = { k: 'polyp', p }; return }
  if (tool === 'cal') { drag = { k: 'cal' }; return }
  if (tool === 'bgm') { drag = { k: 'bg', w, x: S.bg.x, y: S.bg.y }; return }
  const pts = sel === 'farm' ? S.farm : zone()?.pts;
  if (d.src) drag = { k: 'src' };
  else if (d.v) drag = { k: 'v', i: +d.v, pts };
  else if (d.m) drag = { k: 'm', i: +d.m, pts };
  else if (d.z && d.z !== 'farm' && d.z === sel && tab === 'plan') drag = { k: 'z', w, o: zone().pts.map(a => a.slice()) };
  else drag = { k: 'pan', p, x: V.x, y: V.y, z: d.z };
  drag.p0 = p;
});
svg.addEventListener('pointermove', e => {
  const p = loc(e), w = wd(...p); if (tool === 'poly' && draft?.p && !ptr.size) { draft.c = snap(w); draw() }
  if (!ptr.has(e.pointerId)) return; const old = ptr.get(e.pointerId); ptr.set(e.pointerId, p);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = C.dist(a, b); V.x -= (p[0] - old[0]) / 2 / V.s; V.y += (p[1] - old[1]) / 2 / V.s; zoom(d / (pinch || d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return }
  if (!drag) return; if (drag.p0 && !drag.moved && C.dist(p, drag.p0) < 5) return; drag.moved = true; const q = snap(w);
  if (drag.k === 'rect') draft.r[1] = q;
  else if (drag.k === 'src') S.src = q;
  else if (drag.k === 'bg') { S.bg.x = drag.x + w[0] - drag.w[0]; S.bg.y = drag.y + w[1] - drag.w[1] }
  else if (drag.k === 'm') { drag.pts.splice(drag.i + 1, 0, q); drag.k = 'v'; drag.i++ }
  else if (drag.k === 'v') drag.pts[drag.i] = q;
  else if (drag.k === 'z') { const dx = Math.round((w[0] - drag.w[0]) * 2) / 2, dy = Math.round((w[1] - drag.w[1]) * 2) / 2; zone().pts = drag.o.map(a => [a[0] + dx, a[1] + dy]) }
  else if (drag.k === 'pan') { V.x = drag.x - (p[0] - drag.p[0]) / V.s; V.y = drag.y + (p[1] - drag.p[1]) / V.s }
  draw();
});
const up = e => {
  const p = ptr.get(e.pointerId), many = ptr.size > 1; ptr.delete(e.pointerId); if (many || !drag) { drag = null; return } const d = drag; drag = null;
  if (e.type === 'pointercancel') { draft = d.k === 'rect' ? null : draft; S = JSON.parse(last); return draw() }
  if (d.k === 'rect') { const r = draft?.r; if (r && Math.abs(r[0][0] - r[1][0]) >= 1 && Math.abs(r[0][1] - r[1][1]) >= 1) add(rectPts(r)); else { draft = null; draw() } }
  else if (d.k === 'polyp') { const q = snap(wd(...p)); draft ||= { p: [] }; if (draft.p.length > 2 && C.dist(px(draft.p[0]), p) < 18) return closePoly(); draft.p.push(q); draw() }
  else if (d.k === 'cal') { if (!draft?.m || draft.m.length > 1) draft = { m: [] }; draft.m.push(wd(...p)); draw(); $('calbar').hidden = draft.m.length < 2; if (draft.m.length === 2) $('cald').focus() }
  else if (d.k === 'pan') { if (!d.moved && d.z) { sel = d.z; if (tab === 'water' && d.z === 'farm') sel = zone()?.id || sel; all() } }
  else if (d.moved) { commit(); form(); out(); draw() }
};
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
svg.addEventListener('dblclick', e => { const v = e.target.dataset?.v, pts = sel === 'farm' ? S.farm : zone()?.pts; if (v != null && tool === 'sel') { if (pts.length > 3) { pts.splice(+v, 1); commit(); form(); out(); draw() } else say('รูปต้องมีอย่างน้อย 3 มุม') } });
svg.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), ...loc(e)) }, { passive: false });

/* ---------- ฟอร์ม ---------- */
const N = (k, l, v, st = 'any', lo, hi) => `<label for="i-${k}">${l}<input type="number" id="i-${k}" data-k="${k}" value="${v}" step="${st}"${lo != null ? ` min="${lo}"` : ''}${hi != null ? ` max="${hi}"` : ''}></label>`;
const ZN = (k, l, st) => N('z.' + k, l, zone()[k], st, ...LIM[k]);
const Q = (k, l, v, opts, cls = '') => `<label for="i-${k}" class="${cls}">${l}<select id="i-${k}" data-k="${k}">${opts.map(([a, b]) => `<option value="${a}"${a == v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
const ent = o => Object.entries(o).map(([k, v]) => [k, v.n]);
function form() {
  const z = zone(), o = $('form'); let h = '';
  if (tab === 'plan') {
    h = `<h2>${z ? 'แปลงที่เลือก' : 'ขอบเขตฟาร์ม'}</h2>`;
    if (z) h += `<div class="g" style="margin-top:12px"><label for="i-z.name" class="w">ชื่อ<input id="i-z.name" data-k="z.name" maxlength="60" value="${esc(z.name)}"></label>${Q('z.use', 'ใช้พื้นที่เป็น', z.use, [['crop', 'ปลูกพืช'], ...ent(USES)])}${z.use === 'crop' ? Q('z.crop', 'พืช', z.crop, ent(CROPS)) + ZN('rs', 'ระยะแถว (ม.)') + ZN('ps', 'ระยะต้น (ม.)') + Q('z.m0', 'เริ่มปลูก', z.m0, MON.map((m, i) => [i, m])) + ZN('len', 'จำนวนเดือน', 1) : ''}${z.use === 'pond' ? ZN('d', 'ลึก (ม.)') + ZN('slope', 'ลาดข้าง 1 : ?') : ''}</div><div class="row" style="margin-top:12px">${z.use === 'crop' ? '<button class="pri" data-a="design">ออกแบบระบบน้ำ</button>' : ''}<button data-a="dup">ทำสำเนา</button><button data-a="del">ลบแปลง</button></div>`;
    h += `<details><summary>พิกัดหมุด (x, y เมตร)</summary><textarea id="i-pts" data-k="pts" aria-label="พิกัดหมุด บรรทัดละมุม">${(z ? z.pts : S.farm).map(p => p.join(', ')).join('\n')}</textarea><p class="note">บรรทัดละหนึ่งมุม วางค่าจากงานรังวัดได้</p></details><details${S.bg ? ' open' : ''}><summary>ภาพถ่ายทางอากาศใต้ผัง</summary><label class="btn" for="bgf">${S.bg && BG ? 'เปลี่ยนภาพ' : 'เลือกภาพ'}</label><input id="bgf" type="file" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0;min-height:0">${S.bg && BG ? `<div class="row" style="margin:10px 0"><button data-tool="cal">ตั้งสเกลจากระยะจริง</button><button data-tool="bgm">เลื่อนภาพ</button><button data-a="bgdel">เอาภาพออก</button></div><div class="g">${N('bg.rot', 'หมุนภาพ (องศา)', S.bg.rot, 'any', -180, 180)}${N('bg.op', 'ความเข้มภาพ (%)', S.bg.op, 'any', 10, 100)}</div>` : '<p class="note">ใช้ภาพโดรนหรือภาพแคปจากแผนที่ดาวเทียมที่ถ่ายตรงจากด้านบน แล้วตั้งสเกลจากระยะที่รู้จริง</p>'}</details>`;
  } else if (tab === 'water') {
    const cr = S.zones.filter(z => z.use === 'crop');
    if (!cr.length) { o.innerHTML = '<h2>ยังไม่มีแปลงปลูกพืช</h2><p class="note">วาดแปลงบนผังแล้วเลือก "ปลูกพืช" ก่อน จึงจะออกแบบระบบน้ำได้</p>'; return }
    if (z?.use !== 'crop') { sel = cr[0].id; return form() }
    h = `<h2>ตั้งค่าแปลง</h2><div class="g" style="margin-top:12px">${Q('sel', 'แปลง', sel, cr.map(z => [z.id, esc(z.name)]))}${Q('z.sys', 'วิธีให้น้ำ', z.sys, ent(SYS))}`;
    h += z.sys === 'flood' ? ZN('hrs', 'ชั่วโมงสูบต่อรอบ') + ZN('int', 'ให้น้ำทุกกี่วัน', 1) : ZN('q', 'อัตราจ่ายต่อหัว (ลิตร/ชม.)') + ZN('h', 'แรงดันใช้งาน (ม.น้ำ)') + ZN('se', 'ระยะหัวจ่าย (ม.)') + ZN('sl', 'ระยะท่อย่อย (ม.)') + ZN('sets', 'แบ่งชุดวาล์ว', 1) + ZN('int', 'ให้น้ำทุกกี่วัน', 1) + ZN('ang', 'แนวท่อย่อย (องศา)') + Q('z.feed', 'จ่ายเข้าท่อย่อยที่', z.feed, [['start', 'ต้นแถว'], ['mid', 'กลางแถว'], ['end', 'ปลายอีกด้าน']]);
    h += `</div><details><summary>ค่าพืชและประสิทธิภาพ</summary><div class="g">${ZN('kc', 'Kc ช่วงสูงสุด')}${ZN('cov', 'ร่มเงาทรงพุ่ม (%)')}${ZN('root', 'ความลึกราก (ม.)')}${ZN('p', 'สัดส่วนน้ำที่ยอมให้ลด')}${ZN('ea', 'ประสิทธิภาพให้น้ำ (%)')}${ZN('dz', 'แปลงสูงกว่าจุดสูบ (ม.)')}</div></details>
<details><summary>ดิน แหล่งน้ำ และปั๊ม (ทั้งฟาร์ม)</summary><div class="g">${Q('soil', 'เนื้อดิน', S.soil, ent(SOILS))}${N('qsrc', 'แหล่งน้ำจ่ายได้ (ลบ.ม./ชม.)', S.qsrc, 'any', .1)}${N('hours', 'สูบได้ (ชม./วัน)', S.hours, 'any', .1, 24)}${N('suction', 'ระยะดูด (ม.)', S.suction, 'any', 0, 9)}${N('eff', 'ประสิทธิภาพปั๊มรวม (%)', S.eff, 'any', 1, 100)}${N('tariff', 'ค่าไฟ (บาท/หน่วย)', S.tariff, 'any', 0)}</div></details>`;
  }
  o.innerHTML = h;
}
const warn = w => w.map(t => `<p class="warn">${t}</p>`).join(''), dl = a => `<dl>${a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function out() {
  const z = zone(), o = $('out'); let h = '';
  if (tab === 'plan') {
    const p = z ? z.pts : S.farm, A = C.area(p), FA = C.area(S.farm), used = S.zones.reduce((s, z) => s + C.area(z.pts), 0), ov = C.overlap(S.zones), ot = C.outside(S.zones, S.farm), w = [];
    h = `<div class="big"><div><b>${rai(A)}</b><span>ไร่-งาน-ตร.วา</span></div><div><b>${f(A)}</b><span>ตร.ม.</span></div><div><b>${f(C.perim(p))} ม.</b><span>รอบรูป (แนวรั้ว)</span></div>`;
    if (z?.use === 'crop') h += `<div><b>${f(Math.floor(A / z.rs / z.ps))}</b><span>ต้น โดยประมาณ</span></div>`;
    if (z?.use === 'pond') { const v = C.pond(z.pts, z.d, z.slope); h += `<div><b>${f(v.vol)}</b><span>ลบ.ม. ความจุ</span></div><div><b>${f(v.bottom)}</b><span>ตร.ม. ก้นบ่อ</span></div>`; if (!v.ok) w.push(`ลาดข้างชนกันก่อนถึงก้น ขุดได้ลึกราว ${f(v.dmax, 1)} ม.`) }
    h += '</div>'; if (ov > used * .003) w.push(`มีแปลงซ้อนทับกันราว ${f(ov)} ตร.ม.`); if (ot > used * .003) w.push(`มีแปลงล้ำออกนอกเขตฟาร์มราว ${f(ot)} ตร.ม.`);
    h += warn(w) + `<h3>การใช้พื้นที่ ${rai(FA)} ไร่</h3><div class="alloc">${S.zones.map(z => `<i style="width:${C.area(z.pts) / Math.max(FA, used) * 100}%;background:${color(z)}"></i>`).join('')}</div><p class="note">จัดสรรแล้ว ${f(used / FA * 100)}% เหลือทางเดินและที่ว่าง ${rai(Math.max(0, FA - used))} ไร่</p><div class="zl"><button data-s="farm" aria-pressed="${sel === 'farm'}"><i style="border:2px dashed var(--ink)"></i><span>ขอบเขตฟาร์ม</span><small>${rai(FA)}</small></button>${S.zones.map(z => `<button data-s="${z.id}" aria-pressed="${z.id === sel}"><i style="background:${color(z)}"></i><span>${esc(z.name)}</span><small>${rai(C.area(z.pts))} · ${f(C.area(z.pts) / FA * 100)}%</small></button>`).join('')}</div>`;
  } else if (tab === 'water' && z?.use === 'crop') {
    const r = C.design(z, S), all = S.zones.filter(z => z.use === 'crop').map(z => [z, C.design(z, S)]), tot = all.reduce((s, a) => s + a[1].total, 0), top = all.reduce((a, b) => b[1].kw > a[1].kw ? b : a), mx = Math.max(...r.parts.map(p => Math.abs(p[1])), 1);
    h = `<div class="big"><div><b>${f(r.V, 1)}</b><span>ลบ.ม. ต่อรอบ</span></div><div><b>${hm(r.t)}</b><span>ต่อชุดวาล์ว</span></div><div><b>${f(r.Q, 1)}</b><span>ลบ.ม./ชม. ที่ปั๊ม</span></div><div><b>${f(r.H, 1)} ม.</b><span>เฮดรวม (TDH)</span></div></div>${r.w.length ? warn(r.w) : '<p class="ok">ผ่านเกณฑ์แรงดัน อัตราไหล และรอบการให้น้ำ</p>'}
<h3>ความต้องการน้ำช่วงสูงสุด</h3>${dl([['ETo สูงสุดในฤดูปลูก', f(r.eto, 1) + ' มม./วัน'], ['น้ำสุทธิที่พืชต้องการ', f(r.net, 2) + ' มม./วัน'], ['เฉลี่ยต่อต้น (สูบจริง)', f(r.vday * 1000 / Math.max(1, r.plants), 1) + ' ลิตร/วัน'], ...(z.sys === 'flood' ? [] : [['รอบให้น้ำนานสุดที่ดินรับได้', f(r.imax, 1) + ' วัน'], ['อัตราให้น้ำ', f(r.rate, 1) + ' มม./ชม.']])])}
<h3>ท่อและหัวจ่าย</h3>${dl([...(z.sys === 'flood' ? [] : [['หัวจ่าย', f(r.n) + ' หัว'], ['ท่อย่อย', `${r.lat.n} รวม ${f(r.latLen)} ม.`], ['ท่อย่อยยาวสุดจากจุดจ่าย', f(r.lmax, 1) + ' ม.'], ['ท่อรอง', `${r.man_.n} รวม ${f(r.manLen)} ม.`], ['แรงดันต่างในแปลง / เกณฑ์', `${f(r.dHuse, 2)} / ${f(r.dH, 2)} ม.`]]), ['ท่อเมน', `${r.main_.n} ยาว ${f(r.mainL)} ม.`], ['ความเร็วในท่อเมน', f(r.main_.v, 2) + ' ม./วินาที']])}
<h3>เฮดของปั๊มมาจากอะไร</h3>${r.parts.map(([n, v]) => `<div class="hb"><span>${n}</span><i style="width:${Math.max(0, v) / mx * 100}%"></i><span>${f(v, 1)} ม.</span></div>`).join('')}
<h3>ปั๊มตัวเดียวใช้ทั้งฟาร์ม</h3><div class="big"><div><b>${C.hp(top[1].kw)} แรงม้า</b><span>มอเตอร์ เผื่อ 20%</span></div><div><b>${f(all.reduce((s, a) => s + a[1].kwhDay, 0) * S.tariff)} บาท</b><span>ค่าไฟต่อวัน ช่วงใช้น้ำสูงสุด</span></div></div><p class="note">ปั๊มต้องทำได้ทุกจุดทำงานนี้: ${all.map(([z, r]) => `${esc(z.name)} ${f(r.Q, 1)} ลบ.ม./ชม. ที่ ${f(r.H, 0)} ม.`).join(' · ')}</p>
<h3>เวลาสูบเมื่อทุกแปลงให้น้ำวันเดียวกัน</h3>${all.map(([z, r]) => `<div class="hb"><span>${esc(z.name)}</span><i style="width:${r.total / Math.max(tot, S.hours) * 100}%"></i><span>${f(r.total, 1)} ชม.</span></div>`).join('')}<p class="${tot > S.hours ? 'warn' : 'note'}">รวม ${hm(tot)} จากที่สูบได้ ${f(S.hours, 1)} ชม./วัน${tot > S.hours ? ' ควรสลับวันให้น้ำ หรือเพิ่มอัตราไหล' : ''}</p>`;
  }
  o.innerHTML = h;
}
/* ---------- สมดุลน้ำ ---------- */
let B; function page() {
  const g = $('page'); if (tab === 'balance') {
    g.innerHTML = `<div id="bt"></div><svg id="chart" role="img" aria-label="กราฟน้ำในบ่อและความต้องการน้ำรายเดือน"></svg><div class="key"><span><i style="background:var(--blk)"></i>น้ำเหลือในบ่อสิ้นเดือน</span><span><i class="hatch"></i>น้ำชลประทานที่ต้องใช้</span><span><i style="background:var(--hot)"></i>ส่วนที่ขาด</span></div>
<div class="cols">${Q('clim', 'ชุดภูมิอากาศตั้งต้น', S.clim, ent(CLIM))}${N('catch', 'พื้นที่รับน้ำเข้าบ่อ (ไร่)', S.catch, 'any', 0)}${N('runoff', 'สัมประสิทธิ์น้ำท่า (%)', S.runoff, 'any', 0, 100)}${N('inflow', 'น้ำจากคลอง/บาดาล (ลบ.ม./เดือน)', S.inflow, 'any', 0)}${N('seep', 'รั่วซึมบ่อ (มม./วัน)', S.seep, 'any', 0)}</div>
<div class="scroll"><table><thead><tr><th>เดือน</th><th>ETo<br>มม./วัน</th><th>ฝน<br>มม.</th><th>ต้องใช้<br>ลบ.ม.</th><th>น้ำเข้า<br>ลบ.ม.</th><th>ระเหย+ซึม<br>ลบ.ม.</th><th>เหลือในบ่อ<br>ลบ.ม.</th><th>ขาด<br>ลบ.ม.</th></tr></thead><tbody>${MON.map((m, i) => `<tr><td>${m}</td><td><input type="number" step=".1" min="0" id="i-eto.${i}" data-k="eto.${i}" value="${S.eto[i]}" aria-label="ETo ${m}"></td><td><input type="number" min="0" step="any" id="i-rain.${i}" data-k="rain.${i}" value="${S.rain[i]}" aria-label="ฝน ${m}"></td>${'<td></td>'.repeat(5)}</tr>`).join('')}</tbody></table></div><p class="note">ค่าภูมิอากาศตั้งต้นเป็นค่าประมาณระดับภาค แก้เป็นข้อมูลสถานีของกรมอุตุนิยมวิทยาหรือกรมชลประทานก่อนใช้งานจริง ฝนใช้การคิดตามสูตร USDA SCS และใช้ Kc ช่วงสูงสุดตลอดฤดู ผลจึงเผื่อไว้ทางมาก</p>`; bal();
  } else if (tab === 'boq') boq(); else X[tab]();
}
function bal() {
  B = C.balance(S); const bad = B.mon.map((o, i) => o.short > .5 ? MON[i] : 0).filter(Boolean);
  $('bt').innerHTML = `<h2>${!B.dem ? 'ยังไม่มีความต้องการน้ำชลประทาน' : bad.length ? `น้ำขาด ${f(B.short)} ลบ.ม. ใน ${bad.length} เดือน (${bad.join(' ')})` : 'น้ำในบ่อพอใช้ตลอดปี'}</h2><div class="big"><div><b>${f(B.cap)}</b><span>ลบ.ม. ความจุบ่อ</span></div><div><b>${f(B.dem)}</b><span>ลบ.ม. ใช้ต่อปี</span></div><div><b>${B.enough ? f(B.req) : '–'}</b><span>ลบ.ม. ความจุที่ควรมี (ถ้าผิวบ่อเท่าเดิม)</span></div><div><b>${f(B.spill)}</b><span>ลบ.ม. ล้นบ่อต่อปี</span></div></div>${B.enough ? '' : '<p class="warn">น้ำเข้าทั้งปีน้อยกว่าน้ำที่ใช้และสูญเสีย ขยายบ่ออย่างเดียวไม่พอ ต้องหาแหล่งน้ำเพิ่มหรือลดพื้นที่ปลูก</p>'}`;
  document.querySelectorAll('#page tbody tr').forEach((r, i) => { const o = B.mon[i];['dem', 'inn', 'loss', 'st', 'short'].forEach((k, j) => { const c = r.cells[j + 3]; c.textContent = f(o[k]); c.className = k === 'short' && o.short > .5 ? 'bad' : '' }) }); chart();
}
function chart() {
  const s = $('chart'); if (!s || !B) return; const W = s.clientWidth, H = 300, L = 56, b = H - 28, mx = Math.max(B.cap, ...B.mon.map(o => o.dem), 1) * 1.1, y = v => b - v / mx * (b - 16), w = (W - L - 4) / 12; if (!W) return;
  let raw = mx / 4, e = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].find(k => k * e >= raw) * e, h = '<defs><pattern id="ht" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M1 0v7" stroke="var(--mut)" stroke-width="2" stroke-opacity=".7"/></pattern></defs>';
  for (let v = 0; v < mx; v += st) h += `<path d="M${L} ${y(v)}H${W}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${f(v)}</text>`;
  B.mon.forEach((o, i) => { const x = L + i * w, bw = w * .38, met = o.dem - o.short, bar = (x, a, c, col, t) => c > 0 ? `<rect x="${x}" y="${y(a + c)}" width="${bw}" height="${y(a) - y(a + c)}" rx="${Math.min(bw / 2, 8)}" fill="${col}"><title>${t} ${f(c)} ลบ.ม.</title></rect>` : ''; h += bar(x + w * .1, 0, o.st, 'var(--blk)', MON[i] + ' เหลือ') + bar(x + w * .52, 0, met, 'url(#ht)', MON[i] + ' ใช้') + bar(x + w * .52, met, o.short, 'var(--hot)', MON[i] + ' ขาด') + (W > 480 || i % 2 === 0 ? `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${MON[i]}</text>` : '') });
  if (B.cap) h += `<path d="M${L} ${y(B.cap)}H${W}" stroke="var(--water)" stroke-dasharray="6 4"/><text x="${W - 4}" y="${y(B.cap) - 5}" text-anchor="end">ความจุบ่อ</text>`; s.innerHTML = h;
}
/* ---------- ภาพพื้นหลัง: ตัวภาพเก็บแยกจาก S เพื่อไม่ให้ประวัติเลิกทำบวม ---------- */
const setBG = u => { if (typeof u !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u)) return false; BG = u; $('bgi').src = u; return true };
const keepBG = () => { window.Cloud?.bgChanged(); try { localStorage.setItem(KEY + '-bg', BG) } catch { say('ภาพใหญ่เกินที่เบราว์เซอร์จำได้ ให้กด "บันทึกไฟล์" เก็บไว้') } };
async function loadBG(file) {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url;
  try { await im.decode() } catch { URL.revokeObjectURL(url); return say('เปิดภาพนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG') }
  const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  setBG(c.toDataURL('image/jpeg', .78)); const xs = S.farm.map(p => p[0]), ys = S.farm.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), d = Math.min(...ys), e = Math.max(...ys);
  S.bg = { x: (a + b) / 2, y: (d + e) / 2, w: c.width, h: c.height, m: Math.max((b - a) / c.width, (e - d) / c.height), rot: 0, op: 100 }; commit(); keepBG(); all(); setTool('cal');
}
function calib() {
  const v = +$('cald').value, m = draft?.m; if (!(v > 0) || m?.length !== 2) return say('ใส่ระยะจริงเป็นเมตร'); const l = C.dist(...m); if (l < 1e-6) return say('สองจุดซ้อนกัน แตะใหม่อีกครั้ง');
  const k = v / l, b = S.bg; b.x = m[0][0] + (b.x - m[0][0]) * k; b.y = m[0][1] + (b.y - m[0][1]) * k; b.m *= k; commit(); $('cald').value = ''; setTool('bgm'); form(); say('ตั้งสเกลแล้ว ลากภาพให้ตรงกับผัง หรือกด "เลือก / ย้าย" แล้วปรับผังตามภาพ');
}
/* ---------- ปุ๋ย เครื่องจักร โซลาร์ ---------- */
const big = a => `<div class="big">${a.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`, crops = () => S.zones.filter(z => z.use === 'crop');
function bars() {
  const v = B.mon.map(o => o[mode]), av = v.reduce((a, b) => a + b, 0) / 12, pk = Math.max(...v, 1), e = 10 ** Math.floor(Math.log10(pk * 1.3 / 4)), st = [1, 2, 2.5, 5, 10].find(k => k * e * 4 >= pk * 1.3) * e, mx = st * 4;
  document.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === mode)); $('bs1').textContent = mode === 'dem' ? `รวม ${f(B.dem)} ลบ.ม. ต่อปี` : `ความจุบ่อ ${f(B.cap)} ลบ.ม.`;
  $('bc').innerHTML = [0, 1, 2, 3, 4].map(i => `<div class="gl" style="bottom:${i * 25}%"><span>${f(i * st, st % 1 ? 1 : 0)}</span></div>`).join('') + `<div id="bb">${v.map((x, i) => `<button data-mo="${i}" aria-label="${MON[i]} ${f(x)} ลบ.ม."><i style="height:${Math.max(1.5, x / mx * 100)}%;animation-delay:${i * 25}ms"></i><span>${MON[i]}</span></button>`).join('')}</div>${av ? `<div class="av" style="bottom:${av / mx * 100}%"><span>เฉลี่ย ${f(av)}</span></div>` : ''}<div id="tip"></div>`;
  $('bc').dataset.mx = mx; pick(mSel);
}
function pick(i) {
  if (!$('bb')) return; mSel = i; const o = B.mon[i], t = $('tip'); document.querySelectorAll('#bb button').forEach((b, j) => { b.classList.toggle('on', j === i); b.firstChild.className = j === i ? '' : 'hatch' });
  t.innerHTML = `<b>${MON[i]}</b>` + [['ต้องใช้', f(o.dem)], ['ฝน', f(S.rain[i]) + ' มม.'], ['เหลือในบ่อ', f(o.st)], ['ขาด', f(o.short)]].map(a => `<div><span>${a[0]}</span><span>${a[1]}</span></div>`).join('');
  t.style.left = `clamp(86px,${(i + .5) / 12 * 100}%,calc(100% - 84px))`; t.style.bottom = `min(${o[mode] / $('bc').dataset.mx * 100}% + 8px,calc(100% - 100px))`;
}
for (const e of ['pointerover', 'focusin']) document.addEventListener(e, x => { const b = x.target.closest?.('[data-mo]'); if (b && +b.dataset.mo !== mSel) pick(+b.dataset.mo) });
const none = t => { if (crops().length) return false; $('page').innerHTML = `<h2>ยังไม่มีแปลงปลูกพืช</h2><p class="note">วาดแปลงในหน้าผังแปลงก่อน แล้วกลับมา${t}</p>`; return true };
const TT = { dash: 'ภาพรวมฟาร์ม', plan: 'ผังแปลง', water: 'ออกแบบระบบน้ำ', balance: 'สมดุลน้ำรายเดือน', fert: 'แผนปุ๋ย', mach: 'เครื่องจักรกล', solar: 'โซลาร์ปั๊ม', boq: 'วัสดุและงบ' };
let mSel = null, mode = 'dem';
const X = {
  dash(u) {
    if (u) return; const g = $('page'), cr = crops(), D = cr.map(z => [z, C.design(z, S)]), FA = C.area(S.farm), used = S.zones.reduce((s, z) => s + C.area(z.pts), 0); B = C.balance(S);
    const it = items().map(o => o.q * o.p).sort((a, b) => b - a), cost = it.reduce((a, b) => a + b, 0) * 1.1, bad = B.mon.filter(o => o.short > .5).length, pct = B.dem ? Math.round((B.dem - B.short) / B.dem * 100) : null, up = FA ? used / FA * 100 : 0;
    const by = S.zones.slice().sort((a, b) => C.area(b.pts) - C.area(a.pts)), z3 = by.slice(0, 3).map(z => C.area(z.pts)), md = Math.max(1, ...B.mon.map(o => o.dem)), sp = B.mon.map((o, i) => [i * 7.4 + 1, 40 - o.dem / md * 34]);
    const bar = (a, w, n) => a.map((v, i) => { const h = Math.max(4, v / Math.max(...a) * 42); return `<rect x="${84 - (a.length - i) * n}" y="${44 - h}" width="${w}" height="${h}" rx="${w / 2.6}" fill="currentColor" opacity="${i === a.length - 1 ? 1 : .45}"/>` }).join('');
    const K = (cls, h, v, p, red, sub, sv, t, l) => `<section class="card kpi ${cls}"><h3>${h}</h3><b>${v}</b><div class="m"><div><span class="pill${red ? ' r' : ''}">${p}</span><br>${sub}</div><svg viewBox="0 0 84 44" aria-hidden="true">${sv}</svg></div><button class="lk" data-t="${t}">${l}</button></section>`;
    // เกจ
    const cx = 130, cy = 128, pt = (a, r) => [cx - r * Math.cos(a), cy - r * Math.sin(a)].map(v => v.toFixed(1)).join(' '), pv = (pct ?? 0) / 100, A = Math.PI * pv; let tk = '';
    for (let i = 0; i <= 36; i++) tk += `<path d="M${pt(Math.PI * i / 36, 108)}L${pt(Math.PI * i / 36, i % 9 ? 114 : 120)}"/>`;
    const w = D.flatMap(([z, r]) => r.w.map(t => [z, t])), tot = D.reduce((s, d) => s + d[1].total, 0), mix = by.slice(0, 6), rest = Math.max(0, FA - used), sl = [...mix.map((z, i) => [z.name, C.area(z.pts), 1 - i * .15]), ...(by.length > 6 ? [['แปลงอื่น', by.slice(6).reduce((s, z) => s + C.area(z.pts), 0), .16]] : []), ...(rest > 1 ? [['ที่ว่าง / ทางเดิน', rest, .08]] : [])], sum = sl.reduce((s, a) => s + a[1], 0) || 1; let off = 0;
    const hz = cr.map(z => [z, C.DAYS.map((_, m) => C.demand(z, S, m))]), hx = Math.max(1, ...hz.flatMap(h => h[1])), sh = v => v < .5 ? '' : ` style="background:color-mix(in srgb,var(--blk) ${Math.round(12 + v / hx * 88)}%,var(--soft))"`;
    g.innerHTML = K('blk', 'พื้นที่ฟาร์ม', rai(FA) + ' ไร่', S.zones.length + ' แปลง', 0, 'ไร่-งาน-ตร.วา', z3.length ? bar(z3.slice().reverse(), 16, 20) : '', 'plan', 'เปิดผังแปลง')
      + K('', 'น้ำชลประทานต่อปี', f(B.dem) + ' ลบ.ม.', bad ? `ขาด ${bad} เดือน` : 'พอทั้งปี', bad, 'หลังหักฝนใช้การ', `<path d="M${sp.map(p => p.join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M${sp.map(p => p.join(' ')).join('L')}V44H1z" fill="currentColor" opacity=".1"/><circle cx="${sp[11][0]}" cy="${sp[11][1]}" r="3.500" fill="var(--card)" stroke="currentColor" stroke-width="2"/>`, 'balance', 'ดูสมดุลน้ำ')
      + K('', 'จัดสรรพื้นที่แล้ว', f(up) + '%', `ว่าง ${rai(rest)} ไร่`, up > 100, 'ของเขตฟาร์ม', `<g transform="translate(62 22)" fill="none" stroke="currentColor" stroke-width="5"><circle r="19" opacity=".15"/><circle r="19" pathLength="100" stroke-dasharray="${Math.min(100, up)} 100" stroke-linecap="round" transform="rotate(-90)"/></g>`, 'plan', 'จัดการพื้นที่')
      + K('', 'งบวัสดุระบบน้ำ', f(cost) + ' บาท', cr.length ? `ปั๊ม ${C.hp(Math.max(...D.map(d => d[1].kw)))} แรงม้า` : 'ยังไม่มีแปลงปลูก', !cr.length, 'ราคาตัวอย่าง', it.length ? bar(it.slice(0, 9).reverse(), 5, 9) : '', 'boq', 'ดูรายการวัสดุ')
      + `<section class="card gau blk"><h3>ความมั่นคงของน้ำ</h3><svg class="gg" viewBox="0 0 260 146" role="img" aria-label="มีน้ำพอ ${pct ?? 0} เปอร์เซ็นต์ของที่ต้องใช้"><defs><linearGradient id="gd"><stop stop-color="currentColor" stop-opacity=".45"/><stop offset=".6" stop-color="currentColor"/></linearGradient></defs><g stroke="currentColor" stroke-width="1.6" opacity=".75">${tk}</g><g fill="none" stroke-width="16" stroke-linecap="round"><path d="M${pt(0, 90)}A90 90 0 0 1 ${pt(Math.PI, 90)}" stroke="currentColor" opacity=".16"/>${pv > .01 ? `<path d="M${pt(0, 90)}A90 90 0 0 1 ${pt(A, 90)}" stroke="url(#gd)"/>` : ''}</g><circle cx="${pt(A, 90).split(' ')[0]}" cy="${pt(A, 90).split(' ')[1]}" r="10" fill="var(--blk)" stroke="currentColor" stroke-width="3.500"/><circle cx="${pt(A, 90).split(' ')[0]}" cy="${pt(A, 90).split(' ')[1]}" r="3" fill="currentColor"/><text x="130" y="112" text-anchor="middle" font-size="36" font-weight="600" fill="currentColor">${pct == null ? '–' : pct + '%'}</text><text x="130" y="134" text-anchor="middle" font-size="13.500" fill="var(--mut)">ของน้ำที่ต้องใช้ทั้งปี</text></svg><strong>${pct == null ? 'ยังไม่มีแปลงที่ต้องให้น้ำ' : bad ? `ขาดน้ำ ${f(B.short)} ลบ.ม. ใน ${bad} เดือน` : 'น้ำพอใช้ตลอดปี'}</strong><p>${pct == null ? 'วาดแปลงแล้วเลือกปลูกพืชเพื่อเริ่มคำนวณ' : !bad ? 'บ่อและแหล่งน้ำที่ใส่ไว้รองรับแผนปลูกนี้ได้' : B.enough ? `เพิ่มความจุบ่อเป็นราว ${f(B.req)} ลบ.ม. จะพอใช้` : 'น้ำเข้าทั้งปีน้อยกว่าน้ำที่ใช้และสูญเสีย ต้องหาแหล่งน้ำเพิ่มหรือลดพื้นที่ปลูก'}</p><button class="lk" data-t="balance">ปรับแหล่งน้ำ →</button></section>
<section class="card bars"><div class="top"><div><h3>น้ำรายเดือน</h3><p id="bs1"></p></div><div class="seg"><button data-w="dem">น้ำที่ต้องใช้</button><button data-w="st">น้ำเหลือในบ่อ</button></div></div><div id="bc"></div><div class="lab"></div></section>
<section class="card heat"><div class="top"><h3>แปลงไหนใช้น้ำเมื่อไร</h3><div class="sc">0 ${[0, .25, .5, .75, 1].map(v => `<i style="background:color-mix(in srgb,var(--blk) ${v ? 12 + v * 88 : 0}%,var(--soft))"></i>`).join('')} ${f(hx)} ลบ.ม.</div></div>${hz.length ? `<div class="hg"><span></span>${MON.map(m => `<span class="h">${m}</span>`).join('')}${hz.map(([z, a]) => `<span class="n" title="${esc(z.name)}">${esc(z.name)}</span>${a.map((v, m) => `<i${sh(v)} title="${MON[m]} ${f(v)} ลบ.ม."></i>`).join('')}`).join('')}</div>` : '<p class="note">ยังไม่มีแปลงปลูกพืช</p>'}</section>
<section class="card don"><h3>การใช้พื้นที่</h3><div class="dn"><svg viewBox="-60 -60 120 120" role="img" aria-label="สัดส่วนการใช้พื้นที่"><g fill="none" stroke="var(--blk)" stroke-width="17">${sl.map(a => { const p = a[1] / sum * 100, h = `<circle r="48" pathLength="100" stroke-dasharray="${Math.max(.3, p - 1)} 100" stroke-dashoffset="${-off}" opacity="${a[2]}" transform="rotate(-90)"/>`; off += p; return h }).join('')}</g><text y="0" text-anchor="middle" font-size="19" font-weight="600" fill="var(--ink)">${f(FA / 1600, 1)}</text><text y="16" text-anchor="middle" font-size="11" fill="var(--mut)">ไร่</text></svg><ul>${sl.map(a => `<li><i style="background:var(--blk);opacity:${a[2]}"></i><span>${esc(a[0])}</span><b>${f(a[1] / sum * 100)}%</b></li>`).join('')}</ul></div></section>
<section class="card fix"><div class="top"><h3>สิ่งที่ควรแก้ในแบบ</h3><p>${cr.length ? `สูบรวม ${hm(tot)} ถ้าทุกแปลงให้น้ำวันเดียวกัน จากที่สูบได้ ${f(S.hours, 1)} ชม.` : ''}</p></div><ul>${[...w.map(([z, t]) => `<li><span><b>${esc(z.name)}</b> ${t}</span><button data-goto="${z.id}">แก้ไข</button></li>`), ...(tot > S.hours ? ['<li><span><b>ตารางสูบน้ำ</b> เวลารวมเกินที่สูบได้ต่อวัน ควรสลับวันให้น้ำหรือเพิ่มอัตราไหล</span><button data-t="water">ดูตารางสูบ</button></li>'] : [])].join('') || `<li><span>${cr.length ? 'ทุกแปลงผ่านเกณฑ์แรงดัน อัตราไหล และรอบการให้น้ำ' : 'ยังไม่มีแบบระบบน้ำให้ตรวจ'}</span></li>`}</ul></section>`;
    if (mSel == null) mSel = B.mon.reduce((a, o, i) => o.dem > B.mon[a].dem ? i : a, 0); bars();
  },
  fert(u) {
    if (none('คำนวณปุ๋ย')) return; if (zone()?.use !== 'crop') sel = crops()[0].id; const z = zone(), lv = Object.entries(C.LEVEL).map(([k, v]) => [k, v[0]]);
    if (!u) $('page').innerHTML = `<div class="two"><div><h2>ความต้องการธาตุอาหาร</h2><div class="g" style="margin-top:12px">${Q('sel', 'แปลง', sel, crops().map(z => [z.id, esc(z.name)]), 'w')}${ZN('fn', 'N (กก./ไร่)')}${Q('z.so', 'อินทรียวัตถุในดิน', z.so, lv)}${ZN('fp', 'P₂O₅ (กก./ไร่)')}${Q('z.sp', 'ฟอสฟอรัสในดิน', z.sp, lv)}${ZN('fk', 'K₂O (กก./ไร่)')}${Q('z.sk', 'โพแทสเซียมในดิน', z.sk, lv)}${Q('z.fc', 'ใช้ปุ๋ยสูตรผสมก่อน', z.fc, [['none', 'ไม่ใช้ (แม่ปุ๋ยล้วน)'], ...['f15', 'f16', 'f8', 'f13'].map(k => [k, C.FERT[k].n])])}${ZN('fs', 'แบ่งใส่กี่ครั้ง', 1)}${N('tank', 'ถังผสมปุ๋ย (ลิตร)', S.tank, 'any', 1)}</div><details><summary>ราคาปุ๋ย (บาท/กระสอบ 50 กก.)</summary><div class="g">${Object.entries(C.FERT).map(([k, v]) => `<label for="i-p${k}">${v.n}<input type="number" min="0" step="any" id="i-p${k}" data-p="${k}" value="${S.price[k] ?? PRICE[k]}"></label>`).join('')}</div></details><p class="note">อัตรา N-P-K คิดต่อปี หรือต่อรอบสำหรับพืชอายุสั้น เป็นค่าตั้งต้น ควรแก้ตามผลวิเคราะห์ดินและคำแนะนำของกรมวิชาการเกษตร</p></div><div id="res"></div></div>`;
    const r = C.fert(z, S), all = crops().map(z => C.fert(z, S)), ks = Object.keys(C.FERT).filter(k => all.some(a => a.kg[k])), sum = k => all.reduce((s, a) => s + (a.kg[k] || 0), 0), pr = k => S.price[k] ?? PRICE[k], bags = k => Math.ceil(sum(k) / 50 - 1e-9);
    $('res').innerHTML = `<h2>${esc(z.name)} ใช้ปุ๋ย ${f(r.tot)} กก.</h2>${big([[f(r.tot / r.a, 1), 'กก. ต่อไร่'], [f(r.one, 1), 'กก. ต่อครั้ง ทั้งแปลง'], [f(r.gram, r.gram < 10 ? 1 : 0), 'กรัม ต่อต้นต่อครั้ง']])}${warn(r.w)}${r.set ? `<h3>ให้ปุ๋ยทางระบบน้ำ ต่อชุดวาล์ว</h3>${dl([['ปุ๋ยที่ละลายในถัง', f(r.set, 1) + ' กก.'], ['เวลาฉีดปุ๋ย (ครึ่งหนึ่งของเวลาให้น้ำ)', hm(r.h)], ['อัตราฉีดน้ำปุ๋ย', f(r.inj) + ' ลิตร/ชม.'], ['ความเข้มข้นที่หัวจ่าย', f(r.ppm) + ' มก./ลิตร']])}<p class="note">ให้น้ำเปล่าช่วงหนึ่งในสี่แรก และล้างท่อช่วงหนึ่งในสี่ท้าย</p>` : ''}<h3>ซื้อปุ๋ยทั้งฟาร์ม</h3><table class="stack"><thead><tr><th>ปุ๋ย</th><th>แปลงนี้ (กก.)</th><th>ทั้งฟาร์ม (กก.)</th><th>กระสอบ</th><th>บาท</th></tr></thead><tbody>${ks.map(k => `<tr><td>${C.FERT[k].n}</td><td>${f(r.kg[k] || 0)}</td><td>${f(sum(k))}</td><td>${f(bags(k))}</td><td>${f(bags(k) * pr(k))}</td></tr>`).join('')}<tr><td><b>รวม</b></td><td>${f(r.tot)}</td><td>${f(all.reduce((s, a) => s + a.tot, 0))}</td><td>${f(ks.reduce((s, k) => s + bags(k), 0))}</td><td><b>${f(ks.reduce((s, k) => s + bags(k) * pr(k), 0))}</b></td></tr></tbody></table>`;
  },
  mach(u) {
    if (none('วางแผนเครื่องจักร')) return; const M = S.mach, G = (k, l) => N('mach.' + k, l, M[k], 'any', ...GL.mach[k]), O = (i, k, l, st) => N(`ops.${i}.${k}`, l, S.ops[i][k], st, ...OL[k]);
    if (!u) $('page').innerHTML = `<div id="res"></div><h3>รถแทรกเตอร์และต้นทุน</h3><div class="cols">${G('hp', 'กำลังรถ (แรงม้า)')}${G('price', 'ราคารถและอุปกรณ์ (บาท)')}${G('life', 'อายุใช้งาน (ปี)')}${G('int', 'ดอกเบี้ย (%/ปี)')}${G('fuel', 'ดีเซล (บาท/ลิตร)')}${G('wage', 'ค่าคนขับ (บาท/ชม.)')}${G('hd', 'ทำงาน (ชม./วัน)')}${Q('soil', 'เนื้อดิน', S.soil, ent(SOILS))}</div><h3>งานในหนึ่งปี</h3>${S.ops.map((o, i) => `<div class="op"><div class="cols">${Q(`ops.${i}.op`, 'งาน', o.op, ent(C.OPS))}${Q(`ops.${i}.on`, 'ทำที่', o.on, [['all', 'ทุกแปลงปลูก'], ...crops().map(z => [z.id, esc(z.name)])])}${O(i, 'n', 'จำนวนรอบ', 1)}${O(i, 'w', 'หน้ากว้าง (ม.)')}${O(i, 's', 'ความเร็ว (กม./ชม.)')}${O(i, 'e', 'ประสิทธิภาพ (%)')}${O(i, 'd', C.OPS[o.op].pto ? 'กำลัง PTO (kW/ม.)' : 'แรงฉุด (kN/ม.)')}${O(i, 'hire', 'ค่าจ้าง (บาท/ไร่)')}</div><div class="row"><p id="op${i}" style="flex:1 1 240px"></p><button data-a="opdel" data-i="${i}">ลบงานนี้</button></div></div>`).join('')}<div class="row"><button class="pri" data-a="opadd">เพิ่มงาน</button></div><p class="note">แรงฉุดตั้งต้นอิงดินร่วนเหนียวแล้วปรับตามเนื้อดิน คิดประสิทธิภาพส่งกำลัง 60% และเผื่อกำลังรถ 20% ค่าจ้างและราคาเป็นตัวอย่าง ให้แก้ตามท้องถิ่น</p>`;
    const r = C.mach(S), low = r.hp > M.hp;
    $('res').innerHTML = !S.ops.length ? '<h2>ยังไม่มีงานเครื่องจักร</h2><p class="note">กด "เพิ่มงาน" เพื่อเริ่มวางแผน</p>' : `<h2>${r.own < r.hire ? 'ซื้อรถเองถูกกว่าจ้าง' : 'จ้างถูกกว่าซื้อรถเอง'} ${f(Math.abs(r.own - r.hire))} บาทต่อปี</h2>${big([[f(r.own), 'บาท/ปี ถ้ามีรถเอง'], [f(r.hire), 'บาท/ปี ถ้าจ้าง'], [Number.isFinite(r.even) ? f(r.even) + ' ไร่' : 'ไม่คุ้ม', 'พื้นที่คุ้มทุนของการซื้อรถ'], [f(r.hp) + ' แรงม้า', 'รถเล็กสุดที่ทำได้ทุกงาน'], [f(r.h) + ' ชม.', `เวลาทำงานต่อปี (${f(r.days, 1)} วัน)`], [f(r.fuel) + ' ลิตร', 'ดีเซลต่อปี']])}${low ? `<p class="warn">รถ ${f(M.hp)} แรงม้าไม่พอ งานหนักสุดต้องใช้ราว ${f(r.hp)} แรงม้า ลดหน้ากว้างหรือความเร็ว หรือใช้รถใหญ่ขึ้น</p>` : ''}`;
    r.rows.forEach((o, i) => { const e = $('op' + i); e.textContent = `${f(o.a, 1)} ไร่-รอบ ทำได้ ${f(o.cap, 1)} ไร่/ชม. ใช้ ${hm(o.h)} ต้องการรถ ${f(o.hp)} แรงม้า ค่าน้ำมัน คนขับ และซ่อม ${f(o.var)} บาท`; e.className = o.hp > M.hp ? 'bad' : '' });
  },
  solar(u) {
    if (none('ออกแบบโซลาร์ปั๊ม')) return; const P = S.sol, G = (k, l) => N('sol.' + k, l, P[k], 'any', ...GL.sol[k]);
    if (!u) $('page').innerHTML = `<div class="two"><div><h2>แผงและอินเวอร์เตอร์</h2><div class="g" style="margin-top:12px">${Q('volt', 'อินเวอร์เตอร์ปั๊ม', P.vmin < 400 ? '220' : '380', [['380', '380 V สามเฟส'], ['220', '220 V']])}${Q('sol.vs', 'เทียบกับ', P.vs, [['grid', 'ไฟฟ้า'], ['diesel', 'เครื่องดีเซล']])}${G('wp', 'กำลังแผง (Wp)')}${G('cost', 'ค่าติดตั้ง (บาท/kWp)')}${G('vmp', 'Vmp แผง (V)')}${G('voc', 'Voc แผง (V)')}${G('vmin', 'แรงดัน DC ต่ำสุด (V)')}${G('vmax', 'แรงดัน DC สูงสุด (V)')}${G('pr', 'ประสิทธิภาพระบบ PR (%)')}</div><details><summary>ชั่วโมงแดดสูงสุด (PSH) รายเดือน</summary><div class="g">${MON.map((m, i) => N('psh.' + i, m, S.psh[i], 'any', .5, 9)).join('')}</div></details><p class="note">ต่อปั๊มตรงผ่านอินเวอร์เตอร์ ไม่มีแบตเตอรี่ ค่า PSH เป็นค่าประมาณตามภูมิอากาศที่เลือกในหน้าสมดุลน้ำ ตรวจพิกัดแผงและอินเวอร์เตอร์จากเอกสารผู้ผลิตก่อนสั่งซื้อ</p></div><div id="res"></div></div>`;
    const r = C.solar(S), w = []; if (!r.ns) w.push(`จัดสตริงไม่ได้: ต้องต่ออย่างน้อย ${r.lo} แผงแต่แรงดันสูงสุดรับได้ ${r.hi} แผง เปลี่ยนแผงหรืออินเวอร์เตอร์`);
    if (r.ns && r.N > r.n * 1.4) w.push(`ปั๊มต้องการแค่ ${r.n} แผง แต่แรงดันขั้นต่ำของอินเวอร์เตอร์บังคับให้ใช้ ${r.N} แผง ลองเลือกอินเวอร์เตอร์แรงดันต่ำกว่า`);
    if (r.hrs > 6) w.push(`เฉลี่ยต้องสูบ ${f(r.hrs, 1)} ชม./วัน แต่แดดแรงพอเดินปั๊มเต็มกำลังราว 6 ชม. ควรเพิ่มอัตราไหล หรือสูบขึ้นถังสูงตอนกลางวันแล้วค่อยจ่าย`);
    $('res').innerHTML = `<h2>ใช้แผง ${f(r.N)} แผง รวม ${f(r.kwp, 1)} kWp</h2>${big([[r.ns ? `${r.ns} × ${r.np}` : '–', 'แผงต่ออนุกรม × จำนวนสตริง'], [f(r.area) + ' ตร.ม.', 'พื้นที่ติดตั้งโดยประมาณ'], [f(r.cost), 'บาท ค่าติดตั้ง'], [r.save > 0 ? f(r.pay, 1) + ' ปี' : '–', 'คืนทุน']])}${warn(w)}${dl([['ปั๊มกินไฟสูงสุด', f(r.kw, 2) + ' kW'], ['ต้องการตามกำลังปั๊ม / ตามพลังงานต่อวัน', `${f(r.kP, 1)} / ${f(r.kE, 1)} kWp`], ...(r.ns ? [['แรงดันสตริงตอนแผงร้อน / Voc อากาศเย็น', `${f(r.vmp)} / ${f(r.voc)} V`]] : []), ['พลังงานสูบน้ำต่อปี (หักฝนแล้ว)', f(r.year) + ' kWh'], [P.vs === 'diesel' ? 'ประหยัดค่าน้ำมันต่อปี' : 'ประหยัดค่าไฟต่อปี', f(r.save) + ' บาท']])}<h3>ใช้ไฟจากแผงกี่เปอร์เซ็นต์ในแต่ละเดือน (กรณีไม่มีฝน)</h3>${MON.map((m, i) => { const p = r.day[i] / r.sup[i] * 100; return `<div class="hb"><span>${m} ${f(r.day[i], 1)} kWh/วัน</span><i style="width:${Math.min(100, p)}%"></i><span>${f(p)}%</span></div>` }).join('')}`;
  }
};
/* ---------- วัสดุ ---------- */
function items() {
  const m = new Map(), put = (k, n, q, u) => { const o = m.get(k) || { k, n, q: 0, u }; o.q += q; m.set(k, o) }, cr = S.zones.filter(z => z.use === 'crop'); let kw = 0;
  cr.forEach(z => { const r = C.design(z, S); kw = Math.max(kw, r.kw); if (z.sys !== 'flood') { put(z.sys, 'หัวจ่าย ' + SYS[z.sys].n, r.n, 'หัว'); put(r.lat.n, 'ท่อย่อย ' + r.lat.n, r.latLen * 1.05, 'ม.'); put(r.man_.n, 'ท่อ ' + r.man_.n + ' ยาว 4 ม.', r.manLen * 1.05 / 4, 'ท่อน') } put(r.main_.n, 'ท่อ ' + r.main_.n + ' ยาว 4 ม.', r.mainL * 1.05 / 4, 'ท่อน'); put('valve', 'วาล์วประจำชุด', r.sets, 'ตัว') });
  if (cr.some(z => z.sys !== 'flood')) put('filter', 'ชุดกรองน้ำ', 1, 'ชุด'); if (cr.length) put('pump', `ปั๊มพร้อมมอเตอร์ (${C.hp(kw)} แรงม้า คิดราคาต่อแรงม้า)`, C.hp(kw), 'แรงม้า');
  return [...m.values()].map(o => ({ ...o, q: o.k === 'pump' ? o.q : Math.ceil(o.q - 1e-9), p: S.price[o.k] ?? PRICE[o.k] }));
}
let canSave = null;

function boq() {
  const it = items(); if (!it.length) { $('page').innerHTML = '<h2>ยังไม่มีรายการวัสดุ</h2><p class="note">เพิ่มแปลงปลูกพืชในหน้าผังแปลงก่อน</p>'; return }
  $('page').innerHTML = `<h2 id="bh"></h2><div class="big" id="bs"></div><div class="scroll"><table><thead><tr><th>รายการ</th><th>จำนวน</th><th>หน่วย</th><th>ราคาต่อหน่วย</th><th>รวม (บาท)</th></tr></thead><tbody>${it.map((o, i) => `<tr><td>${o.n}</td><td>${f(o.q, o.k === 'pump' && o.q % 1 ? 2 : 0)}</td><td>${o.u}</td><td><input type="number" min="0" step="any" id="i-pr${i}" data-p="${esc(o.k)}" value="${o.p}" aria-label="ราคา ${esc(o.n)}"></td><td></td></tr>`).join('')}<tr><td>ข้อต่อและอุปกรณ์เบ็ดเตล็ด 10%</td><td></td><td></td><td></td><td></td></tr></tbody></table></div><div class="row" style="margin-top:16px"><button class="pri" id="copy">คัดลอกตาราง</button><button id="csv"${canSave ? '' : ' hidden'}>ดาวน์โหลด CSV</button></div><p class="note">ราคาเป็นตัวอย่าง ให้ใส่ราคาร้านก่อนเสนองบ ความยาวท่อเผื่อเศษ 5% แต่ละแปลงคิดท่อเมนแยกเส้นจากจุดสูบน้ำ ยังไม่รวมค่าแรง ค่าขุดบ่อ และระบบไฟฟ้า</p>`; sums();
}
function sums() {
  const it = items(), sub = it.reduce((s, o) => s + o.q * o.p, 0), a = S.zones.reduce((s, z) => s + (z.use === 'crop' ? C.area(z.pts) : 0), 0), r = $('page').querySelectorAll('tbody tr'); it.forEach((o, i) => r[i].cells[4].textContent = f(o.q * o.p)); r[it.length].cells[4].textContent = f(sub * .1);
  $('bh').textContent = `ค่าวัสดุระบบน้ำราว ${f(sub * 1.1)} บาท`; $('bs').innerHTML = `<div><b>${f(sub * 1.1 / (a / 1600))}</b><span>บาทต่อไร่ปลูก</span></div><div><b>${rai(a)}</b><span>ไร่ปลูกทั้งหมด</span></div>`;
}
const rowsOut = () => { const it = items(), sub = it.reduce((s, o) => s + o.q * o.p, 0); return [['รายการ', 'จำนวน', 'หน่วย', 'ราคาต่อหน่วย', 'รวม'], ...it.map(o => [o.n, o.q, o.u, o.p, o.q * o.p]), ['ข้อต่อและอุปกรณ์เบ็ดเตล็ด 10%', '', '', '', Math.round(sub * .1)], ['รวม', '', '', '', Math.round(sub * 1.1)]] };
/* ---------- รวม ---------- */
function all() {
  if (sel !== 'farm' && !zone()) sel = 'farm'; $('pname').value = S.name; $('ttl').textContent = TT[tab]; $('page').classList.toggle('dash', tab === 'dash'); document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  const pl = tab === 'plan' || tab === 'water'; $('work').hidden = !pl; $('page').hidden = pl;['t-rect', 't-poly'].forEach(i => $(i).hidden = tab === 'water'); btns(); if (pl) $('page').innerHTML = ''; else $('form').innerHTML = ''; if (pl) { form(); out(); hint(); draw() } else page();
}
const soft = () => X[tab] ? X[tab](1) : tab === 'balance' ? bal() : tab === 'boq' ? sums() : (out(), draw());
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.p) { S.price[t.dataset.p] = Math.max(0, +t.value || 0); commit(); return soft() } const k = t.dataset.k; if (!k) return; let v = t.value;
  if (k === 'sel') { sel = v; if (X[tab]) page(); else form(); return soft() }
  if (k === 'pts') { const p = v.trim().split(/\n+/).map(l => l.trim().split(/[\s,;]+/).map(Number)); if (p.length < 3 || p.some(a => a.length !== 2 || !a.every(Number.isFinite))) return say('พิกัดต้องมีอย่างน้อย 3 บรรทัด บรรทัดละ x, y'); if (zone()) zone().pts = p; else S.farm = p; commit(); out(); return fit() }
  const num = t.type === 'number'; if (num) { if (v === '' || !Number.isFinite(+v)) v = t.defaultValue; v = +v; if (t.min !== '') v = Math.max(+t.min, v); if (t.max !== '') v = Math.min(+t.max, v); if (t.step === '1') v = Math.round(v); t.value = v; t.defaultValue = v }
  const z = zone(), s = k.split('.');
  if (s[0] === 'z') {
    if (s[1] === 'crop') { const nm = Object.values(CROPS).some(c => z.name === c.n); Object.assign(z, cropDef(v)); if (nm || /^แปลงที่ /.test(z.name)) z.name = CROPS[v].n } else if (s[1] === 'sys') Object.assign(z, sysDef(v, z)); else z[s[1]] = s[1] === 'm0' ? +v : v;
    if (s[1] === 'use' && v !== 'crop' && /^แปลงที่ /.test(z.name)) z.name = USES[v].n;
  } else { let o = S; s.slice(0, -1).forEach(x => o = o[x]); o[s[s.length - 1]] = v; if (s[0] === 'ops' && s[2] === 'op') S.ops[s[1]] = { ...opDef(v), on: o.on } }
  if (k === 'clim') { S.eto = CLIM[v].eto.slice(); S.rain = CLIM[v].rain.slice(); S.psh = C.PSH[v].slice() }
  if (k === 'volt') { delete S.volt; Object.assign(S.sol, v === '220' ? { vmin: 280, vmax: 450 } : { vmin: 540, vmax: 800 }) }
  commit(); if (k === 'volt' || (s[0] === 'ops' && s[2] === 'op')) { page(); $('i-' + k)?.focus() } else if (k === 'clim') { page(); $('i-clim').focus() } else { if (['z.crop', 'z.sys', 'z.use'].includes(k)) { form(); $('i-' + k)?.focus() } soft() }
});
$('pname').addEventListener('change', e => { S.name = e.target.value.trim() || 'ไม่มีชื่อ'; e.target.value = S.name; commit() });
const saveFile = async (filename, data) => { try { await canSave.save({ filename, data }) } catch { say('ยังไม่ได้บันทึกไฟล์') } };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, z = zone();
  if (d.mo) return pick(+d.mo); if (d.w) { mode = d.w; return bars() }
  if (d.goto) { sel = d.goto; d.t || (tab = 'water'); all(); fit(); return scrollTo(0, 0) }
  if (d.t) { scrollTo(0, 0); if (tool !== 'sel') setTool('sel'); tab = d.t; all(); if (!$('work').hidden) fit() } else if (d.tool) setTool(d.tool);
  else if (d.s) { sel = d.s; form(); out(); draw(); if (innerWidth <= 820) $('form').scrollIntoView({ block: 'nearest' }) }
  else if (d.a === 'design') { tab = 'water'; all(); fit() }
  else if (d.a === 'bgdel') { S.bg = null; commit(); all() }
  else if (d.a === 'opadd') { if (S.ops.length < 20) S.ops.push(opDef('disk')); commit(); page() }
  else if (d.a === 'opdel') { S.ops.splice(+d.i, 1); commit(); page() }
  else if (d.a === 'del') { S.zones = S.zones.filter(a => a !== z); sel = 'farm'; commit(); all(); say('ลบแล้ว กด "เลิกทำ" เพื่อเอากลับ') }
  else if (d.a === 'dup') { let i = 1; while (S.zones.some(a => a.id === 'z' + i)) i++; S.zones.push({ ...z, id: 'z' + i, name: (z.name + ' (สำเนา)').slice(0, 60), pts: z.pts.map(p => [p[0] + 10, p[1] - 10]) }); sel = 'z' + i; commit(); all() }
  else ({ undo: () => step(hist, fut), redo: () => step(fut, hist), zin: () => zoom(1.3), zout: () => zoom(1 / 1.3), mode: () => { const h = document.documentElement, dk = h.dataset.mode ? h.dataset.mode === 'dark' : h.dataset.theme ? h.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; h.dataset.mode = dk ? 'light' : 'dark'; try { localStorage.setItem(KEY + '-mode', h.dataset.mode) } catch { } }, fit, done: closePoly, calok: calib,
    fresh: () => { window.Cloud?.detach(); S = { ...base(), name: 'โครงการใหม่', farm: [[0, 0], [100, 0], [100, 80], [0, 80]], src: [10, 10], zones: [], ops: [], catch: 0 }; sel = 'farm'; tab = 'plan'; commit(); all(); fit(); say('เริ่มโครงการเปล่าแล้ว กด "เลิกทำ" เพื่อกลับ') },
    save: () => saveFile((S.name.replace(/[\\/:*?"<>|]/g, '-') || 'farm') + '.json', JSON.stringify(S.bg && BG ? { ...S, bgImage: BG } : S)),
    csv: () => saveFile('boq.csv', '\ufeff' + rowsOut().map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join()).join('\r\n')),
    copy: () => navigator.clipboard.writeText(rowsOut().map(r => r.join('\t')).join('\n')).then(() => say('คัดลอกแล้ว วางใน Excel ได้เลย'), () => say('คัดลอกไม่สำเร็จ')) })[b.id]?.();
});
document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? step(fut, hist) : step(hist, fut) } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); step(fut, hist) } else if (k === 'escape') setTool('sel'); else if (k === 'enter' && tool === 'poly' && e.target.tagName !== 'BUTTON') closePoly() });
document.addEventListener('change', e => { if (e.target.id === 'bgf' && e.target.files[0]) loadBG(e.target.files[0]) });
$('open').addEventListener('change', async e => { const x = e.target.files[0]; e.target.value = ''; if (!x) return; try { const j = JSON.parse(await x.text()), n = norm(j); window.Cloud?.detach(); S = n; if (S.bg) { if (setBG(j.bgImage)) keepBG(); else S.bg = null } sel = S.zones[0]?.id || 'farm'; tab = 'plan'; commit(); all(); fit() } catch { say('อ่านไฟล์นี้ไม่ได้ ต้องเป็นไฟล์ .json ที่บันทึกจากหน้านี้') } });
function start(d) {
  try { const m = localStorage.getItem(KEY + '-mode'); if (m === 'dark' || m === 'light') document.documentElement.dataset.mode = m } catch { }
  let o = d?.S; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)) } catch { }
  try { S = norm(o) } catch { S = base() } try { setBG(localStorage.getItem(KEY + '-bg')) } catch { } if (!BG) S.bg = null; if (d?.tab) tab = d.tab; sel = d?.sel || S.zones[0]?.id || 'farm'; last = JSON.stringify(S); setToolInit(); all(); fit();
}
const setToolInit = () => setTool('sel'), ro = new ResizeObserver(() => { if (S) { draw(); chart() } }); let bw = 0; const rw = new ResizeObserver(() => { if (S && Math.abs(svg.clientWidth - bw) > 40) { bw = svg.clientWidth; if (bw) fit() } }); 
canSave = { async save({ filename, data }) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })); a.href = u; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) } };
$('save').hidden = false;
start({});
ro.observe($('page')); rw.observe(svg);
// จุดต่อกับ cloud.js
window.FarmApp = {
  get: () => ({ data: JSON.parse(last), bg: S.bg ? BG : null }), say,
  load(j, bg) { const n = norm(j); if (n.bg && !setBG(bg)) n.bg = null; S = n; if (S.bg) try { localStorage.setItem(KEY + '-bg', BG) } catch { } hist = []; fut = []; last = JSON.stringify(S); try { localStorage.setItem(KEY, last) } catch { } sel = S.zones[0]?.id || 'farm'; tab = 'dash'; setTool('sel'); all() },
  reset() { BG = null; try { localStorage.removeItem(KEY + '-bg') } catch { } this.load(base()) }
};
}
