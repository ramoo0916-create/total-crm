// ختم ملف PDF: توقيع العميل + باركود + شهادة التوقيع
import { party } from './kinds.mjs';
import { PDFDocument, rgb, pushGraphicsState, popGraphicsState, concatTransformationMatrix } from 'pdf-lib';
import * as fontkit from 'fontkit';
import bidiFactory from 'bidi-js';
import qrcode from 'qrcode-generator';
import { LOGO, LOGO_BOX } from './logo.mjs';

const bidi = bidiFactory();
const hex = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
export const NAVY = hex('#172A7E'), TEAL = hex('#00B6AD'), SKY = hex('#00AEEF'), CARD = hex('#EEF2FA'), GREY = hex('#5B6484'), INK = hex('#1B2340'), WHITE = rgb(1, 1, 1);
const n3 = v => +v.toFixed(3);

export const loadFonts = f => ({ r: fontkit.create(f.regular), b: fontkit.create(f.bold) });

// يحوّل السطر (عربي/إنجليزي/أرقام) إلى مسار متجه مرسوم بالاتجاه الصحيح
export function shape(str, font, size, base = 'rtl') {
  str = String(str).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/ی/g, 'ي').replace(/ک/g, 'ك');
  const em = bidi.getEmbeddingLevels(str, base), lv = em.levels, mirror = bidi.getMirroredCharactersMap(str, lv);
  const runs = [];
  for (let i = 0; i < str.length;) { let j = i; while (j < str.length && lv[j] === lv[i]) j++; runs.push({ l: lv[i], i, j }); i = j; }
  const max = Math.max(0, ...lv);
  for (let l = max; l >= 1; l--) for (let i = 0; i < runs.length; i++) if (runs[i].l >= l) {
    let j = i; while (j < runs.length && runs[j].l >= l) j++;
    runs.splice(i, j - i, ...runs.slice(i, j).reverse()); i = j;
  }
  const k = size / font.unitsPerEm; let x = 0, d = '';
  for (const r of runs) {
    const rtl = r.l & 1; let t = '';
    for (let i = r.i; i < r.j; i++) t += str[i];
    if (rtl) t = Array.from({ length: t.length }, (_, q) => mirror.get(r.i + q) || t[q]).join('');
    const g = font.layout(t, undefined, rtl ? 'arab' : 'latn', undefined, rtl ? 'rtl' : 'ltr');
    g.glyphs.forEach((gl, i) => {
      const p = g.positions[i];
      if (gl.id !== 0) for (const c of gl.path.commands) {
        const a = c.args.map((v, q) => q % 2 ? n3(-(v + p.yOffset) * k) : n3(x + (v + p.xOffset) * k));
        d += ({ moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' })[c.command] + a.join(',');
      }
      if (gl.id !== 0) x += p.xAdvance * k;
    });
  }
  return { w: x, d };
}

// align: 'r' = نقطة x هي اليمين، 'l' اليسار، 'c' الوسط
export function text(page, str, font, size, x, y, { color = INK, align = 'r', max, dir } = {}) {
  let s = shape(str, font, size, dir);
  if (max && s.w > max) { size *= max / s.w; s = shape(str, font, size, dir); }
  if (s.d) page.drawSvgPath(s.d, { x: align === 'r' ? x - s.w : align === 'c' ? x - s.w / 2 : x, y, color, borderWidth: 0 });
  return s.w;
}
function wrap(str, font, size, max) {
  const out = []; let cur = '';
  for (const w of str.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && shape(t, font, size).w > max) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
export function para(page, str, font, size, right, y, max, lh, o) { for (const l of wrap(str, font, size, max)) { text(page, l, font, size, right, y, o); y -= lh; } return y; }

export function qr(page, data, x, y, size, color = NAVY) {
  const q = qrcode(0, 'M'); q.addData(data); q.make();
  const n = q.getModuleCount(), m = size / (n + 4); let d = '';
  page.drawRectangle({ x, y, width: size, height: size, color: WHITE });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
    let e = c; while (e + 1 < n && q.isDark(r, e + 1)) e++;
    d += `M${n3((c + 2) * m)},${n3((r + 2) * m)}L${n3((e + 3) * m)},${n3((r + 2) * m)}L${n3((e + 3) * m)},${n3((r + 3) * m)}L${n3((c + 2) * m)},${n3((r + 3) * m)}Z`; c = e;
  }
  page.drawSvgPath(d, { x, y: y + size, color, borderWidth: 0 });
}
export function logo(page, x, top, width) {
  const k = width / LOGO_BOX[2];
  for (const [c, d] of LOGO) page.drawSvgPath(d, { x: x - LOGO_BOX[0] * k, y: top + LOGO_BOX[1] * k, scale: k, color: hex(c), borderWidth: 0 });
}
export function bar(page, x, y, w, h = 3) { [[NAVY, .5], [TEAL, .3], [SKY, .2]].reduce((r, [c, p]) => { page.drawRectangle({ x: r - w * p, y, width: w * p, height: h, color: c }); return r - w * p; }, x + w); }

export function fmt(ts) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date(ts)).map(a => [a.type, a.value]));
  return { date: `${p.year}/${p.month}/${p.day}`, time: `${p.hour}:${p.minute}:${p.second}` };
}

