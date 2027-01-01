// 획과 도형: 모양 계산, 그리기, 지우기, 자동 보정
// 좌표는 모두 쪽(page) 기준 pt, y는 아래로 증가. 획 객체는 바꾸지 않고 새로 만든다.
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const cache = new WeakMap();
const memo = (s, k, f) => { let m = cache.get(s); if (!m) cache.set(s, m = {}); return m[k] ??= f(); };

/* 획 하나를 { runs:[{w,ops,c,d}], texts } 로 푼다. ops: [0,x,y]=이동 [1,x,y]=선 [2,cx,cy,x,y]=곡선 */
export function parts(s) { return memo(s, 'parts', () => build(s)); }
function build(s) {
  if (s.t === 'pen' || s.t === 'hl') return { runs: penRuns(s), texts: [] };
  // dl·dg: 눈에 보이는 점선 길이와 간격(둥근 끝만큼 뺀다). 값이 없는 예전 도형은 굵기에 맞춘 기본 모양
  const d = s.d === 1 ? (s.dl != null ? [Math.max(.01, s.dl - s.w), s.dg + s.w] : [s.w * 3 + 2, s.w * 2 + 2]) : null, runs = [], texts = [];
  const line = (pts, o = {}) => runs.push({ w: s.w, d, ops: pts.map((p, i) => [i ? 1 : 0, p[0], p[1]]), ...o });
  const arrow = (x, y, a, z, o = {}) => line([[x - z * Math.cos(a - .42), y - z * Math.sin(a - .42)], [x, y], [x - z * Math.cos(a + .42), y - z * Math.sin(a + .42)]], { d: null, ...o });
  if (s.t === 'line') {
    line([s.a, s.b]);
    if (s.d === 2) arrow(s.b[0], s.b[1], Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]), 5 + s.w * 3);
  } else if (s.t === 'ell') {
    const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 60 * Math.PI; pts.push([s.x + s.rx * Math.cos(t), s.y + s.ry * Math.sin(t)]); }
    line(pts);
  } else if (s.t === 'para') {
    for (const [t0, t1] of s.r) {
      const pts = []; for (let i = 0; i <= 80; i++) pts.push(paraPt(s, t0 + (t1 - t0) * i / 80));
      line(pts);
    }
  } else if (s.t === 'poly') {
    const f = polyAt(s), [t0, t1] = s.r, pts = []; for (let i = 0; i <= 140; i++) { const t = t0 + (t1 - t0) * i / 140; pts.push([s.P[0][0] + t, f(t)]); }
    line(pts);
  } else if (s.t === 'fn') { const { ls, as } = fnLines(s); if (s.as) for (const l of as) line(l, { c: s.c, w: Math.min(s.w, .7), d: [4, 3.2] }); for (const l of ls) line(l);
  } else if (s.t === 'plot') { for (const l of s.q) line(l);
  } else if (s.t === 'axes') {
    const { x, y, l, r, u, b, g } = s, nx0 = -Math.floor((l - 4) / g), nx1 = Math.floor((r - 13) / g), ny0 = -Math.floor((b - 4) / g), ny1 = Math.floor((u - 13) / g);
    if (s.grid) {
      const o = { w: .4, c: '#aab4bd' };
      for (let i = nx0; i <= nx1; i++) if (i) line([[x + i * g, y - u], [x + i * g, y + b]], o);
      for (let i = ny0; i <= ny1; i++) if (i) line([[x - l, y - i * g], [x + r, y - i * g]], o);
    }
    line([[x - l, y], [x + r, y]]); line([[x, y + b], [x, y - u]]);
    arrow(x + r, y, 0, 6); arrow(x, y - u, -Math.PI / 2, 6);
    texts.push({ s: 'x', x: x + r - 5, y: y + 13, z: 12, i: 1 }, { s: 'y', x: x - 12, y: y - u + 9, z: 12, i: 1 }, { s: 'O', x: x - 10, y: y + 11, z: 10, i: 1 });
    if (s.num) {
      const st = g >= 15 ? 1 : g >= 8 ? 2 : 5, z = Math.min(9, Math.max(6, g * .45));
      for (let i = nx0; i <= nx1; i++) if (i) { line([[x + i * g, y - 2], [x + i * g, y + 2]], { w: Math.min(s.w, .8) }); if (i % st === 0) texts.push({ s: String(i), x: x + i * g - (i < 0 ? z * .55 : z * .25), y: y + z + 3, z }); }
      for (let i = ny0; i <= ny1; i++) if (i) { line([[x - 2, y - i * g], [x + 2, y - i * g]], { w: Math.min(s.w, .8) }); if (i % st === 0) texts.push({ s: String(i), x: x - 5 - z * .5 * String(i).length, y: y - i * g + z * .35, z }); }
    }
  }
  return { runs, texts };
}
export const paraPt = (s, t) => s.o ? [s.x + s.a * t * t, s.y + t] : [s.x + t, s.y + s.a * t * t];

