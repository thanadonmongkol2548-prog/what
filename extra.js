// สูตรส่วนเพิ่ม: ปุ๋ย เครื่องจักรกล โซลาร์ปั๊ม (ต่อจาก calc.js)
(function (C) {
  // เป้าหมายธาตุอาหารตั้งต้น กก./ไร่/ปีหรือรอบปลูก: N, P2O5, K2O
  const NPK = { durian: [20, 10, 25], mango: [15, 8, 15], longan: [15, 6, 15], palm: [18, 6, 30], rubber: [15, 5, 12], cassava: [16, 8, 16], cane: [18, 6, 12], corn: [20, 10, 10], chili: [20, 15, 20], tomato: [25, 15, 30], leaf: [20, 10, 15], rice: [12, 6, 6] };
  // k = สัดส่วน N P K, sol = ละลายน้ำใช้กับระบบน้ำได้
  const FERT = { f46: { n: 'ยูเรีย 46-0-0', k: [.46, 0, 0], sol: 1 }, f18: { n: 'แดป 18-46-0', k: [.18, .46, 0], sol: 1 }, f046: { n: 'ทริปเปิลซูเปอร์ฟอสเฟต 0-46-0', k: [0, .46, 0] }, f60: { n: 'โพแทสเซียมคลอไรด์ 0-0-60', k: [0, 0, .6], sol: 1 }, f15: { n: 'สูตร 15-15-15', k: [.15, .15, .15] }, f16: { n: 'สูตร 16-20-0', k: [.16, .2, 0] }, f8: { n: 'สูตร 8-24-24', k: [.08, .24, .24] }, f13: { n: 'สูตร 13-13-21', k: [.13, .13, .21] } };
  const LEVEL = { low: ['ต่ำ (ใส่เต็ม)', 1], mid: ['ปานกลาง (75%)', .75], high: ['สูง (50%)', .5] };
  function mix(need, comp) { // กก. ปุ๋ยแต่ละชนิด โดยไม่ให้ธาตุใดเกินเป้า
    const r = need.slice(), out = {}, use = (k, q) => { if (q > 1e-6) { out[k] = (out[k] || 0) + q; FERT[k].k.forEach((v, i) => r[i] = Math.max(0, r[i] - v * q)) } };
    if (FERT[comp]) use(comp, Math.min(...FERT[comp].k.map((v, i) => v ? r[i] / v : Infinity)));
    use('f18', Math.min(r[1] / .46, r[0] / .18)); use('f046', r[1] / .46); use('f46', r[0] / .46); use('f60', r[2] / .6); return out;
  }
  function fert(z, S, inj = true) {
    const A = C.area(z.pts), a = A / 1600, lv = k => LEVEL[z[k]][1], need = [z.fn * lv('so'), z.fp * lv('sp'), z.fk * lv('sk')], perRai = mix(need, z.fc), kg = {}; let tot = 0;
    for (const k in perRai) { kg[k] = perRai[k] * a; tot += kg[k] }
    const plants = Math.max(1, Math.floor(A / z.rs / z.ps)), one = tot / z.fs, R = { a, need, perRai, kg, tot, one, plants, gram: one * 1000 / plants, w: [] };
    if (inj && z.sys !== 'flood') {
      const d = C.design(z, S), h = d.t * .5, set = one / d.sets; Object.assign(R, { set, h, inj: S.tank / h, stock: set * 1000 / S.tank, ppm: set * 1000 / (d.Q * h) });
      const bad = Object.keys(kg).filter(k => !FERT[k].sol); if (bad.length) R.w.push(`${bad.map(k => FERT[k].n).join(', ')} ละลายไม่หมด ใช้หว่านหรือฝังแทน ไม่ควรผสมลงระบบน้ำ`);
      if (R.stock > 200) R.w.push(`น้ำปุ๋ยในถังเข้มข้น ${R.stock.toFixed(0)} กรัม/ลิตร อาจละลายไม่หมด ใช้ถังใหญ่ขึ้นหรือแบ่งใส่หลายครั้งขึ้น`);
      if (R.ppm > 2000) R.w.push(`ความเข้มข้นที่หัวจ่าย ${(R.ppm / 1000).toFixed(1)} กรัม/ลิตร เกิน 2 กรัม/ลิตร เสี่ยงรากหรือใบไหม้ ควรแบ่งใส่หลายครั้งขึ้น`);
    }
    return R;
  }
  // w กว้าง ม. · s กม./ชม. · e ประสิทธิภาพ % · d แรงฉุด kN/ม. (ดินร่วนเหนียว) หรือ pto kW/ม. · hire ค่าจ้าง บาท/ไร่
  const OPS = { plow: { n: 'ไถดะ (ผาล 3)', w: 1, s: 5, e: 80, d: 14, hire: 350 }, disk: { n: 'ไถแปร (ผาล 7)', w: 1.7, s: 6, e: 82, d: 6, hire: 280 }, rot: { n: 'พรวนโรตารี', w: 1.8, s: 3.5, e: 85, d: 12, pto: 1, hire: 300 }, ridge: { n: 'ยกร่อง', w: 2, s: 5, e: 78, d: 5, hire: 250 }, plant: { n: 'ปลูก / หยอดเมล็ด', w: 3, s: 5, e: 65, d: 2, hire: 250 }, spray: { n: 'พ่นสาร', w: 8, s: 5, e: 65, d: .5, hire: 80 }, mow: { n: 'ตัดหญ้า', w: 1.5, s: 5, e: 80, d: 8, pto: 1, hire: 200 }, trail: { n: 'หว่านปุ๋ย', w: 8, s: 6, e: 70, d: .5, hire: 60 } };
  const SF = { sand: .6, sl: .75, loam: .85, cl: 1, clay: 1.15 };
  function mach(S) {
    const cr = S.zones.filter(z => z.use === 'crop'), M = S.mach, rai = t => cr.reduce((s, z) => s + (t === 'all' || t === z.id ? C.area(z.pts) / 1600 : 0), 0);
    const rep = M.price / 12000, rows = S.ops.map(o => {
      const a = rai(o.on) * o.n, cap = o.w * o.s * 1000 / 1600 * o.e / 100, h = a / cap, D = OPS[o.op];
      const eng = D.pto ? o.w * o.d / .86 : o.w * o.d * SF[S.soil] * o.s / 3.6 / .6; // kW เครื่องยนต์
      const hp = eng / .746 / .8, fuel = eng * .3, vc = fuel * M.fuel + M.wage + rep;
      return { a, cap, h, days: h / M.hd, hp, fuel: fuel * h, var: vc * h, hire: a * o.hire };
    }), sum = k => rows.reduce((s, r) => s + r[k], 0), fix = M.price * (.9 / M.life + .55 * M.int / 100 + .01);
    const T = { rows, h: sum('h'), days: sum('days'), fuel: sum('fuel'), var: sum('var'), hire: sum('hire'), fix, hp: Math.max(0, ...rows.map(r => r.hp)) }, base = rai('all'); T.own = T.fix + T.var; T.even = T.hire > T.var ? fix / (T.hire - T.var) * base : Infinity; return T;
  }
  const PSH = { ne: [4.9, 5.3, 5.6, 5.8, 5.3, 4.9, 4.7, 4.6, 4.6, 4.8, 4.8, 4.7], n: [4.7, 5.4, 5.8, 6.1, 5.5, 4.8, 4.4, 4.4, 4.6, 4.6, 4.5, 4.4], c: [4.9, 5.3, 5.6, 5.8, 5.2, 4.9, 4.7, 4.6, 4.5, 4.6, 4.8, 4.8], e: [4.8, 5, 5.1, 5.2, 4.6, 4.2, 4.2, 4.2, 4.1, 4.4, 4.8, 4.8], s: [4.5, 5.2, 5.4, 5.3, 4.6, 4.4, 4.5, 4.5, 4.4, 4.1, 3.7, 3.8] };
  function solar(S) {
    const P = S.sol, cr = S.zones.filter(z => z.use === 'crop').map(z => [z, C.design(z, S)]), pr = P.pr / 100; if (!cr.length) return null;
    const day = C.DAYS.map((_, m) => cr.reduce((s, [z, r]) => s + (C.active(z, m) ? r.kwhDay * C.need(z, S, S.eto[m]) / r.net : 0), 0));
    const kE = Math.max(...day.map((d, m) => d / S.psh[m] / pr)), kw = Math.max(...cr.map(a => a[1].kw)), kP = kw / (.8 * pr / .9), k = Math.max(kE, kP);
    const lo = Math.max(1, Math.ceil(P.vmin / (P.vmp * .88))), hi = Math.floor(P.vmax / (P.voc * 1.05)), n = Math.ceil(k * 1000 / P.wp - 1e-9); let ns = 0, np = 0;
    for (let i = lo; i <= hi; i++) { const q = Math.ceil(n / i); if (!ns || i * q < ns * np) { ns = i; np = q } }
    const N = ns ? ns * np : n, kwp = N * P.wp / 1000, year = C.DAYS.reduce((s, d, m) => s + cr.reduce((t, [z, r]) => t + C.demand(z, S, m) * r.H * 9.81 / 3600 / (S.eff / 100), 0), 0);
    const hrs = cr.reduce((s, [z, r]) => s + r.total / z.int, 0), save = P.vs === 'diesel' ? year * .35 * S.mach.fuel : year * S.tariff, cost = kwp * P.cost;
    return { day, kE, kP, kw, n, lo, hi, ns, np, N, kwp, area: N * 2.6 * 1.5, sup: S.psh.map(h => kwp * h * pr), year, hrs, save, cost, pay: cost / save, vmp: ns * P.vmp * .88, voc: ns * P.voc * 1.05 };
  }
  /* ช่องที่ต้องมีค่าก่อนคำนวณแต่ละผล คืนรายการ { k ช่อง, z แปลง, v ค่า } ช่องว่างคือ null หรือ '' */
  const at = (o, k) => k.split('.').reduce((a, b) => a?.[b], o), M12 = [...Array(12).keys()];
  const S_ = (S, ks) => ks.map(k => ({ k, v: at(S, k) })), Z_ = (z, ks) => ks.map(k => ({ k: 'z.' + k, z: z.id, v: z[k] })), mon = (p, ms = M12) => ms.map(m => p + '.' + m);
  const cropsOf = S => S.zones.filter(z => z.use === 'crop'), noCrop = [{ k: 'nocrop', v: null }], uses = S => S.zones.flatMap(z => Z_(z, ['use'])); // แปลงที่ยังไม่ระบุการใช้ทำให้ยอดรวมทั้งฟาร์มยังสรุปไม่ได้
  const water = z => ['crop', 'm0', 'len', 'kc', 'sys', ...(z.sys === 'drip' || z.sys === 'mini' ? ['cov'] : []), 'ea'];
  const months = z => z.m0 == null || z.len == null ? M12 : M12.filter(m => C.active(z, m));
  const REQ = {
    farm: S => [{ k: 'farm', v: S.farm.length || null }],
    plan: S => [...REQ.farm(S), ...S.zones.flatMap(z => [...Z_(z, ['use']), ...(z.use === 'crop' ? Z_(z, ['crop', 'rs', 'ps', 'm0', 'len']) : z.use === 'pond' ? Z_(z, ['d', 'slope']) : [])])],
    design: (z, S) => [...Z_(z, [...water(z), 'rs', 'ps', 'int', 'dz', ...(z.sys === 'flood' ? ['hrs'] : ['root', 'p', 'q', 'h', 'se', 'sl', 'sets', 'ang', 'feed'])]), ...S_(S, ['soil', 'qsrc', 'hours', 'suction', 'eff', 'src', ...mon('eto', months(z))])],
    demand: (z, S) => [...Z_(z, water(z)), ...S_(S, [...(z.sys === 'flood' ? ['soil'] : []), ...mon('eto'), ...mon('rain')])],
    designs: S => cropsOf(S).length ? [...uses(S), ...cropsOf(S).flatMap(z => REQ.design(z, S))] : noCrop,
    balance(S) {
      const cr = cropsOf(S), po = S.zones.filter(z => z.use === 'pond'); if (!cr.length && !po.length) return noCrop;
      return [...uses(S), ...cr.flatMap(z => REQ.demand(z, S)), ...po.flatMap(z => Z_(z, ['d', 'slope'])), ...S_(S, [...mon('eto'), ...mon('rain'), 'inflow', 'catch', ...(S.catch === 0 ? [] : ['runoff']), ...(po.length ? ['seep'] : [])])];
    },
    fert: z => Z_(z, ['rs', 'ps', 'fn', 'so', 'fp', 'sp', 'fk', 'sk', 'fc', 'fs']),
    ferts: S => cropsOf(S).length ? [...uses(S), ...cropsOf(S).flatMap(z => REQ.fert(z))] : noCrop,
    inject: (z, S) => [...S_(S, ['tank']), ...REQ.design(z, S)],
    mach: S => !cropsOf(S).length ? noCrop : [...uses(S), ...(S.ops.length ? S.ops.flatMap((o, i) => S_(S, ['op', 'on', 'n', 'w', 's', 'e', 'd', 'hire'].map(k => `ops.${i}.${k}`))) : [{ k: 'ops', v: null }]), ...S_(S, ['hp', 'price', 'life', 'int', 'fuel', 'wage', 'hd'].map(k => 'mach.' + k)), ...(S.ops.some(o => o.op && !OPS[o.op].pto) ? S_(S, ['soil']) : [])],
    solar: S => !cropsOf(S).length ? noCrop : [...uses(S), ...S_(S, ['wp', 'cost', 'vmp', 'voc', 'vmin', 'vmax', 'pr', 'vs'].map(k => 'sol.' + k)), ...S_(S, mon('psh')), ...(S.sol.vs === 'diesel' ? S_(S, ['mach.fuel']) : S.sol.vs === 'grid' ? S_(S, ['tariff']) : []), ...cropsOf(S).flatMap(z => [...REQ.design(z, S), ...REQ.demand(z, S)])]
  };
  const gap = items => { const seen = new Set(); return items.filter(o => (o.v == null || o.v === '') && !seen.has(o.k + (o.z || '')) && seen.add(o.k + (o.z || ''))) };
  Object.assign(C, { REQ, gap, NPK, FERT, LEVEL, mix, fert, OPS, mach, PSH, solar });
})(Calc);
