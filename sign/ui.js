export const CFG = window.ESIGN || {}, DEMO = !CFG.api, $ = s => document.querySelector(s), app = $('#app');
export const base = () => CFG.base || location.href.replace(/#.*$/, '');

/* ---------- أدوات ---------- */
export const I = { badge: 'M6 6h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM10 3h4v5h-4zM9.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM7 17c.3-1.4 1.2-2 2.5-2s2.200.6 2.500 2M15 12h2M15 15.500h2', truck: 'M3 6h11v10H3zM14 9.500h4l3 3.500v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4', group: 'M8 7h12v13H8zM4 16V3h12M11.500 13.500l2 2 3.500-4', chev: 'm6 9 6 6 6-6', home: 'M4 11.5 12 4l8 7.5M6 10v10h12V10M10 20v-5h4v5', docs: 'M8 3h8l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM10 10h6M10 14h6', tpl: 'M4 4h16v5H4zM4 13h7v7H4zM15 13h5v7h-5z', users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.8 19.5c.6-3.3 3-5 6.2-5s5.6 1.7 6.2 5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.9c1.8.7 2.9 2.2 3.3 4.6', bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5h4', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2', more: 'M12 6.2v-.4M12 12.2v-.4M12 18.2v-.4', chat: 'M4 5h16v11H11l-4.5 4V16H4z', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20', ban: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.8 5.8l12.4 12.4', sheet: 'M5 4h14v16H5zM5 10h14M5 15h14M11 4v16', out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', send: 'M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z', next: 'm15 5-7 7 7 7', plus: 'M12 5v14M5 12h14', gear: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', filter: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2ZM8 19.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', stamp: 'M9 13V9.5a3 3 0 1 1 6 0V13M5 13h14v4H5zM6 20h12', x: 'M6 6l12 12M18 6 6 18', check: 'm5 12.5 4.6 4.6L19 7.5', file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5', back: 'm9 5 7 7-7 7', copy: 'M9 9h10v11H9zM15 9V4H5v11h4', down: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14', pen: 'M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4', shield: 'M12 3 5 6v5.5c0 4.3 2.9 7.6 7 9.5 4.1-1.9 7-5.2 7-9.5V6l-7-3Zm-3.2 9 2.4 2.4 4.2-4.6', share: 'M12 15V4m-4 3.5L12 4l4 3.5M6 12v7h12v-7', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z', erase: 'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13' };
export const svg = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n]); s.append(p); return s; };
// كل النصوص تُضاف كنص عادي لا كـ HTML
export function h(tag, a, ...kids) {
  const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' ');
  for (const [k, v] of Object.entries(a || {})) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k); return e;
}
export const btn = (label, onclick, cls = '', ic) => h('button.btn' + (cls && '.' + cls), { type: 'button', onclick }, ic && svg(ic), label);
export const icon = (n, label, onclick, cls = '') => h('button.icon' + cls, { type: 'button', onclick, 'aria-label': label, title: label }, svg(n));
let tt;
export const toast = m => { const t = $('#toast'); (document.querySelector('dialog[open]:last-of-type') || document.body).append(t); t.textContent = m; void t.offsetWidth; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
export const show = (...n) => { app.replaceChildren(...n.filter(Boolean)); scrollTo(0, 0); };
export const when = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t);
export const day = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long' }).format(t);
export async function busy(b, f) { if (b.disabled) return; const k = [...b.childNodes]; b.disabled = true; b.replaceChildren(h('span.spin')); try { return await f(); } finally { b.disabled = false; b.replaceChildren(...k); } }
export function sheet(title, ...body) { const d = h('dialog', { 'aria-label': title }, h('.sheet', {}, h('header', {}, h('h2', {}, title), icon('x', 'إغلاق', () => d.close())), ...body)); d.addEventListener('close', () => { if (d.contains($('#toast'))) document.body.append($('#toast')); d.remove(); }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); return d; }
export function ask(title, msg, yes, red) { return new Promise(r => { let v = false; const d = sheet(title, h('p', {}, msg), h('.rowb', {}, btn(yes, () => { v = true; d.close(); }, red ? 'red' : ''), btn('رجوع', () => d.close(), 'sec'))); d.addEventListener('close', () => r(v)); }); }
export const row = (k, v) => v ? h('div', {}, h('dt', {}, k), h('dd', {}, v)) : null;
export const grp = c => c.replace(/(.{4})(?=.)/g, '$1-');

