import { DEMO, FT, api, ask, base, btn, busy, bytes, card, copy, day, demoBar, detect, fail, grp, h, icon, line, ls, pad, row, save, sheet, show, svg, toast, viewer, when } from './ui.js?v=57f97bbe';
import { KIND, PARTY, party, toWho, who } from './kinds.js?v=57f97bbe';

const DAY = 864e5, go = x => { if (location.hash.slice(1) === x) dispatchEvent(new Event('hashchange')); else location.hash = x; };
const ST = { draft: 'مسودة', sent: 'بانتظار الفتح', viewed: 'اطّلع ولم يوقّع', changes: 'طلب تعديل', signed: 'موقّع', expired: 'انتهت المدة', cancelled: 'ملغى' };
const open = d => ['sent', 'viewed', 'changes'].includes(d.state);
const chip = s => h('span.st.' + s, {}, ST[s]);
const ago = t => { const s = (t - Date.now()) / 1000, f = new Intl.RelativeTimeFormat('ar-u-nu-latn', { numeric: 'auto' }), a = Math.abs(s); return a < 60 ? 'الآن' : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : a < 86400 * 30 ? f.format(Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY), 'day') : day(t); };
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
  if (d.state === 'changes') return [0, `كتب ${who(d)}: ${d.note.text}`, 'open', 'اقرأ وردّ'];
  if (d.state === 'expired' && n - d.expires < 60 * DAY) return [1, `انتهت صلاحية الرابط ${ago(d.expires)}`, 'extend', 'تمديد'];
  if (open(d) && d.expires - n < 3 * DAY) return [2, `تنتهي صلاحية الرابط ${ago(d.expires)}`, 'extend', 'تمديد'];
  if (d.state === 'viewed' && n - d.viewedAt > 2 * DAY && idle) return [3, `فتحه ${ago(d.viewedAt)} ولم يوقّع`, 'remind', 'تذكير'];
  if (d.state === 'sent' && n - d.sentAt > 2 * DAY && idle) return [4, `أُرسل ${ago(d.sentAt)} ولم يفتحه`, 'remind', 'تذكير'];
  if (d.state === 'draft' && n - d.created > DAY) return [5, 'مسودة لم تُرسل بعد', 'edit', 'أكمل'];
  return null;
}
const FILTER = {
  all: ['الكل', () => true], attn: ['تحتاج متابعة', d => !!attention(d)], wait: ['بانتظار التوقيع', open], soon: ['تنتهي قريبًا', d => open(d) && d.expires - Date.now() < 7 * DAY],
  signed: ['موقّعة', d => d.state === 'signed'], draft: ['مسودات', d => d.state === 'draft'], closed: ['منتهية وملغاة', d => ['expired', 'cancelled'].includes(d.state)],
};
// آخر الأحداث المستخرجة من المستندات
const feed = docs => docs.flatMap(d => [[d.signedAt, 'signed', `وقّع ${d.signer}`], [d.note?.at, 'note', `طلب ${who(d)} تعديلًا`], [d.viewedAt, 'open', `فتح ${who(d)} المستند`], [d.remindedAt, 'remind', 'أُرسل تذكير'], [d.sentAt, 'sent', 'أُرسل للتوقيع']].filter(e => e[0]).map(([at, type, text]) => ({ at, type, text, d }))).sort((a, b) => b.at - a.at);
const EI = { created: 'plus', sent: 'send', open: 'eye', remind: 'bell', note: 'chat', noteDone: 'check', extend: 'clock', cancel: 'ban', signed: 'pen' };

