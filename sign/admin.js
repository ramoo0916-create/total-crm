import { DEMO, FT, api, ask, base, btn, busy, bytes, copy, day, demoBar, detect, fail, grp, h, icon, ls, pad, row, save, sheet, show, svg, toast, viewer, when } from './ui.js?v=fb79f051';

const DAY = 864e5, go = x => { if (location.hash.slice(1) === x) dispatchEvent(new Event('hashchange')); else location.hash = x; };
const ST = { draft: 'مسودة', sent: 'بانتظار الفتح', viewed: 'اطّلع ولم يوقّع', changes: 'طلب تعديل', signed: 'موقّع', expired: 'انتهت المدة', cancelled: 'ملغى' };
const KIND = { contract: 'عقد', quote: 'عرض سعر', report: 'محضر', other: 'أخرى' };
const open = d => ['sent', 'viewed', 'changes'].includes(d.state);
const chip = s => h('span.st.' + s, {}, ST[s]);
const ago = t => { const s = (t - Date.now()) / 1000, f = new Intl.RelativeTimeFormat('ar-u-nu-latn', { numeric: 'auto' }), a = Math.abs(s); return a < 60 ? 'الآن' : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : a < 86400 * 30 ? f.format(Math.round(s / 86400), 'day') : day(t); };
const num = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
const docsN = n => num(n, 'مستند واحد', 'مستندان', 'مستندات', 'مستندًا');
const span = ms => { const m = ms / 6e4; return m < 60 ? num(Math.max(1, Math.round(m)), 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') : m < 2880 ? num(Math.round(m / 60), 'ساعة', 'ساعتان', 'ساعات', 'ساعة') : num(Math.round(m / 1440), 'يوم', 'يومان', 'أيام', 'يومًا'); };
const last = d => Math.max(d.signedAt || 0, d.note?.at || 0, d.viewedAt || 0, d.remindedAt || 0, d.sentAt || 0, d.created);
const link = d => `${base()}#s-${d.token}`;
const tel = p => (p || '').replace(/^\+|^00/, '').replace(/^0(5\d{8})$/, '966$1').replace(/^(5\d{8})$/, '966$1');

/* ---------- البيانات ---------- */
let D = null, P = null, timer;
const load = async () => { D = await api('GET', 'docs'); return D; };
const prefs = async () => P ||= await api('GET', 'prefs');
// ما يحتاج متابعة، الأهم أولًا
function attention(d) {
  const n = Date.now(), idle = !d.remindedAt || n - d.remindedAt > 2 * DAY;
  if (d.state === 'changes') return [0, `كتب العميل: ${d.note.text}`, 'open', 'اقرأ وردّ'];
  if (d.state === 'expired' && n - d.expires < 60 * DAY) return [1, `انتهت صلاحية الرابط ${ago(d.expires)}`, 'extend', 'تمديد'];
  if (open(d) && d.expires - n < 3 * DAY) return [2, `تنتهي صلاحية الرابط ${ago(d.expires)}`, 'extend', 'تمديد'];
  if (d.state === 'viewed' && n - d.viewedAt > 2 * DAY && idle) return [3, `فتحه ${ago(d.viewedAt)} ولم يوقّع`, 'remind', 'تذكير'];
  if (d.state === 'sent' && n - d.sentAt > 2 * DAY && idle) return [4, `أُرسل ${ago(d.sentAt)} ولم يفتحه`, 'remind', 'تذكير'];
  if (d.state === 'draft' && n - d.created > DAY) return [5, 'مسودة لم تُرسل بعد', 'edit', 'أكمل'];
  return null;
}
const FILTER = {
  all: ['الكل', () => true], attn: ['تحتاج متابعة', d => !!attention(d)], wait: ['بانتظار العميل', open], soon: ['تنتهي قريبًا', d => open(d) && d.expires - Date.now() < 7 * DAY],
  signed: ['موقّعة', d => d.state === 'signed'], draft: ['مسودات', d => d.state === 'draft'], closed: ['منتهية وملغاة', d => ['expired', 'cancelled'].includes(d.state)],
};
// آخر الأحداث المستخرجة من المستندات
const feed = docs => docs.flatMap(d => [[d.signedAt, 'signed', `وقّع ${d.signer}`], [d.note?.at, 'note', 'طلب العميل تعديلًا'], [d.viewedAt, 'open', 'فتح العميل المستند'], [d.remindedAt, 'remind', 'أُرسل تذكير'], [d.sentAt, 'sent', 'أُرسل للتوقيع']].filter(e => e[0]).map(([at, type, text]) => ({ at, type, text, d }))).sort((a, b) => b.at - a.at);
const EI = { created: 'plus', sent: 'send', open: 'eye', remind: 'bell', note: 'chat', noteDone: 'check', extend: 'clock', cancel: 'ban', signed: 'pen' };

/* ---------- الهيكل العام ---------- */
const NAV = [['', 'الرئيسية', 'home'], ['docs', 'المستندات', 'docs'], ['templates', 'القوالب', 'tpl'], ['clients', 'العملاء', 'users']];
const seen = () => +ls.get('seen') || 0, fresh = () => feed(D || []).filter(e => ['signed', 'note'].includes(e.type) && e.at > seen());
function frame(active, ...body) {
  const item = ([k, l, i], extra = '') => h('a' + extra, { href: '#' + k, onclick: e => { e.preventDefault(); go(k); }, 'aria-current': k === active ? 'page' : null }, svg(i), h('span', {}, l));
  const n = fresh().length, bell = icon('bell', n ? `الإشعارات: ${n} جديدة` : 'الإشعارات', notices); if (n) bell.append(h('b.dot', {}, String(n)));
  show(demoBar(), h('.shell', {},
    h('aside.side', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), btn('مستند جديد', () => go('new'), 'wide', 'plus'), h('nav', { 'aria-label': 'القائمة' }, NAV.map(x => item(x)), item(['v', 'التحقق من مستند', 'shield']), item(['setup', 'الإعدادات', 'gear']))),
    h('.page', {}, h('header.app', {}, h('img', { src: 'logo-white.svg', alt: 'توتال لإدارة المرافق' }), bell, h('span.m', {}, icon('gear', 'الإعدادات', () => go('setup')))), ...body),
    h('nav.tabbar', { 'aria-label': 'القائمة' }, NAV.slice(0, 2).map(x => item(x)), h('button.fab', { type: 'button', 'aria-label': 'مستند جديد', onclick: () => go('new') }, svg('plus')), NAV.slice(2).map(x => item(x)))));
  document.title = (n ? `(${n}) ` : '') + 'توقيع توتال';
}
const wait = () => D || show(h('p.boot', {}, 'جارٍ التحميل…'));
function notices() {
  const s0 = seen(), list = feed(D || []).filter(e => ['signed', 'note', 'open'].includes(e.type)).slice(0, 25); ls.set('seen', String(Date.now()));
  const s = sheet('الإشعارات', list.length ? h('ul.feed', {}, list.map(e => feedRow(e, () => s.close(), e.at > s0))) : h('p.hint', {}, 'لا توجد إشعارات بعد. يظهر هنا فتح العميل للمستند وتوقيعه وملاحظاته.'));
  document.querySelector('.dot')?.remove(); document.title = 'توقيع توتال';
}
const feedRow = (e, close, isNew) => h('li' + (isNew ? '.new' : ''), {}, h('button', { type: 'button', onclick: () => { close?.(); go('d-' + e.d.id); } }, h('span.ei.' + e.type, {}, svg(EI[e.type])), h('span', {}, h('strong', {}, e.text), h('small', {}, e.d.title)), h('time', {}, ago(e.at))));

// تحديث تلقائي كل 45 ثانية أثناء فتح اللوحة
function poll(render) {
  clearInterval(timer); const sig = x => JSON.stringify(x.map(d => [d.id, d.state, last(d)])); const here = location.hash;
  timer = setInterval(async () => {
    if (location.hash !== here) return clearInterval(timer); if (document.hidden) return; const old = D, b = sig(old || []); try { await load(); } catch { return; }
    if (sig(D) === b) return; const o = new Map(old.map(d => [d.id, d])); for (const d of D) { const p = o.get(d.id); if (d.signedAt && !p?.signedAt) toast(`وقّع ${d.signer} «${d.title}»`); else if (d.note && d.note.at !== p?.note?.at) toast(`ملاحظة جديدة على «${d.title}»`); }
    if (!document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) render();
  }, 45000);
}

/* ---------- الدخول ---------- */
function login(setup) {
  const code = h('input', { type: 'text', id: 'code', autocomplete: 'off', autocapitalize: 'none', dir: 'ltr' }), pw = h('input', { type: 'password', id: 'pw', autocomplete: setup ? 'new-password' : 'current-password', dir: 'ltr' }), err = h('p.err', { role: 'alert' });
  const b = h('button.btn.wide', { type: 'submit' }, setup ? 'تفعيل النظام' : 'دخول');
  const f = h('form.form', { onsubmit: e => { e.preventDefault(); busy(b, async () => { err.textContent = ''; try { const r = await api('POST', setup ? 'setup' : 'login', setup ? { code: code.value, password: pw.value } : { password: pw.value }); ls.set('token', r.token); D = P = null; dispatchEvent(new Event('hashchange')); } catch (x) { err.textContent = x.message; } }); } }, setup && h('label.f', {}, 'رمز التفعيل', code), h('label.f', {}, setup ? 'اختر كلمة مرور للنظام' : 'كلمة المرور', pw, setup && h('small', {}, '10 خانات على الأقل')), err, b);
  show(h('.gate', {}, h('.gate-b', {}, h('img', { src: 'logo-white.svg', alt: 'توتال لإدارة المرافق' }), h('h1', {}, 'عقود توتال، موقّعة من أي جوال')), h('.gate-f', {}, h('h2', {}, setup ? 'تفعيل نظام التوقيع' : 'تسجيل الدخول'), f)));
}

/* ---------- الرئيسية ---------- */
async function home() {
  wait(); await load(); const n = Date.now();
  const c = k => D.filter(FILTER[k][1]).length, todo = D.map(d => [d, attention(d)]).filter(x => x[1]).sort((a, b) => a[1][0] - b[1][0] || last(b[0]) - last(a[0]));
  const w = c('wait'), head = !D.length ? 'ابدأ بأول عقد' : todo.length ? `${docsN(todo.length)} ${todo.length === 1 ? 'يحتاج' : todo.length === 2 ? 'يحتاجان' : 'تحتاج'} متابعتك` : w ? `${docsN(w)} بانتظار توقيع العميل` : 'لا شيء ينتظرك الآن';
  const month = D.filter(d => d.signedAt && new Date(d.signedAt).getMonth() === new Date().getMonth() && n - d.signedAt < 32 * DAY).length;
  const tile = (v, l, k) => h('button', { type: 'button', onclick: () => go('docs-' + k) }, h('b', {}, String(v)), h('span', {}, l));
  const band = h('section.band', {}, h('.in', {}, h('h1', {}, head), h('.tiles', {}, tile(w, 'بانتظار العميل', 'wait'), tile(c('soon'), 'تنتهي خلال أسبوع', 'soon'), tile(month, 'وُقّعت هذا الشهر', 'signed'), tile(c('draft'), 'مسودات', 'draft'))), h('.bar'));
  if (!D.length) return frame('', band, h('main', {}, h('.empty', {}, h('p', {}, 'ارفع العقد، وحدّد مكان التوقيع، ثم أرسل الرابط للعميل. يوقّع من جواله بدون حساب.'), btn('مستند جديد', () => go('new'), '', 'plus')))), poll(home);
  const acts = { open: d => go('d-' + d.id), extend, remind: d => message(d, 'remind'), edit: d => go('e-' + d.id) };
  const list = h('ul.todo', {}, todo.slice(0, 5).map(([d, [p, why, act, label]]) => h('li', {}, h('button.main', { type: 'button', onclick: () => go('d-' + d.id) }, h('strong', {}, d.title), h('small', {}, d.client), h('span.why' + (p < 3 ? '.hot' : ''), {}, why)), btn(label, () => acts[act](d), 'sec.sm'))));
  // مسار التوقيع خلال 90 يومًا
  const R = D.filter(d => d.sentAt && n - d.sentAt < 90 * DAY && d.state !== 'draft'), viewed = R.filter(d => d.viewedAt || d.signedAt).length, sg = R.filter(d => d.signedAt), times = sg.map(d => d.signedAt - d.sentAt).sort((a, b) => a - b);
  const fun = (l, v) => h('div', {}, h('span', {}, l), h('i', {}, h('u', { style: `width:${R.length ? v / R.length * 100 : 0}%` })), h('b', {}, String(v)));
  const M = Array.from({ length: 6 }, (_, i) => { const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() - 5 + i); return { l: new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'short' }).format(t), v: D.filter(d => { const x = new Date(d.signedAt || 0); return d.signedAt && x.getMonth() === t.getMonth() && x.getFullYear() === t.getFullYear(); }).length }; }), mx = Math.max(1, ...M.map(m => m.v));
  const perf = R.length ? h('section', {}, h('h2', {}, sg.length ? `${Math.round(sg.length / R.length * 100)}% مما أُرسل وُقّع` : 'لم يُوقّع شيء بعد'), h('p.hint', {}, 'آخر 90 يومًا' + (times.length ? `، والمدة المعتادة حتى التوقيع ${span(times[Math.floor((times.length - 1) / 2)])}` : '')), h('.funnel', {}, fun('أُرسل', R.length), fun('فُتح', viewed), fun('وُقّع', sg.length)), D.some(d => d.signedAt) && h('.months', { role: 'img', 'aria-label': 'العقود الموقّعة شهريًا: ' + M.map(m => `${m.l} ${m.v}`).join('، ') }, M.map(m => h('div', {}, h('b', {}, m.v ? String(m.v) : ''), h('i', { style: `height:${m.v / mx * 72 + 2}px` }), h('span', {}, m.l)))), D.some(d => d.signedAt) && h('p.hint', {}, 'المستندات الموقّعة شهريًا')) : null;
  frame('', band, h('main.cols', {}, h('div', {},
    h('section', {}, h('.sec-h', {}, h('h2', {}, 'يحتاج متابعتك'), todo.length > 5 && h('button.link-b', { type: 'button', onclick: () => go('docs-attn') }, `عرض الكل (${todo.length})`)), todo.length ? list : h('p.calm', {}, svg('check'), 'لا توجد مستندات متأخرة أو روابط تنتهي قريبًا.')), perf),
    h('section', {}, h('.sec-h', {}, h('h2', {}, 'آخر النشاط'), h('button.link-b', { type: 'button', onclick: () => go('docs') }, 'كل المستندات')), feed(D).length ? h('ul.feed', {}, feed(D).slice(0, 8).map(e => feedRow(e))) : h('p.hint', {}, 'يظهر هنا ما يحدث بعد إرسال أول مستند.'))));
  poll(home);
}

