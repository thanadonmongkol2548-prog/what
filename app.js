{
const C = Calc, { CROPS, USES, SYS, SOILS, CLIM } = C, $ = i => document.getElementById(i), KEY = 'agri-plan-v1';
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const f = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('th-TH-u-nu-latn', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rai = a => { const w = Math.round(a / 4); return `${f(Math.floor(w / 400))}-${Math.floor(w % 400 / 100)}-${w % 100}` };
const hm = h => { const m = Math.round(h * 60); return m < 60 ? `${m} นาที` : `${Math.floor(m / 60)} ชม.${m % 60 ? ` ${m % 60} นาที` : ''}` };
// รายการที่ใส่ราคาได้ ไม่มีราคาตั้งต้น ผู้ใช้ต้องใส่ราคาจริงเอง
const PRICED = ['drip', 'mini', 'spr', 'PE 16 มม.', 'PE 20 มม.', 'PE 25 มม.', 'PE 32 มม.', 'PVC ¾"', 'PVC 1"', 'PVC 1¼"', 'PVC 1½"', 'PVC 2"', 'PVC 2½"', 'PVC 3"', 'PVC 4"', 'PVC 5"', 'PVC 6"', 'valve', 'filter', 'pump', ...Object.keys(C.FERT)];
const nul = ks => Object.fromEntries(ks.map(k => [k, null])), SEL = ['use', 'crop', 'sys', 'feed', 'so', 'sp', 'sk', 'fc'];
const mk = (id, name, pts, use = '') => ({ id, name, pts, ...Object.fromEntries(SEL.map(k => [k, ''])), ...nul(Object.keys(LIM)), use });
const newOp = () => ({ op: '', on: '', ...nul(Object.keys(OL)) }), FARM = ['qsrc', 'hours', 'suction', 'eff', 'tariff', 'catch', 'runoff', 'inflow', 'seep', 'tank'];
const base = () => ({ name: 'โครงการใหม่', farm: [], src: null, soil: '', clim: '', ...nul(FARM), eto: Array(12).fill(null), rain: Array(12).fill(null), psh: Array(12).fill(null), bg: null, mach: nul(Object.keys(GL.mach)), sol: { ...nul(Object.keys(GL.sol)), vs: '' }, ops: [], price: {}, tools: Tools.base(), zones: [] });
// ค่าอ้างอิงของช่อง k (มีเฉพาะเมื่อเลือกพืช วิธีให้น้ำ ภาค หรืองานแล้ว) ใส่ให้ก็ต่อเมื่อผู้ใช้กดปุ่ม
const CK = ['rs', 'ps', 'kc', 'cov', 'root', 'p', 'm0', 'len'], NK = ['fn', 'fp', 'fk'], WK = ['q', 'h', 'ea', 'se', 'sl'];
function ref(k, z = zone(), o = S) {
  const [a, b, c] = k.split('.');
  if (a === 'z' && z) {
    if (CK.includes(b)) return CROPS[z.crop]?.[b]; if (NK.includes(b)) return C.NPK[z.crop]?.[NK.indexOf(b)]; const s = SYS[z.sys]; if (!s) return;
    if (z.sys === 'flood') return b === 'ea' ? s.ea : undefined; if (['q', 'h', 'ea'].includes(b)) return s[b];
    if (b === 'se') return s.se || (z.ps ? Math.max(z.ps, 3) : undefined); if (b === 'sl') return s.sl || (z.rs ? (z.sys === 'mini' ? Math.max(z.rs, 3) : z.rs) : undefined); return;
  }
  if (a === 'eto' || a === 'rain') return CLIM[o.clim]?.[a][b]; if (a === 'psh') return C.PSH[o.clim]?.[b]; if (a === 'ops' && 'wsed'.includes(c)) return C.OPS[o.ops[b].op]?.[c]; if (k === 'sol.pr') return 75; if (a === 'tools') return Tools.ref(b, c, o);
}
const get = k => { const s = k.split('.'); return s[0] === 'z' ? zone()?.[s[1]] : s.reduce((o, x) => o?.[x], S) }, put = (k, v) => { const s = k.split('.'); if (s[0] === 'z') zone()[s[1]] = v; else s.slice(0, -1).reduce((o, x) => o[x], S)[s[s.length - 1]] = v };
const refBtn = (keys, t) => `<button type="button" data-a="ref" data-keys="${keys.join()}">${t}</button>`, M12 = p => MON.map((_, i) => p + '.' + i);
// ตรวจค่าที่อ่านจากไฟล์หรือเครื่อง ช่องที่ไม่มีค่าหรือผิดให้เป็นช่องว่าง
function norm(o) {
  const num = (v, lo = -1e6, hi = 1e7) => v != null && v !== '' && Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : null, pick = (v, set) => v && Object.hasOwn(set, v) ? v : '';
  const poly = p => Array.isArray(p) && p.length > 2 && p.every(a => Array.isArray(a) && Number.isFinite(a[0]) && Number.isFinite(a[1])) ? p.map(a => [+a[0], +a[1]]) : null;
  if (!o || !Array.isArray(o.zones) || !Array.isArray(o.farm)) throw Error('bad');
  const r = { ...base(), name: String(o.name ?? 'ไม่มีชื่อ').slice(0, 80), farm: poly(o.farm) || [], src: Array.isArray(o.src) && o.src.length === 2 && o.src.every(Number.isFinite) ? [o.src[0], o.src[1]] : null, soil: pick(o.soil, SOILS), clim: pick(o.clim, CLIM) };
  for (const k of FARM) r[k] = num(o[k], k === 'qsrc' || k === 'hours' ? .1 : k === 'eff' || k === 'tank' ? 1 : 0);
  for (const g in GL) for (const k in GL[g]) r[g][k] = num(o[g]?.[k], ...GL[g][k]); r.sol.vs = pick(o.sol?.vs, { grid: 1, diesel: 1 });
  r.psh = r.psh.map((_, i) => num(o.psh?.[i], .5, 9)); for (const k of ['eto', 'rain']) r[k] = r[k].map((_, i) => num(o[k]?.[i], 0, 2000));
  r.tools = Tools.norm(o.tools, num);
  const b = o.bg; r.bg = b && +b.w > 0 && +b.h > 0 && +b.m > 0 ? { x: num(b.x) ?? 0, y: num(b.y) ?? 0, w: +b.w, h: +b.h, m: +b.m, rot: num(b.rot, -180, 180) ?? 0, op: num(b.op, 10, 100) ?? 100 } : null;
  for (const k of PRICED) { const v = num(o.price?.[k], 0); if (v != null) r.price[k] = v }
  r.zones = o.zones.filter(z => z && poly(z.pts)).slice(0, 60).map((z, i) => {
    const n = { ...mk('z' + (i + 1), String(z.name ?? '').slice(0, 60), poly(z.pts)), use: pick(z.use, { crop: 1, ...USES }), crop: pick(z.crop, CROPS), sys: pick(z.sys, SYS), feed: pick(z.feed, FEED), fc: z.fc === 'none' ? 'none' : pick(z.fc, C.FERT), old: z.id };
    for (const k of ['so', 'sp', 'sk']) n[k] = pick(z[k], C.LEVEL); for (const k in LIM) { n[k] = num(z[k], ...LIM[k]); if (n[k] != null && INT.includes(k)) n[k] = Math.round(n[k]) } return n;
  });
  r.ops = (Array.isArray(o.ops) ? o.ops : []).filter(Boolean).slice(0, 20).map(p => { const n = { op: pick(p.op, C.OPS), on: '' }; for (const k in OL) n[k] = num(p[k], ...OL[k]); n.on = p.on === 'all' ? 'all' : r.zones.find(z => z.old === p.on)?.id || ''; return n }); r.zones.forEach(z => delete z.old);
  return r;
}
const FEED = { start: 'ต้นแถว', mid: 'กลางแถว', end: 'ปลายอีกด้าน' }, INT = ['sets', 'm0', 'len', 'int', 'fs'];
const GL = { mach: { hp: [5, 500], price: [0, 2e7], life: [1, 40], int: [0, 30], fuel: [0, 200], wage: [0, 2000], hd: [1, 24] }, sol: { pr: [30, 95], wp: [50, 900], vmp: [10, 100], voc: [10, 120], vmin: [10, 1500], vmax: [20, 1500], cost: [0, 200000] } };
const OL = { w: [.2, 40], s: [.5, 25], e: [10, 100], d: [.1, 60], n: [1, 50], hire: [0, 5000] };
const LIM = { fn: [0, 200], fp: [0, 200], fk: [0, 200], fs: [1, 100], rs: [.1, 50], ps: [.05, 50], kc: [.1, 2], cov: [5, 100], root: [.1, 3], p: [.1, .9], m0: [0, 11], len: [1, 12], q: [.1, 50000], h: [1, 80], ea: [20, 100], se: [.1, 60], sl: [.2, 60], d: [.3, 15], slope: [0, 5], ang: [-90, 90], sets: [1, 60], int: [1, 30], dz: [-50, 200], hrs: [.5, 24] };

let BG = null, S, sel = 'farm', tab = 'dash', tool = 'sel', V = { x: 0, y: 0, s: 3 }, draft = null, hist = [], fut = [], last = '';
const zone = () => S.zones.find(z => z.id === sel);
const persist = () => { try { localStorage.setItem(KEY, last) } catch { } window.Cloud?.changed() };
function commit() { const j = JSON.stringify(S); if (j === last) return; hist.push(last); if (hist.length > 100) hist.shift(); fut = []; last = j; persist(); btns() }
function step(from, to) { if (!from.length) return; to.push(last); last = from.pop(); S = JSON.parse(last); persist(); draft = null; all() }
const btns = () => { $('chip').textContent = S.farm.length ? `${S.zones.length} แปลง · ${rai(C.area(S.farm))} ไร่` : 'ยังไม่ได้วาดฟาร์ม'; $('undo').disabled = !hist.length; $('redo').disabled = !fut.length };
let mt; const say = t => { $('msg').textContent = t; $('msg').hidden = false; clearTimeout(mt); mt = setTimeout(() => $('msg').hidden = true, 4000) };

/* ---------- ผัง ---------- */
const svg = $('plan'), px = p => [(p[0] - V.x) * V.s, (V.y - p[1]) * V.s], wd = (x, y) => [x / V.s + V.x, V.y - y / V.s], snap = p => p.map(v => Math.round(v * 2) / 2), P = a => a.map(p => px(p).map(v => v.toFixed(1)).join()).join(' ');
const color = z => (z.use === 'crop' ? CROPS[z.crop]?.c : USES[z.use]?.c) || '#b5b3ae';
function fit() {
  let p = [S.farm, ...S.zones.map(z => z.pts), S.src ? [S.src] : []].flat(); if (p.length < 2) p = [[0, 0], [200, 140]]; const xs = p.map(a => a[0]), ys = p.map(a => a[1]), W = svg.clientWidth || 600, H = svg.clientHeight || 440, x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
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
  if (tab === 'water') for (const z of S.zones) if (z.use === 'crop' && !miss(REQ.design(z, S)).length) {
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
  if (S.src) { const s = px(S.src); h += `<g data-src="1" style="cursor:move"><circle cx="${s[0]}" cy="${s[1]}" r="15" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/><path d="M${s[0]} ${s[1] - 8}c8 9 5 15 0 15s-8-6 0-15" fill="var(--bg)"/></g><text x="${s[0]}" y="${s[1] + 30}" text-anchor="middle" font-size="13" pointer-events="none">จุดสูบน้ำ</text>` }
  if (draft?.m) h += `<polyline points="${P(draft.m)}" stroke="var(--hot)" stroke-width="3"/>` + draft.m.map(p => `<circle cx="${px(p)[0]}" cy="${px(p)[1]}" r="7" fill="var(--hot)" stroke="var(--bg)" stroke-width="2"/>`).join('');
  else if (draft) h += draft.r ? `<polygon points="${P(rectPts(draft.r))}" fill="var(--hot)" fill-opacity=".2" stroke="var(--hot)" stroke-width="2"/><text x="${px(draft.r[1])[0]}" y="${px(draft.r[1])[1] - 12}" text-anchor="middle" font-size="14">${f(Math.abs(draft.r[0][0] - draft.r[1][0]), 1)} × ${f(Math.abs(draft.r[0][1] - draft.r[1][1]), 1)} ม.</text>` : `<polyline points="${P([...draft.p, ...(draft.c ? [draft.c] : [])])}" fill="var(--hot)" fill-opacity=".15" stroke="var(--hot)" stroke-width="2"/>` + draft.p.map(p => `<circle cx="${px(p)[0]}" cy="${px(p)[1]}" r="6" fill="var(--hot)"/>`).join('');
  h += `<g stroke="var(--ink)" stroke-width="2" fill="none"><path d="M16 ${H - 22}v6h${gs * V.s}v-6"/><path d="M${W - 26} 44V16l-6 10m6-10l6 10"/></g><text x="20" y="${H - 26}" font-size="13">${f(gs)} ม.</text><text x="${W - 26}" y="60" text-anchor="middle" font-size="13">น.</text>`;
  svg.innerHTML = h;
}
const rectPts = ([a, b]) => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
function add(pts) {
  if (!S.farm.length) { S.farm = pts; sel = 'farm'; draft = null; setTool('sel'); commit(); all(); fit(); return say('ได้ขอบเขตฟาร์มแล้ว ต่อไปวาดแปลงข้างใน') }
  let i = 1; while (S.zones.some(z => z.id === 'z' + i)) i++;
  S.zones.push(mk('z' + i, 'แปลงที่ ' + (S.zones.length + 1), pts)); sel = 'z' + i; draft = null; setTool('sel'); commit(); all();
}
function setTool(t) { tool = t; draft = null; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); svg.classList.toggle('draw', t !== 'sel'); $('done').hidden = t !== 'poly'; $('calbar').hidden = true; hint(); draw() }
const hint = () => $('hint').textContent = tool === 'cal' ? 'แตะ 2 จุดบนภาพที่รู้ระยะจริง เช่น ความยาวรั้วหรือถนน แล้วใส่ระยะ' : tool === 'bgm' ? 'ลากเพื่อเลื่อนภาพให้ตรงกับผัง เสร็จแล้วกด "เลือก / ย้าย"' : tool === 'src' ? 'แตะตำแหน่งปั๊มหรือแหล่งน้ำบนผัง' : !S.farm.length && tool !== 'sel' ? (tool === 'rect' ? 'วาดขอบเขตฟาร์มก่อน: ลากจากมุมหนึ่งไปอีกมุมหนึ่ง' : 'วาดขอบเขตฟาร์มก่อน: แตะทีละมุม แล้วแตะมุมแรกหรือกด "ปิดรูป"') : !S.farm.length ? 'ยังไม่มีผัง กด "วาดสี่เหลี่ยม" หรือ "วาดหลายเหลี่ยม" เพื่อวาดขอบเขตฟาร์ม หรือวางพิกัดรังวัดในช่องพิกัดหมุด' : tool === 'rect' ? 'ลากบนผังจากมุมหนึ่งไปอีกมุมหนึ่ง' : tool === 'poly' ? 'แตะทีละมุม แล้วแตะมุมแรกหรือกด "ปิดรูป" เพื่อจบ' : tab === 'plan' ? 'ลากมุมสีส้มเพื่อปรับรูป ลากจุดกลางเส้นเพื่อเพิ่มมุม ดับเบิลคลิกมุมเพื่อลบ ลากพื้นว่างเพื่อเลื่อนผัง' : 'วงกลมขาวคือวาล์ว เส้นหนาคือท่อรอง เส้นบางคือท่อย่อย เส้นส้มคือท่อเมน ลากจุดสูบน้ำได้';
const closePoly = () => { if (draft?.p?.length > 2 && C.area(draft.p) > 1) add(draft.p); else say('ต้องมีอย่างน้อย 3 มุม') };
const ptr = new Map(); let drag = null, pinch = 0;
const loc = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
svg.addEventListener('pointerdown', e => {
  const p = loc(e), w = wd(...p), t = e.target.closest('[data-v],[data-m],[data-src],[data-z]'), d = t?.dataset || {}; svg.setPointerCapture(e.pointerId); ptr.set(e.pointerId, p);
  if (ptr.size === 2) { if (drag?.moved && drag.k !== 'pan') commit(); drag = null; if (draft?.r) draft = null; const [a, b] = [...ptr.values()]; pinch = C.dist(a, b); return }
  if (tool === 'rect') { const q = snap(w); draft = { r: [q, q] }; drag = { k: 'rect' }; return }
  if (tool === 'poly') { drag = { k: 'polyp', p }; return }
  if (tool === 'cal') { drag = { k: 'cal' }; return }
  if (tool === 'src') { drag = { k: 'srcp' }; return }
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
  else if (d.k === 'srcp') { S.src = snap(wd(...p)); setTool('sel'); commit(); all(); say('วางจุดสูบน้ำแล้ว ลากเพื่อย้ายได้') }
  else if (d.k === 'cal') { if (!draft?.m || draft.m.length > 1) draft = { m: [] }; draft.m.push(wd(...p)); draw(); $('calbar').hidden = draft.m.length < 2; if (draft.m.length === 2) $('cald').focus() }
  else if (d.k === 'pan') { if (!d.moved && d.z) { sel = d.z; if (tab === 'water' && d.z === 'farm') sel = zone()?.id || sel; all() } }
  else if (d.moved) { commit(); form(); out(); draw() }
};
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
svg.addEventListener('dblclick', e => { const v = e.target.dataset?.v, pts = sel === 'farm' ? S.farm : zone()?.pts; if (v != null && tool === 'sel') { if (pts.length > 3) { pts.splice(+v, 1); commit(); form(); out(); draw() } else say('รูปต้องมีอย่างน้อย 3 มุม') } });
svg.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), ...loc(e)) }, { passive: false });

