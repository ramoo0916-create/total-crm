import { admin } from './admin.js?v=57f97bbe';
import { client, verify } from './client.js?v=57f97bbe';

// العناوين: #s-رمز صفحة العميل، #v-رمز صفحة التحقق، وما عداها لوحة توتال
function route() {
  document.querySelectorAll('dialog').forEach(d => d.close()); const x = location.hash.slice(1);
  if (/^s-/.test(x)) client(x.slice(2)); else if (/^v(-|$)/.test(x)) verify(x.slice(2)); else admin(x);
}
addEventListener('hashchange', route); route();
