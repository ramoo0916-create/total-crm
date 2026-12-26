// محرك النظام: يعمل بنفس الكود على الخادم وفي النسخة التجريبية داخل المتصفح
import { PDFDocument } from 'pdf-lib';
import { stampPdf, pageBox } from './stamp.mjs';
import { KIND, PARTY } from './kinds.mjs';

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', B62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
export const MAX = 10 * 1024 * 1024, DAY = 864e5;
const enc = new TextEncoder();
const rnd = (n, set) => { let s = ''; const lim = 256 - 256 % set.length; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < lim && s.length < n) s += set[b % set.length]; return s; };
const toHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async u => toHex(await crypto.subtle.digest('SHA-256', typeof u === 'string' ? enc.encode(u) : u));
const kdf = async (pw, salt) => toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
class E extends Error { constructor(st, m, code) { super(m); this.st = st; this.code = code; } }
const str = (v, max, name, min = 1) => { v = String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim(); if (v.length < min) throw new E(400, `أدخل ${name}`); return v.slice(0, max); };
const device = ua => { ua = ua || ''; const o = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : ''; const b = /Edg/.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : ''; return [o, b].filter(Boolean).join(' - ') || 'غير معروف'; };
const ua = r => r.headers.get('x-ua') || r.headers.get('user-agent');
const DEF = { send: 'السلام عليكم ورحمة الله وبركاته\nنرفق لكم «{المستند}» للاطلاع والتوقيع إلكترونيًا عبر الرابط:\n{الرابط}\n\nتوتال لإدارة المرافق', remind: 'السلام عليكم ورحمة الله وبركاته\nنذكّركم بتوقيع «{المستند}»، ويمكنكم التوقيع من الجوال مباشرة عبر الرابط:\n{الرابط}\n\nتوتال لإدارة المرافق', days: 30 };
const TYPES = ['sign', 'name', 'date', 'tsign', 'stamp'];

