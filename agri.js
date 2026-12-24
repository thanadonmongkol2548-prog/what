// สูตรของหน้า "เครื่องคิดงาน" (ต่อจาก calc.js) ทดสอบด้วย node test.js
const Agri = (C => {
  // kc = [ต้น, กลาง, ปลายฤดู], zr = ความลึกราก (ม.), p = สัดส่วนน้ำที่พืชดึงใช้ได้ก่อนเครียด : FAO-56
  const CROPS = {
    rice: { n: 'ข้าวนาสวน', kc: [1.05, 1.2, 0.9], zr: 0.5, p: 0.2 },
    maize: { n: 'ข้าวโพดเลี้ยงสัตว์', kc: [0.3, 1.2, 0.6], zr: 1.0, p: 0.55 },
    cane: { n: 'อ้อย', kc: [0.4, 1.25, 0.75], zr: 1.2, p: 0.65 },
    cassava: { n: 'มันสำปะหลัง (ปีแรก)', kc: [0.3, 0.8, 0.3], zr: 0.5, p: 0.35 },
    soy: { n: 'ถั่วเหลือง', kc: [0.4, 1.15, 0.5], zr: 0.6, p: 0.5 },
    tomato: { n: 'มะเขือเทศ', kc: [0.6, 1.15, 0.8], zr: 0.7, p: 0.4 },
    pepper: { n: 'พริก', kc: [0.6, 1.05, 0.9], zr: 0.5, p: 0.3 },
    lettuce: { n: 'ผักกาดหอม', kc: [0.7, 1.0, 0.95], zr: 0.3, p: 0.3 },
    banana: { n: 'กล้วย (ปีแรก)', kc: [0.5, 1.1, 1.0], zr: 0.5, p: 0.35 },
    citrus: { n: 'ส้ม', kc: [0.7, 0.65, 0.7], zr: 1.2, p: 0.5 },
    palm: { n: 'ปาล์มน้ำมัน', kc: [0.95, 1.0, 1.0], zr: 0.7, p: 0.65 },
    rubber: { n: 'ยางพารา', kc: [0.95, 1, 1], zr: 1, p: 0.4 },
    cassava2: { n: 'มันสำปะหลัง (ปีที่สอง)', kc: [0.3, 1.1, 0.5], zr: 0.7, p: 0.4 },
    sorghum: { n: 'ข้าวฟ่าง', kc: [0.3, 1.05, 0.55], zr: 1, p: 0.55 },
    groundnut: { n: 'ถั่วลิสง', kc: [0.4, 1.15, 0.6], zr: 0.5, p: 0.5 },
    mung: { n: 'ถั่วเขียว / ถั่วพุ่ม', kc: [0.4, 1.05, 0.35], zr: 0.6, p: 0.45 },
    sesame: { n: 'งา', kc: [0.35, 1.1, 0.25], zr: 1, p: 0.6 },
    sunflower: { n: 'ทานตะวัน', kc: [0.35, 1.1, 0.35], zr: 0.8, p: 0.45 },
    cotton: { n: 'ฝ้าย', kc: [0.35, 1.17, 0.6], zr: 1, p: 0.65 },
    potato: { n: 'มันฝรั่ง', kc: [0.5, 1.15, 0.75], zr: 0.4, p: 0.35 },
    sweet: { n: 'มันเทศ', kc: [0.5, 1.15, 0.65], zr: 1, p: 0.65 },
    onion: { n: 'หอมหัวใหญ่', kc: [0.7, 1.05, 0.75], zr: 0.3, p: 0.3 },
    garlic: { n: 'กระเทียม', kc: [0.7, 1, 0.7], zr: 0.3, p: 0.3 },
    cabbage: { n: 'กะหล่ำปลี', kc: [0.7, 1.05, 0.95], zr: 0.5, p: 0.45 },
    carrot: { n: 'แครอต', kc: [0.7, 1.05, 0.95], zr: 0.5, p: 0.35 },
    cucumber: { n: 'แตงกวา', kc: [0.6, 1, 0.75], zr: 0.7, p: 0.5 },
    watermelon: { n: 'แตงโม', kc: [0.4, 1, 0.75], zr: 0.8, p: 0.4 },
    pumpkin: { n: 'ฟักทอง', kc: [0.5, 1, 0.8], zr: 1, p: 0.35 },
    asparagus: { n: 'หน่อไม้ฝรั่ง', kc: [0.5, 0.95, 0.3], zr: 1.2, p: 0.45 },
    pineapple: { n: 'สับปะรด', kc: [0.5, 0.3, 0.3], zr: 0.3, p: 0.5 },
    coffee: { n: 'กาแฟ', kc: [0.9, 0.95, 0.95], zr: 0.9, p: 0.4 },
    cacao: { n: 'โกโก้', kc: [1, 1.05, 1.05], zr: 0.7, p: 0.3 },
  };
  const SOILS = C.SOILS; // ใช้ตารางดินเดียวกับหน้าออกแบบ
  const METHODS = {
    surface: { n: 'ปล่อยท่วม / ร่องคู', eff: 60 },
    sprinkler: { n: 'สปริงเกลอร์', eff: 75 },
    mini: { n: 'มินิสปริงเกลอร์', eff: 85 },
    drip: { n: 'น้ำหยด', eff: 90 },
  };
  const DAYS = C.DAYS;

  // รังสีนอกบรรยากาศ MJ/m²/วัน (FAO-56 สมการ 21)
  function ra(lat, J) {
    const f = lat * Math.PI / 180, a = 2 * Math.PI * J / 365;
    const dr = 1 + 0.033 * Math.cos(a), d = 0.409 * Math.sin(a - 1.39);
    const ws = Math.acos(-Math.tan(f) * Math.tan(d));
    return 24 * 60 / Math.PI * 0.082 * dr * (ws * Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.sin(ws));
  }

  function water(v) {
    const c = CROPS[v.crop], s = SOILS[v.soil], m = +v.month, rice = v.crop === 'rice';
    const J = DAYS.slice(0, m).reduce((a, b) => a + b, 0) + 15;
    const Ra = ra(v.lat, J);
    const eto = 0.0023 * ((v.tmax + v.tmin) / 2 + 17.8) * Math.sqrt(v.tmax - v.tmin) * Ra * 0.408;
    const kc = c.kc[+v.stage], etc = eto * kc;
    const P = v.rain, pe = C.peff(P) / DAYS[m];
    const perc = rice ? v.perc : 0;
    const net = Math.max(0, etc + perc - pe), gross = net / (v.eff / 100);
    const vol = gross * v.area * 1.6;               // 1 มม. บน 1 ไร่ = 1.6 ลบ.ม.
    const taw = s.aw * c.zr;
    const p = Math.min(0.8, Math.max(0.1, c.p + 0.04 * (5 - etc)));
    const raw = rice ? 50 : p * taw;                // นาข้าว: เติมน้ำครั้งละ 50 มม.
    const interval = net > 0 ? Math.max(1, Math.floor(raw / net)) : 0;
    return { rice, Ra, eto, kc, etc, pe, perc, net, gross, vol, taw, p, raw, zr: c.zr, interval,
      volPer: vol * interval, Q: vol / v.hours };
  }

  const PIPES = [['1½"', 43], ['2"', 54], ['2½"', 69], ['3"', 81], ['4"', 104], ['5"', 127], ['6"', 150], ['8"', 198]];
  const PIPEMAT = { pvc: { n: 'PVC', c: 150 }, pe: { n: 'PE / HDPE', c: 140 }, gi: { n: 'เหล็กชุบสังกะสี', c: 120 }, old: { n: 'เหล็กเก่า', c: 100 } };
  const HP = [0.5, 1, 1.5, 2, 3, 4, 5.5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500];

  function pump(v, D = v.dia) {
    const q = v.q / 3600, d = D / 1000, C = PIPEMAT[v.mat].c;
    const vel = q / (Math.PI * (d ** 2) / 4);
    const hf = 10.67 * v.len * (q ** 1.852) / ((C ** 1.852) * (d ** 4.8704));
    const hm = hf * v.minor / 100, hp = v.press * 10.2, hs = v.suc + v.lift;
    const H = hs + hf + hm + hp;
    const hyd = 9.81 * q * Math.max(H, 0), shaft = hyd / (v.pe / 100), elec = shaft / (v.me / 100);
    const need = shaft / 0.7457 * 1.15, motor = HP.find(x => x >= need) || null;
    const kwh = elec * v.hours;
    return { vel, hf, hm, hp, hs, H, hyd, shaft, elec, need, motor, kwh,
      baht: kwh * v.kwhPrice, dieselL: shaft * v.hours / 3.3, dieselBaht: shaft * v.hours / 3.3 * v.diesel,
      kwp: kwh / (4.5 * 0.7) };
  }

  // แรงฉุด D = F·(A + B·S + C·S²)·W·T : ASABE D497
  const TOOLS = {
    mold: { n: 'ไถหัวหมู', A: 652, B: 0, C: 5.1, F: [1, 0.7, 0.45], w: 1.2, d: 20, s: 6, e: 80 },
    disk1: { n: 'ผาลพรวน งานหนัก', A: 309, B: 16, C: 0, F: [1, 0.88, 0.78], w: 2.0, d: 12, s: 7, e: 80 },
    disk2: { n: 'ผาลพรวน งานเบา', A: 216, B: 11.2, C: 0, F: [1, 0.88, 0.78], w: 2.4, d: 10, s: 8, e: 80 },
    chisel: { n: 'ไถสิ่ว', A: 91, B: 5.4, C: 0, F: [1, 0.85, 0.65], sp: 0.3, w: 2.1, d: 20, s: 7, e: 85 },
    sub: { n: 'ไถระเบิดดินดาน', A: 226, B: 0, C: 1.8, F: [1, 0.7, 0.45], sp: 0.75, w: 1.5, d: 40, s: 5, e: 85 },
  };
  const TEX = { 0: { n: 'ดินเหนียว' }, 1: { n: 'ดินร่วน' }, 2: { n: 'ดินทราย' } };
  const DRIVE = { '2wd': { n: 'ขับ 2 ล้อ', f: 0.72, t: 0.67, s: 0.55 }, '4wd': { n: 'ขับ 4 ล้อ (ล้อหน้าเล็ก)', f: 0.77, t: 0.73, s: 0.65 } };
  const GROUND = { f: { n: 'พื้นแน่น' }, t: { n: 'พื้นไถแล้ว' }, s: { n: 'พื้นอ่อน / เปียก' } };

  function tractor(v) {
    const t = TOOLS[v.tool], S = v.speed;
    const units = t.sp ? Math.max(1, Math.round(v.width / t.sp)) : v.width;
    const draft = t.F[+v.tex] * (t.A + t.B * S + t.C * (S ** 2)) * units * v.depth / 1000; // kN
    const pdb = draft * S / 3.6, te = DRIVE[v.drive][v.ground], pto = pdb / te;
    const ptoRated = v.hp * 0.7457 * 0.9, load = pto / ptoRated;
    const needHp = pto / 0.9 / 0.7457 / 0.8;          // เผื่อกำลังสำรอง 20%
    const rate = S * v.width * v.eff / 100 / 10 * 6.25; // ไร่/ชม.
    const time = v.area / rate, days = time / v.hours;
    const lph = (0.22 * Math.min(1, load) + 0.096) * ptoRated; // ASABE D497 ดีเซล
    const litres = lph * time, fuel = litres * v.diesel, labour = Math.ceil(days - 1e-9) * v.wage;
    return { units, tines: !!t.sp, draft, pdb, te, pto, ptoRated, load, needHp, rate, time, days, lph, litres,
      lpr: litres / v.area, fuel, labour, perRai: (fuel + labour) / v.area };
  }

  // Modified Henderson (ASABE D245)
  const GRAINS = {
    rice: { n: 'ข้าวเปลือก', K: 1.9187e-5, N: 2.4451, C: 51.161, max: { seed: 43, food: 50 } },
    maize: { n: 'ข้าวโพด', K: 8.6541e-5, N: 1.8634, C: 49.81, max: { seed: 43, food: 60 } },
    soy: { n: 'ถั่วเหลือง', K: 30.5327e-5, N: 1.2164, C: 134.136, max: { seed: 43, food: 48 } },
  };
  const USES = { food: { n: 'บริโภค / แปรรูป' }, seed: { n: 'ทำเมล็ดพันธุ์' } };
  const FUELS = {
    lpg: { n: 'แก๊ส LPG', mj: 46, u: 'กก.' },
    diesel: { n: 'ดีเซล', mj: 36, u: 'ลิตร' },
    husk: { n: 'แกลบ', mj: 13.5, u: 'กก.' },
    wood: { n: 'ฟืนแห้ง', mj: 15, u: 'กก.' },
  };
  const psat = T => 0.6108 * Math.exp(17.27 * T / (T + 237.3)); // kPa
  const hum = (T, rh) => { const e = rh * psat(T); return 0.622 * e / (101.325 - e); };
  const enth = (T, w) => 1.006 * T + w * (2501 + 1.86 * T);
  const emc = (g, T, rh) => { const m = (Math.log(1 - rh) / (-g.K * (T + g.C))) ** (1 / g.N); return 100 * m / (100 + m); };

  function dryer(v) {
    const g = GRAINS[v.grain], f = FUELS[v.fuel], W = v.wt * 1000;
    const dry = W * (100 - v.mi) / (100 - v.mf), rem = W - dry;
    const w1 = hum(v.ta, v.rh / 100), pv = w1 * 101.325 / (0.622 + w1), rhHot = pv / psat(v.td);
    const h = enth(v.td, w1), out = v.rhx / 100;
    let lo = 0, hi = v.td;                             // หาอุณหภูมิลมออกที่เอนทัลปีคงที่
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; enth(m, hum(m, out)) > h ? hi = m : lo = m; }
    const tx = (lo + hi) / 2, w2 = hum(tx, out), dw = w2 - w1;
    const rho = 101.325 / (0.287 * (v.ta + 273.15) * (1 + 1.608 * w1)); // กก.อากาศแห้ง/ลบ.ม.
    const ma = v.air / 60 * rho;
    const hours = dw > 0 ? rem / (ma * dw) / 3600 : Infinity;
    const heat = ma * (1.006 + 1.86 * w1) * (v.td - v.ta); // kW
    const burn = heat / (v.be / 100), qty = burn * 3.6 * hours / f.mj;
    const fan = v.air / 60 * v.sp * 9.80665 / 0.5 / 1000, kwh = fan * hours;
    const cFuel = qty * v.fprice, cFan = kwh * v.kwhPrice, cost = cFuel + cFan;
    return { dry, rem, w1, rhHot, tx, w2, dw, ma, hours, heat, burn, qty, fan, kwh, cFuel, cFan, cost,
      perT: cost / v.wt, sec: burn * 3.6 * hours / rem, emc: emc(g, v.td, rhHot), max: g.max[v.use],
      be: (v.wprice * v.wt + cost) / (dry / 1000) };
  }
  // ค่าสำหรับหน้าปั๊ม จากแบบระบบน้ำ r ของแปลง z: แรงดันปลายท่อ = แรงดันรวม หักดูด ส่ง และท่อเมนรวมข้อต่อ 10%
  function fromDesign(r, z, S) {
    const n = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
    return { q: n(r.Q, 2), press: Math.max(0, n((r.H - S.suction - z.dz - r.main_.h * 1.1) / 10.2, 3)), suc: S.suction, lift: z.dz, mat: 'pvc', dia: r.main_.D, len: Math.max(1, n(r.mainL, 1)), minor: 10, hours: Math.min(24, Math.max(.1, n(r.total / z.int, 2))) };
  }
  return { fromDesign, CROPS, SOILS, METHODS, PIPES, PIPEMAT, TOOLS, TEX, DRIVE, GROUND, GRAINS, USES, FUELS, ra, psat, hum, emc, water, pump, tractor, dryer };
})(Calc);
if (typeof module !== 'undefined') module.exports = Agri;