/* 만년필: 점의 세 번째 값은 굵기 비율. 부드러운 띠 모양의 윤곽을 만들어 채운다 */
function nibRuns(s) {
  const p = s.p, n = p.length / 3, W = s.w / 2, ops = [], S = [];
  const put = (x, y, r) => { const l = S.at(-1); if (!l || dist(l[0], l[1], x, y) > .05) S.push([x, y, Math.max(.12, r * W)]); };
  put(p[0], p[1], p[2]);
  for (let i = 1; i < n; i++) { // 이웃 점의 중간을 잇는 이차 곡선을 잘게 나눈다
    const a = i * 3 - 3, b = i * 3, last = i === n - 1, x0 = i > 1 ? (p[a - 3] + p[a]) / 2 : p[a], y0 = i > 1 ? (p[a - 2] + p[a + 1]) / 2 : p[a + 1], r0 = i > 1 ? (p[a - 1] + p[a + 2]) / 2 : p[a + 2];
    const x2 = (p[a] + p[b]) / 2, y2 = (p[a + 1] + p[b + 1]) / 2, r2 = (p[a + 2] + p[b + 2]) / 2, k = Math.max(1, Math.min(24, Math.ceil((dist(x0, y0, p[a], p[a + 1]) + dist(p[a], p[a + 1], x2, y2)) / .9)));
    for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t, f = (v0, v1, v2) => u * u * v0 + 2 * u * t * v1 + t * t * v2; put(f(x0, p[a], x2), f(y0, p[a + 1], y2), f(r0, p[a + 2], r2)); }
    if (last) put(p[b], p[b + 1], p[b + 2]);
  }
  const disc = ([x, y, r]) => { const k = r > 1.2 ? 18 : 12; for (let i = 0; i < k; i++) { const t = i / k * 2 * Math.PI; ops.push([i ? 1 : 0, x + r * Math.cos(t), y + r * Math.sin(t)]); } };
  disc(S[0]); if (S.length === 1) return [{ w: 0, fill: 1, ops }]; disc(S.at(-1));
  const nor = (a, b) => { const l = dist(a[0], a[1], b[0], b[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; };
  let A = [], B = [], pn = nor(S[0], S[1]); const side = (q, m) => { A.push([q[0] + m[0] * q[2], q[1] + m[1] * q[2]]); B.push([q[0] - m[0] * q[2], q[1] - m[1] * q[2]]); };
  const flush = () => { [...A, ...B.reverse()].forEach((q, i) => ops.push([i ? 1 : 0, ...q])); A = []; B = []; };
  side(S[0], pn);
  for (let i = 1; i < S.length - 1; i++) {
    const m = nor(S[i], S[i + 1]), turn = Math.abs(Math.atan2(pn[0] * m[1] - pn[1] * m[0], pn[0] * m[0] + pn[1] * m[1]));
    if (turn > .35 || turn * S[i][2] > dist(...S[i].slice(0, 2), ...S[i + 1].slice(0, 2)) * .8) { side(S[i], pn); flush(); disc(S[i]); side(S[i], m); }
    else { const x = pn[0] + m[0], y = pn[1] + m[1], l = Math.hypot(x, y); side(S[i], [x / l, y / l]); }
    pn = m;
  }
  side(S.at(-1), pn); flush(); return [{ w: 0, fill: 1, ops }];
}
/* 색연필: 종이 결에 고정된 알갱이 무늬로 칠한다. 세게 누를수록 결이 촘촘히 메워진다 */
let grain; const pats = new Map;
function pattern(ctx, color, lv, lead) { // lead: 연필. 결이 곱고 글씨가 또렷하다
  const key = color + lv + (lead ? 'L' : ''); if (pats.has(key)) return pats.get(key); const N = 192;
  if (!grain) { // 어느 기기에서나 같은 결이 나오게 씨앗을 고정
    let a = 20261228; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const w = Float32Array.from({ length: N * N }, rnd), v = new Float32Array(N * N), at = (x, y) => w[(y + N) % N * N + (x + N) % N];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) v[y * N + x] = at(x, y) * 1.4 + at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1) + .5 * (at(x - 1, y - 1) + at(x + 1, y + 1));
    const o = [...v.keys()].sort((i, j) => v[i] - v[j]); grain = new Float32Array(N * N); o.forEach((i, k) => grain[i] = k / o.length);
  }
  if (pats.size > 120) pats.clear();
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), cover = (lead ? [.5, .62, .73, .83, .92, 1] : [.34, .46, .58, .7, .82, .93])[lv], [lo, hi] = lead ? [.16 + .05 * lv, .6] : [.06, .8];
  for (let i = 0; i < N * N; i++) { im.data.set(rgb, i * 4); im.data[i * 4 + 3] = 255 * (lo + hi * Math.max(0, Math.min(1, (cover - grain[i]) / .22 + .5))); }
  x.putImageData(im, 0, 0); const p = ctx.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(lead ? .3 : .48)); pats.set(key, p); return p;
}
export const rank = s => s.t === 'pic' ? -1 : s.t === 'hl' ? 0 : s.n > 1 ? 1 : 2; // 그림은 맨 아래, 그 위에 형광펜, 색연필·연필, 나머지 순으로 쌓는다

/* 필압(p의 세 번째 값)과 속도 v(px/ms)를 만년필 굵기 비율로 바꾼다. px: 화면 1px의 쪽 길이 */
export function nib(p, v, px, done) {
  const n = p.length / 3, o = p.slice(), at = new Float64Array(n); for (let i = 1; i < n; i++) at[i] = at[i - 1] + dist(p[i * 3 - 3], p[i * 3 - 2], p[i * 3], p[i * 3 + 1]);
  const T = at[n - 1], raw = i => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), th = Math.atan2(p[b * 3 + 1] - p[a * 3 + 1], p[b * 3] - p[a * 3]);
    return (.2 + 1.7 * p[i * 3 + 2] ** 1.25) * (1 - .42 * Math.min(1, (v[i] || 0) / 2.2)) * (n > 2 ? 1 + .13 * Math.cos(2 * (th - Math.PI / 4)) : 1); // 내리긋는 획은 굵고 빠른 획은 가늘게
  };
  let f = raw(Math.min(2, n - 1)); const flick = Math.min(1, Math.max(v[n - 1] || 0, v[n - 3] || 0) / .7), L = Math.min(9 * px, T * .3), E = Math.min(22 * px, T * .45);
  for (let i = 0; i < n; i++) {
    f += (raw(i) - f) * (1 - Math.exp(-(i ? at[i] - at[i - 1] : 0) / (5 * px))); let g = f;
    if (T > 4 * px) { if (at[i] < L) g *= .5 + .5 * Math.sqrt(at[i] / L); if (done && T - at[i] < E) g *= 1 - .8 * flick * (1 - (T - at[i]) / E); } // 끝을 튕기면 가늘게 빠진다
    o[i * 3 + 2] = Math.min(1.9, Math.max(.12, g));
  }
  return o;
}
/* 점선 글씨: 획을 매끈한 곡선으로 잘게 나눈 뒤 길이를 재어 토막 낸다. 토막마다 원래 필압이 남는다. dp: 앞이 지워진 획의 시작 위치 */
function dashed(s) {
  const p = s.p, n = p.length / 3, q = [[p[0], p[1], p[2]]];
  for (let i = 1; i < n; i++) {
    const a = i * 3 - 3, b = i * 3, A = i > 1 ? [0, 1, 2].map(k => (p[a - 3 + k] + p[a + k]) / 2) : [p[a], p[a + 1], p[a + 2]], M = [p[a], p[a + 1], p[a + 2]], B = [0, 1, 2].map(k => (p[a + k] + p[b + k]) / 2);
    const m = Math.max(1, Math.min(40, Math.ceil((dist(A[0], A[1], M[0], M[1]) + dist(M[0], M[1], B[0], B[1])) / .8))); for (let j = 1; j <= m; j++) { const t = j / m, u = 1 - t; q.push(A.map((v, k) => u * u * v + 2 * u * t * M[k] + t * t * B[k])); }
    if (i === n - 1) q.push([p[b], p[b + 1], p[b + 2]]);
  }
  const on = Math.max(.02, s.dl - s.w), T = on + s.dg + s.w, out = []; let at = (s.dp || 0) % T, cur = at < on ? [...q[0]] : null;
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1], b = q[i], d = dist(a[0], a[1], b[0], b[1]); let t = 0; if (!d) continue;
    for (;;) { // 다음 경계까지 나아간다
      const left = (at < on ? on : T) - at; if (left > d - t) { at += d - t; if (cur) cur.push(...b); break; }
      t += left; const e = a.map((v, k) => v + (b[k] - v) * t / d); if (at < on) { cur?.push(...e); if (cur) out.push(cur); cur = null; at = on; } else { cur = e; at = 0; }
    }
  }
  if (cur) out.push(cur); return out;
}
function penRuns(s) {
  if (s.d === 1 && s.t === 'pen' && s.p.length > 3) return dashed(s).flatMap(p => penRuns({ ...s, d: 0, p }));
  if (s.n === 1) return nibRuns(s);
  const p = s.p, n = p.length / 3, hl = s.t === 'hl', runs = [];
  const cp = s.n > 1, [w0, w1] = s.n === 3 ? [.7, .1] : [.8, .07], lvl = pr => Math.max(0, Math.min(5, Math.round(pr * 7 - .6)));
  const W = pr => hl ? s.w : cp ? s.w * (w0 + w1 * lvl(pr)) : Math.max(1, Math.round((.35 + 1.3 * pr) / .12)) * .12 * s.w;
  if (n === 1) return [{ w: W(p[2]), ...(cp ? { g: lvl(p[2]) } : {}), ops: [[0, p[0], p[1]], [1, p[0] + .02, p[1]]] }];
  let run = { w: W(p[2]), ops: [[0, p[0], p[1]]] }, ex = p[0], ey = p[1]; runs.push(run);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], w = W(p[i * 3 + 2]);
    if (w !== run.w) runs.push(run = { w, ops: [[0, ex, ey]] });
    if (i === n - 1) run.ops.push([1, x, y]);
    else { const mx = (x + p[i * 3 + 3]) / 2, my = (y + p[i * 3 + 4]) / 2; run.ops.push(i ? [2, x, y, mx, my] : [1, mx, my]); ex = mx; ey = my; }
  }
  if (cp) { for (const r of runs) r.g = Math.max(0, Math.min(5, Math.round((r.w / s.w - w0) / w1))); }
  return runs;
}

