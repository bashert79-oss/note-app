// 설치형 앱: 파일을 모두 받아 두어 인터넷 없이도 열리게 한다. build.py 가 아래 두 줄을 채운다.
const V = 'b05b9ffd3595', FILES = {
 "index.html": "d753aee5d38bbaa463b6710dac7a8d198fc01e4c99b53fa45211fccf5b591fad",
 "style.css": "20e7d1cad81e9834ea80c04d9253a9a06f92d75541b650922d27f92e92a40a35",
 "app.js": "97df1de29e15a3a74f2d3bf8758ace2a5ad6686ab0201af268c5afcd835d5b4d",
 "ink.js": "e171066666a5eb9d3b314693c6dcc9b3224e17bbb6fdab7045669a71493e6600",
 "store.js": "6b32d2f44acb04566a22a2a2070476ae42ef9438310395c913c34dda0a2fdb4b",
 "pdfio.js": "3949fea2002e3b0f8704a8889a411c14770823c469ec7d62ef2a5e2c4d06b0b3",
 "backup.js": "4908fcec54321ba9bf75f09536757ae3cff6e603aa3c5d5de13caba608376f2b",
 "vendor/pdf-lib.min.js": "0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f",
 "vendor/pdf.min.js": "5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946",
 "vendor/pdf.worker.min.js": "feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b",
 "vendor/pdfdata.json": "3a58a5c460fafbeec793cc5d0306e7079f5cbf44b86a423f48553fb62aa6dddb",
 "manifest.webmanifest": "8cd5c703d5879bbaae2d7486a516f60849caf3724640f8e56d24ccff7033a275",
 "icon-192.png": "1c58625d839f90800e9b97cb157d1f9c8c20af5d21b337ba0c5a5a65d5a08c81",
 "icon-512.png": "820ca16748950c7079b2e9cc0d8dccb629bc0ec5530f62852341a8547ab60424",
 "icon-mask.png": "2021a001fa1acc0a04771d156f349826fdcdcd81b3a3fffe314a2b9aef6c0635"
};
const NAME = 'pilgi-' + V;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(Object.entries(FILES).map(async ([f, hash]) => {
    const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw Error(f + ' ' + r.status);
    const h = await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()), x = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (x !== hash) throw Error(f + ' 이 아직 새 버전이 아님'); // 올리는 도중이면 다음에 다시 받는다
    await c.put(f, r);
  }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pilgi-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
// 다른 앱에서 공유한 파일: 기기 안 보관함에 두고 앱을 연다. 앱이 켜지면서 노트로 만든다 (app.js shared)
async function share(req) {
  const back = q => Response.redirect(new URL('./?share=' + q, self.registration.scope), 303);
  try {
    const fs = (await req.formData()).getAll('files').filter(f => f instanceof File && f.size); if (!fs.length) return back('none');
    const c = await caches.open('share-pilgi'), id = Date.now();
    for (const [i, f] of fs.entries()) await c.put(`shared/${id}/${i}`, new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name) } }));
    return back('ok');
  } catch (err) { console.warn(err); return back('fail'); }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method === 'POST' && u.href === new URL('share', self.registration.scope).href) return e.respondWith(share(e.request));
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(NAME); return await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }) || fetch(e.request); })());
});
