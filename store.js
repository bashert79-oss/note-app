// 저장: 이 기기(IndexedDB)에 바로 저장하고, 가능하면 claude.ai 비공개 저장소에도 올린다.
let idb = null; const mem = { docs: new Map, ink: new Map, files: new Map };
const opened = Promise.race([new Promise(r => setTimeout(r, 4000)), new Promise(res => {
  try {
    const q = indexedDB.open('pilgi', 1);
    q.onupgradeneeded = () => ['docs', 'ink', 'files'].forEach(n => q.result.createObjectStore(n, { keyPath: 'id' }));
    q.onsuccess = () => { idb = q.result; res(); }; q.onerror = () => res();
  } catch { res(); }
})]);
export const localOk = async () => (await opened, !!idb);
const op = async (n, mode, f) => { await opened; return new Promise((res, rej) => { const t = idb.transaction(n, mode), q = f(t.objectStore(n)); mode === 'readonly' ? q.onsuccess = () => res(q.result) : t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error || q.error); }); };
export const get = async (n, id) => (await opened, idb ? op(n, 'readonly', s => s.get(id)) : mem[n].get(id));
export const all = async n => (await opened, idb ? op(n, 'readonly', s => s.getAll()) : [...mem[n].values()]);
export const put = async (n, v) => (await opened, idb ? op(n, 'readwrite', s => s.put(v)) : void mem[n].set(v.id, v));
export const del = async (n, id) => (await opened, idb ? op(n, 'readwrite', s => s.delete(id)) : void mem[n].delete(id));
let persisted = false; export const persist = () => { if (!persisted) { persisted = true; navigator.storage?.persist?.().catch(() => {}); } };

/* ---- 획 압축 ---- */
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const stream = (blob, t) => new Response(blob.stream().pipeThrough(t)).blob();
export async function enc(list) {
  const o = list.map(s => { if (!s.p) return s; let x = 0, y = 0; const p = s.p.map((v, i) => { if (i % 3 === 2) return Math.round(v * 100); const q = Math.round(v * 50); let d; if (i % 3) { d = q - y; y = q; } else { d = q - x; x = q; } return d; }); return { ...s, p }; });
  return b64(await stream(new Blob([JSON.stringify(o)]), new CompressionStream('gzip')));
}
export async function dec(str) {
  const u = Uint8Array.from(atob(str), c => c.charCodeAt(0)), o = JSON.parse(await (await stream(new Blob([u]), new DecompressionStream('gzip'))).text());
  return o.map(s => { if (!s.p) return s; let x = 0, y = 0; return { ...s, p: s.p.map((v, i) => i % 3 === 2 ? v / 100 : i % 3 ? (y += v) / 50 : (x += v) / 50) }; });
}

/* ---- 클라우드 ---- */
export const cloud = { state: 'wait', msg: '' }; // wait | ok | busy | off | err
let db = null, assets = null, on = {}, live = { docs: new Map, ink: new Map };
export const listen = o => { on = o; };
export const track = (doc, inks) => { live = { docs: new Map([[doc.id, doc]]), ink: inks }; };
const set = (state, msg = '') => { cloud.state = state; cloud.msg = msg; on.state?.(); };
const docRec = async id => live.docs.get(id) || get('docs', id);
const inkRec = async id => live.ink.get(id) || get('ink', id);
const PART = 180000, dN = new Map, dI = new Map; let timer = 0, chain = Promise.resolve();

export async function connect() {
  const use = globalThis.claude?.use; if (!use) return set('off');
  db = await use('db').catch(() => null); assets = await use('assets').catch(() => null);
  if (!db) return set('off');
  chain = chain.then(pull).then(() => set('ok')).catch(fail); await chain;
  for (const d of await all('docs')) if (d.dirty) dN.set(d.id, 1);
  for (const k of await all('ink')) if (k.dirty) dI.set(k.id, 1);
  kick(500);
}
const fail = e => { console.warn('cloud', e?.code, e?.message);
  if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'invalid_argument'].includes(e?.code)) { db = null; set('off'); }
  else set('err', e?.code === 'quota_exceeded' || e?.code === 'quota_or_state' ? '클라우드 공간이 가득 찼어요' : '클라우드에 연결하지 못했어요'); };
