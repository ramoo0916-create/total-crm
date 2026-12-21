const CFG = window.ESIGN || {}, DEMO = !CFG.api, $ = s => document.querySelector(s), app = $('#app');
const base = () => CFG.base || location.href.replace(/#.*$/, '');

/* ---------- أدوات ---------- */
const I = { plus: 'M12 5v14M5 12h14', gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2ZM8 19.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z', x: 'M6 6l12 12M18 6 6 18', check: 'm5 12.5 4.6 4.6L19 7.5', file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5', back: 'm9 5 7 7-7 7', copy: 'M9 9h10v11H9zM15 9V4H5v11h4', down: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14', pen: 'M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4', shield: 'M12 3 5 6v5.5c0 4.3 2.9 7.6 7 9.5 4.1-1.9 7-5.2 7-9.5V6l-7-3Zm-3.2 9 2.4 2.4 4.2-4.6', share: 'M12 15V4m-4 3.5L12 4l4 3.5M6 12v7h12v-7', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z', erase: 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13' };
const svg = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n]); s.append(p); return s; };
// كل النصوص تُضاف كنص عادي لا كـ HTML
function h(tag, a, ...kids) {
  const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' ');
  for (const [k, v] of Object.entries(a || {})) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k); return e;
}
const btn = (label, onclick, cls = '', ic) => h('button.btn' + (cls && '.' + cls), { type: 'button', onclick }, ic && svg(ic), label);
const icon = (n, label, onclick, cls = '') => h('button.icon' + cls, { type: 'button', onclick, 'aria-label': label, title: label }, svg(n));
let tt; const toast = m => { const t = $('#toast'); (document.querySelector('dialog[open]:last-of-type') || document.body).append(t); t.textContent = m; void t.offsetWidth; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
const show = (...n) => { app.replaceChildren(...n.filter(Boolean)); scrollTo(0, 0); };
const when = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t);
const day = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long' }).format(t);
async function busy(b, f) { if (b.disabled) return; const k = [...b.childNodes]; b.disabled = true; b.replaceChildren(h('span.spin')); try { return await f(); } finally { b.disabled = false; b.replaceChildren(...k); } }
function sheet(title, ...body) { const d = h('dialog', { 'aria-label': title }, h('.sheet', {}, h('header', {}, h('h2', {}, title), icon('x', 'إغلاق', () => d.close())), ...body)); d.addEventListener('close', () => { if (d.contains($('#toast'))) document.body.append($('#toast')); d.remove(); }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); return d; }
function ask(title, msg, yes, red) { return new Promise(r => { let v = false; const d = sheet(title, h('p', {}, msg), h('.rowb', {}, btn(yes, () => { v = true; d.close(); }, red ? 'red' : ''), btn('رجوع', () => d.close(), 'sec'))); d.addEventListener('close', () => r(v)); }); }
const row = (k, v) => v ? h('div', {}, h('dt', {}, k), h('dd', {}, v)) : null;
const grp = c => c.replace(/(.{4})(?=.)/g, '$1-');

/* ---------- الاتصال بالخادم ---------- */
let engine; const mem = {}, ls = { get: k => { try { return localStorage.getItem('esign.' + k) ?? mem[k]; } catch { return mem[k]; } }, set: (k, v) => { mem[k] = v; try { v ? localStorage.setItem('esign.' + k, v) : localStorage.removeItem('esign.' + k); } catch { /* تخزين غير متاح */ } } };
async function api(method, path, body, { pin, raw } = {}) {
  const H = {}, t = ls.get('token'); if (t && !/^[sv]\//.test(path)) H.authorization = 'Bearer ' + t; if (pin) H['x-pin'] = pin;
  const bin = body instanceof Uint8Array; H['content-type'] = bin ? 'application/octet-stream' : 'application/json';
  const o = { method, headers: H, body: body == null ? undefined : bin ? body : JSON.stringify(body) }; let r;
  if (DEMO) { engine ||= import('./lib/engine.js').then(m => m.demo(new URL('./', document.baseURI).href)); r = await (await engine)(new Request('https://demo.local/api/' + path, { ...o, headers: { ...H, 'x-ua': navigator.userAgent } }), path.split('?')[0]); }
  else try { r = await fetch(CFG.api + '/' + path, o); } catch { throw Object.assign(new Error('تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة'), { net: true }); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error || 'حدث خطأ. أعد المحاولة'), { status: r.status, code: j.code }); }
  return raw ? new Uint8Array(await r.arrayBuffer()) : r.json();
}
async function save(bytes, name) {
  name = name.replace(/[\\/:*?"<>|#&]+/g, ' ').trim() + '.pdf';
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return toast('التنزيل غير متاح في هذا العرض'); try { await d.save({ filename: name, data: new Blob([bytes], { type: 'application/pdf' }) }); } catch { toast('لم يُحفظ الملف'); } return; }
  const u = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
}
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('تم النسخ'); } catch { const i = h('input', { type: 'text', value: t }); (document.querySelector('dialog[open]') || document.body).append(i); i.select(); document.execCommand('copy'); i.remove(); toast('تم النسخ'); } };