/* ---------- الهيكل العام ---------- */
const NAV = [['', 'الرئيسية', 'home'], ['docs', 'المستندات', 'docs'], ['templates', 'القوالب', 'tpl'], ['clients', 'الموقّعون', 'users']];
const seen = () => +ls.get('seen') || 0, fresh = () => feed(D || []).filter(e => ['signed', 'note'].includes(e.type) && e.at > seen());
function frame(active, ...body) {
  const item = ([k, l, i]) => h('a', { href: '#' + k, onclick: e => { e.preventDefault(); go(k); }, 'aria-current': k === active ? 'page' : null }, svg(i), h('span', {}, l));
  const n = fresh().length, bell = icon('bell', n ? `الإشعارات: ${n} جديدة` : 'الإشعارات', notices, '.round'); if (n) bell.append(h('b.dot', {}, String(n)));
  show(h('.bar'), demoBar(), h('.shell', {},
    h('aside.side', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), btn('مستند جديد', () => go('new'), 'wide', 'plus'), h('button.qb', { type: 'button', onclick: quick }, svg('search'), 'بحث سريع', h('span.kb', {}, /Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K')), h('nav', { 'aria-label': 'القائمة' }, NAV.map(item), h('hr'), item(['v', 'التحقق من مستند', 'shield']), item(['setup', 'الإعدادات', 'gear']))),
    h('.page', {}, h('header.app', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('span.m', {}, icon('search', 'بحث سريع', quick, '.round')), bell, h('span.m', {}, icon('gear', 'الإعدادات', () => go('setup'), '.round'))), ...body),
    h('nav.tabbar', { 'aria-label': 'القائمة' }, NAV.slice(0, 2).map(item), h('button.fab', { type: 'button', 'aria-label': 'مستند جديد', onclick: () => go('new') }, svg('plus')), NAV.slice(2).map(item))));
  document.title = (n ? `(${n}) ` : '') + 'توقيع توتال';
}
const head = (title, sub, ...acts) => h('.head', {}, h('div', {}, h('h1', {}, title), sub && h('p.hint', {}, sub)), acts.length > 0 && h('.ha', {}, ...acts));
const TINT = ['a', 'b', 'c', 'd'], initials = n => { const w = n.replace(/^(جمعية ملاك|جمعية|شركة|مجمع|مؤسسة|برج|عمارة)\s+/g, '').trim().replace(/^ال(?=..)/, ''); return [...w][0] || '؟'; };
const avatar = n => h('span.av.' + TINT[[...n].reduce((a, c) => a + c.codePointAt(0), 0) % 4], { 'aria-hidden': 'true' }, initials(n));
const wait = () => D || show(h('.bar'), h('main', { 'aria-busy': 'true', 'aria-label': 'جارٍ التحميل' }, h('.sk', {}, Array.from({ length: 6 }, () => h('i')))));
function notices() {
  const s0 = seen(), list = feed(D || []).filter(e => ['signed', 'note', 'open'].includes(e.type)).slice(0, 25); ls.set('seen', String(Date.now()));
  const s = sheet('الإشعارات', list.length ? h('ul.feed', {}, list.map(e => feedRow(e, () => s.close(), e.at > s0))) : h('p.hint', {}, 'لا توجد إشعارات بعد. يظهر هنا فتح المستندات وتوقيعها والملاحظات عليها.'));
  document.querySelector('.dot')?.remove(); document.title = 'توقيع توتال';
}
const feedRow = (e, close, isNew) => h('li' + (isNew ? '.new' : ''), {}, h('button', { type: 'button', onclick: () => { close?.(); go('d-' + e.d.id); } }, h('span.ei.' + e.type, {}, svg(EI[e.type])), h('span', {}, h('strong', {}, e.text), h('small', {}, e.d.title)), h('time', {}, ago(e.at))));

// بحث واحد في المستندات والعملاء والأوامر
function quick() {
  if (document.querySelector('dialog[open]')) return; const box = h('.qs'), run = f => () => { s.close(); f(); };
  const CMD = [['مستند جديد', 'plus', 'navy', () => go('new')], ['ما يحتاج متابعة', 'clock', 'amber', () => go('docs-attn')], ['القوالب', 'tpl', 'teal', () => go('templates')], ['الموقّعون', 'users', 'sky', () => go('clients')], ['التحقق من مستند', 'shield', 'teal', () => go('v')], ['الإعدادات', 'gear', 'grey', () => go('setup')]];
  const fill = q => { q = q.trim().toLowerCase(); const m = (...t) => t.join(' ').toLowerCase().includes(q), A = (D || []).filter(d => m(d.title, d.client, d.ref, d.signer)).sort((a, b) => last(b) - last(a)).slice(0, q ? 6 : 3), C = q ? clients().filter(c => m(c.name, c.phone)).slice(0, 3) : [], K = CMD.filter(c => m(c[0]));
    const part = (t, r) => r.length > 0 && [h('h3', {}, t), ...r]; box.replaceChildren(...[part(q ? 'المستندات' : 'آخر المستندات', A.map(d => line(avatar(d.client), 'none', d.title, d.client, chip(d.state), run(() => go('d-' + d.id))))), part('الموقّعون', C.map(c => line(avatar(c.name), 'none', c.name, `${PARTY[c.party].one} · ${docsN(c.n)}`, null, run(() => { V.q = c.name; V.kind = ''; V.party = ''; go('docs'); })))), part('انتقال سريع', K.map(([l, i, t, f]) => line(i, t, l, null, null, run(f))))].flat().filter(Boolean));
    if (!box.children.length) box.append(h('p.empty', {}, 'لا توجد نتيجة. جرّب جزءًا من العنوان أو الاسم.')); };
  const i = h('input', { type: 'search', id: 'qq', placeholder: 'مستند، اسم، أو صفحة', 'aria-label': 'بحث سريع', autocomplete: 'off', oninput: () => fill(i.value), onkeydown: e => { if (e.key === 'Enter') box.querySelector('.line')?.click(); if (e.key === 'ArrowDown') { e.preventDefault(); box.querySelector('.line')?.focus(); } } });
  box.addEventListener('keydown', e => { const L = [...box.querySelectorAll('.line')], n = L.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : NaN); if (isNaN(n)) return; e.preventDefault(); (L[n] || i).focus(); });
  const s = sheet('بحث سريع', h('.search', {}, svg('search'), i), box); fill(''); i.focus();
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK' && document.querySelector('.shell')) { e.preventDefault(); quick(); } });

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
  show(h('.gate', {}, h('.gate-b', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('h1', {}, 'مستندات توتال، موقّعة من أي جوال')), h('.gate-f', {}, h('h2', {}, setup ? 'تفعيل نظام التوقيع' : 'تسجيل الدخول'), f)));
}

/* ---------- الرئيسية ---------- */
let range = 30;
// أعمدة ما أُرسل وما وُقّع. لمس أي عمود يعرض أرقامه
function trend(days) {
  const now = Date.now(), N = { 7: 7, 30: 10, 90: 13 }[days], step = days * DAY / N, start = now - days * DAY, pick = (k, a, b) => D.filter(d => d.state !== 'draft' && d[k] >= a && d[k] < b).length;
  const B = Array.from({ length: N }, (_, i) => ({ a: start + i * step, b: start + (i + 1) * step + (i === N - 1 ? 1e4 : 0) })).map(x => ({ ...x, sent: pick('sentAt', x.a, x.b), sg: pick('signedAt', x.a, x.b) }));
  const tot = B.reduce((n, x) => n + x.sg, 0), sent = B.reduce((n, x) => n + x.sent, 0), diff = tot - pick('signedAt', start - days * DAY, start), mx = Math.max(3, ...B.map(x => Math.max(x.sent, x.sg)));
  const big = h('b', {}, String(tot)), cap = h('span', {}, 'مستندات موقّعة'), bar = (v, c, i) => h('i' + (c && '.' + c) + (v ? '' : '.z'), { style: `height:${v / mx * 88}%;animation-delay:${i * 22}ms` });
  const bars = h('.bars', { role: 'img', 'aria-label': `وُقّع ${tot} وأُرسل ${sent} خلال ${days} يومًا` }, B.map((x, i) => h('.bk', {}, bar(x.sent, '', i), bar(x.sg, 'g', i))));
  const at = e => { const r = bars.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.floor((r.right - e.clientX) / r.width * N))); [...bars.children].forEach((b, j) => b.classList.toggle('on', j === i)); big.textContent = String(B[i].sg); cap.textContent = `${days === 7 ? day(B[i].a) : `${day(B[i].a)} إلى ${day(B[i].b)}`}، أُرسل ${B[i].sent}`; };
  const off = () => { [...bars.children].forEach(b => b.classList.remove('on')); big.textContent = String(tot); cap.textContent = 'مستندات موقّعة'; };
  bars.addEventListener('pointerdown', at); bars.addEventListener('pointermove', at); for (const n of ['pointerleave', 'pointercancel']) bars.addEventListener(n, off);
  const el = h('.heroc', {}, h('.hr', {}, h('div', {}, cap, big), h('.seg', { role: 'tablist', 'aria-label': 'الفترة' }, [[7, 'أسبوع'], [30, 'شهر'], [90, '3 أشهر']].map(([v, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(v === days), onclick: () => { range = v; el.replaceWith(trend(v)); } }, l)))), bars,
    h('.ax', {}, h('span', {}, day(start)), h('span', {}, 'اليوم')), h('.hf', {}, h('span.lg.ax', {}, h('i.x1'), 'وُقّع', h('i.x2'), 'أُرسل'), h('span.delta' + (diff > 0 ? '.up' : ''), {}, diff ? `${Math.abs(diff)} ${diff > 0 ? 'أكثر' : 'أقل'} من الفترة السابقة` : 'مثل الفترة السابقة')));
  return el;
}
function dist() {
  const S = [['موقّعة', 'k1', 'signed'], ['بانتظار التوقيع', 'k2', 'wait'], ['مسودات', 'k3', 'draft'], ['منتهية وملغاة', 'k4', 'closed']].map(x => [...x, D.filter(FILTER[x[2]][1]).length]);
  return h('section.o4', {}, h('.sec-h', {}, h('h2', {}, 'حالة المستندات'), h('span.hint', {}, docsN(D.length))), h('.card.dist', {}, h('.dbar', { 'aria-hidden': 'true' }, S.filter(x => x[3]).map(x => h('i.' + x[1], { style: `flex:${x[3]}` }))), h('.dleg', {}, S.map(([l, c, f, n]) => h('button', { type: 'button', onclick: () => { V.party = ''; go('docs-' + f); } }, h('i.' + c), l, h('b', {}, String(n)))))));
}
// عدد المستندات لكل فئة: عملاء، موظفون، موردون…
function byParty() {
  const P = Object.entries(PARTY).map(([k, p]) => [k, p, D.filter(d => d.party === k)]).filter(x => x[2].length); if (P.length < 2) return null;
  return h('section.o4', {}, h('.sec-h', {}, h('h2', {}, 'حسب الفئة')), h('.card', {}, P.map(([k, p, l]) => { const w = l.filter(open).length; return line(p.icon, p.tone, p.many, w ? `${w} بانتظار التوقيع` : 'لا شيء بانتظار التوقيع', String(l.length), () => { V.party = k; V.q = V.kind = ''; go('docs'); }); })));
}
async function home() {
  wait(); await load(); const n = Date.now(), c = k => D.filter(FILTER[k][1]).length, todo = D.map(d => [d, attention(d)]).filter(x => x[1]).sort((a, b) => a[1][0] - b[1][0] || last(b[0]) - last(a[0])), w = c('wait');
  const sub = !D.length ? 'ابدأ بأول عقد' : todo.length ? `${docsN(todo.length)} ${todo.length === 1 ? 'يحتاج' : todo.length === 2 ? 'يحتاجان' : 'تحتاج'} متابعتك` : w ? `${docsN(w)} بانتظار التوقيع` : 'لا شيء ينتظرك الآن';
  if (!D.length) return frame('', h('main', {}, head('نظرة عامة', sub), h('.card.empty', {}, h('span.tile.big.navy', {}, svg('pen')), h('h2', {}, 'أرسل أول عقد للتوقيع'), h('p', {}, 'عقد عميل أو موظف أو مورّد: ارفعه وحدّد مكان التوقيع، ثم أرسل الرابط ليوقّعه صاحبه من جواله بدون حساب.'), btn('مستند جديد', () => go('new'), '', 'plus')))), poll(home);
  const R = D.filter(d => d.sentAt && n - d.sentAt < 90 * DAY && d.state !== 'draft'), sg = R.filter(d => d.signedAt), T = sg.map(d => d.signedAt - d.sentAt).sort((a, b) => a - b), rate = R.length ? Math.round(sg.length / R.length * 100) : 0, unopened = D.filter(d => d.state === 'sent').length;
  const m = (l, v, s, k, extra) => h(k ? 'button.met' : '.met', k ? { type: 'button', onclick: () => { V.party = ''; go('docs-' + k); } } : {}, h('span', {}, l), h('b', {}, v), extra || h('small', {}, s));
  const acts = { open: d => go('d-' + d.id), extend, remind: d => message(d, 'remind'), edit: d => go('e-' + d.id) }, IC = { open: ['chat', 'amber'], extend: ['clock', 'red'], remind: ['bell', 'sky'], edit: ['pen', 'grey'] };
  frame('', h('main', {}, head('نظرة عامة', sub), h('.cols', {}, h('div', {}, trend(range), h('.mets', {}, m('بانتظار التوقيع', String(w), unopened ? `${unopened} لم تُفتح بعد` : 'فُتحت كلها', 'wait'), m('تنتهي خلال أسبوع', String(c('soon')), c('soon') ? 'مدّدها أو أرسل تذكيرًا' : 'لا يوجد', 'soon'), m('نسبة التوقيع', rate + '%', '', null, h('i.pr', { role: 'presentation' }, h('u', { style: `width:${rate}%` }))), m('المدة حتى التوقيع', T.length ? span(T[Math.floor((T.length - 1) / 2)]) : '—', 'المعتاد آخر 90 يومًا')), dist()),
    h('div', {}, h('section.o1', {}, h('.sec-h', {}, h('h2', {}, 'يحتاج متابعتك'), todo.length > 3 && h('button.link-b', { type: 'button', onclick: () => { V.party = ''; go('docs-attn'); } }, `الكل (${todo.length})`)), todo.length ? h('ul.card.todo', {}, todo.slice(0, 3).map(([d, [p, why, act, label]]) => h('li', {}, h('button.main', { type: 'button', onclick: () => go('d-' + d.id) }, h('span.tile.' + IC[act][1], {}, svg(IC[act][0])), h('span.tx', {}, h('strong', {}, d.title), h('small', {}, why))), h('button.pill', { type: 'button', onclick: () => acts[act](d) }, label)))) : h('.card.calm', {}, svg('check'), 'لا توجد مستندات متأخرة.')),
      h('section.o5', {}, h('.sec-h', {}, h('h2', {}, 'آخر النشاط')), h('ul.card.feed', {}, feed(D).slice(0, 5).map(e => feedRow(e)))), byParty()))));
  poll(home);
}

