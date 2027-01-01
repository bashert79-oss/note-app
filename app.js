import * as K from './ink.js';
import * as S from './store.js';
import * as F from './pdfio.js';
import * as B from './backup.js';
const $ = id => document.getElementById(id), uid = K.uid;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const [k, v] of Object.entries(props)) if (k.includes('-')) e.setAttribute(k, v); e.append(...kids); return e; };
const IC = {
  back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6',
  addpage: 'M13 3H6v18h7M13 3l5 5v3M13 3v5h5M17 14v7M13.5 17.5h7', pages: 'M4 4h7v7H4zM4 14h7v6H4zM14 6h6M14 9h6M14 16h6M14 19h4', grid: 'M5.5 4h4A1.5 1.5 0 0 1 11 5.5v4A1.5 1.5 0 0 1 9.5 11h-4A1.5 1.5 0 0 1 4 9.5v-4A1.5 1.5 0 0 1 5.5 4zM14.5 4h4A1.5 1.5 0 0 1 20 5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13 9.5v-4A1.5 1.5 0 0 1 14.5 4zM5.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5v-4A1.5 1.5 0 0 1 5.5 13zM14.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 14.5 13z', export: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', import: 'M12 3v12M8 11l4 4 4-4M5 14v6h14v-6',
  more: 'M5 7h14M5 12h14M5 17h14', unlock: 'M6 11h12v9H6zM9 11V7a3.500 3.500 0 0 1 6.800-1.200', lock: 'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11M12 14.500v2', arrow: 'M3 12h17M14 6l6 6-6 6', dots: 'M12 5v.01M12 12v.01M12 19v.01', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  lead: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4M5 15l4 4', pen: 'M12 21l-5-9 3-9h4l3 9zM12 21v-8M12 13a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z', pencil: 'M15 3l4 4-9.500 9.500L4 18l1.500-5.500zM12.500 5.500l4 4M5.500 12.500l4 4M12 21c1.500-3 3 0 4.500-1.500S19 18 20.500 19', hl: 'M8 14l-3 3v3h5l2-2M8 14l8-10 5 4-9 10zM14 20h6', erase: 'M9 19L4 14 14 4l7 7-8 8zM9 9l7 7M9 19h11', cap: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M6.500 16.500l4-6 3 4 1.500-2 2.500 4zM15.500 8.500h.01', box: 'M4 8V4h4M11 4h2M16 4h4v4M20 11v2M20 16v4h-4M13 20h-2M8 20H4v-4M4 13v-2', sel: 'M12 5c5 0 8 2 8 5s-3 5-8 5-8-2-8-5 3-5 8-5zM8 14c-2 1-2 4 0 4s2 3 0 3',
  line: 'M5 19L19 5M4 20h.01M20 4h.01', ell: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 12h.01', axes: 'M12 21V3M9 6l3-3 3 3M3 13h18M18 10l3 3-3 3', para: 'M5 4c2 20 12 20 14 0', poly: 'M4 20C8-6 15 30 20 4', fn: 'M3 12c3-11 6-11 9 0s6 11 9 0', auto: 'M4 17c3-9 5 3 8-4M14 19L20 7M17 3v3M15.500 4.500h3',
};
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IC[n]); s.append(p); return s; };
document.querySelectorAll('[data-i]').forEach(e => e.append(icon(e.dataset.i)));

/* ---------- 설정 ---------- */
const COL = ['#1b1d1f', '#d1202b', '#1f56c4', '#177a45', '#e07b00'], HLC = ['#ffd400', '#5fe07a', '#ff8fc0', '#6cc8ff'];
const LEAD = ['#26282c', '#54585f', '#868b93', '#b8323c', '#2f5aa8'], LEADN = ['진한 연필', '보통 연필', '연한 연필', '빨강', '파랑'];
const CP = ['#3b3b3e', '#d6453d', '#ee8a2e', '#e9bd1f', '#4f9e4f', '#3b8fd0', '#3a55b4', '#8a55b0', '#e07ba4', '#8b5a35'], CPN = ['검정', '빨강', '주황', '노랑', '초록', '하늘', '파랑', '보라', '분홍', '갈색'];
const cfg = { tool: 'pen', pencil: { c: CP[1], w: 2.8 }, lead: { c: LEAD[0], w: 1.5 }, pen: { c: COL[0], w: 1.2 }, hl: { c: HLC[0], w: 13 }, erase: { mode: 'part', r: 10 }, shape: { c: COL[0], w: 1.2, d: 0 }, ell: 0, axes: { grid: true, num: true }, para: 0, poly: 'c2', fn: 'exp', asym: true, mine: {}, recent: [], backup: 0, box: 0, capInk: false, lock: 0, auto: false, steady: 1, finger: false, fast: false };
try { const o = JSON.parse(localStorage.getItem('pilgi') || '{}'); for (const k in o) if (k in cfg) cfg[k] = o[k]; if (cfg.tool === 'fount') cfg.tool = 'lead'; } catch {}
cfg.shape.dl ??= 6.8; cfg.shape.dg ??= 3.2; for (const k of ['pen', 'lead', 'pencil']) { cfg[k].dl ??= k === 'pencil' ? 6 : 3.4; cfg[k].dg ??= k === 'pencil' ? 3 : 2; }
const saveCfg = () => { try { localStorage.setItem('pilgi', JSON.stringify(cfg)); } catch {} };

/* ---------- 알림·대화상자 ---------- */
let toastT; const toast = (m, ms = 2600) => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); if (ms) toastT = setTimeout(() => $('toast').classList.remove('on'), ms); };
const oops = e => { console.error(e); toast(e?.message && /[가-힣]/.test(e.message) ? e.message : '문제가 생겼어요: ' + (e?.message || e?.name || e), 5000); };
function ask(title, body, foot = []) { // 버튼 값으로 끝나는 대화상자
  return new Promise(res => {
    const f = $('dlg').firstElementChild; f.replaceChildren(el('h2', { textContent: title }), ...body, el('div', { className: 'foot' }, ...foot.map(([t, v, c]) => el('button', { textContent: t, value: v, className: c || '', type: v === 'x' ? 'button' : 'submit', onclick: v === 'x' ? () => $('dlg').close('') : null }))));
    $('dlg').returnValue = ''; $('dlg').onclose = () => res($('dlg').returnValue); $('dlg').showModal();
  });
}
const rows = (...r) => el('div', { className: 'rows' }, ...r.map(([v, t, s, c]) => el('button', { value: v, className: c || '' }, t, ...(s ? [el('small', { textContent: s })] : []))));
async function rename(d) {
  const i = el('input', { value: d.name, id: 'nm', maxLength: 80, 'aria-label': '노트 이름' }); setTimeout(() => i.select(), 50);
  if (await ask('노트 이름', [i], [['취소', 'x'], ['저장', 'ok', 'go']]) === 'ok' && i.value.trim()) { d.name = i.value.trim(); await S.saveDoc(d); return true; }
}

const APP = !globalThis.claude && !!document.querySelector('link[rel=manifest]'); // claude.ai 밖에서 여는 독립 앱
/* ---------- 저장 상태 ---------- */
let localOk = true; S.localOk().then(v => { localOk = v; showCloud(); });
function showCloud() {
  const c = S.cloud.state, t = c === 'ok' ? (doc?.local ? '일부는 이 기기에만 저장됨' : '저장됨') : c === 'busy' ? '저장 중' : c === 'wait' ? '연결 중' : c === 'err' ? S.cloud.msg + (localOk ? ' (이 기기에는 저장됨)' : '') : localOk ? (APP ? '이 기기에 저장됨' : '이 기기에만 저장됨') : '저장할 수 없는 창이에요';
  $('cloud2').textContent = t; $('cloud1').textContent = t + (APP && localOk ? ` · 마지막 백업: ${cfg.backup ? new Date(cfg.backup).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '없음'}` : '');
}
let doc = null, inks = new Map;
S.listen({ state: showCloud, list: () => doc || home(), doc: d => { if (doc === d) { layout(); redraw(); } }, ink: k => { if (doc && inks.get(k.id) === k) inkChanged(k.id); } });

/* ---------- 목록 화면 ---------- */
async function home() {
  $('home').hidden = false; $('edit').hidden = true; showCloud(); renew();
  const ds = (await S.all('docs')).sort((a, b) => b.u - a.u);
  $('list').replaceChildren(...(ds.length ? ds.map(d => {
    const sh = el('span', { className: 'sheet' }); if (/^data:image\//.test(d.thumb)) sh.style.backgroundImage = `url("${d.thumb}")`;
    return el('div', { className: 'note' }, el('button', { className: 'open', onclick: () => open(d.id).catch(oops) }, sh, el('b', { textContent: d.name }), el('small', { textContent: `${d.pages.length}쪽 · ${new Date(d.u).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}` })),
      el('button', { className: 'dots', 'aria-label': d.name + ' 메뉴', onclick: () => noteMenu(d).catch(oops) }, icon('dots')));
  }) : [el('p', { textContent: '아직 노트가 없어요. 시험지 PDF를 불러오면 바로 그 위에 풀 수 있고, 쪽 사이에 풀이 페이지를 끼울 수 있어요.' })]));
}
async function noteMenu(d) {
  const v = await ask(d.name, [rows(['name', '이름 바꾸기'], ['del', '삭제', '', 'danger'])], [['닫기', 'x']]);
  if (v === 'name') await rename(d);
  if (v === 'del' && await ask('이 노트를 삭제할까요?', [el('p', { textContent: `"${d.name}"의 필기가 모두 지워지고 되돌릴 수 없어요.` })], [['취소', 'x'], ['삭제', 'ok', 'danger']]) === 'ok') await S.removeDoc(d);
  home();
}
const blank = (w = 595, h = 842, paper = 'grid') => ({ id: uid(), k: 'blank', paper, w, h });
const newDoc = (name, pages) => ({ id: uid(), name, pages, files: {}, gone: [], thumb: '', u: Date.now(), dirty: true });
const today = () => { const d = new Date; return `${d.getMonth() + 1}월 ${d.getDate()}일 풀이`; };
let picking = null;
$('pick').oncancel = () => { picking = null; };
function pick(f, accept = 'application/pdf,.pdf,image/*') { picking = f; $('pick').accept = accept; $('pick').value = ''; $('pick').click(); }
async function bring(fs) {
  toast('불러오는 중…', 0);
  try { const r = await F.take(fs, uid); for (const f of r.files) await S.put('files', { id: f.id, blob: f.blob }); const m = await picking(r, fs); toast(m || `${r.pages.length}쪽을 불러왔어요`, m ? 4500 : 2600); S.persist(); } catch (e) { oops(e); } picking = null;
}
$('pick').onchange = () => { const fs = [...$('pick').files]; if (fs.length) return bring(fs); };
const addFiles = (d, r) => { for (const f of r.files) d.files[f.id] = { type: f.type, name: f.name }; };
const fileNote = async (r, fs) => { const d = newDoc(fs[0].name.replace(/\.\w+$/, ''), r.pages); addFiles(d, r); await S.saveDoc(d); await open(d.id); };
$('newFile').onclick = () => pick(fileNote);
$('newBlank').onclick = async () => { try { const d = newDoc(today(), [blank()]); await S.saveDoc(d); S.persist(); await open(d.id); } catch (e) { oops(e); } };

/* ---------- 백업 ---------- */
$('backup').onclick = async () => {
  const v = await ask('백업·옮기기', [rows(['make', '백업 파일 만들기', '모든 노트와 시험지를 파일 하나로 저장해요'], ['load', '백업 파일 불러오기', '다른 기기나 예전 필기장에서 만든 파일을 넣어요. 지금 있는 노트는 지워지지 않아요'])], [['닫기', 'x']]);
  if (v === 'load') { picking = 1; $('pickBack').value = ''; $('pickBack').click(); }
  if (v === 'make') try {
    toast('백업 파일을 만드는 중…', 0); const b = await B.make((i, n) => toast(`백업 파일을 만드는 중… ${i}/${n}`, 0)); if (!b.notes) return toast('백업할 노트가 없어요');
    if (b.lost.length && await ask('일부 시험지를 찾지 못했어요', [el('p', { textContent: `${b.lost.join(', ')}의 시험지 파일이 이 기기에 없어요. 그 노트는 필기만 백업돼요. 시험지를 불러온 기기에서 백업하면 모두 들어가요.` })], [['취소', 'x'], ['그래도 만들기', 'ok', 'go']]) !== 'ok') return toast('백업을 취소했어요');
    const d = new Date, z = n => String(n).padStart(2, '0'); if (await save(b.blob, `필기장 백업 ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.zip`)) { cfg.backup = Date.now(); saveCfg(); showCloud(); }
  } catch (e) { oops(e); }
};
$('pickBack').oncancel = () => { picking = null; };
$('pickBack').onchange = async () => {
  const f = $('pickBack').files[0]; try { if (f) { toast('백업을 불러오는 중…', 0); const r = await B.load(f, uid, (i, n) => toast(`백업을 불러오는 중… ${i}/${n}`, 0)); S.persist(); await home(); toast(r.added + r.copied ? `노트 ${r.added + r.copied}개를 넣었어요` + (r.copied ? `. ${r.copied}개는 이미 있어서 사본으로 넣었어요` : '') : '모두 이미 있는 노트예요', 5000); } } catch (e) { oops(e); } picking = null;
};

/* ---------- 독립 앱: 설치와 자동 업데이트 ---------- */
let reg = null, prompt = null;
function renew() { if (reg?.waiting && navigator.serviceWorker.controller && !doc && !picking && !$('dlg').open) reg.waiting.postMessage('go'); } // 필기 중에는 바꾸지 않는다
if (APP) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { $('install').hidden = true; });
  $('install').onclick = async () => { const p = prompt; prompt = null; $('install').hidden = true; await p?.prompt(); };
  if (navigator.serviceWorker) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || doc || picking) return; try { sessionStorage.setItem('new', 1); } catch {} location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; renew(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', renew)); }, console.warn);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { reg?.update().catch(() => {}); renew(); } });
    try { if (sessionStorage.getItem('new')) { sessionStorage.removeItem('new'); toast('새 버전으로 바뀌었어요'); } } catch {}
  }
}

