// สูตรคำนวณทั้งหมด ไม่ยุ่งกับหน้าจอ ใช้ได้ทั้งในเบราว์เซอร์และ node
(function (root) {
  // rs,ps ระยะแถว×ต้น (ม.) · kc ช่วงใช้น้ำสูงสุด · cov ร่มเงาทรงพุ่ม % · root ราก (ม.) · p สัดส่วนน้ำที่ยอมให้ลด · m0,len เดือนเริ่ม/จำนวนเดือน
  const CROPS = {
    durian: { n: 'ทุเรียน', c: '#4f8a3c', rs: 8, ps: 8, kc: 0.85, cov: 65, root: 0.6, p: 0.4, m0: 0, len: 12, sys: 'mini' },
    mango: { n: 'มะม่วง', c: '#6d9a3a', rs: 6, ps: 6, kc: 0.85, cov: 65, root: 1, p: 0.5, m0: 0, len: 12, sys: 'mini' },
    longan: { n: 'ลำไย', c: '#7c9d4e', rs: 8, ps: 8, kc: 0.85, cov: 65, root: 0.8, p: 0.5, m0: 0, len: 12, sys: 'mini' },
    palm: { n: 'ปาล์มน้ำมัน', c: '#3f7d5a', rs: 7.8, ps: 9, kc: 1, cov: 80, root: 0.8, p: 0.6, m0: 0, len: 12, sys: 'mini' },
    rubber: { n: 'ยางพารา', c: '#5d8f74', rs: 7, ps: 3, kc: 1, cov: 80, root: 1, p: 0.4, m0: 0, len: 12, sys: 'mini' },
    cassava: { n: 'มันสำปะหลัง', c: '#a3a544', rs: 1, ps: 0.8, kc: 1.1, cov: 85, root: 0.6, p: 0.4, m0: 10, len: 10, sys: 'drip' },
    cane: { n: 'อ้อย', c: '#93b04a', rs: 1.5, ps: 0.5, kc: 1.25, cov: 85, root: 1, p: 0.6, m0: 10, len: 12, sys: 'drip' },
    corn: { n: 'ข้าวโพด', c: '#c9b13c', rs: 0.75, ps: 0.25, kc: 1.2, cov: 85, root: 0.8, p: 0.5, m0: 10, len: 4, sys: 'drip' },
    chili: { n: 'พริก', c: '#c0694a', rs: 1, ps: 0.5, kc: 1.05, cov: 75, root: 0.5, p: 0.3, m0: 10, len: 6, sys: 'drip' },
    tomato: { n: 'มะเขือเทศ', c: '#c97f5a', rs: 1.2, ps: 0.5, kc: 1.15, cov: 75, root: 0.6, p: 0.4, m0: 10, len: 4, sys: 'drip' },
    leaf: { n: 'ผักใบ', c: '#86b85c', rs: 0.25, ps: 0.25, kc: 1, cov: 85, root: 0.3, p: 0.3, m0: 0, len: 12, sys: 'mini' },
    rice: { n: 'ข้าวนาปรัง', c: '#a9c46a', rs: 0.25, ps: 0.25, kc: 1.2, cov: 100, root: 0.4, p: 0.2, m0: 11, len: 4, sys: 'flood' },
    other: { n: 'พืชอื่น (กรอกค่าเอง)', c: '#8c9a72' }
  };
  const USES = {
    pond: { n: 'บ่อเก็บน้ำ', c: '#3f8fb5' }, house: { n: 'อาคาร / ที่พัก', c: '#a58d78' },
    green: { n: 'โรงเรือน', c: '#9fb3b0' }, road: { n: 'ถนน / ทางเดิน', c: '#b9ab93' },
    animal: { n: 'ปศุสัตว์', c: '#b08a5b' }, other: { n: 'อื่น ๆ / พื้นที่ว่าง', c: '#aaa99a' }
  };
  const SYS = {
    drip: { n: 'น้ำหยด', q: 2, se: 0.3, sl: 0, h: 10, ea: 90, filt: 5, pw: 0.4 },
    mini: { n: 'มินิสปริงเกลอร์', q: 90, se: 0, sl: 0, h: 15, ea: 85, filt: 3, pw: 0.6 },
    spr: { n: 'สปริงเกลอร์', q: 1000, se: 12, sl: 12, h: 25, ea: 75, filt: 2, pw: 1 },
    flood: { n: 'ปล่อยท่วมแปลง', q: 0, se: 1, sl: 1, h: 1, ea: 60, filt: 0, pw: 1 }
  };
  // aw น้ำใช้ประโยชน์ได้ มม./ม. · inf อัตราซึม มม./ชม. · perc ซึมลึกนาข้าว มม./วัน
  const SOILS = {
    sand: { n: 'ทราย', aw: 70, inf: 30, perc: 8 }, sl: { n: 'ร่วนปนทราย', aw: 120, inf: 25, perc: 5 },
    loam: { n: 'ร่วน', aw: 160, inf: 15, perc: 3 }, cl: { n: 'ร่วนเหนียว', aw: 170, inf: 8, perc: 2 }, clay: { n: 'เหนียว', aw: 160, inf: 4, perc: 1 }
  };
  const CLIM = {
    ne: { n: 'อีสาน (แบบขอนแก่น)', eto: [3.6, 4.3, 5, 5.3, 4.8, 4.4, 4.2, 4, 3.9, 3.9, 3.7, 3.5], rain: [3, 14, 37, 64, 170, 180, 175, 215, 245, 105, 16, 4] },
    n: { n: 'เหนือ (แบบเชียงใหม่)', eto: [3, 3.8, 4.6, 5.2, 4.7, 4.1, 3.8, 3.7, 3.8, 3.6, 3.2, 2.8], rain: [4, 9, 18, 57, 162, 125, 140, 217, 211, 117, 54, 16] },
    c: { n: 'กลาง (แบบนครสวรรค์)', eto: [3.7, 4.4, 5, 5.4, 4.8, 4.4, 4.2, 4.1, 3.9, 3.7, 3.6, 3.5], rain: [5, 12, 30, 65, 150, 125, 130, 180, 240, 145, 30, 5] },
    e: { n: 'ตะวันออก (แบบจันทบุรี)', eto: [3.8, 4, 4.3, 4.4, 3.9, 3.5, 3.5, 3.4, 3.4, 3.5, 3.7, 3.7], rain: [20, 45, 80, 130, 340, 510, 470, 480, 480, 260, 70, 12] },
    s: { n: 'ใต้ (แบบสุราษฎร์ธานี)', eto: [3.6, 4.2, 4.5, 4.5, 4, 3.8, 3.8, 3.8, 3.7, 3.4, 3.1, 3.1], rain: [45, 20, 45, 85, 190, 130, 140, 155, 175, 235, 310, 150] }
  };
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // เส้นผ่านศูนย์กลางใน มม. โดยประมาณ: PE เกษตร และ PVC ชั้น 8.5
  const PE = [['PE 16 มม.', 13.6], ['PE 20 มม.', 17.4], ['PE 25 มม.', 21.4], ['PE 32 มม.', 28]];
  const PVC = [['PVC ¾"', 22], ['PVC 1"', 30], ['PVC 1¼"', 38], ['PVC 1½"', 43.4], ['PVC 2"', 54.2], ['PVC 2½"', 69], ['PVC 3"', 80.8], ['PVC 4"', 103.6], ['PVC 5"', 127.2], ['PVC 6"', 150]];
  const HP = [0.5, 0.75, 1, 1.5, 2, 3, 4, 5.5, 7.5, 10, 15, 20, 25, 30, 40, 50, 75, 100];

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const signed = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2;
  const area = p => Math.abs(signed(p));
  const perim = p => p.reduce((s, a, i) => s + dist(a, p[(i + 1) % p.length]), 0);
  function centroid(p) {
    const A = signed(p); if (Math.abs(A) < 1e-6) return p[0];
    let x = 0, y = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * k; y += (a[1] + b[1]) * k });
    return [x / 6 / A, y / 6 / A];
  }
  function inside(p, x, y) {
    let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r;
  }
  // บ่อลาดเอียง: อินทิเกรตพื้นที่หน้าตัดที่หดเข้าตามความลึก
  function pond(pts, d, z) {
    const A = area(pts), P = perim(pts), sg = Math.sign(signed(pts)); let k = 0;
    pts.forEach((b, i) => {
      const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
      const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * sg; k += Math.tan(turn / 2);
    });
    const at = h => A - P * z * h + k * z * z * h * h;
    let ok = true, dm = d; for (let i = 0; i <= 100; i++) { const h = d * i / 100; if (at(h) <= 0 || (z > 0 && -P + 2 * k * z * h > 0)) { ok = false; dm = h; break } }
    return { ok, dmax: dm, bottom: Math.max(0, at(dm)), vol: A * dm - P * z * dm * dm / 2 + k * z * z * dm ** 3 / 3 };
  }
  // Hazen–Williams: L ม., Q ลบ.ม./ชม., D มม.
  const hw = (L, Q, D, C) => 10.67 * L * Math.pow(Q / 3600, 1.852) / (Math.pow(C, 1.852) * Math.pow(D / 1000, 4.8704));
  const F = n => n <= 1 ? 1 : 1 / 2.852 + 1 / (2 * n) + Math.sqrt(0.852) / (6 * n * n);
  const vel = (Q, D) => Q / 3600 / (Math.PI * (D / 1000) ** 2 / 4);
  function size(list, hf, max, Q, vmax) {
    for (const [n, D] of list) { const h = hf(D), v = vel(Q, D); if (h <= max && v <= vmax) return { n, D, h, v, ok: true } }
    const [n, D] = list[list.length - 1]; return { n, D, h: hf(D), v: vel(Q, D), ok: false };
  }
  function rows(pts, sl, deg) {
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), r = pts.map(([x, y]) => [x * c + y * s, -x * s + y * c]), back = (x, y) => [x * c - y * s, x * s + y * c];
    const ys = r.map(a => a[1]), lo = Math.min(...ys), hi = Math.max(...ys), out = []; sl = Math.max(sl, (hi - lo) / 4000, 0.05);
    for (let y = lo + sl / 2; y < hi; y += sl) {
      const xs = []; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) });
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) out.push([back(xs[i], y), back(xs[i + 1], y)]);
    }
    return out;
  }
  const active = (z, m) => (m - z.m0 + 12) % 12 < z.len;
  function need(z, S, eto) { // มม./วัน สุทธิ
    const kr = z.sys === 'drip' || z.sys === 'mini' ? Math.min(1, z.cov / 85) : 1;
    return eto * z.kc * kr + (z.sys === 'flood' ? SOILS[S.soil].perc : 0);
  }
  function design(z, S) {
    if (z.sys === 'flood') z = { ...z, h: SYS.flood.h };
    const A = area(z.pts), sys = SYS[z.sys], soil = SOILS[S.soil], src = S.src, w = [], ea = z.ea / 100;
    const eto = Math.max(...S.eto.filter((_, m) => active(z, m))), net = need(z, S, eto), gross = net * z.int / ea, V = gross * A / 1000;
    const raw = soil.aw * z.root * z.p * sys.pw, imax = raw / net, plants = Math.floor(A / (z.rs * z.ps));
    const R = { A, eto, net, gross, V, vday: V / z.int, imax, plants, w, lines: [], man: [], main: [] };
    let Q, t, inlet, hl = 0, hm = 0;
    if (z.sys === 'flood') {
      t = z.hrs; Q = V / t; R.sets = 1; const c = z.pts.slice().sort((a, b) => dist(a, src) - dist(b, src))[0]; R.main = [src, c]; R.n = 0; R.rate = 0; R.latLen = 0; R.manLen = 0;
    } else {
      let L = rows(z.pts, z.sl, z.ang);
      if (!L.length) L = [[z.pts[0], z.pts[1]]];
      const mid = l => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], feed = l => z.feed === 'mid' ? mid(l) : z.feed === 'end' ? l[1] : l[0];
      if (dist(feed(L[0]), src) > dist(feed(L[L.length - 1]), src)) L.reverse();
      const ns = L.map(l => Math.max(1, Math.floor(dist(...l) / z.se))), N = ns.reduce((a, b) => a + b, 0), sets = Math.min(z.sets, L.length), per = L.length / sets, qs = [], pts = L.map(feed);
      let manL = 0, lenM = 0, nMax = 0;
      for (let i = 0; i < sets; i++) {
        const a = Math.round(i * per), b = Math.round((i + 1) * per); qs.push(ns.slice(a, b).reduce((x, y) => x + y, 0) * z.q / 1000);
        const seg = pts.slice(a, b); let l = 0; for (let j = 1; j < seg.length; j++) l += dist(seg[j - 1], seg[j]); manL += l; if (l >= lenM) { lenM = l; nMax = b - a }
        R.man.push(seg); if (i === sets - 1) inlet = a;
      }
      Q = Math.max(...qs); t = V / (N * z.q / 1000);
      const div = z.feed === 'mid' ? 2 : 1, lmax = Math.max(...L.map(l => dist(...l))) / div, nl = Math.max(1, Math.floor(Math.max(...ns) / div)), dH = 0.2 * z.h, ql = nl * z.q / 1000;
      const lat = size(PE, D => hw(lmax, ql, D, 140) * F(nl), 0.55 * dH, ql, 2), man = size(PVC, D => hw(lenM, Q, D, 150) * F(nMax), Math.max(dH - lat.h, 0.45 * dH * (lat.ok ? 1 : 0.5)), Q, 2);
      hl = lat.h; hm = man.h; R.main = [src, ...pts.slice(0, inlet + 1)];
      Object.assign(R, { lines: L, n: N, sets, lat, man_: man, latLen: L.reduce((s, l) => s + dist(...l), 0), manLen: manL, lmax, ql, lenM, dH, dHuse: hl + hm, rate: z.q / (z.se * z.sl), nl });
      const cut = Math.round((1 - Math.sqrt(Math.max(0, 1 - R.dHuse / z.h))) * 100);
      if (R.dHuse > dH * 1.001) w.push(`แรงดันในแปลงต่างกัน ${R.dHuse.toFixed(1)} ม. เกินเกณฑ์ 20% (${dH.toFixed(1)} ม.) อัตราไหลปลายแถวอาจต่ำลงราว ${cut}% ลองจ่ายน้ำกลางแถว หรือแบ่งชุดวาล์วเพิ่ม`);
      if (z.sys !== 'drip' && R.rate > soil.inf) w.push(`อัตราให้น้ำ ${R.rate.toFixed(1)} มม./ชม. สูงกว่าอัตราซึมของดิน${soil.n} (${soil.inf} มม./ชม.) เสี่ยงน้ำไหลบ่า`);
    }
    const mainL = R.main.reduce((s, p, i) => i ? s + dist(R.main[i - 1], p) : 0, 0), main = size(PVC, D => hw(mainL, Q, D, 150), Infinity, Q, 1.5);
    const fr = hl + hm + main.h, H = z.h + fr * 1.1 + sys.filt + z.dz + S.suction;
    const kw = 1000 * 9.81 * (Q / 3600) * Math.max(H, 0) / (S.eff / 100) / 1000;
    Object.assign(R, { Q, t, total: t * R.sets, mainL, main_: main, H, parts: [['แรงดันที่หัวจ่าย', z.h], ['เสียดทานท่อย่อย', hl], ['เสียดทานท่อรอง', hm], ['เสียดทานท่อเมน', main.h], ['ข้อต่อและวาล์ว 10%', fr * 0.1], ['กรองน้ำ', sys.filt], ['ยกระดับถึงแปลง', z.dz], ['ดูดน้ำ', S.suction]], kw, kwhDay: kw * t * R.sets / z.int });
    if (!main.ok) w.push('อัตราไหลสูงเกินท่อ PVC 6" ควรแบ่งชุดวาล์วเพิ่ม');
    if (Q > S.qsrc * 1.0001) w.push(`อัตราไหล ${Q.toFixed(1)} ลบ.ม./ชม. เกินที่แหล่งน้ำจ่ายได้ (${S.qsrc}) ` + (z.sys === 'flood' ? 'ควรเพิ่มชั่วโมงสูบ' : `ควรแบ่งอย่างน้อย ${Math.ceil(Q * R.sets / S.qsrc)} ชุดวาล์ว`));
    if (z.sys !== 'flood' && z.int > imax * 1.0001) w.push(`เว้น ${z.int} วันนานเกินไป ดินเก็บน้ำที่พืชใช้ได้ราว ${imax.toFixed(1)} วัน`);
    if (R.total > S.hours) w.push(`ใช้เวลารวม ${R.total.toFixed(1)} ชม. ต่อรอบ เกินเวลาที่สูบได้ ${S.hours} ชม./วัน`);
    return R;
  }
  const peff = p => p <= 250 ? p * (125 - 0.2 * p) / 125 : 125 + 0.1 * p; // USDA SCS แบบ CROPWAT
  const demand = (z, S, m) => active(z, m) ? Math.max(0, need(z, S, S.eto[m]) * DAYS[m] - peff(S.rain[m])) / (z.ea / 100) * area(z.pts) / 1000 : 0; // ลบ.ม./เดือน
  function balance(S) {
    const crops = S.zones.filter(z => z.use === 'crop'), ponds = S.zones.filter(z => z.use === 'pond');
    let cap = 0, pa = 0; ponds.forEach(z => { cap += pond(z.pts, z.d, z.slope).vol; pa += area(z.pts) });
    const mon = DAYS.map((d, m) => {
      const dem = crops.reduce((s, z) => s + demand(z, S, m), 0);
      const inn = S.rain[m] / 1000 * (pa + S.catch * 1600 * S.runoff / 100) + S.inflow, loss = pa * (S.eto[m] * 1.05 + S.seep) * d / 1000;
      return { dem, inn, loss };
    });
    let st = cap, cum = 0, req = 0;
    for (let y = 0; y < 3; y++) mon.forEach(o => {
      let x = st + o.inn - o.loss; x = Math.max(0, x); const use = Math.min(o.dem, x); o.short = o.dem - use; x -= use; o.spill = Math.max(0, x - cap); st = o.st = Math.min(x, cap);
      cum = Math.max(0, cum + o.dem + o.loss - o.inn); req = Math.max(req, cum);
    });
    const sum = k => mon.reduce((s, o) => s + o[k], 0);
    return { cap, pa, mon, dem: sum('dem'), short: sum('short'), spill: sum('spill'), req, enough: sum('inn') >= sum('dem') + sum('loss') };
  }
  function overlap(zones) {
    if (zones.length < 2) return 0; const p = zones.flatMap(z => z.pts), xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), n = 120, dx = (Math.max(...xs) - x0) / n, dy = (Math.max(...ys) - y0) / n; let c = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let k = 0; for (const z of zones) if (inside(z.pts, x0 + (i + .5) * dx, y0 + (j + .5) * dy) && ++k > 1) { c++; break } }
    return c * dx * dy;
  }
  function outside(zones, farm) {
    let o = 0; for (const z of zones) { const xs = z.pts.map(a => a[0]), ys = z.pts.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), n = 50, dx = (Math.max(...xs) - x0) / n, dy = (Math.max(...ys) - y0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + .5) * dx, y = y0 + (j + .5) * dy; if (inside(z.pts, x, y) && !inside(farm, x, y)) o += dx * dy } }
    return o;
  }
  const hp = kw => { const x = kw * 1.2 / 0.746; return HP.find(h => h >= x) || Math.ceil(x) };
  root.Calc = { CROPS, USES, SYS, SOILS, CLIM, DAYS, dist, area, perim, centroid, inside, pond, hw, F, rows, design, balance, overlap, outside, hp, peff, active, need, demand };
})(typeof window === 'undefined' ? globalThis : window);
