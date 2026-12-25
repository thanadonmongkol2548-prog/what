require('./calc.js'); const A = require('./agri.js'), assert = require('assert');
const near = (a, b, tol, m) => { assert(Math.abs(a - b) <= tol, `${m}: ได้ ${a} ควรเป็น ${b}`); console.log('ผ่าน', m, a.toFixed(3)); };
near(A.ra(-20, 246), 32.2, 0.15, 'Ra ตัวอย่าง 8 ใน FAO-56');
near(A.psat(25), 3.168, 0.005, 'ความดันไออิ่มตัว 25°C');
near(A.hum(25, 0.5), 0.0099, 0.0001, 'อัตราส่วนความชื้น 25°C 50%');
near(A.emc(A.GRAINS.rice, 30, 0.75), 13.9, 0.3, 'EMC ข้าวเปลือก');
const p = { q: 36, len: 100, dia: 100, mat: 'pvc', minor: 0, press: 0, suc: 2, lift: 8, pe: 100, me: 100, hours: 1, kwhPrice: 1, diesel: 1 };
near(A.pump(p).vel, 1.273, 0.002, 'ความเร็วน้ำ');
near(A.pump(p).hf, 10.67 * 100 * 0.01 ** 1.852 / (150 ** 1.852 * 0.1 ** 4.8704), 1e-9, 'Hazen-Williams');
near(A.pump(p).hf, 1.46, 0.03, 'Hazen-Williams เทียบค่าคำนวณมือ');
const t = A.tractor({ tool: 'mold', tex: 1, speed: 6, width: 1, depth: 20, drive: '4wd', ground: 'f', hp: 50, eff: 80, area: 30, hours: 8, diesel: 32, wage: 500 });
near(t.draft, 0.7 * (652 + 5.1 * 36) * 20 / 1000, 1e-9, 'แรงฉุดไถหัวหมู');
near(t.rate, 3, 1e-9, 'ไร่ต่อชั่วโมง');
const d = A.dryer({ grain: 'rice', use: 'food', fuel: 'husk', wt: 10, mi: 25, mf: 14, ta: 30, rh: 75, td: 43, rhx: 75, air: 260, be: 70, sp: 50, fprice: 1.5, kwhPrice: 4.2, wprice: 7500 });
near(d.rem, 1279.07, 0.01, 'น้ำที่ต้องระเหย');
near(1.006 * d.tx + d.w2 * (2501 + 1.86 * d.tx), 1.006 * 43 + d.w1 * (2501 + 1.86 * 43), 0.01, 'เอนทัลปีลมเข้า = ลมออก');
// ปั๊มที่ดึงค่าจากแบบระบบน้ำต้องได้แรงดันรวมเท่ากับหน้าออกแบบ
const C = globalThis.Calc, S = { soil: 'loam', src: [0, 0], qsrc: 50, hours: 10, suction: 3, eff: 55, eto: Array(12).fill(5), rain: Array(12).fill(0) };
const z = { id: 'z1', use: 'crop', pts: [[20, 0], [120, 0], [120, 80], [20, 80]], sys: 'mini', q: 90, h: 15, ea: 85, se: 6, sl: 6, rs: 6, ps: 6, kc: .85, cov: 65, root: 1, p: .5, m0: 0, len: 12, sets: 4, int: 2, ang: 0, feed: 'mid', dz: 2 };
const g = C.design(z, S), fp = A.fromDesign(g, z, S);
near(A.pump({ ...p, ...fp }).H, g.H, 0.02, 'แรงดันรวมตรงกับหน้าออกแบบ');
// ตัวอย่างในหนังสือและเอกสารอ้างอิง ชุดเดียวกับหน้า "สูตรและเอกสารอ้างอิง"
const R = require('./refs.js'), B = globalThis.Books;
for (const [k, n, src, want, f, , , tol] of R.EX) near(f(), want, tol, `${k}: ${n} (${src})`);
// ฝาย: เทียบสมการหน่วยฟุตของ USBR ที่น้ำสูง 0.5 ฟุต
const ft = 0.3048, cfs = ft ** 3, wq = (type, w) => B.weir({ type, h: 50 * ft, w: w * ft, hours: 1 }).q;
near(wq('v90', 1), 2.49 * 0.5 ** 2.48 * cfs, 2e-5, 'ฝายสามเหลี่ยม Cone');
near(wq('rect', 3), 3.33 * 0.5 ** 1.5 * (3 - 0.1) * cfs, 2e-4, 'ฝาย Francis บีบข้าง');
near(wq('full', 4), 3.33 * 4 * 0.5 ** 1.5 * cfs, 2e-4, 'ฝาย Francis เต็มราง');
near(wq('cip', 3), 3.367 * 3 * 0.5 ** 1.5 * cfs, 2e-4, 'ฝาย Cipolletti');
const ch = B.channel({ lin: 'conc', b: 1, z: 1.5, slope: 0.5, q: 0.8 }); near(ch.at(ch.y).q, 0.8, 1e-6, 'คลอง: ความลึกที่หาได้ให้อัตราไหลที่ตั้งไว้');
// เครื่องคิดที่ไม่มีตัวอย่างในเอกสาร ตรวจด้วยค่าคำนวณมือหรือย้อนสมการ
near(B.ram({ eff: 60, qs: 20, hs: 4, hd: 24, dia: 50 }).q, 2, 1e-9, 'ตะบันน้ำ');
near(B.well({ q: 10, swl: 12, pwl: 17, want: 8, depth: 60, sub: 5 }).set, 21, 1e-9, 'บ่อบาดาล');
const un = B.unif({ c1: 10, c2: 12, c3: 9, c4: 11, c5: 10, c6: 8, c7: 12, c8: 10, c9: NaN }); near(un.du, 8.5 / 10.25 * 100, 1e-9, 'DU'); near(un.cu, (1 - 8.5 / 82) * 100, 1e-9, 'CU');
const w1 = B.cable({ ph: '1', volt: 230, kw: 1.5, me: 75, pf: 0.8, mat: 'cu', len: 100, lim: 5 }); near(w1.I, 2000 / 184, 1e-9, 'กระแส 1 เฟส'); near(w1.at(4).d, 2 * 100 * 0.0209676 / 4 * 2000 / 184, 1e-3, 'แรงดันตก 1 เฟส');
const cm = B.compost({ xn: 3, xc: 15, xm: 75, yn: 0.7, yc: 70, ym: 12, cn: 30, wx: 1000, mt: 60 }); near((cm.dx * 3 * 15 + cm.dy * 0.7 * 70) / (cm.dx * 3 + cm.dy * 0.7), 30, 1e-9, 'C:N ของกองที่ผสมได้'); near((1 - (cm.dx + cm.dy) / (cm.wet + cm.water)) * 100, 60, 1e-9, 'ความชื้นกองหลังเติมน้ำ');
const mc = B.mcost({ price: 1e6, sal: 2e5, life: 10, rate: 5, ins: 5000, hours: 500, cap: 3, rep: 50, fuel: 200, wage: 100, hire: 300 }); near(mc.at(mc.be), 300, 1e-9, 'จุดคุ้มเทียบกับการจ้าง');
near(B.pondx({ L: 40, W: 30, d: 3, z: 1.5, fb: 0, sw: 0, truck: 1 }).V, 1200 * 3 - 1.5 * 70 * 9 + 4 * 2.25 * 27 / 3, 1e-9, 'ปริมาตรสระจากอินทิกรัล');
near(B.unit({ u: 'rai', x: 6.25 }).to.find(x => x[0] === 'เฮกตาร์')[1], 1, 1e-12, 'ไร่เป็นเฮกตาร์');
// เครื่องคิดทุกตัวต้องมีที่มา และแหล่งอ้างอิงต้องชี้ไปที่เครื่องคิดที่มีจริง
const all = ['water', 'eto', 'yieldw', 'salt', 'pump', 'npsh', 'channel', 'weir', 'runoff', 'usle', 'soilk', 'drain', 'tractor', 'seed', 'spray', 'dryer', 'airflow', 'store', 'air', 'cool', 'thi', 'green', 'biogas', 'econ',
  'soilw', 'unif', 'fertig', 'cable', 'hammer', 'well', 'ram', 'culvert', 'empty', 'pondx', 'dike', 'conc', 'beam', 'fleet', 'mcost', 'belt', 'loss', 'shrink', 'feed', 'vent', 'compost', 'unit'];
for (const k of all) assert(R.SELF[k] || R.SRC.some(s => s[2].includes(k)), 'ไม่มีที่มา ' + k);
for (const s of R.SRC) { assert(R.CHK[s[3]], s[0]); for (const k of s[2]) assert(all.includes(k), k) }
console.log('ผ่าน ที่มาครบ', all.length, 'เครื่องคิด');