/* ---------- قائمة المستندات ---------- */
const V = { q: '', sort: 'last', kind: '', pick: false, sel: new Set() };
async function docs(k = 'all') {
  if (!FILTER[k]) k = 'all'; wait(); await load(); V.sel.clear();
  const list = h('.list'), bulk = h('.bulk', { hidden: true }), tabs = h('.tabs', { role: 'tablist' }, Object.entries(FILTER).map(([x, [l, f]]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(x === k), onclick: () => go(x === 'all' ? 'docs' : 'docs-' + x) }, l + ' ', h('b', {}, String(D.filter(f).length)))));
  const cur = () => { const q = V.q.trim().toLowerCase(); return D.filter(FILTER[k][1]).filter(d => (!V.kind || d.kind === V.kind) && (!q || [d.title, d.client, d.ref, d.signer, d.phone].join(' ').toLowerCase().includes(q))).sort((a, b) => V.sort === 'client' ? a.client.localeCompare(b.client, 'ar') : V.sort === 'expires' ? (a.expires || 9e15) - (b.expires || 9e15) : V.sort === 'created' ? b.created - a.created : last(b) - last(a)); };
  const quick = d => d.state === 'draft' ? ['أكمل', () => go('e-' + d.id)] : d.state === 'signed' ? ['تنزيل', e => busy(e.currentTarget, () => get(d, 'final'))] : d.state === 'expired' ? ['تمديد', () => extend(d)] : d.state === 'changes' ? ['الملاحظة', () => go('d-' + d.id)] : open(d) ? ['تذكير', () => message(d, 'remind')] : ['إعادة الإرسال', () => go('e-' + d.id)];
  const pickBar = () => { bulk.hidden = !V.sel.size; bulk.replaceChildren(h('strong', {}, `المحدد: ${V.sel.size}`), btn('تصدير', () => csv(D.filter(d => V.sel.has(d.id))), 'sec.sm', 'sheet'), btn('حذف', async () => { const s = D.filter(d => V.sel.has(d.id)), g = s.filter(d => d.signedAt).length; if (!await ask(`حذف ${docsN(s.length)}؟`, g ? `بينها ${num(g, 'مستند موقّع', 'مستندان موقّعان', 'مستندات موقّعة', 'مستندًا موقّعًا')}. سيتوقف باركود التحقق فيها نهائيًا، فنزّل نسخها أولًا.` : 'لا يمكن التراجع عن الحذف.', 'حذف نهائي', true)) return; for (const d of s) await api('DELETE', 'docs/' + d.id).catch(e => toast(e.message)); docs(k); }, 'red.sm', 'erase'), btn('إلغاء التحديد', () => { V.sel.clear(); V.pick = false; fill(); }, 'ghost.sm')); };
  const fill = () => {
    const r = cur(); list.classList.toggle('pick', V.pick); pickBar();
    list.replaceChildren(r.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th.ck-c', {}, h('input', { type: 'checkbox', 'aria-label': 'تحديد الكل', checked: r.length && r.every(d => V.sel.has(d.id)), onchange: e => { r.forEach(d => e.target.checked ? V.sel.add(d.id) : V.sel.delete(d.id)); fill(); } })), ['المستند', 'العميل', 'الحالة', 'آخر تحديث', ''].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, r.map(d => { const [l, f] = quick(d); return h('tr', { onclick: e => { if (!e.target.closest('button,input,a')) V.pick ? row1.click() : go('d-' + d.id); } }, h('td.ck-c', {}, h('input', { type: 'checkbox', 'aria-label': `تحديد ${d.title}`, checked: V.sel.has(d.id), onchange: e => { e.target.checked ? V.sel.add(d.id) : V.sel.delete(d.id); pickBar(); } })), h('td.t', {}, h('a', { href: '#d-' + d.id }, d.title), h('small', {}, `${KIND[d.kind]} · ${d.ref}`)), h('td.c', {}, d.client), h('td.s', {}, chip(d.state)), h('td.u', {}, h('span', {}, ago(last(d))), open(d) && h('small', {}, `ينتهي ${ago(d.expires)}`)), h('td.a', {}, btn(l, f, 'sec.sm'))); }))) :
      h('.empty', {}, h('p', {}, D.length ? 'لا توجد مستندات بهذه الشروط.' : 'لم ترفع أي مستند بعد.'), D.length ? btn('مسح البحث والتصفية', () => { V.q = V.kind = ''; go('docs'); docs(); }, 'sec') : btn('مستند جديد', () => go('new'), '', 'plus')));
    if (V.pick) list.querySelectorAll('tbody tr').forEach(tr => tr.addEventListener('click', e => { if (!e.target.closest('button,input,a')) { e.stopImmediatePropagation(); tr.querySelector('input').click(); } }, true));
  }, row1 = { click() {} };
  const sel = (id, label, opts, val, on) => h('select', { id, 'aria-label': label, onchange: e => { on(e.target.value); fill(); } }, opts.map(([v, l]) => h('option', { value: v, selected: v === val }, l)));
  frame('docs', h('main', {}, h('.head', {}, h('h1', {}, 'المستندات'), h('.rowb', {}, h('span.m', {}, btn('تحديد', () => { V.pick = !V.pick; if (!V.pick) V.sel.clear(); fill(); }, 'ghost.sm')), btn('تصدير القائمة', () => csv(cur()), 'sec.sm', 'sheet'))),
    h('.filters', {}, h('.search', {}, svg('search'), h('input', { type: 'search', id: 'q', placeholder: 'العنوان أو العميل أو الرقم', 'aria-label': 'بحث في المستندات', value: V.q, oninput: e => { V.q = e.target.value; fill(); } })), sel('kind', 'النوع', [['', 'كل الأنواع'], ...Object.entries(KIND)], V.kind, v => { V.kind = v; }), sel('sort', 'الترتيب', [['last', 'الأحدث نشاطًا'], ['created', 'الأحدث إضافة'], ['expires', 'الأقرب انتهاءً'], ['client', 'اسم العميل']], V.sort, v => { V.sort = v; })), tabs, list, bulk));
  fill(); tabs.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); poll(() => docs(k));
}
function csv(r) {
  if (!r.length) return toast('لا توجد مستندات للتصدير'); const f = t => t ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Riyadh', dateStyle: 'short', timeStyle: 'short' }).format(t) : '';
  // منع تنفيذ معادلات Excel من نص أدخله عميل
  const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  save(new TextEncoder().encode('\ufeff' + [['العنوان', 'النوع', 'العميل', 'الجوال', 'الرقم المرجعي', 'الحالة', 'أُضيف', 'أُرسل', 'فُتح', 'وُقّع', 'الموقّع', 'التذكيرات'], ...r.map(d => [d.title, KIND[d.kind], d.client, d.phone, d.ref, ST[d.state], f(d.created), f(d.sentAt), f(d.viewedAt), f(d.signedAt), d.signer, d.reminders])].map(x => x.map(q).join(',')).join('\r\n')), 'مستندات توتال ' + f(Date.now()).slice(0, 10), 'csv');
}
const get = async (d, k) => { try { await save(await api('GET', `docs/${d.id}/file/${k}`, null, { raw: true }), d.title + (k === 'final' ? ' - موقّع' : '')); } catch (e) { toast(e.message); } };