/* 그림 { t:'pic', f:파일, x, y, W, H, w:0 }: 필기와 같은 목록에 두고, 파일은 노트의 files 에 있다. pics: 파일 → 펼친 그림 */
export const pics = new Map;
export function draw(ctx, s) {
  if (s.t === 'pic') { const im = pics.get(s.f); if (im) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, s.x, s.y, s.W, s.H); } else { ctx.fillStyle = '#e9ecea'; ctx.fillRect(s.x, s.y, s.W, s.H); } return; }
  const { runs, texts } = parts(s);
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = s.c;
  ctx.globalAlpha = s.t === 'hl' ? .38 : 1;
  for (const r of runs) {
    r.path ??= (() => { const q = new Path2D(); for (const o of r.ops) o[0] === 0 ? q.moveTo(o[1], o[2]) : o[0] === 1 ? q.lineTo(o[1], o[2]) : q.quadraticCurveTo(o[1], o[2], o[3], o[4]); return q; })();
    if (r.fill) { ctx.fill(r.path); continue; }
    if ('g' in r) ctx.strokeStyle = pattern(ctx, s.c, r.g, s.n === 3);
    ctx.lineWidth = r.w; if (r.c) ctx.strokeStyle = r.c; if (r.d) ctx.setLineDash(r.d);
    ctx.stroke(r.path);
    if (r.c) ctx.strokeStyle = s.c; if (r.d) ctx.setLineDash([]);
  }
  for (const t of texts) { ctx.font = `${t.i ? 'italic ' : ''}${t.z}px "Times New Roman",Tinos,"Noto Serif",serif`; ctx.fillText(t.s, t.x, t.y); }
  ctx.globalAlpha = 1;
}

/* 닿음 판정용 꺾은선 */
const flat = s => memo(s, 'flat', () => s.p ? [chunk(s.p)] : parts(s).runs.filter(r => !r.c).map(r => r.ops.map(o => [o[1], o[2]])));
const chunk = p => { const o = []; for (let i = 0; i < p.length; i += 3) o.push([p[i], p[i + 1]]); return o; };
export const bbox = s => memo(s, 'box', () => {
  if (s.t === 'pic') return [s.x, s.y, s.x + s.W, s.y + s.H];
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const l of s.t === 'fn' ? parts(s).runs.map(r => r.ops.map(o => [o[1], o[2]])) : flat(s)) for (const [x, y] of l) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; }
  const m = s.w + (s.t === 'axes' ? 16 : s.t === 'line' ? 6 : 1); return [a - m, b - m, c + m, d + m];
});
export const boxOf = list => list.reduce((r, s) => { const b = bbox(s); return r ? [Math.min(r[0], b[0]), Math.min(r[1], b[1]), Math.max(r[2], b[2]), Math.max(r[3], b[3])] : b; }, null);
export const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return dist(x, y, a[0] + t * dx, a[1] + t * dy); };
export function hit(s, x, y, r) {
  const b = bbox(s); if (x < b[0] - r || y < b[1] - r || x > b[2] + r || y > b[3] + r) return false; if (s.t === 'pic') return true;
  const R = r + s.w / 2;
  return flat(s).some(l => l.length === 1 ? dist(x, y, l[0][0], l[0][1]) <= R : l.some((p, i) => i && segD(x, y, l[i - 1], p) <= R));
}
/* 상자 [왼, 위, 오른, 아래]에 선이 조금이라도 닿는지 */
export function touch(s, q) {
  if (!meet(bbox(s), q)) return false; const m = s.w / 2, lo = [q[0] - m, q[1] - m], hi = [q[2] + m, q[3] + m];
  const cross = (a, b) => { let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k]; if (!d) { if (a[k] < lo[k] || a[k] > hi[k]) return false; continue; } const u = (lo[k] - a[k]) / d, v = (hi[k] - a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 <= t1; };
  return flat(s).some(l => l.length === 1 ? cross(l[0], l[0]) : l.some((p, i) => i && cross(l[i - 1], p)));
}
/* 부분 지우개: 원 안에 든 부분만 덜어 낸다. 도형은 통째로 지운다. */
export function eraseAt(list, x, y, r, whole) {
  let out = null;
  list.forEach((s, i) => {
    if (s.t === 'pic' || !hit(s, x, y, r)) { // 그림 위의 필기를 지워도 그림은 남는다
      out?.push(s); return; }
    out ??= list.slice(0, i);
    if (!whole && s.p) for (const p of cut(s.p, x, y, r + s.w * .3)) out.push({ ...s, id: uid(), p: [...p], ...(s.d === 1 ? { dp: (s.dp || 0) + (p.at0 || 0) } : {}) });
  });
  return out;
}
function cut(p, cx, cy, r) {
  const n = p.length / 3, out = []; let cur = [], L = 0;
  if (n === 1) return dist(p[0], p[1], cx, cy) <= r ? [] : [p];
  const flush = () => { if (cur.length >= 6) out.push(cur); cur = []; };
  if (dist(p[0], p[1], cx, cy) > r) cur.push(p[0], p[1], p[2]);
  for (let i = 1; i < n; i++) {
    const a = p.slice(i * 3 - 3, i * 3), b = p.slice(i * 3, i * 3 + 3), dx = b[0] - a[0], dy = b[1] - a[1], fx = a[0] - cx, fy = a[1] - cy;
    const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), D = B * B - 4 * A * (fx * fx + fy * fy - r * r);
    const at = t => a.map((v, k) => v + (b[k] - v) * t), l0 = L; L += Math.sqrt(A);
    if (A === 0 || D <= 0) { if (cur.length) cur.push(...b); continue; }
    const q = Math.sqrt(D), t0 = (-B - q) / (2 * A), t1 = (-B + q) / (2 * A);
    if (t1 <= 0 || t0 >= 1) { cur.push(...b); continue; }
    if (t0 > 0) cur.push(...at(t0));
    flush();
    if (t1 < 1) { cur.push(...at(t1), ...b); cur.at0 = l0 + t1 * Math.sqrt(A); }
  }
  flush(); return out;
}

