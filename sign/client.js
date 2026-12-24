import { DEMO, FT, api, base, btn, bytes, busy, demoBar, fail, grp, h, icon, pad, row, save, sheet, show, svg, toast, viewer, when } from './ui.js?v=57f97bbe';
import { party } from './kinds.js?v=57f97bbe';
/* ---------- صفحة العميل ---------- */
const ctop = (t, act) => [h('.bar'), h('.top', {}, h('div', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('span.hint', {}, t), act))];
export async function client(tok, pin) {
  show(...ctop(''), h('p.boot', {}, 'جارٍ فتح المستند…')); let d, raw; const o = { pin };
  try { d = await api('GET', 's/' + tok, null, o); } catch (e) {
    if (e.code !== 'pin') return fail(e, e.net && (() => client(tok, pin)), ctop('')); const i = h('input', { type: 'text', id: 'pin', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'one-time-code', style: 'text-align:center;font-size:26px;letter-spacing:.3em' });
    return show(...ctop('مستند للتوقيع'), h('form.narrow', { style: 'padding-top:44px', onsubmit: v => { v.preventDefault(); client(tok, i.value.trim()); } }, h('h1', {}, 'أدخل رمز الدخول'), h('p', {}, 'أرسلته لك توتال لحماية المستند.'), i, h('p.err', { role: 'alert' }, pin ? e.message : ''), h('button.btn', { type: 'submit' }, 'فتح المستند')));
  }
  if (d.state === 'signed') return done(tok, d, o);
  try { raw = await api('GET', `s/${tok}/file/orig`, null, { ...o, raw: true }); } catch (e) { return fail(e, () => client(tok, pin), ctop('')); }
  const pn = h('span.pn', { 'aria-hidden': 'true' }), track = h('ol.steps'), box = h('.doc.sig', {}, pn), dock = h('div'), n = d.fields.filter(f => f.type === 'sign').length; let sig = null, name = '';
  const menu = () => { const it = (l, i, f) => h('button', { type: 'button', onclick: () => { m.close(); f(); } }, svg(i), l), m = sheet('خيارات', h('.menu', {}, it(d.note ? 'تعديل ملاحظتي' : 'لدي ملاحظة على المستند', 'chat', note), it('تنزيل نسخة للقراءة', 'down', () => save(raw, d.title)))); };
  show(...ctop('', icon('more', 'خيارات', menu, '.round')), DEMO && demoBar(), h('.intro', {}, h('h1', {}, d.title), h('p.hint', {}, `إلى ${d.client} · ${d.ref}`), track), box, h('.dock', {}, dock));
  let pages; try { pages = await viewer(box, raw); } catch { return fail(new Error('تعذّر عرض المستند'), () => client(tok, pin), ctop('')); }
  const co = {}; for (const t of ['tsign', 'stamp']) if (d.fields.some(f => f.type === t)) co[t] = URL.createObjectURL(new Blob([await api('GET', `s/${tok}/file/${t}`, null, { ...o, raw: true }).catch(() => new Uint8Array())], { type: 'image/png' }));
  const els = d.fields.map(f => { const e = f.type === 'sign' ? h('button.fd.s', { type: 'button', onclick: sign }) : h('.fd.' + (co[f.type] ? 'm' : 'v')); e.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%`; if (co[f.type]) e.append(h('img', { src: co[f.type], alt: FT[f.type] })); pages[f.p]?.el.append(e); return e; });
  // رقم الصفحة أثناء القراءة، والانتقال المباشر إلى موضع التوقيع
  if (pages.length > 1) { const upd = () => { if (!box.isConnected) return removeEventListener('scroll', upd); const i = pages.findLastIndex(p => p.el.getBoundingClientRect().top < innerHeight * .45); pn.textContent = `${Math.max(0, i) + 1} من ${pages.length}`; }; addEventListener('scroll', upd, { passive: true }); upd(); } else pn.remove();
  const jump = () => els[d.fields.findIndex(f => f.type === 'sign')].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  function render() {
    track.replaceChildren(...['راجع', 'وقّع', 'اعتمد'].map((l, i) => { const at = sig ? 2 : 0; return h('li' + (i < at ? '.ok' : ''), { 'aria-current': i === at ? 'step' : null }, h('span', {}, l)); }));
    const u = sig?.toDataURL(); d.fields.forEach((f, i) => { const e = els[i]; if (f.type === 'sign') { e.classList.toggle('done', !!u); e.replaceChildren(...(u ? [h('span.q'), h('img', { src: u, alt: 'توقيعك' })] : ['وقّع هنا'])); } else if (f.type === 'name') e.textContent = name; else if (f.type === 'date') e.textContent = sig ? new Intl.DateTimeFormat('en-ZA', { timeZone: 'Asia/Riyadh' }).format(new Date()) : ''; });
    if (!sig) return dock.replaceChildren(h('.await', {}, h('span.st.' + (d.note ? 'changes' : 'viewed'), {}, d.note ? 'أرسلت ملاحظة' : 'بانتظار توقيعك'), h('button.link-b.jump', { type: 'button', onclick: jump }, n > 1 ? `أين أوقّع؟ (${n})` : 'أين أوقّع؟', svg('chev'))), h('.rowb', {}, btn('وقّع المستند', sign, '', 'pen'), btn(d.note ? 'ملاحظتي' : 'لدي ملاحظة', note, 'sec.fit')));
    const ck = h('input', { type: 'checkbox', id: 'ok' }), err = h('p.err', { role: 'alert' }), b = btn('اعتماد وإرسال', () => busy(b, async () => { err.textContent = ''; if (!ck.checked) { err.textContent = 'ضع علامة على الإقرار أولًا'; return; } try { const u8 = await bytes(sig); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); const r = await api('POST', `s/${tok}/sign`, { name, consent: true, png: btoa(s), base: base() }, o); done(tok, r, o, true); } catch (e) { err.textContent = e.message; if (e.status === 409) client(tok, pin); } }), '', 'check');
    dock.replaceChildren(h('.await', {}, h('span.st.signed', {}, 'توقيعك في مكانه'), h('small', {}, 'بقي الاعتماد')), h('label.ck', {}, ck, h('span', {}, 'اطّلعت على المستند كاملًا وأوافق عليه، وأعتمد هذا التوقيع الإلكتروني.')), err, h('.rowb', {}, b, btn('تغيير', sign, 'sec.fit')));
  }
  // العميل يطلب تعديلًا بدل التوقيع، فتظهر ملاحظته في لوحة توتال
  function note() {
    const t = h('textarea', { id: 'note', rows: 5, maxlength: '600' }, d.note?.text || ''), err = h('p.err', { role: 'alert' });
    const b = btn('إرسال الملاحظة', () => busy(b, async () => { err.textContent = ''; try { d = await api('POST', `s/${tok}/note`, { text: t.value }, o); s.close(); render(); toast('وصلت ملاحظتك إلى توتال'); } catch (e) { err.textContent = e.message; } }), 'wide', 'chat');
    const s = sheet('ملاحظة على المستند', h('label.f', {}, 'ما الذي تريد تعديله؟', t, h('small', {}, 'تصل إلى توتال مباشرة، ويبقى الرابط صالحًا للتوقيع.')), err, b);
  }
  function sign() {
    const nm = h('input', { type: 'text', id: 'name', maxlength: '80', autocomplete: 'name', value: name }), err = h('p.err', { role: 'alert' }), p = pad({ nameInput: nm });
    const b = btn('ضع توقيعي في المستند', () => busy(b, async () => { err.textContent = ''; if (nm.value.trim().length < 3) { err.textContent = 'أدخل اسمك الكامل'; nm.focus(); return; } const c = await p.get(); if (!c) { err.textContent = 'أضف توقيعك أولًا'; return; } sig = c; name = nm.value.trim(); s.close(); render(); const i = d.fields.findIndex(f => f.type === 'sign'); els[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }), 'wide', 'check');
    const s = sheet('توقيعك', h('label.f', {}, 'الاسم الكامل', nm), p.el, err, b);
  }
  render();
}
// إيصال التوقيع مع باركود التحقق
function ticket(code, ...rows) {
  const q = h('.qr'); import('./lib/qr.js').then(m => { const M = m.matrix(`${base()}#v-${code}`), n = M.length + 6; q.innerHTML = `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="باركود التحقق"><path d="${M.flatMap((r, y) => r.map((v, x) => v ? `M${x + 3} ${y + 3}h1v1h-1z` : '')).join('')}"/></svg>`; }, () => q.remove());
  return h('.ticket', {}, h('dl', {}, rows), h('.tq', {}, q, h('div', {}, h('small', {}, 'رمز التحقق'), h('b', {}, grp(code)), h('small', {}, 'امسح الباركود للتأكد من التوقيع'))));
}
function done(tok, d, o, now) {
  const b = btn('تنزيل نسختي الموقّعة', () => busy(b, async () => save(await api('GET', `s/${tok}/file/final`, null, { ...o, raw: true }), d.title + ' - موقّع').catch(e => toast(e.message))), 'wide', 'down');
  show(...ctop(''), h('.hero', {}, h('.mark', {}, svg('check')), h('h1', {}, now ? 'تم توقيع المستند' : 'المستند موقّع'), h('p', {}, now ? 'وصلت النسخة الموقّعة إلى توتال. احتفظ بنسختك.' : 'اكتمل توقيع هذا المستند.')), h('.narrow', {}, ticket(d.vcode, row('المستند', d.title), row('الرقم المرجعي', d.ref), row('الموقّع', d.signed.name), row('وقت التوقيع', when(d.signed.at))), b, btn('التحقق من المستند', () => { location.hash = 'v-' + d.vcode; }, 'sec', 'shield'), DEMO && btn('العودة إلى لوحة توتال', () => { location.hash = ''; }, 'ghost')));
}

/* ---------- صفحة التحقق ---------- */
export async function verify(code) {
  const i = h('input', { type: 'text', id: 'vc', dir: 'ltr', autocapitalize: 'characters', autocomplete: 'off', placeholder: 'XXXX-XXXX-XXXX', value: code || '', style: 'text-align:center;letter-spacing:.08em' }), form = m => h('form.narrow', { onsubmit: e => { e.preventDefault(); const c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c) location.hash === '#v-' + c ? verify(c) : location.hash = 'v-' + c; } }, h('label.f', {}, 'رمز التحقق', i), m && h('p.err', { role: 'alert' }, m), h('button.btn', { type: 'submit' }, 'تحقّق'));
  if (!code) return show(...ctop('التحقق من مستند'), h('.hero', {}, h('.mark', {}, svg('shield')), h('h1', {}, 'التحقق من مستند موقّع'), h('p', {}, 'امسح الباركود الموجود في المستند، أو اكتب الرمز المطبوع في شهادة التوقيع.')), form());
  show(...ctop(''), h('p.boot', {}, 'جارٍ التحقق…')); let d; try { d = await api('GET', 'v/' + code); } catch (e) { return show(...ctop('التحقق من مستند'), h('.hero.bad', {}, h('.mark', {}, svg('x')), h('h1', {}, e.status === 404 ? 'لم نجد هذا المستند' : 'تعذّر التحقق'), h('p', {}, e.message)), form()); }
  const res = h('div', { role: 'status' }), f = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: async () => { if (!f.files[0]) return; const x = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.files[0].arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('') === d.hash; res.replaceChildren(h('.match.' + (x ? 'y' : 'n'), {}, x ? 'الملف مطابق للنسخة الموقّعة ولم يتغيّر.' : 'الملف مختلف عن النسخة الموقّعة: عُدّل بعد التوقيع أو ليس هو الملف نفسه.')); f.value = ''; } });
  show(...ctop('التحقق من مستند'), h('.hero', {}, h('.mark', {}, svg('check')), h('h1', {}, 'توقيع مسجّل لدى توتال'), h('p', {}, 'قارن البيانات التالية بالمستند الذي بين يديك.')), h('.narrow', {}, ticket(d.vcode, row('المستند', d.title), row(party(d).cert, d.client), row('الموقّع', d.name), row('وقت التوقيع', when(d.at)), row('الرقم المرجعي', d.ref)), h('label.drop', {}, svg('file'), 'افحص ملف PDF', h('small', {}, 'للتأكد أنه لم يُعدّل بعد التوقيع. الملف لا يغادر جهازك.'), f), res));
}
