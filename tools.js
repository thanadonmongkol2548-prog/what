// หน้า "เครื่องคิดงาน": คำนวณเร็วโดยไม่ต้องวาดผัง 4 หมวดแรกอยู่ที่นี่ (สูตรใน agri.js) ที่เหลืออยู่ใน booksui.js  T = ช่องกรอก, O = ผล
const Tools = (() => {
const A = Agri, C = Calc, fm = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString('th-TH-u-nu-latn', { maximumFractionDigits: d }) : '–';
const o = t => Object.entries(t).map(([k, x]) => [k, x.n]);
const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'].map((n, i) => ['' + i, n]);
// ใช้ส่วนประกอบเดียวกับหน้าอื่น: .hb แถบเทียบ, .zl รายการเลือก, dl ตารางค่า
const bars = (h, a, u, d = 0) => { a = a.filter(x => Number.isFinite(x[1])); const m = Math.max(...a.map(x => x[1]), 1e-9); return a.length ? `<h3>${h} (${u})</h3>` + a.map(x => `<div class="hb"><span>${x[0]}</span><i style="width:${Math.max(0, x[1]) / m * 100}%"></i><span>${fm(x[1], d)}</span></div>`).join('') : '' };
const dl = a => `<dl>${a.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`;
// ช่องตัวเลข: [id, ชื่อ, ต่ำสุด, สูงสุด]   ช่องเลือก: [id, ชื่อ, รายการ]   opt = ราคา เว้นว่างได้ ผลที่ใช้ราคานั้นจะไม่แสดง
const T = {
  water: { tab: 'น้ำที่พืชต้องการ', name: 'ความต้องการน้ำของพืช', d: 'สูบวันละเท่าไร ให้ทุกกี่วัน', opt: [], g: [
    ['แปลงและพืช', [['crop', 'พืช', o(A.CROPS)], ['stage', 'ช่วงโต', [['0', 'ต้นฤดู'], ['1', 'กลางฤดู'], ['2', 'ปลายฤดู']]], ['soil', 'เนื้อดิน', o(A.SOILS)], ['area', 'พื้นที่ (ไร่)', .1, 10000], ['perc', 'น้ำซึมลึกในนา (มม./วัน)', 0, 30]]],
    ['อากาศ', [['month', 'เดือน', months], ['lat', 'ละติจูด (°เหนือ)', 0, 60], ['tmax', 'อุณหภูมิสูงสุดเฉลี่ย (°C)', 5, 50], ['tmin', 'อุณหภูมิต่ำสุดเฉลี่ย (°C)', -5, 40], ['rain', 'ฝนทั้งเดือน (มม.)', 0, 1500]]],
    ['การให้น้ำ', [['method', 'วิธีให้น้ำ', o(A.METHODS)], ['eff', 'ประสิทธิภาพ (%)', 20, 100], ['hours', 'เวลาสูบต่อวัน (ชม.)', .1, 24]]]] },
  pump: { tab: 'ปั๊มและท่อ', name: 'ปั๊มและท่อส่งน้ำ', d: 'มอเตอร์กี่แรงม้า ท่อขนาดไหน', opt: ['kwhPrice', 'diesel'], g: [
    ['น้ำและระดับ', [['q', 'อัตราการไหล (ลบ.ม./ชม.)', .1, 2000], ['press', 'แรงดันปลายท่อ (บาร์)', 0, 15], ['suc', 'ระดับดูด (ม.)', 0, 100], ['lift', 'ระดับส่ง (ม.)', -50, 300]]],
    ['ท่อ', [['mat', 'วัสดุท่อ', o(A.PIPEMAT)], ['dia', 'เส้นผ่านศูนย์กลางใน (มม.)', 10, 1000], ['len', 'ความยาวรวม (ม.)', 1, 20000], ['minor', 'เผื่อข้อต่อวาล์ว (% ของท่อ)', 0, 100]]],
    ['เครื่องและพลังงาน', [['pe', 'ประสิทธิภาพปั๊ม (%)', 10, 90], ['me', 'ประสิทธิภาพมอเตอร์ (%)', 30, 98], ['hours', 'เวลาสูบต่อวัน (ชม.)', .1, 24], ['kwhPrice', 'ค่าไฟ (บาท/หน่วย)', 0, 50], ['diesel', 'ดีเซล (บาท/ลิตร)', 0, 200]]]] },
  tractor: { tab: 'รถไถ', name: 'รถไถและเครื่องมือเตรียมดิน', d: 'แรงม้า เวลา และน้ำมัน', opt: ['diesel', 'wage'], g: [
    ['เครื่องมือ', [['tool', 'ชนิด', o(A.TOOLS)], ['tex', 'เนื้อดิน', o(A.TEX)], ['width', 'หน้ากว้างทำงาน (ม.)', .2, 15], ['depth', 'ความลึก (ซม.)', 2, 80], ['speed', 'ความเร็ว (กม./ชม.)', 1, 15], ['eff', 'ประสิทธิภาพในแปลง (%)', 30, 100]]],
    ['รถไถ', [['hp', 'กำลังเครื่องยนต์ (แรงม้า)', 5, 600], ['drive', 'ระบบขับ', o(A.DRIVE)], ['ground', 'สภาพพื้น', o(A.GROUND)]]],
    ['งานและต้นทุน', [['area', 'พื้นที่ (ไร่)', .1, 20000], ['hours', 'ทำงานต่อวัน (ชม.)', 1, 24], ['diesel', 'ดีเซล (บาท/ลิตร)', 0, 200], ['wage', 'ค่าคนขับ (บาท/วัน)', 0, 10000]]]] },
  dryer: { tab: 'อบเมล็ด', name: 'การอบแห้งเมล็ดพืช', d: 'เวลาอบและค่าพลังงาน', opt: ['wprice', 'fprice', 'kwhPrice'], g: [
    ['เมล็ด', [['grain', 'ชนิด', o(A.GRAINS)], ['use', 'ใช้ทำอะไร', o(A.USES)], ['wt', 'น้ำหนักสด (ตัน)', .01, 2000], ['wprice', 'ราคาสด (บาท/ตัน)', 0, 100000], ['mi', 'ความชื้นเริ่ม (% ฐานเปียก)', 8, 45], ['mf', 'ความชื้นเป้าหมาย (%)', 5, 30]]],
    ['ลมอบ', [['ta', 'อุณหภูมิอากาศ (°C)', 0, 45], ['rh', 'ความชื้นสัมพัทธ์ (%)', 10, 98], ['td', 'อุณหภูมิลมร้อน (°C)', 20, 120], ['rhx', 'ความชื้นลมออกเฉลี่ย (%)', 30, 95], ['air', 'ปริมาณลม (ลบ.ม./นาที)', 1, 20000], ['sp', 'ความดันลม (มม.น้ำ)', 1, 500]]],
    ['พลังงาน', [['fuel', 'เชื้อเพลิง', o(A.FUELS)], ['fprice', 'ราคาเชื้อเพลิง (บาท/หน่วย)', 0, 200], ['be', 'ประสิทธิภาพเตา (%)', 10, 100], ['kwhPrice', 'ค่าไฟ (บาท/หน่วย)', 0, 50]]]] }
};
const M = More({ fm, o, months, bars, dl }); Object.assign(T, M.T);
const fields = k => T[k].g.flatMap(g => g[1]), sel = f => Array.isArray(f[2]), KS = Object.keys(T);
const base = () => Object.fromEntries(KS.map(k => [k, Object.fromEntries(fields(k).map(f => [f[0], sel(f) ? '' : null]))]));
const norm = (d, num) => { const r = base(); for (const k of KS) for (const f of fields(k)) { const v = d?.[k]?.[f[0]]; r[k][f[0]] = sel(f) ? (f[2].some(x => x[0] === v) ? v : '') : num(v, f[2], f[3]) } return r };
const labels = Object.fromEntries(KS.flatMap(k => fields(k).map(f => [`tools.${k}.${f[0]}`, f[1]])));
// ค่าอ้างอิง ใส่เมื่อกดปุ่มเท่านั้น
const TYP = { pump: { minor: 10, pe: 60, me: 85 }, dryer: { rhx: 75, be: 60 } };
function ref(k, i, S) {
  const v = S.tools[k]; if (k === 'water') return i === 'eff' ? A.METHODS[v.method]?.eff : i === 'perc' && v.crop === 'rice' ? A.SOILS[v.soil]?.perc : undefined;
  if (k === 'tractor') { const t = A.TOOLS[v.tool]; return t && { width: t.w, depth: t.d, speed: t.s, eff: t.e }[i] } return TYP[k] ? TYP[k][i] : M.ref(k, i, v);
}
const shown = (k, S) => fields(k).filter(f => (f[0] !== 'perc' || S.tools.water.crop === 'rice') && !M.hide(k, f[0], S.tools[k]));
const req = (k, S, opt) => opt && T[k].mute ? [] : shown(k, S).filter(f => T[k].opt.includes(f[0]) === !!opt).map(f => ({ k: `tools.${k}.${f[0]}`, v: S.tools[k][f[0]] }));
const bad = { ...M.bad, water: v => v.tmin >= v.tmax && 'อุณหภูมิต่ำสุดต้องต่ำกว่าอุณหภูมิสูงสุด', dryer: v => v.mf >= v.mi ? 'ความชื้นเป้าหมายต้องต่ำกว่าความชื้นเริ่ม' : v.td < v.ta && 'อุณหภูมิลมร้อนต้องไม่ต่ำกว่าอุณหภูมิอากาศ' };
// ค่าจากโครงการฟาร์ม: คืนเฉพาะช่องที่ฟาร์มมีค่าแล้ว และหมายเหตุถ้ามีส่วนที่ดึงไม่ได้
const CROP = { rice: 'rice', corn: 'maize', cane: 'cane', cassava: 'cassava', tomato: 'tomato', chili: 'pepper', leaf: 'lettuce', palm: 'palm', rubber: 'rubber' }, WAY = { drip: 'drip', mini: 'mini', spr: 'sprinkler', flood: 'surface' }, TEXOF = { sand: '2', sl: '2', loam: '1', cl: '0', clay: '0' };
function pull(k, S, z) {
  const rai = z && Math.round(C.area(z.pts) / 16) / 100, Z = S.mach; let v = {}, note = '';
  if (k === 'water' && z) { v = { crop: CROP[z.crop], soil: S.soil, area: rai, method: WAY[z.sys], eff: z.ea, hours: S.hours, rain: S.tools.water.month === '' ? null : S.rain[+S.tools.water.month] }; if (z.crop && !v.crop) note = `ตาราง Kc ของหน้านี้ยังไม่มี${C.CROPS[z.crop].n} เลือกพืชใกล้เคียงเอง` }
  if (k === 'pump') { if (z) { if (C.gap(C.REQ.design(z, S)).length) note = 'แบบระบบน้ำของแปลงนี้ยังไม่ครบ จึงดึงได้เฉพาะราคา'; else v = A.fromDesign(C.design(z, S), z, S) } v.kwhPrice = S.tariff; v.diesel = Z.fuel }
  if (k === 'tractor') v = { area: rai || null, tex: TEXOF[S.soil], hp: Z.hp, hours: Z.hd, diesel: Z.fuel, wage: Z.wage != null && Z.hd != null ? Z.wage * Z.hd : null };
  if (k === 'dryer') v = { kwhPrice: S.tariff }; if (M.PULL[k]) v = M.PULL[k](S, z, rai || null) || {};
  const F = Object.fromEntries(fields(k).map(f => [f[0], f])); return { v: Object.fromEntries(Object.entries(v).filter(([i, x]) => x != null && x !== '').map(([i, x]) => [i, sel(F[i]) ? x : Math.min(F[i][3], Math.max(F[i][2], x))])), note };
}
let R, V, sub = ''; // '' = หน้ารวมเครื่องคิดทั้งหมด
const FARM = ['water', 'pump', 'tractor', 'dryer', ...Object.keys(M.PULL)], ZONE = ['water', 'pump', 'tractor', 'seed', 'spray', 'runoff', 'usle', 'drain', 'yieldw', 'soilw', 'fertig', 'fleet'], num = (f, x) => Math.min(f[3], Math.max(f[2], x));
const O={
water(){const r=R,none=!r.net;return{h:none?'ฝนพอในเดือนนี้ ไม่ต้องให้น้ำเพิ่ม':`ต้องสูบน้ำ ${fm(r.vol,0)} ลบ.ม. ต่อวัน`,
k:[['น้ำที่ต้องสูบต่อวัน',fm(r.vol,0),'ลบ.ม.'],['ให้น้ำทุก',none?'ไม่ต้องให้':fm(r.interval,0),none?'ฝนพอ':'วัน'],['อัตราการไหล',fm(r.Q),'ลบ.ม./ชม.']],
w:[none?'+ฝนใช้การเพียงพอในเดือนนี้ ไม่ต้องให้น้ำเพิ่ม':'',r.interval===1&&!r.rice?'ดินเก็บน้ำได้น้อย ต้องให้น้ำทุกวัน พิจารณาระบบน้ำหยด':''],
x:bars('น้ำต่อวันไปอยู่ที่ไหน',[['พืชใช้',r.etc],...(r.rice?[['ซึมลึก',r.perc]]:[]),['ฝนช่วยได้',r.pe],['สูญเสียในระบบ',r.gross-r.net],['ต้องสูบรวม',r.gross]],'มม.',1),
s:[['ETo (Hargreaves)',`0.0023 × (${fm((V.tmax+V.tmin)/2)} + 17.8) × √${fm(V.tmax-V.tmin)} × ${fm(r.Ra*.408,2)}`,fm(r.eto,2)+' มม./วัน'],['ETc = ETo × Kc',`${fm(r.eto,2)} × ${r.kc}`,fm(r.etc,2)+' มม./วัน'],['น้ำสุทธิ',`max(0, ${fm(r.etc,2)}${r.rice?' + '+fm(r.perc):''} − ${fm(r.pe,2)})`,fm(r.net,2)+' มม./วัน'],['ปริมาตรต่อวัน',`${fm(r.net,2)} ÷ ${fm(V.eff/100,2)} × ${fm(V.area)} ไร่ × 1.6`,fm(r.vol)+' ลบ.ม.'],r.rice?['เติมน้ำในนาครั้งละ','กำหนด 50 มม.',fm(r.raw)+' มม.']:['น้ำที่ดึงใช้ได้ (RAW)',`${fm(r.p,2)} × ${fm(r.taw)} มม.`,fm(r.raw)+' มม.'],['ปริมาตรต่อรอบ',`${fm(r.vol)} × ${r.interval} วัน`,fm(r.volPer,0)+' ลบ.ม.']]}},
pump(){const r=R,baht=x=>Number.isFinite(x)?` ราว ${fm(x*30,0)} บาท/เดือน`:'',c=A.PIPES.map(([n,d])=>[n,d,A.pump(V,d)]);return{h:r.H<=0?'น้ำไหลเองได้ ไม่ต้องใช้ปั๊ม':`ใช้มอเตอร์ ${r.motor?fm(r.motor):'มากกว่า 500'} แรงม้า`,
k:[['มอเตอร์ที่ควรใช้',r.motor?fm(r.motor):'> 500','แรงม้า'],['เฮดรวม (TDH)',fm(r.H),'ม.'],['ค่าไฟต่อเดือน',fm(r.baht*30,0),'บาท']],
w:[r.H<=0?'จุดส่งต่ำกว่าแหล่งน้ำพอให้ไหลเองได้ ที่ค่านี้ไม่ต้องใช้ปั๊ม':'',V.suc>6?'ระดับดูดเกิน 6 ม. ปั๊มผิวดินเสี่ยงดูดไม่ขึ้น ให้ย้ายปั๊มลงใกล้น้ำหรือใช้ปั๊มจุ่ม':'',r.vel>2?'น้ำวิ่งเร็วเกิน 2 ม./วินาที เสี่ยงค้อนน้ำและเปลืองไฟ ควรใช้ท่อใหญ่ขึ้น':'',r.vel<.6?'น้ำวิ่งช้ากว่า 0.6 ม./วินาที ตะกอนอาจตกค้าง ใช้ท่อเล็กลงได้':''],
x:`<h3>แรงดันรวมเมื่อเปลี่ยนขนาดท่อ</h3><div class="zl">${c.map(([n,d,q])=>`<button type="button" data-dia="${d}" aria-pressed="${Math.abs(d-V.dia)<1}"><i style="background:var(--${q.vel>2?'hot':'blk'})"></i><span>${n}</span><small>${fm(q.H,0)} ม. · ${fm(q.vel,1)} ม./วินาที</small></button>`).join('')}</div><p class="note">แตะเพื่อเลือกขนาด สีส้มคือน้ำวิ่งเร็วเกิน 2 ม./วินาที เส้นผ่านศูนย์กลางในเป็นค่าโดยประมาณของท่อ PVC</p>
<h3>เทียบแหล่งพลังงาน</h3>${dl([['ไฟฟ้า',`${fm(r.kwh)} หน่วย/วัน`+baht(r.baht)],['เครื่องยนต์ดีเซล',`${fm(r.dieselL)} ลิตร/วัน`+baht(r.dieselBaht)],['โซลาร์เซลล์',`${fm(r.kwp)} kWp หรือแผง 550 วัตต์ ${fm(Math.ceil(r.kwp/.55),0)} แผง`]])}`,
s:[['ความเร็วน้ำ = Q ÷ A',`${fm(V.q/3.6,2)} ลิตร/วิ ในท่อ ${fm(V.dia,0)} มม.`,fm(r.vel,2)+' ม./วินาที'],['สูญเสียในท่อ (Hazen-Williams)',`10.67 × L × Q^1.852 ÷ (C^1.852 × D^4.87), C ${A.PIPEMAT[V.mat].c}`,fm(r.hf,2)+' ม.'],['แรงดันรวม',`${fm(r.hs)} + ${fm(r.hf,2)} + ${fm(r.hm,2)} + ${fm(r.hp)}`,fm(r.H)+' ม.'],['กำลังเพลาปั๊ม',`9.81 × Q × H ÷ ${fm(V.pe/100,2)}`,fm(r.shaft,2)+' kW'],['ขนาดมอเตอร์ เผื่อ 15%',`${fm(r.shaft,2)} ÷ 0.7457 × 1.15`,fm(r.need,2)+' แรงม้า'],['แผงโซลาร์',`${fm(r.kwh)} ÷ (4.5 ชม.แดด × 0.7)`,fm(r.kwp,2)+' kWp']]}},
tractor(){const r=R;return{h:`ใช้รถไถอย่างน้อย ${fm(Math.ceil(r.needHp),0)} แรงม้า`,
k:[['รถไถที่ควรใช้ อย่างน้อย',fm(Math.ceil(r.needHp),0),'แรงม้า'],['ทำงานเสร็จใน',fm(r.days),'วัน'],['น้ำมัน + คนขับ',fm(r.perRai,0),'บาท/ไร่']],
w:[r.load>1?`รถ ${fm(V.hp)} แรงม้าลากไม่ไหวที่ความเร็วและความลึกนี้ ค่าเวลาและน้ำมันจึงใช้ไม่ได้ ให้ลดหน้ากว้าง ความลึก หรือความเร็ว`:r.load>.8?'รถทำงานเกิน 80% ของกำลัง แทบไม่มีกำลังสำรองเมื่อเจอดินแข็ง':r.load<.35?'รถใหญ่เกินงานนี้มาก ใช้เครื่องมือหน้ากว้างขึ้นจะประหยัดเวลาและน้ำมัน':`+รถ ${fm(V.hp)} แรงม้าเหมาะกับงานนี้ ใช้กำลังราว ${fm(r.load*100,0)}%`],
x:bars('กำลังจากหน้างานถึงเครื่องยนต์',[['ลากเครื่องมือ',r.pdb/.7457],['ที่เพลา PTO',r.pto/.7457],['เครื่องยนต์รวมเผื่อ',r.needHp],['รถที่มี',V.hp]],'แรงม้า')+bars('ต้นทุนทั้งแปลง',[['น้ำมัน',r.fuel],['คนขับ',r.labour]],'บาท'),
s:[['แรงฉุด (ASABE D497)',`F × (A + B·S + C·S²) × ${r.tines?r.units+' ขา':fm(r.units)+' ม.'} × ${fm(V.depth)} ซม.`,fm(r.draft,2)+' kN'],['กำลังลาก',`${fm(r.draft,2)} × ${fm(V.speed)} ÷ 3.6`,fm(r.pdb,2)+' kW'],['กำลัง PTO',`${fm(r.pdb,2)} ÷ ${r.te}`,fm(r.pto,2)+' kW'],['ความสามารถในแปลง',`${fm(V.speed)} × ${fm(V.width,2)} × ${fm(V.eff/100,2)} ÷ 10 × 6.25`,fm(r.rate,2)+' ไร่/ชม.'],['น้ำมัน',`(0.22 × ${fm(Math.min(1,r.load),2)} + 0.096) × ${fm(r.ptoRated)} kW`,fm(r.lph)+' ลิตร/ชม.'],['น้ำมันต่อไร่',`${fm(r.litres)} ลิตร ÷ ${fm(V.area)} ไร่`,fm(r.lpr,2)+' ลิตร']]}},
dryer(){const r=R,f=A.FUELS[V.fuel];return{h:Number.isFinite(r.hours)?`อบเสร็จใน ${fm(r.hours)} ชั่วโมง`:'ลมชุดนี้อบไม่แห้ง',
k:[['เวลาอบ',fm(r.hours),'ชั่วโมง'],['ค่าพลังงาน',fm(r.perT,0),'บาท/ตันสด'],['เหลือเมล็ดแห้ง',fm(r.dry/1000,2),'ตัน']],
w:[V.td>r.max?`ลมร้อนเกินราว ${r.max}°C ที่แนะนำสำหรับ${A.GRAINS[V.grain].n}${V.use==='seed'?'ทำพันธุ์ ความงอกอาจเสีย':' เมล็ดอาจแตกร้าวหรือเสียคุณภาพ'}`:'',r.dw<=0?'ลมชุดนี้พาความชื้นออกไม่ได้ ให้เพิ่มอุณหภูมิลมร้อน':'',r.emc>=V.mf?`ลมนี้อบได้แห้งสุดราว ${fm(r.emc)}% จึงไปไม่ถึงเป้า ${fm(V.mf)}% ให้เพิ่มอุณหภูมิลมร้อน`:'',r.hours>24&&Number.isFinite(r.hours)&&V.mi>20?'ใช้เวลาเกิน 24 ชั่วโมงขณะเมล็ดยังชื้น เสี่ยงขึ้นราและร้อนในกอง ควรเพิ่มปริมาณลม':''],
x:Number.isFinite(r.hours)?bars('ต้นทุนพลังงานทั้งชุด',[[f.n,r.cFuel],['ไฟพัดลม',r.cFan]],'บาท')+`<p class="note">ใช้${f.n} ${fm(r.qty,0)} ${f.u}${Number.isFinite(r.be)?` และต้องขายแห้งได้ไม่ต่ำกว่า <b>${fm(r.be,0)} บาท/ตัน</b> จึงคุ้มกว่าขายสด (ไม่รวมค่าแรงและค่าเครื่อง)`:''}</p>`:'',
s:[['น้ำที่ต้องระเหย',`${fm(V.wt*1000,0)} × (${fm(V.mi)} − ${fm(V.mf)}) ÷ (100 − ${fm(V.mf)})`,fm(r.rem,0)+' กก.'],['ลมพาน้ำออกได้',`${fm(r.w2*1000,2)} − ${fm(r.w1*1000,2)}`,fm(r.dw*1000,2)+' ก./กก.อากาศ'],['เวลาอบ',`${fm(r.rem,0)} ÷ (${fm(r.ma,2)} กก./วิ × ${fm(r.dw*1000,2)} ก. × 3.6)`,fm(r.hours)+' ชม.'],['ความร้อนที่ให้ลม',`${fm(r.ma,2)} × cp × (${fm(V.td)} − ${fm(V.ta)})`,fm(r.heat)+' kW'],['กำลังพัดลม (ประสิทธิภาพ 50%)',`${fm(V.air/60,2)} ลบ.ม./วิ × ${fm(V.sp*9.80665,0)} Pa ÷ 0.5`,fm(r.fan,2)+' kW'],['พลังงานจำเพาะ','เชื้อเพลิงทั้งหมด ÷ น้ำที่ระเหย',fm(r.sec)+' MJ/กก.น้ำ']]}}};


// คำนวณจากค่าที่ครบแล้ว ราคาที่ยังว่างเป็น NaN ผลที่ใช้ราคานั้นจึงขึ้น –
function run(k, S) {
  V = Object.fromEntries(fields(k).map(f => [f[0], S.tools[k][f[0]] ?? NaN])); if (k === 'water' && V.crop !== 'rice') V.perc = 0;
  const e = bad[k]?.(V); if (e) { R = null; return { e } } R = (A[k] || Books[k])(V); return { ...(O[k] || M.O[k])(R, V), R, V };
}
// ผลที่ส่งต่อไปหมวดอื่นได้ คืน [ป้ายปุ่ม, หมวด, ค่า]
const send = (k, c) => { const s = M.SEND[k]; if (!s) return null; const F = Object.fromEntries(fields(s[1]).map(f => [f[0], f])), v = Object.entries(s[2](c.R, c.V)).filter(([i, x]) => sel(F[i]) ? x : x > 0 && Number.isFinite(x)); return v.length ? [s[0], s[1], Object.fromEntries(v.map(([i, x]) => [i, sel(F[i]) ? x : num(F[i], x)]))] : null };
const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent };
const text = (S, c) => [T[sub].name, strip(c.h), ...c.k.filter(x => x[0]).map(x => `${x[0]}: ${x[1]} ${x[2]}`), '', ...c.w.filter(Boolean).map(x => x.replace(/^\+/, '')), '', 'ค่าที่ใช้', ...shown(sub, S).map(f => { const x = S.tools[sub][f[0]]; return `${f[1]}: ${sel(f) ? f[2].find(q => q[0] === x)[1] : x ?? 'ไม่ได้กรอก'}` }), '', 'ที่มา', ...c.s.map(x => `${x[0]}: ${x[1]} = ${x[2]}`)].map(strip).join('\n');
return { GROUPS: M.GROUPS, NOTE: M.NOTE, FARM, ZONE, send, T, KS, fields, shown, base, norm, labels, ref, req, pull, run, text, sel, months, get sub() { return sub }, set sub(k) { if (T[k] || k === '' || k === 'refs') sub = k } };
})();