/* 점 줄이기 (저장 용량과 그리기 속도) */
export function simplify(p, eps, kp = 8) {
  const n = p.length / 3; if (n < 3) return p;
  const keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
  while (st.length) {
    const [a, b] = st.pop(); let m = 0, k = -1; const A = [p[a * 3], p[a * 3 + 1]], B = [p[b * 3], p[b * 3 + 1]];
    for (let i = a + 1; i < b; i++) {
      const pr = p[a * 3 + 2] + (p[b * 3 + 2] - p[a * 3 + 2]) * (i - a) / (b - a);
      const d = Math.max(segD(p[i * 3], p[i * 3 + 1], A, B), Math.abs(p[i * 3 + 2] - pr) * eps * kp);
      if (d > m) { m = d; k = i; }
    }
    if (m > eps) { keep[k] = 1; st.push([a, k], [k, b]); }
  }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(+p[i * 3].toFixed(2), +p[i * 3 + 1].toFixed(2), +p[i * 3 + 2].toFixed(2));
  return o;
}

/* 스트로크 안정화: 앞뒤 sig 길이만큼을 가우스 평균. 끝으로 갈수록 폭을 줄여 시작점과 펜 끝은 그대로 둔다 */
export function steady(p, sig) {
  const n = p.length / 3; if (n < 4 || !sig) return p;
  const at = new Float64Array(n); for (let i = 1; i < n; i++) at[i] = at[i - 1] + dist(p[i * 3 - 3], p[i * 3 - 2], p[i * 3], p[i * 3 + 1]);
  const T = at[n - 1], o = p.slice(); sig = Math.min(sig, T / 14); // 작은 글씨는 덜 다듬는다
  const w = i => (at[Math.min(n - 1, i + 1)] - at[Math.max(0, i - 1)]) / 2;
  for (let i = 1; i < n - 1; i++) {
    const R = Math.min(2.5 * sig, at[i], T - at[i]), g = R / 2.5; if (g < 1e-6) continue; let W = 0, x = 0, y = 0, q = 0;
    const add = j => { const d = (at[j] - at[i]) / g, k = Math.exp(-d * d / 2) * w(j); W += k; x += k * p[j * 3]; y += k * p[j * 3 + 1]; q += k * p[j * 3 + 2]; };
    add(i); for (let j = i - 1; j >= 0 && at[i] - at[j] <= R; j--) add(j); for (let j = i + 1; j < n && at[j] - at[i] <= R; j++) add(j);
    if (W) { o[i * 3] = x / W; o[i * 3 + 1] = y / W; o[i * 3 + 2] = q / W; }
  }
  return o;
}

/* 옮기기 / 키우기: (x,y) → (ox + (x-ox)*k + dx, …) */
export function move(s, dx, dy, k = 1, ox = 0, oy = 0) {
  const X = x => ox + (x - ox) * k + dx, Y = y => oy + (y - oy) * k + dy, q = { ...s, w: s.w * k, ...(s.dl != null ? { dl: s.dl * k, dg: s.dg * k } : {}), ...(s.dp ? { dp: s.dp * k } : {}) };
  if (s.p) q.p = s.p.map((v, i) => i % 3 === 0 ? X(v) : i % 3 === 1 ? Y(v) : v);
  if (s.t === 'fn') { q.P = s.P.map(p => [X(p[0]), Y(p[1])]); q.B = [X(s.B[0]), Y(s.B[1]), X(s.B[2]), Y(s.B[3])]; } else if (s.P) { q.P = s.P.map(p => [X(p[0]), Y(p[1])]); q.r = s.r.map(v => v * k); }
  if (s.t === 'plot') q.q = s.q.map(l => l.map(p => [X(p[0]), Y(p[1])]));
  if (s.a && s.t === 'line') { q.a = [X(s.a[0]), Y(s.a[1])]; q.b = [X(s.b[0]), Y(s.b[1])]; }
  if ('x' in s) { q.x = X(s.x); q.y = Y(s.y); }
  if (s.t === 'pic') { q.W *= k; q.H *= k; }
  if (s.t === 'ell') { q.rx *= k; q.ry *= k; }
  if (s.t === 'axes') for (const n of 'lrubg') q[n] *= k;
  if (s.t === 'para') { q.a = s.a / k; q.r = s.r.map(r => r.map(v => v * k)); }
  return q;
}