/* ---------- عرض PDF ---------- */
let pdfjs; const getPdf = async () => { if (!pdfjs) { pdfjs = await import('./lib/pdf.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.js', document.baseURI).href; } return pdfjs; };
async function viewer(box, bytes) {
  const L = await getPdf(), dir = new URL('./lib/', document.baseURI).href;
  const pdf = await L.getDocument({ data: bytes.slice(), isEvalSupported: false, disableFontFace: true, ...(DEMO ? {} : { cMapUrl: dir + 'cmaps/', cMapPacked: true, standardFontDataUrl: dir + 'standard_fonts/' }) }).promise, pages = [];
  const draw = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; const p = pages[+e.target.dataset.p]; if (p.done) return; p.done = true; const k = Math.min(p.el.clientWidth * Math.min(devicePixelRatio || 1, 2.5), 2200) / p.vp.width, v = p.page.getViewport({ scale: k }), c = h('canvas', { width: Math.ceil(v.width), height: Math.ceil(v.height) }); p.el.prepend(c); await p.page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.catch(() => { p.done = false; c.remove(); }); }), { rootMargin: '700px' });
  for (let i = 0; i < pdf.numPages; i++) { const page = await pdf.getPage(i + 1), vp = page.getViewport({ scale: 1 }), el = h('.pg', { style: `aspect-ratio:${vp.width}/${vp.height}`, 'data-p': String(i), 'aria-label': `صفحة ${i + 1}` }); pages.push({ el, page, vp, done: false }); box.append(el); draw.observe(el); }
  return pages;
}
// يبحث عن كلمة «التوقيع» في المستند ويقترح مكان التوقيع بجانبها
async function detect(pages) {
  const out = [], AR = /[\u0600-\u06ff]/, plain = t => t.normalize('NFKC').replace(/[\u064b-\u0652\u0640]/g, '');
  for (const [p, { page, vp }] of pages.entries()) {
    const W = vp.width, H = vp.height, tc = await page.getTextContent().catch(() => ({ items: [] })), rows = [];
    for (const it of tc.items) {
      if (!it.str?.trim()) continue; const hh = it.height || 10, [x1, y1, x2, y2] = vp.convertToViewportRectangle([it.transform[4], it.transform[5], it.transform[4] + it.width, it.transform[5] + hh]);
      const o = { s: plain(it.str), l: Math.min(x1, x2), r: Math.max(x1, x2), t: Math.min(y1, y2), b: Math.max(y1, y2) }; let R = rows.find(r => Math.abs(r.b - o.b) < 3); if (!R) rows.push(R = { b: o.b, it: [] }); R.it.push(o);
    }
    // كثير من ملفات PDF العربية تحفظ كل حرف منفصلًا، فنجمع الحروف في كلمات وأسطر
    for (const R of rows) {
      R.it.sort((x, y) => x.l - y.l); const segs = []; let c; for (const o of R.it) { if (c && o.l - c.r < (o.b - o.t) * 1.6) { c.it.push(o); c.r = Math.max(c.r, o.r); } else segs.push(c = { it: [o], l: o.l, r: o.r }); }
      for (const g of segs) for (const rtl of [true, false]) {
        const seq = rtl ? [...g.it].reverse() : g.it; let str = ''; const own = [];
        seq.forEach((o, i) => { const q = seq[i - 1]; if (q && (rtl ? q.l - o.r : o.l - q.r) > (o.b - o.t) * .15) { str += ' '; own.push(null); } for (const ch of o.s) { str += ch; own.push(o); } });
        const m = (rtl ? /(?:^|[^\u0600-\u06ff])((?:ال)?توقيع)(?![\u0600-\u06ff])/ : /(signature|sign here)/i).exec(str); if (!m) continue;
        const words = str.replace(/[^A-Za-z\u0600-\u06ff ]+/g, ' ').replace(/ +/g, ' ').trim(); if (words.length > 26 || /تاريخ|date|لكتروني/i.test(words)) continue;
        const i0 = m.index + m[0].indexOf(m[1]), us = own.slice(i0, i0 + m[1].length).filter(Boolean); let l = Math.min(...us.map(o => o.l)), r = Math.max(...us.map(o => o.r));
        if (us.length === 1 && us[0].s.length > m[1].length + 3) { const wd = (r - l) * m[1].length / us[0].s.length; if (rtl) l = r - wd; else r = l + wd; }
        const w = Math.min(170, W * .3), hh = 62, left = rtl || g.r - r < l - g.l || r + w > W - 8; let x = left ? l - w - 8 : r + 8, y = R.b - hh * .28;
        if (x < 8 || x + w > W - 8) { x = Math.min(W - w - 8, Math.max(8, rtl ? r - w : l)); y = R.b + 5; }
        y = Math.min(H - hh - 6, Math.max(4, y)); if (out.some(o => o.p === p && Math.abs(o.x * W - x) < w * .6 && Math.abs(o.y * H - y) < hh * .7)) continue;
        out.push({ type: 'sign', p, x: x / W, y: y / H, w: w / W, h: hh / H });
      }
    }
  }
  return out;
}

