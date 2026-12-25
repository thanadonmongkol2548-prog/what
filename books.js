// สูตรเพิ่มของหน้า "เครื่องคิดงาน" จากตำราและเอกสารอ้างอิง (ต่อจาก agri.js) ไม่ยุ่งกับหน้าจอ ทดสอบด้วย node test.js
if (typeof module !== 'undefined') { require('./calc.js'); globalThis.Agri = require('./agri.js') }
const Books = ((A, C) => {
  const patm = z => 101.3 * ((293 - 0.0065 * z) / 293) ** 5.26; // kPa, FAO-56 สมการ 7
  const midday = m => C.DAYS.slice(0, m).reduce((a, b) => a + b, 0) + 15;
  const root = (f, lo, hi) => { for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; f(m) > 0 ? hi = m : lo = m } return (lo + hi) / 2 }; // f เพิ่มขึ้นตาม x

  /* ---------- น้ำพืช ---------- */
  // Penman–Monteith FAO-56 สมการ 6: ea kPa, u ม./วิ ที่สูง zw ม., n ชม.แดด, G MJ/ม²/วัน
  function penman({ lat, alt, J, tmax, tmin, ea, u, zw = 2, n, G = 0 }) {
    const T = (tmax + tmin) / 2, es = (A.psat(tmax) + A.psat(tmin)) / 2, D = 4098 * A.psat(T) / (T + 237.3) ** 2, g = 0.665e-3 * patm(alt);
    const f = lat * Math.PI / 180, dec = 0.409 * Math.sin(2 * Math.PI * J / 365 - 1.39), N = 24 / Math.PI * Math.acos(-Math.tan(f) * Math.tan(dec));
    const Ra = A.ra(lat, J), Rs = (0.25 + 0.5 * Math.min(n, N) / N) * Ra, Rso = (0.75 + 2e-5 * alt) * Ra, Rns = 0.77 * Rs;
    const Rnl = 4.903e-9 * ((tmax + 273.16) ** 4 + (tmin + 273.16) ** 4) / 2 * (0.34 - 0.14 * Math.sqrt(ea)) * (1.35 * Math.min(1, Rs / Rso) - 0.35);
    const Rn = Rns - Rnl, u2 = u * 4.87 / Math.log(67.8 * zw - 5.42), den = D + g * (1 + 0.34 * u2);
    const rad = 0.408 * D * (Rn - G) / den, aero = g * 900 / (T + 273) * u2 * (es - ea) / den;
    return { T, es, ea, D, g, N, Ra, Rs, Rns, Rnl, Rn, u2, rad, aero, eto: rad + aero };
  }
  const eto = v => penman({ ...v, J: midday(+v.month), ea: v.rh / 100 * (A.psat(v.tmax) + A.psat(v.tmin)) / 2 });
  // ky ผลผลิตตอบสนองต่อน้ำ (FAO 33) · ec,b เกณฑ์และความชันทนเค็ม (Maas–Hoffman, FAO 29)
  const CROPS = {
    rice: { n: 'ข้าว', ec: 3, b: 12 }, maize: { n: 'ข้าวโพด', ky: 1.25, ec: 1.7, b: 12 }, cane: { n: 'อ้อย', ky: 1.2, ec: 1.7, b: 5.9 },
    soy: { n: 'ถั่วเหลือง', ky: 0.85, ec: 5, b: 20 }, groundnut: { n: 'ถั่วลิสง', ky: 0.7, ec: 3.2, b: 29 }, sorghum: { n: 'ข้าวฟ่าง', ky: 0.9, ec: 6.8, b: 16 },
    sunflower: { n: 'ทานตะวัน', ky: 0.95 }, cotton: { n: 'ฝ้าย', ky: 0.85, ec: 7.7, b: 5.2 }, tomato: { n: 'มะเขือเทศ', ky: 1.05, ec: 2.5, b: 9.9 },
    pepper: { n: 'พริก', ky: 1.1, ec: 1.5, b: 14 }, onion: { n: 'หอมหัวใหญ่', ky: 1.1, ec: 1.2, b: 16 }, cabbage: { n: 'กะหล่ำปลี', ky: 0.95, ec: 1.8, b: 9.7 },
    lettuce: { n: 'ผักกาดหอม', ec: 1.3, b: 13 }, cucumber: { n: 'แตงกวา', ec: 2.5, b: 13 }, watermelon: { n: 'แตงโม', ky: 1.1 },
    potato: { n: 'มันฝรั่ง', ky: 1.1, ec: 1.7, b: 12 }, sweet: { n: 'มันเทศ', ec: 1.5, b: 11 }, bean: { n: 'ถั่ว (เมล็ดแห้ง)', ky: 1.15, ec: 1, b: 19 },
    orange: { n: 'ส้ม', ky: 1.1, ec: 1.3, b: 13.1 }, mung: { n: 'ถั่วเขียว', ec: 1.8, b: 20.7 }, banana: { n: 'กล้วย', ky: 1.2 }
  };
  const having = k => Object.fromEntries(Object.entries(CROPS).filter(c => c[1][k]));
  function yieldw(v) { const ky = CROPS[v.crop].ky, def = 1 - v.eta / v.etm, loss = Math.min(1, ky * def), y = v.ym * (1 - loss); return { ky, def, loss, y, lost: v.ym - y, baht: (v.ym - y) * v.area * v.price } }
  // เกณฑ์ปัญหาการซึมจาก SAR และ ECw: [SAR ไม่เกิน, EC ที่ไม่มีปัญหา, EC ที่มีปัญหารุนแรง] FAO 29 ตาราง 1
  const SARS = [[3, 0.7, 0.2], [6, 1.2, 0.3], [12, 1.9, 0.5], [20, 2.9, 1.3], [40, 5, 2.9]];
  function salt(v) {
    const c = CROPS[v.crop], ece = c.ec + (100 - v.target) / c.b, ok = 5 * ece > v.ecw, lr = ok ? v.ecw / (5 * ece - v.ecw) : Infinity, can = lr < 1;
    const y = Math.max(0, Math.min(100, 100 - c.b * (1.5 * v.ecw - c.ec)));
    const sar = v.na / Math.sqrt((v.ca + v.mg) / 2), q = SARS.find(s => sar <= s[0]) || SARS[4], risk = Number.isFinite(sar) ? v.ecw > q[1] ? 0 : v.ecw >= q[2] ? 1 : 2 : null;
    return { c, ece, lr, can, aw: can ? v.net / (1 - lr) : NaN, extra: can ? v.net / (1 - lr) - v.net : NaN, y, soil: 1.5 * v.ecw, sar, risk };
  }

  /* ---------- ชลศาสตร์ ---------- */
  function npsh(v) {
    const pa = patm(v.alt), pv = A.psat(v.tw), rho = 1000 * (1 - (v.tw + 288.9414) / (508929.2 * (v.tw + 68.12963)) * (v.tw - 3.9863) ** 2);
    const m = 1000 / (rho * 9.81), hf = C.hw(v.len, v.q, v.dia, A.PIPEMAT[v.mat].c) * (1 + v.minor / 100), vel = v.q / 3600 / (Math.PI * (v.dia / 1000) ** 2 / 4);
    const a = (pa - pv) * m - hf - v.suc; return { pa, pv, hp: pa * m, hv: pv * m, hf, vel, a, spare: a - v.r, zmax: (pa - pv) * m - hf - v.r - 0.5 };
  }
  // n ของแมนนิง ค่าอยู่ในช่วงของ FAO Irrigation Manual ตาราง 17 และ FAO Training Series ตาราง 37
  const LINING = { conc: { n: 'คอนกรีต', m: 0.015 }, brick: { n: 'อิฐก่อฉาบ', m: 0.015 }, rubble: { n: 'หินก่อ', m: 0.025 }, earth: { n: 'ดิน สะอาด', m: 0.022, soil: 1 }, grass: { n: 'ดิน มีหญ้าสั้น', m: 0.027, soil: 1 }, weed: { n: 'ดิน มีวัชพืช', m: 0.035, soil: 1 } };
  function channel(v) {
    const n = LINING[v.lin].m, S = v.slope / 1000, at = y => { const a = (v.b + v.z * y) * y, p = v.b + 2 * y * Math.sqrt(1 + v.z ** 2); return { a, p, r: a / p, t: v.b + 2 * v.z * y, q: a * (a / p) ** (2 / 3) * Math.sqrt(S) / n } };
    const y = root(y => at(y).q - v.q, 1e-6, 50), g = at(y), vel = v.q / g.a; return { n, S, y, ...g, vel, fr: vel / Math.sqrt(9.81 * g.a / g.t), at };
  }
  // Cone, Francis, Cipolletti แปลงจากหน่วยฟุต (USBR Water Measurement Manual สมการ 7-4 ถึง 7-7)
  const WEIRS = { v90: { n: 'สามเหลี่ยม 90°' }, rect: { n: 'สี่เหลี่ยม บีบสองข้าง' }, full: { n: 'สี่เหลี่ยม เต็มความกว้างราง' }, cip: { n: 'คางหมู (Cipolletti)' } };
  function weir(v) { const H = v.h / 100, L = v.w, q = { v90: 1.3424 * H ** 2.48, rect: 1.84 * (L - 0.2 * H) * H ** 1.5, full: 1.84 * L * H ** 1.5, cip: 1.86 * L * H ** 1.5 }[v.type]; return { H, q, ls: q * 1000, m3h: q * 3600, vol: q * 3600 * v.hours } }

  /* ---------- ดินและระบายน้ำ ---------- */
  // CN ความชื้นดินปานกลาง กลุ่มดิน A B C D (NRCS NEH 650 บท 2)
  const LAND = {
    row: { n: 'พืชไร่เป็นแถว ปลูกตามแนวตรง', cn: [67, 78, 85, 89] }, cont: { n: 'พืชไร่เป็นแถว ปลูกตามแนวระดับ', cn: [65, 75, 82, 86] }, terr: { n: 'พืชไร่ แนวระดับ มีขั้นบันได', cn: [62, 71, 78, 81] },
    grain: { n: 'ธัญพืชหว่าน', cn: [63, 75, 83, 87] }, bare: { n: 'ดินเปลือย', cn: [77, 86, 91, 94] }, past: { n: 'ทุ่งหญ้า สภาพดี', cn: [39, 61, 74, 80] }, over: { n: 'ทุ่งหญ้า แทะเล็มหนัก', cn: [68, 79, 86, 89] },
    orch: { n: 'สวนไม้ผลมีหญ้าคลุม', cn: [32, 58, 72, 79] }, wood: { n: 'ป่า สภาพดี', cn: [30, 55, 70, 77] }, yard: { n: 'ลานบ้านและโรงเรือนฟาร์ม', cn: [59, 74, 82, 86] }
  };
  const HSG = { 0: { n: 'A ซึมเร็ว (ทราย)' }, 1: { n: 'B ปานกลาง (ร่วน)' }, 2: { n: 'C ช้า (ร่วนเหนียวปนทราย)' }, 3: { n: 'D ช้ามาก (เหนียว)' } };
  function runoff(v) { const cn = LAND[v.land].cn[+v.hsg], S = 25400 / cn - 254, Ia = 0.2 * S, q = v.p > Ia ? (v.p - Ia) ** 2 / (v.p + 0.8 * S) : 0, ha = v.area * 0.16; return { cn, S, Ia, q, pc: q / v.p * 100, vol: q * v.area * 1.6, peak: v.c * v.i * ha / 360, ha } }
  // P และความยาวลาดสูงสุดของการปลูกตามแนวระดับ แปรตามความลาด (FAO Soils Bulletin 70 ตาราง 33) [ความลาดไม่เกิน %, แนวระดับ, สลับแถบหญ้า, ความยาวลาด ม.]
  const PTAB = [[8, 0.5, 0.25, 122], [12, 0.6, 0.3, 36], [16, 0.7, 0.3, 24], [20, 0.8, 0.4, 18], [25, 0.9, 0.4, 15], [Infinity, 1, 1, 0]];
  // K จากเนื้อดิน (Wischmeier & Smith 1978 หน่วย SI): st ดินทรายแป้งรวมทรายละเอียดมาก %, cl ดินเหนียว %, om อินทรียวัตถุ %
  const STRUC = { 1: { n: 'เม็ดละเอียดมาก' }, 2: { n: 'เม็ดละเอียด' }, 3: { n: 'เม็ดปานกลางถึงหยาบ' }, 4: { n: 'ก้อนเหลี่ยม แผ่น หรือแน่นทึบ' } };
  const PERM = { 1: { n: 'เร็วมาก' }, 2: { n: 'ค่อนข้างเร็ว' }, 3: { n: 'ปานกลาง' }, 4: { n: 'ค่อนข้างช้า' }, 5: { n: 'ช้า' }, 6: { n: 'ช้ามาก' } };
  function soilk(v) { const M = v.st * (100 - v.cl), a = 2.8e-7 * M ** 1.14 * (12 - Math.min(4, v.om)), b = 4.3e-3 * (v.str - 2), c = 3.3e-3 * (v.per - 3); return { M, a, b, c, k: Math.max(0.005, a + b + c) } }
  const PRAC = { none: { n: 'ไม่มี ปลูกขึ้นลงตามลาด' }, cont: { n: 'ปลูกตามแนวระดับ' }, strip: { n: 'ปลูกตามแนวระดับสลับแถบหญ้า' } };
  const prow = s => PTAB.find(r => s <= r[0]), pfac = (k, s) => k === 'none' ? 1 : prow(s)[k === 'strip' ? 2 : 1];
  function usle(v) {
    const R = Math.max(0, 0.4669 * v.rain - 12.1415), m = v.slope < 1 ? 0.2 : v.slope <= 3 ? 0.3 : v.slope < 5 ? 0.4 : 0.5, th = Math.atan(v.slope / 100), LS = (v.len / 22.13) ** m * (65.41 * Math.sin(th) ** 2 + 4.56 * Math.sin(th) + 0.065);
    const f = k => R * v.k * LS * v.c * pfac(k, v.slope), a = f(v.prac); return { R, m, LS, P: pfac(v.prac, v.slope), max: prow(v.slope)[3], a, rai: a / 6.25, tot: a / 6.25 * v.area, mm: a / 13, opts: Object.keys(PRAC).map(k => [PRAC[k].n, f(k) / 6.25]) };
  }
  // ความลึกเทียบเท่าของ Hooghoudt ตามสมการ Moody (1966)
  const eqd = (D, L, r) => D / L <= 0.3 ? D / (1 + D / L * (8 / Math.PI * Math.log(D / r) - 3.4)) : Math.PI * L / (8 * (Math.log(L / r) - 1.15));
  function drain(v) {
    const h = v.dd - v.wt, D = v.bar - v.dd, r = v.dia / 2000, q = v.q / 1000; let L = Math.sqrt((8 * v.kb * D * h + 4 * v.ka * h * h) / q), d = D;
    for (let i = 0; i < 300; i++) { d = Math.min(D, eqd(D, L, r)); L = (L + Math.sqrt((8 * v.kb * d * h + 4 * v.ka * h * h) / q)) / 2 }
    return { h, D, d, L, below: 8 * v.kb * d * h, above: 4 * v.ka * h * h, m: 1600 / L * v.area, Q: q * v.area * 1600 / 24 };
  }

  /* ---------- เครื่องจักรและการปลูก ---------- */
  function seed(v) { const hill = 1600 / (v.rs * v.ps), pl = hill * v.per, sd = pl / (v.ger / 100 * v.sur / 100), kg = sd * v.tsw / 1e6; return { hill, pl, sd, kg, tot: kg * v.area, cost: kg * v.area * v.price, drop: 100 / v.ps } }
  function spray(v) { const ha = 600 * v.q / (v.s * v.w), rai = ha / 6.25, n = v.tank / rai; return { ha, rai, cover: n, chem: v.dose * n, vol: rai * v.area, tanks: Math.ceil(v.area / n - 1e-9), all: v.dose * v.area, t100: 360 / v.s } }

  /* ---------- หลังเก็บเกี่ยว ---------- */
  // a,b ของ Shedd/Hukill–Ives (ASABE D272) ความดันตก Pa/ม. ที่ลม ม³/วิ/ม² · bd ความหนาแน่นกอง กก./ม³
  const GRAIN = { rice: { n: 'ข้าวเปลือก', a: 25700, b: 13.2, bd: 579 }, maize: { n: 'ข้าวโพด', a: 20700, b: 30.4, bd: 721 }, soy: { n: 'ถั่วเหลือง', a: 10200, b: 16, bd: 772 } };
  function airflow(v) { const g = GRAIN[v.grain], u = v.air / 60 / v.floor, dp = g.a * u * u / Math.log(1 + g.b * u), Pa = dp * v.depth * v.pack, t = v.floor * v.depth * g.bd / 1000; return { u, dp, Pa, mm: Pa / 9.80665, kw: v.air / 60 * Pa / (v.eff / 100) / 1000, t, per: v.air / t } }
  function store(v) { const r = v.dia / 2, hc = r * Math.tan(v.rep * Math.PI / 180), cyl = Math.PI * r * r * v.h, cone = v.top === 'cone' ? Math.PI * r * r * hc / 3 : 0, m3 = cyl + cone; return { hc: cone ? hc : 0, cyl, cone, m3, t: m3 * v.bd / 1000, dry: m3 * v.bd / 1000 * (1 - v.mc / 100), val: m3 * v.bd / 1000 * v.price } }
  function air(v) {
    const P = patm(v.alt), hr = e => 0.622 * e / (P - e), e = v.rh / 100 * A.psat(v.t), w = hr(e), l = Math.log(e / 0.6108), dew = 237.3 * l / (17.27 - l);
    const wb = root(x => ((2501 - 2.326 * x) * hr(A.psat(x)) - 1.006 * (v.t - x)) / (2501 + 1.86 * v.t - 4.186 * x) - w, -20, v.t);
    return { P, e, w, dew, wb, h: 1.006 * v.t + w * (2501 + 1.86 * v.t), vol: 0.287 * (v.t + 273.15) * (1 + 1.608 * w) / P, vpd: A.psat(v.t) - e, emc: Object.values(A.GRAINS).map(g => [g.n, A.emc(g, v.t, Math.min(0.99, v.rh / 100))]) };
  }
  function cool(v) { const cp = 0.837 + 3.348 * v.mc / 100, q = v.wt * 1000 * cp * (v.t1 - v.t2), kw = q / 3600 / v.hours; return { cp, q, kw, tr: kw / 3.517, el: kw / v.cop, kwh: q / 3600 / v.cop, baht: q / 3600 / v.cop * v.kwhPrice, perT: q / 3600 / v.cop * v.kwhPrice / v.wt } }

  /* ---------- ปศุสัตว์ โรงเรือน พลังงาน ---------- */
  const thiOf = (t, rh) => 1.8 * t + 32 - (0.55 - 0.0055 * rh) * (1.8 * t - 26);
  const HEAT = [[72, 'สบาย'], [80, 'เครียดเล็กน้อย'], [90, 'เครียดปานกลาง'], [Infinity, 'เครียดรุนแรง']];
  function thi(v) { const x = thiOf(v.t, v.rh), i = HEAT.findIndex(h => x < h[0]), w = air({ t: v.t, rh: v.rh, alt: 0 }), tp = v.t - v.pad / 100 * (v.t - w.wb), rp = Math.min(100, rhAt(tp, w, v.t)); return { x, i, name: HEAT[i][1], wb: w.wb, tp, rp, xp: thiOf(tp, rp), ip: HEAT.findIndex(h => thiOf(tp, rp) < h[0]) } }
  // RH หลังผ่านแผ่นเปียก: ระเหยน้ำที่เอนทัลปีคงที่
  const rhAt = (tp, a, t) => { const w = (1.006 * (t - tp) + a.w * (2501 + 1.86 * t)) / (2501 + 1.86 * tp), e = w * a.P / (0.622 + w); return 100 * e / A.psat(tp) };
  function green(v) {
    const a = air({ t: v.t, rh: v.rh, alt: 0 }), tp = v.t - v.pad / 100 * (v.t - a.wb), area = v.L * v.W, heat = v.sun * v.tau / 100 * (1 - v.et / 100) * area / 1000, V = heat * a.vol / (1.006 * v.rise);
    return { wb: a.wb, tp, tx: tp + v.rise, area, heat, V, m3h: V * 3600, ach: V * 60 / (area * v.H), pad: V / v.vp, vel: V / (v.W * v.H), water: Math.max(0, (1.006 * (v.t - tp)) / (2501 + 1.86 * tp - 4.186 * tp) / a.vol * V * 3600) };
  }
  // VS กก./ตัว/วัน และ Bo ม³มีเทน/กก.VS (IPCC 2006 เล่ม 4 บท 10 ภาคผนวก เอเชีย)
  const HERD = { swine: { n: 'สุกรขุน', vs: 0.3, bo: 0.29 }, sow: { n: 'สุกรพันธุ์', vs: 0.3, bo: 0.29 }, dairy: { n: 'โคนม', vs: 2.8, bo: 0.13 }, cattle: { n: 'โคเนื้อ', vs: 2.3, bo: 0.1 }, buff: { n: 'กระบือ', vs: 3.9, bo: 0.1 }, hen: { n: 'ไก่', vs: 0.02, bo: 0.24 } };
  function biogas(v) { const h = HERD[v.herd], vs = v.n * h.vs * v.col / 100, ch4 = vs * h.bo * v.dig / 100, gas = ch4 / (v.ch / 100), mj = ch4 * 35.8; return { vs, ch4, gas, mj, lpg: mj / 46, kwh: mj / 3.6 * v.gen / 100, tank: v.flow * v.hrt, olr: vs / (v.flow * v.hrt), save: mj / 46 * 30 * v.lpg } }

  /* ---------- ลงทุน ---------- */
  function econ(v) {
    const cf = v.inc - v.exp, pv = r => { let s = -v.inv; for (let y = 1; y <= v.life; y++) s += cf / (1 + r) ** y; return s + v.sal / (1 + r) ** v.life }, i = v.rate / 100, npv = pv(i);
    let disc = NaN, s = -v.inv; for (let y = 1; y <= v.life && !(disc > 0); y++) { const a = cf / (1 + i) ** y; if (s + a >= 0) disc = y - 1 + -s / a; s += a }
    const irr = pv(-0.99) > 0 && pv(10) < 0 ? root(r => -pv(r), -0.99, 10) * 100 : NaN, crf = i ? i * (1 + i) ** v.life / ((1 + i) ** v.life - 1) : 1 / v.life, year = (v.inv - v.sal) * crf + v.sal * i;
    const an = 1 / crf, ben = v.inc * an + v.sal / (1 + i) ** v.life; return { cf, npv, irr, pay: cf > 0 ? v.inv / cf : NaN, disc, crf, year, need: year + v.exp, bc: ben / (v.inv + v.exp * an) };
  }

  /* ---------- น้ำในดิน การให้น้ำ บ่อ และท่อ ---------- */
  function soilw(v) { const g = (v.wet - v.dry) / v.dry, th = g * v.bd * 100, tot = (v.fc - v.pwp) * v.root * 10, def = Math.max(0, (v.fc - th) * v.root * 10), use = def / tot * 100, mm = def / v.eff * 100, vol = mm * 1.6 * v.area; return { g: g * 100, th, tot, def, use, mm, vol, hours: vol / v.q } }
  // DU = เฉลี่ยหนึ่งในสี่ที่น้อยที่สุด ÷ เฉลี่ยทั้งหมด, CU ของ Christiansen
  function unif(v) { const a = Object.keys(v).filter(k => /^c\d+$/.test(k) && Number.isFinite(v[k])).map(k => v[k]).sort((x, y) => x - y), m = a.reduce((x, y) => x + y, 0) / a.length, q = a.slice(0, Math.max(1, Math.round(a.length / 4))), low = q.reduce((x, y) => x + y, 0) / q.length; return { a, m, low, du: low / m * 100, cu: (1 - a.reduce((x, y) => x + Math.abs(y - m), 0) / (m * a.length)) * 100, mult: m / low, min: a[0], max: a[a.length - 1] } }
  // [เนื้อธาตุ %, ละลายได้ กรัม/ลิตร] FAO Irrigation Manual 9 ตาราง 22
  const FERT = { urea: { n: 'ยูเรีย 46-0-0 (คิดเป็น N)', p: 46, s: 1100 }, as: { n: 'แอมโมเนียมซัลเฟต 21-0-0 (N)', p: 21, s: 710 }, an: { n: 'แอมโมเนียมไนเตรต 34.5-0-0 (N)', p: 34.5, s: 1190 }, kn: { n: 'โพแทสเซียมไนเตรต 13-0-46 (K₂O)', p: 46, s: 320 }, map: { n: 'โมโนแอมโมเนียมฟอสเฟต 14-61-0 (P₂O₅)', p: 61, s: 230 }, own: { n: 'ปุ๋ยอื่น กรอกตามฉลาก' } };
  function fertig(v) { const per = v.ppm / v.pct * 100, vol = v.q * v.hours, kg = per * vol / 1000, need = kg * 1000 / v.sol; return { per, vol, kg, need, rate: v.tank / v.inj, gl: kg * 1000 / v.tank, rai: kg / v.area } }
  // ค้อนน้ำ FAO Irrigation Manual 5 สมการ 10 (ปิดช้า) และ 11 (ปิดทันที)  e = kPa
  const WALL = { upvc: { n: 'uPVC', e: 0.28e7 }, steel: { n: 'เหล็ก', e: 21e7 }, conc: { n: 'คอนกรีต', e: 2.1e7 } };
  function hammer(v) { const V = v.q / 3600 / (Math.PI * (v.dia / 1000) ** 2 / 4), E = WALL[v.mat].e, f = Math.sqrt(E / (E + 294000 * v.dia / v.t)), fast = 1423 * V * f, slow = 0.07 * V * v.len * 3.28 ** 2 / v.ts * 6.894757, a = 1423 * f, up = Math.min(fast, slow) / 100; return { V, a, fast: fast / 100, slow: slow / 100, up, max: v.ps + up, tc: 2 * v.len / a, safe: slow / 100 > v.pr - v.ps && v.pr > v.ps ? slow * v.ts / 100 / (v.pr - v.ps) : v.ts } }
  const ram = v => { const q = v.eff / 100 * v.qs * v.hs / v.hd; return { q, day: q * 1.44, waste: v.qs - q, lo: Math.max(3 * v.hs, 0.1 * v.dia), hi: 7 * v.hs } };
  function well(v) { const s = v.pwl - v.swl, sc = v.q / s, dd = v.want / sc, dyn = v.swl + dd, set = dyn + v.sub; return { s, sc, dd, dyn, set, max: Math.max(0, (v.depth - v.sub - v.swl) * sc) } }
  const PIPES = { conc: { n: 'คอนกรีต' }, cmp: { n: 'เหล็กลูกฟูก' } }, INLET = { sq: { n: 'เสมอกำแพง ขอบเหลี่ยม', k: 0.5 }, rd: { n: 'ขอบมนลบมุมดี', k: 0.08 }, pr: { n: 'ปลายท่อยื่นออกมา', k: 0.9 } };
  // ความเร็วที่ดินทนได้ ม./วินาที (FAO x5744e ตาราง 3)
  const BED = { sand: { n: 'ทรายหยาบ ดินทรายเบา', v: 0.5 }, sl: { n: 'ดินร่วนปนทราย', v: 0.8 }, loam: { n: 'ดินร่วน ดินตะกอน', v: 0.9 }, cl: { n: 'ดินร่วนเหนียว', v: 1 }, clay: { n: 'ดินเหนียวแข็ง กรวด', v: 1.4 } }, DIAS = [0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5];
  // ท่อไหลเต็ม: คอนกรีตใช้ λ 0.03 ตามเอกสาร ลูกฟูกแปลงจากแมนนิง n 0.024
  function culvert(v) { const at = D => { const lam = v.mat === 'conc' ? 0.03 : 8 * 9.81 * 0.024 ** 2 / (D / 4) ** (1 / 3), A = Math.PI * D * D / 4, c = 1 / Math.sqrt(INLET[v.inlet].k + lam * v.len / D + 1), u = c * Math.sqrt(2 * 9.81 * v.h); return { D, c, u, q: u * A * v.nb } }, all = DIAS.map(at), p = all.find(x => x.q >= v.q) || null, l = p || all[all.length - 1], u = v.q / (v.nb * Math.PI * l.D ** 2 / 4); return { at, all, p, l, u, prot: 2.2 * Math.min(u, l.u) / BED[v.bed].v } }
  function empty(v) { const A2 = Math.PI * (v.dia / 1000) ** 2 / 4, A1 = v.area * 1600, t = h => 0.75 * A1 / A2 * (Math.sqrt(v.h1) - Math.sqrt(h)) / 3600; return { A1, A2, hours: t(v.h2), vol: A1 * (v.h1 - v.h2), half: t((v.h1 + v.h2) / 2), at: d => 0.75 * A1 / (Math.PI * (d / 1000) ** 2 / 4) * (Math.sqrt(v.h1) - Math.sqrt(v.h2)) / 3600 } }

  /* ---------- ไฟฟ้า ---------- */
  // ความต้านทานตัวนำที่ 75°C โอห์ม·มม²/ม. จากค่าที่ 20°C ของ IEC 60028 (0.01724) และ 60889 (0.02826)
  const WIRE = { cu: { n: 'ทองแดง', r: 0.017241 * (1 + 0.00393 * 55) }, al: { n: 'อะลูมิเนียม', r: 0.028264 * (1 + 0.00403 * 55) } }, SQ = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
  function cable(v) { const p = v.kw * 1000 / (v.me / 100), I = p / ((v.ph === '3' ? Math.sqrt(3) : 1) * v.volt * v.pf), at = s => { const R = WIRE[v.mat].r / s, d = (v.ph === '3' ? Math.sqrt(3) : 2) * v.len * R * I; return { s, d, pc: d / v.volt * 100, loss: (v.ph === '3' ? 3 : 2) * I * I * R * v.len / 1000 } }, all = SQ.map(at), pick = all.find(x => x.pc <= v.lim) || null; return { I, kva: p / v.pf / 1000, at, all, pick, l: pick || all[all.length - 1] } }

  /* ---------- งานดินและโครงสร้าง ---------- */
  // ดินฟู % (FAO x5744e ตาราง 2)
  const SWELL = { clay: { n: 'ดินเหนียว', s: 40 }, loam: { n: 'ดินร่วน', s: 25 }, sand: { n: 'ทราย กรวด', s: 12 } };
  function pondx(v) { const side = d => (v.L - 2 * v.z * d) * (v.W - 2 * v.z * d), A = v.L * v.W, B = side(v.d), pr = (a, m, b, d) => (a + 4 * m + b) / 6 * d, V = pr(A, side(v.d / 2), B, v.d), wd = v.d - v.fb, water = pr(side(v.fb), side((v.fb + v.d) / 2), B, wd), loose = V * (1 + v.sw / 100); return { A, B, V, va: (A + B) / 2 * v.d, water, loose, trips: Math.ceil(loose / v.truck), cost: V * v.price, bl: v.L - 2 * v.z * v.d, bw: v.W - 2 * v.z * v.d, wa: side(v.fb) } }
  function dike(v) { const h = v.wd + v.fb, ch = h / (1 - v.sa / 100), base = v.top + ch * (v.sd + v.sw), sec = (v.top + base) / 2 * ch; return { h, ch, base, sec, vol: sec * v.len, fin: (v.top + v.top + h * (v.sd + v.sw)) / 2 * h * v.len } }
  // ส่วนผสมปูน:ทราย:หิน และจำนวนถุงต่อ ลบ.ม. จาก FAO S1250E ตาราง 3.13
  const MIX = { m124: { n: '1 : 2 : 4', s: 2, g: 4, b: 5.7 }, m1153: { n: '1 : 1.5 : 3', s: 1.5, g: 3, b: 7.3 }, m123: { n: '1 : 2 : 3', s: 2, g: 3, b: 6.7 }, m135: { n: '1 : 3 : 5', s: 3, g: 5, b: 4.4 }, m136: { n: '1 : 3 : 6 (เทรองพื้น)', s: 3, g: 6, b: 4 } };
  function conc(v) { const m = MIX[v.mix], V = v.area * v.th / 100, tot = V * (1 + 0.3 + v.waste / 100), one = tot / (m.s + m.g), bags = one * 1000 / 37; return { V, tot, one, bags, buy: Math.ceil(bags - 1e-9), sand: one * m.s, stone: one * m.g, chk: m.b * V * (1 + v.waste / 100), agg: v.th * 10 / 4, cost: Math.ceil(bags - 1e-9) * v.pc + one * m.s * v.ps + one * m.g * v.pg } }
  // คานช่วงเดียว รับน้ำหนักแผ่สม่ำเสมอ  หน่วย N, mm
  const BEAMS = { rect: { n: 'สี่เหลี่ยมตัน เช่น ไม้' }, sec: { n: 'เหล็กรูปพรรณ ใช้ค่าจากตาราง' } };
  function beam(v) { const w = (v.load * v.sp + v.self) * 9.81 / 1000, L = v.len * 1000, r = v.type === 'rect', Z = r ? v.b * v.h ** 2 / 6 : v.Z * 1e3, I = r ? v.b * v.h ** 3 / 12 : v.I * 1e4, A = r ? v.b * v.h : v.Aw * 100, M = w * L * L / 8, Q = w * L / 2, fb = M / Z, fv = (r ? 1.5 : 1) * Q / A, d = 5 * w * L ** 4 / (384 * v.E * I), da = L / +v.lim, u = [fb / v.fb, fv / v.fv, d / da].map(x => x * 100); return { w, M: M / 1e6, Q: Q / 1000, fb, fv, d, da, u, use: Math.max(...u), Zr: M / v.fb / 1000, Ir: 5 * w * L ** 4 / (384 * v.E * da) / 1e4 } }

  /* ---------- เครื่องจักร ---------- */
  function mcost(v) { const dep = (v.price - v.sal) / v.life, int = (v.price + v.sal) / 2 * v.rate / 100, fix = dep + int + v.ins, op = v.rep + v.fuel + v.wage, hr = fix / v.hours + op, rai = hr / v.cap, vr = op / v.cap; return { dep, int, fix, fh: fix / v.hours, op, hr, rai, vr, be: v.hire > vr ? fix / (v.hire - vr) : NaN, area: v.hours * v.cap, at: a => fix / a + vr, no: v.hire <= vr } }
  function fleet(v) { const cap = v.speed * v.w * v.eff / 1000 * 6.25, hrs = v.days * v.hd, one = cap * hrs; return { cap, hrs, one, n: Math.ceil(v.area / one - 1e-9), w: v.area / hrs / (v.speed * v.eff / 1000 * 6.25), day: v.area / cap / v.hd, need: v.area / hrs } }
  function belt(v) { const d2 = v.mode === 'n' ? v.d2 : v.n1 * v.d1 / v.n2, n2 = v.mode === 'n' ? v.n1 * v.d1 / v.d2 : v.n2, D = Math.max(v.d1, d2), d = Math.min(v.d1, d2); return { d2, n2, ratio: v.n1 / n2, L: 2 * v.c + Math.PI / 2 * (D + d) + (D - d) ** 2 / (4 * v.c), u: Math.PI * v.d1 / 1000 * v.n1 / 60, wrap: 180 - 2 * Math.asin(Math.min(1, (D - d) / (2 * v.c))) * 180 / Math.PI, t1: 9549.3 * v.kw / v.n1, t2: 9549.3 * v.kw / n2, D, d } }
  function loss(v) { const sh = v.c - v.b, inn = v.a - sh, at = v.d + v.e - v.b, y = v.a / v.m2 * 1.6; return { y, pre: v.b / (v.a + v.b) * 100, sh: sh / v.a * 100, th: v.e / inn * 100, se: (v.d - v.c) / inn * 100, tot: at / v.a * 100, kg: at / v.m2 * 1.6, baht: at / v.m2 * 1.6 * v.price, got: y - at / v.m2 * 1.6 } }

  /* ---------- น้ำหนัก อาหารสัตว์ คอก ปุ๋ยหมัก หน่วย ---------- */
  function shrink(v) { const w2 = v.wt * (100 - v.m1) / (100 - v.m2), out = w2 * (1 - v.ls / 100), wet = v.wt * v.pw, dry = out * v.pd - v.wt * v.cost; return { w2, out, water: v.wt - w2, pc: (1 - out / v.wt) * 100, d1: v.m1 / (100 - v.m1) * 100, d2: v.m2 / (100 - v.m2) * 100, wet, dry, gain: dry - wet, be: (v.pw + v.cost) * v.wt / out } }
  function feed(v) { const hi = (v.cp - v.a) / (v.b - v.a), lo = 1 - hi; return { hi: hi * 100, lo: lo * 100, kh: hi * v.tot, kl: lo * v.tot, x: v.b - v.cp, y: v.cp - v.a, kg: hi * v.pb + lo * v.pa } }
  // ความร้อนไก่เนื้อ (CIGR 2002) และลมที่ต้องระบาย
  function vent(v) { const tot = 10.62 * v.kg ** 0.75 * v.n, sen = (0.61 * (1000 + 20 * (20 - v.ti)) - 0.228 * v.ti ** 2) * tot / 1000, kw = sen / 1000 + v.ex, V = kw / (1.2 * 2.8e-4 * (v.ti - v.to)); return { tot: tot / 1000, sen: sen / 1000, kw, V, fans: Math.ceil(V / v.fan - 1e-9), u: V / 3600 / v.sec, bird: V / v.n, at: d => kw / (1.2 * 2.8e-4 * d) } }
  // ผสมสองวัตถุดิบตามน้ำหนักแห้งให้ได้ C:N ที่ต้องการ
  function compost(v) { const k = v.xn * (v.cn - v.xc) / (v.yn * (v.yc - v.cn)), dx = v.wx * (1 - v.xm / 100), dy = dx * k, wy = dy / (1 - v.ym / 100), wet = v.wx + wy, mm = (1 - (dx + dy) / wet) * 100, water = (dx + dy) / (1 - v.mt / 100) - wet; return { px: 100 / (1 + k), py: 100 * k / (1 + k), dx, dy, wy, wet, mm, water, tot: wet + Math.max(0, water), n: (dx * v.xn + dy * v.yn) / (dx + dy) } }
  const UNITS = {}, unitSet = (g, list) => list.forEach(([k, n, f]) => UNITS[k] = { n: `${n} · ${g}`, s: n, g, f });
  unitSet('พื้นที่', [['rai', 'ไร่', 1600], ['ngan', 'งาน', 400], ['wa2', 'ตารางวา', 4], ['m2', 'ตารางเมตร', 1], ['ha', 'เฮกตาร์', 1e4], ['acre', 'เอเคอร์', 4046.8564224]]);
  unitSet('ความยาว', [['m', 'เมตร', 1], ['wa', 'วา', 2], ['sen', 'เส้น', 40], ['inch', 'นิ้ว', 0.0254], ['ft', 'ฟุต', 0.3048], ['km', 'กิโลเมตร', 1000]]);
  unitSet('ปริมาตร', [['m3', 'ลูกบาศก์เมตร', 1000], ['l', 'ลิตร', 1], ['gal', 'แกลลอนสหรัฐ', 3.785411784], ['thang', 'ถัง (20 ลิตร)', 20], ['kwian', 'เกวียน (2,000 ลิตร)', 2000]]);
  unitSet('น้ำหนัก', [['t', 'ตัน', 1000], ['kg', 'กิโลกรัม', 1], ['lb', 'ปอนด์', 0.45359237], ['hap', 'หาบหลวง (60 กก.)', 60]]);
  unitSet('อัตราการไหล', [['m3h', 'ลบ.ม./ชม.', 1], ['ls', 'ลิตร/วินาที', 3.6], ['lm', 'ลิตร/นาที', 0.06], ['cms', 'ลบ.ม./วินาที', 3600], ['gpm', 'แกลลอนสหรัฐ/นาที', 0.2271247]]);
  unitSet('แรงดัน', [['bar', 'บาร์', 100], ['kpa', 'กิโลปาสคาล', 1], ['mw', 'เมตรน้ำ', 9.80665], ['psi', 'psi', 6.894757], ['ksc', 'กก./ตร.ซม.', 98.0665]]);
  unitSet('กำลัง', [['kw', 'กิโลวัตต์', 1], ['hp', 'แรงม้า (hp)', 0.7456999], ['ps', 'แรงม้าเมตริก (PS)', 0.73549875], ['btu', 'BTU/ชม.', 0.000293071], ['tr', 'ตันความเย็น', 3.516853]]);
  unitSet('อัตราต่อพื้นที่', [['kgrai', 'กก./ไร่', 6.25], ['kgha', 'กก./เฮกตาร์', 1], ['tha', 'ตัน/เฮกตาร์', 1000], ['lbac', 'ปอนด์/เอเคอร์', 1.120851]]);
  unitSet('ความลึกน้ำ', [['mm', 'มิลลิเมตร', 1], ['m3rai', 'ลบ.ม./ไร่', 0.625], ['m3ha', 'ลบ.ม./เฮกตาร์', 0.1]]);
  const unit = v => { const u = UNITS[v.u], b = v.x * u.f; return { u, to: Object.values(UNITS).filter(y => y.g === u.g && y !== u).map(y => [y.s, b / y.f]) } };
  return { patm, penman, eto, CROPS, having, yieldw, SARS, salt, npsh, LINING, channel, WEIRS, weir, LAND, HSG, runoff, PRAC, pfac, usle, STRUC, PERM, soilk, eqd, drain, seed, spray, GRAIN, airflow, store, air, cool, thiOf, HEAT, thi, green, HERD, biogas, econ,
    soilw, unif, FERT, fertig, WALL, hammer, ram, well, PIPES, INLET, BED, culvert, empty, WIRE, cable, SWELL, pondx, dike, MIX, conc, BEAMS, beam, mcost, fleet, belt, loss, shrink, feed, vent, compost, UNITS, unit };
})(globalThis.Agri || Agri, globalThis.Calc || Calc);
if (typeof module !== 'undefined') module.exports = Books;