/* 도형 손잡이: [이름, x, y] */
export function handles(s) {
  if (s.t === 'line') return [['a', ...s.a], ['b', ...s.b]];
  if (s.t === 'ell') return [['c', s.x, s.y], ['x', s.x + s.rx, s.y], ['y', s.x, s.y + s.ry]];
  if (s.t === 'axes') return [['c', s.x, s.y], ['r', s.x + s.r, s.y], ['l', s.x - s.l, s.y], ['u', s.x, s.y - s.u], ['b', s.x, s.y + s.b], ['g', s.x + s.g, s.y]];
  if (s.t === 'para') return [['c', s.x, s.y], ['p', ...paraPt(s, s.r.at(-1)[1])]];
  if (s.t === 'poly') { const f = polyAt(s); return [...s.P.map((p, i) => ['P' + i, ...p]), ...s.r.map((t, i) => ['r' + i, s.P[0][0] + t, f(t)])]; }
  if (s.t === 'fn') return [...s.P.map((p, i) => ['P' + i, ...p]), ...fnLines(s).ends.map((p, i) => ['r' + i, ...p])];
  return [];
}
export function drag(s, h, x, y) {
  if (s.t === 'line') return { ...s, [h]: straight(s[h === 'a' ? 'b' : 'a'], [x, y]) };
  if (s.t === 'poly') return polyDrag(s, h, x, y);
  if (s.t === 'fn') return fnDrag(s, h, x, y);
  if (h === 'c') return { ...s, x, y };
  if (s.t === 'ell') {
    if (s.rx === s.ry) { const r = Math.max(2, dist(s.x, s.y, x, y)); return { ...s, rx: r, ry: r }; }
    return h === 'x' ? { ...s, rx: Math.max(2, Math.abs(x - s.x)) } : { ...s, ry: Math.max(2, Math.abs(y - s.y)) };
  }
  if (s.t === 'axes') {
    const v = { r: x - s.x, l: s.x - x, u: s.y - y, b: y - s.y, g: x - s.x }[h];
    return { ...s, [h]: h === 'g' ? Math.max(6, Math.min(80, v)) : Math.max(14, v) };
  }
  if (s.t === 'para') return { ...s, ...paraFrom(s.x, s.y, x, y, s.o) };
  return s;
}
export function paraFrom(vx, vy, x, y, o) {
  let t = o ? y - vy : x - vx, d = o ? x - vx : y - vy; if (Math.abs(t) < 3) t = t < 0 ? -3 : 3;
  t = Math.abs(t); return { a: d / (t * t), r: [[-t, t]] };
}
/* 자: 15° 배수에 가까우면 딱 맞춘다 */
export function straight(a, b, tol = 2) {
  const dx = b[0] - a[0], dy = b[1] - a[1], r = Math.hypot(dx, dy), q = Math.atan2(dy, dx) * 180 / Math.PI, k = Math.round(q / 15) * 15;
  if (r < 4 || Math.abs(q - k) > (k % 90 === 0 ? tol * 1.4 : tol)) return b;
  return [a[0] + r * Math.cos(k * Math.PI / 180), a[1] + r * Math.sin(k * Math.PI / 180)];
}
/* y = ax²+bx+c 를 좌표축 상자 안에 */
export function graph(ax, a, b, c, st) {
  const g = ax.g, base = { id: uid(), c: st.c, w: st.w, d: st.d === 1 ? 1 : 0, dl: st.dl, dg: st.dg };
  const x0 = -ax.l / g, x1 = ax.r / g, y0 = -ax.b / g, y1 = ax.u / g;
  if (!a) {
    let p = x0, q = x1;
    if (b) { const u = [(y0 - c) / b, (y1 - c) / b].sort((m, n) => m - n); p = Math.max(p, u[0]); q = Math.min(q, u[1]); } else if (c < y0 || c > y1) return null;
    if (p >= q) return null;
    const P = x => [ax.x + x * g, ax.y - (b * x + c) * g]; return { ...base, t: 'line', a: P(p), b: P(q) };
  }
  const vx = -b / (2 * a), vy = c - b * b / (4 * a), lim = [(y0 - vy) / a, (y1 - vy) / a].sort((m, n) => m - n);
  if (lim[1] <= 0) return null;
  const hi = Math.sqrt(lim[1]), lo = Math.sqrt(Math.max(0, lim[0]));
  const r = (lo ? [[-hi, -lo], [lo, hi]] : [[-hi, hi]]).map(([p, q]) => [Math.max(p, x0 - vx), Math.min(q, x1 - vx)]).filter(([p, q]) => q > p).map(v => v.map(t => t * g));
  return r.length ? { ...base, t: 'para', x: ax.x + vx * g, y: ax.y - vy * g, a: -a / g, o: 0, r } : null;
}

