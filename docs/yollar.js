// Yollar, kaldırımlar, tramvay rayları ve yol çizgileri. Veri: docs/harita/<bolge>.json (araclar/harita_uret.py)
// Katman yükseklikleri (m): kaldırım .12-.15, bordür .17, yol .20-.28, ray yatağı .30, ray ve çizgi .32, peron .42
export const YOL = { primary: 11, secondary: 9, tertiary: 7.6, residential: 6.4, living_street: 5.5, unclassified: 6, pedestrian: 8, service: 4, footway: 2, path: 1.6, cycleway: 2.2, steps: 2, track: 3 };
export const yolTur = y => y.tur.replace('_link', '');
export const yolGen = y => y.w || YOL[yolTur(y)] || 3;
export const YAYA = /footway|path|cycleway|steps|pedestrian/;
const KALDIRIM = 2.4;

export function serit(P, w, y, pos) {
  const n = P.length, k = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let g = w / 2; if (i && i < n - 1) { const ex = p[0] - a[0], ey = p[1] - a[1], l = Math.hypot(ex, ey) || 1; g /= Math.max(.5, (ex * dx + ey * dy) / l); }
    return [p[0] - dy * g, p[1] + dx * g, p[0] + dy * g, p[1] - dx * g];
  });
  for (let i = 0; i < n - 1; i++) { const a = k[i], b = k[i + 1]; pos.push(a[2], y, -a[3], b[2], y, -b[3], b[0], y, -b[1], a[2], y, -a[3], b[0], y, -b[1], a[0], y, -a[1]); }
}
function daire(p, r, y, pos) {
  const n = r > 2 ? 16 : 8;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; pos.push(p[0], y, -p[1], p[0] + Math.cos(a) * r, y, -(p[1] + Math.sin(a) * r), p[0] + Math.cos(b) * r, y, -(p[1] + Math.sin(b) * r)); }
}
// Uçlar ve sert köşeler yuvarlak: kavşakta çentik, dönüşte boşluk kalmaz
function yuvarlakSerit(P, w, y, pos, acik) {
  serit(P, w, y, pos);
  P.forEach((p, i) => {
    if (i && i < P.length - 1) { const a = P[i - 1], b = P[i + 1], ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; if ((ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1) > .9) return; }
    else if (acik?.has(anahtar(p))) return;
    daire(p, w / 2, y, pos);
  });
}
const anahtar = p => Math.round(p[0]) + ',' + Math.round(p[1]);
const kaydir = (P, d) => P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / L * d, q[1] + (b[0] - a[0]) / L * d]; });
function dortgen(x, y, tx, ty, boy, en, h, pos) { serit([[x - tx * boy / 2, y - ty * boy / 2], [x + tx * boy / 2, y + ty * boy / 2]], en, h, pos); }
function kesik(P, pos) {   // 3 m çizgi, 3 m boşluk
  let s = 0, L0 = 0; for (let i = 1; i < P.length; i++) L0 += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  for (let i = 1, hedef = 2; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L;
    for (; hedef < s + L && hedef < L0 - 1; hedef += 6) dortgen(a[0] + tx * (hedef - s), a[1] + ty * (hedef - s), tx, ty, 3, .16, .325, pos);
    s += L;
  }
}
function duvar(a, b, h, pos) { const A = [a[0], -a[1]], B = [b[0], -b[1]], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * .16, nz = dx / L * .16, k = [[A[0] + nx, A[1] + nz], [B[0] + nx, B[1] + nz], [B[0] - nx, B[1] - nz], [A[0] - nx, A[1] - nz]]; for (let i = 0; i < 4; i++) { const p = k[i], q = k[(i + 1) % 4]; pos.push(p[0], 0, p[1], q[0], h, q[1], q[0], 0, q[1], p[0], 0, p[1], p[0], h, p[1], q[0], h, q[1]); } pos.push(k[0][0], h, k[0][1], k[2][0], h, k[2][1], k[1][0], h, k[1][1], k[0][0], h, k[0][1], k[3][0], h, k[3][1], k[2][0], h, k[2][1]); }

// Bir bölgenin yol katmanlarını üçgen listeleri olarak verir; ağları oyun.js kurar
export function yolKatmanlari(z) {
  const K = { yaya: [], tas: [], bordur: [], yol: [], tram: [], ray: [], cizgi: [], peron: [], tunel: [] }, agiz = new Set((z.tunel || []).map(anahtar));
  for (const y of z.yollar) {
    const k = yolTur(y), w = yolGen(y);
    if (YAYA.test(k)) { yuvarlakSerit(y.p, w, k === 'pedestrian' ? .14 : .15, k === 'pedestrian' ? K.tas : K.yaya); continue; }
    if (y.kal) yuvarlakSerit(y.p, w + KALDIRIM * 2, .12, K.yaya);
    if (k !== 'track') yuvarlakSerit(y.p, w + .5, .17, K.bordur, agiz);
    yuvarlakSerit(y.p, w, .2 + Math.min(w, 15) / 200, K.yol, agiz);
  }
  for (const t of z.tramvay) { serit(t, 2.5, .30, K.tram); for (const d of [-.72, .72]) serit(kaydir(t, d), .11, .322, K.ray); }
  for (const c of z.cizgi || []) kesik(c, K.cizgi);
  for (const [x0, y0, x1, y1] of z.gecit || []) {
    const L = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / L, ty = (y1 - y0) / L;
    for (let s = .5; s < L - .1; s += 1) dortgen(x0 + tx * s, y0 + ty * s, -ty, tx, 3.4, .5, .328, K.cizgi);
  }
  for (const p of z.peron || []) if (p.at(-1) === 0) { const q = p.slice(0, -1); serit(q, 2.6, .42, K.peron); for (const d of [-1.3, 1.3]) { const r = kaydir(q, d); for (let i = 1; i < r.length; i++) duvar(r[i - 1], r[i], .42, K.peron); } }
    else p.forEach((a, i) => duvar(a, p[(i + 1) % p.length], .42, K.peron));
  for (const [x, y, dx, dy, w] of z.tunel || []) {   // ağız: korkuluk duvarları arasında karanlık rampa
    const g = w / 2 + .4, B = 11, k = (s, u) => [x + dx * s - dy * u, y + dy * s + dx * u];
    serit([k(0, 0), k(B, 0)], w + .8, .33, K.tunel); duvar(k(0, g), k(B, g), 1.1, K.peron); duvar(k(0, -g), k(B, -g), 1.1, K.peron); duvar(k(B, -g), k(B, g), 1.3, K.peron);
  }
  return K;
}