/* ---------- ฟอร์ม ---------- */
const REQ = C.REQ, miss = C.gap;
const LB = { 'z.use': 'ใช้พื้นที่เป็น', 'z.crop': 'พืช', 'z.rs': 'ระยะแถว (ม.)', 'z.ps': 'ระยะต้น (ม.)', 'z.m0': 'เริ่มปลูก', 'z.len': 'จำนวนเดือน', 'z.d': 'ลึก (ม.)', 'z.slope': 'ลาดข้าง 1 : ?', 'z.sys': 'วิธีให้น้ำ', 'z.hrs': 'ชั่วโมงสูบต่อรอบ', 'z.int': 'ให้น้ำทุกกี่วัน', 'z.q': 'อัตราจ่ายต่อหัว (ลิตร/ชม.)', 'z.h': 'แรงดันใช้งาน (ม.น้ำ)', 'z.se': 'ระยะหัวจ่าย (ม.)', 'z.sl': 'ระยะท่อย่อย (ม.)', 'z.sets': 'แบ่งชุดวาล์ว', 'z.ang': 'แนวท่อย่อย (องศา)', 'z.feed': 'จ่ายเข้าท่อย่อยที่', 'z.kc': 'Kc ช่วงสูงสุด', 'z.cov': 'ร่มเงาทรงพุ่ม (%)', 'z.root': 'ความลึกราก (ม.)', 'z.p': 'สัดส่วนน้ำที่ยอมให้ลด (0.1–0.9)', 'z.ea': 'ประสิทธิภาพให้น้ำ (%)', 'z.dz': 'แปลงสูงกว่าจุดสูบ (ม.)', 'z.fn': 'N (กก./ไร่)', 'z.fp': 'P₂O₅ (กก./ไร่)', 'z.fk': 'K₂O (กก./ไร่)', 'z.so': 'อินทรียวัตถุในดิน', 'z.sp': 'ฟอสฟอรัสในดิน', 'z.sk': 'โพแทสเซียมในดิน', 'z.fc': 'ใช้ปุ๋ยสูตรผสมก่อน', 'z.fs': 'แบ่งใส่กี่ครั้ง',
  soil: 'เนื้อดิน', qsrc: 'แหล่งน้ำจ่ายได้ (ลบ.ม./ชม.)', hours: 'สูบได้ (ชม./วัน)', suction: 'ระยะดูด (ม.)', eff: 'ประสิทธิภาพปั๊มรวม (%)', tariff: 'ค่าไฟ (บาท/หน่วย)', catch: 'พื้นที่รับน้ำเข้าบ่อ (ไร่)', runoff: 'สัมประสิทธิ์น้ำท่า (%)', inflow: 'น้ำจากคลอง/บาดาล (ลบ.ม./เดือน)', seep: 'รั่วซึมบ่อ (มม./วัน)', tank: 'ถังผสมปุ๋ย (ลิตร)', farm: 'วาดขอบเขตฟาร์ม', src: 'วางจุดสูบน้ำบนผัง', nocrop: 'วาดแปลงแล้วเลือก "ปลูกพืช"', ops: 'เพิ่มงานเครื่องจักร', eto: 'ETo', rain: 'ฝน', psh: 'ชั่วโมงแดด PSH',
  'mach.hp': 'กำลังรถ (แรงม้า)', 'mach.price': 'ราคารถและอุปกรณ์ (บาท)', 'mach.life': 'อายุใช้งาน (ปี)', 'mach.int': 'ดอกเบี้ย (%/ปี)', 'mach.fuel': 'ดีเซล (บาท/ลิตร)', 'mach.wage': 'ค่าคนขับ (บาท/ชม.)', 'mach.hd': 'ทำงาน (ชม./วัน)',
  'sol.wp': 'กำลังแผง (Wp)', 'sol.cost': 'ค่าติดตั้ง (บาท/kWp)', 'sol.vmp': 'Vmp แผง (V)', 'sol.voc': 'Voc แผง (V)', 'sol.vmin': 'แรงดัน DC ต่ำสุด (V)', 'sol.vmax': 'แรงดัน DC สูงสุด (V)', 'sol.pr': 'ประสิทธิภาพระบบ PR (%)', 'sol.vs': 'เทียบกับ', ...Tools.labels };
