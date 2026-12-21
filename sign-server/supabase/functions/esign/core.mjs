// محرك النظام: يعمل بنفس الكود على الخادم وفي النسخة التجريبية داخل المتصفح
import { PDFDocument } from 'pdf-lib';
import { stampPdf, pageBox } from './stamp.mjs';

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
const TYPES = ['sign', 'name', 'date', 'tsign', 'stamp'];

export function createApi({ store: S, fonts, setupHash, siteUrl, demo = false }) {
  const json = (d, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const file = (u, type = 'application/pdf') => new Response(u, { headers: { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

  // حماية من تخمين الأرقام السرية
  async function guard(key, max, mins) { const r = await S.get('rl/' + key); if (r && r.n >= max && Date.now() < r.t + mins * 6e4) throw new E(429, `محاولات كثيرة. حاول بعد ${mins} دقيقة`); }
  async function miss(key, mins) { const r = await S.get('rl/' + key), old = !r || Date.now() > r.t + mins * 6e4; await S.set('rl/' + key, { n: old ? 1 : r.n + 1, t: Date.now() }); }
  async function session() { const t = rnd(43, B62); await S.set('sess/' + await sha(t), { exp: Date.now() + 14 * DAY }); return { token: t }; }
  async function admin(req) {
    if (demo) return;
    const t = (req.headers.get('authorization') || '').slice(7), s = t && await S.get('sess/' + await sha(t));
    if (!s || s.exp < Date.now()) throw new E(401, 'سجّل الدخول أولًا', 'auth');
  }
  const status = (d, v, s) => s ? 'signed' : d.status === 'sent' ? (d.expires < Date.now() ? 'expired' : v ? 'viewed' : 'sent') : d.status;
  const full = async id => { const [d, v, s] = await Promise.all([S.get('doc/' + id), S.get('view/' + id), S.get('signed/' + id)]); if (!d) throw new E(404, 'المستند غير موجود'); return { ...d, viewed: v?.at || null, signed: s, state: status(d, v, s) }; };

  async function byToken(tok, req, open = false) {
    const id = /^[A-Za-z0-9]{24}$/.test(tok) && await S.get('tok/' + tok); if (!id) throw new E(404, 'الرابط غير صحيح أو أُلغي');
    const d = await full(id); if (d.token !== tok || d.state === 'cancelled' || d.state === 'draft') throw new E(410, 'أُلغي هذا الرابط. تواصل مع توتال للحصول على رابط جديد');
    if (d.state === 'expired') throw new E(410, 'انتهت صلاحية الرابط. تواصل مع توتال لتجديده');
    if (d.pin && !open) {
      const pin = req.headers.get('x-pin') || ''; await guard('pin/' + id, 8, 30);
      if (!same(pin, d.pin)) { if (pin) await miss('pin/' + id, 30); throw new E(403, pin ? 'الرمز غير صحيح' : 'أدخل رمز الدخول', 'pin'); }
    }
    return d;
  }
  const pub = d => ({ title: d.title, client: d.client, ref: d.ref, state: d.state, fields: d.fields, pages: d.pages, vcode: d.state === 'signed' ? d.vcode : null, signed: d.signed && { name: d.signed.name, at: d.signed.at } });

  const R = [
    ['GET', 'me', async req => { const setup = !demo && !await S.get('cfg/admin'); let auth = true; try { await admin(req); } catch { auth = false; } return json({ setup, auth, demo }); }],
    ['POST', 'setup', async (req, _, ip) => {
      await guard('setup', 10, 30); const { code, password } = await req.json();
      const want = await setupHash?.(); if (!want || !same(await sha(String(code || '').trim().toUpperCase()), want)) { await miss('setup', 30); throw new E(403, 'رمز التفعيل غير صحيح'); }
      if (String(password || '').length < 10) throw new E(400, 'كلمة المرور 10 خانات على الأقل');
      const salt = rnd(24, B62); if (!await S.add('cfg/admin', { salt, hash: await kdf(password, salt) })) throw new E(409, 'النظام مفعّل من قبل');
      return json(await session());
    }],
    ['POST', 'login', async (req, _, ip) => {
      const k = 'login/' + (ip || 'x'); await guard(k, 8, 15); await guard('login', 60, 15);
      const { password } = await req.json(), a = await S.get('cfg/admin');
      if (!a || !same(await kdf(String(password || ''), a.salt), a.hash)) { await miss(k, 15); await miss('login', 15); throw new E(403, 'كلمة المرور غير صحيحة'); }
      return json(await session());
    }],
    ['POST', 'logout', async req => { await S.del('sess/' + await sha((req.headers.get('authorization') || '').slice(7))); return json({}); }],
    ['POST', 'password', async (req, _, ip) => {
      await admin(req); await guard('chg', 8, 15); const { old, password } = await req.json(), a = await S.get('cfg/admin');
      if (!same(await kdf(String(old || ''), a.salt), a.hash)) { await miss('chg', 15); throw new E(403, 'كلمة المرور الحالية غير صحيحة'); }
      if (String(password || '').length < 10) throw new E(400, 'كلمة المرور 10 خانات على الأقل');
      const salt = rnd(24, B62); await S.set('cfg/admin', { salt, hash: await kdf(password, salt) }); await S.delPrefix('sess/'); return json(await session());
    }],

    ['GET', 'docs', async req => {
      await admin(req); const [d, v, s] = await Promise.all([S.list('doc/'), S.list('view/'), S.list('signed/')]);
      const V = new Set(v.map(x => x.key.slice(5))), G = new Map(s.map(x => [x.key.slice(7), x.val.at]));
      return json(d.map(({ val: x }) => ({ id: x.id, ref: x.ref, title: x.title, client: x.client, created: x.created, sentAt: x.sentAt, signedAt: G.get(x.id) || null, state: status(x, V.has(x.id), G.has(x.id)) })).sort((a, b) => b.created - a.created));
    }],
    ['POST', 'docs', async req => {
      await admin(req); const q = new URL(req.url).searchParams, title = str(q.get('title'), 120, 'عنوان المستند'), client = str(q.get('client'), 80, 'اسم العميل'), phone = String(q.get('phone') || '').replace(/[^\d+]/g, '').slice(0, 16);
      const u = new Uint8Array(await req.arrayBuffer()); if (u.length > MAX) throw new E(413, 'حجم الملف أكبر من 10 ميجابايت');
      if (toHex(u.slice(0, 1024)).indexOf('25504446') < 0) throw new E(400, 'الملف ليس PDF. احفظ ملف Word بصيغة PDF ثم ارفعه');
      let pages; try { pages = (await PDFDocument.load(u)).getPages().map(p => { const b = pageBox(p); return [Math.round(b.w), Math.round(b.h)]; }); } catch (e) { throw new E(400, /encrypt/i.test(e.message) ? 'الملف محمي بكلمة مرور. أزل الحماية ثم ارفعه' : 'تعذّر قراءة الملف. جرّب حفظه كـ PDF من جديد'); }
      const id = rnd(16, B62), day = new Date(Date.now() + 108e5).toISOString().slice(2, 10).replace(/-/g, '');
      const d = { id, ref: `TFM-${day}-${rnd(4, ALPHA)}`, title, client, phone, created: Date.now(), status: 'draft', pages, fields: [], hash: await sha(u), size: u.length };
      await S.putBin(`${id}/orig`, u); await S.set('doc/' + id, d); return json({ id });
    }],
    ['GET', 'docs/:id', async (req, [id]) => { await admin(req); return json(await full(id)); }],
    ['PUT', 'docs/:id/fields', async (req, [id]) => { await admin(req); const d = await full(id); if (d.signed || d.status === 'sent') throw new E(409, 'المستند مرسل'); const raw = await S.get('doc/' + id); raw.fields = clean((await req.json()).fields, d.pages.length); await S.set('doc/' + id, raw); return json({}); }],
    ['POST', 'docs/:id/send', async (req, [id]) => {
      await admin(req); const d = await full(id); if (d.signed) throw new E(409, 'المستند موقّع ولا يمكن تعديله');
      const b = await req.json(), fields = clean(b.fields, d.pages.length); if (!fields.some(f => f.type === 'sign')) throw new E(400, 'حدّد مكان توقيع العميل أولًا');
      for (const [t, n] of [['tsign', 'توقيع توتال'], ['stamp', 'ختم توتال']]) if (fields.some(f => f.type === t) && !await S.getBin('cfg/' + t)) throw new E(400, `أضف ${n} من الإعدادات أولًا`);
      const pin = String(b.pin || ''); if (pin && !/^\d{4,6}$/.test(pin)) throw new E(400, 'رمز الدخول من 4 إلى 6 أرقام');
      const raw = await S.get('doc/' + id), token = rnd(24, B62), vcode = raw.vcode || rnd(12, ALPHA), days = Math.min(365, Math.max(1, +b.days || 30));
      if (raw.token) await S.del('tok/' + raw.token);
      for (const t of ['tsign', 'stamp']) if (fields.some(f => f.type === t)) await S.putBin(`${id}/${t}`, await S.getBin('cfg/' + t));
      Object.assign(raw, { fields, token, vcode, pin, status: 'sent', sentAt: Date.now(), expires: Date.now() + days * DAY });
      await S.set('doc/' + id, raw); await S.set('tok/' + token, id); await S.set('ver/' + vcode, id); await S.del('view/' + id); await S.del('rl/pin/' + id);
      return json(await full(id));
    }],
    ['POST', 'docs/:id/cancel', async (req, [id]) => { await admin(req); const d = await full(id); if (d.signed) throw new E(409, 'المستند موقّع'); const raw = await S.get('doc/' + id); if (raw.token) await S.del('tok/' + raw.token); raw.status = 'cancelled'; raw.token = null; await S.set('doc/' + id, raw); return json(await full(id)); }],
    ['DELETE', 'docs/:id', async (req, [id]) => { await admin(req); const d = await full(id); await Promise.all([d.token && S.del('tok/' + d.token), d.vcode && S.del('ver/' + d.vcode), S.del('doc/' + id), S.del('view/' + id), S.del('signed/' + id), S.delBin(id + '/')]); return json({}); }],
    ['GET', 'docs/:id/file/:k', async (req, [id, k]) => { await admin(req); const d = await full(id); return file(await S.getBin(k === 'final' && d.signed ? `${id}/${d.signed.file}` : `${id}/orig`)); }],
    ['GET', 'assets/:k', async (req, [k]) => { await admin(req); const u = ['tsign', 'stamp'].includes(k) && await S.getBin('cfg/' + k); if (!u) throw new E(404, 'لا يوجد'); return file(u, 'image/png'); }],
    ['PUT', 'assets/:k', async (req, [k]) => { await admin(req); if (!['tsign', 'stamp'].includes(k)) throw new E(404, 'لا يوجد'); const u = new Uint8Array(await req.arrayBuffer()); png(u); await S.putBin('cfg/' + k, u); return json({}); }],
    ['DELETE', 'assets/:k', async (req, [k]) => { await admin(req); if (['tsign', 'stamp'].includes(k)) await S.delBin('cfg/' + k); return json({}); }],

    ['GET', 's/:t', async (req, [t], ip) => { const d = await byToken(t, req); if (!d.signed) await S.add('view/' + d.id, { at: Date.now(), ip, ua: device(ua(req)) }); return json(pub(d)); }],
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
      const url = String(siteUrl || b.base || '').replace(/#.*$/, '') + '#v-' + d.vcode, at = Date.now();
      if (!/^https?:\/\/[^\s#]{4,200}#v-/.test(url)) throw new E(400, 'رابط غير صالح');
      let out; try { out = await stampPdf({ orig, fonts: F, doc: d, png: p, tsign, stamp, url, origHash: d.hash, signer: { name, at, ip, device: device(ua(req)), viewed: d.viewed } }); } catch (e) { console.error(e); throw new E(500, 'تعذّر إدراج التوقيع. أعد المحاولة'); }
      const f = 'final-' + rnd(8, B62); await S.putBin(`${d.id}/${f}`, out);
      if (!await S.add('signed/' + d.id, { name, at, ip, device: device(ua(req)), file: f, hash: await sha(out), url })) { await S.delBin(`${d.id}/${f}`); throw new E(409, 'تم توقيع هذا المستند من قبل'); }
      return json(pub(await full(d.id)));
    }],
    ['GET', 'v/:c', async (req, [c]) => {
      c = c.toUpperCase().replace(/[^A-Z0-9]/g, ''); const id = c.length === 12 && await S.get('ver/' + c), d = id && await full(id).catch(() => null);
      if (!d || !d.signed) throw new E(404, 'لا يوجد مستند موقّع بهذا الرمز');
      return json({ title: d.title, client: d.client, ref: d.ref, name: d.signed.name, at: d.signed.at, hash: d.signed.hash, vcode: d.vcode });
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
