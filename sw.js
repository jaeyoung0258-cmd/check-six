/* CHECK SIX。2度目からはすぐに開き、回線が無くても一人で遊べるようにする(fresh.js が登録する)
   番地に ?v= の付いた物は、中身が変われば番地も変わる。だから1度受け取った物は、ずっと手元の物を使ってよい
   頁そのもの(index.html)だけは、いつも新しい物を取りに行き、4秒待っても来ない時と、つながらない時に、手元の物を出す
   やめたくなったら、この中身を「自分の登録を消す」だけの物に替えて公開する */
const BOX = 'check-six', HOME = new URL('./', self.registration.scope).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const put = async (key, res) => { try { await (await caches.open(BOX)).put(key, res); } catch {} };      // 置き場がいっぱいなら、置かないだけ
async function page(req) {
  const had = await (await caches.open(BOX)).match(HOME), ask = fetch(req).then(res => { if (res.status === 200) { const q = res.clone(); return put(HOME, q).then(() => res); } return res; });
  if (!had) return ask; return Promise.race([ask, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => had.clone());
}
async function part(req) {
  const c = await caches.open(BOX), had = await c.match(req.url); if (had) return had; const res = await fetch(req); if (res.status === 200) put(req.url, res.clone()); return res;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  if (r.mode === 'navigate') { if (u.pathname === new URL(HOME).pathname || u.pathname.endsWith('/index.html')) e.respondWith(page(r)); return; }
  if (/^\?v=\w+$/.test(u.search)) e.respondWith(part(r));
});
/* 頁から { ver: 今の版の印, war: 1950年代の編の物の印(大きいので、読んだ分だけ残し、まとめては取らない), have: もう読んだ番地, all: 全部置くか }。古い版の物を捨て、初めての時に読み終えていた物も手元に置く */
self.addEventListener('message', e => {
  const d = e.data; if (!d || !d.ver) return;
  e.waitUntil((async () => {
    const c = await caches.open(BOX), list = L => Object.entries(L || {}).map(([f, v]) => `${HOME}${f}?v=${v}`), base = list(d.ver), now = new Set([...base, ...list(d.war)]); for (const q of await c.keys()) if (q.url !== HOME && !now.has(q.url)) await c.delete(q);
    if (!(await c.match(HOME))) try { const r = await fetch(HOME); if (r.status === 200) await put(HOME, r); } catch {}
    for (const u of d.all ? [...new Set([...base.filter(u => !u.includes('/plain/')), ...(d.have || [])])] : d.have || []) if (now.has(u) && !(await c.match(u))) try { const r = await fetch(u); if (r.status === 200) await put(u, r); } catch {}
  })());
});