/* ---------- قائمة المستندات ---------- */
const V = { q: '', sort: 'last', kind: '', pick: false, sel: new Set() };
async function docs(k = 'all') {
  if (!FILTER[k]) k = 'all'; wait(); await load(); V.sel.clear();
  const inP = d => !V.party || d.party === V.party, used = Object.keys(PARTY).filter(p => D.some(d => d.party === p)), seg = used.length > 1 && h('.seg.sc', { role: 'tablist', 'aria-label': 'الفئة' }, ['', ...used].map(p => h('button', { type: 'button', role: 'tab', 'aria-selected': String(p === (V.party || '')), onclick: () => { V.party = p; V.kind = ''; docs(k); } }, p ? PARTY[p].many : 'الكل')));
  const list = h('.list.card'), bulk = h('.bulk', { hidden: true }), tabs = h('.tabs.pills', { role: 'tablist' }, Object.entries(FILTER).map(([x, [l, f]]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(x === k), onclick: () => go(x === 'all' ? 'docs' : 'docs-' + x) }, l + ' ', h('b', {}, String(D.filter(inP).filter(f).length)))));
  const cur = () => { const q = V.q.trim().toLowerCase(); return D.filter(inP).filter(FILTER[k][1]).filter(d => (!V.kind || d.kind === V.kind) && (!q || [d.title, d.client, d.ref, d.signer, d.phone].join(' ').toLowerCase().includes(q))).sort((a, b) => V.sort === 'client' ? a.client.localeCompare(b.client, 'ar') : V.sort === 'expires' ? (a.expires || 9e15) - (b.expires || 9e15) : V.sort === 'created' ? b.created - a.created : last(b) - last(a)); };
  const when0 = t => { const n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); return t >= a ? 'اليوم' : t >= a - DAY ? 'أمس' : t >= a - 6 * DAY ? 'هذا الأسبوع' : t >= a - 29 * DAY ? 'آخر 30 يومًا' : 'أقدم'; };
  const fast = d => d.state === 'draft' ? ['أكمل', () => go('e-' + d.id)] : d.state === 'expired' ? ['تمديد', () => extend(d)] : open(d) && d.state !== 'changes' ? ['تذكير', () => message(d, 'remind')] : null;
  const pickBar = () => { bulk.hidden = !V.sel.size; bulk.replaceChildren(h('strong', {}, `المحدد: ${V.sel.size}`), btn('تصدير', () => csv(D.filter(d => V.sel.has(d.id))), 'sec.sm', 'sheet'), btn('حذف', async () => { const s = D.filter(d => V.sel.has(d.id)), g = s.filter(d => d.signedAt).length; if (!await ask(`حذف ${docsN(s.length)}؟`, g ? `بينها ${num(g, 'مستند موقّع', 'مستندان موقّعان', 'مستندات موقّعة', 'مستندًا موقّعًا')}. سيتوقف باركود التحقق فيها نهائيًا، فنزّل نسخها أولًا.` : 'لا يمكن التراجع عن الحذف.', 'حذف نهائي', true)) return; for (const d of s) await api('DELETE', 'docs/' + d.id).catch(e => toast(e.message)); docs(k); }, 'red.sm', 'erase'), btn('إلغاء التحديد', () => { V.sel.clear(); V.pick = false; fill(); }, 'ghost.sm')); };
  const fill = () => {
    const r = cur(); list.classList.toggle('pick', V.pick); pickBar();
    list.replaceChildren(r.length ? h('table', {}, h('thead', {}, h('tr', {}, h('th.ck-c', {}, h('input', { type: 'checkbox', 'aria-label': 'تحديد الكل', checked: r.length && r.every(d => V.sel.has(d.id)), onchange: e => { r.forEach(d => e.target.checked ? V.sel.add(d.id) : V.sel.delete(d.id)); fill(); } })), ['المستند', 'الموقّع', 'الحالة', 'آخر تحديث', ''].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, r.flatMap((d, i) => { const qk = fast(d), g = V.sort === 'last' && when0(last(d)), G = g && g !== (i ? when0(last(r[i - 1])) : '') ? [h('tr.grp', {}, h('td', { colspan: '6' }, g))] : []; return [...G, h('tr', { onclick: e => { if (!e.target.closest('button,input,a')) V.pick ? row1.click() : go('d-' + d.id); } }, h('td.ck-c', {}, h('input', { type: 'checkbox', 'aria-label': `تحديد ${d.title}`, checked: V.sel.has(d.id), onchange: e => { e.target.checked ? V.sel.add(d.id) : V.sel.delete(d.id); pickBar(); } })), h('td.t', {}, avatar(d.client), h('span.tx', {}, h('a', { href: '#d-' + d.id }, d.title), h('small.dk', {}, `${KIND[d.kind]} · ${d.ref}`), h('small.mb', {}, d.client))), h('td.c', {}, d.client), h('td.s', {}, chip(d.state), h('small.mb', {}, ago(last(d)))), h('td.u', {}, h('span', {}, ago(last(d))), open(d) && h('small', {}, `ينتهي ${ago(d.expires)}`)), h('td.a', {}, qk && h('button.pill', { type: 'button', onclick: qk[1] }, qk[0])))]; }))) :
      h('.empty', {}, h('p', {}, D.length ? 'لا توجد مستندات بهذه الشروط.' : 'لم ترفع أي مستند بعد.'), D.length ? btn('مسح البحث والتصفية', () => { V.q = V.kind = V.party = ''; go('docs'); docs(); }, 'sec') : btn('مستند جديد', () => go('new'), '', 'plus')));
    if (V.pick) list.querySelectorAll('tbody tr:not(.grp)').forEach(tr => tr.addEventListener('click', e => { if (!e.target.closest('button,input,a')) { e.stopImmediatePropagation(); tr.querySelector('input').click(); } }, true));
  }, row1 = { click() {} };
  const opt = () => {
    const kd = h('select', { id: 'kind' }, [['', 'كل الأنواع'], ...Object.entries(KIND).filter(([v]) => D.some(d => d.kind === v && inP(d)))].map(([v, l]) => h('option', { value: v, selected: v === V.kind }, l))), so = h('select', { id: 'sort' }, [['last', 'الأحدث نشاطًا'], ['created', 'الأحدث إضافة'], ['expires', 'الأقرب انتهاءً'], ['client', 'الاسم']].map(([v, l]) => h('option', { value: v, selected: v === V.sort }, l)));
    const d = sheet('التصفية والترتيب', h('label.f', {}, 'النوع', kd), h('label.f', {}, 'الترتيب', so), h('.rowb', {}, btn('تطبيق', () => { V.kind = kd.value; V.sort = so.value; fb.classList.toggle('on', !!V.kind || V.sort !== 'last'); d.close(); fill(); }), btn('إعادة الضبط', () => { V.kind = ''; V.sort = 'last'; fb.classList.remove('on'); d.close(); fill(); }, 'sec')));
  }, fb = icon('filter', 'التصفية والترتيب', opt, '.round' + (V.kind || V.sort !== 'last' ? '.on' : ''));
  const more = () => { const it = (l, i, f) => h('button', { type: 'button', onclick: () => { d.close(); f(); } }, svg(i), l), d = sheet('خيارات القائمة', h('.menu', {}, h('span.m', {}, it(V.pick ? 'إنهاء التحديد' : 'تحديد عدة مستندات', 'check', () => { V.pick = !V.pick; if (!V.pick) V.sel.clear(); fill(); })), it('تصدير القائمة إلى Excel', 'sheet', () => csv(cur())))); };
  frame('docs', h('main', {}, head('المستندات', docsN(D.filter(inP).length), icon('more', 'خيارات القائمة', more, '.round')), seg, h('.filters', {}, h('.search', {}, svg('search'), h('input', { type: 'search', id: 'q', placeholder: 'العنوان أو الاسم أو الرقم', 'aria-label': 'بحث في المستندات', value: V.q, oninput: e => { V.q = e.target.value; fill(); } })), fb), tabs, list, bulk));
  fill(); tabs.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); poll(() => docs(k));
}
function csv(r) {
  if (!r.length) return toast('لا توجد مستندات للتصدير'); const f = t => t ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Riyadh', dateStyle: 'short', timeStyle: 'short' }).format(t) : '';
  // منع تنفيذ معادلات Excel من نص أدخله عميل
  const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  save(new TextEncoder().encode('\ufeff' + [['العنوان', 'الفئة', 'النوع', 'الاسم', 'الجوال', 'الرقم المرجعي', 'الحالة', 'أُضيف', 'أُرسل', 'فُتح', 'وُقّع', 'الموقّع', 'التذكيرات'], ...r.map(d => [d.title, party(d).one, KIND[d.kind], d.client, d.phone, d.ref, ST[d.state], f(d.created), f(d.sentAt), f(d.viewedAt), f(d.signedAt), d.signer, d.reminders])].map(x => x.map(q).join(',')).join('\r\n')), 'مستندات توتال ' + f(Date.now()).slice(0, 10), 'csv');
}
const get = async (d, k) => { try { await save(await api('GET', `docs/${d.id}/file/${k}`, null, { raw: true }), d.title + (k === 'final' ? ' - موقّع' : '')); } catch (e) { toast(e.message); } };