/* ---------- الاتصال بالخادم ---------- */
let engine; const mem = {};
export const ls = { get: k => { try { return localStorage.getItem('esign.' + k) ?? mem[k]; } catch { return mem[k]; } }, set: (k, v) => { mem[k] = v; try { v ? localStorage.setItem('esign.' + k, v) : localStorage.removeItem('esign.' + k); } catch { /* تخزين غير متاح */ } } };
export async function api(method, path, body, { pin, raw } = {}) {
  const H = {}, t = ls.get('token'); if (t && !/^[sv]\//.test(path)) H.authorization = 'Bearer ' + t; if (pin) H['x-pin'] = pin;
  const bin = body instanceof Uint8Array; H['content-type'] = bin ? 'application/octet-stream' : 'application/json';
  const o = { method, headers: H, body: body == null ? undefined : bin ? body : JSON.stringify(body) }; let r;
  if (DEMO) { engine ||= import('./lib/engine.js').then(m => m.demo(new URL('./', document.baseURI).href)); r = await (await engine)(new Request('https://demo.local/api/' + path, { ...o, headers: { ...H, 'x-ua': navigator.userAgent } }), path.split('?')[0]); }
  else try { r = await fetch(CFG.api + '/' + path, o); } catch { throw Object.assign(new Error('تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة'), { net: true }); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error || 'حدث خطأ. أعد المحاولة'), { status: r.status, code: j.code }); }
  return raw ? new Uint8Array(await r.arrayBuffer()) : r.json();
}
export async function save(bytes, name, ext = 'pdf') {
  const type = ext === 'csv' ? 'text/csv;charset=utf-8' : 'application/pdf'; name = name.replace(/[\\/:*?"<>|#&]+/g, ' ').trim() + '.' + ext;
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return toast('التنزيل غير متاح في هذا العرض'); try { await d.save({ filename: name, data: new Blob([bytes], { type }) }); } catch { toast('لم يُحفظ الملف'); } return; }
  const u = URL.createObjectURL(new Blob([bytes], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
}
export const copy = async t => { try { await navigator.clipboard.writeText(t); toast('تم النسخ'); } catch { const i = h('input', { type: 'text', value: t }); (document.querySelector('dialog[open]') || document.body).append(i); i.select(); document.execCommand('copy'); i.remove(); toast('تم النسخ'); } };

/* ---------- عرض PDF ---------- */
let pdfjs;
export const getPdf = async () => { if (!pdfjs) { pdfjs = await import('./lib/pdf.js'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('./lib/pdf.worker.js', document.baseURI).href; } return pdfjs; };
export async function viewer(box, bytes) {
  const L = await getPdf(), dir = new URL('./lib/', document.baseURI).href;
  const pdf = await L.getDocument({ data: bytes.slice(), isEvalSupported: false, disableFontFace: true, ...(DEMO ? {} : { cMapUrl: dir + 'cmaps/', cMapPacked: true, standardFontDataUrl: dir + 'standard_fonts/' }) }).promise, pages = [];
  const draw = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; const p = pages[+e.target.dataset.p]; if (p.done) return; p.done = true; const k = Math.min(p.el.clientWidth * Math.min(devicePixelRatio || 1, 2.5), 2200) / p.vp.width, v = p.page.getViewport({ scale: k }), c = h('canvas', { width: Math.ceil(v.width), height: Math.ceil(v.height) }); p.el.prepend(c); await p.page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.catch(() => { p.done = false; c.remove(); }); }), { rootMargin: '700px' });
  for (let i = 0; i < pdf.numPages; i++) { const page = await pdf.getPage(i + 1), vp = page.getViewport({ scale: 1 }), el = h('.pg', { style: `aspect-ratio:${vp.width}/${vp.height}`, 'data-p': String(i), 'aria-label': `صفحة ${i + 1}` }); pages.push({ el, page, vp, done: false }); box.append(el); draw.observe(el); }
  return pages;
}
// يبحث عن كلمة «التوقيع» في المستند ويقترح مكان التوقيع بجانبها
export async function detect(pages) {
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
export const trim = c => { const g = c.getContext('2d'), { width: W, height: H } = c, d = g.getImageData(0, 0, W, H).data; let a = W, b = H, r = -1, t = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > t) t = y; } if (r < 0) return null; const m = 6, w = r - a + 1 + m * 2, hh = t - b + 1 + m * 2, k = Math.min(1, 900 / w, 600 / hh), o = h('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(hh * k)) }), z = o.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(c, a - m, b - m, w, hh, 0, 0, o.width, o.height); return o; };
export const bytes = c => new Promise(r => c.toBlob(async b => r(new Uint8Array(await b.arrayBuffer())), 'image/png'));
// يزيل خلفية الورقة البيضاء من صورة التوقيع أو الختم
export async function cutout(file) {
  const im = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('تعذّر فتح الصورة. جرّب JPG أو PNG'); }), k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = h('canvas', { width: Math.round(im.width * k), height: Math.round(im.height * k) }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data; let clear = 0; const mn = []; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) clear++; if (i % 64 === 0) mn.push(Math.min(d[i], d[i + 1], d[i + 2])); }
  if (clear < d.length / 4 * .05) { mn.sort((a, b) => a - b); const bg = mn[Math.floor(mn.length * .8)] || 255, hi = bg * .86, lo = bg * .55; for (let i = 0; i < d.length; i += 4) { const v = Math.min(d[i], d[i + 1], d[i + 2]); d[i + 3] = v >= hi ? 0 : v <= lo ? 255 : Math.round(255 * (hi - v) / (hi - lo)); } g.putImageData(D, 0, 0); }
  const o = trim(c); if (!o) throw new Error('لم نجد توقيعًا واضحًا في الصورة'); return o;
}
export function pad({ typed = true, nameInput } = {}) {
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


/* ---------- مشترك ---------- */
export const demoBar = () => DEMO && h('.demo', {}, h('div', {}, 'نسخة تجريبية ببيانات افتراضية، وروابطها لا تفتح عند غيرك.'));
export const fail = (e, retry, head = []) => show(...head, h('.hero.bad', {}, h('.mark', {}, svg('x')), h('h1', {}, 'تعذّر فتح الصفحة'), h('p', {}, e.message), retry && btn('إعادة المحاولة', () => retry())));
export const FT = { sign: 'التوقيع', name: 'اسم الموقّع', date: 'تاريخ التوقيع', tsign: 'توقيع توتال', stamp: 'ختم توتال' };

// صف قابل للضغط داخل بطاقة: أيقونة، عنوان، قيمة، سهم
export const line = (ic, tone, title, sub, value, onclick, cls = '') => h('button.line' + cls, { type: 'button', onclick }, h('span.tile.' + tone, {}, typeof ic === 'string' ? svg(ic) : ic), h('span.tx', {}, h('strong', {}, title), sub && h('small', {}, sub)), value != null && value !== false && h('span.val', {}, value), svg('next'));
export const card = (title, ...kids) => h('section', {}, title && h('h2', {}, title), h('.card', {}, ...kids));
