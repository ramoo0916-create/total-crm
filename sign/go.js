// الرابط القديم: يحوّل إلى رابط توتال الجديد مع بقاء رمز العقد أو رمز التحقق كما هو
(function () {
  var to = 'https://total-fm.github.io/sign/' + location.hash;
  document.addEventListener('DOMContentLoaded', function () { document.getElementById('go').href = to; });
  location.replace(to);
})();
