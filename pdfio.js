// PDF 읽기(pdf.js), 쪽 배경 그리기, PDF 내보내기(pdf-lib)
import { file } from './store.js';
import { parts, draw, rank, boxOf } from './ink.js';
const load = src => new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => j(Error('프로그램 파일을 불러오지 못했어요')); document.head.append(s); });
const once = f => { let p; return () => p ??= f().catch(e => { p = null; throw e; }); };
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const extra = once(async () => (await fetch('vendor/pdfdata.json')).json());
const lib = once(async () => { await load('vendor/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.js', document.baseURI).href; return pdfjsLib; });
class CMaps { async fetch({ name }) { const d = (await extra()).cmaps[name]; if (!d) throw Error('cmap ' + name); return { cMapData: bytes(d), compressionType: 1 }; } }
class Fonts { async fetch({ filename }) { const d = (await extra()).fonts[filename]; if (!d) throw Error('font ' + filename); return bytes(d); } }
export async function openPdf(blob) {
  const L = await lib();
  try { return await L.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false, CMapReaderFactory: CMaps, StandardFontDataFactory: Fonts, useWorkerFetch: false }).promise; }
  catch (e) { throw Error(e?.name === 'PasswordException' ? '비밀번호가 걸린 PDF예요. 암호를 푼 파일로 다시 불러와 주세요.' : e?.name === 'InvalidPDFException' ? 'PDF 파일이 아니거나 손상된 파일이에요.' : 'PDF를 열지 못했어요: ' + (e?.message || e)); }
}
let docs = new Map, imgs = new Map;
export function forget() { for (const p of docs.values()) p.then(d => d.destroy(), () => {}); docs = new Map; imgs = new Map; }
const pdfOf = (doc, f) => { if (!docs.has(f)) { const p = file(doc, f).then(openPdf); p.catch(() => docs.delete(f)); docs.set(f, p); } return docs.get(f); };
const imgOf = (doc, f) => { if (!imgs.has(f)) { const p = file(doc, f).then(b => createImageBitmap(b)); p.catch(() => imgs.delete(f)); imgs.set(f, p); } return imgs.get(f); };

export const picture = async (doc, f) => createImageBitmap(await file(doc, f));

export function paper(ctx, pg) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, pg.w, pg.h);
  const k = pg.paper; if (!k || k === 'plain') return;
  ctx.beginPath(); ctx.lineWidth = .5; ctx.strokeStyle = k === 'grid' ? '#d3dde3' : '#c6d3dc';
  const g = k === 'grid' ? 17 : 25;
  for (let y = k === 'grid' ? g : 60; y < pg.h; y += g) { ctx.moveTo(0, y); ctx.lineTo(pg.w, y); }
  if (k === 'grid') for (let x = g; x < pg.w; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, pg.h); }
  ctx.stroke();
}
/* 쪽 배경의 (x,y,w,h) 부분을 S배로 */
export async function backdrop(doc, pg, S, x = 0, y = 0, w = pg.w, h = pg.h, tasks) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * S)); c.height = Math.max(1, Math.round(h * S)); const ctx = c.getContext('2d');
  if (pg.k === 'pdf') {
    const p = await (await pdfOf(doc, pg.f)).getPage(pg.n), t = p.render({ canvasContext: ctx, viewport: p.getViewport({ scale: S, offsetX: -x * S, offsetY: -y * S }) });
    tasks?.add(t); try { await t.promise; } finally { tasks?.delete(t); }
  } else {
    const im = pg.k === 'img' ? await imgOf(doc, pg.f) : null;
    ctx.setTransform(S, 0, 0, S, -x * S, -y * S); paper(ctx, pg); if (im) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, ...pg.box); }
  }
  return c;
}
/* 고른 파일들 → { pages, files:[{id,blob,type,name}] } */
export async function take(list, uid) {
  const pages = [], files = [];
  for (const f of list) {
    const id = uid();
    if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) {
      const blob = new Blob([await f.arrayBuffer()], { type: 'application/pdf' }), d = await openPdf(blob);
      for (let n = 1; n <= d.numPages; n++) { const v = (await d.getPage(n)).getViewport({ scale: 1 }); pages.push({ id: uid(), k: 'pdf', f: id, n, w: v.width, h: v.height }); }
      d.destroy(); files.push({ id, blob, type: 'application/pdf', name: f.name });
    } else if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)) {
      let b; try { b = await createImageBitmap(f); } catch { throw Error(`"${f.name}" 이미지를 열지 못했어요. JPG나 PNG로 바꿔서 불러와 주세요.`); }
      const k = Math.min(1, 2400 / Math.max(b.width, b.height)); let blob = f, type = f.type;
      if (type !== 'image/png' || k < 1) { const c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); type = 'image/jpeg'; blob = await new Promise(r => c.toBlob(r, type, .92)); }
      blob = new Blob([await blob.arrayBuffer()], { type });
      // A4 위쪽에 문제를 놓고 아래는 풀이 공간으로
      const W = 595, H = 842, m = 28, s = Math.min((W - m * 2) / b.width, (H - m * 2) / b.height, 1.2), w = b.width * s, h = b.height * s;
      pages.push({ id: uid(), k: 'img', f: id, w: W, h: H, box: [m, m, w, h] }); files.push({ id, blob, type, name: f.name });
    } else throw Error(`"${f.name}"은(는) 불러올 수 없는 형식이에요. PDF나 이미지를 골라 주세요.`);
  }
  return { pages, files };
}

