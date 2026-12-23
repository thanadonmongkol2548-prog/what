// บัญชีผู้ใช้และการบันทึกโครงการลง Supabase
{
const $ = i => document.getElementById(i), A = window.FarmApp, LK = 'agri-cloud', sb = supabase.createClient(FARM_CONFIG.url, FARM_CONFIG.key), T = sb.from.bind(sb, 'projects');
// L = โครงการบนคลาวด์ที่เปิดอยู่ { id, uid, version (0 = ยังไม่ได้สร้าง), dirty, bg (ภาพยังไม่อัปโหลด) }
let user = null, L = null, timer, chain = Promise.resolve(), busy = 0, err = '', stopped = false, view = 'login';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const keep = () => { try { L ? localStorage.setItem(LK, JSON.stringify(L)) : localStorage.removeItem(LK) } catch { } };
const fresh = () => ({ id: crypto.randomUUID(), uid: user.id, version: 0, dirty: true, bg: true });
const TH = [[/invalid login/i, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'], [/not confirmed/i, 'ยังไม่ได้ยืนยันอีเมล เปิดลิงก์ในอีเมลที่ส่งไปก่อน'], [/already registered/i, 'อีเมลนี้มีบัญชีแล้ว ลองเข้าสู่ระบบ'], [/rate limit|too many|security purposes/i, 'ส่งคำขอถี่เกินไป รอสักครู่แล้วลองใหม่'], [/password/i, 'รหัสผ่านไม่ผ่านเงื่อนไข ใช้อย่างน้อย 8 ตัวและไม่ซ้ำรหัสเดิม'], [/fetch|network/i, 'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'], [/jwt|permission|401/i, 'หมดเวลาเข้าสู่ระบบ ออกแล้วเข้าใหม่']];
const th = e => (TH.find(([r]) => r.test(e?.message || '')) || [0, 'ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง'])[1];
function status() {
  const s = !user ? ['', 'เข้าสู่ระบบเพื่อบันทึก'] : stopped ? ['bad', 'มีการแก้จากเครื่องอื่น'] : err ? ['bad', 'บันทึกไม่สำเร็จ กดเพื่อลองใหม่'] : !L ? ['', 'ยังไม่ได้บันทึกขึ้นบัญชี'] : busy || L.dirty ? ['', 'กำลังบันทึก…'] : ['ok', 'บันทึกแล้ว'];
  $('cst').dataset.s = s[0]; $('cst').textContent = s[1];
}
const b64 = async u => { const s = atob(u.split(',')[1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: 'image/jpeg' }) };
const toURL = b => new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(b) });
const path = l => `${l.uid}/${l.id}.jpg`;
// บันทึกทีละครั้งตามลำดับ
function save(force) {
  clearTimeout(timer); if (!L || !user || (stopped && !force)) return chain; const l = L, snap = A.get(), bg = l.bg; if (!l.dirty) return chain; l.dirty = false; l.bg = false; busy++; status();
  return chain = chain.then(async () => {
    try {
      if (bg && snap.bg) { const { error } = await sb.storage.from('backgrounds').upload(path(l), await b64(snap.bg), { upsert: true, contentType: 'image/jpeg', cacheControl: '0' }); if (error) throw error }
      const row = { name: snap.data.name || 'ไม่มีชื่อ', data: snap.data };
      if (!l.version) { const { error } = await T().insert({ id: l.id, ...row }); if (error && error.code !== '23505') throw error; l.version = 1; if (error) await write(l, row) } else await write(l, row);
      err = '';
    } catch (e) { l.dirty = true; l.bg ||= bg; if (e.conflict) { if (l === L) { stopped = true; open('conflict') } } else { err = th(e); if (l === L) timer = setTimeout(save, 15000); else { err = ''; A.say('บันทึกโครงการก่อนหน้าไม่สำเร็จ กด "เลิกทำ" เพื่อเอางานกลับมา') } } }
    busy--; if (l === L) keep(); status();
  });
}
async function write(l, row) {
  const { data, error } = await T().update(row).eq('id', l.id).eq('version', l.version).select('version'); if (error) throw error;
  if (!data.length) throw Object.assign(Error('conflict'), { conflict: true }); l.version = data[0].version;
}
async function pull(id) {
  const { data, error } = await T().select('id,version,data').eq('id', id).maybeSingle(); if (error) throw error; if (!data) return null; let bg = null;
  if (data.data.bg) { const r = await sb.storage.from('backgrounds').download(`${user.id}/${id}.jpg`); if (r.data) bg = await toURL(r.data); else A.say('โหลดภาพพื้นหลังไม่ได้ ผังยังใช้ได้ตามปกติ') }
  return { ...data, bg };
}
async function use(id) {
  const p = await pull(id); if (!p) { A.say('ไม่พบโครงการนี้แล้ว'); return false } stopped = false; err = ''; clearTimeout(timer); L = { id, uid: user.id, version: p.version, dirty: false, bg: false }; A.load(p.data, p.bg); keep(); status(); return true;
}
window.Cloud = {
  changed() { if (!L) return status(); L.dirty = true; keep(); status(); clearTimeout(timer); timer = setTimeout(save, 1200) },
  bgChanged() { if (L) { L.bg = true; this.changed() } },
  detach() { if (!user) return; if (L?.dirty) save(); L = fresh(); stopped = false; keep() }
};
/* ---------- กล่องบัญชี ---------- */
const F = (id, l, type, ac) => `<label for="${id}">${l}<input id="${id}" type="${type}" autocomplete="${ac}" required${type === 'password' ? ' minlength="8"' : ''}></label>`;
const V = {
  login: ['เข้าสู่ระบบ', () => `<form data-f="login">${F('em', 'อีเมล', 'email', 'username')}${F('ps', 'รหัสผ่าน', 'password', 'current-password')}<button class="pri">เข้าสู่ระบบ</button></form><div class="row" style="margin-top:12px"><button data-v="signup">สมัครบัญชีใหม่</button><button data-v="forgot">ลืมรหัสผ่าน</button></div><p class="note">ไม่เข้าสู่ระบบก็ใช้งานได้ งานจะเก็บในเบราว์เซอร์เครื่องนี้เท่านั้น</p>`],
  signup: ['สมัครบัญชี', () => `<form data-f="signup">${F('em', 'อีเมล', 'email', 'username')}${F('ps', 'รหัสผ่าน (อย่างน้อย 8 ตัว)', 'password', 'new-password')}<button class="pri">สมัครบัญชี</button></form><div class="row" style="margin-top:12px"><button data-v="login">มีบัญชีแล้ว</button></div>`],
  forgot: ['ตั้งรหัสผ่านใหม่', () => `<form data-f="forgot">${F('em', 'อีเมล', 'email', 'username')}<button class="pri">ส่งลิงก์ตั้งรหัสผ่าน</button></form><div class="row" style="margin-top:12px"><button data-v="login">กลับ</button></div>`],
  newpw: ['ตั้งรหัสผ่านใหม่', () => `<form data-f="newpw">${F('ps', 'รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)', 'password', 'new-password')}<button class="pri">บันทึกรหัสผ่าน</button></form>`],
  conflict: ['โครงการนี้ถูกแก้จากเครื่องอื่น', () => `<p>เลือกว่าจะเก็บฉบับไหน อีกฉบับจะไม่หายถ้าเลือก "เก็บทั้งสองฉบับ"</p><form><button type="button" class="pri" data-c="both">เก็บทั้งสองฉบับ</button><button type="button" data-c="theirs">ใช้ฉบับบนคลาวด์</button><button type="button" data-c="mine">ใช้ฉบับเครื่องนี้ทับ</button></form>`],
  list: ['โครงการของฉัน', () => `<p class="note">${esc(user.email)}</p>${L ? '' : '<div class="row" style="margin-top:12px"><button class="pri" data-c="up">บันทึกงานที่เปิดอยู่ขึ้นบัญชี</button></div>'}<ul class="pl" id="pl"><li>กำลังโหลด…</li></ul><div class="row"><button data-c="new">โครงการใหม่</button><button data-c="out">ออกจากระบบ</button></div>`]
};
const note = (e, k = '') => { $('de').hidden = !e; $('de').textContent = e; $('dk').hidden = !k; $('dk').textContent = k };
function open(v) { view = v; $('dt').textContent = V[v][0]; $('db').innerHTML = V[v][1](); note(''); if (!$('dlg').open) $('dlg').showModal(); if (v === 'list') list() }
async function list() {
  const { data, error } = await T().select('id,name,updated_at').order('updated_at', { ascending: false }).limit(200), ul = $('pl'); if (!ul) return; if (error) { ul.innerHTML = ''; return note(th(error)) }
  ul.innerHTML = data.map(p => `<li><button class="o" data-o="${p.id}"${p.id === L?.id ? ' aria-current="true"' : ''}>${esc(p.name)}<small>แก้ล่าสุด ${new Date(p.updated_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</small></button><button data-d="${p.id}" aria-label="ลบ ${esc(p.name)}">ลบ</button></li>`).join('') || '<li>ยังไม่มีโครงการในบัญชี</li>';
}
const flush = async () => { if (L?.dirty) await save(); await chain; return !L?.dirty };
const act = {
  async up() { L = fresh(); stopped = false; await save(); if (err) note(err); else open('list') },
  async new() { $('dlg').close(); $('fresh').click() },
  async out() {
    if (L && !await flush()) return note('ยังบันทึกงานล่าสุดไม่สำเร็จ จึงยังไม่ออกจากระบบ ลองใหม่หรือกดบันทึกไฟล์ไว้ก่อน');
    const had = L; const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) return note(th(error)); if (had) A.reset(); $('dlg').close(); A.say('ออกจากระบบแล้ว');
  },
  async theirs() { if (await use(L.id)) $('dlg').close(); else act.both() },
  async mine() { const { data, error } = await T().select('version').eq('id', L.id).maybeSingle(); if (error) return note(th(error)); L.version = data ? data.version : 0; L.dirty = L.bg = true; stopped = false; await save(true); if (err) note(err); else if (!stopped) $('dlg').close() },
  async both() { L = fresh(); stopped = false; await save(); if (err) note(err); else { $('dlg').close(); A.say('เก็บฉบับเครื่องนี้เป็นโครงการใหม่แล้ว') } }
};
const back = () => location.origin + location.pathname;
const sub = {
  async login(e, p) { const { data, error } = await sb.auth.signInWithPassword({ email: e, password: p }); if (error) throw error; await enter(data.user); if (!stopped) open('list') },
  async signup(e, p) { const { data, error } = await sb.auth.signUp({ email: e, password: p, options: { emailRedirectTo: back() } }); if (error) throw error; if (data.session) { await enter(data.user); open('list') } else { open('login'); note('', 'ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์นั้นก่อนเข้าสู่ระบบ') } },
  async forgot(e) { const { error } = await sb.auth.resetPasswordForEmail(e, { redirectTo: back() }); if (error) throw error; open('login'); note('', 'ถ้ามีบัญชีนี้ จะได้รับลิงก์ตั้งรหัสผ่านทางอีเมล') },
  async newpw(_, p) { const { error } = await sb.auth.updateUser({ password: p }); if (error) throw error; open('list'); note('', 'เปลี่ยนรหัสผ่านแล้ว') }
};
const lock = async (el, fn) => { const b = [...$('dlg').querySelectorAll('button')]; b.forEach(x => x.disabled = true); note(''); try { await fn() } catch (e) { note(th(e)) } b.forEach(x => x.disabled = false) };
$('dlg').addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.f; if (f) lock(e, () => sub[f]($('em')?.value.trim(), $('ps')?.value)) });
$('dlg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (b.id === 'dx') $('dlg').close(); else if (d.v) open(d.v); else if (d.c) lock(b, act[d.c]);
  else if (d.o && stopped) open('conflict');
  else if (d.o) lock(b, async () => { if (L && !await flush()) return note('ยังบันทึกงานที่เปิดอยู่ไม่สำเร็จ ลองใหม่ก่อนเปลี่ยนโครงการ'); if (await use(d.o)) $('dlg').close() });
  else if (d.d) { if (!d.sure) { d.sure = 1; b.textContent = 'ยืนยันลบ'; return } lock(b, async () => { if (d.d === L?.id) { clearTimeout(timer); await chain } const { error } = await T().delete().eq('id', d.d); if (error) throw error; await sb.storage.from('backgrounds').remove([`${user.id}/${d.d}.jpg`]); if (d.d === L?.id) { L = null; stopped = false; err = ''; keep(); status() } open('list') }) }
});
$('acct').onclick = () => open(user ? 'list' : 'login');
$('cst').onclick = () => { if (!user) open('login'); else if (stopped) open('conflict'); else if (err && L) save(); else open('list') };
addEventListener('beforeunload', e => { if (L && (L.dirty || busy)) e.preventDefault() });
addEventListener('online', () => L?.dirty && save());
/* ---------- เริ่ม ---------- */
async function enter(u) {
  if (u?.id === user?.id) return; user = u; err = ''; stopped = false; clearTimeout(timer); L = null; if (!u) { keep(); return status() }
  let l = null; try { l = JSON.parse(localStorage.getItem(LK)) } catch { } if (l && l.uid === u.id && l.id) L = l; else keep(); status(); if (!L) return;
  if (!L.version) return save();
  try {
    const { data, error } = await T().select('version').eq('id', L.id).maybeSingle(); if (error) throw error;
    if (!data) { L = null; keep(); A.say('โครงการนี้ถูกลบจากบัญชีแล้ว งานยังอยู่ในเครื่องนี้') } else if (data.version === L.version) save(); else if (L.dirty) { stopped = true; open('conflict') } else await use(L.id);
  } catch (e) { err = th(e) } status();
}
// ห้ามเรียก Supabase ตรง ๆ ใน callback นี้ จึงเลื่อนออกไปหนึ่งจังหวะ
sb.auth.onAuthStateChange((ev, s) => setTimeout(async () => { await enter(s?.user ?? null); if (ev === 'PASSWORD_RECOVERY') open('newpw') }));
status();
}