export function createApi({ store: S, fonts, setupHash, sites, demo = false }) {
  const json = (d, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const file = (u, type = 'application/pdf') => new Response(u, { headers: { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

  // حماية من تخمين الأرقام السرية
  // كل محاولة تحجز خانة مرقّمة قبل الفحص، فلا تفلت المحاولات المتزامنة من الحد. يرجع دالة تحرّر الخانة عند النجاح
  async function take(key, max, mins) {
    const p = `rl/${key}/`, w = p + Math.floor(Date.now() / (mins * 6e4)) + '/', all = await S.list(p), old = all.filter(r => !r.key.startsWith(w)), n = all.length - old.length;
    for (const r of old) await S.del(r.key);
    if (n < max) for (let i = 0; i < max; i++) { const k = w + (n + i) % max; if (await S.add(k, 1)) return () => S.del(k); }
    throw new E(429, `محاولات كثيرة. حاول بعد ${mins} دقيقة`);
  }
  async function session() { const t = rnd(43, B62); await S.set('sess/' + await sha(t), { exp: Date.now() + 14 * DAY }); return { token: t }; }
  async function admin(req) {
    if (demo) return;
    const t = (req.headers.get('authorization') || '').slice(7), s = t && await S.get('sess/' + await sha(t));
    if (!s || s.exp < Date.now()) throw new E(401, 'سجّل الدخول أولًا', 'auth');
  }
  // n: ملاحظة العميل (طلب تعديل)
  const status = (d, v, s, n) => s ? 'signed' : d.status !== 'sent' ? d.status : d.expires < Date.now() ? 'expired' : n ? 'changes' : v ? 'viewed' : 'sent';
  const full = async id => { const [d, v, s, n] = await Promise.all(['doc/', 'view/', 'signed/', 'cnote/'].map(k => S.get(k + id))); if (!d) throw new E(404, 'المستند غير موجود'); return { ...d, viewed: v?.at || null, signed: s, note: n, state: status(d, v, s, n) }; };
  // سجل النشاط: كل حدث صف مستقل لا يُعدّل
  const log = (id, type, x = {}) => S.set(`ev/${id}/${Date.now()}-${rnd(4, B62)}`, { type, at: Date.now(), ...x });
  const edit = async (id, f) => { const raw = await S.get('doc/' + id); if (!raw) throw new E(404, 'المستند غير موجود'); await f(raw); await S.set('doc/' + id, raw); return raw; };
  const today = () => new Date(Date.now() + 108e5).toISOString().slice(2, 10).replace(/-/g, '');
  const meta = b => ({ title: str(b.title, 120, 'عنوان المستند'), client: str(b.client, 80, 'اسم من سيوقّع'), phone: String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 16), kind: Object.hasOwn(KIND, b.kind) ? b.kind : 'contract', party: Object.hasOwn(PARTY, b.party) ? b.party : 'client', batch: /^[A-Za-z0-9]{8,20}$/.test(b.batch) ? b.batch : null });

  async function byToken(tok, req, open = false) {
    const id = /^[A-Za-z0-9]{24}$/.test(tok) && await S.get('tok/' + tok); if (!id) throw new E(404, 'الرابط غير صحيح أو أُلغي');
    const d = await full(id); if (d.token !== tok || d.state === 'cancelled' || d.state === 'draft') throw new E(410, 'أُلغي هذا الرابط. تواصل مع توتال للحصول على رابط جديد');
    if (d.state === 'expired') throw new E(410, 'انتهت صلاحية الرابط. تواصل مع توتال لتجديده');
    if (d.pin && !open) {
      const pin = req.headers.get('x-pin') || ''; if (!pin) throw new E(403, 'أدخل رمز الدخول', 'pin'); const free = await take('pin/' + id, 8, 30);
      if (!same(pin, d.pin)) throw new E(403, 'الرمز غير صحيح', 'pin'); await free();
    }
    return d;
  }
  const pub = d => ({ note: d.note && { text: d.note.text, at: d.note.at }, title: d.title, client: d.client, party: d.party || 'client', ref: d.ref, state: d.state, fields: d.fields.filter(f => !['tsign', 'stamp'].includes(f.type) || !d.has || d.has.includes(f.type)), pages: d.pages, vcode: d.state === 'signed' ? d.vcode : null, signed: d.signed && { name: d.signed.name, at: d.signed.at } });

  const R = [
    ['GET', 'me', async req => { const setup = !demo && !await S.get('cfg/admin'); let auth = true; try { await admin(req); } catch { auth = false; } return json({ setup, auth, demo }); }],
    ['POST', 'setup', async (req, _, ip) => {
      await take('setup', 10, 30); const { code, password } = await req.json();
      const want = await setupHash?.(); if (!want || !same(await sha(String(code || '').trim().toUpperCase()), want)) throw new E(403, 'رمز التفعيل غير صحيح');
      if (String(password || '').length < 10) throw new E(400, 'كلمة المرور 10 خانات على الأقل');
      const salt = rnd(24, B62); if (!await S.add('cfg/admin', { salt, hash: await kdf(password, salt) })) throw new E(409, 'النظام مفعّل من قبل');
      return json(await session());
    }],
    ['POST', 'login', async (req, _, ip) => {
      const k = 'login/' + (ip || 'x'); const f1 = await take(k, 8, 15), f2 = await take('login-all', 60, 15);
      const { password } = await req.json(), a = await S.get('cfg/admin');
      if (!a || !same(await kdf(String(password || ''), a.salt), a.hash)) throw new E(403, 'كلمة المرور غير صحيحة'); await f1(); await f2();
      return json(await session());
    }],
    ['POST', 'logout', async req => { await S.del('sess/' + await sha((req.headers.get('authorization') || '').slice(7))); return json({}); }],
    ['POST', 'password', async (req, _, ip) => {
      await admin(req); const free = await take('chg', 8, 15); const { old, password } = await req.json(), a = await S.get('cfg/admin');
      if (!same(await kdf(String(old || ''), a.salt), a.hash)) throw new E(403, 'كلمة المرور الحالية غير صحيحة'); await free();
      if (String(password || '').length < 10) throw new E(400, 'كلمة المرور 10 خانات على الأقل');
      const salt = rnd(24, B62); await S.set('cfg/admin', { salt, hash: await kdf(password, salt) }); await S.delPrefix('sess/'); return json(await session());
    }],

    ['GET', 'docs', async req => {
      await admin(req); const [d, v, s, n] = await Promise.all(['doc/', 'view/', 'signed/', 'cnote/'].map(k => S.list(k)));
      const M = (a, k) => new Map(a.map(x => [x.key.slice(k), x.val])), V = M(v, 5), G = M(s, 7), N = M(n, 6);
      return json(d.map(({ val: x }) => ({ id: x.id, ref: x.ref, title: x.title, client: x.client, phone: x.phone || '', kind: x.kind || 'contract', party: x.party || 'client', batch: x.batch || null, created: x.created, sentAt: x.sentAt || null, viewedAt: V.get(x.id)?.at || null, signedAt: G.get(x.id)?.at || null, signer: G.get(x.id)?.name || null, expires: x.status === 'sent' ? x.expires : null, token: x.status === 'sent' ? x.token : null, reminders: x.reminders || 0, remindedAt: x.remindedAt || null, note: N.get(x.id) || null, state: status(x, V.get(x.id), G.get(x.id), N.get(x.id)) })).sort((a, b) => b.created - a.created));
    }],
    ['POST', 'docs', async req => {
      await admin(req); const m = meta(Object.fromEntries(new URL(req.url).searchParams));
      const u = new Uint8Array(await req.arrayBuffer()); if (u.length > MAX) throw new E(413, 'حجم الملف أكبر من 10 ميجابايت');
      if (toHex(u.slice(0, 1024)).indexOf('25504446') < 0) throw new E(400, 'الملف ليس PDF. احفظ ملف Word بصيغة PDF ثم ارفعه');
      let pages; try { pages = (await PDFDocument.load(u)).getPages().map(p => { const b = pageBox(p); return [Math.round(b.w), Math.round(b.h)]; }); } catch (e) { throw new E(400, /encrypt/i.test(e.message) ? 'الملف محمي بكلمة مرور. أزل الحماية ثم ارفعه' : 'تعذّر قراءة الملف. جرّب حفظه كـ PDF من جديد'); }
      const id = rnd(16, B62);
      const d = { id, ref: `TFM-${today()}-${rnd(4, ALPHA)}`, ...m, created: Date.now(), status: 'draft', pages, fields: [], hash: await sha(u), size: u.length };
      await S.putBin(`${id}/orig`, u); await S.set('doc/' + id, d); return json({ id });
    }],
    ['GET', 'docs/:id', async (req, [id]) => { await admin(req); const d = await full(id); return json({ ...d, events: (await S.list(`ev/${id}/`)).map(x => x.val).sort((a, b) => a.at - b.at) }); }],
    ['PUT', 'docs/:id/meta', async (req, [id]) => { await admin(req); const d = await full(id), b = await req.json(); await edit(id, r => { if ('memo' in b) r.memo = String(b.memo || '').slice(0, 1000); const m = meta({ ...r, ...b }); r.phone = m.phone; r.kind = m.kind; r.party = m.party; r.batch = m.batch; if (!d.signed) { r.title = m.title; r.client = m.client; } }); return json(await full(id)); }],
    ['POST', 'docs/:id/remind', async (req, [id]) => { await admin(req); const d = await full(id); if (!['sent', 'viewed', 'changes'].includes(d.state)) throw new E(409, 'المستند ليس بانتظار التوقيع'); await edit(id, r => { r.reminders = (r.reminders || 0) + 1; r.remindedAt = Date.now(); }); await log(id, 'remind'); return json({}); }],
    ['POST', 'docs/:id/extend', async (req, [id]) => { await admin(req); const d = await full(id); if (d.signed || d.status !== 'sent') throw new E(409, 'لا يوجد رابط لتمديده'); const days = Math.min(365, Math.max(1, +(await req.json()).days || 14)); await edit(id, r => { r.expires = Math.max(Date.now(), r.expires) + days * DAY; }); await log(id, 'extend', { days }); return json(await full(id)); }],
    ['DELETE', 'docs/:id/note', async (req, [id]) => { await admin(req); await S.del('cnote/' + id); await log(id, 'noteDone'); return json({}); }],
    // نسخة جديدة من قالب أو من مستند سابق، بنفس الملف وأماكن التوقيع
    ['POST', 'docs/from/:src', async (req, [src]) => {
      await admin(req); const t = await S.get('tpl/' + src), o = t || await S.get('doc/' + src); if (!o) throw new E(404, 'القالب غير موجود');
      const m = meta(await req.json()), u = await S.getBin(t ? `tpl-${src}/orig` : `${src}/orig`), id = rnd(16, B62);
      await S.putBin(`${id}/orig`, u); await S.set('doc/' + id, { id, ref: `TFM-${today()}-${rnd(4, ALPHA)}`, ...m, created: Date.now(), status: 'draft', pages: o.pages, fields: o.fields, hash: await sha(u), size: u.length });
      if (t) await S.set('tpl/' + src, { ...t, used: (t.used || 0) + 1, usedAt: Date.now() }); return json({ id });
    }],
    ['GET', 'templates', async req => { await admin(req); return json((await S.list('tpl/')).map(x => x.val).sort((a, b) => (b.usedAt || b.created) - (a.usedAt || a.created)).map(({ id, title, kind, party, pages, fields, created, used, usedAt }) => ({ id, title, kind, party: party || 'client', pages: pages.length, fields: fields.length, created, used: used || 0, usedAt: usedAt || null }))); }],
    ['POST', 'templates/from/:id', async (req, [did]) => { await admin(req); const d = await full(did), title = str((await req.json()).title, 120, 'اسم القالب'), id = rnd(16, B62); if (!d.fields.length) throw new E(400, 'حدّد أماكن التوقيع أولًا'); await S.putBin(`tpl-${id}/orig`, await S.getBin(`${did}/orig`)); await S.set('tpl/' + id, { id, title, kind: d.kind || 'contract', party: d.party || 'client', pages: d.pages, fields: d.fields, created: Date.now(), used: 0 }); return json({ id }); }],
    ['PUT', 'templates/:id', async (req, [id]) => { await admin(req); const t = await S.get('tpl/' + id); if (!t) throw new E(404, 'القالب غير موجود'); await S.set('tpl/' + id, { ...t, title: str((await req.json()).title, 120, 'اسم القالب') }); return json({}); }],
    ['DELETE', 'templates/:id', async (req, [id]) => { await admin(req); await S.del('tpl/' + id); await S.delBin(`tpl-${id}/`); return json({}); }],
    ['GET', 'prefs', async req => { await admin(req); const [p, a, b] = await Promise.all([S.get('cfg/prefs'), S.getBin('cfg/tsign'), S.getBin('cfg/stamp')]); return json({ ...DEF, ...p, tsign: !!a, stamp: !!b }); }],
    ['PUT', 'prefs', async req => { await admin(req); const b = await req.json(), t = (v, d) => { v = String(v || '').trim().slice(0, 800); if (v && !v.includes('{الرابط}')) throw new E(400, 'يجب أن تحتوي الرسالة على {الرابط}'); return v || d; }; const p = { send: t(b.send, DEF.send), remind: t(b.remind, DEF.remind), days: Math.min(365, Math.max(1, +b.days || 30)) }; await S.set('cfg/prefs', p); return json(p); }],
    ['PUT', 'docs/:id/fields', async (req, [id]) => { await admin(req); const d = await full(id); if (d.signed || d.status === 'sent') throw new E(409, 'المستند مرسل'); const raw = await S.get('doc/' + id); raw.fields = clean((await req.json()).fields, d.pages.length); await S.set('doc/' + id, raw); return json({}); }],
    ['POST', 'docs/:id/send', async (req, [id]) => {
      await admin(req); const d = await full(id); if (d.signed) throw new E(409, 'المستند موقّع ولا يمكن تعديله');
      const b = await req.json(), fields = clean(b.fields, d.pages.length); if (!fields.some(f => f.type === 'sign')) throw new E(400, 'حدّد مكان التوقيع أولًا');
      const pin = String(b.pin || ''); if (pin && !/^\d{4,6}$/.test(pin)) throw new E(400, 'رمز الدخول من 4 إلى 6 أرقام');
      const raw = await S.get('doc/' + id), token = rnd(24, B62), vcode = raw.vcode || rnd(12, ALPHA), days = Math.min(365, Math.max(1, +b.days || 30));
      if (raw.token) await S.del('tok/' + raw.token);
      // توقيع توتال وختمها اختياريان: إن لم يُضافا تُترك خانتهما فارغة ولا يتوقف الإرسال
      const has = [];
      for (const t of ['tsign', 'stamp']) { const u = fields.some(f => f.type === t) && await S.getBin('cfg/' + t); if (u) { await S.putBin(`${id}/${t}`, u); has.push(t); } else if (raw.token) await S.delBin(`${id}/${t}`); }
      Object.assign(raw, { has, fields, token, vcode, pin, status: 'sent', sentAt: Date.now(), remindedAt: null, expires: Date.now() + days * DAY });
      await S.set('doc/' + id, raw); await S.set('tok/' + token, id); await S.set('ver/' + vcode, id); await S.del('view/' + id); await S.del('cnote/' + id); await S.delPrefix(`rl/pin/${id}/`); await log(id, 'sent', { days, again: d.sentAt ? 1 : 0 });
      return json(await full(id));
    }],
    ['POST', 'docs/:id/cancel', async (req, [id]) => { await admin(req); const d = await full(id); if (d.signed) throw new E(409, 'المستند موقّع'); const raw = await S.get('doc/' + id); if (raw.token) await S.del('tok/' + raw.token); raw.status = 'cancelled'; raw.token = null; await S.set('doc/' + id, raw); await log(id, 'cancel'); return json(await full(id)); }],
    ['DELETE', 'docs/:id', async (req, [id]) => { await admin(req); const d = await full(id); await Promise.all([d.token && S.del('tok/' + d.token), d.vcode && S.del('ver/' + d.vcode), S.del('doc/' + id), S.del('view/' + id), S.del('signed/' + id), S.del('cnote/' + id), S.delPrefix(`ev/${id}/`), S.delBin(id + '/')]); return json({}); }],
    ['GET', 'docs/:id/file/:k', async (req, [id, k]) => { await admin(req); const d = await full(id); return file(await S.getBin(k === 'final' && d.signed ? `${id}/${d.signed.file}` : `${id}/orig`)); }],
    ['GET', 'assets/:k', async (req, [k]) => { await admin(req); const u = ['tsign', 'stamp'].includes(k) && await S.getBin('cfg/' + k); if (!u) throw new E(404, 'لا يوجد'); return file(u, 'image/png'); }],
    ['PUT', 'assets/:k', async (req, [k]) => { await admin(req); if (!['tsign', 'stamp'].includes(k)) throw new E(404, 'لا يوجد'); const u = new Uint8Array(await req.arrayBuffer()); png(u); await S.putBin('cfg/' + k, u); return json({}); }],
    ['DELETE', 'assets/:k', async (req, [k]) => { await admin(req); if (['tsign', 'stamp'].includes(k)) await S.delBin('cfg/' + k); return json({}); }],

    ['GET', 's/:t', async (req, [t], ip) => { const d = await byToken(t, req); if (!d.signed) await S.add('view/' + d.id, { at: Date.now(), ip, ua: device(ua(req)) }), await S.add(`ev/${d.id}/open-${Math.floor(Date.now() / 18e5)}`, { type: 'open', at: Date.now(), device: device(ua(req)) }); return json(pub(d)); }],
    ['POST', 's/:t/note', async (req, [t]) => { const d = await byToken(t, req); if (d.signed) throw new E(409, 'المستند موقّع'); const text = str((await req.json()).text, 600, 'ملاحظتك', 3); await take('note/' + d.id, 5, 60); await S.set('cnote/' + d.id, { text, at: Date.now() }); await log(d.id, 'note', { text }); return json(pub(await full(d.id))); }],
    ['GET', 's/:t/file/:k', async (req, [t, k]) => {
      const d = await byToken(t, req);
      if (k === 'tsign' || k === 'stamp') { const u = await S.getBin(`${d.id}/${k}`); if (!u) throw new E(404, 'لا يوجد'); return file(u, 'image/png'); }
      return file(await S.getBin(d.signed ? `${d.id}/${d.signed.file}` : `${d.id}/orig`));
    }],
    ['POST', 's/:t/sign', async (req, [t], ip) => {
      const d = await byToken(t, req); if (d.signed) throw new E(409, 'تم توقيع هذا المستند من قبل');
      const b = await req.json(), name = str(b.name, 80, 'اسمك الكامل', 3); if (b.consent !== true) throw new E(400, 'يلزم الإقرار بالموافقة على المستند');
      let p; try { p = b64(String(b.png)); } catch { throw new E(400, 'التوقيع غير صالح'); } png(p);
      const [orig, tsign, stamp, F] = await Promise.all([S.getBin(d.id + '/orig'), S.getBin(d.id + '/tsign'), S.getBin(d.id + '/stamp'), fonts()]);
      if (await sha(orig) !== d.hash) throw new E(500, 'تغيّر الملف الأصلي. تواصل مع توتال');
      const url = String(sites ? sites.find(x => x === b.base) || sites[0] : b.base || '').replace(/#.*$/, '') + '#v-' + d.vcode, at = Date.now();
      if (!/^https?:\/\/[^\s#]{4,200}#v-/.test(url)) throw new E(400, 'رابط غير صالح');
      let out; try { out = await stampPdf({ orig, fonts: F, doc: d, png: p, tsign, stamp, url, origHash: d.hash, signer: { name, at, ip, device: device(ua(req)), viewed: d.viewed } }); } catch (e) { console.error(e); throw new E(500, 'تعذّر إدراج التوقيع. أعد المحاولة'); }
      const f = 'final-' + rnd(8, B62); await S.putBin(`${d.id}/${f}`, out);
      if (!await S.add('signed/' + d.id, { name, at, ip, device: device(ua(req)), file: f, hash: await sha(out), url })) { await S.delBin(`${d.id}/${f}`); throw new E(409, 'تم توقيع هذا المستند من قبل'); }
      return json(pub(await full(d.id)));
    }],
    ['GET', 'v/:c', async (req, [c]) => {
      c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); const id = c.length === 12 && await S.get('ver/' + c), d = id && await full(id).catch(() => null);
      if (!d || !d.signed) throw new E(404, 'لا يوجد مستند موقّع بهذا الرمز');
      return json({ title: d.title, client: d.client, party: d.party || 'client', ref: d.ref, name: d.signed.name, at: d.signed.at, hash: d.signed.hash, vcode: d.vcode });
    }],
  ].map(([m, p, f]) => [m, new RegExp('^' + p.replace(/:\w+/g, '([A-Za-z0-9-]+)') + '$'), f]);

  function png(u) { if (u.length > 1.5e6 || toHex(u.slice(0, 8)) !== '89504e470d0a1a0a') throw new E(400, 'صورة التوقيع غير صالحة'); const w = (u[16] << 24 | u[17] << 16 | u[18] << 8 | u[19]) >>> 0, h = (u[20] << 24 | u[21] << 16 | u[22] << 8 | u[23]) >>> 0; if (!w || !h || w > 2400 || h > 2400) throw new E(400, 'أبعاد صورة التوقيع غير صالحة'); }
  function clean(a, n) { const k = v => Math.min(1, Math.max(0, +v || 0)); return (Array.isArray(a) ? a : []).slice(0, 200).filter(f => TYPES.includes(f.type) && f.p >= 0 && f.p < n).map(f => { const w = Math.max(.03, k(f.w)), h = Math.max(.01, k(f.h)); return { type: f.type, p: f.p | 0, w, h, x: Math.min(1 - w, k(f.x)), y: Math.min(1 - h, k(f.y)) }; }); }

  // path: ما بعد /api/
  return async function handle(req, path, ip = '') {
    try {
      let known = false;
      for (const [m, re, f] of R) { const x = re.exec(path); if (x) { known = true; if (m === req.method) return await f(req, x.slice(1), ip); } }
      throw new E(known ? 405 : 404, 'غير موجود');
    } catch (e) {
      if (!(e instanceof E)) console.error(e);
      return json({ error: e instanceof E ? e.message : 'حدث خطأ غير متوقع. أعد المحاولة', code: e.code }, e.st || 500);
    }
  };
}