const N = (k, l, st = 'any', lo, hi) => { const v = get(k), r = ref(k); return `<label for="i-${k}">${l}<input type="number" id="i-${k}" data-k="${k}" value="${v ?? ''}" step="${st}"${r != null ? ` placeholder="อ้างอิง ${r}"` : ''}${lo != null ? ` min="${lo}"` : ''}${hi != null ? ` max="${hi}"` : ''}></label>` };
const ZN = k => N('z.' + k, LB['z.' + k], INT.includes(k) ? 1 : 'any', ...LIM[k]), FN = (k, lo, hi) => N(k, LB[k], 'any', lo, hi);
const Q = (k, l, v, opts, cls = '', blank = 1) => `<label for="i-${k}" class="${cls}">${l}<select id="i-${k}" data-k="${k}">${blank ? '<option value="">– เลือก –</option>' : ''}${opts.map(([a, b]) => `<option value="${a}"${v != null && v !== '' && a == v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`, ZQ = (k, opts, cls) => Q('z.' + k, LB['z.' + k], zone()[k], opts, cls);
const ent = o => Object.entries(o).map(([k, v]) => [k, v.n ?? v]);
/* ---------- ช่องที่ยังขาด ---------- */
const HOME = [[/^z\.(use|crop|rs|ps|m0|len|d|slope)$|^(farm|src|nocrop)$/, 'plan'], [/^(eto|rain|catch|runoff|inflow|seep)/, 'balance'], [/^z\.(f.|s[opk])$|^tank$|^price\.f(\d|0)/, 'fert'], [/^(mach|ops)/, 'mach'], [/^(sol|psh)/, 'solar'], [/^price\./, 'boq'], [/^tools\./, 'tools']];
const home = k => k === 'z.feed' ? 'water' : (HOME.find(h => h[0].test(k)) || [0, 'water'])[1];
const lab = k => { const [a, b, c] = k.split('.'); return LB[k] || (a === 'ops' ? { op: 'ชนิดงาน', on: 'ทำที่', n: 'จำนวนรอบ', w: 'หน้ากว้าง', s: 'ความเร็ว', e: 'ประสิทธิภาพ', d: 'แรงฉุด / กำลัง', hire: 'ค่าจ้าง' }[c] : MON[b] ? `${LB[a]} ${MON[b]}` : k) };
const START = ['farm', 'nocrop'], left = m => START.includes(m[0].k) ? 'เริ่มจากวาดแปลง' : `เหลือ ${m.length} ช่อง`; let goes = [];
// กล่องบอกว่าขาดช่องไหน กดแล้วพาไปที่ช่องนั้น
function needs(m, what) {
  const g = new Map(), here = tab === 'plan' || tab === 'water' || tab === 'fert';
  for (const o of m) { const [a, b] = o.k.split('.'), key = o.z && !(here && o.z === sel) ? 'z' + o.z + home(o.k) : ['eto', 'rain', 'psh'].includes(a) ? a : a === 'ops' && b ? 'ops' + b : o.k; g.has(key) ? g.get(key).push(o) : g.set(key, [o]) }
  const btn = [...g.values()].map(a => { const o = a[0], z = o.z && !(here && o.z === sel) && S.zones.find(z => z.id === o.z), p = o.k.split('.'), n = a.length; goes.push(o); return `<button type="button" data-go="${goes.length - 1}">${z ? `${esc(z.name)}: ${n > 1 ? `${n} ช่อง (${TT[home(o.k)]})` : lab(o.k)}` : n > 1 && p[0] === 'ops' ? `งานที่ ${+p[1] + 1}: ${n} ช่อง` : n > 1 ? `${LB[p[0]]} ${n} เดือน` : o.price ? 'ราคา ' + esc(o.price) : lab(o.k)}</button>` }).join('');
  return `<div class="needs"><b>${START.includes(m[0].k) ? what + ' เริ่มจากขั้นนี้' : `${what} ต้องกรอกอีก ${m.length} ช่อง`}</b><div class="row">${btn}</div></div>`;
}
function go(o) {
  const find = () => o.k.startsWith('price.') ? [...document.querySelectorAll('[data-p]')].find(e => e.dataset.p === o.k.slice(6)) : $('i-' + o.k); if (o.z) sel = o.z;
  if (o.k === 'src' && tab === 'water') return setTool('src'); if (!find() || o.z) { if (!find()) tab = home(o.k); all(); if (!$('work').hidden) fit() }
  if (o.k === 'farm') { sel = 'farm'; all(); return setTool('poly') } if (o.k === 'nocrop') return S.farm.length ? setTool('rect') : go({ k: 'farm' }); if (o.k === 'src') return setTool('src');
  const e = find(); if (!e) return; const d = e.closest('details'); if (d) d.open = true; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' });
}
// ส่วนที่เริ่มกรอกแล้วแต่ยังไม่ครบ ให้ขึ้นกรอบเตือนที่ช่องว่าง
const grp = o => { const [a, b] = o.k.split('.'); return a === 'ops' ? 'ops' + b : ['z', 'eto', 'rain', 'psh', 'sol', 'mach'].includes(a) ? a : ['catch', 'runoff', 'inflow', 'seep'].includes(a) ? 'bal' : a === 'price' ? 'price' : a === 'tools' ? 'tools' : 'farm' };
function mark() {
  const z = zone(), L = tab === 'plan' ? REQ.plan(S).filter(o => o.z === sel) : tab === 'water' ? (z?.use === 'crop' ? REQ.design(z, S) : []) : tab === 'balance' ? REQ.balance(S).filter(o => !o.z) : tab === 'fert' ? (z?.use === 'crop' ? REQ.fert(z) : []) : tab === 'mach' ? REQ.mach(S) : tab === 'solar' ? REQ.solar(S).filter(o => !o.z) : tab === 'tools' ? (Tools.T[Tools.sub] ? Tools.req(Tools.sub, S) : []) : tab === 'boq' ? items().map(o => ({ k: 'price.' + o.k, v: o.p })) : [];
  const on = new Set(L.filter(o => o.v != null && o.v !== '').map(grp)), bad = new Set(miss(L).filter(o => on.has(grp(o))).map(o => o.k));
  document.querySelectorAll('[data-k],[data-p]').forEach(e => { const b = bad.has(e.dataset.p ? 'price.' + e.dataset.p : e.dataset.k); e.classList.toggle('need', b); b ? e.setAttribute('aria-invalid', 'true') : e.removeAttribute('aria-invalid') });
}
function form() {
  const z = zone(), o = $('form'); let h = '';
  if (tab === 'plan') {
    h = `<h2>${z ? 'แปลงที่เลือก' : 'ขอบเขตฟาร์ม'}</h2>`;
    if (z) h += `<div class="g" style="margin-top:12px"><label for="i-z.name" class="w">ชื่อ<input id="i-z.name" data-k="z.name" maxlength="60" value="${esc(z.name)}"></label>${ZQ('use', [['crop', 'ปลูกพืช'], ...ent(USES)], z.use === 'crop' ? '' : 'w')}${z.use === 'crop' ? ZQ('crop', ent(CROPS)) + ZN('rs') + ZN('ps') + ZQ('m0', MON.map((m, i) => [i, m])) + ZN('len') : ''}${z.use === 'pond' ? ZN('d') + ZN('slope') : ''}</div><div class="row" style="margin-top:12px">${z.use === 'crop' ? `${CROPS[z.crop]?.rs ? refBtn(['z.rs', 'z.ps', 'z.m0', 'z.len'], 'เติมช่องว่างด้วยค่าอ้างอิง') : ''}<button class="pri" data-a="design">ออกแบบระบบน้ำ</button>` : ''}<button data-a="dup">ทำสำเนา</button><button data-a="del">ลบแปลง</button></div>`;
    else if (S.farm.length) h += '<div class="row" style="margin-top:12px"><button data-a="farmnew">วาดขอบเขตใหม่</button></div>'; else h += '<p class="note">วาดบนผังด้วย "วาดสี่เหลี่ยม" หรือ "วาดหลายเหลี่ยม" หรือวางพิกัดรังวัดด้านล่าง</p>';
    h += `<details${!z && !S.farm.length ? ' open' : ''}><summary>พิกัดหมุด (x, y เมตร)</summary><textarea id="i-pts" data-k="pts" aria-label="พิกัดหมุด บรรทัดละมุม">${(z ? z.pts : S.farm).map(p => p.join(', ')).join('\n')}</textarea><p class="note">บรรทัดละหนึ่งมุม อย่างน้อย 3 มุม วางค่าจากงานรังวัดได้</p></details><details${S.bg ? ' open' : ''}><summary>ภาพถ่ายทางอากาศใต้ผัง</summary><label class="btn" for="bgf">${S.bg && BG ? 'เปลี่ยนภาพ' : 'เลือกภาพ'}</label><input id="bgf" type="file" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0;min-height:0">${S.bg && BG ? `<div class="row" style="margin:10px 0"><button data-tool="cal">ตั้งสเกลจากระยะจริง</button><button data-tool="bgm">เลื่อนภาพ</button><button data-a="bgdel">เอาภาพออก</button></div><div class="g">${N('bg.rot', 'หมุนภาพ (องศา)', 'any', -180, 180)}${N('bg.op', 'ความเข้มภาพ (%)', 'any', 10, 100)}</div>` : '<p class="note">ใช้ภาพโดรนหรือภาพแคปจากแผนที่ดาวเทียมที่ถ่ายตรงจากด้านบน แล้วตั้งสเกลจากระยะที่รู้จริง</p>'}</details>`;
  } else if (tab === 'water') {
    const cr = crops();
    if (!cr.length) { o.innerHTML = '<h2>ยังไม่มีแปลงปลูกพืช</h2><p class="note">วาดแปลงบนผังแล้วเลือก "ปลูกพืช" ก่อน จึงจะออกแบบระบบน้ำได้</p><div class="row" style="margin-top:12px"><button class="pri" data-t="plan">ไปหน้าผังแปลง</button></div>'; return }
    if (z?.use !== 'crop') { sel = cr[0].id; return form() } const fl = z.sys === 'flood', op = ks => ks.some(k => get(k) == null || get(k) === '') ? ' open' : '';
    h = `<h2>ตั้งค่าแปลง</h2><div class="g" style="margin-top:12px">${Q('sel', 'แปลง', sel, cr.map(z => [z.id, esc(z.name)]), '', 0)}${ZQ('sys', ent(SYS))}`;
    if (z.sys) h += fl ? ZN('hrs') + ZN('int') : ZN('q') + ZN('h') + ZN('se') + ZN('sl') + ZN('sets') + ZN('int') + ZN('ang') + ZQ('feed', ent(FEED));
    const k2 = [...(fl ? ['kc'] : ['kc', ...(z.sys === 'spr' ? [] : ['cov']), 'root', 'p']), 'ea', 'dz'].map(k => 'z.' + k), k3 = ['soil', 'qsrc', 'hours', 'suction', 'eff', 'tariff'];
    h += `</div>${z.sys || CROPS[z.crop]?.kc ? `<div class="row" style="margin-top:12px">${refBtn(['z.rs', 'z.ps', 'z.kc', 'z.cov', 'z.root', 'z.p', 'z.m0', 'z.len', ...(fl ? ['z.ea'] : WK.map(k => 'z.' + k))], 'เติมช่องว่างด้วยค่าอ้างอิง')}</div><p class="note">ค่าอ้างอิงคือค่าทั่วไปของพืชและหัวจ่าย ถ้ามีสเปกผู้ผลิตหรือค่าวัดจริงให้ใส่แทน</p>` : ''}<details${op(k2)}><summary>ค่าพืชและประสิทธิภาพ</summary><div class="g">${k2.map(k => ZN(k.slice(2))).join('')}</div></details>
<details${op(k3)}><summary>ดิน แหล่งน้ำ และปั๊ม (ทั้งฟาร์ม)</summary><div class="g">${Q('soil', LB.soil, S.soil, ent(SOILS))}${FN('qsrc', .1)}${FN('hours', .1, 24)}${FN('suction', 0, 9)}${FN('eff', 1, 100)}${FN('tariff', 0)}</div></details>`;
  }
  o.innerHTML = h;
}
const warn = w => w.map(t => `<p class="warn">${t}</p>`).join(''), dl = a => `<dl>${a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function out() {
  const z = zone(), o = $('out'); let h = '';
  if (tab === 'plan') {
    const p = z ? z.pts : S.farm, A = C.area(p), FA = C.area(S.farm), used = S.zones.reduce((s, z) => s + C.area(z.pts), 0), ov = C.overlap(S.zones), ot = S.farm.length ? C.outside(S.zones, S.farm) : 0, w = [];
    if (!z && !S.farm.length) { o.innerHTML = S.zones.length ? '' : needs(miss(REQ.farm(S)), 'เริ่มวางผัง'); return }
    if (z) { const m = miss(REQ.plan(S).filter(o => o.z === z.id)); if (m.length) h += needs(m, 'ข้อมูลแปลงนี้') }
    h += `<div class="big"><div><b>${rai(A)}</b><span>ไร่-งาน-ตร.วา</span></div><div><b>${f(A)}</b><span>ตร.ม.</span></div><div><b>${f(C.perim(p))} ม.</b><span>รอบรูป (แนวรั้ว)</span></div>`;
    if (z?.use === 'crop' && z.rs && z.ps) h += `<div><b>${f(Math.floor(A / z.rs / z.ps))}</b><span>ต้น โดยประมาณ</span></div>`;
    if (z?.use === 'pond' && z.d != null && z.slope != null) { const v = C.pond(z.pts, z.d, z.slope); h += `<div><b>${f(v.vol)}</b><span>ลบ.ม. ความจุ</span></div><div><b>${f(v.bottom)}</b><span>ตร.ม. ก้นบ่อ</span></div>`; if (!v.ok) w.push(`ลาดข้างชนกันก่อนถึงก้น ขุดได้ลึกราว ${f(v.dmax, 1)} ม.`) }
    h += '</div>'; if (ov > used * .003) w.push(`มีแปลงซ้อนทับกันราว ${f(ov)} ตร.ม.`); if (ot > used * .003) w.push(`มีแปลงล้ำออกนอกเขตฟาร์มราว ${f(ot)} ตร.ม.`);
    h += warn(w) + `<h3>การใช้พื้นที่ ${rai(FA)} ไร่</h3><div class="alloc">${S.zones.map(z => `<i style="width:${C.area(z.pts) / Math.max(FA, used) * 100}%;background:${color(z)}"></i>`).join('')}</div>${FA ? `<p class="note">จัดสรรแล้ว ${f(used / FA * 100)}% เหลือทางเดินและที่ว่าง ${rai(Math.max(0, FA - used))} ไร่</p>` : ''}<div class="zl"><button data-s="farm" aria-pressed="${sel === 'farm'}"><i style="border:2px dashed var(--ink)"></i><span>ขอบเขตฟาร์ม</span><small>${rai(FA)}</small></button>${S.zones.map(z => `<button data-s="${z.id}" aria-pressed="${z.id === sel}"><i style="background:${color(z)}"></i><span>${esc(z.name)}</span><small>${rai(C.area(z.pts))} ${FA ? ` · ${f(C.area(z.pts) / FA * 100)}%` : ''}</small></button>`).join('')}</div>`;
  } else if (tab === 'water' && z?.use === 'crop') {
    const m1 = miss(REQ.design(z, S)); if (m1.length) { o.innerHTML = '<h3></h3>' + needs(m1, 'แบบระบบน้ำแปลงนี้'); return }
    const r = C.design(z, S), mA = miss(REQ.designs(S)), all = crops().filter(z => !miss(REQ.design(z, S)).length).map(z => [z, C.design(z, S)]), tot = all.reduce((s, a) => s + a[1].total, 0), top = all.reduce((a, b) => b[1].kw > a[1].kw ? b : a), mx = Math.max(...r.parts.map(p => Math.abs(p[1])), 1);
    h = `<div class="big"><div><b>${f(r.V, 1)}</b><span>ลบ.ม. ต่อรอบ</span></div><div><b>${hm(r.t)}</b><span>ต่อชุดวาล์ว</span></div><div><b>${f(r.Q, 1)}</b><span>ลบ.ม./ชม. ที่ปั๊ม</span></div><div><b>${f(r.H, 1)} ม.</b><span>เฮดรวม (TDH)</span></div></div>${r.w.length ? warn(r.w) : '<p class="ok">ผ่านเกณฑ์แรงดัน อัตราไหล และรอบการให้น้ำ</p>'}
