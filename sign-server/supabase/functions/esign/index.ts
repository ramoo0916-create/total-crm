// خادم توقيع توتال على Supabase. لا توجد أسرار في هذا الملف
import { createClient } from '@supabase/supabase-js';
import { createApi } from './core.mjs';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
// العناوين المسموح بها. الأول هو الأساسي، والخطوط تُقرأ منه
const SITES = ['https://ramoo0916-create.github.io/total-crm/sign/', 'https://total-fm.github.io/sign/', 'https://sign.totalfm.co/'], ORIGINS = SITES.map(s => new URL(s).origin), T = () => db.from('esign_kv'), B = db.storage.from('esign');
const ok = (r: any) => { if (r.error) throw r.error; return r.data; };
const store = {
  get: async (key: string) => ok(await T().select('val').eq('key', key).maybeSingle())?.val ?? null,
  set: async (key: string, val: unknown) => { ok(await T().upsert({ key, val })); },
  add: async (key: string, val: unknown) => { const r = await T().insert({ key, val }); if (r.error?.code === '23505') return false; ok(r); return true; },
  del: async (key: string) => { ok(await T().delete().eq('key', key)); },
  list: async (p: string) => { const out: any[] = []; for (let i = 0; ; i += 1000) { const d = ok(await T().select('key,val').like('key', p + '%').order('key').range(i, i + 999)); out.push(...d); if (d.length < 1000) return out; } },
  delPrefix: async (p: string) => { ok(await T().delete().like('key', p + '%')); },
  putBin: async (k: string, u: Uint8Array) => { ok(await B.upload(k, u, { upsert: true, contentType: 'application/octet-stream' })); },
  getBin: async (k: string) => { const r = await B.download(k); return r.data ? new Uint8Array(await r.data.arrayBuffer()) : null; },
  delBin: async (p: string) => { const f = p.endsWith('/') ? ok(await B.list(p.slice(0, -1))).map((x: any) => p + x.name) : [p]; if (f.length) ok(await B.remove(f)); },
};
let F: any;
const fonts = () => F ||= Promise.all(['Regular', 'Bold'].map(async n => { for (const site of [SITES[1], SITES[0]]) { const r = await fetch(new URL(`fonts/Tajawal-${n}.ttf`, site)).catch(() => null); if (r?.ok) return new Uint8Array(await r.arrayBuffer()); } throw new Error('fonts'); })).then(([regular, bold]) => ({ regular, bold })).catch(e => { F = null; throw e; });
const api = createApi({ store, fonts, setupHash: async () => (await store.get('cfg/setup'))?.hash, sites: SITES });
const corsFor = (o: string | null) => ({ 'access-control-allow-origin': ORIGINS.includes(o || '') ? o! : ORIGINS[0], 'access-control-allow-methods': 'GET,POST,PUT,DELETE', 'access-control-allow-headers': 'authorization,content-type,x-pin', 'access-control-max-age': '86400', vary: 'origin' });
Deno.serve(async req => {
  const cors = corsFor(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const path = new URL(req.url).pathname.replace(/^\/(functions\/v1\/)?esign\//, ''), h = new Headers(req.headers); h.delete('x-ua');
  const r = await api(new Request(req, { headers: h }), path, (req.headers.get('x-forwarded-for') || '').split(',')[0].trim());
  for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r;
});
