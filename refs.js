// เอกสารที่สูตรในหน้า "เครื่องคิดงาน" อ้างถึง และตัวอย่างในเอกสารที่คำนวณเทียบสด ๆ (test.js ตรวจตัวอย่างชุดเดียวกัน)
if (typeof module !== 'undefined') globalThis.Books = require('./books.js');
const Refs = ((A, B, C) => {
  const FAO = 'https://www.fao.org/4/', VT = 'https://vtechworks.lib.vt.edu/handle/10919/93254';
  // chk: ex คำนวณตามตัวอย่างแล้ว · val เทียบตัวเลขกับเอกสารแล้ว · sec เทียบจากแหล่งรอง · no ยังไม่ได้เทียบต้นฉบับ
  const CHK = { ex: 'คำนวณตามตัวอย่างในเอกสารแล้ว', val: 'เทียบตัวเลขกับเอกสารแล้ว', sec: 'เทียบได้จากแหล่งรองเท่านั้น', no: 'ยังไม่ได้เทียบกับต้นฉบับ' };
  // [ชื่อเอกสาร, ลิงก์, ใช้ในเครื่องคิด, สถานะ, ใช้อะไรจากเอกสาร]
  const SRC = [
    ['FAO Irrigation and Drainage Paper 56 บทที่ 4', FAO + 'x0490e/x0490e08.htm', ['eto', 'water', 'npsh', 'air'], 'ex', 'ETo แบบ Penman–Monteith และ Hargreaves รังสีแดด ความดันไอ'],
    ['FAO Irrigation and Drainage Paper 56 บทที่ 6 และ 8', FAO + 'x0490e/x0490e0b.htm', ['water'], 'val', 'Kc ตาราง 12 ความลึกรากและสัดส่วนน้ำที่ใช้ได้ ตาราง 22 ครบทุกพืชในรายการ'],
    ['FAO Paper 56 ตาราง 24 (ค่าจาก FAO Paper 33)', FAO + 'x0490e/x0490e0e.htm', ['yieldw'], 'val', 'Ky ทั้งฤดูของทุกพืชในรายการ ส้มและกล้วยเอกสารให้เป็นช่วง ใช้ค่าต่ำสุดของช่วง'],
    ['FAO Irrigation and Drainage Paper 29 Water quality for agriculture', FAO + 't0234e/T0234E03.htm', ['salt'], 'ex', 'น้ำล้างเกลือ LR และเกณฑ์ SAR กับ ECw ตาราง 1'],
    ['FAO Irrigation and Drainage Paper 61 ตารางทนเค็ม', FAO + 'y4263e/y4263e0e.htm', ['salt'], 'val', 'ความเค็มเริ่มกระทบและความชันของทุกพืชในรายการ'],
    ['FAO Irrigation Manual (2002)', FAO + 'ai596e/ai596e.pdf', ['pump', 'npsh', 'channel', 'drain'], 'ex', 'Hazen–Williams และค่า C ตาราง 24, n ของแมนนิง ตาราง 17, Hooghoudt ตัวอย่าง 41'],
    ['FAO Training Series: Water transport structures', 'https://www.fao.org/fishery/static/FAO_Training/FAO_Training/General/x6708e/x6708e08.htm', ['channel'], 'val', 'n ของคลองอิฐและคอนกรีต ตาราง 37 ความเร็วสูงสุดในคลองดิน ตาราง 35'],
    ['USBR Water Measurement Manual บทที่ 7', 'https://www.usbr.gov/tsc/techreferences/mands/wmm/', ['weir'], 'val', 'สมการ Cone, Francis และ Cipolletti แปลงเป็นหน่วยเมตร พร้อมช่วงที่ใช้ได้'],
    ['USDA NRCS National Engineering Handbook 650 บทที่ 2 (2021)', 'https://directives.nrcs.usda.gov/sites/default/files2/1712930818/31754.pdf', ['runoff'], 'ex', 'CN ของทุกการใช้ที่ดินในรายการ และตารางน้ำท่า'],
    ['Introduction to Biosystems Engineering (ASABE และ Virginia Tech, 2020)', VT, ['usle', 'soilk', 'spray', 'green', 'thi', 'air', 'cool', 'econ'], 'ex', 'USLE และค่า K, เครื่องพ่นยา, แผ่นเปียกและอากาศชื้น, ความร้อนจำเพาะ, มูลค่าเงินตามเวลา'],
    ['FAO Soils Bulletin 70 ตาราง 33', FAO + 't1765e/t1765e0l.htm', ['usle'], 'val', 'ปัจจัย P และความยาวลาดสูงสุดของการปลูกตามแนวระดับ'],
    ['Soil and Water Research 7 (2012) อ้างกรมพัฒนาที่ดิน (2543)', 'https://swr.agriculturejournals.cz/pdfs/swr/2012/01/02.pdf', ['usle'], 'sec', 'R ของไทย = 0.4669 × ฝนทั้งปี − 12.1415 ไม่ได้เปิดเล่มของกรมพัฒนาที่ดิน'],
    ['ASABE D497 Agricultural machinery management data', 'https://elibrary.asabe.org/', ['tractor'], 'sec', 'แรงฉุด A B C และตัวคูณเนื้อดิน ตรงกับโปรแกรมอิสระสองชุด ประสิทธิภาพล้อขับสี่บนดินไถแล้วใช้ 0.73 ส่วนตำรา Biosystems อ่านได้ 0.72'],
    ['Virginia Tech Extension 442-073 Predicting Tractor Diesel Fuel Consumption', 'https://vtechworks.lib.vt.edu/server/api/core/bitstreams/05fd465f-a5da-41ff-9742-df7d822208f5/content', ['tractor'], 'ex', 'สูตรน้ำมันดีเซลของ ASABE (0.0434X + 0.019) × แรงม้า PTO แปลงเป็นลิตรและกิโลวัตต์'],
    ['ASABE D245 Moisture relationships', 'https://elibrary.asabe.org/', ['dryer', 'air'], 'sec', 'Modified Henderson ของข้าวเปลือกและข้าวโพดตรงกับโปรแกรมอิสระ ส่วนถั่วเหลืองพบค่า C ต่างกันเล็กน้อย (134.136 กับ 134.58)'],
    ['เกณฑ์ THI ของ Armstrong (1994)', 'https://extension.umn.edu/agriculture/animals-and-livestock/dairy/heat-stress-in-dairy-cattle', ['thi'], 'sec', 'ช่วง 72, 80 และ 90 สมการ THI ของ NRC (1971) พบสองแบบ คือลบ 26 (ใช้ที่นี่) กับลบ 26.8 ผลต่างกันไม่เกิน 0.5 จุด'],
    ['Moody (1966) ความลึกเทียบเท่าของ Hooghoudt', 'https://en.wikipedia.org/wiki/Drainage_equation', ['drain'], 'sec', 'ผลตรงกับโปรแกรมอิสระหนึ่งชุด'],
    ['ASABE D272 Resistance to airflow', 'https://elibrary.asabe.org/', ['airflow'], 'no', 'ค่าคงที่ a, b ของข้าวโพดพบตรงกันในแหล่งรอง ส่วนข้าวเปลือกและถั่วเหลืองยังไม่พบ ควรเทียบกับเล่มมาตรฐานก่อนสั่งซื้อพัดลม'],
    ['IPCC 2006 เล่ม 4 บทที่ 10', 'https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol4.html', ['biogas'], 'no', 'VS และ Bo ของโคนมและสุกรขุนพบตรงกันในแหล่งรอง ส่วนสัตว์อื่นยังไม่พบ ควรเทียบกับเอกสารหรือผลวัดจริงก่อนลงทุน'],
    ['สูตรฝนใช้การ USDA SCS (แบบเดียวกับ CROPWAT)', 'https://www.fao.org/land-water/databases-and-software/cropwat/en/', ['water'], 'sec', 'ฝนที่พืชใช้ได้ต่อเดือน สูตรตรงกับโปรแกรมอิสระ pyCropWat ไม่ได้เปิดเล่มต้นฉบับ']
  ];
  // เครื่องคิดที่เป็นนิยามหรือเลขพื้นฐาน ไม่มีค่าคงที่จากเอกสาร
  const SELF = { seed: 'คิดจากระยะปลูก ความงอก และน้ำหนัก 1,000 เมล็ดที่คุณกรอก', store: 'คิดจากปริมาตรทรงกระบอกและกรวย ความหนาแน่นอ้างอิง 579, 721, 772 กก./ลบ.ม. แปลงจากน้ำหนักมาตรฐานสหรัฐ 45, 56, 60 ปอนด์ต่อบุชเชล' };
  const w41 = { dd: 1.8, wt: 1.2, bar: 6.8, dia: 100, q: 2, ka: 0.8, kb: 0.8, area: 1 }, us = (slope, len) => B.usle({ rain: 1000, slope, len, k: 0.3, c: 1, prac: 'none', area: 1 }).LS;
  const pm = v => B.penman(v).eto, a25 = () => B.air({ t: 25, rh: 50, alt: 0 });
  // รถ 115.96 แรงม้า PTO ที่สัดส่วนกำลัง X (ปรับความลึกให้ได้กำลังนั้น) แปลงลิตรเป็นแกลลอน
  const gph = X => { const t = d => A.tractor({ tool: 'disk2', tex: '1', drive: '2wd', ground: 'f', hp: 115.96 / 0.9, speed: 5, width: 2, depth: d, eff: 80, area: 1, hours: 1, diesel: 0, wage: 0 }); return t(X / t(1).load).lph / 3.785412 };
  // [เครื่องคิด, ตัวอย่าง, ที่มา, ค่าในเอกสาร, ค่าที่โปรแกรมได้, หน่วย, ทศนิยม, คลาดได้]
  const EX = [
    ['eto', 'ETo กรุงเทพฯ เดือนเมษายน', 'FAO-56 ตัวอย่าง 17', 5.72, () => pm({ lat: 13 + 44 / 60, alt: 2, J: 105, tmax: 34.8, tmin: 25.6, ea: 2.85, u: 2, n: 8.5, G: 0.14 }), 'มม./วัน', 2, 0.02],
    ['eto', 'ETo รายวันที่ Uccle เบลเยียม', 'FAO-56 ตัวอย่าง 18', 3.88, () => pm({ lat: 50.8, alt: 100, J: 187, tmax: 21.5, tmin: 12.3, ea: 1.409, u: 10 / 3.6, zw: 10, n: 9.25 }), 'มม./วัน', 2, 0.02],
    ['water', 'ETo จากอุณหภูมิที่ลียง ฝรั่งเศส', 'FAO-56 ตัวอย่าง 20', 5, () => A.water({ crop: 'maize', stage: 1, soil: 'loam', month: 6, lat: 45.72, tmax: 26.6, tmin: 14.8, rain: 0, eff: 100, area: 1, hours: 1, perc: 0 }).eto, 'มม./วัน', 1, 0.05],
    ['salt', 'น้ำล้างเกลือของข้าวโพด ECw 1.2', 'FAO-29 ตัวอย่าง 3', 0.16, () => B.salt({ crop: 'maize', ecw: 1.2, target: 100, net: 1 }).lr, '', 2, 0.005],
    ['pump', 'ท่อ 50 มม. ไหล 1.6 ลิตร/วินาที C 140', 'FAO Irrigation Manual 7 หัวข้อ 5.2', 1.64, () => C.hw(100, 5.76, 50, 140), 'ม. ต่อ 100 ม.', 2, 0.02],
    ['tractor', 'น้ำมันดีเซล รถ 115.96 แรงม้า PTO เต็มกำลัง', 'Virginia Tech 442-073 ตาราง 2', 7.236, () => gph(1), 'แกลลอน/ชม.', 2, 0.03],
    ['tractor', 'น้ำมันดีเซล รถคันเดียวกัน ใช้กำลัง 53.5%', 'Virginia Tech 442-073 ตาราง 2', 4.895, () => gph(0.535), 'แกลลอน/ชม.', 2, 0.03],
    ['drain', 'ระยะท่อระบายน้ำ (เอกสารอ่าน d จากกราฟ)', 'FAO Irrigation Manual 7 ตัวอย่าง 41', 87, () => B.drain(w41).L, 'ม.', 0, 4.5],
    ['runoff', 'ฝน 6 นิ้ว CN 70', 'NRCS NEH 650 รูป 2-9', 2.81, () => B.runoff({ land: 'wood', hsg: 2, p: 152.4, area: 1 }).q / 25.4, 'นิ้ว', 2, 0.01],
    ['usle', 'LS ลาดยาว 61 ม. ชัน 10%', 'Biosystems Engineering บท Soil erosion', 1.94, () => us(10, 61), '', 2, 0.01],
    ['usle', 'LS ลาดยาว 61 ม. ชัน 20%', 'Biosystems Engineering บท Soil erosion', 5.77, () => us(20, 61), '', 2, 0.01],
    ['soilk', 'ค่า K แปลงทดลองฟินแลนด์', 'Biosystems Engineering บท Soil erosion ตัวอย่าง 1', 0.041, () => B.soilk({ st: 65, cl: 30, om: 2.8, str: 2, per: 4 }).k, '', 3, 0.0005],
    ['spray', 'บูม 24 ม. 48 หัว 80 ลิตร/นาที 8 กม./ชม.', 'Biosystems Engineering บท Crop establishment ตัวอย่าง 5', 250, () => B.spray({ q: 80 / 48, w: 0.5, s: 8, tank: 1, dose: 1, area: 1 }).ha, 'ลิตร/เฮกตาร์', 0, 0.5],
    ['air', 'กระเปาะเปียก 25°C 50% (เอกสารอ่านจากแผนภูมิ)', 'Biosystems Engineering บท Plant production ตัวอย่าง 2', 17.8, () => a25().wb, '°C', 1, 0.15],
    ['air', 'เอนทัลปี 25°C 50%', 'Biosystems Engineering บท Plant production ตัวอย่าง 2', 50.3, () => a25().h, 'kJ/กก.', 1, 0.1],
    ['green', 'อุณหภูมิลดหลังแผ่นเปียก 80%', 'Biosystems Engineering บท Plant production ตัวอย่าง 2', 5.8, () => 0.8 * (25 - a25().wb), '°C', 1, 0.15],
    ['econ', 'มูลค่าวันนี้ของ 1,421,758 ใน 11 ปี ที่ 2.36%', 'Biosystems Engineering บท Bioenergy ตัวอย่าง 7', 1100000, () => B.econ({ inv: 1, sal: 1421758, life: 11, rate: 2.36, inc: 0, exp: 0 }).npv + 1, 'ดอลลาร์', 0, 500]
  ];
  const fm = (x, d) => x.toLocaleString('th-TH-u-nu-latn', { minimumFractionDigits: d, maximumFractionDigits: d });
  const link = s => `<a href="${s[1]}" target="_blank" rel="noopener" style="color:inherit">${s[0]}</a>`, name = k => Tools.T[k].tab;
  const exs = (a, src) => a.length ? `<div class="wrap"><table><tr><th>ตัวอย่าง</th><th>ในเอกสาร</th><th>โปรแกรมนี้</th></tr>${a.map(x => `<tr><td>${x[1]}${x[5] ? ` (${x[5]})` : ''}${src ? `<br><small>${x[2]}</small>` : ''}</td><td>${fm(x[3], x[6])}</td><td>${fm(x[4](), x[6])}</td></tr>`).join('')}</table></div>` : '';
  const of = k => { const a = SRC.filter(s => s[2].includes(k)); return (a.length ? `<h3>เอกสารอ้างอิง</h3>${a.map(s => `<p class="note">${link(s)}<br>${s[4]} · ${CHK[s[3]]}</p>`).join('')}` : '') + (SELF[k] ? `<p class="note">${SELF[k]}</p>` : '') + exs(EX.filter(x => x[0] === k), 1) };
  const html = () => `<h3>คำนวณเทียบกับตัวอย่างในเอกสาร</h3>${exs(EX, 1)}` + Object.keys(CHK).map(c => `<h3>${CHK[c]}</h3>${SRC.filter(s => s[3] === c).map(s => `<div class="op">${link(s)}<p class="note">${s[4]}</p><p class="note">ใช้ใน ${s[2].map(name).join(' · ')}</p></div>`).join('')}`).join('');
  return { CHK, SRC, SELF, EX, of, html };
})(globalThis.Agri || Agri, globalThis.Books || Books, globalThis.Calc || Calc);
if (typeof module !== 'undefined') module.exports = Refs;