<h3>ความต้องการน้ำช่วงสูงสุด</h3>${dl([['ETo สูงสุดในฤดูปลูก', f(r.eto, 1) + ' มม./วัน'], ['น้ำสุทธิที่พืชต้องการ', f(r.net, 2) + ' มม./วัน'], ['เฉลี่ยต่อต้น (สูบจริง)', f(r.vday * 1000 / Math.max(1, r.plants), 1) + ' ลิตร/วัน'], ...(z.sys === 'flood' ? [] : [['รอบให้น้ำนานสุดที่ดินรับได้', f(r.imax, 1) + ' วัน'], ['อัตราให้น้ำ', f(r.rate, 1) + ' มม./ชม.']])])}
<h3>ท่อและหัวจ่าย</h3>${dl([...(z.sys === 'flood' ? [] : [['หัวจ่าย', f(r.n) + ' หัว'], ['ท่อย่อย', `${r.lat.n} รวม ${f(r.latLen)} ม.`], ['ท่อย่อยยาวสุดจากจุดจ่าย', f(r.lmax, 1) + ' ม.'], ['ท่อรอง', `${r.man_.n} รวม ${f(r.manLen)} ม.`], ['แรงดันต่างในแปลง / เกณฑ์', `${f(r.dHuse, 2)} / ${f(r.dH, 2)} ม.`]]), ['ท่อเมน', `${r.main_.n} ยาว ${f(r.mainL)} ม.`], ['ความเร็วในท่อเมน', f(r.main_.v, 2) + ' ม./วินาที']])}
<h3>เฮดของปั๊มมาจากอะไร</h3>${r.parts.map(([n, v]) => `<div class="hb"><span>${n}</span><i style="width:${Math.max(0, v) / mx * 100}%"></i><span>${f(v, 1)} ม.</span></div>`).join('')}
<h3>ปั๊มตัวเดียวใช้ทั้งฟาร์ม</h3>`;
    if (mA.length) { o.innerHTML = h + needs(mA, 'ขนาดปั๊มและตารางสูบทั้งฟาร์ม'); return }
    h += `<div class="big"><div><b>${C.hp(top[1].kw)} แรงม้า</b><span>มอเตอร์ เผื่อ 20%</span></div><div><b>${S.tariff == null ? '–' : f(all.reduce((s, a) => s + a[1].kwhDay, 0) * S.tariff) + ' บาท'}</b><span>${S.tariff == null ? 'ใส่ค่าไฟ (บาท/หน่วย) เพื่อคิดค่าไฟต่อวัน' : 'ค่าไฟต่อวัน ช่วงใช้น้ำสูงสุด'}</span></div></div><p class="note">ปั๊มต้องทำได้ทุกจุดทำงานนี้: ${all.map(([z, r]) => `${esc(z.name)} ${f(r.Q, 1)} ลบ.ม./ชม. ที่ ${f(r.H, 0)} ม.`).join(' · ')}</p>
<h3>เวลาสูบเมื่อทุกแปลงให้น้ำวันเดียวกัน</h3>${all.map(([z, r]) => `<div class="hb"><span>${esc(z.name)}</span><i style="width:${r.total / Math.max(tot, S.hours) * 100}%"></i><span>${f(r.total, 1)} ชม.</span></div>`).join('')}<p class="${tot > S.hours ? 'warn' : 'note'}">รวม ${hm(tot)} จากที่สูบได้ ${f(S.hours, 1)} ชม./วัน${tot > S.hours ? ' ควรสลับวันให้น้ำ หรือเพิ่มอัตราไหล' : ''}</p>`;
  }
  o.innerHTML = h;
}
/* ---------- สมดุลน้ำ ---------- */
let B; function page() {
  const g = $('page'); if (tab === 'balance') {
    g.innerHTML = `<div id="bt"></div><svg id="chart" role="img" aria-label="กราฟน้ำในบ่อและความต้องการน้ำรายเดือน"></svg><div class="key"><span><i style="background:var(--blk)"></i>น้ำเหลือในบ่อสิ้นเดือน</span><span><i class="hatch"></i>น้ำชลประทานที่ต้องใช้</span><span><i style="background:var(--hot)"></i>ส่วนที่ขาด</span></div>