/* 손으로 그린 획 → 직선 / 원 / 타원 (hold면 포물선도) */
export function recognise(p, st, hold) {
  const q = chunk(p), n = q.length; if (n < 3) return null;
  let L = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  q.forEach(([x, y], i) => { if (i) L += dist(...q[i - 1], x, y); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const A = q[0], B = q[n - 1], d = dist(...A, ...B), diag = Math.hypot(x1 - x0, y1 - y0), base = { id: uid(), c: st.c, w: st.w, d: st.d === 1 ? 1 : 0, dl: st.dl, dg: st.dg };
  if (d / L > .9) {
    let m = 0; for (const [x, y] of q) m = Math.max(m, Math.abs((x - A[0]) * (B[1] - A[1]) - (y - A[1]) * (B[0] - A[0])) / d);
    if (m / d < .055) return { ...base, t: 'line', a: A, b: straight(A, B, 3) };
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  if (rx > 1 && ry > 1) {
    let turn = 0, e = 0, len = 0, pa = Math.atan2(A[1] - cy, A[0] - cx);
    for (let i = 1; i < n; i++) {
      const [x, y] = q[i], a = Math.atan2(y - cy, x - cx); let da = a - pa; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; turn += da; pa = a;
      const l = dist(...q[i - 1], x, y); e += l * Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1); len += l;
    }
    if (Math.abs(turn) > 5.2 && Math.abs(turn) < 8.2 && e / len < .1 && d < diag * .4 && Math.min(rx, ry) / Math.max(rx, ry) > .2) {
      const k = rx / ry, r = (rx + ry) / 2; return k > .78 && k < 1.28 ? { ...base, t: 'ell', x: cx, y: cy, rx: r, ry: r } : { ...base, t: 'ell', x: cx, y: cy, rx, ry };
    }
  }
  if (hold) { // 함수 그래프: 이차 → 삼차 → 사차 순으로 맞춰 보고 처음 맞는 것을 쓴다
    const sx = rx || 1, T = q.map(([x, y]) => [(x - cx) / sx, (y - cy) / diag]);
    let back = 0; const dir = Math.sign(B[0] - A[0]); for (let i = 1; i < n; i++) back = Math.max(back, -dir * (T[i][0] - T[i - 1][0])); if (back > .12) return null;
    for (const [deg, tol] of [[2, .025], [3, .02], [4, .02], [3, .045], [4, .055]]) { // 뒤의 둘은 대충 그린 손그림용
      const c = fit(T, deg); if (!c) continue; const f = t => c.reduceRight((a, v) => a * t + v, 0);
      if (Math.sqrt(T.reduce((a, [t, v]) => a + (f(t) - v) ** 2, 0) / n) > tol) continue;
      const at = t => [cx + t * sx, cy + f(t) * diag];
      if (deg === 2) {
        const vt = -c[1] / (2 * c[2]), a = c[2] * diag / (sx * sx); if (Math.abs(vt) >= 1 || Math.abs(c[2]) < .06) continue;
        const [x, y] = at(vt); return { ...base, t: 'para', x, y, a, o: 0, r: [[x0 - x, x1 - x]] };
      }
      const e = turns(f, -1, 1), P = e.length === deg - 1 ? e.map(at) : Array.from({ length: deg + 1 }, (_, i) => at(-1 + 2 * i / deg));
      const s = { ...base, t: 'poly', m: e.length === deg - 1 ? (deg === 3 ? 'c2' : 'q3') : 'n', P, r: [x0 - P[0][0], x1 - P[0][0]], u: 1 };
      return s;
    }
  }
  return null;
}

/* ---- 삼차·사차 곡선 ----
   { t:'poly', m, P:[조절점], r:[t0,t1], u } 에서 t = x - P[0].x
   m: c2 삼차(두 극점) · c0 삼차(변곡점, 지나는 점) · q3 사차(세 극점) · q1 사차(변곡점, 극점) · n 지나는 점들
   u=1 이면 그릴 범위를 직접 정한 것 */
function solve(M, v) { // 가우스 소거
  const n = v.length, A = M.map((r, i) => [...r, v[i]]);
  for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; if (Math.abs(A[k][i]) < 1e-10) return null; [A[i], A[k]] = [A[k], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c <= n; c++) A[j][c] -= f * A[i][c]; } }
  return A.map((r, i) => r[n] / r[i]);
}
function fit(pts, deg) { // 최소제곱. 점이 몰린 곳에 치우치지 않게 길이로 가중
  const N = deg + 1, M = Array.from({ length: N }, () => Array(N).fill(0)), v = Array(N).fill(0);
  pts.forEach(([x, y], i) => { const w = Math.max(.002, Math.abs(x - (pts[i - 1] || pts[i + 1])[0])); for (let a = 0; a < N; a++) { v[a] += w * y * x ** a; for (let b = 0; b < N; b++) M[a][b] += w * x ** (a + b); } });
  return solve(M, v);
}
function turns(f, a, b) { // 극점의 위치
  const N = 400, h = (b - a) / N, o = []; for (let i = 1; i < N; i++) { const t = a + i * h, p = f(t - h), q = f(t), r = f(t + h); if ((q - p) * (r - q) < 0) { const d = p - 2 * q + r; o.push(t + h * (p - r) / (2 * d)); } } return o;
}
const midAt = P => { // 양 끝 극점과 가운데 극값이 정해지면 가운데 극점의 위치도 정해진다
  const h2 = P[1][1] - P[0][1], rho = (P[2][1] - P[0][1]) / h2; let a = 1e-3, b = 1; for (let i = 0; i < 50; i++) { const v = (a + b) / 2; (2 * v - 1) / (v ** 3 * (2 - v)) < rho ? a = v : b = v; } return (a + b) / 2;
};
export function polyAt(s) {
  return memo(s, 'f', () => {
    const [[x0, y0], [x1, y1]] = s.P, d = x1 - x0, h = y1 - y0;
    if (s.m === 'c2') return t => y0 + h * (3 * (t / d) ** 2 - 2 * (t / d) ** 3);
    if (s.m === 'c0') return t => y0 + h * (t / d) ** 3;
    if (s.m === 'q1') return t => y0 + h * (4 * (t / d) ** 3 - 3 * (t / d) ** 4);
    if (s.m === 'q3') { const D = s.P[2][0] - x0, v = midAt(s.P), k = 12 * h / (v ** 3 * (2 - v)); return t => { const u = t / D; return y0 + k * (u ** 4 / 4 - (v + 1) * u ** 3 / 3 + v * u * u / 2); }; }
    const w = s.P.at(-1)[0] - x0 || 1, c = solve(s.P.map(p => s.P.map((_, i) => ((p[0] - x0) / w) ** i)), s.P.map(p => p[1])) || [y0]; return t => c.reduceRight((a, v) => a * t / w + v, 0);
  });
}
function polyFix(s) { // 조절점을 있을 수 있는 자리로 맞추고 그릴 범위를 정한다
  let P = s.P.map(p => [...p]);
  if (s.m === 'q3') {
    if (P[2][0] - P[0][0] < 12) P[2][0] = P[0][0] + 12;
    const up = P[1][1] < (P[0][1] + P[2][1]) / 2 ? -1 : 1, lim = up < 0 ? Math.min(P[0][1], P[2][1]) - 1.5 : Math.max(P[0][1], P[2][1]) + 1.5; P[1][1] = up < 0 ? Math.min(P[1][1], lim) : Math.max(P[1][1], lim);
    P[1][0] = P[0][0] + midAt(P) * (P[2][0] - P[0][0]);
  } else if (s.m !== 'n') { if (Math.abs(P[1][0] - P[0][0]) < 4) P[1][0] = P[0][0] + (P[1][0] < P[0][0] ? -4 : 4); }
  const q = { ...s, P }, xs = P.map(p => p[0] - P[0][0]), ys = P.map(p => p[1]), lo = Math.min(...xs), hi = Math.max(...xs);
  if (s.u) q.r = [Math.min(s.r[0] + s.P0x - P[0][0], lo), Math.max(s.r[1] + s.P0x - P[0][0], hi)];
  else if (s.m === 'c0') q.r = [-hi + lo, hi - lo];
  else { const f = polyAt(q), H = Math.max(...ys) - Math.min(...ys), y0 = Math.min(...ys) - H * .6 - 8, y1 = Math.max(...ys) + H * .6 + 8, st = (hi - lo) / 100, go = d => { let t = d < 0 ? lo : hi, e = t + d * (hi - lo); while ((e - t) * d > 0 && f(t) >= y0 && f(t) <= y1) t += d * st; return t; }; q.r = [go(-1), go(1)]; }
  delete q.P0x; return q;
}
export const poly = (base, m, P) => polyFix({ ...base, t: 'poly', m, P: m === 'q3' && P[0][0] > P[2][0] ? P.toReversed() : P, r: [0, 0] });
function polyDrag(s, h, x, y) {
  const i = +h[1], x0 = s.P[0][0];
  if (h[0] === 'r') { const xs = s.P.map(p => p[0] - x0), r = [...s.r]; r[i] = i ? Math.max(x - x0, ...xs) : Math.min(x - x0, ...xs); return { ...s, r, u: 1 }; }
  const P = s.P.map((p, j) => j === i ? [x, y] : p);
  if (s.m === 'n') { const a = P[i - 1]?.[0] ?? -1e9, b = P[i + 1]?.[0] ?? 1e9; P[i][0] = Math.max(a + 4, Math.min(b - 4, x)); }
  if (s.m === 'q3' && i !== 1) P[i][0] = i ? Math.max(P[0][0] + 12, x) : Math.min(P[2][0] - 12, x);
  return polyFix({ ...s, P, P0x: x0 });
}

/* ---- 지수·로그·삼각함수 ----
   { t:'fn', m, P:[조절점], B:[x0,y0,x1,y1] 그릴 상자, as: 점근선 표시 }
   exp  P: 점근선 위의 점, 그 바로 위아래로 지나는 점, 지나는 점. y = 점근선 + A·b^x
   log  exp 의 가로세로를 바꾼 것
   sin  P: 가운데 선 위의 점, 이어지는 극점 · cos  극점, 이어지는 반대쪽 극점 · tan  0인 점, 주기의 1/4 만큼 간 점 */
