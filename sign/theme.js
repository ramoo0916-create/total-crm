// المظهر قبل رسم الصفحة حتى لا تومض. صفحات العميل فاتحة دائمًا
(function () {
  function set() {
    var t = 'light'; try { t = localStorage.getItem('esign.theme') || 'light'; } catch (e) { t = window.__theme || t; }
    var dark = !/^#(s-|v(-|$))/.test(location.hash) && (t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches));
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'; var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0D1224' : '#F4F6FB';
  }
  window.setTheme = set; set(); addEventListener('hashchange', set); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', set);
})();