/* ---------- لوحة التوقيع ---------- */
const trim = c => { const g = c.getContext('2d'), { width: W, height: H } = c, d = g.getImageData(0, 0, W, H).data; let a = W, b = H, r = -1, t = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > t) t = y; } if (r < 0) return null; const m = 6, w = r - a + 1 + m * 2, hh = t - b + 1 + m * 2, k = Math.min(1, 900 / w, 600 / hh), o = h('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(hh * k)) }), z = o.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, a - m, b - m, w, hh, 0, 0, o.width, o.height); return o; };
const bytes = c => new Promise(r => c.toBlob(async b => r(new Uint8Array(await b.arrayBuffer())), 'image/png'));
// يزيل خلفية الورقة البيضاء من صورة التوقيع أو الختم
async function cutout(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('تعذّر فتح الصورة. جرّب JPG أو PNG'); }), k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = h('canvas', { width: Math.round(im.width * k), height: Math.round(im.height * k) }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data; let clear = 0; const mn = []; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) clear++; if (i % 64 === 0) mn.push(Math.min(d[i], d[i + 1], d[i + 2])); }
  if (clear < d.length / 4 * .05) { mn.sort((a, b) => a - b); const bg = mn[Math.floor(mn.length * .8)] || 255, hi = bg * .86, lo = bg * .55; for (let i = 0; i < d.length; i += 4) { const v = Math.min(d[i], d[i + 1], d[i + 2]); d[i + 3] = v >= hi ? 0 : v <= lo ? 255 : Math.round(255 * (hi - v) / (hi - lo)); } g.putImageData(D, 0, 0); }
  const o = trim(c); if (!o) throw new Error('لم نجد توقيعًا واضحًا في الصورة'); return o;
}
function pad({ typed = true, nameInput } = {}) {
  let mode = 'draw', strokes = [], cur, img = null; const box = h('.pad'), cv = h('canvas', { 'aria-label': 'مساحة رسم التوقيع' }), ph = h('span.ph', {}, 'وقّع بإصبعك هنا');
  const size = () => { const r = cv.getBoundingClientRect(), k = Math.min(3, (devicePixelRatio || 1) * 1.5); if (r.width) { cv.width = r.width * k; cv.height = r.height * k; paint(); } };
  const line = (g, s, k) => { g.fillStyle = g.strokeStyle = '#172A7E'; g.lineCap = g.lineJoin = 'round'; if (s.length < 3) { g.beginPath(); g.arc(s[0].x * k, s[0].y * k, 1.8 * k, 0, 7); g.fill(); return; } let w = 2.8; for (let i = 1; i < s.length - 1; i++) { const a = s[i - 1], b = s[i], c = s[i + 1], v = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t); w += (Math.max(1.5, 3.7 - v * 1.5) - w) * .3; g.lineWidth = w * k; g.beginPath(); g.moveTo((a.x + b.x) / 2 * k, (a.y + b.y) / 2 * k); if (i === 1) g.moveTo(a.x * k, a.y * k); g.quadraticCurveTo(b.x * k, b.y * k, (b.x + c.x) / 2 * k, (b.y + c.y) / 2 * k); g.stroke(); } };
  const paint = () => { const g = cv.getContext('2d'), k = cv.width / (cv.clientWidth || 1); g.clearRect(0, 0, cv.width, cv.height); strokes.forEach(s => line(g, s, k)); ph.hidden = strokes.length > 0; };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); document.activeElement?.blur?.(); cv.setPointerCapture(e.pointerId); strokes.push(cur = [pt(e)]); paint(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) cur.push(pt(q)); paint(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { cur = null; });
  const ty = h('span.typed'), tyText = () => { ty.textContent = nameInput?.value.trim() || 'اسمك هنا'; ty.style.fontSize = Math.min(58, 560 / Math.max(6, ty.textContent.length) * 1.25) + 'px'; }; nameInput?.addEventListener('input', tyText);
  const file = h('input', { type: 'file', accept: 'image/*', onchange: async () => { if (!file.files[0]) return; try { img = await cutout(file.files[0]); draw(); } catch (e) { toast(e.message); } file.value = ''; } });
  const clr = icon('erase', 'مسح', () => { strokes = []; img = null; draw(); }, '.clr');
  const draw = () => { if (mode === 'draw') { box.replaceChildren(ph, cv, clr); requestAnimationFrame(size); } else if (mode === 'type') { tyText(); box.replaceChildren(ty); } else box.replaceChildren(...(img ? [h('img', { src: img.toDataURL(), alt: 'التوقيع' }), clr] : [h('label.drop', {}, svg('file'), 'اختر صورة التوقيع', h('small', {}, 'على ورقة بيضاء، ونزيل الخلفية تلقائيًا'), file)])); };
  const seg = h('.seg', { role: 'tablist' }, [['draw', 'رسم'], typed && ['type', 'كتابة'], ['img', 'صورة']].filter(Boolean).map(([k, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === mode), onclick: e => { mode = k; for (const b of seg.children) b.setAttribute('aria-selected', String(b === e.currentTarget)); draw(); } }, l)));
  draw(); addEventListener('resize', () => cv.isConnected && size());
  return { el: h('.stack', {}, seg, box), async get() {
    if (mode === 'draw') { if (!strokes.length || strokes.reduce((n, s) => n + s.length, 0) < 6) return null; const c = h('canvas', { width: cv.width, height: cv.height }), g = c.getContext('2d'); strokes.forEach(s => line(g, s, cv.width / cv.clientWidth)); return trim(c); }
    if (mode === 'type') { const t = nameInput.value.trim(); if (!t) return null; await document.fonts.load('80px "Aref Ruqaa"', t); const c = h('canvas', { width: 1800, height: 300 }), g = c.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#172A7E'; let s = 120; do { g.font = `${s}px "Aref Ruqaa"`; s -= 6; } while (g.measureText(t).width > 1700); g.fillText(t, 900, 180); return trim(c); }
    return img;
  } };
}

/* ---------- لوحة الإدارة ---------- */
const ST = { draft: 'مسودة', sent: 'بانتظار التوقيع', viewed: 'اطّلع عليه', signed: 'موقّع', expired: 'انتهت المدة', cancelled: 'ملغى' };
const FT = { sign: 'توقيع العميل', name: 'اسم الموقّع', date: 'تاريخ التوقيع', tsign: 'توقيع توتال', stamp: 'ختم توتال' };
const demoBar = () => DEMO && h('.demo', {}, h('div', {}, 'نسخة تجريبية: المستندات محفوظة في هذا الجهاز فقط، والروابط لا تفتح عند غيرك.'));
const top = (...r) => [h('.top', {}, h('div', {}, h('img', { src: 'logo-white.svg', alt: 'توتال لإدارة المرافق' }), ...r)), h('.bar'), demoBar()];