// أبعاد الصفحة كما يراها القارئ (مع مراعاة الدوران)
export function pageBox(page) {
  const b = page.getCropBox(), rot = ((page.getRotation().angle % 360) + 360) % 360, s = rot % 180 !== 0;
  return { b, rot, w: s ? b.height : b.width, h: s ? b.width : b.height };
}
function enter(page) {
  const { b, rot, w, h } = pageBox(page);
  const m = { 0: [1, 0, 0, 1, b.x, b.y], 90: [0, 1, -1, 0, b.x + b.width, b.y], 180: [-1, 0, 0, -1, b.x + b.width, b.y + b.height], 270: [0, -1, 1, 0, b.x, b.y + b.height] }[rot] || [1, 0, 0, 1, b.x, b.y];
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...m));
  return { w, h };
}
const fit = (img, x, y, w, h) => { const k = Math.min(w / img.width, h / img.height), a = img.width * k, b = img.height * k; return { x: x + (w - a) / 2, y: y + (h - b) / 2, width: a, height: b }; };
const isPng = u => u && u[0] === 0x89 && u[1] === 0x50;

export async function stampPdf({ orig, fonts, doc, signer, png, tsign, stamp, url, origHash }) {
  const pdf = await PDFDocument.load(orig, { updateMetadata: false });
  const F = loadFonts(fonts), at = fmt(signer.at), pages = pdf.getPages();
  const sig = await pdf.embedPng(png);
  const co = { tsign: isPng(tsign) && await pdf.embedPng(tsign), stamp: isPng(stamp) && await pdf.embedPng(stamp) };
  pages.forEach((page, i) => {
    const { w: W, h: H } = enter(page);
    for (const f of doc.fields.filter(f => f.p === i)) {
      const x = f.x * W, w = f.w * W, h = f.h * H, y = H - f.y * H - h;
      if (f.type === 'sign') {
        const q = Math.min(h, w * .4), cap = Math.min(7, h * .13), aw = w - q - 4;
        qr(page, url, x, y + (h - q) / 2, q);
        page.drawImage(sig, fit(sig, x + q + 4, y + cap * 2.9, aw, h - cap * 2.9));
        text(page, signer.name, F.b, cap, x + q + 4 + aw / 2, y + cap * 1.75, { align: 'c', max: aw, color: NAVY });
        text(page, `${at.date}  ${at.time.slice(0, 5)}`, F.r, cap * .92, x + q + 4 + aw / 2, y + cap * .45, { align: 'c', max: aw, color: GREY, dir: 'ltr' });
      } else if (f.type === 'name' || f.type === 'date') {
        const s = Math.min(h * .68, 13);
        text(page, f.type === 'name' ? signer.name : at.date, F.b, s, x + w / 2, y + (h - s) / 2 + s * .22, { align: 'c', max: w });
      } else if (co[f.type]) page.drawImage(co[f.type], fit(co[f.type], x, y, w, h));
    }
    text(page, `موقّع إلكترونيًا · ${doc.ref} · صفحة ${i + 1} من ${pages.length}`, F.r, 6, W / 2, 6, { align: 'c', color: GREY });
    page.pushOperators(popGraphicsState());
  });
  certificate(pdf.addPage([595.28, 841.89]), { F, doc, signer, at, sig, url, origHash, n: pages.length });
  pdf.setProducer('Total FM e-Sign'); pdf.setModificationDate(new Date(signer.at));
  return pdf.save();
}

