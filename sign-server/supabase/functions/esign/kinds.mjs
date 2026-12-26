// فئات الموقّعين وأنواع المستندات. مشتركة بين الخادم والواجهة
export const KIND = {
  contract: 'عقد', quote: 'عرض سعر', report: 'محضر استلام', renew: 'تجديد عقد',
  job: 'عقد عمل', offer: 'عرض وظيفي', policy: 'إقرار بسياسة', custody: 'استلام عهدة', loan: 'سلفة', annex: 'ملحق عقد', clear: 'مخالصة نهائية',
  sub: 'عقد مقاولة', supply: 'عقد توريد', po: 'أمر شراء', nda: 'اتفاقية سرية',
  proxy: 'تفويض', entry: 'تصريح دخول', pledge: 'تعهد', minutes: 'محضر اجتماع', other: 'مستند آخر',
};
// def: كيف يُذكر في الجمل، cert: كيف يُكتب في شهادة التوقيع
export const PARTY = {
  client: { one: 'عميل', many: 'العملاء', def: 'العميل', cert: 'العميل', name: 'اسم العميل', icon: 'users', tone: 'navy', kinds: ['contract', 'quote', 'report', 'renew', 'nda', 'other'] },
  staff: { one: 'موظف', many: 'الموظفون', def: 'الموظف', cert: 'الموظف', name: 'اسم الموظف', icon: 'badge', tone: 'teal', kinds: ['job', 'offer', 'policy', 'custody', 'loan', 'annex', 'clear', 'nda', 'other'] },
  vendor: { one: 'مورّد', many: 'الموردون', def: 'المورّد', cert: 'المورّد', name: 'اسم المورّد أو المقاول', icon: 'truck', tone: 'amber', kinds: ['sub', 'supply', 'po', 'nda', 'report', 'other'] },
  owner: { one: 'مالك', many: 'الملاك والسكان', def: 'المالك', cert: 'المالك أو الساكن', name: 'اسم المالك أو الساكن', icon: 'home', tone: 'sky', kinds: ['proxy', 'entry', 'pledge', 'minutes', 'report', 'other'] },
  other: { one: 'آخر', many: 'أخرى', def: 'الموقّع', cert: 'الطرف الثاني', name: 'اسم من سيوقّع', icon: 'docs', tone: 'grey', kinds: ['contract', 'nda', 'minutes', 'pledge', 'other'] },
};
export const party = d => PARTY[d.party] || PARTY.client;
export const who = d => party(d).def;
export const toWho = d => 'لل' + who(d).slice(2);