const flip = s => s.m === 'log' ? { ...s, P: s.P.map(([x, y]) => [y, x]), B: [s.B[1], s.B[0], s.B[3], s.B[2]] } : s;
function expOf({ P, B }) { // 왼쪽 끝 a, 오른쪽 끝 b, cap: 위아래 한계에 걸린 쪽
  const [[ox, oy], [, y0], [x1, y1]] = P, A = y0 - oy, k = Math.log((y1 - oy) / A) / (x1 - ox), f = x => oy + A * Math.exp(k * (x - ox)), inv = y => ox + Math.log((y - oy) / A) / k;
  const e = inv(A > 0 ? B[3] : B[1]); let a = B[0], b = B[2], cap = -1; if (k > 0 && e < b) { b = Math.max(e, a); cap = 1; } if (k < 0 && e > a) { a = Math.min(e, b); cap = 0; } return { f, inv, a, b, cap, up: A > 0 };
}
export function fnLines(s) { return memo(s, 'fn', () => {
  if (s.m === 'exp' || s.m === 'log') {
    const q = flip(s), { f, a, b } = expOf(q), l = [], N = 240, back = l => s.m === 'log' ? l.map(([x, y]) => [y, x]) : l; for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; l.push([x, f(x)]); }
    const oy = q.P[0][1]; return { ls: [back(l)], as: [back([[q.B[0], oy], [q.B[2], oy]])], ends: back([l[0], l[N]]) };
  }
  const [[x0, y0], [x1, y1]] = s.P, d = x1 - x0, h = y1 - y0, [a, v0, b, v1] = s.B;
  if (s.m === 'tan') {
    const w = 4 * Math.abs(d), sg = Math.sign(d), as = [], ls = [], u0 = Math.atan((v0 - y0) / h * sg), u1 = Math.atan((v1 - y0) / h * sg), lo = Math.min(u0, u1), hi = Math.max(u0, u1);
    for (let k = Math.max(-200, Math.floor((a - x0) / w - .5)); k <= Math.min(200, Math.ceil((b - x0) / w + .5)); k++) {
      const c = x0 + k * w, e = c + w / 2, p = Math.max(lo, (a - c) / w * Math.PI), q = Math.min(hi, (b - c) / w * Math.PI); if (e >= a - .1 && e <= b + .1) as.push([[e, v0], [e, v1]]);
      if (q - p > .01) { const l = []; for (let i = 0; i <= 80; i++) { const u = p + (q - p) * i / 80; l.push([c + u * w / Math.PI, y0 + h * sg * Math.tan(u)]); } ls.push(l); }
    }
    return { ls, as, ends: [[a, y0], [b, y0]] };
  }
  const f = s.m === 'sin' ? x => y0 + h * Math.sin(Math.PI / 2 * (x - x0) / d) : x => y0 + h / 2 * (1 - Math.cos(Math.PI * (x - x0) / d)), N = Math.max(60, Math.min(3000, Math.ceil((b - a) / Math.abs(d) * 24))), l = [];
  for (let i = 0; i <= N; i++) { const x = a + (b - a) * i / N; l.push([x, f(x)]); } return { ls: [l], as: [], ends: [l[0], l[N]] };
}); }
function fnFix(s) { // 조절점을 있을 수 있는 자리로 맞춘다
  const far = (v, o, m) => Math.abs(v - o) < m ? o + (v < o ? -m : m) : v;
  if (s.m !== 'exp' && s.m !== 'log') { const [[x0, y0], [x1, y1]] = s.P, B = [...s.B], P = [[x0, y0], [far(x1, x0, 3), far(y1, y0, 1)]]; if (s.m === 'tan') { B[1] = Math.min(B[1], y0, y1); B[3] = Math.max(B[3], y0, y1); } return { ...s, P, B }; }
  const q = flip(s), P = q.P.map(p => [...p]), g = Math.sign(P[1][1] - P[0][1]) || -1; P[1][0] = P[0][0];
  for (const i of [1, 2]) if ((P[i][1] - P[0][1]) * g < 1) P[i][1] = P[0][1] + g; P[2][0] = far(P[2][0], P[0][0], 4); const m = (P[2][1] - P[0][1]) / (P[1][1] - P[0][1]); if (Math.abs(m - 1) < .01) P[2][1] = P[0][1] + (P[1][1] - P[0][1]) * 1.01;
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]); return flip({ ...q, P, B: [Math.min(q.B[0], ...xs), Math.min(q.B[1], ...ys), Math.max(q.B[2], ...xs), Math.max(q.B[3], ...ys)] });
}
export function fn(base, m, [ox, oy], [x, y], ax) { // 끌기 시작한 곳과 지금 위치로 만든다. ax: 그 자리에 있는 좌표축
  const g = ax ? ax.g : 28, box = ax && [ax.x - ax.l, ax.y - ax.u, ax.x + ax.r, ax.y + ax.b], s = { ...base, t: 'fn', m };
  if (m === 'exp' || m === 'log') {
    const L = m === 'log', o = L ? [oy, ox] : [ox, oy], p = L ? [y, x] : [x, y], sg = Math.sign(p[1] - o[1]) || (L ? 1 : -1), top = o[1] + sg * Math.max(5 * g, Math.abs(p[1] - o[1]) * 1.25), P = [o, [o[0], o[1] + sg * g], p];
    const w = Math.max(3.5 * g, Math.abs(p[0] - o[0]) * 1.15), q = { ...s, P, B: [o[0] - w, Math.min(o[1], top), o[0] + w, Math.max(o[1], top)] }, z = flip(q); if (box) z.B = box;
    if (ax && Math.abs(L ? ox - ax.x : oy - ax.y) < .5) z.as = 0; return fnFix(z); // 점근선이 좌표축과 겹치면 따로 그리지 않는다
  }
  const d = Math.abs(x - ox) < 3 ? (x < ox ? -3 : 3) : x - ox, h = Math.abs(y - oy), e = ox + (m === 'sin' ? 4 : 2) * d, B = m === 'tan' ? [ox - 2 * Math.abs(d), oy - 3.2 * h, ox + 2 * Math.abs(d), oy + 3.2 * h] : [Math.min(ox, e), Math.min(oy, y), Math.max(ox, e), Math.max(oy, y)];
  return fnFix({ ...s, P: [[ox, oy], [x, y]], B: box || B });
}
function fnDrag(s, h, x, y) {
  const i = +h[1], ex = s.m === 'exp' || s.m === 'log', q = flip(s); if (s.m === 'log') [x, y] = [y, x];
  if (h[0] === 'r') {
    const B = [...q.B]; let lo = B[2] - 8, hi = B[0] + 8;
    if (ex) { const e = expOf(q), xs = q.P.map(p => p[0]), ys = q.P.map(p => p[1]); lo = Math.min(...xs); hi = Math.max(...xs);
      if (e.cap === i) { y = e.up ? Math.max(y, ...ys) : Math.min(y, ...ys); B[e.up ? 3 : 1] = y; const t = e.inv(y); if (i) B[2] = Math.max(B[2], t); else B[0] = Math.min(B[0], t); return flip({ ...q, B }); } }
    if (i) B[2] = Math.max(hi, x); else B[0] = Math.min(lo, x); return flip({ ...q, B });
  }
  const P = q.P.map(p => [...p]);
  if (!ex) P[i] = [x, y]; else if (i === 2) P[2] = [x, y]; else if (i === 1) P[1][1] = y;
  else { const g = Math.sign(P[1][1] - P[0][1]); P[0][1] = g > 0 ? Math.min(y, P[1][1] - 2, P[2][1] - 2) : Math.max(y, P[1][1] + 2, P[2][1] + 2); }
  if (ex && i) { const g = Math.sign(q.P[1][1] - q.P[0][1]); if ((P[i][1] - P[0][1]) * g < 2) P[i][1] = P[0][1] + 2 * g; }
  return fnFix(flip({ ...q, P }));
}
export function fnNote(s, g) { // 좌표축 위에서 밑이나 주기를 알려 준다. g: 눈금 한 칸
  const n = v => String(+v.toFixed(2));
  if (s.m === 'exp' || s.m === 'log') { const [[ox, oy], [, y0], [x, y]] = flip(s).P, a = Math.exp(Math.log((y - oy) / (y0 - oy)) * g / (x - ox) * (s.m === 'log' ? -1 : 1)); return '밑 ' + (Math.abs(a - Math.E) < .01 ? 'e' : a < .1 || a > 99 ? a.toPrecision(2) : n(a)); }
  const v = Math.abs(s.P[1][0] - s.P[0][0]) * (s.m === 'cos' ? 2 : 4) / g / Math.PI; for (const d of [1, 2, 3, 4]) { const k = Math.round(v * d); if (k && Math.abs(v * d - k) < .02) return '주기 ' + (k > 1 ? k : '') + 'π' + (d > 1 ? '/' + d : ''); } return '주기 ' + n(v) + 'π';
}