function login(setup) {
  const code = h('input', { type: 'text', id: 'code', autocomplete: 'off', autocapitalize: 'none', dir: 'ltr' }), pw = h('input', { type: 'password', id: 'pw', autocomplete: setup ? 'new-password' : 'current-password', dir: 'ltr' }), err = h('p.err', { role: 'alert' });
  const b = h('button.btn.wide', { type: 'submit' }, setup ? 'تفعيل النظام' : 'دخول');
  const f = h('form.form', { onsubmit: e => { e.preventDefault(); busy(b, async () => { err.textContent = ''; try { const r = await api('POST', setup ? 'setup' : 'login', setup ? { code: code.value, password: pw.value } : { password: pw.value }); ls.set('token', r.token); home(); } catch (x) { err.textContent = x.message; } }); } }, setup && h('label.f', {}, 'رمز التفعيل', code), h('label.f', {}, setup ? 'اختر كلمة مرور للنظام' : 'كلمة المرور', pw, setup && h('small', {}, '10 خانات على الأقل')), err, b);
  show(...top(), h('main', {}, h('.form', { style: 'margin:24px auto' }, h('h1', {}, setup ? 'تفعيل نظام التوقيع' : 'نظام التوقيع الإلكتروني'), f)));
}

let tab = 'all', q = '';
async function home() {
  let docs; try { const m = await api('GET', 'me'); if (m.setup || !m.auth) return login(m.setup); docs = await api('GET', 'docs'); } catch (e) { return fail(e, home); }
  const wait = d => ['sent', 'viewed'].includes(d.state), F = { all: ['الكل', () => true], wait: ['بانتظار التوقيع', wait], signed: ['موقّع', d => d.state === 'signed'], draft: ['مسودات', d => d.state === 'draft'] };
  const list = h('ul.rows'), fill = () => { const r = docs.filter(F[tab][1]).filter(d => !q || (d.title + d.client + d.ref).toLowerCase().includes(q.toLowerCase())); list.replaceChildren(...(r.length ? r.map(d => h('li', {}, h('button', { type: 'button', onclick: () => detail(d.id) }, h('strong', {}, d.title), h('small', {}, `${d.client} · ${d.signedAt ? 'وُقّع ' + day(d.signedAt) : d.sentAt && d.state !== 'draft' ? 'أُرسل ' + day(d.sentAt) : 'أُضيف ' + day(d.created)}`), h('span.st.' + d.state, {}, ST[d.state])))) : [h('li.empty', {}, docs.length ? 'لا توجد مستندات هنا.' : 'ارفع أول عقد وحدد مكان التوقيع، ثم أرسل الرابط للعميل.')])); };
  const tabs = h('.tabs', { role: 'tablist' }, Object.entries(F).map(([k, [l, f]]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === tab), onclick: e => { tab = k; for (const b of tabs.children) b.setAttribute('aria-selected', String(b === e.currentTarget)); fill(); } }, l + ' ', h('b', {}, String(docs.filter(f).length)))));
  show(...top(icon('shield', 'التحقق من مستند', () => { location.hash = 'v'; }), icon('gear', 'الإعدادات', settings)), h('main', {}, h('.head', {}, h('h1', {}, 'المستندات'), btn('مستند جديد', () => upload(), '', 'plus')), docs.length > 6 && h('input', { type: 'search', id: 'q', placeholder: 'ابحث بالعنوان أو العميل', 'aria-label': 'بحث', value: q, style: 'margin-bottom:10px', oninput: e => { q = e.target.value; fill(); } }), tabs, list)); fill();
}

function upload() {
  let f; const title = h('input', { type: 'text', id: 'title', maxlength: '120' }), client = h('input', { type: 'text', id: 'client', maxlength: '80' }), phone = h('input', { type: 'tel', id: 'phone', dir: 'ltr', placeholder: '05xxxxxxxx' }), err = h('p.err', { role: 'alert' });
  const lab = h('span', {}, 'اختر ملف العقد'), sub = h('small', {}, 'PDF حتى 10 ميجابايت'), inp = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: () => { f = inp.files[0]; if (!f) return; lab.textContent = f.name; sub.textContent = f.size < 1048576 ? Math.ceil(f.size / 1024) + ' كيلوبايت' : (f.size / 1048576).toFixed(1) + ' ميجابايت'; drop.classList.add('on'); if (!title.value) title.value = f.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' '); } }), drop = h('label.drop', {}, svg('file'), lab, sub, inp);
  const b = h('button.btn.wide', { type: 'submit' }, 'التالي: تحديد أماكن التوقيع');
  const d = sheet('مستند جديد', h('form.form', { onsubmit: e => { e.preventDefault(); busy(b, async () => { err.textContent = ''; try { if (!f) throw new Error('اختر ملف العقد'); if (f.size > 10485760) throw new Error('حجم الملف أكبر من 10 ميجابايت'); const r = await api('POST', 'docs?' + new URLSearchParams({ title: title.value, client: client.value, phone: phone.value }), new Uint8Array(await f.arrayBuffer())); d.close(); editor(r.id, true); } catch (x) { err.textContent = x.message; } }); } }, drop, h('label.f', {}, 'عنوان المستند', title), h('label.f', {}, 'اسم العميل', client), h('label.f', {}, 'جوال العميل (اختياري)', phone, h('small', {}, 'لفتح محادثة واتساب مباشرة')), err, b));
}