<div class="cols">${FN('catch', 0)}${FN('runoff', 0, 100)}${FN('inflow', 0)}${FN('seep', 0)}</div><p class="note">ถ้าไม่มีน้ำจากแหล่งนั้นให้ใส่ 0</p><h3>ภูมิอากาศรายเดือน</h3><p class="note">กรอกจากสถานีของกรมอุตุนิยมวิทยาหรือกรมชลประทาน ถ้ายังไม่มี เลือกภาคแล้วกดเติมค่าประมาณเฉพาะช่องที่ว่างได้</p><div class="row" style="margin:10px 0">${Q('clim', 'ค่าประมาณของภาค', S.clim, ent(CLIM))}${refBtn([...M12('eto'), ...M12('rain')], 'เติมช่องว่างด้วยค่าประมาณ')}</div>
<div class="scroll"><table><thead><tr><th>เดือน</th><th>ETo<br>มม./วัน</th><th>ฝน<br>มม.</th><th>ต้องใช้<br>ลบ.ม.</th><th>น้ำเข้า<br>ลบ.ม.</th><th>ระเหย+ซึม<br>ลบ.ม.</th><th>เหลือในบ่อ<br>ลบ.ม.</th><th>ขาด<br>ลบ.ม.</th></tr></thead><tbody>${MON.map((m, i) => `<tr><td>${m}</td><td><input type="number" step=".1" min="0" id="i-eto.${i}" data-k="eto.${i}" value="${S.eto[i] ?? ''}" placeholder="${ref('eto.' + i) ?? ''}" aria-label="ETo ${m}"></td><td><input type="number" min="0" step="any" id="i-rain.${i}" data-k="rain.${i}" value="${S.rain[i] ?? ''}" placeholder="${ref('rain.' + i) ?? ''}" aria-label="ฝน ${m}"></td>${'<td></td>'.repeat(5)}</tr>`).join('')}</tbody></table></div><p class="note">ฝนใช้การคิดตามสูตร USDA SCS และใช้ Kc ช่วงสูงสุดตลอดฤดู ผลจึงเผื่อไว้ทางมาก</p>`; bal();
  } else if (tab === 'boq') boq(); else X[tab]();
}
function bal() {
  const m = miss(REQ.balance(S)), ok = !m.length; B = ok ? C.balance(S) : null; $('chart').style.display = ok ? '' : 'none'; document.querySelector('#page .key').hidden = !ok;
  if (!ok) { $('bt').innerHTML = `<h2>สมดุลน้ำในบ่อ</h2>${needs(m, 'สมดุลน้ำ')}`; document.querySelectorAll('#page tbody tr').forEach(r => { for (let j = 3; j < 8; j++) { r.cells[j].textContent = '–'; r.cells[j].className = '' } }); return }
  const bad = B.mon.map((o, i) => o.short > .5 ? MON[i] : 0).filter(Boolean);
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
  setBG(c.toDataURL('image/jpeg', .78)); const fp = S.farm.length ? S.farm : [[0, 0], [200, 140]], xs = fp.map(p => p[0]), ys = fp.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), d = Math.min(...ys), e = Math.max(...ys);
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
const none = t => { if (crops().length) return false; $('page').innerHTML = `<h2>ยังไม่มีแปลงปลูกพืช</h2><p class="note">วาดแปลงในหน้าผังแปลงก่อน แล้วกลับมา${t}</p><div class="row" style="margin-top:12px"><button class="pri" data-t="plan">ไปหน้าผังแปลง</button></div>`; return true };
const TT = { dash: 'ภาพรวมฟาร์ม', plan: 'ผังแปลง', water: 'ออกแบบระบบน้ำ', balance: 'สมดุลน้ำรายเดือน', fert: 'แผนปุ๋ย', mach: 'เครื่องจักรกล', solar: 'โซลาร์ปั๊ม', boq: 'วัสดุและงบ', tools: 'เครื่องคิดงาน' };
const SECT = () => [['ผังแปลง', 'plan', REQ.plan(S)], ['ระบบน้ำ', 'water', REQ.designs(S)], ['สมดุลน้ำ', 'balance', REQ.balance(S)], ['ปุ๋ย', 'fert', REQ.ferts(S)], ['เครื่องจักร', 'mach', REQ.mach(S)], ['โซลาร์ปั๊ม', 'solar', REQ.solar(S)], ['ราคาวัสดุ', 'boq', [...REQ.designs(S), ...items().map(o => ({ k: 'price.' + o.k, v: o.p }))]]];
let mSel = null, mode = 'dem';
const X = {
  dash(u) {
    if (u) return; const g = $('page'), cr = crops(), D = cr.filter(z => !miss(REQ.design(z, S)).length).map(z => [z, C.design(z, S)]), mD = miss(REQ.designs(S)), mB = miss(REQ.balance(S)), FA = C.area(S.farm), used = S.zones.reduce((s, z) => s + C.area(z.pts), 0); B = mB.length ? null : C.balance(S);
    const its = items(), mP = its.filter(o => o.p == null), it = its.map(o => o.q * o.p).sort((a, b) => b - a), okC = !mD.length && !mP.length, cost = it.reduce((a, b) => a + b, 0) * 1.1, bad = B ? B.mon.filter(o => o.short > .5).length : 0, pct = B?.dem ? Math.round((B.dem - B.short) / B.dem * 100) : null, up = FA ? used / FA * 100 : 0;
    const by = S.zones.slice().sort((a, b) => C.area(b.pts) - C.area(a.pts)), z3 = by.slice(0, 3).map(z => C.area(z.pts)), md = B ? Math.max(1, ...B.mon.map(o => o.dem)) : 1, sp = !B ? [] : B.mon.map((o, i) => [i * 7.4 + 1, 40 - o.dem / md * 34]);
    const bar = (a, w, n) => a.map((v, i) => { const h = Math.max(4, v / Math.max(...a) * 42); return `<rect x="${84 - (a.length - i) * n}" y="${44 - h}" width="${w}" height="${h}" rx="${w / 2.6}" fill="currentColor" opacity="${i === a.length - 1 ? 1 : .45}"/>` }).join('');
    const K = (cls, h, v, p, red, sub, sv, t, l) => `<section class="card kpi ${cls}"><h3>${h}</h3><b>${v}</b><div class="m"><div><span class="pill${red ? ' r' : ''}">${p}</span><br>${sub}</div><svg viewBox="0 0 84 44" aria-hidden="true">${sv}</svg></div><button class="lk" data-t="${t}">${l}</button></section>`;
    // เกจ
    const cx = 130, cy = 128, pt = (a, r) => [cx - r * Math.cos(a), cy - r * Math.sin(a)].map(v => v.toFixed(1)).join(' '), pv = (pct ?? 0) / 100, A = Math.PI * pv; let tk = '';
    for (let i = 0; i <= 36; i++) tk += `<path d="M${pt(Math.PI * i / 36, 108)}L${pt(Math.PI * i / 36, i % 9 ? 114 : 120)}"/>`;
    const w = D.flatMap(([z, r]) => r.w.map(t => [z, t])), tot = D.reduce((s, d) => s + d[1].total, 0), mix = by.slice(0, 6), rest = Math.max(0, FA - used), sl = [...mix.map((z, i) => [z.name, C.area(z.pts), 1 - i * .15]), ...(by.length > 6 ? [['แปลงอื่น', by.slice(6).reduce((s, z) => s + C.area(z.pts), 0), .16]] : []), ...(rest > 1 ? [['ที่ว่าง / ทางเดิน', rest, .08]] : [])], sum = sl.reduce((s, a) => s + a[1], 0) || 1; let off = 0;
    const hz = cr.filter(z => !miss(REQ.demand(z, S)).length).map(z => [z, C.DAYS.map((_, m) => C.demand(z, S, m))]), hx = Math.max(1, ...hz.flatMap(h => h[1])), sh = v => v < .5 ? '' : ` style="background:color-mix(in srgb,var(--blk) ${Math.round(12 + v / hx * 88)}%,var(--soft))"`;
    const st = SECT().map(([n, t, l]) => { const m = miss(l), on = l.some(o => o.v != null && o.v !== '' && home(o.k) === t); return [n, t, m, on] });
    g.innerHTML = (S.name === 'ฟาร์มตัวอย่าง' ? '<section class="card fix" style="order:-2"><div class="top"><p>โครงการนี้ใช้ข้อมูลตัวอย่างจากรุ่นก่อน ไม่ใช่ข้อมูลฟาร์มจริง</p><button class="pri" data-a="real">เริ่มโครงการจริง (ช่องว่าง)</button></div></section>' : '<i hidden></i>') + K('blk', 'พื้นที่ฟาร์ม', FA ? rai(FA) + ' ไร่' : '–', FA ? S.zones.length + ' แปลง' : 'ยังไม่ได้วาด', !FA, 'ไร่-งาน-ตร.วา', z3.length ? bar(z3.slice().reverse(), 16, 20) : '', 'plan', 'เปิดผังแปลง')
      + K('', 'น้ำชลประทานต่อปี', B ? f(B.dem) + ' ลบ.ม.' : '–', !B ? 'ข้อมูลไม่ครบ' : bad ? `ขาด ${bad} เดือน` : 'พอทั้งปี', !B || bad, B ? 'หลังหักฝนใช้การ' : left(mB), !B ? '' : `<path d="M${sp.map(p => p.join(' ')).join('L')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M${sp.map(p => p.join(' ')).join('L')}V44H1z" fill="currentColor" opacity=".1"/><circle cx="${sp[11][0]}" cy="${sp[11][1]}" r="3.500" fill="var(--card)" stroke="currentColor" stroke-width="2"/>`, 'balance', 'ดูสมดุลน้ำ')
      + K('', 'จัดสรรพื้นที่แล้ว', FA ? f(up) + '%' : '–', FA ? `ว่าง ${rai(rest)} ไร่` : 'ยังไม่ได้วาด', !FA || up > 100, 'ของเขตฟาร์ม', `<g transform="translate(62 22)" fill="none" stroke="currentColor" stroke-width="5"><circle r="19" opacity=".15"/><circle r="19" pathLength="100" stroke-dasharray="${Math.min(100, up)} 100" stroke-linecap="round" transform="rotate(-90)"/></g>`, 'plan', 'จัดการพื้นที่')
      + K('', 'งบวัสดุระบบน้ำ', okC ? f(cost) + ' บาท' : '–', !mD.length ? `ปั๊ม ${C.hp(Math.max(...D.map(d => d[1].kw)))} แรงม้า` : 'ข้อมูลไม่ครบ', !okC, okC ? 'ตามราคาที่คุณใส่' : mD.length ? left(mD) : `เหลือราคา ${mP.length} รายการ`, okC ? bar(it.slice(0, 9).reverse(), 5, 9) : '', 'boq', 'ดูรายการวัสดุ')
      + `<section class="card gau blk"><h3>ความมั่นคงของน้ำ</h3><svg class="gg" viewBox="0 0 260 146" role="img" aria-label="มีน้ำพอ ${pct ?? 0} เปอร์เซ็นต์ของที่ต้องใช้"><defs><linearGradient id="gd"><stop stop-color="currentColor" stop-opacity=".45"/><stop offset=".6" stop-color="currentColor"/></linearGradient></defs><g stroke="currentColor" stroke-width="1.6" opacity=".75">${tk}</g><g fill="none" stroke-width="16" stroke-linecap="round"><path d="M${pt(0, 90)}A90 90 0 0 1 ${pt(Math.PI, 90)}" stroke="currentColor" opacity=".16"/>${pv > .01 ? `<path d="M${pt(0, 90)}A90 90 0 0 1 ${pt(A, 90)}" stroke="url(#gd)"/>` : ''}</g><circle cx="${pt(A, 90).split(' ')[0]}" cy="${pt(A, 90).split(' ')[1]}" r="10" fill="var(--blk)" stroke="currentColor" stroke-width="3.500"/><circle cx="${pt(A, 90).split(' ')[0]}" cy="${pt(A, 90).split(' ')[1]}" r="3" fill="currentColor"/><text x="130" y="112" text-anchor="middle" font-size="36" font-weight="600" fill="currentColor">${pct == null ? '–' : pct + '%'}</text><text x="130" y="134" text-anchor="middle" font-size="13.500" fill="var(--mut)">ของน้ำที่ต้องใช้ทั้งปี</text></svg><strong>${!B ? 'ยังคำนวณไม่ได้ ' + left(mB) : pct == null ? 'ยังไม่มีแปลงที่ต้องให้น้ำ' : bad ? `ขาดน้ำ ${f(B.short)} ลบ.ม. ใน ${bad} เดือน` : 'น้ำพอใช้ตลอดปี'}</strong><p>${!B ? 'กรอกข้อมูลแปลง ภูมิอากาศ และแหล่งน้ำให้ครบก่อน' : pct == null ? 'วาดแปลงแล้วเลือกปลูกพืชเพื่อเริ่มคำนวณ' : !bad ? 'บ่อและแหล่งน้ำที่ใส่ไว้รองรับแผนปลูกนี้ได้' : B.enough ? `เพิ่มความจุบ่อเป็นราว ${f(B.req)} ลบ.ม. จะพอใช้` : 'น้ำเข้าทั้งปีน้อยกว่าน้ำที่ใช้และสูญเสีย ต้องหาแหล่งน้ำเพิ่มหรือลดพื้นที่ปลูก'}</p><button class="lk" data-t="balance">ปรับแหล่งน้ำ →</button></section>
