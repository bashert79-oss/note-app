// 백업: 모든 노트를 zip 파일 하나로 내보내고 다시 불러온다. 다른 기기나 독립 앱으로 옮길 때도 쓴다.
import * as S from './store.js';
const T = new TextEncoder, TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = TAB[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
const NEW = '새 버전의 백업 파일이에요. 앱을 새로고침한 뒤 다시 불러와 주세요.', BAD = '필기장 백업 파일이 아니거나 파일이 깨졌어요';

/* 압축하지 않는 zip */
async function zip(list) { // [[이름, Blob]]
  const out = [], dir = []; let at = 0;
  for (const [name, blob] of list) {
    const n = T.encode(name), c = crc(new Uint8Array(await blob.arrayBuffer())), h = new DataView(new ArrayBuffer(30)), d = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, blob.size, true); h.setUint32(22, blob.size, true); h.setUint16(26, n.length, true);
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 0x21, true); d.setUint32(16, c, true); d.setUint32(20, blob.size, true); d.setUint32(24, blob.size, true); d.setUint16(28, n.length, true); d.setUint32(42, at, true);
    out.push(h, n, blob); dir.push(d, n); at += 30 + n.length + blob.size;
  }
  const size = dir.reduce((a, b) => a + b.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, list.length, true); e.setUint16(10, list.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...out, ...dir, e], { type: 'application/zip' });
}
async function unzip(blob) { // 이름 → { blob, crc }
  const tail = new DataView(await blob.slice(-Math.min(blob.size, 66000)).arrayBuffer()); let p = tail.byteLength - 22; while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--; if (p < 0) throw Error(BAD);
  const n = tail.getUint16(p + 10, true), size = tail.getUint32(p + 12, true), at = tail.getUint32(p + 16, true), buf = await blob.slice(at, at + size).arrayBuffer(), d = new DataView(buf), m = new Map; if (buf.byteLength !== size) throw Error(BAD);
  for (let i = 0, q = 0; i < n; i++) {
    if (d.getUint32(q, true) !== 0x02014b50 || d.getUint16(q + 10, true) !== 0) throw Error(BAD); const len = d.getUint32(q + 20, true), nl = d.getUint16(q + 28, true), o = d.getUint32(q + 42, true), h = new DataView(await blob.slice(o, o + 30).arrayBuffer()), s = o + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    m.set(new TextDecoder().decode(new Uint8Array(buf, q + 46, nl)), { blob: blob.slice(s, s + len), crc: d.getUint32(q + 16, true), len }); q += 46 + nl + d.getUint16(q + 30, true) + d.getUint16(q + 32, true);
  }
  return m;
}
async function part(m, name) { const e = m.get(name); if (!e || e.blob.size !== e.len) throw Error(BAD); const u = new Uint8Array(await e.blob.arrayBuffer()); if (crc(u) !== e.crc) throw Error(BAD); return u; }

export async function make(step) { // { blob, notes, lost: 빠진 파일이 있는 노트 이름 }
  const docs = await S.all('docs'), list = [], notes = [], lost = new Set, seen = new Set; let i = 0, pic = false; // pic: 풀이에 붙인 그림이 있으면 예전 앱이 그림을 빠뜨리고 읽지 않게 v 를 2로
  for (const d of docs) {
    step?.(++i, docs.length); const inks = await S.whole(d), ink = {}; for (const p of d.pages) { const s = inks.get(p.id).s; pic ||= s.some(q => q.t === 'pic'); ink[p.id] = await S.enc(s); }
    for (const f of Object.keys(d.files)) if (!seen.has(f)) { seen.add(f); try { list.push(['files/' + f, await S.file(d, f)]); } catch (e) { console.warn(e); lost.add(d.name); } }
    const files = Object.fromEntries(Object.entries(d.files).map(([k, f]) => [k, { type: f.type, name: f.name }]));
    notes.push({ id: d.id, name: d.name, pages: d.pages, files, gone: d.gone || [], thumb: d.thumb || '', u: d.u, ink });
  }
  return { blob: await zip([['notes.json', new Blob([JSON.stringify({ app: 'pilgi', v: pic ? 2 : 1, at: Date.now(), notes })])], ...list]), notes: notes.length, lost: [...lost] };
}
export async function load(blob, uid, step) { // { added, copied, same }
  const m = await unzip(blob); let z; try { z = JSON.parse(new TextDecoder().decode(await part(m, 'notes.json'))); } catch { throw Error(BAD); } if (z?.app !== 'pilgi' || !Array.isArray(z.notes)) throw Error(BAD); if (z.v > 2) throw Error(NEW);
  const r = { added: 0, copied: 0, same: 0 }; let i = 0;
  for (const n of z.notes) {
    step?.(++i, z.notes.length); const old = await S.get('docs', n.id); if (old && old.u === n.u) { r.same++; continue; }
    // 이미 있는 노트와 내용이 다르면 덮어쓰지 않고 사본으로 넣는다
    const id = new Map, to = k => { if (!old) return k; if (!id.has(k)) id.set(k, uid()); return id.get(k); }, doc = to(n.id), inks = [];
    for (const p of n.pages) inks.push({ id: to(p.id), doc, s: (await S.dec(n.ink[p.id])).map(s => s.t === 'pic' ? { ...s, f: to(s.f) } : s), u: n.u, dirty: true });
    for (const [f, q] of Object.entries(n.files)) if (m.has('files/' + f)) await S.put('files', { id: to(f), blob: new Blob([await part(m, 'files/' + f)], { type: q.type }) });
    await S.adopt({ id: doc, name: n.name + (old ? ' (백업)' : ''), pages: n.pages.map(p => ({ ...p, id: to(p.id), ...(p.f ? { f: to(p.f) } : {}) })), files: Object.fromEntries(Object.entries(n.files).map(([k, f]) => [to(k), f])), gone: n.gone.map(to), thumb: n.thumb, u: n.u, dirty: true }, inks);
    old ? r.copied++ : r.added++;
  }
  return r;
}