function certificate(p, { F, doc, signer, at, sig, url, origHash, n }) {
  const R = 547, L = 48, W = R - L; let y = 790;
  logo(p, L, y + 14, 165);
  text(p, 'توتال لإدارة المرافق', F.r, 9, R, y + 2, { color: GREY });
  y -= 52; text(p, 'إثبات التوقيع', F.b, 11, R, y, { color: TEAL });
  y -= 28; text(p, 'شهادة التوقيع الإلكتروني', F.b, 24, R, y, { color: NAVY });
  y -= 16; bar(p, L, y, W);
  y -= 30; y = para(p, `وُقّع المستند المرفق (عدد الصفحات: ${n}) إلكترونيًا بالبيانات التالية. للتحقق من صحته امسح الباركود، أو ارفع هذا الملف في صفحة التحقق لكشف أي تعديل بعد التوقيع.`, F.r, 10.5, R, y, W, 17, { color: INK });
  y -= 6;
  const ch = 158; p.drawRectangle({ x: L, y: y - ch, width: W, height: ch, color: CARD });
  qr(p, url, L + 14, y - ch + 24, 118);
  text(p, 'امسح للتحقق', F.b, 9, L + 73, y - ch + 10, { align: 'c', color: NAVY });
  const mid = R - 16, bw = W - 118 - 60;
  text(p, 'توقيع ' + party(doc).cert, F.b, 9.5, mid, y - 20, { color: TEAL });
  p.drawImage(sig, fit(sig, mid - bw, y - ch + 38, bw, ch - 66));
  p.drawLine({ start: { x: mid - bw, y: y - ch + 32 }, end: { x: mid, y: y - ch + 32 }, thickness: .6, color: GREY });
  text(p, signer.name, F.b, 12, mid - bw / 2, y - ch + 14, { align: 'c', color: NAVY, max: bw });
  y -= ch + 26;
  const row = (k, v, o = {}) => {
    text(p, k, F.r, 10, R, y, { color: GREY });
    text(p, v, F.b, o.s || 10.5, R - 130, y, { max: W - 130, ...o });
    p.drawLine({ start: { x: L, y: y - 9 }, end: { x: R, y: y - 9 }, thickness: .5, color: hex('#D9DFEE') }); y -= 25;
  };
  row('عنوان المستند', doc.title);
  row('الرقم المرجعي', doc.ref, { dir: 'ltr' });
  row(party(doc).cert, doc.client);
  row('الموقّع', signer.name);
  const s = fmt(doc.sentAt); row('أُرسل للتوقيع', `${s.date}  ${s.time}`, { dir: 'ltr' });
  if (signer.viewed) { const v = fmt(signer.viewed); row('فتح المستند', `${v.date}  ${v.time}`, { dir: 'ltr' }); }
  row('وقت التوقيع', `${at.date}  ${at.time}`, { dir: 'ltr' });
  row('عنوان الاتصال IP', signer.ip || 'غير متاح', { dir: 'ltr' });
  row('الجهاز', signer.device || 'غير معروف');
  row('رمز التحقق', doc.vcode.replace(/(.{4})(?=.)/g, '$1-'), { dir: 'ltr' });
  text(p, 'بصمة الملف الأصلي (SHA-256)', F.r, 10, R, y, { color: GREY }); y -= 15;
  text(p, origHash, F.r, 8.6, R, y, { dir: 'ltr', max: W });
  text(p, 'الأوقات بتوقيت المملكة العربية السعودية.', F.r, 8.5, R, 70, { color: GREY });
  bar(p, L, 54, W, 2);
  text(p, 'www.totalfm.co  |  Info@Totalfm.co  |  +966 11 504 8522', F.r, 8.5, 297.6, 38, { align: 'c', color: GREY, dir: 'ltr' });
}