/* ---------- 다른 앱에서 공유받기 ---------- */
async function shared() { // 서비스 워커(pwa/sw.js)가 받아 둔 파일을 새 노트로 연다
  if (!APP || !globalThis.caches) return;
  const q = new URLSearchParams(location.search).get('share'); if (q) history.replaceState(null, '', './');
  if (q === 'none' || q === 'fail') return toast(q === 'none' ? '공유받은 파일이 없어요. PDF나 이미지를 공유해 주세요.' : '공유받은 파일을 저장하지 못했어요. 기기의 남은 공간을 확인하고 다시 해 주세요.', 5000);
  const c = await caches.open('share-pilgi'), keys = await c.keys(); if (!keys.length) return;
  const sets = new Map; // 한 번에 공유한 파일끼리 한 노트로
  for (const k of keys) { const r = await c.match(k), id = k.url.split('/').at(-2); if (!r) continue; sets.set(id, [...sets.get(id) || [], new File([await r.arrayBuffer()], decodeURIComponent(r.headers.get('x-name') || '') || '공유한 파일', { type: r.headers.get('content-type') })]); }
  for (const k of keys) await c.delete(k); // 먼저 지운다. 열다가 앱이 꺼지는 파일이 켤 때마다 다시 열리지 않게
  for (const fs of sets.values()) { picking = fileNote; await bring(fs); }
}

/* ---------- 노트 열기·닫기 ---------- */
const stage = $('stage'), base = $('base'); let live = $('live'), bx = base.getContext('2d', { alpha: false }), lx;
function makeLive() { const c = el('canvas', { id: 'live' }); live.replaceWith(c); live = c; lx = c.getContext('2d', cfg.fast ? { desynchronized: true } : undefined); size(); }
let V = { x: 0, y: 0, s: 1 }, D = 1, vw = 0, vh = 0, L = [], tot = { w: 0, h: 0 };
const GAP = 46;
let low = new Map, sharp = new Map, undoS = [], redoS = [], sel = null, cur = null;
async function open(id, view) {
  const d = await S.get('docs', id); if (!d) return home();
  const m = new Map; for (const p of d.pages) m.set(p.id, await S.get('ink', p.id) || { id: p.id, doc: id, s: [], u: 0 });
  doc = d; inks = m; S.track(d, m); undoS = []; redoS = []; sel = cur = null; stopSharp(); low.clear(); sharp.clear(); F.forget(); forgetPics();
  $('home').hidden = true; $('edit').hidden = false; $('title').textContent = d.name; $('panel').hidden = true;
  layout(); size(); view ? V = view : fit(0); bar(); redraw(); settle(); showCloud(); S.pullInk(d);
}
async function close() {
  if (!doc) return; const d = doc;
  if (touched) try { const c = await thumb(d.pages[0], 200); if (c) { d.thumb = c.toDataURL('image/jpeg', .7); await S.saveDoc(d); } } catch (e) { console.warn(e); }
  await dropPics(d).catch(console.warn); touched = false; doc = null; S.track({ id: '' }, new Map); stopSharp(); low.clear(); sharp.clear(); F.forget(); forgetPics(); S.flush(); home();
}
$('back').onclick = () => close().catch(oops);
$('title').onclick = async () => { if (await rename(doc)) $('title').textContent = doc.name; };

/* ---------- 배치와 화면 ---------- */
function layout() {
  tot.w = Math.max(...doc.pages.map(p => p.w), 100); let y = 0;
  L = doc.pages.map(p => { const o = { p, x: (tot.w - p.w) / 2, y }; y += p.h + GAP; return o; }); tot.h = y;
}
function size() {
  const r = stage.getBoundingClientRect(); if (!r.width) return; D = Math.min(devicePixelRatio || 1, 2.5); vw = r.width; vh = r.height;
  for (const c of [base, live]) { const w = Math.round(vw * D), h = Math.round(vh * D); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
}
const fitS = () => Math.min(2, (vw - 24) / tot.w);
function fit(i) { V.s = fitS() * (cfg.lock || 1); V.x = (vw - tot.w * V.s) / 2; V.y = 12 - (L[i]?.y || 0) * V.s; clamp(); }
function clamp() {
  const w = tot.w * V.s, h = tot.h * V.s, m = 12;
  V.x = w + 2 * m <= vw ? (vw - w) / 2 : Math.min(m, Math.max(vw - w - m, V.x));
  V.y = h + 2 * m <= vh ? m : Math.min(m, Math.max(vh - h - m, V.y));
}
new ResizeObserver(() => { if (!doc) return; const c = here(), k = V.s / (fitS() || 1); size(); if (cfg.lock) zoomTo(fitS() * cfg.lock); else if (Math.abs(k - 1) < .02) fit(c); clamp(); compose(); drawLive(); settle(); }).observe(stage);
const vis = () => L.filter(o => { const y = o.y * V.s + V.y; return y < vh && y + o.p.h * V.s > 0; });
const here = () => { const y = (vh * .4 - V.y) / V.s; let i = L.findIndex(o => y < o.y + o.p.h + GAP / 2); return i < 0 ? L.length - 1 : i; };
let raf = 0; const redraw = () => { raf ||= requestAnimationFrame(() => { raf = 0; if (doc) compose(); }); };
let desk = '#b7beb6'; const readDesk = () => { desk = getComputedStyle(stage).backgroundColor; if (doc) redraw(); };
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', readDesk); new MutationObserver(readDesk).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); readDesk();
function compose() {
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.fillStyle = desk; bx.fillRect(0, 0, base.width, base.height); const k = V.s * D;
  for (const { p, x, y } of vis()) {
    const X = Math.round((x * V.s + V.x) * D), Y = Math.round((y * V.s + V.y) * D), W = p.w * k, H = p.h * k, c = lowOf(p), h = sharp.get(p.id);
    bx.fillStyle = '#fff'; bx.fillRect(X, Y, W, H);
    if (c.bg) bx.drawImage(c.bg, X, Y, W, H);
    if (h?.bg) bx.drawImage(h.bg.c, X + h.bg.x * k, Y + h.bg.y * k, h.bg.w * k, h.bg.h * k);
    drawPics(p, X, Y, W, H, k);
    bx.globalCompositeOperation = 'multiply';
    if (h?.ink) {
      const q = h.ink; bx.save(); bx.beginPath(); bx.rect(X, Y, W, H); bx.rect(X + q.x * k, Y + q.y * k, q.w * k, q.h * k); bx.clip('evenodd'); bx.drawImage(c.ink, X, Y, W, H); bx.restore();
      bx.drawImage(q.c, X + q.x * k, Y + q.y * k, q.w * k, q.h * k);
    } else bx.drawImage(c.ink, X, Y, W, H);
    bx.globalCompositeOperation = 'source-over';
  }
  trimPics(); gaps(); const i = here(); $('count').textContent = `${i + 1} / ${L.length}`; showZoom();
  if (i !== nowPage) { nowPage = i; document.querySelectorAll('.th .go').forEach((b, j) => b.classList.toggle('now', j === i)); }
}
/* 풀이에 붙인 그림: 필기 층 아래에 매번 바로 그린다 */
let picBusy = new Set; const isPic = s => s.t === 'pic', noPic = s => !isPic(s);
function forgetPics() { for (const b of K.pics.values()) b?.close(); K.pics.clear(); picBusy = new Set; }
const picsNow = p => (cur?.rest && cur.id === p.id ? cur.rest : inkList(p.id)).filter(isPic);
function drawPics(p, X, Y, W, H, k) {
  const list = picsNow(p); for (const s of inkList(p.id)) if (isPic(s)) needPic(s.f); if (!list.length) return;
  bx.save(); bx.beginPath(); bx.rect(X, Y, W, H); bx.clip(); bx.setTransform(k, 0, 0, k, X, Y); for (const s of list) K.draw(bx, s); bx.restore();
}
function needPic(f) {
  if (K.pics.has(f) || picBusy.has(f)) return; const busy = picBusy; busy.add(f);
  F.picture(doc, f).then(b => { if (busy !== picBusy) return b.close(); busy.delete(f); K.pics.set(f, b); redraw(); drawLive(); }, e => { if (busy === picBusy) oops(e); }); // 못 연 그림은 다시 열 때까지 회색 칸으로 둔다
}
function trimPics() { // 안 보이는 쪽의 그림은 메모리에서 내린다
  if (K.pics.size <= 12) return; const keep = new Set(vis().flatMap(o => inkList(o.p.id).filter(isPic).map(s => s.f)));
  for (const [f, b] of K.pics) if (K.pics.size > 12 && !keep.has(f)) { K.pics.delete(f); b.close(); }
}
async function dropPics(d) { // 지운 그림의 파일 정리. 실행취소 기록이 사라지는 노트 닫을 때만, 다른 기기와 나누지 않는 앱에서만
  if (!APP) return; const used = new Set(d.pages.flatMap(p => inkList(p.id).filter(isPic).map(s => s.f))), old = Object.keys(d.files).filter(f => d.files[f].pic && !used.has(f)); if (!old.length) return;
  for (const f of old) delete d.files[f]; await S.saveDoc(d); for (const f of old) await S.del('files', f);
}
/* 확대 비율: 쪽 너비가 화면에 꼭 맞을 때가 100% */
let zoomNow = '', zoomDoc = null, zoomT = 0;
function showZoom() {
  const t = Math.round(V.s / fitS() * 100) + '%'; if (t === zoomNow && zoomDoc === doc) return; const quiet = zoomDoc !== doc; zoomNow = t; zoomDoc = doc;
  $('zoom').textContent = t; $('zoom').setAttribute('aria-label', `확대 비율 ${t}, 누르면 100%`); if (quiet) return;
  tip(t);
}
function tip(t) { $('ztip').textContent = t; $('ztip').classList.add('on'); clearTimeout(zoomT); zoomT = setTimeout(() => $('ztip').classList.remove('on'), 800); }
function zoomTo(s) { const x = vw / 2, y = vh / 2; vel = null; V.x = x - (x - V.x) * s / V.s; V.y = y - (y - V.y) * s / V.s; V.s = s; clamp(); }
/* 비율 잠금: cfg.lock 에 잠근 비율(1 = 100%)을 두고, 잠긴 동안에는 다른 노트나 화면 방향에서도 그 비율로 연다 */
function lockUi() { const b = $('lock'); b.replaceChildren(icon(cfg.lock ? 'lock' : 'unlock')); b.setAttribute('aria-pressed', !!cfg.lock); b.setAttribute('aria-label', cfg.lock ? '비율 잠금 풀기' : '비율 잠그기'); }
$('lock').onclick = () => { cfg.lock = cfg.lock ? 0 : V.s / fitS(); saveCfg(); lockUi(); toast(cfg.lock ? `${zoomNow}로 잠갔어요. 두 손가락으로도 비율이 바뀌지 않아요.` : '잠금을 풀었어요'); };
$('zoom').onclick = () => { if (cfg.lock) return toast('비율이 잠겨 있어요. 옆의 자물쇠를 누르면 풀려요.'); zoomTo(fitS()); redraw(); drawLive(); settle(); };
let nowPage = -1; const gapB = new Map;
function gaps() { // 쪽 사이 "풀이 페이지" 단추
  const on = new Set; if (GAP * V.s > 30) L.forEach((o, i) => {
    const y = (o.y + o.p.h + GAP / 2) * V.s + V.y; if (y < 0 || y > vh) return; on.add(o.p.id);
    let b = gapB.get(o.p.id); if (!b) { b = el('button', { textContent: '+ 풀이 페이지' }); b.onclick = () => insertBlank(L.findIndex(q => q.p.id === o.p.id)); gapB.set(o.p.id, b); $('gaps').append(b); }
    b.style.left = Math.max(80, Math.min(vw - 80, (o.x + o.p.w / 2) * V.s + V.x)) + 'px'; b.style.top = y + 'px';
  });
  for (const [k, b] of gapB) if (!on.has(k)) { b.remove(); gapB.delete(k); }
}
/* 쪽마다 기본 해상도 층(low)을 두고, 멈추면 보이는 부분만 선명한 층(sharp)을 만든다 */
const inkList = id => inks.get(id)?.s || [];
function paint(c, S0, ox, oy, list, r) {
  const x = c.getContext('2d'); x.setTransform(S0, 0, 0, S0, -ox * S0, -oy * S0); x.save();
  if (r) { x.beginPath(); x.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); x.clip(); x.clearRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); } else x.clearRect(ox, oy, c.width / S0, c.height / S0);
  for (const k of [0, 1, 2]) for (const s of list) if (K.rank(s) === k && (!r || K.meet(K.bbox(s), r))) K.draw(x, s);
  x.restore();
}
function lowOf(p) {
  let c = low.get(p.id); if (c) { c.at = performance.now(); return c; }
  const S0 = Math.min(fitS() * D, Math.sqrt(2.4e6 / (p.w * p.h))); c = { S: S0, at: performance.now(), bg: null, ink: el('canvas', { width: Math.round(p.w * S0), height: Math.round(p.h * S0) }) }; low.set(p.id, c);
  paint(c.ink, S0, 0, 0, inkList(p.id)); const d = doc;
  F.backdrop(d, p, S0).then(b => { if (doc === d) { c.bg = b; redraw(); } }).catch(e => { if (doc === d) { oops(e); } });
  if (low.size > 6) { const keep = new Set(vis().map(o => o.p.id)); for (const [k] of [...low].sort((a, b) => a[1].at - b[1].at)) if (low.size > 6 && !keep.has(k)) low.delete(k); }
  return c;
}
let setT = 0, tok = 0, job = ''; const tasks = new Set;
function stopSharp() { clearTimeout(setT); setT = 0; job = ''; tok++; for (const t of tasks) t.cancel(); tasks.clear(); }
function settle() { const key = [V.x, V.y, V.s, vw, vh].join(); if (key === job) return; stopSharp(); job = key; setT = setTimeout(async () => {
  setT = 0; if (!doc) return; const my = ++tok, S0 = V.s * D, d = doc, shown = vis(), ids = new Set(shown.map(o => o.p.id)); for (const k of sharp.keys()) if (!ids.has(k)) sharp.delete(k);
  const todo = [];
  for (const { p, x, y } of shown) {
    if (S0 <= lowOf(p).S * 1.12) { sharp.delete(p.id); continue; }
    const x0 = Math.max(0, -V.x / V.s - x), y0 = Math.max(0, -V.y / V.s - y), w = Math.min(p.w, (vw - V.x) / V.s - x) - x0, h = Math.min(p.h, (vh - V.y) / V.s - y) - y0; if (w <= 1 || h <= 1) continue;
    const c = el('canvas', { width: Math.ceil(w * S0), height: Math.ceil(h * S0) }), reg = { c, x: x0, y: y0, w: c.width / S0, h: c.height / S0, S: S0 };
    paint(c, S0, x0, y0, inkList(p.id)); const o = sharp.get(p.id) || {}; o.ink = reg; sharp.set(p.id, o); todo.push([p, reg, o]);
  }
  redraw();
  for (const [p, r, o] of todo) try { const c = await F.backdrop(d, p, S0, r.x, r.y, r.w, r.h, tasks); if (my !== tok || doc !== d) return; o.bg = { ...r, c }; redraw(); } catch (e) { if (e?.name !== 'RenderingCancelledException') console.warn(e); }
}, 130); }
function layers(id, f) { const a = low.get(id), b = sharp.get(id)?.ink; if (a) f(a.ink, a.S, 0, 0); if (b) f(b.c, b.S, b.x, b.y); }
function inkChanged(id, r) { layers(id, (c, s, x, y) => paint(c, s, x, y, inkList(id), r)); redraw(); }

