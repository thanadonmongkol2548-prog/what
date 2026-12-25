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
    ['Introduction to Biosystems Engineering (ASABE และ Virginia Tech, 2020)', VT, ['usle', 'soilk', 'spray', 'green', 'thi', 'air', 'cool', 'econ', 'soilw', 'fleet', 'loss', 'belt', 'vent'], 'ex', 'USLE และค่า K, ความชื้นดิน, ความสามารถในแปลง, การสูญเสียของรถเกี่ยว, แรงบิด, ความร้อนไก่เนื้อ, เครื่องพ่นยา, แผ่นเปียกและอากาศชื้น, ความร้อนจำเพาะ, มูลค่าเงินตามเวลา'],
    ['FAO Soils Bulletin 70 ตาราง 33', FAO + 't1765e/t1765e0l.htm', ['usle'], 'val', 'ปัจจัย P และความยาวลาดสูงสุดของการปลูกตามแนวระดับ'],
    ['Soil and Water Research 7 (2012) อ้างกรมพัฒนาที่ดิน (2543)', 'https://swr.agriculturejournals.cz/pdfs/swr/2012/01/02.pdf', ['usle'], 'sec', 'R ของไทย = 0.4669 × ฝนทั้งปี − 12.1415 ไม่ได้เปิดเล่มของกรมพัฒนาที่ดิน'],
    ['FAO Irrigation Manual 5 Irrigation pumping plant', FAO + 'ai594e/ai594e.pdf', ['hammer'], 'ex', 'ค้อนน้ำ สมการ 10 และ 11 ค่า E ของเหล็ก คอนกรีต และ uPVC'],
    ['FAO Irrigation Manual 9 Localized irrigation', FAO + 'ai598e/ai598e.pdf', ['fertig'], 'ex', 'ปริมาณปุ๋ยทางน้ำ ตัวอย่าง 11–12 และการละลาย ตาราง 22'],
    ['FAO Irrigation and Drainage Paper 45', FAO + 't0231e/t0231e06.htm', ['unif'], 'val', 'นิยาม DU จากหนึ่งในสี่ที่น้อยที่สุด'],
    ['FAO Irrigation Manual 8 Sprinkler irrigation', FAO + 'ai597e/ai597e.pdf', ['unif'], 'val', 'เกณฑ์ CU 85% ของสปริงเกลอร์'],
    ['FAO Irrigation and Drainage Paper 43 Water lifting devices', FAO + 'ah810e/AH810E12.htm', ['ram'], 'val', 'ประสิทธิภาพตะบันน้ำ 30–60% และความยาวท่อส่งเข้า'],
    ['FAO Inland aquaculture engineering บทที่ 8', FAO + 'x5744e/x5744e09.htm', ['culvert', 'empty'], 'ex', 'ท่อไหลเต็ม ค่าสูญเสียปากท่อ ตาราง 11 ความเร็วที่ดินทนได้ ตาราง 3 และเวลาระบายบ่อ'],
    ['FAO Inland aquaculture engineering บทที่ 10', FAO + 'x5744e/x5744e0b.htm', ['pondx'], 'val', 'ดินฟูเมื่อขุด ตาราง 2'],
    ['FAO Training Series: Fish pond construction', 'https://www.fao.org/fishery/static/FAO_Training/FAO_Training/General/x6708e/x6708e06.htm', ['pondx', 'dike'], 'ex', 'ปริมาตรดินขุด ความสูงและฐานคันดิน และการทรุด'],
    ['FAO Farm structures in tropical climates: คอนกรีต', FAO + 's1250e/S1250E08.htm', ['conc'], 'ex', 'วิธีหาปริมาณวัสดุ และจำนวนถุงต่อ ลบ.ม. ตาราง 3.13'],
    ['FAO Farm structures in tropical climates: คาน', FAO + 's1250e/S1250E0d.htm', ['beam'], 'ex', 'แรงดัด แรงเฉือน และการโก่งของคานช่วงเดียว ค่ากำลังเหล็กจากภาคผนวก V'],
    ['FAO Farm structures in tropical climates: การอบเมล็ด', FAO + 's1250e/S1250E0u.htm', ['shrink'], 'ex', 'น้ำหนักหลังลดความชื้น และความชื้นฐานเปียกกับฐานแห้ง'],
    ['FAO Farm power and mechanization for small farms', 'https://openknowledge.fao.org/server/api/core/bitstreams/98252101-3371-464a-8938-a9165863cc71/content', ['mcost'], 'ex', 'ค่าเสื่อม ดอกเบี้ยจากมูลค่าเฉลี่ย และต้นทุนต่อชั่วโมง ตาราง 5.3'],
    ['FAO Saw mill manual', FAO + 'an780e/an780e00.pdf', ['belt'], 'ex', 'รอบและขนาดมู่เลย์'],
    ['USDA Forest Products Laboratory: Circular sawmills', 'https://www.fpl.fs.usda.gov/documnts/misc/cirsaw.pdf', ['belt'], 'sec', 'ความยาวสายพาน 1.57(D + d) + 2C และความเร็วราว 25–30 ม./วินาที เห็นจากผลค้นหา ไม่ได้เปิดเล่ม โปรแกรมเพิ่มพจน์ (D − d)² ÷ 4C ตามเรขาคณิต'],
    ['FAO Fish feed technology บทที่ 15', FAO + 'x5738e/x5738e0g.htm', ['feed'], 'ex', 'วิธีสี่เหลี่ยมเพียร์สัน'],
    ['USDA NRCS National Engineering Handbook 637 บทที่ 2 Composting', 'https://directives.nrcs.usda.gov/sites/default/files2/1720464003/Chapter%202%20-%20Composting.pdf', ['compost'], 'ex', 'สัดส่วนผสมจาก C:N ตัวอย่าง 2–1 ความชื้นของกอง และช่วงที่แนะนำ'],
    ['USDA NRCS National Engineering Handbook 623 บทที่ 8 Pumping plants', 'https://directives.nrcs.usda.gov/sites/default/files2/1720457430/Chapter%208%20-%20Irrigation%20Pumping%20Plants.pdf', ['cable'], 'val', 'สูตรแรงดันตก 1 และ 3 เฟสที่ตัวนำ 75°C และเกณฑ์ไม่เกิน 5%'],
    ['IEC 60028 และ 60889 ความต้านทานทองแดงและอะลูมิเนียม', 'https://webstore.iec.ch/', ['cable'], 'no', 'ใช้ 0.01724 และ 0.02826 โอห์ม·ตร.มม./ม. ที่ 20°C แล้วแปลงเป็น 75°C ยังไม่ได้เปิดมาตรฐาน'],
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
  const SELF = { well: 'คิดจากนิยามความจุจำเพาะของบ่อ (อัตราสูบ ÷ ระยะน้ำลด) และผลทดสอบสูบที่คุณกรอก', unit: 'ตัวแปลงตามนิยามหน่วย 1 ไร่ = 1,600 ตร.ม. 1 วา = 2 ม. 1 นิ้ว = 2.54 ซม. 1 ปอนด์ = 0.45359237 กก. ส่วนเกวียน 2,000 ลิตร ถัง 20 ลิตร และหาบ 60 กก. เป็นหน่วยหลวง', seed: 'คิดจากระยะปลูก ความงอก และน้ำหนัก 1,000 เมล็ดที่คุณกรอก', store: 'คิดจากปริมาตรทรงกระบอกและกรวย ความหนาแน่นอ้างอิง 579, 721, 772 กก./ลบ.ม. แปลงจากน้ำหนักมาตรฐานสหรัฐ 45, 56, 60 ปอนด์ต่อบุชเชล' };
  const w41 = { dd: 1.8, wt: 1.2, bar: 6.8, dia: 100, q: 2, ka: 0.8, kb: 0.8, area: 1 }, us = (slope, len) => B.usle({ rain: 1000, slope, len, k: 0.3, c: 1, prac: 'none', area: 1 }).LS;
  const pm = v => B.penman(v).eto, a25 = () => B.air({ t: 25, rh: 50, alt: 0 });
  // รถ 115.96 แรงม้า PTO ที่สัดส่วนกำลัง X (ปรับความลึกให้ได้กำลังนั้น) แปลงลิตรเป็นแกลลอน
  const gph = X => { const t = d => A.tractor({ tool: 'disk2', tex: '1', drive: '2wd', ground: 'f', hp: 115.96 / 0.9, speed: 5, width: 2, depth: d, eff: 80, area: 1, hours: 1, diesel: 0, wage: 0 }); return t(X / t(1).load).lph / 3.785412 };
  const sw = () => B.soilw({ wet: 238, dry: 209, bd: 209 / 135, fc: 23, pwp: 10, root: 0.9, p: 50, eff: 100, area: 1 }), fg = () => B.fertig({ ppm: 132, pct: 34.5, sol: 1190, q: 20, hours: 2, tank: 120, inj: 2, area: 1 });
  const wh = ts => B.hammer({ mat: 'upvc', dia: 151.4, t: 4.59, q: 1.61 * Math.PI * 0.1514 ** 2 / 4 * 3600, len: 30.48, ps: 3.45, pr: 8.62, ts }), dk = (wd, sa) => B.dike({ wd, fb: 0, sa, top: 1, sd: 1.5, sw: 2, len: 1 });
  const cc = () => B.conc({ area: 30, th: 7, mix: 'm136', waste: 5 }), bm = () => B.beam({ type: 'rect', load: 2500 / 9.81, sp: 1.2, self: 120 / 9.81, len: 4, b: 100, h: 225, fb: 8, fv: 0.7, E: 8400, lim: '240' });
  const fl = () => B.fleet({ area: 812.5, days: 5, hd: 8, speed: 9, eff: 65, w: 4.5 }), ls = () => B.loss({ m2: 1, a: 335, b: 15, c: 40, d: 63, e: 14 }), vn = () => B.vent({ n: 14000, kg: 1.3, ti: 23, to: 20, ex: 60.9 - 8.5, sec: 36, fan: 40000 });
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
    ['soilw', 'ดินเปียก 238 กรัม แห้ง 209 กรัม ปริมาตร 135 ลบ.ซม.', 'Biosystems Engineering บท Water budgets ตัวอย่าง 1', 21.5, () => sw().th, '% โดยปริมาตร', 1, 0.05],
    ['soilw', 'น้ำที่พืชใช้ได้ FC 23% PWP 10% ราก 0.9 ม.', 'Biosystems Engineering บท Water budgets ตัวอย่าง 2', 117, () => sw().tot, 'มม.', 0, 0.1],
    ['fertig', 'แอมโมเนียมไนเตรต ให้ N 132 กรัม/ลบ.ม. น้ำ 40 ลบ.ม.', 'FAO Irrigation Manual 9 ตัวอย่าง 11', 15.32, () => fg().kg, 'กก.', 2, 0.03],
    ['fertig', 'น้ำละลายปุ๋ยชุดเดียวกัน', 'FAO Irrigation Manual 9 ตัวอย่าง 12', 12.9, () => fg().need, 'ลิตร', 1, 0.05],
    ['hammer', 'uPVC 151.4 มม. หนา 4.59 มม. น้ำ 1.61 ม./วินาที ปิดทันที', 'FAO Irrigation Manual 5 ตัวอย่าง 11', 10.84, () => wh(1).fast, 'บาร์', 2, 0.01],
    ['hammer', 'ท่อเดียวกัน ยาว 100 ฟุต ปิดใน 10 วินาที', 'FAO Irrigation Manual 5 ตัวอย่าง 10', 3.7, () => wh(10).slow * 14.50377, 'psi', 1, 0.05],
    ['culvert', 'ท่อคอนกรีต 45 ซม. ยาว 12.5 ม. น้ำต่างระดับ 0.4 ม.', 'FAO Inland aquaculture engineering บท 8 ตัวอย่าง 1', 0.29, () => B.culvert({ mat: 'conc', inlet: 'sq', len: 12.5, h: 0.4, nb: 1, q: 0.29, bed: 'sl' }).at(0.45).q, 'ลบ.ม./วินาที', 2, 0.005],
    ['empty', 'บ่อ 2 เฮกตาร์ ลึก 1.5 ม. ท่อ 45 ซม.', 'FAO Inland aquaculture engineering บท 8 ตัวอย่าง 4', 32, () => B.empty({ area: 12.5, h1: 1.5, h2: 0, dia: 450 }).hours, 'ชม.', 0, 0.5],
    ['pondx', 'สระ 40 × 10 ม. ลึก 1 ม. ลาด 2 : 1 (วิธีเฉลี่ยพื้นที่)', 'FAO Fish pond construction ข้อ 22', 308, () => B.pondx({ L: 40, W: 10, d: 1, z: 2, fb: 0, sw: 0, truck: 1 }).va, 'ลบ.ม.', 0, 0.1],
    ['dike', 'คันสูง 1.30 ม. เผื่อทรุด 15%', 'FAO Fish pond construction หัวข้อ 6.1', 1.53, () => dk(1.3, 15).ch, 'ม.', 2, 0.005],
    ['dike', 'ฐานคันสูง 1.50 ม. เผื่อทรุด 20% (เอกสารปัดเศษก่อนคูณ)', 'FAO Fish pond construction ตัวอย่างฐานคัน', 7.58, () => dk(1.5, 20).base, 'ม.', 2, 0.02],
    ['conc', 'พื้น 7.5 × 4 ม. หนา 7 ซม. ส่วนผสม 1 : 3 : 6', 'FAO Farm structures คอนกรีต ตัวอย่าง 1', 9, () => cc().buy, 'ถุง', 0, 0],
    ['conc', 'หินของพื้นเดียวกัน', 'FAO Farm structures คอนกรีต ตัวอย่าง 1', 1.89, () => cc().stone, 'ลบ.ม.', 2, 0.005],
    ['beam', 'โมเมนต์คานไม้ช่วง 4 ม. ห่าง 1.2 ม. พื้น 2.5 kN/ตร.ม.', 'FAO Farm structures คาน ตัวอย่าง 15', 6.24, () => bm().M, 'kN·ม.', 2, 0.005],
    ['beam', 'การโก่งของไม้ 100 × 225 มม.', 'FAO Farm structures คาน ตัวอย่าง 15', 13, () => bm().d, 'มม.', 0, 0.1],
    ['mcost', 'รถไถ 30,000 ดอลลาร์ 10 ปี ใช้ปีละ 500 ชม.', 'FAO Farm power ตาราง 5.3', 32, () => B.mcost({ price: 30000, sal: 3000, life: 10, rate: 5, ins: 1000, hours: 500, cap: 1, rep: 5, fuel: 16, wage: 2 }).hr, 'ดอลลาร์/ชม.', 0, 0.1],
    ['fleet', 'เครื่องปลูก 4.5 ม. 9 กม./ชม. ประสิทธิภาพ 65%', 'Biosystems Engineering บท Crop establishment ตัวอย่าง 1', 2.63, () => fl().cap / 6.25, 'เฮกตาร์/ชม.', 2, 0.005],
    ['fleet', 'หน้ากว้างที่ต้องใช้ให้ 130 เฮกตาร์เสร็จใน 40 ชม.', 'Biosystems Engineering บท Crop establishment ตัวอย่าง 1', 5.56, () => fl().w, 'ม.', 2, 0.005],
    ['belt', 'เครื่อง 1,440 รอบ มู่เลย์ 300 ไป 450 มม.', 'FAO Saw mill manual', 960, () => B.belt({ mode: 'n', n1: 1440, d1: 300, d2: 450, c: 900, kw: 1 }).n2, 'รอบ/นาที', 0, 0],
    ['belt', 'แรงบิดของ 40 kW ที่ 25 รอบ/นาที', 'Biosystems Engineering บท Traction ตัวอย่าง 2', 15.28, () => B.belt({ mode: 'n', n1: 25, d1: 100, d2: 100, c: 900, kw: 40 }).t1 / 1000, 'kN·ม.', 2, 0.02],
    ['loss', 'รถเกี่ยวข้าวสาลี หายที่หัวเกี่ยว', 'Biosystems Engineering บท Grain harvest ตัวอย่าง 1', 7.5, () => ls().sh, '%', 1, 0.05],
    ['loss', 'รถเกี่ยวข้าวสาลี หายที่ชุดนวด', 'Biosystems Engineering บท Grain harvest ตัวอย่าง 1', 4.5, () => ls().th, '%', 1, 0.05],
    ['loss', 'รถเกี่ยวข้าวสาลี หายที่ชุดคัดแยก', 'Biosystems Engineering บท Grain harvest ตัวอย่าง 1', 7.4, () => ls().se, '%', 1, 0.05],
    ['shrink', 'ถั่ว 200 กก. จาก 32% เหลือ 19%', 'FAO Farm structures การอบเมล็ด', 167.9, () => B.shrink({ wt: 200, m1: 32, m2: 19, ls: 0 }).w2, 'กก.', 1, 0.05],
    ['feed', 'รำกับกากถั่วเหลือง โปรตีน 27% ส่วนของกากถั่วเหลือง', 'FAO Fish feed technology บท 15', 52.5, () => B.feed({ cp: 27, a: 8.2, b: 44, tot: 100 }).hi, '%', 1, 0.05],
    ['vent', 'ความร้อนสัมผัส ไก่ 14,000 ตัว 1.3 กก. ที่ 23°C', 'Biosystems Engineering บท Livestock housing ตัวอย่าง 2', 81.96, () => vn().sen, 'kW', 2, 0.02],
    ['vent', 'ปริมาณลมของโรงเรือนเดียวกัน', 'Biosystems Engineering บท Livestock housing ตัวอย่าง 4', 133333, () => vn().V, 'ลบ.ม./ชม.', 0, 100],
    ['compost', 'มูล C:N 15 กับฟาง C:N 100 ให้ได้ 35 ส่วนของมูล', 'NRCS NEH 637 ตัวอย่าง 2–1', 38.08, () => B.compost({ xn: 3.7, xc: 15, xm: 0, yn: 0.7, yc: 100, ym: 0, cn: 35, wx: 1, mt: 50 }).px, '% น้ำหนักแห้ง', 2, 0.01],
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