/* ---------- الرسائل والتمديد ---------- */
async function message(d, type) {
  let p; try { p = await prefs(); } catch (e) { return toast(e.message); }
  const fill = t => t.replaceAll('{العميل}', d.client).replaceAll('{الاسم}', d.client).replaceAll('{المستند}', d.title).replaceAll('{الرابط}', link(d)), t = h('textarea', { id: 'msg', rows: 8 }, fill(p[type]));
  const sent = async () => { if (type === 'remind') { await api('POST', `docs/${d.id}/remind`).catch(() => {}); D = null; } s.close(); if (type === 'remind') { toast('سُجّل التذكير'); dispatchEvent(new Event('hashchange')); } };
  const wa = h('a.btn.wa', { target: '_blank', rel: 'noopener', href: '#', onclick: () => { wa.href = `https://wa.me/${tel(d.phone)}?text=${encodeURIComponent(t.value)}`; setTimeout(sent, 300); } }, 'فتح واتساب');
  const s = sheet(type === 'remind' ? `تذكير ${who(d)}` : `إرسال ${toWho(d)}`, h('p.hint', {}, d.phone ? `إلى ${d.client}، ${d.phone}` : `لم تُسجّل رقم ${d.client}، وستختار المحادثة من واتساب.`), h('label.f', {}, 'نص الرسالة', t), d.pin && h('p.hint', {}, `رمز الدخول ${d.pin}، أرسله في رسالة منفصلة.`), h('.rowb', {}, wa, btn('نسخ النص', async () => { await copy(t.value); sent(); }, 'sec', 'copy')));
}
function extend(d) {
  const go1 = n => async e => busy(e.currentTarget, async () => { try { await api('POST', `docs/${d.id}/extend`, { days: n }); D = null; s.close(); toast('مُدّد الرابط، ويعمل نفس الرابط السابق'); dispatchEvent(new Event('hashchange')); } catch (x) { toast(x.message); } });
  const s = sheet('تمديد صلاحية الرابط', h('p', {}, 'يبقى نفس الرابط، ولا تحتاج إرساله من جديد.'), h('.stack', {}, [[7, 'أسبوع'], [14, 'أسبوعان'], [30, '30 يومًا']].map(([n, l], i) => btn(l, go1(n), i === 1 ? 'wide' : 'wide.sec'))));
}

/* ---------- مستند جديد ---------- */
let pre = null; // مستند سابق نستبدله بنسخة معدّلة
const steps = n => h('ol.steps', {}, ['الملف والموقّع', 'أماكن التوقيع', 'الإرسال'].map((l, i) => h('li' + (i < n ? '.ok' : ''), { 'aria-current': i === n ? 'step' : null }, h('b', {}, i < n ? svg('check') : String(i + 1)), h('span', {}, l))));
const clients = () => { const m = new Map(); for (const d of D || []) { const c = m.get(d.client) || { name: d.client, party: d.party, phone: '', n: 0, wait: 0, signed: 0, last: 0 }; c.phone ||= d.phone; c.n++; if (open(d)) c.wait++; if (d.signedAt) c.signed++; c.last = Math.max(c.last, last(d)); m.set(d.client, c); } return [...m.values()].sort((a, b) => b.last - a.last); };
async function create(tplId) {
  wait(); const [T] = await Promise.all([api('GET', 'templates'), D || load()]); let f, src = T.find(t => t.id === tplId)?.id || null; const C = clients();
  const inp = (id, o) => h('input', { type: 'text', id, ...o }), title = inp('title', { maxlength: '120' }), client = inp('client', { maxlength: '80', list: 'cl', autocomplete: 'off', oninput: () => { const c = C.find(c => c.name === client.value); if (c?.phone && !phone.value) phone.value = c.phone; } }), phone = h('input', { type: 'tel', id: 'phone', dir: 'ltr', placeholder: '05xxxxxxxx' }), err = h('p.err', { role: 'alert' });
  client.setAttribute('list', 'cl'); const kind = h('select', { id: 'kind', onchange: () => paint() }), nm = h('span'), qiwa = h('p.warn', { hidden: true }, 'التوقيع هنا يحفظ موافقة الموظف، ولا يغني عن توثيق عقد العمل في منصة قوى.'), dl = h('datalist', { id: 'cl' });
  let P = V.party || 'client'; const pick = h('.who', { role: 'radiogroup', 'aria-label': 'من سيوقّع؟' }, Object.entries(PARTY).map(([k, p]) => h('button', { type: 'button', role: 'radio', 'data-p': k, onclick: () => setP(k) }, h('span', {}, svg(p.icon)), p.one)));
  const paint = () => { title.placeholder = 'مثال: ' + KIND[kind.value]; qiwa.hidden = kind.value !== 'job'; };
  const setP = (k, kd) => { P = k; const p = PARTY[k]; pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.p === k))); kind.replaceChildren(...p.kinds.map(v => h('option', { value: v }, KIND[v]))); kind.value = p.kinds.includes(kd) ? kd : p.kinds[0]; nm.textContent = p.name; dl.replaceChildren(...C.filter(c => c.party === k).map(c => h('option', { value: c.name }))); tl?.querySelectorAll('button').forEach(b => { b.hidden = b.dataset.p !== k; }); if (tw) tw.hidden = !T.some(t => t.party === k); if (src && T.find(t => t.id === src)?.party !== k) { src = null; tl?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); } paint(); };
  const lab = h('span', {}, 'اختر ملف PDF أو اسحبه هنا'), sub = h('small', {}, 'حتى 10 ميجابايت. احفظ ملف Word بصيغة PDF أولًا.'), file = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: () => take(file.files[0]) });
  const take = x => { if (!x) return; f = x; src = null; lab.textContent = x.name; sub.textContent = x.size < 1048576 ? Math.ceil(x.size / 1024) + ' كيلوبايت' : (x.size / 1048576).toFixed(1) + ' ميجابايت'; drop.classList.add('on'); tl?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); if (!title.value || title.dataset.auto) { title.value = x.name.replace(/\.pdf$/i, '').replace(/_+/g, ' '); title.dataset.auto = 1; } };
  const drop = h('label.drop', { ondragover: e => { e.preventDefault(); drop.classList.add('on'); }, ondragleave: () => f || drop.classList.remove('on'), ondrop: e => { e.preventDefault(); take(e.dataTransfer.files[0]); } }, svg('file'), lab, sub, file);
  const use = t => { setP(t.party, t.kind); src = t.id; f = null; lab.textContent = 'اختر ملف PDF أو اسحبه هنا'; drop.classList.remove('on'); if (!title.value || title.dataset.auto) { title.value = t.title; title.dataset.auto = 1; } tl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === src))); };
  const tl = T.length ? h('.tpl-pick', {}, T.map(t => h('button', { type: 'button', 'data-id': t.id, 'data-p': t.party, 'aria-pressed': 'false', onclick: () => use(t) }, svg('tpl'), h('span', {}, t.title), h('small', {}, KIND[t.kind])))) : null;
  const tw = tl && h('.f', {}, h('span', {}, 'ابدأ من قالب جاهز'), tl, h('p.or', {}, 'أو ارفع ملفًا'));
  title.addEventListener('input', () => delete title.dataset.auto);
  const old = pre, stop = h('input', { type: 'checkbox', id: 'stop', checked: true }); pre = null; if (old) { title.value = old.title; client.value = old.client; phone.value = old.phone || ''; } setP(old?.party || P, old?.kind);
  const b = h('button.btn', { type: 'submit' }, 'التالي: أماكن التوقيع');
  const form = h('form.form.wide-f', { onsubmit: e => { e.preventDefault(); busy(b, async () => { err.textContent = ''; const m = { title: title.value, client: client.value, phone: phone.value, kind: kind.value, party: P }; try { if (!src && !f) throw new Error('اختر ملف PDF' + (T.length ? ' أو قالبًا' : '')); if (f?.size > 10485760) throw new Error('حجم الملف أكبر من 10 ميجابايت'); const r = src ? await api('POST', 'docs/from/' + src, m) : await api('POST', 'docs?' + new URLSearchParams(m), new Uint8Array(await f.arrayBuffer())); if (old && stop.checked) await api('POST', `docs/${old.id}/cancel`).catch(() => {}); D = null; go('e-' + r.id); } catch (x) { err.textContent = x.message; } }); } },
    h('.f', {}, h('span', {}, 'من سيوقّع؟'), pick), h('label.f', {}, 'نوع المستند', kind), qiwa, tw, drop, h('label.f', {}, 'عنوان المستند', title), h('.two', {}, h('label.f', {}, nm, client), h('label.f', {}, 'الجوال (اختياري)', phone)), dl, old && h('label.ck', {}, stop, h('span', {}, 'إيقاف رابط النسخة السابقة حتى لا تُوقّع')), err, b);
  frame('new', h('main.mid', {}, h('.nav', {}, icon('x', 'إلغاء', () => go('docs'), '.round'), h('strong', {}, 'مستند جديد'), h('span.sp')), steps(0), h('.card.pad-c', {}, form))); if (src) use(T.find(t => t.id === src));
}