/* ---------- 고치기와 실행취소 ---------- */
let touched = false, saveT = new Map;
function store(id) { touched = true; clearTimeout(saveT.get(id)); const k = inks.get(id); saveT.set(id, setTimeout(() => { saveT.delete(id); S.saveInk(k).catch(oops); }, 350)); }
function saveNow() { for (const [id, t] of saveT) { clearTimeout(t); const k = inks.get(id); if (k) S.saveInk(k).catch(oops); } saveT.clear(); S.flush(); }
addEventListener('visibilitychange', () => document.hidden && saveNow()); addEventListener('pagehide', saveNow);
const log = e => { undoS.push(e); if (undoS.length > 200) undoS.shift(); redoS = []; hist(); };
function putInk(id, list, r) { const k = inks.get(id); k.s = list; inkChanged(id, r); store(id); }
function edit(id, after, r) { const before = inks.get(id).s; if (after === before) return; putInk(id, after, r); log({ id, before, after }); }
function setPages(pages, quiet) {
  const before = doc.pages; for (const p of pages) if (!inks.has(p.id)) inks.set(p.id, { id: p.id, doc: doc.id, s: [], u: 0 });
  const ids = new Set(pages.map(p => p.id)); doc.gone = [...new Set([...doc.gone, ...before.map(p => p.id)])].filter(i => !ids.has(i));
  doc.pages = pages; touched = true; sel = null; layout(); if (cfg.lock) zoomTo(fitS() * cfg.lock); clamp(); S.saveDoc(doc).catch(oops); if (!quiet) log({ pb: before, pa: pages }); redraw(); drawLive(); stopSharp(); settle(); panel(); options();
}
function step(from, to, ka, pa) {
  if (cur) return; const e = from.pop(); if (!e) return; to.push(e); sel = null;
  if (e.id) { putInk(e.id, e[ka]); const i = L.findIndex(o => o.p.id === e.id); if (i >= 0 && !vis().some(o => o.p.id === e.id)) goPage(i); } else setPages(e[pa], true);
  hist(); drawLive(); options();
}
const undo = () => step(undoS, redoS, 'before', 'pb'), redo = () => step(redoS, undoS, 'after', 'pa');
const hist = () => { $('undo').disabled = !undoS.length; $('redo').disabled = !redoS.length; };
$('undo').onclick = undo; $('redo').onclick = redo;
function goPage(i) { V.y = 12 - L[i].y * V.s; clamp(); redraw(); settle(); drawLive(); }