<section class="card bars"><div class="top"><div><h3>น้ำรายเดือน</h3><p id="bs1"></p></div>${B ? '<div class="seg"><button data-w="dem">น้ำที่ต้องใช้</button><button data-w="st">น้ำเหลือในบ่อ</button></div></div><div id="bc"></div><div class="lab"></div>' : '</div>' + needs(mB, 'กราฟน้ำรายเดือน')}</section>
<section class="card heat"><div class="top"><h3>แปลงไหนใช้น้ำเมื่อไร</h3><div class="sc"${hz.length ? '' : ' hidden'}>0 ${[0, .25, .5, .75, 1].map(v => `<i style="background:color-mix(in srgb,var(--blk) ${v ? 12 + v * 88 : 0}%,var(--soft))"></i>`).join('')} ${f(hx)} ลบ.ม.</div></div>${hz.length ? `<div class="hg"><span></span>${MON.map(m => `<span class="h">${m}</span>`).join('')}${hz.map(([z, a]) => `<span class="n" title="${esc(z.name)}">${esc(z.name)}</span>${a.map((v, m) => `<i${sh(v)} title="${MON[m]} ${f(v)} ลบ.ม."></i>`).join('')}`).join('')}</div>` : `<p class="note">${cr.length ? 'กรอกข้อมูลพืช วิธีให้น้ำ และภูมิอากาศให้ครบก่อน' : 'ยังไม่มีแปลงปลูกพืช'}</p>`}</section>
<section class="card don"><h3>การใช้พื้นที่</h3><div class="dn"><svg viewBox="-60 -60 120 120" role="img" aria-label="สัดส่วนการใช้พื้นที่"><g fill="none" stroke="var(--blk)" stroke-width="17">${sl.map(a => { const p = a[1] / sum * 100, h = `<circle r="48" pathLength="100" stroke-dasharray="${Math.max(.3, p - 1)} 100" stroke-dashoffset="${-off}" opacity="${a[2]}" transform="rotate(-90)"/>`; off += p; return h }).join('')}</g><text y="0" text-anchor="middle" font-size="19" font-weight="600" fill="var(--ink)">${FA ? f(FA / 1600, 1) : '–'}</text><text y="16" text-anchor="middle" font-size="11" fill="var(--mut)">ไร่</text></svg><ul>${sl.map(a => `<li><i style="background:var(--blk);opacity:${a[2]}"></i><span>${esc(a[0])}</span><b>${f(a[1] / sum * 100)}%</b></li>`).join('')}</ul></div></section>
<section class="card fix ck"${mB.length || mD.length ? ' style="order:-1"' : ''}><div class="top"><h3>${FA || S.zones.length ? 'ข้อมูลที่กรอกแล้ว' : 'เริ่มกรอกข้อมูลฟาร์มของคุณ'}</h3><p>ส่วนที่ไม่ใช้เว้นว่างไว้ได้ ส่วนที่เริ่มกรอกแล้วต้องครบจึงจะแสดงผล</p></div><ul>${st.map(([n, t, m, on]) => `<li><span><b>${n}</b> ${!m.length ? 'ครบแล้ว' : START.includes(m[0].k) && !on ? (t === 'plan' ? 'เริ่มที่นี่' : 'รอผังแปลง') : on ? `<em class="bad">ยังขาด ${m.length} ช่อง</em>` : 'ยังไม่ได้กรอก'}</span><button data-t="${t}">${m.length ? 'กรอก' : 'ดูผล'}</button></li>`).join('')}</ul></section>
<section class="card fix"><div class="top"><h3>สิ่งที่ควรแก้ในแบบ</h3><p>${!mD.length ? `สูบรวม ${hm(tot)} ถ้าทุกแปลงให้น้ำวันเดียวกัน จากที่สูบได้ ${f(S.hours, 1)} ชม.` : ''}</p></div><ul>${[...w.map(([z, t]) => `<li><span><b>${esc(z.name)}</b> ${t}</span><button data-goto="${z.id}">แก้ไข</button></li>`), ...(!mD.length && tot > S.hours ? ['<li><span><b>ตารางสูบน้ำ</b> เวลารวมเกินที่สูบได้ต่อวัน ควรสลับวันให้น้ำหรือเพิ่มอัตราไหล</span><button data-t="water">ดูตารางสูบ</button></li>'] : [])].join('') || `<li><span>${!mD.length ? 'ทุกแปลงผ่านเกณฑ์แรงดัน อัตราไหล และรอบการให้น้ำ' : D.length ? 'แปลงที่กรอกครบแล้วผ่านเกณฑ์ แปลงอื่นยังตรวจไม่ได้' : 'ยังไม่มีแบบระบบน้ำให้ตรวจ'}</span></li>`}</ul></section>`;
    if (B && mSel == null) mSel = B.mon.reduce((a, o, i) => o.dem > B.mon[a].dem ? i : a, 0); if (B) bars();
  },
  fert(u) {
    if (none('คำนวณปุ๋ย')) return; if (zone()?.use !== 'crop') sel = crops()[0].id; const z = zone(), lv = Object.entries(C.LEVEL).map(([k, v]) => [k, v[0]]);
    if (!u) $('page').innerHTML = `<div class="two"><div><h2>ความต้องการธาตุอาหาร</h2><div class="g" style="margin-top:12px">${Q('sel', 'แปลง', sel, crops().map(z => [z.id, esc(z.name)]), 'w', 0)}${ZN('fn')}${ZQ('so', lv)}${ZN('fp')}${ZQ('sp', lv)}${ZN('fk')}${ZQ('sk', lv)}${ZQ('fc', [['none', 'ไม่ใช้ (แม่ปุ๋ยล้วน)'], ...['f15', 'f16', 'f8', 'f13'].map(k => [k, C.FERT[k].n])])}${ZN('fs')}${z.sys === 'flood' ? '' : FN('tank', 1)}</div>${C.NPK[z.crop] ? `<div class="row" style="margin-top:12px">${refBtn(NK.map(k => 'z.' + k), 'เติม N-P-K ที่ว่างด้วยค่าอ้างอิง')}</div>` : ''}<details><summary>ราคาปุ๋ย (บาท/กระสอบ 50 กก.)</summary><div class="g">${Object.entries(C.FERT).map(([k, v]) => `<label for="i-p${k}">${v.n}<input type="number" min="0" step="any" id="i-p${k}" data-p="${k}" value="${S.price[k] ?? ''}"></label>`).join('')}</div></details><p class="note">อัตรา N-P-K คิดต่อปี หรือต่อรอบสำหรับพืชอายุสั้น ใช้ผลวิเคราะห์ดินและคำแนะนำของกรมวิชาการเกษตรเป็นหลัก</p></div><div id="res"></div></div>`;
    const m = miss(REQ.fert(z)); if (m.length) { $('res').innerHTML = needs(m, 'แผนปุ๋ยแปลงนี้'); return }
    const mi = z.sys === 'flood' ? [] : miss(REQ.inject(z, S)), r = C.fert(z, S, !mi.length), mA = miss(REQ.ferts(S)), all = mA.length ? [] : crops().map(z => C.fert(z, S, false)), ks = Object.keys(C.FERT).filter(k => all.some(a => a.kg[k])), sum = k => all.reduce((s, a) => s + (a.kg[k] || 0), 0), pr = k => S.price[k], bags = k => Math.ceil(sum(k) / 50 - 1e-9), mP = ks.filter(k => pr(k) == null).map(k => ({ k: 'price.' + k, price: C.FERT[k].n }));
    $('res').innerHTML = `<h2>${esc(z.name)} ใช้ปุ๋ย ${f(r.tot)} กก.</h2>${big([[f(r.tot / r.a, 1), 'กก. ต่อไร่'], [f(r.one, 1), 'กก. ต่อครั้ง ทั้งแปลง'], [f(r.gram, r.gram < 10 ? 1 : 0), 'กรัม ต่อต้นต่อครั้ง']])}${warn(r.w)}${r.set ? `<h3>ให้ปุ๋ยทางระบบน้ำ ต่อชุดวาล์ว</h3>${dl([['ปุ๋ยที่ละลายในถัง', f(r.set, 1) + ' กก.'], ['เวลาฉีดปุ๋ย (ครึ่งหนึ่งของเวลาให้น้ำ)', hm(r.h)], ['อัตราฉีดน้ำปุ๋ย', f(r.inj) + ' ลิตร/ชม.'], ['ความเข้มข้นที่หัวจ่าย', f(r.ppm) + ' มก./ลิตร']])}<p class="note">ให้น้ำเปล่าช่วงหนึ่งในสี่แรก และล้างท่อช่วงหนึ่งในสี่ท้าย</p>` : ''}${mi.length ? '<h3>ให้ปุ๋ยทางระบบน้ำ</h3>' + needs(mi, 'การฉีดปุ๋ย') : ''}<h3>ซื้อปุ๋ยทั้งฟาร์ม</h3>${mA.length ? needs(mA, 'รายการซื้อทั้งฟาร์ม') : `${mP.length ? needs(mP, 'ราคารวม') : ''}<table class="stack"><thead><tr><th>ปุ๋ย</th><th>แปลงนี้ (กก.)</th><th>ทั้งฟาร์ม (กก.)</th><th>กระสอบ</th><th>บาท</th></tr></thead><tbody>${ks.map(k => `<tr><td>${C.FERT[k].n}</td><td>${f(r.kg[k] || 0)}</td><td>${f(sum(k))}</td><td>${f(bags(k))}</td><td>${pr(k) == null ? '–' : f(bags(k) * pr(k))}</td></tr>`).join('')}<tr><td><b>รวม</b></td><td>${f(r.tot)}</td><td>${f(all.reduce((s, a) => s + a.tot, 0))}</td><td>${f(ks.reduce((s, k) => s + bags(k), 0))}</td><td><b>${mP.length ? '–' : f(ks.reduce((s, k) => s + bags(k) * pr(k), 0))}</b></td></tr></tbody></table>`}`;
  },
  mach(u) {
    if (none('วางแผนเครื่องจักร')) return; const M = S.mach, G = k => FN('mach.' + k, ...GL.mach[k]), O = (i, k, l, st) => N(`ops.${i}.${k}`, l, st, ...OL[k]);
    if (!u) $('page').innerHTML = `<div id="res"></div><h3>รถแทรกเตอร์และต้นทุน</h3><div class="cols">${['hp', 'price', 'life', 'int', 'fuel', 'wage', 'hd'].map(G).join('')}${Q('soil', 'เนื้อดิน', S.soil, ent(SOILS))}</div><h3>งานในหนึ่งปี</h3>${S.ops.map((o, i) => `<div class="op"><div class="cols">${Q(`ops.${i}.op`, 'งาน', o.op, ent(C.OPS))}${Q(`ops.${i}.on`, 'ทำที่', o.on, [['all', 'ทุกแปลงปลูก'], ...crops().map(z => [z.id, esc(z.name)])])}${O(i, 'n', 'จำนวนรอบ', 1)}${O(i, 'w', 'หน้ากว้าง (ม.)')}${O(i, 's', 'ความเร็ว (กม./ชม.)')}${O(i, 'e', 'ประสิทธิภาพ (%)')}${O(i, 'd', C.OPS[o.op]?.pto ? 'กำลัง PTO (kW/ม.)' : 'แรงฉุด (kN/ม.)')}${O(i, 'hire', 'ค่าจ้าง (บาท/ไร่)')}</div><div class="row"><p id="op${i}" style="flex:1 1 240px"></p>${o.op ? refBtn(['w', 's', 'e', 'd'].map(k => `ops.${i}.${k}`), 'เติมช่องว่างด้วยค่าอ้างอิง') : ''}<button data-a="opdel" data-i="${i}">ลบงานนี้</button></div></div>`).join('')}<div class="row"><button class="pri" data-a="opadd">เพิ่มงาน</button></div><p class="note">แรงฉุดอ้างอิงคิดที่ดินร่วนเหนียวแล้วปรับตามเนื้อดิน คิดประสิทธิภาพส่งกำลัง 60% และเผื่อกำลังรถ 20%</p>`;
    const m = miss(REQ.mach(S)); if (m.length) { $('res').innerHTML = `<h2>ซื้อรถเองหรือจ้าง</h2>${needs(m, 'แผนเครื่องจักร')}`; S.ops.forEach((_, i) => { $('op' + i).textContent = ''; $('op' + i).className = '' }); return }
    const r = C.mach(S), low = r.hp > M.hp;
    $('res').innerHTML = `<h2>${r.own < r.hire ? 'ซื้อรถเองถูกกว่าจ้าง' : 'จ้างถูกกว่าซื้อรถเอง'} ${f(Math.abs(r.own - r.hire))} บาทต่อปี</h2>${big([[f(r.own), 'บาท/ปี ถ้ามีรถเอง'], [f(r.hire), 'บาท/ปี ถ้าจ้าง'], [Number.isFinite(r.even) ? f(r.even) + ' ไร่' : 'ไม่คุ้ม', 'พื้นที่คุ้มทุนของการซื้อรถ'], [f(r.hp) + ' แรงม้า', 'รถเล็กสุดที่ทำได้ทุกงาน'], [f(r.h) + ' ชม.', `เวลาทำงานต่อปี (${f(r.days, 1)} วัน)`], [f(r.fuel) + ' ลิตร', 'ดีเซลต่อปี']])}${low ? `<p class="warn">รถ ${f(M.hp)} แรงม้าไม่พอ งานหนักสุดต้องใช้ราว ${f(r.hp)} แรงม้า ลดหน้ากว้างหรือความเร็ว หรือใช้รถใหญ่ขึ้น</p>` : ''}`;
    r.rows.forEach((o, i) => { const e = $('op' + i); e.textContent = `${f(o.a, 1)} ไร่-รอบ ทำได้ ${f(o.cap, 1)} ไร่/ชม. ใช้ ${hm(o.h)} ต้องการรถ ${f(o.hp)} แรงม้า ค่าน้ำมัน คนขับ และซ่อม ${f(o.var)} บาท`; e.className = o.hp > M.hp ? 'bad' : '' });
  },
  solar(u) {
    if (none('ออกแบบโซลาร์ปั๊ม')) return; const P = S.sol, G = k => FN('sol.' + k, ...GL.sol[k]);
    if (!u) $('page').innerHTML = `<div class="two"><div><h2>แผงและอินเวอร์เตอร์</h2><div class="g" style="margin-top:12px">${['wp', 'cost', 'vmp', 'voc', 'vmin', 'vmax', 'pr'].map(G).join('')}${Q('sol.vs', LB['sol.vs'], P.vs, [['grid', 'ไฟฟ้า'], ['diesel', 'เครื่องดีเซล']])}${P.vs === 'diesel' ? FN('mach.fuel', ...GL.mach.fuel) : P.vs === 'grid' ? FN('tariff', 0) : ''}</div><details${S.psh.includes(null) ? ' open' : ''}><summary>ชั่วโมงแดดสูงสุด (PSH) รายเดือน</summary><div class="g" style="align-items:end;margin-bottom:12px">${Q('clim', 'ค่าประมาณของภาค', S.clim, ent(CLIM))}${refBtn(M12('psh'), 'เติมช่องว่าง')}</div><div class="g">${MON.map((m, i) => N('psh.' + i, m, 'any', .5, 9)).join('')}</div></details><p class="note">ต่อปั๊มตรงผ่านอินเวอร์เตอร์ ไม่มีแบตเตอรี่ แรงดันและกำลังของแผงกับอินเวอร์เตอร์ให้ใส่จากเอกสารผู้ผลิต</p></div><div id="res"></div></div>`;
    const m = miss(REQ.solar(S)); if (m.length) { $('res').innerHTML = needs(m, 'ขนาดโซลาร์ปั๊ม'); return }
    const r = C.solar(S), w = []; if (!r.ns) w.push(`จัดสตริงไม่ได้: ต้องต่ออย่างน้อย ${r.lo} แผงแต่แรงดันสูงสุดรับได้ ${r.hi} แผง เปลี่ยนแผงหรืออินเวอร์เตอร์`);
    if (r.ns && r.N > r.n * 1.4) w.push(`ปั๊มต้องการแค่ ${r.n} แผง แต่แรงดันขั้นต่ำของอินเวอร์เตอร์บังคับให้ใช้ ${r.N} แผง ลองเลือกอินเวอร์เตอร์แรงดันต่ำกว่า`);
    if (r.hrs > 6) w.push(`เฉลี่ยต้องสูบ ${f(r.hrs, 1)} ชม./วัน แต่แดดแรงพอเดินปั๊มเต็มกำลังราว 6 ชม. ควรเพิ่มอัตราไหล หรือสูบขึ้นถังสูงตอนกลางวันแล้วค่อยจ่าย`);
    $('res').innerHTML = `<h2>ใช้แผง ${f(r.N)} แผง รวม ${f(r.kwp, 1)} kWp</h2>${big([[r.ns ? `${r.ns} × ${r.np}` : '–', 'แผงต่ออนุกรม × จำนวนสตริง'], [f(r.area) + ' ตร.ม.', 'พื้นที่ติดตั้งโดยประมาณ'], [f(r.cost), 'บาท ค่าติดตั้ง'], [r.save > 0 ? f(r.pay, 1) + ' ปี' : '–', 'คืนทุน']])}${warn(w)}${dl([['ปั๊มกินไฟสูงสุด', f(r.kw, 2) + ' kW'], ['ต้องการตามกำลังปั๊ม / ตามพลังงานต่อวัน', `${f(r.kP, 1)} / ${f(r.kE, 1)} kWp`], ...(r.ns ? [['แรงดันสตริงตอนแผงร้อน / Voc อากาศเย็น', `${f(r.vmp)} / ${f(r.voc)} V`]] : []), ['พลังงานสูบน้ำต่อปี (หักฝนแล้ว)', f(r.year) + ' kWh'], [P.vs === 'diesel' ? 'ประหยัดค่าน้ำมันต่อปี' : 'ประหยัดค่าไฟต่อปี', f(r.save) + ' บาท']])}<h3>ใช้ไฟจากแผงกี่เปอร์เซ็นต์ในแต่ละเดือน (กรณีไม่มีฝน)</h3>${MON.map((m, i) => { const p = r.day[i] / r.sup[i] * 100; return `<div class="hb"><span>${m} ${f(r.day[i], 1)} kWh/วัน</span><i style="width:${Math.min(100, p)}%"></i><span>${f(p)}%</span></div>` }).join('')}`;
  },
  // คำนวณเร็ว ไม่ต้องวาดผัง แต่ดึงค่าจากฟาร์มหรือส่งผลกลับได้
  tools(u) {
    const k = Tools.sub, D = Tools.T[k], back = '<button data-sub="">เครื่องคิดทั้งหมด</button>'; goes = [];
    if (!D) { if (u) return; const list = a => `<div class="zl">${a.map(([id, n, d]) => `<button type="button" data-sub="${id}"><i style="background:var(--blk)"></i><span>${n}</span><small>${d}</small></button>`).join('')}</div>`; $('page').innerHTML = k === 'refs' ? `<div class="top"><h2>สูตรและเอกสารอ้างอิง</h2>${back}</div>${Refs.html()}` : `<div class="top"><h2>เลือกงานที่ต้องการคำนวณ</h2><button data-sub="refs">สูตรและเอกสารอ้างอิง</button></div><div class="two" style="margin-top:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))">${Tools.GROUPS.map(([n, a]) => `<div><h3>${n}</h3>${list(a.map(t => [t, Tools.T[t].tab, Tools.T[t].d]))}</div>`).join('')}</div>`; return }
    const key = i => `tools.${k}.${i}`, vis = Tools.shown(k, S), cr = Tools.ZONE.includes(k) ? crops() : [], fuel = Agri.FUELS[S.tools.dryer.fuel]; if (cr.length && zone()?.use !== 'crop') sel = cr[0].id;
    const fld = q => Tools.sel(q) ? Q(key(q[0]), q[1], S.tools[k][q[0]], q[2], q[2].some(x => x[1].length > 16) ? 'w' : '') : N(key(q[0]), q[0] === 'fprice' && fuel ? `ราคา${fuel.n} (บาท/${fuel.u})` : q[1], 'any', q[2], q[3]);
    if (!u) $('page').innerHTML = `<div class="top"><h2>${D.name}</h2>${back}</div><div class="two" style="margin-top:20px"><div>${cr.length ? `<div class="g">${Q('sel', 'แปลง', sel, cr.map(z => [z.id, esc(z.name)]), 'w', 0)}</div>` : ''}<div class="row" style="margin-top:12px">${Tools.FARM.includes(k) ? '<button data-a="tpull">ดึงค่าจากฟาร์ม</button>' : ''}${vis.some(q => ref(key(q[0])) != null) ? refBtn(vis.map(q => key(q[0])), 'เติมช่องว่างด้วยค่าอ้างอิง') : ''}<button data-a="tclear">ล้างช่อง</button></div>${D.g.map(([h, fs]) => `<h3>${h}</h3><div class="g">${fs.filter(q => vis.includes(q)).map(fld).join('')}</div>`).join('')}</div><div id="res"></div></div>`;
    const m = miss(Tools.req(k, S)); if (m.length) { $('res').innerHTML = needs(m, D.name); return }
    const c = Tools.run(k, S); if (c.e) { $('res').innerHTML = warn([c.e]); return } const mP = miss(Tools.req(k, S, 1)), sd = Tools.send(k, c);
    $('res').innerHTML = `<h2>${c.h}</h2>${big(c.k.slice(1).map(x => [x[1] + (x[1] === '–' ? '' : ' ' + x[2]), x[0]]))}${c.w.filter(Boolean).map(x => x[0] === '+' ? `<p class="ok">${x.slice(1)}</p>` : `<p class="warn">${x}</p>`).join('')}${mP.length ? needs(mP, D.optn || 'ผลที่เป็นบาท') : ''}<div class="row" style="margin-top:12px">${k === 'water' && c.R.net > 0 ? '<button class="pri" data-a="tpump">ส่งอัตราการไหลไปหน้าปั๊ม</button>' : ''}${sd ? `<button class="pri" data-a="tsend">${sd[0]}</button>` : ''}${k === 'water' || k === 'eto' ? `<button data-a="teto">ใส่ ETo ${MON[+S.tools[k].month]} ลงหน้าสมดุลน้ำ</button>` : ''}<button data-a="tcopy">คัดลอกผล</button></div>${c.x}<details><summary>ที่มาของตัวเลข</summary>${dl(c.s.map(x => [`${x[0]}<br>${x[1]}`, x[2]]))}${Refs.of(k)}</details><p class="note">ใช้ประเมินขั้นต้น ${{ water: 'ETo คิดจากอุณหภูมิ (Hargreaves) และ Kc ตามช่วงโต ผลจึงต่างจากหน้าระบบน้ำที่ใช้ ETo และ Kc ที่คุณกรอก', pump: 'หน้านี้คิดทีละท่อเดียวและเผื่อมอเตอร์ 15% ส่วนหน้าระบบน้ำคิดทั้งแปลงและเผื่อ 20%', tractor: 'แรงฉุดจริงต่างจากสูตรได้ราว 25–50% ควรทดสอบหน้างานก่อนซื้อ', dryer: 'คิดจากสมดุลความร้อนของลม ควรวัดความชื้นเมล็ดระหว่างอบ' }[k] || Tools.NOTE[k]}</p>`;
  }
};
const toolAct = {
  tpull() { const k = Tools.sub, z = Tools.ZONE.includes(k) && zone()?.use === 'crop' ? zone() : null, { v, note } = Tools.pull(k, S, z), n = Object.keys(v).length; Object.assign(S.tools[k], v); commit(); all(); say([n ? `ดึงค่าจากฟาร์ม ${n} ช่อง กด "เลิกทำ" เพื่อเอากลับ` : 'ฟาร์มนี้ยังไม่มีค่าที่หมวดนี้ใช้ได้', note].filter(Boolean).join(' · ')) },
  tclear() { S.tools[Tools.sub] = Tools.base()[Tools.sub]; commit(); all(); say('ล้างแล้ว กด "เลิกทำ" เพื่อเอากลับ') },
  tpump() { const r = Tools.run('water', S).R; S.tools.pump.q = Math.max(.1, Math.round(r.Q * 10) / 10); S.tools.pump.hours = S.tools.water.hours; commit(); Tools.sub = 'pump'; all(); scrollTo(0, 0); say('ส่งอัตราการไหลและเวลาสูบแล้ว') },
  tsend() { const k = Tools.sub, [, to, v] = Tools.send(k, Tools.run(k, S)); Object.assign(S.tools[to], v); commit(); Tools.sub = to; all(); scrollTo(0, 0); say(`ส่งค่าไปหน้า${Tools.T[to].tab}แล้ว`) },
  teto() { const k = Tools.sub, m = +S.tools[k].month, old = S.eto[m], v = Math.round(Tools.run(k, S).R.eto * 100) / 100; S.eto[m] = v; commit(); say(`ETo ${MON[m]} เป็น ${v} มม./วัน${old != null && old !== v ? ` (เดิม ${old})` : ''}`) },
  tcopy() { navigator.clipboard.writeText(Tools.text(S, Tools.run(Tools.sub, S))).then(() => say('คัดลอกแล้ว'), () => say('คัดลอกไม่สำเร็จ')) }
};
/* ---------- วัสดุ ---------- */
function items() {
  const m = new Map(), put = (k, n, q, u) => { const o = m.get(k) || { k, n, q: 0, u }; o.q += q; m.set(k, o) }, cr = crops().filter(z => !miss(REQ.design(z, S)).length); let kw = 0;
  cr.forEach(z => { const r = C.design(z, S); kw = Math.max(kw, r.kw); if (z.sys !== 'flood') { put(z.sys, 'หัวจ่าย ' + SYS[z.sys].n, r.n, 'หัว'); put(r.lat.n, 'ท่อย่อย ' + r.lat.n, r.latLen * 1.05, 'ม.'); put(r.man_.n, 'ท่อ ' + r.man_.n + ' ยาว 4 ม.', r.manLen * 1.05 / 4, 'ท่อน') } put(r.main_.n, 'ท่อ ' + r.main_.n + ' ยาว 4 ม.', r.mainL * 1.05 / 4, 'ท่อน'); put('valve', 'วาล์วประจำชุด', r.sets, 'ตัว') });
  if (cr.some(z => z.sys !== 'flood')) put('filter', 'ชุดกรองน้ำ', 1, 'ชุด'); if (cr.length) put('pump', `ปั๊มพร้อมมอเตอร์ (${C.hp(kw)} แรงม้า คิดราคาต่อแรงม้า)`, C.hp(kw), 'แรงม้า');
  return [...m.values()].map(o => ({ ...o, q: o.k === 'pump' ? o.q : Math.ceil(o.q - 1e-9), p: S.price[o.k] ?? null }));
}
let canSave = null;

function boq() {
  if (none('ดูวัสดุ')) return; const m = miss(REQ.designs(S)), it = m.length ? [] : items(); if (m.length) { $('page').innerHTML = `<h2>รายการวัสดุ</h2>${needs(m, 'รายการวัสดุ')}<p class="note">จำนวนวัสดุมาจากแบบระบบน้ำ จึงต้องกรอกทุกแปลงปลูกให้ครบก่อน</p>`; return }
  $('page').innerHTML = `<h2 id="bh"></h2><div class="big" id="bs"></div><div class="scroll"><table><thead><tr><th>รายการ</th><th>จำนวน</th><th>หน่วย</th><th>ราคาต่อหน่วย</th><th>รวม (บาท)</th></tr></thead><tbody>${it.map((o, i) => `<tr><td>${o.n}</td><td>${f(o.q, o.k === 'pump' && o.q % 1 ? 2 : 0)}</td><td>${o.u}</td><td><input type="number" min="0" step="any" id="i-pr${i}" data-p="${esc(o.k)}" value="${o.p ?? ''}" aria-label="ราคา ${esc(o.n)}"></td><td></td></tr>`).join('')}<tr><td>ข้อต่อและอุปกรณ์เบ็ดเตล็ด 10%</td><td></td><td></td><td></td><td></td></tr></tbody></table></div><div class="row" style="margin-top:16px"><button class="pri" id="copy">คัดลอกตาราง</button><button id="csv"${canSave ? '' : ' hidden'}>ดาวน์โหลด CSV</button></div><p class="note">ใส่ราคาจริงจากร้านให้ครบทุกรายการ จึงจะรวมงบให้ ความยาวท่อเผื่อเศษ 5% แต่ละแปลงคิดท่อเมนแยกเส้นจากจุดสูบน้ำ ยังไม่รวมค่าแรง ค่าขุดบ่อ และระบบไฟฟ้า</p>`; sums();
}
function sums() {
  if (!$('bh')) return; const it = items(), mP = it.filter(o => o.p == null).map(o => ({ k: 'price.' + o.k, price: o.n })), sub = it.reduce((s, o) => s + o.q * o.p, 0), a = S.zones.reduce((s, z) => s + (z.use === 'crop' ? C.area(z.pts) : 0), 0), r = $('page').querySelectorAll('tbody tr'); it.forEach((o, i) => r[i].cells[4].textContent = o.p == null ? '–' : f(o.q * o.p)); r[it.length].cells[4].textContent = mP.length ? '–' : f(sub * .1);
  if (mP.length) { $('bh').textContent = 'วัสดุระบบน้ำ'; $('bs').className = ''; $('bs').innerHTML = needs(mP, 'งบรวม'); return } $('bs').className = 'big';
  $('bh').textContent = `ค่าวัสดุระบบน้ำราว ${f(sub * 1.1)} บาท`; $('bs').innerHTML = `<div><b>${f(sub * 1.1 / (a / 1600))}</b><span>บาทต่อไร่ปลูก</span></div><div><b>${rai(a)}</b><span>ไร่ปลูกทั้งหมด</span></div>`;
}
const rowsOut = () => { const it = items(), full = it.every(o => o.p != null), sub = it.reduce((s, o) => s + o.q * o.p, 0); return [['รายการ', 'จำนวน', 'หน่วย', 'ราคาต่อหน่วย', 'รวม'], ...it.map(o => [o.n, o.q, o.u, o.p ?? '', o.p == null ? '' : o.q * o.p]), ['ข้อต่อและอุปกรณ์เบ็ดเตล็ด 10%', '', '', '', full ? Math.round(sub * .1) : ''], ['รวม', '', '', '', full ? Math.round(sub * 1.1) : 'ราคายังไม่ครบ']] };
/* ---------- รวม ---------- */
function all() {
  goes = []; if (sel !== 'farm' && !zone()) sel = 'farm'; $('pname').value = S.name; $('ttl').textContent = TT[tab]; $('page').classList.toggle('dash', tab === 'dash'); document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  const pl = tab === 'plan' || tab === 'water'; $('work').hidden = !pl; $('page').hidden = pl;['t-rect', 't-poly'].forEach(i => $(i).hidden = tab === 'water'); btns(); if (pl) $('page').innerHTML = ''; else $('form').innerHTML = $('out').innerHTML = ''; if (pl) { form(); out(); hint(); draw() } else page(); mark();
}
const soft = () => { X[tab] ? X[tab](1) : tab === 'balance' ? bal() : tab === 'boq' ? sums() : (out(), draw()); mark() };
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.p) { if (t.value === '') delete S.price[t.dataset.p]; else S.price[t.dataset.p] = Math.max(0, +t.value); commit(); return soft() } const k = t.dataset.k; if (!k) return; let v = t.value;
  if (k === 'sel') { sel = v; if (X[tab]) page(); else form(); soft(); return $('i-sel').focus() }
  if (k === 'pts') { const p = v.trim().split(/\n+/).map(l => l.trim().split(/[\s,;]+/).map(Number)); if (p.length < 3 || p.some(a => a.length !== 2 || !a.every(Number.isFinite))) return say('พิกัดต้องมีอย่างน้อย 3 บรรทัด บรรทัดละ x, y'); if (zone()) zone().pts = p; else S.farm = p; commit(); out(); return fit() }
  const num = t.type === 'number'; if (num && v === '') { if (t.validity.badInput) say('ใส่เป็นตัวเลขเท่านั้น'); t.value = ''; v = null } else if (num) { const v0 = v = +v; if (t.min !== '') v = Math.max(+t.min, v); if (t.max !== '') v = Math.min(+t.max, v); if (v !== v0) say(`ค่าต้องอยู่ในช่วง ${t.min || '–'} ถึง ${t.max || 'ไม่จำกัด'} ปรับเป็น ${v} ให้แล้ว`); if (t.step === '1') v = Math.round(v); t.value = v }
  if (v == null && /^bg\./.test(k)) v = k === 'bg.op' ? 100 : 0;
  const z = zone(), s = k.split('.');
  if (s[0] === 'z') {
    if (s[1] === 'crop') { const nm = Object.values(CROPS).some(c => z.name === c.n); for (const q of [...CK, ...NK]) if (z[q] != null && z[q] === ref('z.' + q, z)) z[q] = null; z.crop = v; if (v && v !== 'other' && (nm || /^แปลงที่ /.test(z.name))) z.name = CROPS[v].n } else if (s[1] === 'sys') { z.sys = v; for (const q of WK) z[q] = null } else z[s[1]] = s[1] === 'm0' ? (v === '' ? null : +v) : v;
    if (s[1] === 'use' && USES[v] && /^แปลงที่ /.test(z.name)) z.name = USES[v].n;
  } else if (k === 'clim') { for (const q of [...M12('eto'), ...M12('rain'), ...M12('psh')]) if (get(q) != null && get(q) === ref(q)) put(q, null); S.clim = v }
  else if (s[0] === 'tools') { const same = Tools.fields(s[1]).map(q => `tools.${s[1]}.${q[0]}`).filter(q => q !== k && get(q) != null && get(q) === ref(q)), was = same.map(q => ref(q)); put(k, v); same.forEach((q, i) => { if (ref(q) !== was[i]) put(q, null) }) }
  else { if (s[0] === 'ops' && s[2] === 'op') for (const q of 'wsed') { const p = `ops.${s[1]}.${q}`; if (get(p) != null && get(p) === ref(p)) put(p, null) } put(k, v) }
  commit(); if ((s[0] === 'tools' && t.tagName === 'SELECT') || k === 'clim' || k === 'sol.vs' || (s[0] === 'ops' && s[2] === 'op')) { page(); mark(); $('i-' + k)?.focus() } else { if (['z.crop', 'z.sys', 'z.use'].includes(k)) { form(); $('i-' + k)?.focus() } soft() }
});
$('pname').addEventListener('change', e => { S.name = e.target.value.trim() || 'ไม่มีชื่อ'; e.target.value = S.name; commit() });
const saveFile = async (filename, data) => { try { await canSave.save({ filename, data }) } catch { say('ยังไม่ได้บันทึกไฟล์') } };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, z = zone();
  if (d.mo) return pick(+d.mo); if (d.w) { mode = d.w; return bars() }
  if (d.go) return go(goes[+d.go]);
  if (d.sub != null) { Tools.sub = d.sub; all(); return scrollTo(0, 0) } if (d.dia) { S.tools.pump.dia = +d.dia; commit(); all(); return document.querySelector(`[data-dia="${d.dia}"]`)?.focus() } if (toolAct[d.a]) return toolAct[d.a]();
  if (d.a === 'real') return $('fresh').click();
  if (d.a === 'farmnew') { S.farm = []; sel = 'farm'; commit(); all(); setTool('poly'); return say('วาดขอบเขตใหม่ หรือกด "เลิกทำ" เพื่อเอาของเดิมกลับ') }
  if (d.a === 'ref') { let n = 0; for (const k of d.keys.split(',')) { const v = ref(k); if (get(k) == null && v != null) { put(k, v); n++ } } commit(); all(); return say(n ? `เติมค่าอ้างอิง ${n} ช่อง ตรวจและแก้เป็นค่าจริงได้` : S.clim || !/eto|psh/.test(d.keys) ? 'ไม่มีช่องว่างที่มีค่าอ้างอิง' : 'เลือกภาคก่อน') }
  if (d.goto) { sel = d.goto; d.t || (tab = 'water'); all(); fit(); return scrollTo(0, 0) }
  if (d.t) { if (d.t === 'tools' && tab === 'tools') Tools.sub = ''; scrollTo(0, 0); if (tool !== 'sel') setTool('sel'); tab = d.t; all(); if (!$('work').hidden) fit() } else if (d.tool) setTool(d.tool);
  else if (d.s) { sel = d.s; form(); out(); draw(); if (innerWidth <= 820) $('form').scrollIntoView({ block: 'nearest' }) }
  else if (d.a === 'design') { tab = 'water'; all(); fit() }
  else if (d.a === 'bgdel') { S.bg = null; commit(); all() }
  else if (d.a === 'opadd') { if (S.ops.length < 20) S.ops.push(newOp()); commit(); page() }
  else if (d.a === 'opdel') { S.ops.splice(+d.i, 1); commit(); page() }
  else if (d.a === 'del') { S.zones = S.zones.filter(a => a !== z); sel = 'farm'; commit(); all(); say('ลบแล้ว กด "เลิกทำ" เพื่อเอากลับ') }
  else if (d.a === 'dup') { let i = 1; while (S.zones.some(a => a.id === 'z' + i)) i++; S.zones.push({ ...z, id: 'z' + i, name: (z.name + ' (สำเนา)').slice(0, 60), pts: z.pts.map(p => [p[0] + 10, p[1] - 10]) }); sel = 'z' + i; commit(); all() }
  else ({ undo: () => step(hist, fut), redo: () => step(fut, hist), zin: () => zoom(1.3), zout: () => zoom(1 / 1.3), mode: () => { const h = document.documentElement, dk = h.dataset.mode ? h.dataset.mode === 'dark' : h.dataset.theme ? h.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; h.dataset.mode = dk ? 'light' : 'dark'; try { localStorage.setItem(KEY + '-mode', h.dataset.mode) } catch { } }, fit, done: closePoly, calok: calib,
    fresh: () => { window.Cloud?.detach(); S = base(); sel = 'farm'; tab = 'plan'; commit(); all(); fit(); say('เริ่มโครงการเปล่าแล้ว กด "เลิกทำ" เพื่อกลับ') },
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