/* ---------- الرسائل والتمديد ---------- */
async function message(d, type) {
  let p; try { p = await prefs(); } catch (e) { return toast(e.message); }
  const fill = t => t.replaceAll('{العميل}', d.client).replaceAll('{المستند}', d.title).replaceAll('{الرابط}', link(d)), t = h('textarea', { id: 'msg', rows: 8 }, fill(p[type]));
  const sent = async () => { if (type === 'remind') { await api('POST', `docs/${d.id}/remind`).catch(() => {}); D = null; } s.close(); if (type === 'remind') { toast('سُجّل التذكير'); dispatchEvent(new Event('hashchange')); } };
  const wa = h('a.btn.wa', { target: '_blank', rel: 'noopener', href: '#', onclick: () => { wa.href = `https://wa.me/${tel(d.phone)}?text=${encodeURIComponent(t.value)}`; setTimeout(sent, 300); } }, 'فتح واتساب');
  const s = sheet(type === 'remind' ? 'تذكير العميل' : 'إرسال للعميل', h('p.hint', {}, d.phone ? `إلى ${d.client}، ${d.phone}` : `لم تُسجّل رقم ${d.client}، وستختار المحادثة من واتساب.`), h('label.f', {}, 'نص الرسالة', t), d.pin && h('p.hint', {}, `رمز الدخول ${d.pin}، أرسله في رسالة منفصلة.`), h('.rowb', {}, wa, btn('نسخ النص', async () => { await copy(t.value); sent(); }, 'sec', 'copy')));
}
function extend(d) {
  const go1 = n => async e => busy(e.currentTarget, async () => { try { await api('POST', `docs/${d.id}/extend`, { days: n }); D = null; s.close(); toast('مُدّد الرابط، ويعمل نفس الرابط السابق'); dispatchEvent(new Event('hashchange')); } catch (x) { toast(x.message); } });
  const s = sheet('تمديد صلاحية الرابط', h('p', {}, 'يبقى نفس الرابط عند العميل، ولا تحتاج إرساله من جديد.'), h('.stack', {}, [[7, 'أسبوع'], [14, 'أسبوعان'], [30, '30 يومًا']].map(([n, l], i) => btn(l, go1(n), i === 1 ? 'wide' : 'wide.sec'))));
}

