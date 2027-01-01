// 설치형 앱: 파일을 모두 받아 두어 인터넷 없이도 열리게 한다. build.py 가 아래 두 줄을 채운다.
const V = 'f3661352ed29', FILES = {
 "index.html": "d753aee5d38bbaa463b6710dac7a8d198fc01e4c99b53fa45211fccf5b591fad",
 "style.css": "20e7d1cad81e9834ea80c04d9253a9a06f92d75541b650922d27f92e92a40a35",
 "app.js": "b2f3a6b51aec9ba6f995b02389679a02b5ad4097d99faeff66d88fae307921f2",
 "ink.js": "7235dc55e688ae375fb019aa109ac222d0575bfe12ca6f5bdf493b4935462d9d",
 "store.js": "6b32d2f44acb04566a22a2a2070476ae42ef9438310395c913c34dda0a2fdb4b",
 "pdfio.js": "9d7db41ea31b87b309698fb0ce01eec38d9bcaeaa5ab31c87cb7c891689c7fee",
 "backup.js": "a6ebb7adfc60b847341ea1e7eda957e5c90387d333ccba2ba2871e3b9498fba3",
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