async function pull() {
  const snap = await db.collection('notes').get();
  for (const d of snap.docs) {
    const r = d.data(), id = d.id, l = await docRec(id);
    if (r.del) { if (l && !l.dirty && !live.docs.has(id)) await del('docs', id); continue; }
    if (!l) await put('docs', { id, ...unpack(r), base: r.u, dirty: false });
    else if (r.u !== l.base) { mergeDoc(l, r); await put('docs', l); on.doc?.(l); }
  }
  on.list?.();
}
const unpack = r => ({ name: r.name, pages: JSON.parse(r.pages), files: JSON.parse(r.files), gone: r.gone || [], thumb: r.thumb || '', u: r.u });
function mergeDoc(l, r) {
  const q = unpack(r);
  if (!l.dirty) Object.assign(l, q);
  else { // 두 기기에서 함께 고침: 이 기기 순서를 두고, 저쪽에만 있는 쪽을 더한다
    const has = new Set([...l.pages.map(p => p.id), ...l.gone]); l.pages = [...l.pages, ...q.pages.filter(p => !has.has(p.id))];
    l.files = { ...q.files, ...l.files }; l.gone = [...new Set([...l.gone, ...q.gone])];
  }
  l.base = r.u;
}
async function pushDoc(id) {
  const l = await docRec(id); if (!l?.dirty) return;
  let left = 0;
  for (const [fid, f] of Object.entries(l.files)) if (!f.asset) {
    const rec = await get('files', fid);
    if (!assets || !rec || rec.blob.size > 32 * 2 ** 20) { left++; continue; }
    try { f.asset = (await assets.upload(rec.blob, { type: f.type })).id; } catch (e) { console.warn('asset', e?.code); left++; }
  }
  l.local = left > 0;
  const ref = db.doc('notes/' + id), s = await ref.get(), r = s.exists && s.data();
  if (r && !r.del && r.u !== l.base) { mergeDoc(l, r); on.doc?.(l); }
  const u = l.u; await ref.set({ name: l.name, pages: JSON.stringify(l.pages), files: JSON.stringify(l.files), gone: l.gone, thumb: l.thumb || '', u });
  l.base = u; if (l.u === u) l.dirty = false; await put('docs', l);
}
async function readInk(ref) {
  const s = await ref.get(); if (!s.exists) return null; const r = s.data(); let d = r.d;
  for (let i = 1; i < r.n; i++) { const q = await ref.collection('part').doc('p' + i).get(), v = q.data(); if (!v || v.u !== r.u) return null; d += v.d; }
  return { u: r.u, s: await dec(d) };
}
async function mergeInk(k, r) {
  if (k.dirty) { const has = new Set(k.s.map(s => s.id)); k.s = [...k.s, ...r.s.filter(s => !has.has(s.id))]; } else { k.s = r.s; k.u = r.u; }
  k.base = r.u; await put('ink', k); on.ink?.(k);
}
async function pushInk(id) {
  const k = await inkRec(id); if (!k?.dirty) return;
  const ref = db.doc(`notes/${k.doc}/ink/${id}`), head = await ref.get();
  if (head.exists && head.data().u !== k.base) { const r = await readInk(ref); if (r) await mergeInk(k, r); }
  const u = k.u, d = await enc(k.s), n = Math.max(1, Math.ceil(d.length / PART));
  for (let i = 1; i < n; i++) await ref.collection('part').doc('p' + i).set({ u, d: d.slice(i * PART, (i + 1) * PART) });
  await ref.set({ u, n, d: d.slice(0, PART) });
  k.base = u; if (k.u === u) k.dirty = false; await put('ink', k);
}
export function pullInk(doc) { // 다른 기기에서 쓴 획 가져오기
  if (!db) return Promise.resolve();
  return chain = chain.then(async () => {
    const col = db.collection(`notes/${doc.id}/ink`), snap = await col.get();
    for (const d of snap.docs) { const k = live.ink.get(d.id); if (!k || d.data().u === k.base) continue; const r = await readInk(col.doc(d.id)); if (r) await mergeInk(k, r); }
  }).catch(fail);
}
function kick(ms = 3000) { clearTimeout(timer); if (db && (dN.size || dI.size)) timer = setTimeout(flush, ms); }
export function flush() {
  clearTimeout(timer); if (!db || !(dN.size || dI.size)) return chain;
  return chain = chain.then(async () => {
    if (!db) return; set('busy');
    for (const [m, f] of [[dN, pushDoc], [dI, pushInk]]) for (const id of [...m.keys()]) { m.delete(id); try { await f(id); } catch (e) { m.set(id, 1); throw e; } }
    set('ok');
  }).catch(e => { fail(e); if (db && !/quota/.test(e?.code)) kick(20000); });
}
export async function saveDoc(d) { d.u = Date.now(); d.dirty = true; dN.set(d.id, 1); kick(); await put('docs', d); }
export async function saveInk(k) { k.u = Date.now(); k.dirty = true; dI.set(k.id, 1); kick(); await put('ink', k); }
export async function removeDoc(d) {
  dN.delete(d.id); for (const p of d.pages) { dI.delete(p.id); await del('ink', p.id); }
  for (const f of Object.keys(d.files)) await del('files', f);
  await del('docs', d.id);
  if (db) chain = chain.then(async () => {
    await db.doc('notes/' + d.id).set({ del: true, u: Date.now() });
    for (const s of (await db.collection(`notes/${d.id}/ink`).get()).docs) await db.doc(`notes/${d.id}/ink/${s.id}`).delete();
    if (assets) for (const f of Object.values(d.files)) if (f.asset) await assets.delete(f.asset).catch(() => {});
  }).catch(fail);
}
export async function file(doc, fid) {
  const r = await get('files', fid); if (r) return r.blob;
  const a = doc.files[fid]?.asset; if (!a) throw Error('파일이 이 기기에 없어요');
  const q = await fetch('/_blob/' + a); if (!q.ok) throw Error('파일을 내려받지 못했어요');
  const blob = await q.blob(); await put('files', { id: fid, blob }); return blob;
}
/* ---- 백업에서 쓰는 것 ---- */
export async function whole(doc) { // 노트의 모든 획. 다른 기기에서 쓴 것까지. 못 가져오면 빠뜨리지 않고 오류를 낸다
  const m = new Map; for (const p of doc.pages) m.set(p.id, await inkRec(p.id) || { id: p.id, doc: doc.id, s: [], u: 0 });
  if (db) {
    const col = db.collection(`notes/${doc.id}/ink`); let snap; try { snap = await col.get(); } catch { throw Error('클라우드의 필기를 받지 못했어요. 인터넷을 확인하고 다시 해 주세요.'); }
    for (const d of snap.docs) { const k = m.get(d.id); if (!k || d.data().u === k.base) continue; const r = await readInk(col.doc(d.id)); if (!r) throw Error('다른 기기에서 저장 중이에요. 잠시 뒤에 다시 해 주세요.'); await mergeInk(k, r); }
  }
  return m;
}
export async function adopt(d, inks) { for (const k of inks) { await put('ink', k); dI.set(k.id, 1); } await put('docs', d); dN.set(d.id, 1); kick(); }