/* ---------- 도구 막대 ---------- */
const TOOLS = [['pen', '펜'], ['lead', '연필'], ['pencil', '색연필'], ['hl', '형광펜'], ['erase', '지우개'], ['sel', '영역 선택'], ['cap', '그림 복사'], ['line', '직선 자'], ['ell', '원'], ['axes', '좌표축'], ['para', '포물선'], ['poly', '삼차·사차 그래프'], ['fn', '지수·로그·삼각함수 그래프']], SHAPE = new Set(['line', 'ell', 'axes', 'para', 'poly', 'fn']);
$('tools').append(...TOOLS.map(([k, t]) => el('button', { id: 't-' + k, 'aria-label': t, title: t, onclick: () => { cfg.tool = k; sel = null; bar(); drawLive(); } }, icon(k))));
const selIcon = () => $('t-sel').replaceChildren(icon(cfg.box ? 'box' : 'sel')); selIcon();
function bar() { saveCfg(); for (const [k] of TOOLS) $('t-' + k).setAttribute('aria-pressed', cfg.tool === k); live.classList.toggle('hl', cfg.tool === 'hl'); hist(); options(); }
const STEADY = [['끔', 0], ['약하게', 3], ['보통', 7], ['강하게', 14]];
/* 굵기 막대의 범위. 단위는 pt, 화면에는 mm */
const WR = { pen: [.3, 8], lead: [.5, 10], pencil: [.8, 16], hl: [3, 45], shape: [.3, 8] }, mm = w => { const v = w * .3528; return v.toFixed(v < 1 ? 2 : 1) + 'mm'; };
let prevT = 0;
function widthPreview(st, k) { // 지금 화면 배율에서 보일 굵기 그대로
  const c = $('wprev'), z = V.s * D, p = []; c.width = 280 * D; c.height = 96 * D; const x = c.getContext('2d'); x.setTransform(z, 0, 0, z, 0, 0); const W = 280 / V.s, H = 96 / V.s;
  for (let i = 0; i <= 60; i++) { const t = i / 60; p.push(W * (.14 + .72 * t), H * (.5 + .2 * Math.sin(t * 9)), .3 + .4 * Math.sin(t * Math.PI)); }
  const s = k === 'shape' ? { t: 'line', a: [W * .14, H / 2], b: [W * .86, H / 2] } : { t: k === 'hl' ? 'hl' : 'pen', n: NIB[k] || 0, p }; K.draw(x, { ...s, ...(k === 'hl' ? {} : dashOf(st)), c: st.c, w: st.w });
  c.classList.add('on'); clearTimeout(prevT); prevT = setTimeout(() => c.classList.remove('on'), 900);
}
const selList = () => sel ? inkList(sel.id).filter(s => sel.ids.has(s.id)) : [];
function options() {
  const o = [], t = cfg.tool, btn = (text, on, f, c = '', extra = {}) => el('button', { textContent: text, className: c, onclick: () => { f(); saveCfg(); options(); drawLive(); }, 'aria-pressed': !!on, ...extra }), hr = () => el('hr');
  const restyle = q => { if (sel && SHAPE.has(t)) swap(s => ({ ...s, ...q })); };
  const pens = (st, cols) => { cols.forEach((c, i) => { const b = btn('', st.c === c, () => { st.c = c; restyle({ c }); }, 'sw', { 'aria-label': (cols === CP ? CPN : cols === LEAD ? LEADN : cols === HLC ? ['노랑', '초록', '분홍', '하늘'] : ['검정', '빨강', '파랑', '초록', '주황'])[i] }); b.style.setProperty('--c', c); o.push(b); });
    const k = SHAPE.has(t) ? 'shape' : t, mine = (cfg.mine[k] ||= []);
    mine.forEach(c => { const b = btn('', st.c === c, () => { st.c = c; restyle({ c }); }, 'sw', { 'aria-label': '내 색 ' + c }); b.style.setProperty('--c', c); o.push(b); });
    o.push(btn('', false, () => palette(st.c, st, k).then(c => { if (!c) return; st.c = c; if (!cols.includes(c) && !mine.includes(c)) cfg.mine[k] = [c, ...mine].slice(0, 3); restyle({ c }); saveCfg(); options(); drawLive(); }).catch(oops), 'sw more', { 'aria-label': '다른 색', title: '다른 색' }));
    o.push(hr()); const [lo, hi] = WR[k], kinds = t === 'hl' || t === 'axes' ? 0 : t === 'line' ? 3 : 2;
    for (let i = 0; i < kinds; i++) { // 실선 · 점선 · 화살표
      const on = (st.d || 0) === i || (i === 0 && st.d === 2 && kinds < 3), b = btn('', on, () => { st.d = i; restyle(i === 1 ? { d: 1, dl: st.dl, dg: st.dg } : { d: i }); }, 'wd' + (i === 1 ? ' dashed' : ''), { 'aria-label': ['실선', '점선', '화살표'][i], title: ['실선', '점선', '화살표'][i] }); b.style.setProperty('--h', '3px'); if (i === 2) { b.className = 'ic'; b.append(icon('arrow')); } o.push(b);
    }
    if (kinds && st.d === 1) o.push(btn('점선 모양', false, () => dashes().catch(oops))); if (kinds) o.push(hr());
    // 막대는 왼쪽(가는 쪽)일수록 촘촘하게 움직인다
    const out = el('output', { textContent: mm(st.w) }), rng = el('input', { type: 'range', min: 0, max: 100, step: 1, id: 'width', 'aria-label': '굵기', value: Math.sqrt((st.w - lo) / (hi - lo)) * 100 });
    rng.oninput = () => { const w = lo + (hi - lo) * (rng.value / 100) ** 2; st.w = +w.toFixed(2); out.textContent = mm(st.w); widthPreview(st, k); };
    rng.onchange = () => { saveCfg(); restyle({ w: st.w }); drawLive(); };
    o.push(el('label', { className: 'rng' }, rng, out)); };
  const calm = () => btn('안정화: ' + STEADY[cfg.steady][0], cfg.steady, () => { cfg.steady = (cfg.steady + 1) % 4; toast(['손으로 쓴 그대로 남겨요', '손떨림을 조금 줄여요', '손떨림을 줄여요', '손떨림을 많이 줄여요. 작은 글씨는 뭉개질 수 있어요'][cfg.steady]); });
  if (t === 'pen') { pens(cfg.pen, COL); o.push(hr()); o.push(calm(), btn('자동 보정', cfg.auto, () => { cfg.auto = !cfg.auto; }), el('span', { className: 'tip', textContent: cfg.auto ? '크게 그린 직선과 원을 반듯하게 고쳐요' : '그린 뒤 펜을 떼지 않고 잠깐 멈추면 도형으로 바뀌어요' })); }
  if (t === 'lead') { pens(cfg.lead, LEAD); o.push(hr()); o.push(calm(), el('span', { className: 'tip', textContent: '살살 쓰면 연하게, 꾹 누르면 진하게 써져요' })); }
  if (t === 'pencil') { pens(cfg.pencil, CP); o.push(hr()); o.push(calm(), el('span', { className: 'tip', textContent: '꾹 누르면 진하게 칠해져요' })); }
  if (t === 'hl') { pens(cfg.hl, HLC); o.push(hr(), calm()); }
  if (t === 'erase') { o.push(btn('닿은 부분만', cfg.erase.mode === 'part', () => cfg.erase.mode = 'part'), btn('획 전체', cfg.erase.mode === 'all', () => cfg.erase.mode = 'all'), hr()); [5, 10, 22].forEach((r, i) => { const b = btn('', cfg.erase.r === r, () => cfg.erase.r = r, 'wd', { 'aria-label': ['작게', '보통', '크게'][i] }); b.style.setProperty('--h', [4, 9, 16][i] + 'px'); o.push(b); }); o.push(hr(), btn('이 쪽 필기 모두 지우기', false, () => { const p = L[here()].p; const pics = inkList(p.id).filter(isPic); if (inkList(p.id).length > pics.length) { edit(p.id, pics); toast('지웠어요. 실행취소로 되돌릴 수 있어요.'); } }, 'danger')); }
  if (t === 'poly') { for (const [k, n, tip] of POLY) o.push(btn(n, cfg.poly === k, () => { cfg.poly = k; sel = null; toast(tip, 4000); })); o.push(hr(), btn('식으로 그리기', false, () => equation().catch(oops)), hr()); }
  if (t === 'fn') {
    for (const [k, n, tip] of FNS) o.push(btn(n, cfg.fn === k, () => { cfg.fn = k; sel = null; toast(tip, 4000); })); o.push(hr());
    const one = selList()[0], on = one ? one.as : cfg.asym, has = !['sin', 'cos'].includes(one?.m || cfg.fn); if (has) o.push(btn('점근선', on, () => { cfg.asym = !on; restyle({ as: +cfg.asym }); }));
    o.push(btn('식으로 그리기', false, () => equation().catch(oops)), hr());
  }
  if (SHAPE.has(t)) {
    pens(cfg.shape, COL); o.push(hr());
    if (t === 'ell') o.push(hr(), btn('원', !cfg.ell, () => cfg.ell = 0), btn('타원', cfg.ell, () => cfg.ell = 1));
    if (t === 'axes') for (const [k, n] of [['grid', '격자'], ['num', '눈금 숫자']]) o.push(btn(n, cfg.axes[k], () => { cfg.axes[k] = !cfg.axes[k]; restyle({ [k]: cfg.axes[k] }); }));
    if (t === 'para') o.push(hr(), btn('위아래', !cfg.para, () => cfg.para = 0), btn('좌우', cfg.para, () => cfg.para = 1));
    if (t === 'para' || t === 'axes') o.push(hr(), btn('식으로 그리기', false, () => equation().catch(oops)));
  }
  if (t === 'sel') { [['sel', '자유롭게'], ['box', '박스']].forEach(([ic, n], i) => { const b = btn('', !!cfg.box === !!i, () => { cfg.box = i; selIcon(); }, 'mode', { 'aria-label': n + ' 선택' }); b.append(icon(ic), n); o.push(b); }); o.push(hr()); }
  if (t === 'cap') {
    o.push(btn('필기도 함께', cfg.capInk, () => { cfg.capInk = !cfg.capInk; toast(cfg.capInk ? '원본 위에 쓴 필기도 그림에 함께 담아요' : '필기는 빼고 원본 그림만 담아요'); }), hr(), btn('사진 넣기', false, () => pick(photo, 'image/*')));
    if (clip) o.push(btn('복사한 그림 붙이기', false, () => { toast(''); stick(here(), clip).then(ok => ok && toast(PICTIP, 4500)).catch(oops); }));
    o.push(el('span', { className: 'tip', textContent: '원본의 그림을 네모로 둘러싸면 풀이 페이지에 붙어요' }));
  }
  if (sel && t === 'sel' && selList().some(noPic)) o.push(btn('가늘게', false, () => thick(1 / 1.2)), btn('굵게', false, () => thick(1.2)), btn('색 바꾸기', false, () => { const s = selList().find(noPic); palette(s.c, s, s.t === 'hl' ? 'hl' : ['pen', 'lead', 'pencil', 'lead'][s.n || 0]).then(c => { if (c && sel) { swap(s => isPic(s) ? s : { ...s, c }); drawLive(); options(); } }).catch(oops); }), ...(selList().some(canDash) ? [btn(selList().some(s => canDash(s) && s.d !== 1) ? '점선으로' : '실선으로', false, dashSel)] : []));
  if (sel) o.push(...(o.length ? [hr()] : []), btn('복제', false, copySel), btn('삭제', false, delSel, 'danger'));
  else if (t === 'sel') o.push(el('span', { className: 'tip', textContent: cfg.box ? '조금만 걸치게 끌거나 콕 찍어서 고른 다음, 끌어서 옮기세요' : '둘러싸거나 콕 찍어서 고른 다음, 끌어서 옮기세요' }));
  $('opts').replaceChildren(...o);
}
const FNS = [['exp', '지수', '점근선 위(원점)에서 그래프가 지날 점까지 끌어 보세요'], ['log', '로그', '점근선 위(원점)에서 그래프가 지날 점까지 끌어 보세요'], ['sin', '사인', '가운데 선에서 가장 높은(낮은) 점까지 끌어 보세요'], ['cos', '코사인', '가장 높은 점에서 가장 낮은 점까지 끌어 보세요'], ['tan', '탄젠트', '0이 되는 점에서 지나는 점까지 끌어 보세요. 한 주기의 1/4만큼이에요']];
const POLY = [['c2', '삼차', '한 극점에서 다음 극점까지 끌어 보세요'], ['c0', '삼차(극값 없음)', '변곡점에서 지나는 점까지 끌어 보세요'], ['q3', '사차', '가운데 극점에서 오른쪽 극점까지 끌어 보세요'], ['q1', '사차(극값 1개)', '변곡점에서 극점까지 끌어 보세요']];
function swap(f) { const id = sel.id; edit(id, inkList(id).map(s => sel.ids.has(s.id) ? f(s) : s)); }
const canDash = s => s.t !== 'hl' && s.t !== 'axes' && s.t !== 'pic' && s.d !== 2;
function dashSel() { const on = selList().some(s => canDash(s) && s.d !== 1); swap(s => { if (!canDash(s)) return s; const st = s.t === 'pen' ? cfg[['pen', 'lead', 'pencil', 'lead'][s.n || 0]] : cfg.shape; return on ? { ...s, d: 1, dl: st.dl, dg: st.dg } : { ...s, d: 0 }; }); }
/* 색상표: 세로줄이 같은 색 계열, 가로줄이 밝기 */
const PAL = ('000000 26282c 3f4347 5a5e63 767b80 92979b adb1b5 c8cccf e3e5e7 ffffff ' + 'e5322d f07f13 f2c200 5cb338 13a89e 2ba3e0 2f5fd0 7b4bc4 dd3f8f 8b5a35 ' + '8f1a1a a34f00 8a6d00 2c6b2f 0b625c 12587f 1d3577 472a80 87205a 4f3220 ' + 'f4a3a0 f8c48a f9e38a b6dd9c 98d9d3 a4d8f3 a8bdf0 c9b0ea f3aecd cfb196').split(' ').map(c => '#' + c);
const hsv2hex = (h, s, v) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
function hex2hsv(c) { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [d ? 60 * (v === r ? (g - b) / d + 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4) % 360 : 0, v ? d / v : 0, v]; }
async function palette(c, st, k) { // 고른 색(#rrggbb)을 돌려준다. 취소하면 undefined
  let [h, s, v] = hex2hsv(c);
  const pv = el('canvas', { id: 'pal-v' }), sv = el('div', { id: 'pal-sv', role: 'img', ariaLabel: '진하기와 밝기' }, el('i')), hue = el('input', { type: 'range', min: 0, max: 359, id: 'pal-h', 'aria-label': '색 계열' }), all = [];
  const chip = q => { const b = el('button', { type: 'button', className: 'chip', 'aria-label': '색 ' + q, onclick: () => { c = q; [h, s, v] = hex2hsv(q); show(); } }); b.style.background = q; all.push([b, q]); return b; };
  const mix = () => { c = hsv2hex(h, s, v); show(); }; hue.oninput = () => { h = +hue.value; if (s < .05) s = .8; if (v < .1) v = .85; mix(); };
  const at = e => { const b = sv.getBoundingClientRect(), f = q => Math.max(0, Math.min(1, q)); s = f((e.clientX - b.left) / b.width); v = 1 - f((e.clientY - b.top) / b.height); mix(); };
  sv.onpointerdown = e => { sv.setPointerCapture(e.pointerId); at(e); }; sv.onpointermove = e => { if (sv.hasPointerCapture(e.pointerId)) at(e); };
  function show() {
    for (const [b, q] of all) b.setAttribute('aria-pressed', q === c); hue.value = h; sv.style.setProperty('--h', `hsl(${h} 100% 50%)`); sv.firstChild.style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%;background:${c}`;
    const w = pv.clientWidth || 390, z = V.s * D, x = pv.getContext('2d'), p = []; pv.width = w * D; pv.height = 60 * D; x.setTransform(z, 0, 0, z, 0, 0);
    for (let i = 0; i <= 90; i++) { const t = i / 90; p.push((24 + (w - 48) * t) / V.s, (30 + 14 * Math.sin(t * 14)) / V.s, .3 + .4 * Math.sin(t * Math.PI)); }
    K.draw(x, { t: k === 'hl' ? 'hl' : 'pen', n: NIB[k] || 0, p, c, w: st.w });
  }
  const body = [pv, el('div', { className: 'pal' }, ...PAL.map(chip))]; if (cfg.recent.length) body.push(el('p', { className: 'cap', textContent: '최근에 만든 색' }), el('div', { className: 'pal' }, ...cfg.recent.map(chip)));
  const done = ask('색 고르기', [...body, el('p', { className: 'cap', textContent: '직접 만들기' }), sv, hue], [['취소', 'x'], ['이 색 쓰기', 'ok', 'go']]); show();
  if (await done !== 'ok') return; if (!PAL.includes(c)) cfg.recent = [c, ...cfg.recent.filter(q => q !== c)].slice(0, 10); saveCfg(); return c;
}
const PDASH = [['점', 0, 1.8], ['촘촘하게', 2.2, 1.5], ['보통', 3.4, 2], ['길게', 7, 3]];
const DASH = [['점', 0, 3], ['촘촘하게', 3.4, 2.3], ['보통', 6.8, 3.2], ['길게', 14, 5.7]];
async function dashes() { // 점선 한 칸의 길이와 칸 사이 간격
  const own = SHAPE.has(cfg.tool), st = own ? cfg.shape : cfg[cfg.tool], SET = own ? DASH : PDASH, c = el('canvas', { id: 'dashv' }), was = [st.dl, st.dg];
  const slide = (name, key, max) => { const out = el('output'), i = el('input', { type: 'range', min: 0, max: 100, step: 1, id: 'dash-' + key, 'aria-label': name }); i.oninput = () => { st[key] = +((i.value / 100) ** 2 * max).toFixed(2); if (key === 'dg') st.dg = Math.max(.6, st.dg); show(); }; return { row: el('label', { className: 'sl' }, name, i, out), set: () => { if (document.activeElement !== i) i.value = Math.sqrt(st[key] / max) * 100; out.textContent = key === 'dl' && st.dl <= st.w ? '점' : mm(st[key]); } }; };
  const a = slide('길이', 'dl', 45), b = slide('간격', 'dg', 45), ps = SET.map(([n, l, g]) => el('button', { type: 'button', textContent: n, onclick: () => { st.dl = l; st.dg = g; ps.forEach(p => p.blur()); show(); } }));
  function show() {
    a.set(); b.set(); ps.forEach((p, i) => p.setAttribute('aria-pressed', SET[i][1] === st.dl && SET[i][2] === st.dg)); const w = c.clientWidth || 380, z = V.s * D, x = c.getContext('2d'); c.width = w * D; c.height = 90 * D; x.setTransform(z, 0, 0, z, 0, 0);
    const s = { c: st.c, w: st.w, d: 1, dl: st.dl, dg: st.dg };
    if (!own) { const p = []; for (let i = 0; i <= 90; i++) { const t = i / 90; p.push((20 + (w - 40) * t) / V.s, (45 + 26 * Math.sin(t * 14)) / V.s, .3 + .35 * Math.sin(t * Math.PI)); } K.draw(x, { ...s, t: 'pen', n: NIB[cfg.tool] || 0, p }); return; }
    K.draw(x, { ...s, t: 'line', a: [16 / V.s, 24 / V.s], b: [(w - 16) / V.s, 24 / V.s] }); K.draw(x, { ...s, t: 'para', x: w / 2 / V.s, y: 78 / V.s, a: -34 * V.s / (w / 2 - 16) ** 2, o: 0, r: [[(16 - w / 2) / V.s, (w / 2 - 16) / V.s]] });
  }
  const done = ask('점선 모양', [c, el('div', { className: 'dash' }, ...ps), a.row, b.row], [['취소', 'x'], ['적용', 'ok', 'go']]); show();
  if (await done !== 'ok') [st.dl, st.dg] = was; else if (sel && SHAPE.has(cfg.tool)) swap(s => ({ ...s, dl: st.dl, dg: st.dg })); saveCfg(); drawLive(); options();
}
function thick(k) { swap(s => isPic(s) ? s : ({ ...s, w: +Math.max(.2, Math.min(60, s.w * k)).toFixed(3) })); }
function delSel() { if (!sel) return; const { id, ids } = sel; sel = null; edit(id, inkList(id).filter(s => !ids.has(s.id))); drawLive(); options(); }
function copySel() { const c = selList().map(s => ({ ...K.move(s, 16, 16), id: uid() })); edit(sel.id, [...inkList(sel.id), ...c]); sel = { id: sel.id, ids: new Set(c.map(s => s.id)) }; }
let lastEq = 'x^3-3x+1', lastFn = {}; const EQ = { exp: '2^x', log: 'log₂(x)', sin: 'sin(x)', cos: 'cos(x)', tan: 'tan(x)' };
async function equation() {
  const I = el('input', { id: 'eq-f', value: cfg.tool === 'poly' ? lastEq : cfg.tool === 'fn' ? lastFn[cfg.fn] || EQ[cfg.fn] : 'x^2', autocomplete: 'off', spellcheck: false, 'aria-label': 'y =', 'autocapitalize': 'off' }), msg = el('p', { className: 'bad', role: 'status' });
  const check = () => { try { K.parse(I.value); msg.textContent = ''; return true; } catch { msg.textContent = I.value.trim() ? '아직 읽을 수 없는 식이에요' : ''; return false; } }; I.oninput = check;
  const key = (t, v = t) => el('button', { type: 'button', textContent: t, onclick: () => { I.setRangeText(v, I.selectionStart, I.selectionEnd, 'end'); check(); }, onpointerdown: e => e.preventDefault() });
  const v = await ask('식으로 그리기', [el('div', { className: 'eq' }, el('span', { textContent: 'y =' }), I), msg,
    el('div', { className: 'keys' }, key('x'), key('x²', 'x^2'), key('x³', 'x^3'), key('x⁴', 'x^4'), key('+'), key('−', '-'), key('('), key(')'), key('/'), key('√', '√('), key('| |', '|'), key('π'), key('sin', 'sin('), key('cos', 'cos('), key('eˣ', 'e^x'), key('ln', 'ln('), key('tan', 'tan('), key('2ˣ', '2^x'), key('log₂', 'log₂('), key('log', 'log(')),
    el('p', { textContent: '(x-1)^2(x+2)처럼 인수분해한 식도 돼요. 그냥 log는 밑이 10이에요. 이 쪽에 좌표축이 없으면 새로 그려요.' })], [['취소', 'x'], ['그리기', 'ok', 'go']]);
  if (v !== 'ok') return; if (!I.value.trim() || !check()) return toast('식을 읽지 못했어요. x^3-3x+1처럼 써 주세요.', 4000);
  const f = K.parse(I.value); if (cfg.tool === 'poly') lastEq = I.value; if (cfg.tool === 'fn') lastFn[cfg.fn] = I.value;
  const o = L[here()], id = o.p.id, list = [...inkList(id)]; let ax = selList().find(s => s.t === 'axes') || list.findLast(s => s.t === 'axes');
  if (!ax) { const cx = Math.max(130, Math.min(o.p.w - 130, (vw / 2 - V.x) / V.s - o.x)), cy = Math.max(130, Math.min(o.p.h - 130, (vh / 2 - V.y) / V.s - o.y)); list.push(ax = axes(cx, cy, 110, 110)); }
  const s = K.plot(ax, f, cfg.shape); if (!s) return toast('그래프가 좌표축 범위 밖에 있어요. 좌표축을 넓히거나 눈금을 줄여 보세요.');
  list.push(s); edit(id, list); sel = { id, ids: new Set([s.id]) }; drawLive(); options();
}
const axes = (x, y, w, h) => ({ id: uid(), t: 'axes', c: cfg.shape.c, w: cfg.shape.w, x, y, l: w, r: w, u: h, b: h, g: 20, ...cfg.axes });

/* ---------- 펜 입력 ---------- */
const HIT = () => 12 / V.s; let holdT = 0, lastPen = -1e9, hover = null;
const toDoc = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - V.x) / V.s, (e.clientY - r.top - V.y) / V.s]; };
const at = ([x, y]) => L.find(o => y >= o.y - 4 && y <= o.y + o.p.h + 4 && x >= o.x - 4 && x <= o.x + o.p.w + 4);
const inPage = (e, o) => { const [x, y] = toDoc(e); return [x - o.x, y - o.y]; };
function snap(id, x, y) { // 좌표축의 원점·격자점에 붙이기
  for (const s of inkList(id)) if (s.t === 'axes' && x > s.x - s.l && x < s.x + s.r && y > s.y - s.u && y < s.y + s.b) { const gx = s.x + Math.round((x - s.x) / s.g) * s.g, gy = s.y + Math.round((y - s.y) / s.g) * s.g; if (Math.hypot(gx - x, gy - y) < Math.min(9 / V.s, s.g * .4)) return [gx, gy]; }
  return [x, y];
}
const axAt = (id, x, y) => inkList(id).findLast(s => s.t === 'axes' && x > s.x - s.l - 1 && x < s.x + s.r + 1 && y > s.y - s.u - 1 && y < s.y + s.b + 1);
function fnSnap(id, m, [ox, oy], x, y) { // 좌표축 위의 삼각함수는 가로를 π 단위에 붙인다
  const ax = axAt(id, ox, oy), q = snap(id, x, y); if (!ax || m === 'exp' || m === 'log') return q;
  const u = ax.g * Math.PI / (m === 'tan' ? 8 : 4), k = Math.round((x - ox) / u), sx = ox + k * u, gy = ax.y + Math.round((y - ax.y) / ax.g) * ax.g, tol = Math.min(9 / V.s, ax.g * .3);
  return [k && Math.abs(sx - x) < tol ? sx : x, Math.abs(gy - y) < tol ? gy : y];
}
const NIB = { pencil: 2, lead: 3 }; // 획의 n 값. 1은 없앤 만년필로, 예전 필기를 보여 줄 때만 쓴다
function begin(e, erase) {
  const o = at(toDoc(e)); if (!o) { if (sel) { sel = null; options(); drawLive(); } return false; }
  const [x, y] = inPage(e, o), id = o.p.id, t = erase ? 'erase' : NIB[cfg.tool] ? 'pen' : cfg.tool, kind = NIB[cfg.tool] || 0; if (setT) stopSharp(); cur = { t, o, id, pid: e.pointerId, x, y };
  if (t === 'pen' || t === 'hl') { const pr = press(e); Object.assign(cur, { st: kind ? cfg[cfg.tool] : cfg[t], n: kind, p: [x, y, pr], pr, hx: e.clientX, hy: e.clientY }); arm(); }
  else if (t === 'cap') cur.p = [[x, y]];
  else if (t === 'erase') { cur.before = inkList(id); rub(x, y); }
  else {
    const list = selList(), one = sel?.id === id && list.length === 1 && list[0], h = one && K.handles(one).filter(h => t !== 'sel' && one.t !== t ? false : h[0] !== 'c').find(h => Math.hypot(h[1] - x, h[2] - y) < HIT() * 1.3);
    const bb = sel?.id === id && K.boxOf(list);
    if (h) Object.assign(cur, { t: 'handle', h: h[0], from: one, now: one });
    else if (t === 'sel' && bb && Math.hypot(bb[2] - x, bb[3] - y) < HIT() * 1.5) Object.assign(cur, { t: 'move', list, scale: bb });
    else if (bb && (t === 'sel' ? x > bb[0] && x < bb[2] && y > bb[1] && y < bb[3] : one && K.hit(one, x, y, HIT() * .5))) Object.assign(cur, { t: 'move', list });
    else { sel = null; if (t === 'sel') cur.p = [[x, y]]; else { [cur.x, cur.y] = snap(id, x, y); } }
    if (cur.t === 'move' || cur.t === 'handle') { cur.rest = inkList(id).filter(s => !sel.ids.has(s.id)); lift(cur.rest); }
  }
  drawLive(); return true;
}
function lift(rest) { layers(cur.id, (c, s, x, y) => paint(c, s, x, y, rest)); compose(); }
const press = e => e.pointerType === 'pen' ? Math.max(.02, e.pressure || .02) ** .8 : .5;
function arm() { clearTimeout(holdT); if (cur.t === 'pen') holdT = setTimeout(() => { if (!cur?.p || cur.shape) return; const s = K.recognise(cur.p, cur.st, true), b = s && K.bbox(s); if (s && Math.hypot(b[2] - b[0], b[3] - b[1]) * V.s > 40) { cur.shape = s; const n = cur.p.length; cur.k = s.t === 'ell' ? s.rx / Math.max(4, Math.hypot(cur.p[n - 3] - s.x, cur.p[n - 2] - s.y)) : 0; navigator.vibrate?.(12); drawLive(); } }, 480); }
function moveTo(e) {
  const c = cur, id = c.id;
  if (c.t === 'pen' || c.t === 'hl') {
    if (c.shape) { const [x, y] = inPage(e, c.o), s = c.shape; if (Math.hypot(e.clientX - c.hx, e.clientY - c.hy) < 5 && !c.adj) return; c.adj = true; if (s.t === 'line') c.shape = { ...s, b: K.straight(s.a, [x, y]) }; if (s.t === 'ell') { const r = Math.max(2, Math.hypot(x - s.x, y - s.y) * c.k); c.shape = { ...s, rx: r, ry: r * s.ry / s.rx }; } drawLive(); return; }
    const evs = e.getCoalescedEvents?.() || [], min = .6 / V.s;
    for (const v of evs.length ? evs : [e]) { const [x, y] = inPage(v, c.o), n = c.p.length; c.pr += (press(v) - c.pr) * .45; const d = Math.hypot(x - c.p[n - 3], y - c.p[n - 2]); if (d >= min) { c.p.push(x, y, c.pr); } }
    if (Math.hypot(e.clientX - c.hx, e.clientY - c.hy) > 4) { c.hx = e.clientX; c.hy = e.clientY; arm(); }
    c.pred = e.pointerType === 'pen' ? (e.getPredictedEvents?.() || []).slice(0, 2).flatMap(v => [...inPage(v, c.o), c.pr]) : null;
  } else {
    let [x, y] = inPage(e, c.o);
    if (c.t === 'erase') { const d = Math.hypot(x - c.x, y - c.y), n = Math.max(1, Math.ceil(d / (cfg.erase.r / V.s * .5))), a = c.x, b = c.y; for (let i = 1; i <= n; i++) rub(a + (x - a) * i / n, b + (y - b) * i / n); c.x = x; c.y = y; }
    else if (c.t === 'sel' || c.t === 'cap') { if (c.t === 'cap') { x = Math.max(0, Math.min(c.o.p.w, x)); y = Math.max(0, Math.min(c.o.p.h, y)); } if (cfg.box || c.t === 'cap') { const [a, b] = c.p[0]; c.p = [[a, b], [x, b], [x, y], [a, y], [a, b]]; } else c.p.push([x, y]); }
    else if (c.t === 'move') { if (c.scale) { const b = c.scale, k = Math.max(.15, Math.min(8, ((x - b[0]) + (y - b[1])) / (b[2] - b[0] + b[3] - b[1]))); c.now = c.list.map(s => K.move(s, 0, 0, k, b[0], b[1])); } else { let dx = x - c.x, dy = y - c.y; if (Math.hypot(dx, dy) * V.s < 3 && !c.now) return; if (c.list.length === 1 && 'x' in c.list[0] && c.list[0].t !== 'axes' && noPic(c.list[0])) { const s = c.list[0], q = snap(id, s.x + dx, s.y + dy); dx = q[0] - s.x; dy = q[1] - s.y; } c.now = c.list.map(s => K.move(s, dx, dy)); } }
    else if (c.t === 'handle') { if (c.h !== 'g') [x, y] = c.from.t === 'axes' ? [x, y] : c.from.t === 'fn' && c.h === 'P1' ? fnSnap(id, c.from.m, c.from.P[0], x, y) : snap(id, x, y); c.now = K.drag(c.from, c.h, x, y); }
    else c.shape = shapeTo(c, ...(c.t === 'fn' ? fnSnap(id, cfg.fn, [c.x, c.y], x, y) : snap(id, x, y)));
  }
  drawLive();
}
function shapeTo(c, x, y) {
  const b = { id: uid(), t: c.t, c: cfg.shape.c, w: cfg.shape.w, d: cfg.shape.d === 2 && c.t !== 'line' ? 0 : cfg.shape.d, dl: cfg.shape.dl, dg: cfg.shape.dg }, dx = Math.abs(x - c.x), dy = Math.abs(y - c.y); if (Math.hypot(dx, dy) * V.s < 6) return null;
  if (c.t === 'line') return { ...b, a: [c.x, c.y], b: K.straight([c.x, c.y], [x, y]) };
  if (c.t === 'ell') { const r = Math.hypot(dx, dy); return { ...b, x: c.x, y: c.y, rx: cfg.ell ? Math.max(3, dx) : r, ry: cfg.ell ? Math.max(3, dy) : r }; }
  if (c.t === 'poly') { const a = [c.x, c.y], q = [x, y], m = cfg.poly; return K.poly(b, m, m === 'q3' ? [[2 * c.x - x, y], a, q] : [a, q]); }
  if (c.t === 'fn') return K.fn({ ...b, as: +cfg.asym }, cfg.fn, [c.x, c.y], [x, y], axAt(c.id, c.x, c.y));
  if (c.t === 'axes') return axes(c.x, c.y, Math.max(24, dx), Math.max(24, dy));
  return { ...b, x: c.x, y: c.y, o: cfg.para, ...K.paraFrom(c.x, c.y, x, y, cfg.para) };
}
function rub(x, y) { const r = cfg.erase.r / V.s, list = inkList(cur.id), out = K.eraseAt(list, x, y, r, cfg.erase.mode === 'all'); hover = [cur.o, x, y]; if (!out) return; const keep = new Set(out), box = K.boxOf(list.filter(s => !keep.has(s))); inks.get(cur.id).s = out; inkChanged(cur.id, box); }
function add(id, s) { // 새 획은 덧그리기만 한다
  const list = inks.get(id).s, after = [...list, s]; inks.get(id).s = after; log({ id, before: list, after }); store(id);
  if (K.rank(s) < 2) { const b = K.bbox(s); layers(id, (c, k, x, y) => paint(c, k, x, y, after, b)); } else layers(id, (c, k, ox, oy) => { const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -ox * k, -oy * k); K.draw(x, s); });
}
function end(cancel) {
  clearTimeout(holdT); const c = cur; cur = null; if (!c) return; const id = c.id;
  if (c.t === 'pen' || c.t === 'hl') {
    if (cancel) { drawLive(); return settle(); }
    if (c.p.length === 3) c.p[2] = Math.max(.5, c.p[2]); // 콕 찍은 점이 너무 작지 않게
    const st = c.st, raw = { id: uid(), ...look(c, c.p) }; raw.p = K.simplify(raw.p, .07, 24); let s = c.shape;
    if (!s && cfg.auto && c.t === 'pen') { const q = K.recognise(c.p, c.st, false), b = q && K.bbox(q); if (q && Math.hypot(b[2] - b[0], b[3] - b[1]) > 60) s = q; }
    add(id, raw); if (s) edit(id, [...inkList(id).slice(0, -1), s]); // 실행취소하면 손으로 그린 획으로 돌아간다
  } else if (c.t === 'erase') { const after = inkList(id); if (after !== c.before) { log({ id, before: c.before, after }); store(id); } hover = null; }
  else if (c.t === 'cap') { const q = c.p[2]; if (!cancel && q) { const [a, b] = c.p[0], r = [Math.max(0, Math.min(a, q[0])), Math.max(0, Math.min(b, q[1])), Math.min(c.o.p.w, Math.max(a, q[0])), Math.min(c.o.p.h, Math.max(b, q[1]))]; if (Math.min(r[2] - r[0], r[3] - r[1]) * V.s > 14) capture(c.o.p, r).catch(oops); } }
  else if (c.t === 'sel') {
    const p = c.p, first = p[0], list = inkList(id), far = p.some(q => Math.hypot(q[0] - first[0], q[1] - first[1]) * V.s > 8); let ids;
    if (!far) { const on = s => K.hit(s, ...first, HIT() * .7), s = list.findLast(s => noPic(s) && on(s)) || list.findLast(s => isPic(s) && on(s)); ids = s ? [s.id] : []; }
    else if (cfg.box) { const b = [0, 1].map(k => p.map(q => q[k])), q = [Math.min(...b[0]), Math.min(...b[1]), Math.max(...b[0]), Math.max(...b[1])]; ids = list.filter(s => isPic(s) ? most(p, s) : K.touch(s, q)).map(s => s.id); } // 박스는 일부만 닿아도 고른다. 그림은 위의 필기만 고를 수 있게 대부분 감싸야 고른다
    else ids = list.filter(s => most(p, s)).map(s => s.id);
    sel = ids.length ? { id, ids: new Set(ids) } : null;
  } else if (c.t === 'move' || c.t === 'handle') {
    const now = c.now && [c.now].flat(), m = new Map(now?.map(s => [s.id, s])); if (now && c.now !== c.from && !cancel) edit(id, inkList(id).map(s => m.get(s.id) || s)); else inkChanged(id);
  } else if (c.shape && !cancel) { add(id, c.shape); sel = { id, ids: new Set([c.shape.id]) }; }
  compose(); drawLive(); options(); settle();
}
const most = (p, s) => { const q = samples(s); return q.filter(z => inside(p, z)).length > q.length * .6; };
const samples = s => isPic(s) ? Array.from({ length: 64 }, (_, i) => [s.x + s.W * (i % 8 + .5) / 8, s.y + s.H * ((i >> 3) + .5) / 8]) : s.p ? s.p.reduce((o, v, i) => (i % 3 || o.push([v, s.p[i + 1]]), o), []) : K.parts(s).runs.flatMap(r => r.ops.map(o => o.slice(-2)));
const inside = (p, [x, y]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };

const sigma = () => STEADY[cfg.steady][1] / V.s; // 화면에서 같은 세기로 느껴지게
const dashOf = st => st.d === 1 ? { d: 1, dl: st.dl, dg: st.dg } : {};
function look(c, p) { // 화면에 보일 획: 안정화한다
  p = K.steady(p, sigma()); return { t: c.t, ...(c.n ? { n: c.n } : {}), ...(c.t === 'pen' ? dashOf(c.st) : {}), c: c.st.c, w: c.st.w, p };
}
function drawLive() {
  if (!lx) return; lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, live.width, live.height); if (!doc) return;
  const o = cur?.o || (sel && L.find(q => q.p.id === sel.id)), k = V.s * D, red = '#d1202b';
  const T = q => lx.setTransform(k, 0, 0, k, Math.round((q.x * V.s + V.x) * D), Math.round((q.y * V.s + V.y) * D));
  if (o) {
    T(o); lx.save(); lx.beginPath(); lx.rect(0, 0, o.p.w, o.p.h); lx.clip();
    if (cur && (cur.t === 'pen' || cur.t === 'hl')) K.draw(lx, cur.shape || look(cur, cur.pred?.length ? [...cur.p, ...cur.pred] : [...cur.p]));
    else if (cur?.shape) { K.draw(lx, cur.shape); const s = cur.shape; if (s.t === 'line') { const d = Math.round(Math.atan2(s.a[1] - s.b[1], s.b[0] - s.a[0]) * 180 / Math.PI); tag(`${(d + 180) % 180}°`, s.b[0], s.b[1]); } }
    const now = cur?.now ? [cur.now].flat() : sel?.id === o.p.id ? selList() : []; if (cur?.t === 'move' || cur?.t === 'handle') now.forEach(s => K.draw(lx, s));
    lx.restore(); T(o); lx.lineWidth = 1.2 / V.s; lx.strokeStyle = red;
    const g = cur?.shape || (cur?.t === 'handle' && cur.now); if (g?.t === 'fn') { const ax = axAt(cur.id, ...g.P[0]), q = g.P.at(-1); if (ax) tag(K.fnNote(g, ax.g), ...q); lx.lineWidth = 1.2 / V.s; }
    if (cur?.t === 'sel' || cur?.t === 'cap') { lx.setLineDash([5 / V.s, 4 / V.s]); lx.beginPath(); cur.p.forEach((q, i) => i ? lx.lineTo(...q) : lx.moveTo(...q)); if (cfg.box || cur.t === 'cap') { lx.fillStyle = '#d1202b14'; lx.fill(); } lx.stroke(); lx.setLineDash([]); }
    else if (now.length) {
      const one = now.length === 1 && now[0], hs = one ? K.handles(one) : [], b = K.boxOf(now);
      if (cfg.tool === 'sel') { lx.setLineDash([5 / V.s, 4 / V.s]); lx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); lx.setLineDash([]); if (!hs.length || one) knob(b[2], b[3], true); }
      for (const [n, x, y] of hs) if (n !== 'c') knob(x, y, n === 'g' || n[0] === 'r' && n.length > 1);
    }
  }
  if (hover) { T(hover[0]); lx.lineWidth = 1.2 / V.s; lx.strokeStyle = '#17191a'; lx.fillStyle = '#ffffff66'; lx.beginPath(); lx.arc(hover[1], hover[2], cfg.erase.r / V.s, 0, 7); lx.fill(); lx.stroke(); }
  function knob(x, y, sq) { const r = 6 / V.s; lx.beginPath(); sq ? lx.rect(x - r * .8, y - r * .8, r * 1.6, r * 1.6) : lx.arc(x, y, r, 0, 7); lx.fillStyle = '#fff'; lx.fill(); lx.lineWidth = 2 / V.s; lx.stroke(); }
  function tag(t, x, y) { lx.font = `600 ${14 / V.s}px system-ui`; lx.fillStyle = red; lx.fillText(t, x + 14 / V.s, y - 14 / V.s); }
}

/* 손가락: 한 손가락 스크롤, 두 손가락 확대. 펜이 화면 가까이 있으면 손은 모두 무시한다 */
const touch = new Map; let G = null, vel = null, fly = 0;
const penNear = () => performance.now() - lastPen < 600;
function gesture() { const t = [...touch.values()], r = stage.getBoundingClientRect(); if (!t.length) { G = null; return; } const cx = t.reduce((a, p) => a + p[0], 0) / t.length - r.left, cy = t.reduce((a, p) => a + p[1], 0) / t.length - r.top; G = { cx, cy, d: t.length > 1 ? Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]) : 0, V: { ...V }, n: t.length, go: G?.go || t.length > 1 }; }
function pan() {
  const t = [...touch.values()], r = stage.getBoundingClientRect(), n = t.length, cx = t.reduce((a, p) => a + p[0], 0) / n - r.left, cy = t.reduce((a, p) => a + p[1], 0) / n - r.top;
  if (!G.go) { if (Math.hypot(cx - G.cx, cy - G.cy) < 7) return; G.go = true; G.cx = cx; G.cy = cy; stopSharp(); }
  let s = G.V.s; if (n > 1 && G.d && cfg.lock) { if (Math.abs(Math.log(Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]) / G.d)) > .12) tip(`${zoomNow} 잠김`); } else if (n > 1 && G.d) s = Math.max(Math.min(.35, fitS() * .5), Math.min(8, s * Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]) / G.d));
  const now = performance.now(), py = V.y, px = V.x; V.s = s; V.x = cx - (G.cx - G.V.x) * s / G.V.s; V.y = cy - (G.cy - G.V.y) * s / G.V.s; clamp();
  if (n === 1) { const dt = Math.max(1, now - (vel?.t || now - 16)), m = .35; vel = { t: now, x: (vel?.x || 0) * (1 - m) + (V.x - px) / dt * m, y: (vel?.y || 0) * (1 - m) + (V.y - py) / dt * m }; } else vel = null;
  redraw(); drawLive();
}
function glide() { cancelAnimationFrame(fly); if (!vel || performance.now() - vel.t > 60 || Math.hypot(vel.x, vel.y) < .15) { vel = null; return settle(); } let last = performance.now(); const f = now => { if (!vel || !doc) return; const dt = Math.min(40, now - last); last = now; V.x += vel.x * dt; V.y += vel.y * dt; clamp(); const q = Math.exp(-dt / 320); vel.x *= q; vel.y *= q; compose(); drawLive(); if (Math.hypot(vel.x, vel.y) < .03) { vel = null; settle(); } else fly = requestAnimationFrame(f); }; fly = requestAnimationFrame(f); }
const ours = e => !e.target.closest('button,aside');
stage.addEventListener('pointerdown', e => {
  if (e.pointerType === 'pen') { lastPen = performance.now(); if (touch.size) { if (G && !G.go) V = { ...G.V }; touch.clear(); G = null; redraw(); } }
  if (!ours(e) || !doc) return; e.preventDefault(); if (document.activeElement !== document.body) document.activeElement?.blur?.();
  if (e.pointerType === 'touch') {
    if (penNear() || (cur && !cur.finger)) return; vel = null; cancelAnimationFrame(fly);
    if (cfg.finger) { if (!touch.size && !cur) { try { stage.setPointerCapture(e.pointerId); } catch {} if (begin(e)) { cur.finger = [e.clientX, e.clientY]; return; } } else if (cur?.finger) { touch.set(cur.pid, cur.finger); if (cur.t === 'erase') inks.get(cur.id).s = cur.before; const id = cur.id; end(true); inkChanged(id); } }
    touch.set(e.pointerId, [e.clientX, e.clientY]); gesture(); return;
  }
  if (cur) return; vel = null; cancelAnimationFrame(fly);
  if (e.pointerType === 'mouse' && e.button === 1) return;
  try { stage.setPointerCapture(e.pointerId); } catch {}
  begin(e, e.button === 2 || e.button === 5 || !!(e.buttons & 34)); // S펜 옆 단추·뒤쪽 지우개
});
stage.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen') lastPen = performance.now();
  if (cur?.pid === e.pointerId) { if (cur.finger) cur.finger = [e.clientX, e.clientY]; moveTo(e); return; }
  if (touch.has(e.pointerId)) { touch.set(e.pointerId, [e.clientX, e.clientY]); if (G) pan(); return; }
  if (cfg.tool === 'erase' && doc && !cur && e.pointerType !== 'touch' && ours(e)) { const o = at(toDoc(e)), had = hover; hover = o ? [o, ...inPage(e, o)] : null; if (had || hover) drawLive(); }
  else if (hover && !cur) { hover = null; drawLive(); }
});
const up = cancel => e => {
  if (e.pointerType === 'pen') lastPen = performance.now();
  if (cur?.pid === e.pointerId) return end(cancel && cur.t !== 'erase' && !(cur.p?.length > 12 && cur.t !== 'sel'));
  if (touch.delete(e.pointerId)) { const was = G?.go; if (touch.size) gesture(); else { G = null; if (was) glide(); else if (sel) { sel = null; drawLive(); options(); } } }
};
stage.addEventListener('pointerup', up(false)); stage.addEventListener('pointercancel', up(true));
stage.addEventListener('pointerleave', () => { if (hover && !cur) { hover = null; drawLive(); } });
stage.addEventListener('contextmenu', e => e.preventDefault()); stage.addEventListener('touchstart', e => ours(e) && e.preventDefault(), { passive: false });
stage.addEventListener('wheel', e => {
  if (!ours(e) || !doc) return; e.preventDefault(); const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if ((e.ctrlKey || e.metaKey) && cfg.lock) tip(`${zoomNow} 잠김`); else if (e.ctrlKey || e.metaKey) { const s = Math.max(.25, Math.min(8, V.s * Math.exp(-e.deltaY / 300))); V.x = x - (x - V.x) * s / V.s; V.y = y - (y - V.y) * s / V.s; V.s = s; } else { V.x -= e.deltaX; V.y -= e.deltaY; }
  clamp(); redraw(); drawLive(); settle();
}, { passive: false });
addEventListener('keydown', e => {
  if (!doc || $('dlg').open || $('grid').open) return; const k = e.key.toLowerCase(), m = e.ctrlKey || e.metaKey;
  if (m && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (m && k === 'y') { e.preventDefault(); redo(); } else if ((k === 'delete' || k === 'backspace') && sel) { e.preventDefault(); delSel(); }
});

/* ---------- 그림 복사: 원본에서 네모로 떠서 풀이 페이지에 붙이기 ---------- */
let clip = null; // 마지막으로 뜬 그림 { blob, name, W, H }. 다른 노트에도 붙일 수 있다
const PICTIP = '풀이 페이지에 붙였어요. 끌어서 옮기고 모서리로 크기를 바꿔요. 펜을 고르면 그 위에 쓸 수 있어요.';
const toBlob = (c, t, q) => new Promise((r, j) => c.toBlob(b => b ? r(b) : j(Error('그림을 만들지 못했어요')), t, q));
async function withPics(d, list, x) { // 화면에 없는 쪽의 그림까지 파일에서 읽어 그린다
  for (const s of list.filter(isPic)) { const b = await F.picture(d, s.f).catch(e => console.warn(e)); if (b) { x.imageSmoothingQuality = 'high'; x.drawImage(b, s.x, s.y, s.W, s.H); b.close(); } }
}
async function capture(p, [x0, y0, x1, y1]) {
  const d = doc, w = x1 - x0, h = y1 - y0, S0 = Math.min(4, Math.sqrt(3e6 / (w * h))), list = inkList(p.id); toast('그림을 복사하는 중…', 0);
  const c = await F.backdrop(d, p, S0, x0, y0, w, h), x = c.getContext('2d'); x.setTransform(S0, 0, 0, S0, -x0 * S0, -y0 * S0); await withPics(d, list, x);
  if (cfg.capInk) { const n = el('canvas', { width: c.width, height: c.height }); paint(n, S0, x0, y0, list); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(n, 0, 0); }
  let blob = await toBlob(c, 'image/png'); if (blob.size > 5e5) { const j = await toBlob(c, 'image/jpeg', .92); if (j.size < blob.size) blob = j; } // 사진·스캔본은 JPG가 훨씬 작다
  clip = { blob, name: '복사한 그림', W: w, H: h }; if (doc !== d) return toast(''); const i = doc.pages.findIndex(q => q.id === p.id); if (i >= 0 && await stick(i, clip)) toast(PICTIP, 4500);
}
async function stick(i, g, have) { // i쪽의 풀이 페이지(바로 뒤의 빈 쪽들) 가운데 자리가 남은 곳에 붙인다. 없으면 새로 끼운다
  const d = doc, f = have || uid(); if (!have) await S.put('files', { id: f, blob: g.blob }); S.persist(); if (doc !== d) return; d.files[f] = { type: g.blob.type, name: g.name, pic: 1 };
  const m = 28, room = p => { const k = Math.min(1, (p.w - 2 * m) / g.W, (p.h - 2 * m) / g.H), b = K.boxOf(inkList(p.id)), y = b ? Math.max(m, b[3] + 16) : m; return { t: 'pic', f, x: m, y, W: g.W * k, H: g.H * k, w: 0 }; };
  let j = d.pages[i].k === 'blank' ? i : i + 1, s = null; for (; d.pages[j]?.k === 'blank'; j++) { const q = room(d.pages[j]); if (q.y + q.H <= d.pages[j].h - m + 1) { s = q; break; } }
  if (!s) { const o = d.pages[i], n = blank(o.w, o.h, d.pages[j - 1].k === 'blank' ? d.pages[j - 1].paper : 'grid'); setPages(d.pages.toSpliced(j, 0, n)); s = room(n); } else S.saveDoc(d).catch(oops);
  const id = d.pages[j].id; s.id = uid(); edit(id, [...inkList(id), s]); cfg.tool = 'sel'; sel = { id, ids: new Set([s.id]) }; vel = null;
  V.y = Math.min(12 - L[j].y * V.s, vh * .2 - (L[j].y + s.y) * V.s); if (s.y * V.s + s.H * V.s < vh * .8) V.y = 12 - L[j].y * V.s; clamp(); bar(); redraw(); drawLive(); settle(); return true;
}
async function photo(r, fs) { // 카메라로 찍거나 고른 사진을 풀이 페이지에
  if (r.pages.some(p => p.k !== 'img')) throw Error('사진이나 이미지 파일을 골라 주세요.');
  for (const [n, p] of r.pages.entries()) { const [, , w, h] = p.box, k = Math.min(1, 360 / Math.max(w, h)); await stick(here(), { blob: r.files[n].blob, name: fs[n].name, W: w * k, H: h * k }, r.files[n].id); } return PICTIP;
}

/* ---------- 쪽 넣기·목록 ---------- */
function insertBlank(i) { const p = doc.pages[i]; setPages(doc.pages.toSpliced(i + 1, 0, blank(p.w, p.h))); goPage(i + 1); toast('풀이 페이지를 넣었어요'); }
$('insert').onclick = async () => {
  const i = here(), v = await ask('넣기', [rows(['blank', '풀이 페이지', `${i + 1}쪽 바로 뒤에 모눈종이 한 장`], ['plain', '흰 종이', `${i + 1}쪽 바로 뒤에 한 장`], ['lines', '줄 노트', `${i + 1}쪽 바로 뒤에 한 장`], ['each', '쪽마다 풀이 페이지', '모든 시험지 쪽 뒤에 한 장씩'], ['file', 'PDF나 문제 사진', `${i + 1}쪽 뒤에 불러오기`])], [['닫기', 'x']]);
  if (v === 'blank') insertBlank(i);
  if (v === 'plain' || v === 'lines') { const p = doc.pages[i]; setPages(doc.pages.toSpliced(i + 1, 0, blank(p.w, p.h, v))); goPage(i + 1); }
  if (v === 'each') setPages(doc.pages.flatMap((p, j) => p.k !== 'blank' && doc.pages[j + 1]?.k !== 'blank' ? [p, blank(p.w, p.h)] : [p]));
  if (v === 'file') pick(async r => { addFiles(doc, r); setPages(doc.pages.toSpliced(i + 1, 0, ...r.pages)); goPage(i + 1); });
};
async function thumb(p, w) {
  const k = w / p.w, d = doc, c = low.get(p.id)?.bg || await F.backdrop(d, p, Math.max(k, .5)), o = el('canvas', { width: w, height: Math.round(p.h * k) }), x = o.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); x.setTransform(k, 0, 0, k, 0, 0); await withPics(d, inkList(p.id), x); x.setTransform(1, 0, 0, 1, 0, 0); const n = el('canvas', { width: o.width, height: o.height }); paint(n, k, 0, 0, inkList(p.id)); x.globalCompositeOperation = 'multiply'; x.drawImage(n, 0, 0); return o;
}
let io;
function panel() {
  if ($('panel').hidden) return; io?.disconnect(); io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.p) { const p = e.target.p; e.target.p = null; thumb(p, 180).then(c => e.target.replaceChildren(c)).catch(console.warn); } }), { root: $('panel'), rootMargin: '300px' });
  const mv = (i, j) => { const a = [...doc.pages], [p] = a.splice(i, 1); a.splice(j, 0, p); setPages(a); };
  $('thumbs').replaceChildren(...doc.pages.map((p, i) => {
    const g = el('button', { className: 'go' + (i === here() ? ' now' : ''), 'aria-label': `${i + 1}쪽으로`, onclick: () => goPage(i) }); g.style.minHeight = Math.min(212, 180 * p.h / p.w) + 'px'; g.p = p; io.observe(g);
    const b = (n, t, f, off) => el('button', { 'aria-label': `${i + 1}쪽 ${t}`, title: t, disabled: !!off, onclick: f }, icon(n));
    return el('div', { className: 'th' }, g, el('div', {}, el('span', { textContent: `${i + 1}쪽` }), b('up', '위로', () => mv(i, i - 1), !i), b('down', '아래로', () => mv(i, i + 1), i === doc.pages.length - 1), b('addpage', '뒤에 풀이 페이지', () => insertBlank(i)), b('trash', '삭제', () => { setPages(doc.pages.toSpliced(i, 1)); toast('쪽을 뺐어요. 실행취소로 되돌릴 수 있어요.'); }, doc.pages.length === 1)));
  }));
}
$('panelBtn').onclick = () => { $('panel').hidden = !$('panel').hidden; panel(); $('thumbs').children[here()]?.scrollIntoView({ block: 'center' }); };

/* ---------- 전체 페이지 보기 ---------- */
let gio = null, want = new Set, drawing = false; // want: 화면 가까이에 있어 그릴 칸
async function drawCells() { // 쪽이 많아도 느려지지 않게 한 칸씩, 보이는 칸부터 그린다
  if (drawing) return; drawing = true;
  try {
    while (want.size) {
      const seen = b => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }, b = [...want].find(seen) || want.values().next().value; want.delete(b);
      try { const c = await thumb(b.p, Math.round(190 * Math.min(devicePixelRatio || 1, 2))); if (b.isConnected && b.near) b.firstChild.replaceChildren(c); } catch (e) { console.warn(e); }
    }
  } finally { drawing = false; }
}
function gridShow(written) {
  $('gridAll').setAttribute('aria-pressed', !written); $('gridInk').setAttribute('aria-pressed', written); gio?.disconnect(); want.clear();
  gio = new IntersectionObserver(es => { for (const { target: b, isIntersecting: v } of es) { b.near = v; if (v) want.add(b); else { want.delete(b); b.firstChild.replaceChildren(); } } drawCells(); }, { root: $('grid'), rootMargin: '800px' }); // 멀어진 칸은 비워 메모리를 아낀다
  const now = here(), cells = doc.pages.flatMap((p, i) => {
    if (written && !inkList(p.id).length) return [];
    const s = el('span', { className: 'pg' }), b = el('button', { className: 'cell', 'aria-label': `${i + 1}쪽으로 이동`, onclick: () => { const j = doc.pages.findIndex(q => q.id === p.id); $('grid').close(); if (j >= 0) goPage(j); } }, s, el('b', { textContent: i + 1 }));
    s.style.aspectRatio = `${p.w}/${p.h}`; if (i === now) b.setAttribute('aria-current', 'page'); b.p = p; return [b];
  });
  $('cells').replaceChildren(...(cells.length ? cells : [el('p', { textContent: '아직 필기한 페이지가 없어요.' })])); cells.forEach(b => gio.observe(b));
  $('grid').scrollTop = 0; $('cells').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}
$('gridBtn').onclick = () => { $('gridName').textContent = doc.name; $('grid').showModal(); gridShow(false); };
$('gridAll').onclick = () => gridShow(false); $('gridInk').onclick = () => gridShow(true); $('gridX').onclick = () => $('grid').close();
$('grid').onclose = () => { gio?.disconnect(); want.clear(); $('cells').replaceChildren(); };

/* ---------- 내보내기 ---------- */
let dl; const downloads = globalThis.claude?.use ? globalThis.claude.use('downloads').then(d => dl = d, () => null) : null;
async function save(blob, name) {
  if (!downloads) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('저장했어요'); return true; }
  await Promise.race([downloads, new Promise(r => setTimeout(r, 8000))]);
  if (!dl) throw Error('이 창에서는 파일을 저장할 수 없어요. 크롬에서 열어 주세요.');
  try { await dl.save({ filename: name, data: blob }); toast('저장했어요'); return true; } catch (e) { if (e?.code === 'declined') return void toast('저장을 취소했어요'); throw Error(e?.code === 'host_unavailable' || e?.code === 'unavailable' ? '이 앱에서는 파일을 저장할 수 없어요. 크롬에서 이 페이지를 열어 주세요.' : '파일을 저장하지 못했어요. 잠시 뒤에 다시 해 주세요.'); }
}
$('export').onclick = async () => {
  const i = here(), v = await ask('PDF로 내보내기', [rows(['all', '전체', `${doc.pages.length}쪽, 필기 포함`], ['one', '지금 쪽만', `${i + 1}쪽`])], [['닫기', 'x']]); if (!v) return;
  try { toast('PDF를 만드는 중…', 0); const b = await F.exportPdf(doc, v === 'one' ? [doc.pages[i]] : doc.pages, inkList, (a, n) => toast(`PDF를 만드는 중… ${a}/${n}`, 0)); toast('저장할 준비가 됐어요', 0); await save(b, doc.name.replace(/[\\/:*?"<>|]/g, ' ') + '.pdf'); } catch (e) { oops(e); }
};
$('more').onclick = async () => {
  const ck = (k, t, s) => { const i = el('input', { type: 'checkbox', id: 'cf-' + k, checked: cfg[k] }); i.onchange = () => { cfg[k] = i.checked; saveCfg(); if (k === 'fast') { makeLive(); bar(); drawLive(); } }; return el('label', { className: 'ck' }, i, el('span', {}, t, el('small', { textContent: s }))); };
  const full = el('button', { type: 'button', textContent: document.fullscreenElement ? '전체 화면 끝내기' : '전체 화면으로 쓰기', onclick: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('이 창에서는 전체 화면을 쓸 수 없어요')); $('dlg').close(''); } });
  await ask('설정', [el('div', { className: 'rows' }, full), ck('finger', '손가락으로도 쓰기', '끄면 펜으로만 써지고 손바닥은 무시해요'), ck('fast', '빠른 펜 반응', '펜이 늦게 따라오면 켜 보세요. 화면이 깜빡이면 끄세요')], [['닫기', 'x', 'go']]);
};

/* ---------- 시작 ---------- */
makeLive(); lockUi(); const hot = globalThis.claude?.hot; hot?.snapshot(() => { saveNow(); return doc ? { doc: doc.id, V: { ...V } } : {}; });
if (APP && /[?&]share=/.test(location.search)) picking = 1; // 공유받은 파일을 여는 동안 새 버전으로 바뀌지 않게
const boot = d => (d?.doc ? open(d.doc, d.V) : home().then(shared).finally(() => { picking = null; })).catch(oops).then(() => S.connect()); hot?.ready ? hot.ready(boot) : boot(hot?.data);