export async function exportPdf(doc, pages, inkOf, tick) {
  await (globalThis.PDFLib ? 0 : load('vendor/pdf-lib.min.js')); const P = PDFLib, out = await P.PDFDocument.create(), src = new Map, pics = new Map;
  const R = await out.embedFont('Times-Roman'), I = await out.embedFont('Times-Italic');
  const N = v => P.PDFNumber.of(+v.toFixed(3)), O = (n, ...a) => P.PDFOperator.of(n, a), rgb = c => [1, 3, 5].map(i => N(parseInt(c.slice(i, i + 2), 16) / 255));
  let i = 0;
  for (const pg of pages) {
    tick?.(++i, pages.length); let page, m = [1, 0, 0, -1, 0, pg.h];
    if (pg.k === 'pdf') {
      if (!src.has(pg.f)) src.set(pg.f, await P.PDFDocument.load(await (await file(doc, pg.f)).arrayBuffer(), { updateMetadata: false }).catch(() => null)); // 편집 제한 PDF는 null
      const s = src.get(pg.f);
      if (s) try {
        [page] = await out.copyPages(s, [pg.n - 1]); out.addPage(page);
        const [a, b, c, d, e, f] = (await (await pdfOf(doc, pg.f)).getPage(pg.n)).getViewport({ scale: 1 }).transform, q = a * d - b * c;
        m = [d / q, -b / q, -c / q, a / q, (c * f - d * e) / q, (b * e - a * f) / q];
      } catch { page = null; }
      if (!page) { // 원본을 그대로 옮길 수 없으면 그림으로
        page = out.addPage([pg.w, pg.h]); const c = await backdrop(doc, pg, 2.5), j = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
        page.drawImage(await out.embedJpg(await j.arrayBuffer()), { x: 0, y: 0, width: pg.w, height: pg.h });
      }
    } else {
      page = out.addPage([pg.w, pg.h]);
      if (pg.paper && pg.paper !== 'plain') {
        const g = pg.paper === 'grid' ? 17 : 25, ops = [O('q'), O('RG', ...rgb('#cbd7de')), O('w', N(.5))];
        const ln = (a, b, c, d) => ops.push(O('m', N(a), N(pg.h - b)), O('l', N(c), N(pg.h - d)));
        for (let y = pg.paper === 'grid' ? g : 60; y < pg.h; y += g) ln(0, y, pg.w, y);
        if (pg.paper === 'grid') for (let x = g; x < pg.w; x += g) ln(x, 0, x, pg.h);
        page.pushOperators(...ops, O('S'), O('Q'));
      }
      if (pg.k === 'img') {
        if (!pics.has(pg.f)) { const b = await file(doc, pg.f), a = await b.arrayBuffer(); pics.set(pg.f, await (new Uint8Array(a)[0] === 0x89 ? out.embedPng(a) : out.embedJpg(a))); }
        const [x, y, w, h] = pg.box; page.drawImage(pics.get(pg.f), { x, y: pg.h - y - h, width: w, height: h });
      }
    }
    const embed = async f => { if (!pics.has(f)) { const a = await (await file(doc, f)).arrayBuffer(); pics.set(f, await (new Uint8Array(a)[0] === 0x89 ? out.embedPng(a) : out.embedJpg(a))); } return pics.get(f); };
    const ink = inkOf(pg.id); if (!ink.length) continue;
    const fr = page.node.newFontDictionary('Tr', R.ref), fi = page.node.newFontDictionary('Ti', I.ref), gs = page.node.newExtGState('Hl', out.context.obj({ Type: 'ExtGState', BM: 'Multiply', CA: .38 }));
    const ops = [O('q'), O('cm', ...m.map(v => P.PDFNumber.of(+v.toFixed(6)))), O('re', N(0), N(0), N(pg.w), N(pg.h)), O('W'), O('n'), O('J', N(1)), O('j', N(1))];
    const cps = ink.filter(s => rank(s) === 1); let cpOps = [];
    if (cps.length) { // 색연필은 질감이 있어서 투명 그림 한 장으로 넣는다
      const b = boxOf(cps), x = Math.max(0, b[0]), y = Math.max(0, b[1]), w = Math.min(pg.w, b[2]) - x, h = Math.min(pg.h, b[3]) - y;
      if (w > 0 && h > 0) {
        const S = Math.min(4, Math.sqrt(1.2e7 / (w * h))), c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const q = c.getContext('2d'); q.setTransform(S, 0, 0, S, -x * S, -y * S); for (const s of cps) draw(q, s);
        const im = await out.embedPng(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()); cpOps = [O('q'), O('cm', N(c.width / S), N(0), N(0), N(-c.height / S), N(x), N(y + c.height / S)), O('Do', page.node.newXObject('Cp', im.ref)), O('Q')];
      }
    }
    let laid = false;
    for (const s of [...ink].sort((a, b) => rank(a) - rank(b))) {
      if (s.t === 'pic') { ops.push(O('q'), O('cm', N(s.W), N(0), N(0), N(-s.H), N(s.x), N(s.y + s.H)), O('Do', page.node.newXObject('Pic', (await embed(s.f)).ref)), O('Q')); continue; }
      if (rank(s) > 0 && !laid) { laid = true; ops.push(...cpOps); } if (rank(s) === 1) continue;
      const { runs, texts } = parts(s); ops.push(O('q')); if (s.t === 'hl') ops.push(O('gs', gs));
      for (const r of runs) {
        if (r.fill) { ops.push(O('rg', ...rgb(s.c)), ...r.ops.map(o => O(o[0] ? 'l' : 'm', N(o[1]), N(o[2]))), O('f')); continue; }
        ops.push(O('RG', ...rgb(r.c || s.c)), O('w', N(r.w)), O('d', out.context.obj(r.d || []), N(0))); let x, y;
        for (const o of r.ops) {
          if (o[0] < 2) ops.push(O(o[0] ? 'l' : 'm', N(o[1]), N(o[2])));
          else ops.push(O('c', N(x + (o[1] - x) * 2 / 3), N(y + (o[2] - y) * 2 / 3), N(o[3] + (o[1] - o[3]) * 2 / 3), N(o[4] + (o[2] - o[4]) * 2 / 3), N(o[3]), N(o[4])));
          x = o.at(-2); y = o.at(-1);
        }
        ops.push(O('S'));
      }
      for (const t of texts) ops.push(O('BT'), O('rg', ...rgb(s.c)), O('Tf', t.i ? fi : fr, N(t.z)), O('Tm', N(1), N(0), N(0), N(-1), N(t.x), N(t.y)), O('Tj', (t.i ? I : R).encodeText(t.s)), O('ET'));
      ops.push(O('Q'));
    }
    page.pushOperators(...ops, O('Q'));
  }
  return new Blob([await out.save()], { type: 'application/pdf' });
}
export { draw };