/* ---------- مستند جديد ---------- */
let pre = null; // مستند سابق نستبدله بنسخة معدّلة
const steps = n => h('ol.steps', {}, ['الملف والعميل', 'أماكن التوقيع', 'الإرسال'].map((l, i) => h('li' + (i < n ? '.ok' : ''), { 'aria-current': i === n ? 'step' : null }, h('b', {}, i < n ? svg('check') : String(i + 1)), h('span', {}, l))));
const clients = () => { const m = new Map(); for (const d of D || []) { const c = m.get(d.client) || { name: d.client, phone: '', n: 0, wait: 0, signed: 0, last: 0 }; c.phone ||= d.phone; c.n++; if (open(d)) c.wait++; if (d.signedAt) c.signed++; c.last = Math.max(c.last, last(d)); m.set(d.client, c); } return [...m.values()].sort((a, b) => b.last - a.last); };
async function create(tplId) {
  wait(); const [T] = await Promise.all([api('GET', 'templates'), D || load()]); let f, src = T.find(t => t.id === tplId)?.id || null; const C = clients();
  const inp = (id, o) => h('input', { type: 'text', id, ...o }), title = inp('title', { maxlength: '120' }), client = inp('client', { maxlength: '80', list: 'cl', autocomplete: 'off', oninput: () => { const c = C.find(c => c.name === client.value); if (c?.phone && !phone.value) phone.value = c.phone; } }), phone = h('input', { type: 'tel', id: 'phone', dir: 'ltr', placeholder: '05xxxxxxxx' }), err = h('p.err', { role: 'alert' });
  client.setAttribute('list', 'cl'); const kind = h('select', { id: 'kind' }, Object.entries(KIND).map(([v, l]) => h('option', { value: v }, l)));
  const lab = h('span', {}, 'اختر ملف PDF أو اسحبه هنا'), sub = h('small', {}, 'حتى 10 ميجابايت. احفظ ملف Word بصيغة PDF أولًا.'), file = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: () => take(file.files[0]) });
  const take = x => { if (!x) return; f = x; src = null; lab.textContent = x.name; sub.textContent = x.size < 1048576 ? Math.ceil(x.size / 1024) + ' كيلوبايت' : (x.size / 1048576).toFixed(1) + ' ميجابايت'; drop.classList.add('on'); tl?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); if (!title.value || title.dataset.auto) { title.value = x.name.replace(/\.pdf$/i, '').replace(/_+/g, ' '); title.dataset.auto = 1; } };
  const drop = h('label.drop', { ondragover: e => { e.preventDefault(); drop.classList.add('on'); }, ondragleave: () => f || drop.classList.remove('on'), ondrop: e => { e.preventDefault(); take(e.dataTransfer.files[0]); } }, svg('file'), lab, sub, file);
  const use = t => { src = t.id; f = null; lab.textContent = 'اختر ملف PDF أو اسحبه هنا'; drop.classList.remove('on'); kind.value = t.kind; if (!title.value || title.dataset.auto) { title.value = t.title; title.dataset.auto = 1; } tl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === src))); };
  const tl = T.length ? h('.tpl-pick', {}, T.map(t => h('button', { type: 'button', 'data-id': t.id, 'aria-pressed': 'false', onclick: () => use(t) }, svg('tpl'), h('span', {}, t.title), h('small', {}, KIND[t.kind])))) : null;
  title.addEventListener('input', () => delete title.dataset.auto);
  const old = pre, stop = h('input', { type: 'checkbox', id: 'stop', checked: true }); pre = null; if (old) { title.value = old.title; client.value = old.client; phone.value = old.phone || ''; kind.value = old.kind || 'contract'; }
  const b = h('button.btn', { type: 'submit' }, 'التالي: أماكن التوقيع');
  const form = h('form.form.wide-f', { onsubmit: e => { e.preventDefault(); busy(b, async () => { err.textContent = ''; const m = { title: title.value, client: client.value, phone: phone.value, kind: kind.value }; try { if (!src && !f) throw new Error('اختر ملف PDF' + (T.length ? ' أو قالبًا' : '')); if (f?.size > 10485760) throw new Error('حجم الملف أكبر من 10 ميجابايت'); const r = src ? await api('POST', 'docs/from/' + src, m) : await api('POST', 'docs?' + new URLSearchParams(m), new Uint8Array(await f.arrayBuffer())); if (old && stop.checked) await api('POST', `docs/${old.id}/cancel`).catch(() => {}); D = null; go('e-' + r.id); } catch (x) { err.textContent = x.message; } }); } },
    tl && h('.f', {}, h('span', {}, 'ابدأ من قالب جاهز'), tl), tl && h('p.or', {}, 'أو ارفع ملفًا'), drop, h('label.f', {}, 'عنوان المستند', title), h('.two', {}, h('label.f', {}, 'اسم العميل', client), h('label.f', {}, 'جوال العميل (اختياري)', phone)), h('label.f', {}, 'النوع', kind), h('datalist', { id: 'cl' }, C.map(c => h('option', { value: c.name }))), old && h('label.ck', {}, stop, h('span', {}, 'إيقاف رابط النسخة السابقة حتى لا يوقّعها العميل')), err, b);
  frame('new', h('main.mid', {}, h('.head', {}, h('h1', {}, 'مستند جديد')), steps(0), form)); if (src) use(T.find(t => t.id === src));
}