/* ---------- محرر أماكن التوقيع ---------- */
async function editor(id) {
  show(h('p.boot', {}, 'جارٍ فتح المستند…')); let d, raw, pages; const box = h('.doc.edit');
  try { [d, raw] = await Promise.all([api('GET', 'docs/' + id), api('GET', `docs/${id}/file/orig`, null, { raw: true })]); } catch (e) { return fail(e, () => go('docs')); }
  if (d.signed) return go('d-' + id);
  const fresh = d.status === 'draft' && !d.fields.length;
  const FL = { ...FT, sign: `توقيع ${who(d)}` }; let F = d.fields.map(f => ({ ...f })), sel = null, place = null, dirty = false;
  const dock = h('div'), keep = async () => { if (dirty && d.status !== 'sent') { dirty = false; await api('PUT', `docs/${id}/fields`, { fields: F }).catch(() => {}); } };
  addEventListener('hashchange', keep, { once: true });
  show(h('.etop', {}, icon('x', 'إغلاق المحرر', async () => { await keep(); go('d-' + id); }), h('div', {}, h('strong', {}, d.title), h('small', {}, d.client)), steps(1)), h('.bar'), demoBar(), h('.intro', {}, open(d) && h('p.warn', {}, 'إصدار رابط جديد يوقف الرابط الحالي.'), h('p.hint', {}, 'اختر نوع الخانة ثم المس مكانها في الصفحة. اسحبها لنقلها، ومن الدائرة لتغيير حجمها.')), box, h('.dock', {}, dock));
  try { pages = await viewer(box, raw); } catch { return fail(new Error('تعذّر عرض الملف'), () => go('docs')); }
  const SZ = { sign: [175, 64], name: [150, 20], date: [100, 20], tsign: [150, 58], stamp: [95, 95] };
  const put = (type, p, cx, cy) => { const { width: W, height: H } = pages[p].vp, w = SZ[type][0] / W, hh = SZ[type][1] / H, f = { type, p, w, h: hh, x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - hh, Math.max(0, cy - hh / 2)) }; F.push(f); sel = f; place = null; dirty = true; render(); };
  const pos = (e, f) => { e.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%`; };
  function render() {
    box.classList.toggle('placing', !!place); box.querySelectorAll('.fd').forEach(e => e.remove());
    for (const f of F) {
      const rs = h('i'), e = h('.fd.t-' + f.type, { tabIndex: 0, role: 'button', 'aria-label': FL[f.type] }, FL[f.type], rs); if (f === sel) e.classList.add('sel'); pos(e, f);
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
    if (sel) kids.push(h('.chips', {}, Object.keys(FL).filter(t => t !== sel.type && (sel.type === 'sign' ? ['tsign', 'stamp'] : sel.type === 'tsign' || sel.type === 'stamp' ? ['sign', 'tsign', 'stamp'] : ['name', 'date']).includes(t)).map(t => h('button.t-' + t, { type: 'button', onclick: () => { sel.type = t; dirty = true; render(); } }, 'اجعلها ' + FL[t])), pages.length > 1 && h('button.plain', { type: 'button', onclick: () => { const s = sel; pages.forEach((_, p) => { if (!F.some(f => f.p === p && f.type === s.type && Math.abs(f.x - s.x) < .02 && Math.abs(f.y - s.y) < .02)) F.push({ ...s, p }); }); dirty = true; render(); toast(`أُضيفت في كل الصفحات (${pages.length})`); } }, 'كرّرها في كل الصفحات'), h('button.plain.del', { type: 'button', onclick: () => { F = F.filter(f => f !== sel); sel = null; dirty = true; render(); } }, 'حذف')));
    else kids.push(h('.chips', {}, Object.entries(FL).map(([t, l]) => h('button.t-' + t + (place === t ? '.act' : ''), { type: 'button', 'aria-pressed': String(place === t), onclick: () => { place = place === t ? null : t; render(); if (place) toast('المس المكان المطلوب في الصفحة'); } }, l))));
    kids.push(h('.rowb', {}, h('span.hint', { style: 'flex:1' }, place ? `المس الصفحة لوضع ${FL[place]}` : n ? `مواضع التوقيع: ${n}` : 'حدّد مكان التوقيع'), btn('التالي', async () => { sel = null; render(); send(d, F); }))); dock.replaceChildren(...kids);
  }
  box.addEventListener('click', e => { const g = e.target.closest('.pg'); if (place && g) { const r = g.getBoundingClientRect(); put(place, +g.dataset.p, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } else if (!e.target.closest('.fd') && sel) { sel = null; render(); } });
  render();
  if (fresh && !F.length) { const g = await detect(pages); if (g.length && !F.length) { F = g; dirty = true; render(); toast(`اقترحنا ${g.length === 1 ? 'موضعًا واحدًا' : g.length === 2 ? 'موضعين' : g.length + ' مواضع'} للتوقيع. راجعها قبل الإرسال`); pages[g[0].p].el.scrollIntoView({ block: 'center' }); } }
}



// سطر لكل شخص: الاسم ثم الجوال إن وُجد
const people2 = t => t.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).split('\n').map(l => /^(.*?)[\s،,;:|-]*(\+?\d[\d\s-]{6,})?\s*$/.exec(l)).filter(Boolean).map(m => ({ client: m[1].trim(), phone: (m[2] || '').replace(/[^\d+]/g, '') })).filter(p => p.client);
async function send(d, F) {
  if (!F.some(f => f.type === 'sign')) return toast('حدّد مكان التوقيع أولًا'); const p = await prefs().catch(() => ({ days: 30, tsign: true, stamp: true })), miss = ['tsign', 'stamp'].filter(t => !p[t] && F.some(f => f.type === t)).map(t => FT[t]), n = F.filter(f => f.type === 'sign').length, opts = [[7, 'أسبوع'], [14, 'أسبوعان'], [30, '30 يومًا'], [90, '3 أشهر']];
  if (!opts.some(o => o[0] === p.days)) opts.push([p.days, `${p.days} يومًا`]);
  const days = h('select', { id: 'days' }, opts.map(([v, l]) => h('option', { value: String(v), selected: v === p.days }, l))), pin = h('input', { type: 'text', id: 'pin', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'off', placeholder: 'مثال: 4821', value: d.pin || '' }), err = h('p.err', { role: 'alert' });
  const cnt = h('small'), more = h('textarea', { id: 'more', rows: 4, placeholder: 'سارة القحطاني، 0551234567\nخالد الشهري', oninput: () => { const x = people2(more.value).length; cnt.textContent = x ? `سيُنشأ ${num(x + 1, 'رابط', 'رابطان', 'روابط', 'رابطًا')}، لكل شخص رابطه ونسخته الموقّعة.` : 'اسم وجوال في كل سطر، والجوال اختياري.'; b.lastChild.textContent = x ? `إنشاء ${num(x + 1, 'رابط', 'رابطين', 'روابط', 'رابطًا')}` : 'إنشاء الرابط'; } }), mb = h('label.f', { hidden: true }, 'أشخاص آخرون', more, cnt);
  const add = h('button.link-b', { type: 'button', onclick: () => { mb.hidden = false; add.remove(); more.dispatchEvent(new Event('input')); more.focus(); } }, svg('group'), 'إرسال نسخة لأشخاص آخرين أيضًا');
  const b = btn('إنشاء الرابط', () => busy(b, async () => {
    err.textContent = ''; const L = people2(more.value), o = { fields: F, days: +days.value, pin: pin.value.trim() }; if (L.length > 100) { err.textContent = 'الحد 100 شخص في المرة الواحدة'; return; }
    try {
      const batch = L.length ? d.batch || [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join('') : null; if (batch) await api('PUT', `docs/${d.id}/meta`, { batch });
      await api('POST', `docs/${d.id}/send`, o); D = null; d.status = 'sent'; const bad = [];
      for (const [i, x] of L.entries()) { err.textContent = `جارٍ إنشاء الروابط: ${i + 1} من ${L.length}`; try { const r = await api('POST', 'docs/from/' + d.id, { title: d.title, kind: d.kind, party: d.party, batch, ...x }); await api('POST', `docs/${r.id}/send`, o); } catch { bad.push(x.client); } }
      s.close(); if (batch) { go('b-' + batch); if (bad.length) ask('لم تكتمل بعض الروابط', `تعذّر إنشاء رابط لـ: ${bad.join('، ')}. أضفهم من «نسخة جديدة» في صفحة المستند.`, 'حسنًا'); } else { just = d.id; go('d-' + d.id); }
    } catch (e) { err.textContent = e.message; }
  }), 'wide', 'send');
  const s = sheet('مراجعة وإرسال', steps(2), h('dl', {}, row('المستند', d.title), row(party(d).cert, [d.client, d.phone].filter(Boolean).join('، ')), row('مواضع التوقيع', num(n, 'موضع واحد', 'موضعان', 'مواضع', 'موضعًا'))), miss.length > 0 && h('p.hint', {}, `لم تُضف ${miss.join(' و')} في الإعدادات. يمكنك الإرسال الآن، ولن تظهر الخانة عند التوقيع.`), add, mb, h('.two', {}, h('label.f', {}, 'صلاحية الرابط', days), h('label.f', {}, 'رمز دخول (اختياري)', pin)), h('p.hint', {}, d.party === 'staff' ? 'مستندات الموظفين فيها بيانات خاصة، فننصح برمز دخول. أرسله في رسالة منفصلة.' : 'رمز الدخول يحمي المستند إذا وصل الرابط لغير صاحبه. أرسله في رسالة منفصلة.'), err, b);
}

/* ---------- الإرسال الجماعي ---------- */
async function batch(id) {
  wait(); await load(); const L = D.filter(d => d.batch === id).sort((a, b) => !!a.signedAt - !!b.signedAt || last(b) - last(a)); if (!L.length) { toast('لا توجد مستندات في هذه الدفعة'); return go('docs'); }
  const sg = L.filter(d => d.signedAt).length, W = L.filter(open), all = btn('نسخ كل الروابط', () => copy(W.map(d => `${d.client}: ${link(d)}`).join('\n')), 'wide', 'copy');
  frame('docs', h('main.mid', {}, h('.nav', {}, icon('back', 'المستندات', () => go('docs'), '.round'), h('strong', {}, 'إرسال جماعي'), h('span.sp')),
    h('.card.sum', {}, h('h1', {}, L[0].title), h('p.hint', {}, `${KIND[L[0].kind]} · ${num(L.length, 'شخص واحد', 'شخصان', 'أشخاص', 'شخصًا')}`), h('.bp', {}, h('b', {}, `${sg} من ${L.length}`), h('span', {}, 'وقّعوا')), h('i.pr', { role: 'presentation' }, h('u', { style: `width:${sg / L.length * 100}%` })), W.length > 0 && h('div', { style: 'margin-top:14px' }, all)),
    h('section', {}, h('h2', {}, 'الأشخاص'), h('ul.card.people', {}, L.map(d => h('li', {}, h('button.main', { type: 'button', onclick: () => go('d-' + d.id) }, avatar(d.client), h('span.tx', {}, h('strong', {}, d.client), h('small', {}, d.signedAt ? `وقّع ${ago(d.signedAt)}` : ago(last(d))))), chip(d.state), open(d) && h('button.icon', { type: 'button', 'aria-label': `إرسال إلى ${d.client}`, onclick: async () => message(await api('GET', 'docs/' + d.id), d.viewedAt ? 'remind' : 'send') }, svg('send'))))))));
  poll(() => batch(id));
}

/* ---------- صفحة المستند ---------- */
let just = null;
async function detail(id) {
  wait(); let d; try { d = await api('GET', 'docs/' + id); if (!D) await load(); } catch (e) { if (e.status === 404) { toast(e.message); return go('docs'); } throw e; }
  const B = d.batch ? D.filter(x => x.batch === d.batch) : [], st = d.state, first = just === id; just = null; const again = () => { D = null; detail(id); }, Q = []; let main = null, busyGet = k => e => { const b = e.currentTarget; b.disabled = true; get(d, k).finally(() => { b.disabled = false; }); };
  // إجراء رئيسي واحد لكل حالة، وما عداه أزرار صغيرة تحته
  if (open(d)) { main = btn(first ? 'إرسال عبر واتساب' : `تذكير ${who(d)}`, () => message(d, first ? 'send' : 'remind'), 'wide', first ? 'send' : 'bell'); Q.push(['نسخ الرابط', 'copy', () => copy(link(d))], ['تمديد', 'clock', () => extend(d)], DEMO ? ['معاينة', 'eye', () => go('s-' + d.token)] : ['الأصل', 'down', busyGet('orig')]); }
  if (st === 'changes') { main = btn('ارفع نسخة معدّلة', () => { pre = d; go('new'); }, 'wide', 'docs'); Q.unshift(['تذكير', 'bell', () => message(d, 'remind')]); }
  if (st === 'signed') { main = btn('تنزيل النسخة الموقّعة', e => busy(e.currentTarget, () => get(d, 'final')), 'wide', 'down'); Q.push(['التحقق', 'shield', () => go('v-' + d.vcode)], ['حفظ كقالب', 'tpl', () => saveTpl(d)], ['نسخة جديدة', 'copy', () => dup(d)]); }
  if (st === 'draft') { main = btn('حدّد أماكن التوقيع', () => go('e-' + id), 'wide', 'pen'); Q.push(['البيانات', 'docs', () => editMeta(d, again)], ['الأصل', 'down', busyGet('orig')], ['نسخة جديدة', 'copy', () => dup(d)]); }
  if (st === 'expired') { main = btn('تمديد الرابط', () => extend(d), 'wide', 'clock'); Q.push(['رابط جديد', 'send', () => go('e-' + id)], ['الأصل', 'down', busyGet('orig')], ['نسخة جديدة', 'copy', () => dup(d)]); }
  if (st === 'cancelled') { main = btn('إرسال برابط جديد', () => go('e-' + id), 'wide', 'send'); Q.push(['البيانات', 'docs', () => editMeta(d, again)], ['الأصل', 'down', busyGet('orig')], ['نسخة جديدة', 'copy', () => dup(d)]); }
  const path = [['أُنشئ', d.created], ['أُرسل', d.sentAt && st !== 'draft' && d.sentAt], ['فُتح', d.viewed], ['وُقّع', d.signed?.at]];
  const E = [{ type: 'created', at: d.created }, ...(d.events || [])]; if (d.sentAt && !E.some(e => e.type === 'sent')) E.push({ type: 'sent', at: d.sentAt }); if (d.viewed && !E.some(e => e.type === 'open')) E.push({ type: 'open', at: d.viewed }); if (d.signed) E.push({ type: 'signed', at: d.signed.at });
  const ET = { created: () => 'أُنشئ المستند', sent: e => e.again ? 'أُرسل من جديد برابط جديد' : 'أُنشئ رابط التوقيع', open: e => `فتح ${who(d)} المستند` + (e.device && e.device !== 'غير معروف' ? ` من ${e.device}` : ''), remind: () => 'أُرسل تذكير', note: e => `كتب ${who(d)}: ${e.text}`, noteDone: () => 'عولجت الملاحظة', extend: e => `مُدّد الرابط ${num(e.days, 'يومًا', 'يومين', 'أيام', 'يومًا')}`, cancel: () => 'أُلغي الرابط', signed: () => `وقّع ${d.signed.name}` + (d.signed.device && d.signed.device !== 'غير معروف' ? ` من ${d.signed.device}` : '') };
  const memo = h('textarea', { id: 'memo', rows: 3, maxlength: '1000', placeholder: `لا يراها ${who(d)}` }, d.memo || ''); memo.addEventListener('change', () => api('PUT', `docs/${id}/meta`, { memo: memo.value }).then(() => toast('حُفظت الملاحظة'), e => toast(e.message)));
  const menu = () => { const it = (l, i, f, c = '') => h('button' + c, { type: 'button', onclick: () => { s.close(); f(); } }, svg(i), l), s = sheet('خيارات المستند', h('.menu', {}, it('تعديل البيانات', 'pen', () => editMeta(d, again)), open(d) && it('تعديل المواضع وإصدار رابط جديد', 'send', () => go('e-' + id)), open(d) && it('تمديد الصلاحية', 'clock', () => extend(d)), d.fields.length > 0 && it('حفظ كقالب', 'tpl', () => saveTpl(d)), it('نسخة جديدة لشخص آخر', 'copy', () => dup(d)), it('تنزيل الملف الأصلي', 'down', () => get(d, 'orig')),
    open(d) && it('إلغاء الرابط', 'ban', async () => { if (await ask('إلغاء الرابط؟', 'لن يفتح المستند أو يُوقّع بهذا الرابط بعد الآن.', 'إلغاء الرابط', true)) { await api('POST', `docs/${id}/cancel`).catch(e => toast(e.message)); again(); } }, '.del'),
    !open(d) && it('حذف المستند', 'erase', async () => { if (await ask('حذف المستند؟', d.signed ? 'سيُحذف نهائيًا، ولن يعمل باركود التحقق في النسخ الموزّعة. نزّل النسخة الموقّعة أولًا.' : 'لا يمكن التراجع عن الحذف.', 'حذف نهائي', true)) { try { await api('DELETE', 'docs/' + id); D = null; go('docs'); } catch (e) { toast(e.message); } } }, '.del'))); };
  const pv = h('.doc.mini'), full = h('button.link-b', { type: 'button', onclick: () => { const o = pv.classList.toggle('open'); full.textContent = o ? 'تصغير' : 'عرض كامل'; } }, 'عرض كامل'), prev = h('section.prev', {}, h('.sec-h', {}, h('h2', {}, `${d.signed ? 'النسخة الموقّعة' : 'المستند'} · ${num(d.pages.length, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')}`), full), h('.card.pv', {}, pv));
  frame('docs', h('main', {}, h('.nav', {}, icon('back', 'المستندات', () => go('docs'), '.round'), h('strong', {}, KIND[d.kind || 'contract']), icon('more', 'خيارات المستند', menu, '.round')),
    h('.dcols', {}, h('div', {}, h('.card.sum', {}, chip(st), h('h1', {}, d.title), h('p.hint', {}, `${d.client} · ${d.ref}`),
        d.note && !d.signed && h('.note', {}, h('strong', {}, `ملاحظة ${who(d)} ${ago(d.note.at)}`), h('p', {}, d.note.text), h('.rowb', {}, h('button.pill', { type: 'button', onclick: async () => { await api('DELETE', `docs/${id}/note`).catch(e => toast(e.message)); again(); } }, 'عولجت'))),
        h('ol.path', {}, path.map(([l, t]) => h('li' + (t ? '.ok' : ''), {}, h('b', {}, t && svg('check')), h('span', {}, l), h('small', {}, t ? ago(t) : '')))), main, h('.quick', {}, Q.map(([l, i, f]) => h('button', { type: 'button', onclick: f }, h('span', {}, svg(i)), l)))),
      B.length > 1 && card('إرسال جماعي', line('group', 'teal', `وقّع ${B.filter(x => x.signedAt).length} من ${B.length}`, 'نفس المستند لأشخاص آخرين', null, () => go('b-' + d.batch))),
      card('التفاصيل', h('dl', {}, row('الفئة', party(d).cert), row('الجوال', d.phone), row('الموقّع', d.signed?.name), row('وقت التوقيع', d.signed && when(d.signed.at)), row('الجهاز', d.signed && [d.signed.device, d.signed.ip].filter(x => x && x !== 'غير معروف').join(' · ')), row('رمز التحقق', d.signed && grp(d.vcode)), row('ينتهي الرابط', open(d) && when(d.expires)), row('رمز الدخول', open(d) && d.pin), row('التذكيرات', d.reminders ? `${d.reminders}، آخرها ${d.remindedAt ? ago(d.remindedAt) : 'قبل الرابط الحالي'}` : null), row('أُضيف', when(d.created)))),
      card('سجل النشاط', h('ul.log', {}, E.sort((a, b) => b.at - a.at).map(e => h('li', {}, h('span.ei.' + e.type, {}, svg(EI[e.type])), h('span', {}, ET[e.type]?.(e) || e.type, h('small', {}, when(e.at))))))),
      card('ملاحظة داخلية', memo)), prev)));
  if (first) toast('الرابط جاهز للإرسال');
  try { await viewer(pv, await api('GET', `docs/${id}/file/${d.signed ? 'final' : 'orig'}`, null, { raw: true })); } catch { pv.replaceChildren(h('p.hint', {}, 'تعذّر عرض الملف. يمكنك تنزيله من الخيارات.')); }
}
function editMeta(d, done) {
  const t = h('input', { type: 'text', id: 'mt', maxlength: '120', value: d.title, disabled: !!d.signed }), c = h('input', { type: 'text', id: 'mc', maxlength: '80', value: d.client, disabled: !!d.signed }), p = h('input', { type: 'tel', id: 'mp', dir: 'ltr', value: d.phone || '' }), k = h('select', { id: 'mk' }, Object.entries(KIND).map(([v, l]) => h('option', { value: v, selected: v === (d.kind || 'contract') }, l))), q = h('select', { id: 'mq' }, Object.entries(PARTY).map(([v, l]) => h('option', { value: v, selected: v === (d.party || 'client') }, l.cert))), err = h('p.err', { role: 'alert' });
  const b = btn('حفظ', () => busy(b, async () => { try { await api('PUT', `docs/${d.id}/meta`, { title: t.value, client: c.value, phone: p.value, kind: k.value, party: q.value }); s.close(); done(); } catch (e) { err.textContent = e.message; } }), 'wide');
  const s = sheet('تعديل البيانات', d.signed && h('p.hint', {}, 'العنوان والاسم ثابتان بعد التوقيع.'), h('label.f', {}, 'العنوان', t), h('label.f', {}, 'الاسم', c), h('label.f', {}, 'الجوال', p), h('.two', {}, h('label.f', {}, 'الفئة', q), h('label.f', {}, 'النوع', k)), err, b);
}
function saveTpl(d) {
  const t = h('input', { type: 'text', id: 'tn', maxlength: '120', value: d.title }), err = h('p.err', { role: 'alert' }), b = btn('حفظ القالب', () => busy(b, async () => { try { await api('POST', 'templates/from/' + d.id, { title: t.value }); s.close(); toast('حُفظ القالب'); } catch (e) { err.textContent = e.message; } }), 'wide', 'tpl');
  const s = sheet('حفظ كقالب', h('p', {}, 'يُحفظ الملف الأصلي مع أماكن التوقيع، لتستخدمه مع آخرين دون إعادة التحديد.'), h('label.f', {}, 'اسم القالب', t), err, b);
}
function dup(d) {
  const c = h('input', { type: 'text', id: 'dc', maxlength: '80' }), p = h('input', { type: 'tel', id: 'dp', dir: 'ltr' }), t = h('input', { type: 'text', id: 'dt', maxlength: '120', value: d.title }), err = h('p.err', { role: 'alert' });
  const b = btn('إنشاء النسخة', () => busy(b, async () => { try { const r = await api('POST', 'docs/from/' + d.id, { title: t.value, client: c.value, phone: p.value, kind: d.kind, party: d.party }); D = null; s.close(); go('e-' + r.id); } catch (e) { err.textContent = e.message; } }), 'wide'), s = sheet('نسخة لشخص آخر', h('p.hint', {}, 'نفس الملف ونفس أماكن التوقيع. تأكد أن نص الملف لا يحمل الاسم السابق.'), h('label.f', {}, 'العنوان', t), h('label.f', {}, party(d).name, c), h('label.f', {}, 'الجوال (اختياري)', p), err, b);
}

/* ---------- القوالب والعملاء ---------- */
async function templates() {
  wait(); const [T] = await Promise.all([api('GET', 'templates'), D || load()]);
  const menu = t => { const n = h('input', { type: 'text', id: 'rn', maxlength: '120', value: t.title }), s = sheet('تعديل القالب', h('label.f', {}, 'اسم القالب', n), h('.rowb', {}, btn('حفظ', async () => { try { await api('PUT', 'templates/' + t.id, { title: n.value }); s.close(); templates(); } catch (e) { toast(e.message); } }), btn('حذف القالب', async () => { s.close(); if (await ask('حذف القالب؟', 'المستندات التي أُنشئت منه تبقى كما هي.', 'حذف', true)) { await api('DELETE', 'templates/' + t.id).catch(e => toast(e.message)); templates(); } }, 'red'))); };
  frame('templates', h('main', {}, head('القوالب', T.length ? num(T.length, 'قالب واحد', 'قالبان', 'قوالب', 'قالبًا') : 'مستندات جاهزة لإعادة الاستخدام'), T.length ? h('ul.cards', {}, T.map(t => h('li.card', {}, h('.sheetpic', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('u')), h('.tx', {}, h('strong', {}, t.title), h('small', {}, `${PARTY[t.party].one} · ${KIND[t.kind]} · ${num(t.pages, 'صفحة', 'صفحتان', 'صفحات', 'صفحة')} · ${t.used ? 'استُخدم ' + num(t.used, 'مرة', 'مرتين', 'مرات', 'مرة') : 'لم يُستخدم بعد'}`)), h('.rowb', {}, h('button.pill.solid', { type: 'button', onclick: () => go('new-' + t.id) }, 'استخدام'), h('button.pill', { type: 'button', onclick: () => menu(t) }, 'تعديل'))))) :
    h('.card.empty', {}, h('span.tile.big.navy', {}, svg('tpl')), h('p', {}, 'القالب يحفظ الملف وأماكن التوقيع معًا، فترسله لشخص جديد في خطوتين. افتح أي مستند واختر «حفظ كقالب».'), btn('عرض المستندات', () => go('docs'), 'sec'))));
}
async function people() {
  wait(); await load(); const C = clients(), box = h('ul.card.people'), fill = () => { const q = V.pq || '', r = C.filter(c => !V.pp || c.party === V.pp).filter(c => (c.name + c.phone).toLowerCase().includes(q.trim().toLowerCase())); box.replaceChildren(...(r.length ? r.map(c => h('li', {}, h('button.main', { type: 'button', onclick: () => { V.q = c.name; V.kind = V.party = ''; go('docs'); } }, avatar(c.name), h('span.tx', {}, h('strong', {}, c.name), h('small', {}, [PARTY[c.party].one, docsN(c.n), c.wait && `${c.wait} بانتظار التوقيع`, c.signed && `${c.signed} موقّع`].filter(Boolean).join(' · '))), h('time', {}, ago(c.last))), c.phone && h('a.icon', { href: 'https://wa.me/' + tel(c.phone), target: '_blank', rel: 'noopener', 'aria-label': `واتساب ${c.name}` }, svg('chat')))) : [h('li.empty', {}, C.length ? 'لا يوجد أحد بهذا الاسم.' : 'تظهر أسماء من ترسل لهم هنا تلقائيًا.')])); };
  const used = Object.keys(PARTY).filter(p => C.some(c => c.party === p)), seg = used.length > 1 && h('.seg.sc', { role: 'tablist', 'aria-label': 'الفئة' }, ['', ...used].map(p => h('button', { type: 'button', role: 'tab', 'aria-selected': String(p === (V.pp || '')), onclick: e => { V.pp = p; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-selected', String(b === e.currentTarget))); fill(); } }, p ? PARTY[p].many : 'الكل')));
  frame('clients', h('main', {}, head('الموقّعون', num(C.length, 'شخص أو جهة', 'اثنان', 'أشخاص وجهات', 'شخصًا وجهة')), seg, C.length > 4 && h('.search', {}, svg('search'), h('input', { type: 'search', id: 'cq', placeholder: 'الاسم أو الجوال', 'aria-label': 'بحث في الأسماء', value: V.pq || '', oninput: e => { V.pq = e.target.value; fill(); } })), box)); fill();
}

/* ---------- الإعدادات ---------- */
async function setup() {
  wait(); let [p] = await Promise.all([prefs(), D || load()]);
  const asset = (k, l, ic) => { const t = h('span.tile.navy', {}, svg(ic)), v = h('span', {}, p[k] ? 'مُضاف' : 'فارغ'); if (p[k]) api('GET', 'assets/' + k, null, { raw: true }).then(u => { t.replaceChildren(h('img', { alt: '', src: URL.createObjectURL(new Blob([u], { type: 'image/png' })) })); t.classList.add('pic'); }, () => {});
    return line(t, 'none', l, 'اختياري', v, () => { const q = pad({ typed: false }), b = btn('حفظ', () => busy(b, async () => { const c = await q.get(); if (!c) return toast('ارسم أو اختر صورة أولًا'); try { await api('PUT', 'assets/' + k, await bytes(c)); P = null; d.close(); toast('تم الحفظ'); setup(); } catch (e) { toast(e.message); } }));
      const d = sheet(p[k] ? `تغيير ${l}` : `إضافة ${l}`, h('p.hint', {}, k === 'stamp' ? 'ارفع صورة الختم على خلفية بيضاء، أو ارسمه.' : 'ارسم التوقيع أو ارفع صورته. يُدرج في الخانة المخصصة له.'), q.el, h('.rowb', {}, b, p[k] && btn('حذف الحالي', async () => { if (!await ask(`حذف ${l}؟`, 'لن يُدرج في العقود الجديدة. العقود الموقّعة تبقى كما هي، والروابط التي أرسلتها تحتفظ به حتى تصدر رابطًا جديدًا.', 'حذف', true)) return; try { await api('DELETE', 'assets/' + k); P = null; d.close(); toast(`حُذف ${l}`); setup(); } catch (e) { toast(e.message); } }, 'red'))); }); };
  const savep = async (x, d, err) => { err.textContent = ''; try { p = P = { ...p, ...await api('PUT', 'prefs', { send: p.send, remind: p.remind, days: p.days, ...x }) }; d.close(); toast('تم الحفظ'); setup(); } catch (e) { err.textContent = e.message; } };
  const text = (k, l) => () => { const t = h('textarea', { id: 'pt', rows: 9 }, p[k]), err = h('p.err', { role: 'alert' }), b = btn('حفظ', () => busy(b, () => savep({ [k]: t.value }, d, err)), 'wide'), d = sheet(l, h('p.hint', {}, 'يستبدل النظام {الاسم} و{المستند} و{الرابط} بالبيانات الفعلية.'), t, err, b); };
  const days = () => { const i = h('input', { type: 'text', id: 'pd', inputmode: 'numeric', dir: 'ltr', value: String(p.days) }), err = h('p.err', { role: 'alert' }), b = btn('حفظ', () => busy(b, () => savep({ days: +i.value }, d, err)), 'wide'), d = sheet('صلاحية الرابط المعتادة', h('label.f', {}, 'عدد الأيام', i, h('small', {}, 'يمكنك تغييرها لكل عقد عند الإرسال.')), err, b); };
  const pass = () => { const o = h('input', { type: 'password', id: 'old', autocomplete: 'current-password', dir: 'ltr' }), n = h('input', { type: 'password', id: 'new', autocomplete: 'new-password', dir: 'ltr' }), err = h('p.err', { role: 'alert' }), d = sheet('تغيير كلمة المرور', h('form.form', { onsubmit: async e => { e.preventDefault(); err.textContent = ''; try { const x = await api('POST', 'password', { old: o.value, password: n.value }); ls.set('token', x.token); d.close(); toast('تغيّرت كلمة المرور'); } catch (x) { err.textContent = x.message; } } }, h('label.f', {}, 'الحالية', o), h('label.f', {}, 'الجديدة', n, h('small', {}, '10 خانات على الأقل')), err, h('button.btn', { type: 'submit' }, 'تغيير'))); };
  const first = t => t.split('\n').find(x => x.trim() && !/السلام/.test(x)) || t;
  const mode = ls.get('theme') || 'light', look = h('.card.pad-c', {}, h('.seg', { role: 'tablist', 'aria-label': 'المظهر' }, [['light', 'فاتح'], ['dark', 'داكن'], ['auto', 'حسب الجهاز']].map(([v, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(v === mode), onclick: e => { ls.set('theme', v); window.__theme = v; window.setTheme(); [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-selected', String(b === e.currentTarget))); } }, l))), h('p.hint', { style: 'margin-top:8px' }, 'يخص لوحتك على هذا الجهاز. صفحة التوقيع تبقى فاتحة.'));
  frame('setup', h('main.mid', {}, head('الإعدادات'), h('section', {}, h('h2', {}, 'المظهر'), look),
    card('هوية توتال في المستندات', asset('tsign', 'توقيع توتال', 'pen'), asset('stamp', 'ختم توتال', 'stamp')),
    card('الرسائل', line('send', 'teal', 'رسالة الإرسال', first(p.send), null, text('send', 'رسالة الإرسال')), line('bell', 'sky', 'رسالة التذكير', first(p.remind), null, text('remind', 'رسالة التذكير')), line('clock', 'amber', 'صلاحية الرابط', null, num(p.days, 'يوم', 'يومان', 'أيام', 'يومًا'), days)),
    card('الأمان', line('shield', 'teal', 'التحقق من مستند', 'بالباركود أو الرمز', null, () => go('v')), !DEMO && line('lock', 'grey', 'كلمة المرور', null, null, pass), !DEMO && line('out', 'red', 'تسجيل الخروج', null, null, async () => { if (!await ask('تسجيل الخروج؟', 'ستحتاج كلمة المرور للدخول من هذا الجهاز.', 'خروج')) return; await api('POST', 'logout').catch(() => {}); ls.set('token', ''); D = P = null; go(''); dispatchEvent(new Event('hashchange')); }))));
}

export async function admin(x) {
  clearInterval(timer);
  try {
    if (!D) { const m = await api('GET', 'me'); if (m.setup || !m.auth) return login(m.setup); }
    const [, k, a] = /^([a-z]+)?(?:-(.+))?$/.exec(x) || [];
    return await ({ docs: () => docs(a), d: () => detail(a), b: () => batch(a), e: () => editor(a), new: () => create(a), templates, clients: people, setup })[k]?.() ?? (k && k !== 'home' && ['docs', 'd', 'b', 'e', 'new', 'templates', 'clients', 'setup'].includes(k) ? null : await home());
  } catch (e) { if (e.code === 'auth') { D = null; return login(false); } console.error(e); fail(e, () => admin(x)); }
}