/* ---- 식 읽기: 3x^3-2x, (x-1)^2(x+2), sin(2x), e^x, |x-1|, √x … eval 은 쓰지 않는다 ---- */
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10, exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs };
export function parse(src) {
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'; let z = src.toLowerCase().replace(/^\s*(y|f\s*\(x\))\s*=/, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^(' + [...m].map(c => sup.indexOf(c)).join('') + ')').replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, m => '_(' + [...m].map(c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join('') + ')').replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/√/g, 'sqrt').replace(/π/g, 'pi');
  const tk = z.match(/\d+\.?\d*|\.\d+|sqrt|sin|cos|tan|exp|abs|log|ln|pi|[xe+\-*/^()|]|\S/g) || []; let i = 0, bars = 0;
  const bad = () => { throw Error('식을 읽지 못했어요'); }, eat = t => tk[i] === t && ++i;
  const sum = () => { let a = mul(); for (;;) { if (eat('+')) { const p = a, q = mul(); a = x => p(x) + q(x); } else if (eat('-')) { const p = a, q = mul(); a = x => p(x) - q(x); } else return a; } };
  const starts = () => { const t = tk[i]; return t !== undefined && (/^[\d.x(e]/.test(t) || t === 'pi' || t in FN || (t === '|' && !bars)); };
  const mul = () => { let a = neg(); for (;;) { const p = a; if (eat('*')) { const q = neg(); a = x => p(x) * q(x); } else if (eat('/')) { const q = neg(); a = x => p(x) / q(x); } else if (starts()) { const q = pow(); a = x => p(x) * q(x); } else return a; } };
  const neg = () => { if (eat('-')) { const q = neg(); return x => -q(x); } if (eat('+')) return neg(); return pow(); };
  const pow = () => { const a = atom(); if (eat('^')) { const q = neg(); return x => a(x) ** q(x); } return a; };
  const atom = () => {
    const t = tk[i++]; if (t === undefined) bad();
    if (/^[\d.]/.test(t)) { const v = +t; return () => v; }
    if (t === 'x') return x => x; if (t === 'e') return () => Math.E; if (t === 'pi') return () => Math.PI;
    if (t === '(') { const b = bars; bars = 0; const a = sum(); bars = b; if (!eat(')')) bad(); return a; }
    if (t === '|') { bars++; const a = sum(); bars--; if (!eat('|')) bad(); return x => Math.abs(a(x)); }
    if (Object.hasOwn(FN, t)) { let n = null, F = FN[t]; if (t === 'log' && eat('_')) { const b = atom(); F = (v, x) => Math.log(v) / Math.log(b(x)); } if (eat('^')) { const e = atom(); n = e; } let a; if (tk[i] === '(') a = atom(); else { a = pow(); while (/^[\d.x]|^pi$/.test(tk[i] || '')) { const p = a, q = pow(); a = x => p(x) * q(x); } } return n ? x => F(a(x), x) ** n(x) : x => F(a(x), x); }
    return bad();
  };
  const f = sum(); if (i < tk.length) bad(); return f;
}
/* y = f(x) 를 좌표축 상자 안에. 이차 이하는 손잡이가 있는 포물선·직선으로 */
export function plot(ax, f, st) {
  const g = ax.g, x0 = -ax.l / g, x1 = ax.r / g, y0 = -ax.b / g, y1 = ax.u / g;
  const c = f(0), a = (f(1) + f(-1)) / 2 - c, b = (f(1) - f(-1)) / 2, near = x => Math.abs(f(x) - (a * x * x + b * x + c)) < 1e-9 * (1 + Math.abs(f(x)));
  if ([-7.3, -3.1, .37, 2.6, 5.9].every(near)) return graph(ax, Math.abs(a) < 1e-12 ? 0 : a, Math.abs(b) < 1e-12 ? 0 : b, c, st);
  const out = [], N = Math.ceil((x1 - x0) * g * 2), P = (x, y) => [+(ax.x + x * g).toFixed(2), +(ax.y - y * g).toFixed(2)], ok = v => v >= y0 && v <= y1; let cur = [], px, py;
  const edge = (x, y, X, Y) => { const e = Y > y1 ? y1 : y0; return P(x + (X - x) * (e - y) / (Y - y), e); };
  const cut = () => { if (cur.length > 1) out.push(cur); cur = []; };
  for (let i = 0; i <= N; i++) {
    const x = x0 + (x1 - x0) * i / N, y = f(x);
    if (Number.isFinite(y) && ok(y)) { if (cur.length && Math.abs(y - py) > (y1 - y0) * .6) cut(); else if (!cur.length && i && Number.isFinite(py) && Math.abs(y - py) < (y1 - y0) * 2) cur.push(edge(x, y, px, py)); cur.push(P(x, y)); }
    else { if (cur.length && Number.isFinite(y) && Math.abs(y - py) < (y1 - y0) * 2) cur.push(edge(px, py, x, y)); cut(); }
    px = x; py = y;
  }
  cut(); if (!out.length) return null;
  const thin = l => { const p = simplify(l.flatMap(q => [...q, 1]), .03), o = []; for (let i = 0; i < p.length; i += 3) o.push([p[i], p[i + 1]]); return o; };
  return { id: uid(), c: st.c, w: st.w, d: st.d === 1 ? 1 : 0, dl: st.dl, dg: st.dg, t: 'plot', q: out.map(thin) };
}