/* ---------- محرر أماكن التوقيع ---------- */
async function editor(id) {
  show(h('p.boot', {}, 'جارٍ فتح المستند…')); let d, raw, pages; const box = h('.doc.edit');
  try { [d, raw] = await Promise.all([api('GET', 'docs/' + id), api('GET', `docs/${id}/file/orig`, null, { raw: true })]); } catch (e) { return fail(e, () => go('docs')); }
  if (d.signed) return go('d-' + id);
  const fresh = d.status === 'draft' && !d.fields.length;
  let F = d.fields.map(f => ({ ...f })), sel = null, place = null, dirty = false;
  const dock = h('div'), keep = async () => { if (dirty && d.status !== 'sent') { dirty = false; await api('PUT', `docs/${id}/fields`, { fields: F }).catch(() => {}); } };
  addEventListener('hashchange', keep, { once: true });
  show(h('.etop', {}, icon('x', 'إغلاق المحرر', async () => { await keep(); go('d-' + id); }), h('div', {}, h('strong', {}, d.title), h('small', {}, d.client)), steps(1)), h('.bar'), demoBar(), h('.intro', {}, open(d) && h('p.warn', {}, 'إصدار رابط جديد يوقف الرابط الحالي عند العميل.'), h('p.hint', {}, 'اختر نوع الخانة ثم المس مكانها في الصفحة. اسحبها لنقلها، ومن الدائرة لتغيير حجمها.')), box, h('.dock', {}, dock));
  try { pages = await viewer(box, raw); } catch { return fail(new Error('تعذّر عرض الملف'), () => go('docs')); }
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



async function send(d, F) {
  if (!F.some(f => f.type === 'sign')) return toast('حدّد مكان توقيع العميل أولًا'); const p = await prefs().catch(() => ({ days: 30, tsign: true, stamp: true })), miss = ['tsign', 'stamp'].filter(t => !p[t] && F.some(f => f.type === t)).map(t => FT[t]), n = F.filter(f => f.type === 'sign').length, opts = [[7, 'أسبوع'], [14, 'أسبوعان'], [30, '30 يومًا'], [90, '3 أشهر']];
  if (!opts.some(o => o[0] === p.days)) opts.push([p.days, `${p.days} يومًا`]);
  const days = h('select', { id: 'days' }, opts.map(([v, l]) => h('option', { value: String(v), selected: v === p.days }, l))), pin = h('input', { type: 'text', id: 'pin', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'off', placeholder: 'مثال: 4821', value: d.pin || '' }), err = h('p.err', { role: 'alert' });
  const b = btn('إنشاء الرابط', () => busy(b, async () => { err.textContent = ''; try { await api('POST', `docs/${d.id}/send`, { fields: F, days: +days.value, pin: pin.value.trim() }); D = null; d.status = 'sent'; s.close(); just = d.id; go('d-' + d.id); } catch (e) { err.textContent = e.message; } }), 'wide', 'send');
  const s = sheet('مراجعة وإرسال', steps(2), h('dl', {}, row('المستند', d.title), row('العميل', [d.client, d.phone].filter(Boolean).join('، ')), row('توقيع العميل في', num(n, 'موضع واحد', 'موضعين', 'مواضع', 'موضعًا'))), miss.length && h('p.hint', {}, `لم تُضف ${miss.join(' و')} في الإعدادات. يمكنك الإرسال الآن، ولن تظهر الخانة للعميل.`), h('.two', {}, h('label.f', {}, 'صلاحية الرابط', days), h('label.f', {}, 'رمز دخول (اختياري)', pin)), h('p.hint', {}, 'رمز الدخول يحمي العقد إذا وصل الرابط لغير العميل. أرسله في رسالة منفصلة.'), err, b);
}

/* ---------- صفحة المستند ---------- */
let just = null;
async function detail(id) {
  wait(); let d; try { d = await api('GET', 'docs/' + id); if (!D) await load(); } catch (e) { if (e.status === 404) { toast(e.message); return go('docs'); } throw e; }
  const st = d.state, act = h('.acts'), first = just === id; just = null; const again = () => { D = null; detail(id); }, add = (...a) => act.append(btn(...a));
  if (open(d)) { add(d.reminders || !first ? 'تذكير العميل' : 'إرسال عبر واتساب', () => message(d, first ? 'send' : 'remind'), 'wa', 'chat'); add('نسخ الرابط', () => copy(link(d)), 'sec', 'copy'); }
  if (st === 'signed') { add('تنزيل النسخة الموقّعة', e => busy(e.currentTarget, () => get(d, 'final')), '', 'down'); add('صفحة التحقق', () => go('v-' + d.vcode), 'sec', 'shield'); }
  if (st === 'draft') add('تحديد أماكن التوقيع وإرسال', () => go('e-' + id), '', 'pen');
  if (st === 'expired') { add('تمديد الرابط', () => extend(d), '', 'clock'); add('رابط جديد', () => go('e-' + id), 'sec', 'send'); }
  if (st === 'cancelled') add('إعادة الإرسال برابط جديد', () => go('e-' + id), '', 'send');
  if (DEMO && open(d)) add('افتح كأنك العميل', () => go('s-' + d.token), 'ghost', 'eye');
  const path = [['أُنشئ', d.created], ['أُرسل', d.sentAt && st !== 'draft' && d.sentAt], ['فُتح', d.viewed], ['وُقّع', d.signed?.at]];
  const E = [{ type: 'created', at: d.created }, ...(d.events || [])]; if (d.sentAt && !E.some(e => e.type === 'sent')) E.push({ type: 'sent', at: d.sentAt }); if (d.viewed && !E.some(e => e.type === 'open')) E.push({ type: 'open', at: d.viewed }); if (d.signed) E.push({ type: 'signed', at: d.signed.at });
  const ET = { created: () => 'أُنشئ المستند', sent: e => e.again ? 'أُرسل من جديد برابط جديد' : 'أُنشئ رابط التوقيع', open: e => 'فتح العميل المستند' + (e.device && e.device !== 'غير معروف' ? ` من ${e.device}` : ''), remind: () => 'أُرسل تذكير للعميل', note: e => `كتب العميل: ${e.text}`, noteDone: () => 'عولجت ملاحظة العميل', extend: e => `مُدّد الرابط ${num(e.days, 'يومًا', 'يومين', 'أيام', 'يومًا')}`, cancel: () => 'أُلغي الرابط', signed: () => `وقّع ${d.signed.name}` + (d.signed.device && d.signed.device !== 'غير معروف' ? ` من ${d.signed.device}` : '') };
  const memo = h('textarea', { id: 'memo', rows: 3, maxlength: '1000', placeholder: 'لا يراها العميل' }, d.memo || ''); memo.addEventListener('change', () => api('PUT', `docs/${id}/meta`, { memo: memo.value }).then(() => toast('حُفظت الملاحظة'), e => toast(e.message)));
  const menu = () => { const it = (l, i, f, c = '') => h('button' + c, { type: 'button', onclick: () => { s.close(); f(); } }, svg(i), l), s = sheet('خيارات المستند', h('.menu', {}, it('تعديل البيانات', 'pen', () => editMeta(d, again)), open(d) && it('تعديل المواضع وإصدار رابط جديد', 'send', () => go('e-' + id)), open(d) && it('تمديد الصلاحية', 'clock', () => extend(d)), d.fields.length > 0 && it('حفظ كقالب', 'tpl', () => saveTpl(d)), it('نسخة جديدة لعميل آخر', 'copy', () => dup(d)), it('تنزيل الملف الأصلي', 'down', () => get(d, 'orig')),
    open(d) && it('إلغاء الرابط', 'ban', async () => { if (await ask('إلغاء الرابط؟', 'لن يستطيع العميل فتح المستند أو توقيعه بهذا الرابط.', 'إلغاء الرابط', true)) { await api('POST', `docs/${id}/cancel`).catch(e => toast(e.message)); again(); } }, '.del'),
    !open(d) && it('حذف المستند', 'erase', async () => { if (await ask('حذف المستند؟', d.signed ? 'سيُحذف نهائيًا، ولن يعمل باركود التحقق في النسخ الموجودة عند العميل. نزّل النسخة الموقّعة أولًا.' : 'لا يمكن التراجع عن الحذف.', 'حذف نهائي', true)) { try { await api('DELETE', 'docs/' + id); D = null; go('docs'); } catch (e) { toast(e.message); } } }, '.del'))); };
  const pv = h('.doc.mini'), prev = h('section.prev', {}, h('.sec-h', {}, h('h2', {}, d.signed ? 'النسخة الموقّعة' : 'المستند'), h('small.hint', {}, num(d.pages.length, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'))), pv);
  frame('docs', h('main', {}, h('.crumb', {}, h('button.link-b', { type: 'button', onclick: () => go('docs') }, svg('back'), 'المستندات')), h('.head.dh', {}, h('div', {}, chip(st), h('h1', {}, d.title), h('p.hint', {}, `${KIND[d.kind || 'contract']} · ${d.client} · ${d.ref}`)), icon('more', 'خيارات المستند', menu)), act,
    d.note && !d.signed && h('.note', {}, h('strong', {}, `ملاحظة العميل ${ago(d.note.at)}`), h('p', {}, d.note.text), h('.rowb', {}, btn('ارفع نسخة معدّلة', () => { pre = d; go('new'); }, 'sm'), btn('عولجت', async () => { await api('DELETE', `docs/${id}/note`).catch(e => toast(e.message)); again(); }, 'sec.sm.fit'))),
    h('ol.path', {}, path.map(([l, t]) => h('li' + (t ? '.ok' : ''), {}, h('b', {}, t && svg('check')), h('span', {}, l), h('small', {}, t ? ago(t) : '')))),
    h('.dcols', {}, h('div', {}, h('section', {}, h('h2', {}, 'التفاصيل'), h('dl', {}, row('الجوال', d.phone), row('الموقّع', d.signed?.name), row('وقت التوقيع', d.signed && when(d.signed.at)), row('الجهاز', d.signed && [d.signed.device, d.signed.ip].filter(x => x && x !== 'غير معروف').join(' · ')), row('رمز التحقق', d.signed && grp(d.vcode)), row('ينتهي الرابط', open(d) && when(d.expires)), row('رمز الدخول', open(d) && d.pin), row('التذكيرات', d.reminders ? `${d.reminders}، آخرها ${d.remindedAt ? ago(d.remindedAt) : 'قبل الرابط الحالي'}` : null), row('أُضيف', when(d.created)))),
      h('section', {}, h('h2', {}, 'سجل النشاط'), h('ul.log', {}, E.sort((a, b) => b.at - a.at).map(e => h('li', {}, h('span.ei.' + e.type, {}, svg(EI[e.type])), h('span', {}, ET[e.type]?.(e) || e.type, h('small', {}, when(e.at))))))), h('section', {}, h('label.f', {}, 'ملاحظة داخلية', memo))), prev)));
  if (first) toast('الرابط جاهز للإرسال');
  try { await viewer(pv, await api('GET', `docs/${id}/file/${d.signed ? 'final' : 'orig'}`, null, { raw: true })); } catch { pv.replaceChildren(h('p.hint', {}, 'تعذّر عرض الملف. يمكنك تنزيله من الخيارات.')); }
}
function editMeta(d, done) {
  const t = h('input', { type: 'text', id: 'mt', maxlength: '120', value: d.title, disabled: !!d.signed }), c = h('input', { type: 'text', id: 'mc', maxlength: '80', value: d.client, disabled: !!d.signed }), p = h('input', { type: 'tel', id: 'mp', dir: 'ltr', value: d.phone || '' }), k = h('select', { id: 'mk' }, Object.entries(KIND).map(([v, l]) => h('option', { value: v, selected: v === (d.kind || 'contract') }, l))), err = h('p.err', { role: 'alert' });
  const b = btn('حفظ', () => busy(b, async () => { try { await api('PUT', `docs/${d.id}/meta`, { title: t.value, client: c.value, phone: p.value, kind: k.value, memo: d.memo }); s.close(); done(); } catch (e) { err.textContent = e.message; } }), 'wide');
  const s = sheet('تعديل البيانات', d.signed && h('p.hint', {}, 'العنوان واسم العميل ثابتان بعد التوقيع.'), h('label.f', {}, 'العنوان', t), h('label.f', {}, 'العميل', c), h('label.f', {}, 'الجوال', p), h('label.f', {}, 'النوع', k), err, b);
}
function saveTpl(d) {
  const t = h('input', { type: 'text', id: 'tn', maxlength: '120', value: d.title }), err = h('p.err', { role: 'alert' }), b = btn('حفظ القالب', () => busy(b, async () => { try { await api('POST', 'templates/from/' + d.id, { title: t.value }); s.close(); toast('حُفظ القالب'); } catch (e) { err.textContent = e.message; } }), 'wide', 'tpl');
  const s = sheet('حفظ كقالب', h('p', {}, 'يُحفظ الملف الأصلي مع أماكن التوقيع، لتستخدمه مع عملاء آخرين دون إعادة التحديد.'), h('label.f', {}, 'اسم القالب', t), err, b);
}
function dup(d) {
  const c = h('input', { type: 'text', id: 'dc', maxlength: '80' }), p = h('input', { type: 'tel', id: 'dp', dir: 'ltr' }), t = h('input', { type: 'text', id: 'dt', maxlength: '120', value: d.title }), err = h('p.err', { role: 'alert' });
  const b = btn('إنشاء النسخة', () => busy(b, async () => { try { const r = await api('POST', 'docs/from/' + d.id, { title: t.value, client: c.value, phone: p.value, kind: d.kind }); D = null; s.close(); go('e-' + r.id); } catch (e) { err.textContent = e.message; } }), 'wide'), s = sheet('نسخة لعميل آخر', h('p.hint', {}, 'نفس الملف ونفس أماكن التوقيع. تأكد أن نص العقد لا يحمل اسم العميل السابق.'), h('label.f', {}, 'العنوان', t), h('label.f', {}, 'اسم العميل', c), h('label.f', {}, 'الجوال (اختياري)', p), err, b);
}

/* ---------- القوالب والعملاء ---------- */
async function templates() {
  wait(); const [T] = await Promise.all([api('GET', 'templates'), D || load()]);
  const menu = t => { const n = h('input', { type: 'text', id: 'rn', maxlength: '120', value: t.title }), s = sheet('تعديل القالب', h('label.f', {}, 'اسم القالب', n), h('.rowb', {}, btn('حفظ', async () => { try { await api('PUT', 'templates/' + t.id, { title: n.value }); s.close(); templates(); } catch (e) { toast(e.message); } }), btn('حذف القالب', async () => { s.close(); if (await ask('حذف القالب؟', 'المستندات التي أُنشئت منه تبقى كما هي.', 'حذف', true)) { await api('DELETE', 'templates/' + t.id).catch(e => toast(e.message)); templates(); } }, 'red'))); };
  frame('templates', h('main', {}, h('.head', {}, h('h1', {}, 'القوالب')), T.length ? h('ul.cards', {}, T.map(t => h('li', {}, h('.sheetpic', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('u')), h('div', {}, h('strong', {}, t.title), h('small', {}, `${KIND[t.kind]} · ${num(t.pages, 'صفحة', 'صفحتان', 'صفحات', 'صفحة')} · ${t.used ? 'استُخدم ' + num(t.used, 'مرة', 'مرتين', 'مرات', 'مرة') : 'لم يُستخدم بعد'}`), h('.rowb', {}, btn('استخدام', () => go('new-' + t.id), 'sm'), btn('تعديل', () => menu(t), 'ghost.sm.fit')))))) :
    h('.empty', {}, h('p', {}, 'القالب يحفظ العقد وأماكن التوقيع معًا، فترسله لعميل جديد في خطوتين. افتح أي مستند واختر «حفظ كقالب» من الخيارات.'), btn('عرض المستندات', () => go('docs'), 'sec'))));
}
async function people() {
  wait(); await load(); const C = clients(), box = h('ul.people'), fill = q => { const r = C.filter(c => (c.name + c.phone).toLowerCase().includes(q.trim().toLowerCase())); box.replaceChildren(...(r.length ? r.map(c => h('li', {}, h('button.main', { type: 'button', onclick: () => { V.q = c.name; V.kind = ''; go('docs'); } }, h('strong', {}, c.name), h('small', {}, [docsN(c.n), c.wait && `${c.wait} بانتظار التوقيع`, c.signed && `${c.signed} موقّع`].filter(Boolean).join(' · ')), h('small', {}, `آخر نشاط ${ago(c.last)}`)), c.phone && h('a.icon', { href: 'https://wa.me/' + tel(c.phone), target: '_blank', rel: 'noopener', 'aria-label': `واتساب ${c.name}` }, svg('chat')))) : [h('li.empty', {}, C.length ? 'لا يوجد عميل بهذا الاسم.' : 'تظهر أسماء العملاء هنا تلقائيًا من مستنداتك.')])); };
  frame('clients', h('main', {}, h('.head', {}, h('h1', {}, 'العملاء')), C.length > 4 && h('.search', {}, svg('search'), h('input', { type: 'search', id: 'cq', placeholder: 'اسم العميل أو جواله', 'aria-label': 'بحث في العملاء', oninput: e => fill(e.target.value) })), box)); fill('');
}

/* ---------- الإعدادات ---------- */
async function setup() {
  wait(); const [p] = await Promise.all([prefs(), D || load()]);
  const slot = (k, l, tip) => {
    const im = h('.im', {}, 'لم يُضف'), rm = btn('حذف', async () => {
      if (!await ask(`حذف ${l}؟`, 'لن يُدرج في العقود الجديدة. العقود الموقّعة تبقى كما هي، والروابط التي أرسلتها تحتفظ به حتى تصدر رابطًا جديدًا.', 'حذف', true)) return;
      try { await api('DELETE', 'assets/' + k); P = null; empty(); toast(`حُذف ${l}`); } catch (e) { toast(e.message); }
    }, 'ghost.del-b'), empty = () => { im.replaceChildren('لم يُضف'); rm.hidden = true; };
    const ld = () => api('GET', 'assets/' + k, null, { raw: true }).then(u => { im.replaceChildren(h('img', { alt: l, src: URL.createObjectURL(new Blob([u], { type: 'image/png' })) })); rm.hidden = false; }, empty);
    p[k] ? ld() : empty(); return h('.asset', {}, im, h('div', {}, h('h3', {}, l), h('p.hint', {}, tip), btn('إضافة أو تغيير', () => { const q = pad({ typed: false }), b = btn('حفظ', () => busy(b, async () => { const c = await q.get(); if (!c) return toast('ارسم أو اختر صورة أولًا'); try { await api('PUT', 'assets/' + k, await bytes(c)); P = null; d.close(); ld(); toast('تم الحفظ'); } catch (e) { toast(e.message); } }), 'wide'), d = sheet(l, q.el, b); }, 'ghost'), rm)); };
  const a = h('textarea', { id: 'ps', rows: 6 }, p.send), r = h('textarea', { id: 'pr', rows: 6 }, p.remind), dy = h('input', { type: 'text', id: 'pd', inputmode: 'numeric', dir: 'ltr', value: String(p.days) }), e1 = h('p.err', { role: 'alert' });
  const sv = btn('حفظ الرسائل', () => busy(sv, async () => { e1.textContent = ''; try { P = await api('PUT', 'prefs', { send: a.value, remind: r.value, days: +dy.value }); a.value = P.send; r.value = P.remind; dy.value = P.days; toast('تم الحفظ'); } catch (e) { e1.textContent = e.message; } }));
  const o = h('input', { type: 'password', id: 'old', autocomplete: 'current-password', dir: 'ltr' }), n = h('input', { type: 'password', id: 'new', autocomplete: 'new-password', dir: 'ltr' }), err = h('p.err', { role: 'alert' });
  frame('setup', h('main.mid', {}, h('.head', {}, h('h1', {}, 'الإعدادات')), h('section', {}, h('h2', {}, 'توقيع توتال وختمها'), slot('tsign', 'توقيع توتال', 'اختياري. يُدرج في الخانة المخصصة له قبل إرسال العقد.'), slot('stamp', 'ختم توتال', 'اختياري. ارفع صورة الختم على خلفية بيضاء.')),
    h('section.form', {}, h('h2', {}, 'رسائل العميل'), h('p.hint', {}, 'يستبدل النظام {العميل} و{المستند} و{الرابط} بالبيانات الفعلية.'), h('label.f', {}, 'رسالة الإرسال', a), h('label.f', {}, 'رسالة التذكير', r), h('label.f', {}, 'صلاحية الرابط المعتادة (بالأيام)', dy), e1, sv),
    !DEMO && h('section', {}, h('form.form', { onsubmit: async e => { e.preventDefault(); err.textContent = ''; try { const x = await api('POST', 'password', { old: o.value, password: n.value }); ls.set('token', x.token); o.value = n.value = ''; toast('تغيّرت كلمة المرور'); } catch (x) { err.textContent = x.message; } } }, h('h2', {}, 'كلمة المرور'), h('label.f', {}, 'الحالية', o), h('label.f', {}, 'الجديدة', n, h('small', {}, '10 خانات على الأقل')), err, h('button.btn.sec', { type: 'submit' }, 'تغيير كلمة المرور'))),
    !DEMO && h('section', {}, btn('تسجيل الخروج', async () => { await api('POST', 'logout').catch(() => {}); ls.set('token', ''); D = P = null; go(''); dispatchEvent(new Event('hashchange')); }, 'red', 'out'))));
}

export async function admin(x) {
  clearInterval(timer);
  try {
    if (!D) { const m = await api('GET', 'me'); if (m.setup || !m.auth) return login(m.setup); }
    const [, k, a] = /^([a-z]+)?(?:-(.+))?$/.exec(x) || [];
    return await ({ docs: () => docs(a), d: () => detail(a), e: () => editor(a), new: () => create(a), templates, clients: people, setup })[k]?.() ?? (k && k !== 'home' && ['docs', 'd', 'e', 'new', 'templates', 'clients', 'setup'].includes(k) ? null : await home());
  } catch (e) { if (e.code === 'auth') { D = null; return login(false); } console.error(e); fail(e, () => admin(x)); }
}