async function editor(id, fresh) {
  show(...top(), h('p.boot', {}, 'جارٍ فتح المستند…')); let d, raw, pages; const box = h('.doc.edit');
  try { [d, raw] = await Promise.all([api('GET', 'docs/' + id), api('GET', `docs/${id}/file/orig`, null, { raw: true })]); } catch (e) { return fail(e, home); }
  let F = d.fields.map(f => ({ ...f })), sel = null, place = null, dirty = false;
  const dock = h('div'), step = h('div');
  show(...top(icon('x', 'إغلاق', async () => { if (dirty && d.status !== 'sent') await api('PUT', `docs/${id}/fields`, { fields: F }).catch(() => {}); home(); })), h('.intro', {}, h('h1', {}, d.title), h('p.hint', {}, 'اختر نوع الخانة ثم المس مكانها في الصفحة. اسحبها لنقلها، ومن الدائرة لتغيير حجمها.')), box, h('.dock', {}, dock));
  try { pages = await viewer(box, raw); } catch { return fail(new Error('تعذّر عرض الملف'), home); }
  const SZ = { sign: [175, 64], name: [150, 20], date: [100, 20], tsign: [150, 58], stamp: [95, 95] };
  const put = (type, p, cx, cy) => { const { width: W, height: H } = pages[p].vp, w = SZ[type][0] / W, hh = SZ[type][1] / H, f = { type, p, w, h: hh, x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - hh, Math.max(0, cy - hh / 2)) }; F.push(f); sel = f; place = null; dirty = true; render(); };
  const pos = (e, f) => { e.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%`; };
  function render() {
    box.classList.toggle('placing', !!place); box.querySelectorAll('.fd').forEach(e => e.remove());
    for (const f of F) {
      const rs = h('i'), e = h('.fd.t-' + f.type, { tabIndex: 0, role: 'button', 'aria-label': FT[f.type] }, FT[f.type], rs); if (f === sel) e.classList.add('sel'); pos(e, f);
      e.addEventListener('pointerdown', ev => {
        if (place) return; ev.preventDefault(); ev.stopPropagation(); const size = ev.target === rs, r = pages[f.p].el.getBoundingClientRect(), s = { x: ev.clientX, y: ev.clientY, ...{ fx: f.x, fy: f.y, fw: f.w, fh: f.h } }; if (sel !== f) { sel = f; box.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); e.classList.add('sel'); bar(); } e.setPointerCapture(ev.pointerId);
        const mv = m => { const dx = (m.clientX - s.x) / r.width, dy = (m.clientY - s.y) / r.height; dirty = true; if (size) { const right = s.fx + s.fw; f.w = Math.min(right, Math.max(.06, s.fw - dx)); f.x = right - f.w; f.h = Math.min(1 - f.y, Math.max(.014, s.fh + dy)); } else { f.x = Math.min(1 - f.w, Math.max(0, s.fx + dx)); f.y = Math.min(1 - f.h, Math.max(0, s.fy + dy)); } pos(e, f); }, up = () => { e.removeEventListener('pointermove', mv); e.removeEventListener('pointerup', up); e.removeEventListener('pointercancel', up); };
        e.addEventListener('pointermove', mv); e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
      });
      e.addEventListener('focus', () => { if (sel !== f && !place) { sel = f; box.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); e.classList.add('sel'); bar(); } });
      e.addEventListener('keydown', ev => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (m) { ev.preventDefault(); f.x = Math.min(1 - f.w, Math.max(0, f.x + m[0] * .005)); f.y = Math.min(1 - f.h, Math.max(0, f.y + m[1] * .004)); dirty = true; pos(e, f); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { F = F.filter(x => x !== f); sel = null; dirty = true; render(); } });
      pages[f.p].el.append(e);
    }
    bar();
  }
  function bar() {
    const n = F.filter(f => f.type === 'sign').length, kids = [];
    if (sel) kids.push(h('.chips', {}, Object.keys(FT).filter(t => t !== sel.type && (sel.type === 'sign' ? ['tsign', 'stamp'] : sel.type === 'tsign' || sel.type === 'stamp' ? ['sign', 'tsign', 'stamp'] : ['name', 'date']).includes(t)).map(t => h('button.t-' + t, { type: 'button', onclick: () => { sel.type = t; dirty = true; render(); } }, 'اجعلها ' + FT[t])), pages.length > 1 && h('button.plain', { type: 'button', onclick: () => { const s = sel; pages.forEach((_, p) => { if (!F.some(f => f.p === p && f.type === s.type && Math.abs(f.x - s.x) < .02 && Math.abs(f.y - s.y) < .02)) F.push({ ...s, p }); }); dirty = true; render(); toast(`أُضيفت في كل الصفحات (${pages.length})`); } }, 'كرّرها في كل الصفحات'), h('button.plain.del', { type: 'button', onclick: () => { F = F.filter(f => f !== sel); sel = null; dirty = true; render(); } }, 'حذف')));
    else kids.push(h('.chips', {}, Object.entries(FT).map(([t, l]) => h('button.t-' + t + (place === t ? '.act' : ''), { type: 'button', 'aria-pressed': String(place === t), onclick: () => { place = place === t ? null : t; render(); if (place) toast('المس المكان المطلوب في الصفحة'); } }, l))));
    kids.push(h('.rowb', {}, h('span.hint', { style: 'flex:1' }, place ? `المس الصفحة لوضع ${FT[place]}` : n ? `مواضع توقيع العميل: ${n}` : 'حدّد مكان توقيع العميل'), btn('التالي', async () => { sel = null; render(); send(d, F); }))); dock.replaceChildren(...kids);
  }
  box.addEventListener('click', e => { const g = e.target.closest('.pg'); if (place && g) { const r = g.getBoundingClientRect(); put(place, +g.dataset.p, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } else if (!e.target.closest('.fd') && sel) { sel = null; render(); } });
  render();
  if (fresh && !F.length) { const g = await detect(pages); if (g.length && !F.length) { F = g; dirty = true; render(); toast(`اقترحنا ${g.length === 1 ? 'موضعًا واحدًا' : g.length === 2 ? 'موضعين' : g.length + ' مواضع'} للتوقيع. راجعها قبل الإرسال`); pages[g[0].p].el.scrollIntoView({ block: 'center' }); } }
}

function send(d, F) {
  if (!F.some(f => f.type === 'sign')) return toast('حدّد مكان توقيع العميل أولًا');
  const days = h('select', { id: 'days' }, [[7, 'أسبوع'], [14, 'أسبوعان'], [30, '30 يومًا'], [90, '3 أشهر']].map(([v, l]) => h('option', { value: String(v), selected: v === 30 }, l))), pin = h('input', { type: 'text', id: 'pin', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'off', placeholder: 'مثال: 4821', value: d.pin || '' }), err = h('p.err', { role: 'alert' });
  const b = btn('إنشاء الرابط', () => busy(b, async () => { err.textContent = ''; try { await api('POST', `docs/${d.id}/send`, { fields: F, days: +days.value, pin: pin.value.trim() }); s.close(); await home(); detail(d.id, true); } catch (e) { err.textContent = e.message; } }), 'wide');
  const s = sheet('إرسال للتوقيع', h('label.f', {}, 'صلاحية الرابط', days), h('label.f', {}, 'رمز دخول (اختياري)', pin, h('small', {}, 'يطلبه الرابط من العميل قبل فتح العقد. أرسله له في رسالة منفصلة.')), err, b);
}

async function qrSvg(t) { const m = await import(DEMO ? './lib/engine.js' : './lib/qr.js'), g = m.matrix(t), n = g.length, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); p.setAttribute('d', g.flatMap((r, y) => r.map((v, x) => v ? `M${x} ${y}h1v1h-1z` : '')).join('')); s.append(p); return s; }

async function detail(id, sent) {
  let d; try { d = await api('GET', 'docs/' + id); } catch (e) { return toast(e.message); } const st = d.state, link = d.token && `${base()}#s-${d.token}`, open = st === 'sent' || st === 'viewed', body = [];
  const again = () => { s.close(); home(); }, get = (k, n) => async e => busy(e.currentTarget, async () => save(await api('GET', `docs/${id}/file/${k}`, null, { raw: true }), n).catch(x => toast(x.message)));
  if (open) {
    const msg = `السلام عليكم ورحمة الله وبركاته\nنرفق لكم «${d.title}» للاطلاع والتوقيع إلكترونيًا عبر الرابط:\n${link}\n\nتوتال لإدارة المرافق`, ph = (d.phone || '').replace(/^\+|^00/, '').replace(/^0(5\d{8})$/, '966$1').replace(/^(5\d{8})$/, '966$1');
    body.push(h('.link', {}, h('code', {}, link), icon('copy', 'نسخ الرابط', () => copy(link))));
    if (DEMO) body.push(btn('افتح الرابط كأنك العميل', () => { s.close(); location.hash = 's-' + d.token; }, 'wide', 'pen'));
    else body.push(h('.rowb', {}, h('a.btn.wa', { href: `https://wa.me/${ph}?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener' }, 'إرسال واتساب'), navigator.share ? btn('مشاركة', () => navigator.share({ title: d.title, text: msg }).catch(() => {}), 'sec', 'share') : btn('نسخ الرسالة', () => copy(msg), 'sec', 'copy')));
    if (d.pin) body.push(h('p.hint', {}, `رمز دخول العميل: ${d.pin}، أرسله في رسالة منفصلة.`));
  }
  if (st === 'signed') { const u = `${base()}#v-${d.vcode}`, c = h('.qr'); qrSvg(u).then(x => c.append(x)); body.push(btn('تنزيل النسخة الموقّعة', get('final', d.title + ' - موقّع'), 'wide', 'down'), c, btn('صفحة التحقق', () => { s.close(); location.hash = 'v-' + d.vcode; }, 'sec', 'shield')); }
  body.push(h('dl', {}, row('الحالة', ST[st]), row('العميل', d.client), row('الرقم المرجعي', d.ref), row('أُرسل', d.sentAt && st !== 'draft' && when(d.sentAt)), row('فتحه العميل', d.viewed && when(d.viewed)), row('الموقّع', d.signed?.name), row('وقت التوقيع', d.signed && when(d.signed.at)), row('الجهاز', d.signed && [d.signed.device, d.signed.ip].filter(Boolean).join(' · ')), row('ينتهي الرابط', open && when(d.expires)), row('رمز التحقق', d.signed && grp(d.vcode))));
  const act = h('.stack'); if (!d.signed) act.append(btn(st === 'draft' ? 'تحديد أماكن التوقيع' : open ? 'تعديل المواضع وإصدار رابط جديد' : 'إعادة الإرسال برابط جديد', () => { s.close(); editor(id); }, st === 'draft' ? '' : 'sec', 'pen'));
  if (open) act.append(btn('إلغاء الرابط', async () => { if (await ask('إلغاء الرابط؟', 'لن يستطيع العميل فتح المستند أو توقيعه بهذا الرابط.', 'إلغاء الرابط', true)) { await api('POST', `docs/${id}/cancel`).catch(e => toast(e.message)); again(); } }, 'red'));
  else act.append(btn('حذف المستند', async () => { if (await ask('حذف المستند؟', d.signed ? 'سيُحذف نهائيًا، ولن يعمل باركود التحقق في النسخ الموجودة عند العميل. نزّل النسخة الموقّعة أولًا.' : 'سيُحذف المستند نهائيًا.', 'حذف نهائي', true)) { await api('DELETE', 'docs/' + id).catch(e => toast(e.message)); again(); } }, 'red', 'erase'));
  const s = sheet(sent ? 'الرابط جاهز' : d.title, ...body, act);
}

async function settings() {
  const slot = (k, l, tip) => { const im = h('.im', {}, 'لم يُضف'), load = () => api('GET', 'assets/' + k, null, { raw: true }).then(u => im.replaceChildren(h('img', { alt: l, src: URL.createObjectURL(new Blob([u], { type: 'image/png' })) })), () => im.replaceChildren('لم يُضف')); load(); return h('.asset', {}, im, h('div', {}, h('h3', {}, l), h('p.hint', {}, tip), btn('إضافة أو تغيير', () => { const p = pad({ typed: false }), b = btn('حفظ', () => busy(b, async () => { const c = await p.get(); if (!c) return toast('ارسم أو اختر صورة أولًا'); try { await api('PUT', 'assets/' + k, await bytes(c)); d.close(); load(); toast('تم الحفظ'); } catch (e) { toast(e.message); } }), 'wide'), d = sheet(l, p.el, b); }, 'ghost'))); };
  const o = h('input', { type: 'password', id: 'old', autocomplete: 'current-password', dir: 'ltr' }), n = h('input', { type: 'password', id: 'new', autocomplete: 'new-password', dir: 'ltr' }), err = h('p.err', { role: 'alert' });
  const s = sheet('الإعدادات', h('div', {}, slot('tsign', 'توقيع توتال', 'يُدرج في العقد قبل إرساله للعميل.'), slot('stamp', 'ختم توتال', 'صورة الختم على خلفية بيضاء.')),
    !DEMO && h('form.form', { onsubmit: async e => { e.preventDefault(); err.textContent = ''; try { const r = await api('POST', 'password', { old: o.value, password: n.value }); ls.set('token', r.token); s.close(); toast('تغيّرت كلمة المرور'); } catch (x) { err.textContent = x.message; } } }, h('h3', {}, 'تغيير كلمة المرور'), h('label.f', {}, 'الحالية', o), h('label.f', {}, 'الجديدة', n), err, h('button.btn.sec', { type: 'submit' }, 'تغيير')),
    !DEMO && btn('تسجيل الخروج', async () => { await api('POST', 'logout').catch(() => {}); ls.set('token', ''); s.close(); home(); }, 'ghost'));
}

/* ---------- صفحة العميل ---------- */
const ctop = t => [h('.top', { style: 'background:#fff;color:var(--navy)' }, h('div', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('span.hint', {}, t))), h('.bar')];
async function client(tok, pin) {
  show(...ctop(''), h('p.boot', {}, 'جارٍ فتح المستند…')); let d, raw; const o = { pin };
  try { d = await api('GET', 's/' + tok, null, o); } catch (e) {
    if (e.code !== 'pin') return fail(e, e.net && (() => client(tok, pin)), ctop('')); const i = h('input', { type: 'text', id: 'pin', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'one-time-code', style: 'text-align:center;font-size:26px;letter-spacing:.3em' });
    return show(...ctop('مستند للتوقيع'), h('form.narrow', { style: 'padding-top:44px', onsubmit: v => { v.preventDefault(); client(tok, i.value.trim()); } }, h('h1', {}, 'أدخل رمز الدخول'), h('p', {}, 'أرسلته لك توتال لحماية المستند.'), i, h('p.err', { role: 'alert' }, pin ? e.message : ''), h('button.btn', { type: 'submit' }, 'فتح المستند')));
  }
  if (d.state === 'signed') return done(tok, d, o);
  try { raw = await api('GET', `s/${tok}/file/orig`, null, { ...o, raw: true }); } catch (e) { return fail(e, () => client(tok, pin), ctop('')); }
  const box = h('.doc.sig'), dock = h('div'), n = d.fields.filter(f => f.type === 'sign').length; let sig = null, name = '';
  show(...ctop('مستند للتوقيع'), DEMO && demoBar(), h('.intro', {}, h('span.eye', {}, `إلى ${d.client}`), h('h1', {}, d.title), h('p.hint', {}, `من توتال لإدارة المرافق · ${d.ref}`)), box, h('.dock', {}, dock));
  let pages; try { pages = await viewer(box, raw); } catch { return fail(new Error('تعذّر عرض المستند'), () => client(tok, pin), ctop('')); }
  const co = {}; for (const t of ['tsign', 'stamp']) if (d.fields.some(f => f.type === t)) co[t] = URL.createObjectURL(new Blob([await api('GET', `s/${tok}/file/${t}`, null, { ...o, raw: true }).catch(() => new Uint8Array())], { type: 'image/png' }));
  const els = d.fields.map(f => { const e = f.type === 'sign' ? h('button.fd.s', { type: 'button', onclick: sign }) : h('.fd.' + (co[f.type] ? 'm' : 'v')); e.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%`; if (co[f.type]) e.append(h('img', { src: co[f.type], alt: FT[f.type] })); pages[f.p]?.el.append(e); return e; });
  function render() {
    const u = sig?.toDataURL(); d.fields.forEach((f, i) => { const e = els[i]; if (f.type === 'sign') { e.classList.toggle('done', !!u); e.replaceChildren(...(u ? [h('span.q'), h('img', { src: u, alt: 'توقيعك' })] : ['وقّع هنا'])); } else if (f.type === 'name') e.textContent = name; else if (f.type === 'date') e.textContent = sig ? new Intl.DateTimeFormat('en-ZA', { timeZone: 'Asia/Riyadh' }).format(new Date()) : ''; });
    if (!sig) return dock.replaceChildren(h('.rowb', {}, btn('وقّع المستند', sign, '', 'pen')), h('p.hint', { style: 'text-align:center' }, n > 1 ? `توقّع مرة واحدة، ويُدرج توقيعك في ${n === 2 ? 'الموضعين' : `كل المواضع (${n})`}` : 'راجع المستند ثم وقّع'));
    const ck = h('input', { type: 'checkbox', id: 'ok' }), err = h('p.err', { role: 'alert' }), b = btn('اعتماد وإرسال', () => busy(b, async () => { err.textContent = ''; if (!ck.checked) { err.textContent = 'ضع علامة على الإقرار أولًا'; return; } try { const u8 = await bytes(sig); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); const r = await api('POST', `s/${tok}/sign`, { name, consent: true, png: btoa(s), base: base() }, o); done(tok, r, o, true); } catch (e) { err.textContent = e.message; if (e.status === 409) client(tok, pin); } }), '', 'check');
    dock.replaceChildren(h('label.ck', {}, ck, h('span', {}, 'اطّلعت على المستند كاملًا وأوافق عليه، وأعتمد هذا التوقيع الإلكتروني.')), err, h('.rowb', {}, b, btn('تغيير', sign, 'sec.fit')));
  }
  function sign() {
    const nm = h('input', { type: 'text', id: 'name', maxlength: '80', autocomplete: 'name', value: name }), err = h('p.err', { role: 'alert' }), p = pad({ nameInput: nm });
    const b = btn('ضع توقيعي في المستند', () => busy(b, async () => { err.textContent = ''; if (nm.value.trim().length < 3) { err.textContent = 'أدخل اسمك الكامل'; nm.focus(); return; } const c = await p.get(); if (!c) { err.textContent = 'أضف توقيعك أولًا'; return; } sig = c; name = nm.value.trim(); s.close(); render(); const i = d.fields.findIndex(f => f.type === 'sign'); els[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }), 'wide', 'check');
    const s = sheet('توقيعك', h('label.f', {}, 'الاسم الكامل', nm), p.el, err, b);
  }
  render();
}
function done(tok, d, o, now) {
  const b = btn('تنزيل نسختي الموقّعة', () => busy(b, async () => save(await api('GET', `s/${tok}/file/final`, null, { ...o, raw: true }), d.title + ' - موقّع').catch(e => toast(e.message))), 'wide', 'down');
  show(...ctop(''), h('.hero', {}, h('.mark', {}, svg('check')), h('h1', {}, now ? 'تم توقيع المستند' : 'المستند موقّع'), h('p', {}, now ? 'وصلت النسخة الموقّعة إلى توتال. احتفظ بنسختك.' : 'اكتمل توقيع هذا المستند.')), h('.narrow', {}, b, btn('التحقق من المستند', () => { location.hash = 'v-' + d.vcode; }, 'sec', 'shield'), h('dl', {}, row('المستند', d.title), row('الرقم المرجعي', d.ref), row('الموقّع', d.signed.name), row('وقت التوقيع', when(d.signed.at)), row('رمز التحقق', grp(d.vcode))), DEMO && btn('العودة إلى لوحة توتال', () => { location.hash = ''; }, 'ghost')));
}

/* ---------- صفحة التحقق ---------- */
async function verify(code) {
  const i = h('input', { type: 'text', id: 'vc', dir: 'ltr', autocapitalize: 'characters', autocomplete: 'off', placeholder: 'XXXX-XXXX-XXXX', value: code || '', style: 'text-align:center;letter-spacing:.08em' }), form = m => h('form.narrow', { onsubmit: e => { e.preventDefault(); const c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) location.hash === '#v-' + c ? verify(c) : location.hash = 'v-' + c; } }, h('label.f', {}, 'رمز التحقق', i), m && h('p.err', { role: 'alert' }, m), h('button.btn', { type: 'submit' }, 'تحقّق'));
  if (!code) return show(...ctop('التحقق من مستند'), h('.hero', {}, h('.mark', {}, svg('shield')), h('h1', {}, 'التحقق من مستند موقّع'), h('p', {}, 'امسح الباركود الموجود في المستند، أو اكتب الرمز المطبوع في شهادة التوقيع.')), form());
  show(...ctop(''), h('p.boot', {}, 'جارٍ التحقق…')); let d; try { d = await api('GET', 'v/' + code); } catch (e) { return show(...ctop('التحقق من مستند'), h('.hero.bad', {}, h('.mark', {}, svg('x')), h('h1', {}, e.status === 404 ? 'لم نجد هذا المستند' : 'تعذّر التحقق'), h('p', {}, e.message)), form()); }
  const res = h('div', { role: 'status' }), f = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: async () => { if (!f.files[0]) return; const x = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.files[0].arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('') === d.hash; res.replaceChildren(h('.match.' + (x ? 'y' : 'n'), {}, x ? 'الملف مطابق للنسخة الموقّعة ولم يتغيّر.' : 'الملف مختلف عن النسخة الموقّعة: عُدّل بعد التوقيع أو ليس هو الملف نفسه.')); f.value = ''; } });
  show(...ctop('التحقق من مستند'), h('.hero', {}, h('.mark', {}, svg('check')), h('h1', {}, 'توقيع مسجّل لدى توتال'), h('p', {}, 'قارن البيانات التالية بالمستند الذي بين يديك.')), h('.narrow', {}, h('dl', {}, row('المستند', d.title), row('العميل', d.client), row('الموقّع', d.name), row('وقت التوقيع', when(d.at)), row('الرقم المرجعي', d.ref), row('رمز التحقق', grp(d.vcode))), h('label.drop', {}, svg('file'), 'افحص ملف PDF', h('small', {}, 'للتأكد أنه لم يُعدّل بعد التوقيع. الملف لا يغادر جهازك.'), f), res));
}
const fail = (e, retry, head = top()) => show(...head, h('.hero.bad', {}, h('.mark', {}, svg('x')), h('h1', {}, 'تعذّر فتح الصفحة'), h('p', {}, e.message), retry && btn('إعادة المحاولة', () => retry())));

function route() { document.querySelectorAll('dialog').forEach(d => d.close()); const x = location.hash.slice(1); if (/^s-/.test(x)) client(x.slice(2)); else if (/^v(-|$)/.test(x)) verify(x.slice(2)); else home(); }
addEventListener('hashchange', route); route();
