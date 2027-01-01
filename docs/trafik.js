// Şehir trafiği: şeritler, kavşaklar, trafik ışıkları ve arabaların sürüşü. Sahneye dokunmaz; testler de kullanır.
// Veri: docs/harita/trafik.json (araclar/harita_uret.py). Düzlem: x doğu, y kuzey; yön d = yol * 2 + (ters mi)
export const HIZ = { 1: 8.3, 2: 11, 3: 12.5, 4: 13.9, 9: 7 };   // m/s, yol sınıfına göre (9: dönel kavşak)
const SARI = 3, BOSLUK = 2, FREN = 2.8, IVME = 2.1, mesafe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), sar = a => Math.atan2(Math.sin(a), Math.cos(a)), kis = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- ışıklar: iki evre. Saat ortak olduğu için odadaki herkes aynı ışığı görür ---------- */
export function evre(no, kavsak, t) {
  const A = kavsak ? 15 : 20, B = kavsak ? 11 : 8, D = A + B + 2 * (SARI + BOSLUK), u = (t + no * 7.3) % D, grup = (bas, yesil) => {
    const s = (u - bas + D) % D; return s < yesil ? ['yesil', yesil - s] : s < yesil + SARI ? ['sari', yesil + SARI - s] : D - s < 1 ? ['hazir', D - s] : ['kirmizi', D - s];
  };
  return [grup(0, A), grup(A + SARI + BOSLUK, B)];
}

function cizgi(p, sinir = Infinity) {
  const P = [p[0]], u = [0]; for (const q of p) if (mesafe(q, P.at(-1)) > .05) { u.push(u.at(-1) + mesafe(q, P.at(-1))); P.push(q); }
  const V = P.map((q, i) => { if (!i || i === P.length - 1) return sinir; const a = P[i - 1], b = P[i + 1], f = Math.abs(sar(Math.atan2(b[1] - q[1], b[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0]))); return f < .03 ? sinir : Math.min(sinir, Math.max(3.4, Math.sqrt(2.3 * Math.min(6, (u[i + 1] - u[i - 1]) / 2) / f))); });
  return { P, u, L: u.at(-1), V };
}
export function nokta(y, s) {
  const { P, u } = y, n = P.length; if (n < 2) return [P[0][0], P[0][1], 1, 0]; let i = 1; while (i < n - 1 && u[i] < s) i++;
  const a = P[i - 1], b = P[i], l = u[i] - u[i - 1], dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, t = s - u[i - 1]; return [a[0] + dx * t, a[1] + dy * t, dx, dy];
}
// Yolun sağına d metre kaydırır
const saga = (P, d) => P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = mesafe(a, b) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L; let g = d; if (i && i < P.length - 1) g /= Math.max(.6, ((q[0] - a[0]) * tx + (q[1] - a[1]) * ty) / (mesafe(q, a) || 1)); return [q[0] + ty * g, q[1] - tx * g]; });
function kirp(y, a, b) { const P = [nokta(y, a).slice(0, 2)]; for (let i = 0; i < y.P.length; i++) if (y.u[i] > a + .05 && y.u[i] < b - .05) P.push(y.P[i]); P.push(nokta(y, b).slice(0, 2)); return P; }

export function trafikAg({ yollar, gecitler, isiklar }) {
  const kol = new Map(); yollar.forEach((y, i) => { y.L = y.p.reduce((t, q, j) => j ? t + mesafe(q, y.p[j - 1]) : 0, 0); for (const d of [y.a, y.b]) kol.get(d)?.push(i) ?? kol.set(d, [i]); });
  const pay = new Map(); for (const [d, L] of kol) pay.set(d, L.length < 3 ? 5 : kis(Math.max(...L.map(i => yollar[i].w)) / 2 + 1.5, 4, 10));
  const acik = d => !!(yollar[d >> 1].t & 1 << (d & 1)), bas = d => yollar[d >> 1][d & 1 ? 'b' : 'a'], son = d => yollar[d >> 1][d & 1 ? 'a' : 'b'], say = d => yollar[d >> 1][d & 1 ? 'g' : 'f'];
  const seritler = new Map(), baglar = new Map(), cikan = new Map(), ileri = new Map();
  for (let d = 0; d < yollar.length * 2; d++) if (acik(d)) cikan.get(bas(d))?.push(d) ?? cikan.set(bas(d), [d]);
  // j = 0 en sağ şerit
  function serit(d, j) {
    const k = d * 8 + j; let s = seritler.get(k); if (s) return s;
    const y = yollar[d >> 1], g = (y.w - .8) / y.n, P = d & 1 ? [...y.p].reverse() : y.p, tam = cizgi(saga(P, (y.w - .8) / 2 - g * (j + .5))), o = tam.L / y.L, t0 = Math.min(pay.get(bas(d)), tam.L * .4), t1 = Math.min(pay.get(son(d)), tam.L * .4);
    s = Object.assign(cizgi(kirp(tam, t0, tam.L - t1), HIZ[y.s]), { d, j, tur: 'serit', sinif: y.s, dur: null }); const q = y['d' + (d & 1)];
    if (q) s.dur = { s: kis(q[0] * o - t0, .2, s.L - .3), no: q[1], grup: q[2] }; seritler.set(k, s); return s;
  }
  function bag(a, b) {
    const k = (a.d * 8 + a.j) * 65536 + b.d * 8 + b.j; let s = baglar.get(k); if (s) return s;
    const A = nokta(a, a.L), B = nokta(b, 0), h = mesafe(A, B) * .39, P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, r = 1 - t, c = [r * r * r, 3 * r * r * t, 3 * r * t * t, t * t * t]; P.push([0, 1].map(e => c[0] * A[e] + c[1] * (A[e] + A[e + 2] * h) + c[2] * (B[e] - B[e + 2] * h) + c[3] * B[e])); }
    const f = sar(Math.atan2(B[3], B[2]) - Math.atan2(A[3], A[2])); s = Object.assign(cizgi(P, Math.min(HIZ[a.sinif], HIZ[b.sinif])), { tur: 'bag', a, b, don: f > .6 ? 1 : f < -.6 ? -1 : 0, dugum: son(a.d), cak: new Map() }); baglar.set(k, s); return s;
  }
  const yonu = (d, uc) => { const P = d & 1 ? [...yollar[d >> 1].p].reverse() : yollar[d >> 1].p, y = cizgi(P), q = uc ? nokta(y, Math.max(0, y.L - 4)) : nokta(y, Math.min(y.L, 4)); return Math.atan2(q[3], q[2]); };
  // Sıradaki yollar: [yön, dönüş açısı]
  function devam(d) { let L = ileri.get(d); if (!L) { const a = yonu(d, 1); ileri.set(d, L = (cikan.get(son(d)) || []).filter(q => q >> 1 !== d >> 1).map(q => [q, sar(yonu(q, 0) - a)]).filter(q => Math.abs(q[1]) < 2.5)); } return L; }
  // İki kavşak hareketi birbirinin yolunu kesiyor mu
  function cakisir(a, b) { if (a === b || a.a === b.a) return false; let c = a.cak.get(b); if (c === undefined) { c = false; for (let i = 0; i <= a.L && !c; i += 1) { const p = nokta(a, i); for (let j = 0; j <= b.L; j += 1) if (mesafe(p, nokta(b, j)) < 2.5) { c = true; break; } } a.cak.set(b, c); b.cak.set(a, c); } return c; }
  const parca = (y, a, b, no, grup) => { const A = nokta(y, a), B = nokta(y, b); return { a, b, no, grup, A, B, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, yaya: new Set() }; };
  const G = gecitler.map(({ p, r }) => { const y = cizgi(p); return { ...y, p, r: r.map(q => parca(y, ...q)) }; });
  // Bir yaya yolunun araba yollarını kestiği aralıklar
  const yolI = new Map(), K = 50;
  yollar.forEach(y => { if (y.t) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; for (let u = Math.floor(Math.min(a[0], b[0]) / K); u <= Math.floor(Math.max(a[0], b[0]) / K); u++) for (let v = Math.floor(Math.min(a[1], b[1]) / K); v <= Math.floor(Math.max(a[1], b[1]) / K); v++) { const k = u + ',' + v; yolI.get(k)?.push([a, b, y.w]) ?? yolI.set(k, [[a, b, y.w]]); } } });
  function kesenler(e) {
    const ara = [], capraz = (ax, ay, bx, by) => ax * by - ay * bx;
    for (let i = 1; i < e.p.length; i++) {
      const p = e.p[i - 1], q = e.p[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (!l) continue; const gor = new Set();
      for (let u = Math.floor(Math.min(p[0], q[0]) / K); u <= Math.floor(Math.max(p[0], q[0]) / K); u++) for (let v = Math.floor(Math.min(p[1], q[1]) / K); v <= Math.floor(Math.max(p[1], q[1]) / K); v++) for (const s of yolI.get(u + ',' + v) || []) {
        const [a, b, w] = s, fx = b[0] - a[0], fy = b[1] - a[1], pay = capraz(dx, dy, fx, fy), m = Math.hypot(fx, fy), sin = Math.abs(pay) / (l * m || 1); if (sin < .2) continue;
        const t = capraz(a[0] - p[0], a[1] - p[1], fx, fy) / pay, z = capraz(a[0] - p[0], a[1] - p[1], dx, dy) / pay; if (t < (i === 1 ? -1 / l : 0) || t > 1 + (i === e.p.length - 1 ? 1 / l : 0) || z < -.5 / m || z > 1 + .5 / m) continue;   // yolun tam üstünde biten yaya yolu da sayılır
        const o = e.u[i - 1] + t * l, g = w / 2 / Math.max(.5, sin); ara.push([Math.max(0, o - g), Math.min(e.L, o + g)]);
      }
    }
    ara.sort((a, b) => a[0] - b[0]); const bir = []; for (const r of ara) if (bir.length && r[0] < bir.at(-1)[1] + 1.6) bir.at(-1)[1] = Math.max(bir.at(-1)[1], r[1]); else bir.push(r);
    const y = { P: e.p, u: e.u, L: e.L }; return bir.map(([a, b]) => parca(y, a, b, -1, 0));
  }
  // Arabaların geçtiği bütün noktalar: park edenler ve kapı önü arabaları buralara konmaz
  let izgara; const H = 8, an = (x, y) => Math.floor(x / H) * 65536 + Math.floor(y / H);
  function izKur() {
    izgara = new Map(); const koy = y => { for (let s = 0; s <= y.L; s += 1.5) { const q = nokta(y, s), k = an(q[0], q[1]); izgara.get(k)?.push(q) ?? izgara.set(k, [q]); } };
    for (let d = 0; d < yollar.length * 2; d++) if (acik(d)) for (let j = 0; j < say(d); j++) { const a = serit(d, j); koy(a); for (const [q] of devam(d)) for (let m = 0; m < say(q); m++) koy(bag(a, serit(q, m))); }
  }
  function seritte(x, y, r, f) { if (!izgara) izKur(); const a = Math.floor(x / H), b = Math.floor(y / H); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const q of izgara.get(i * 65536 + j) || []) if (f ? f(q) : (q[0] - x) ** 2 + (q[1] - y) ** 2 < r * r) return true; return false; }
  const kutuda = k => seritte(k.x, k.y, 0, q => { const dx = q[0] - k.x, dy = q[1] - k.y; return Math.abs(dx * k.c + dy * k.s) < k.b + 1.05 && Math.abs(dy * k.c - dx * k.s) < k.e + 1.2; });
  return { yollar, isiklar, gecitler: G, acik, say, son, serit, bag, devam, cakisir, kesenler, seritte, kutuda };
}

/* ---------- arabalar ---------- */
// tipler: her araba için { tip, b, e } (yarım boy, yarım en)
export function trafikKur(ag, tipler, { R = 190, rnd = Math.random } = {}) {
  const arabalar = tipler.map((t, id) => ({ ...t, id, dingil: t.b * 1.22, acik: false, yol: null, s: 0, v: 0, plan: [], x: 0, y: 0, aci: 0, F: [0, 0], A: [0, 0], yan: 0, yanH: 0, bekle: 0, izin: null, istek: .88 + (id * 7 % 10) * .018 }));
  let saat = 0, yakin = [], toplam = 0, mx = 1e9, my = 1e9, ilk = true, E = null, evreler = [];
  const isik = (no, g) => (evreler[no] ??= evre(no, ag.isiklar[no][3], saat))[g];

  function cevre(x, y) {
    if (Math.hypot(x - mx, y - my) < 40) return; if (Math.hypot(x - mx, y - my) > 150) ilk = true; mx = x; my = y; yakin = []; toplam = 0;
    ag.yollar.forEach((q, i) => { if (!q.t) return; let d = 1e9; for (let j = 1; j < q.p.length; j++) { const a = q.p[j - 1], b = q.p[j], dx = b[0] - a[0], dy = b[1] - a[1], t = kis(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y)); } if (d < R && q.L > 20) { toplam += q.L * [0, .5, .9, 1.1, 1.2, , , , , .3][q.s]; yakin.push([i, toplam]); } });
  }
  function rota(c) {   // en az üç yol ilerisi bilinir; şerit, sıradaki dönüşe göre seçilir
    let son = c.plan.length ? c.plan.at(-1) : c.yol.tur === 'bag' ? c.yol.b : c.yol, uz = c.plan.reduce((t, y) => t + y.L, 0);
    while (uz < 60) {
      const d = son.d, sec = c.sonraki?.[0] === d ? c.sonraki[1] : secim(d); if (sec === undefined) return; const ust = secim(sec), a = ag.devam(sec).find(q => q[0] === ust)?.[1] ?? 0, n = ag.say(sec), j = a > .6 ? n - 1 : a < -.6 ? 0 : Math.min(son.j, n - 1);
      const s = ag.serit(sec, j), b = ag.bag(son, s); c.plan.push(b, s); c.sonraki = [sec, ust]; uz += b.L + s.L; son = s;
    }
  }
  function secim(d) { const L = ag.devam(d); let t = 0; const W = L.map(([q, a]) => t += (ag.yollar[q >> 1].s === 9 ? 3 : ag.yollar[q >> 1].s) * (Math.abs(a) < .6 ? 2.2 : 1)), r = rnd() * t; return L[W.findIndex(w => w >= r)]?.[0]; }
  function koy(c, x, y) {
    for (let i = 0; i < 12; i++) {
      const r = rnd() * toplam, q = yakin.find(k => k[1] >= r); if (!q) return; const yol = ag.yollar[q[0]], yon = [0, 1].filter(k => yol.t & 1 << k), d = q[0] * 2 + yon[rnd() * yon.length | 0], s = ag.serit(d, rnd() * ag.say(d) | 0); if (s.L < 18) continue;
      const m = rnd() * (s.L - 14), p = nokta(s, m), u = Math.hypot(p[0] - x, p[1] - y); if (u > R - 8 || u < (ilk ? 16 : 112) || s.dur && m < s.dur.s + 1 && m > s.dur.s - 30) continue;
      if (arabalar.some(k => k.acik && Math.hypot(k.x - p[0], k.y - p[1]) < 16) || E.some(k => Math.hypot(k.x - p[0], k.y - p[1]) < 9)) continue;
      Object.assign(c, { acik: true, yol: s, s: m, v: HIZ[s.sinif] * .6, plan: [], sonraki: null, yan: 0, yanH: 0, bekle: 0, izin: null, cikti: null, kac: null, F: [p[0], p[1]], A: [p[0] - p[2] * c.dingil, p[1] - p[3] * c.dingil] }); yerlestir(c); rota(c); return;
    }
  }
  function yerlestir(c) { const dx = c.F[0] - c.A[0], dy = c.F[1] - c.A[1]; c.x = (c.F[0] + c.A[0]) / 2; c.y = (c.F[1] + c.A[1]) / 2; c.aci = Math.atan2(dx, -dy); }

  // c'nin yolunda m metre ilerisi
  function onde(c, m) { let s = c.s + m, y = c.yol; for (let i = 0; s > y.L && i < c.plan.length; i++) { s -= y.L; y = c.plan[i]; } const q = nokta(y, Math.min(s, y.L)); return c.yan ? [q[0] + q[3] * c.yan, q[1] - q[2] * c.yan, q[2], q[3]] : q; }
  const isikDur = (c, y, m) => {   // m: ışığa kalan yol; geçilebiliyorsa Infinity
    const [r, kalan] = isik(y.dur.no, y.dur.grup); if (r === 'yesil' || r === 'sari' && m < Math.min(c.v * c.v / 7.5, c.v * kalan)) return Infinity; return m;
  };
  function oncelik(c, k, bc, bk) {   // k, c'den önce mi geçer
    const a = bc.a.sinif, b = bk.a.sinif, ca = bc.a.dur, cb = bk.a.dur; if (ca && cb) { if (bc.don === 1 && bk.don !== 1) return true; if (bk.don === 1 && bc.don !== 1) return false; }
    else if (a !== b) return b > a;
    if (bc.don === 1 && bk.don !== 1) return true; if (bk.don === 1 && bc.don !== 1) return false;
    const p = nokta(bc.a, bc.a.L), q = nokta(bk.a, bk.a.L), s = p[2] * q[3] - p[3] * q[2]; return Math.abs(s) > .3 ? s > 0 : k.id < c.id;   // eşitse sağdan gelen
  }
  function girebilir(c, b, sonra) {
    for (const k of arabalar) {
      if (k === c || !k.acik) continue;
      if (k.yol === sonra && k.s < k.b * 2 + c.b * 2 + 1 && k.v < 1.5) return false;   // karşısı dolu: kavşağı kapatma
      if (k.cikti && k.yol === k.cikti.b && k.s < k.dingil + 2.5 && k.cikti.dugum === b.dugum && ag.cakisir(b, k.cikti)) return false;   // arkası hâlâ kavşakta
      const kb = k.yol.tur === 'bag' ? k.yol : k.plan[0]; if (!kb || kb.dugum !== b.dugum || kb.tur !== 'bag' || !ag.cakisir(b, kb)) continue;
      if (k.yol === kb || k.izin === kb) return false; const m = k.yol.L - k.s; if (c.bekle > 6) continue;
      if (k.yol.dur && k.s <= k.yol.dur.s + .5 && isikDur(k, k.yol, k.yol.dur.s - k.s) < Infinity) continue;
      if (oncelik(c, k, b, kb) && m < Math.max(4, k.v * 4) && (k.v > 1 || m < 4)) return false;
    }
    return true;
  }
  // Yolun yaya geçidi parçasını kestiği yer
  function kesisim(c, N, g) { const ax = g.A[0], ay = g.A[1], bx = g.B[0] - ax, by = g.B[1] - ay, l2 = bx * bx + by * by; let o = null; for (const n of N) { const px = n[0] - ax, py = n[1] - ay, s = px * by - py * bx, t = (px * bx + py * by) / l2; if (o && o[0] * s <= 0 && t > -.05 && t < 1.05) return [n[4], t]; o = [s]; } return null; }

  function surus(c, dt) {
    rota(c); const on = c.b - c.dingil / 2, D = Math.min(46, c.v * c.v / 5 + 11); let hedef = HIZ[c.yol.sinif ?? c.yol.b.sinif] * c.istek, duz = hedef; c.neden = '';
    const dur = (m, v = 0, neden) => { const h = Math.sqrt(2 * FREN * Math.max(0, m) + v * v); if (h < hedef) { hedef = h; c.neden = neden; } };
    // ışık, kavşak, viraj ve öndeki araba: yol boyunca
    let uz = -c.s, y = c.yol; for (let i = 0; i <= c.plan.length && uz < D + 6; i++) {
      for (let j = 1; j < y.P.length - 1; j++) { const m = uz + y.u[j]; if (m > -1 && m < D && y.V[j] < hedef) { const h = Math.sqrt(y.V[j] ** 2 + 2 * 2 * Math.max(0, m)); if (h < hedef) hedef = h; } }
      for (const k of arabalar) if (k !== c && k.yol === y && k.acik) { const m = uz + k.s; if (m > 0 || m === 0 && k.id < c.id) dur(m - (k.b + k.dingil / 2) - on - 1.9, k.v, 'on'); }
      if (y.tur === 'serit') {
        const kal = uz + y.L; if (y.dur && uz + y.dur.s > -.6 && (i || c.s <= y.dur.s + .6)) { const m = isikDur(c, y, uz + y.dur.s); if (m < Infinity) { dur(m - on, 0, 'isik'); break; } }
        const b = c.plan[i]; if (b && c.izin !== b) { if (i === 0 && kal < c.v * c.v / 5 + 5 && girebilir(c, b, c.plan[1])) c.izin = b; else dur(kal - on - .2, 0, 'kavsak'); if (c.izin !== b) break; }
      }
      uz += y.L; y = c.plan[i]; if (!y) break;
    }
    // çevredeki engeller: oyuncu, yayalar, tramvay, duran araçlar
    const N = []; for (let m = 0; m < D + 4; m += 1.5) { const q = onde(c, m); N.push([...q, m]); }
    const bak = (x, yy, r, v, neden, ek = 0) => { for (const n of N) if ((n[0] - x) ** 2 + (n[1] - yy) ** 2 < r * r) { dur(n[4] - on - ek, v, neden); return n[4]; } return null; };
    let sabit = null;
    for (const e of E) {
      if (Math.abs(e.x - c.x) > D + 12 || Math.abs(e.y - c.y) > D + 12) continue; const hd = Math.sin(c.aci) * (e.vx || 0) - Math.cos(c.aci) * (e.vy || 0);
      if (e.gelecek && Math.abs(hd) > .8 * Math.hypot(e.vx, e.vy)) continue;   // yanımızdan giden tramvay
      const r = (c.kac ? c.e - .15 : c.e) + e.r, m = bak(e.x, e.y, r, Math.max(0, hd), e.tur, e.r + (e.sabit ? 2.4 : 1)); if (e.sabit && m !== null && (sabit === null || m < sabit)) sabit = m;
    }
    for (const k of arabalar) if (k !== c && k.acik && k.yol !== c.yol && Math.abs(k.x - c.x) < D + 6 && Math.abs(k.y - c.y) < D + 6) {
      const f = Math.cos(k.aci - c.aci), ileride = (k.x - c.x) * Math.sin(c.aci) - (k.y - c.y) * Math.cos(c.aci); if (ileride < 1) continue;
      const onunde = (c.x - k.x) * Math.sin(k.aci) - (c.y - k.y) * Math.cos(k.aci) > 1;   // ikimiz de birbirimizin önündeysek numarası küçük olan geçer
      if (f < .5 && onunde && (!(k.id < c.id || k.v < .3 && c.v > .3) || c.bekle > 6)) continue;
      for (const q of [k.A, k.F]) bak(q[0], q[1], c.e + k.e - .25, Math.max(0, k.v * f), 'araba', 2.2);
    }
    for (const g of gecitAktif) {
      if (Math.abs(g.x - c.x) > D + 14 || Math.abs(g.y - c.y) > D + 14) continue; const q = kesisim(c, N, g); if (!q) continue; const w = g.b - g.a, yer = q[1] * w, m = q[0] - 2.4 - on;
      for (const p of g.yaya) { const u = p.s - g.a, fark = (yer - u) * p.yon; if (p.gecis ? fark > -2.1 : g.no < 0 && m > c.v * c.v / 7) { dur(m, 0, 'yaya'); break; } }
    }
    // duran bir araç yolu kapatıyorsa karşı şerit boşken yanından geç
    if (c.kac) { c.kac.m -= c.v * dt; if (c.kac.m < 0) c.kac = null; }
    else if (sabit !== null && c.v < .3 && c.bekle > 2.5 && c.yol.tur === 'serit' && c.yol.L - c.s > sabit + 9) {
      const b = [-3.1, 3.1].find(t => { for (let m = 2; m < 22; m += 2) { const q = nokta(c.yol, Math.min(c.yol.L, c.s + m)), x = q[0] + q[3] * t, yy = q[1] - q[2] * t; if (m > 5 && E.some(e => Math.hypot(e.x - x, e.y - yy) < c.e + e.r)) return false; } const q = nokta(c.yol, c.s); return (t < 0 || c.yol.j > 0) && !arabalar.some(k => k !== c && k.acik && Math.hypot(k.x - c.x, k.y - c.y) < 50 && Math.abs((k.x - q[0]) * q[3] - (k.y - q[1]) * q[2] - t) < 2 && ((k.x - c.x) * q[2] + (k.y - c.y) * q[3]) > -12); });
      if (b) c.kac = { yan: b, m: sabit + c.b * 2 + 5 };
    }
    const yanH = c.kac ? c.kac.yan : 0; if (c.kac || c.yan) { hedef = Math.min(c.neden && c.neden !== 'sabit' ? hedef : Infinity, 3); if (c.kac && Math.abs(c.yan - yanH) > 1.2) hedef = Math.min(hedef, 1.6); const a = Math.max(c.v, .3) * dt * .9; c.yan = c.yan < yanH ? Math.min(yanH, c.yan + a) : Math.max(yanH, c.yan - a); }
    c.v = hedef > c.v ? Math.min(hedef, c.v + IVME * (1.15 - .5 * c.v / duz) * dt) : Math.max(hedef, c.v - (c.v - hedef > 2 ? 8 : 4.5) * dt); if (c.v < .05 && hedef < .3) c.v = 0;
    c.bekle = c.v < .3 && c.neden !== 'isik' ? c.bekle + dt : c.v > 1 || c.neden === 'isik' ? 0 : c.bekle;
    c.s += c.v * dt; while (c.s > c.yol.L && c.plan.length) { c.s -= c.yol.L; if (c.yol.tur === 'bag') { c.izin = null; c.cikti = c.yol; } c.yol = c.plan.shift(); }
    c.s = Math.min(c.s, c.yol.L); const q = onde(c, 0), dx = q[0] - c.A[0], dy = q[1] - c.A[1], l = Math.hypot(dx, dy) || 1; c.F = [q[0], q[1]]; c.A = [q[0] - dx / l * c.dingil, q[1] - dy / l * c.dingil]; yerlestir(c);
  }
  let gecitAktif = [];
  // engeller: [{ x, y, r, vx, vy, tur, sabit }] kimin olduğuna bakılmaz
  function kare(dt, x, y, engeller, t) {
    saat = t; evreler = []; E = engeller; cevre(x, y); gecitAktif = []; for (const g of ag.gecitler) for (const r of g.r) if (r.yaya.size) gecitAktif.push(r);
    const sinir = Math.min(arabalar.length, Math.round(toplam / 100)); let n = 0;
    for (const c of arabalar) { if (c.acik) { const u = Math.hypot(c.x - x, c.y - y); if (u > R + 15 || u > 75 && c.bekle > 30) c.acik = false; else n++; } }
    for (const c of arabalar) if (!c.acik && n < sinir) { koy(c, x, y); if (c.acik) n++; } ilk = false;
    for (const c of arabalar) if (c.acik) surus(c, dt);
  }
  /* ---------- yayanın geçide adım atması ---------- */
  // ek: oyuncunun aracı ve tramvaylar { x, y, vx, vy }
  function gecebilir(r, ek) {
    if (r.no >= 0) { const [d] = isik(r.no, r.grup), [o, kalan] = isik(r.no, 1 - r.grup); if (d !== 'kirmizi' || o !== 'yesil' || kalan < 4) return false; }
    const ux = (r.B[0] - r.A[0]) / (r.b - r.a || 1), uy = (r.B[1] - r.A[1]) / (r.b - r.a || 1);
    const tehlike = (x, y, vx, vy, pay) => { const dx = x - r.x, dy = y - r.y, boy = dx * ux + dy * uy, en = dx * uy - dy * ux, h = vx * uy - vy * ux; if (Math.abs(boy) > (r.b - r.a) / 2 + 3) return false; if (Math.abs(en) < pay) return true; return en * h < 0 && Math.abs(h) > .8 && Math.abs(en) - pay < Math.abs(h) * (r.no >= 0 ? 1.2 : 3.6); };
    for (const c of arabalar) if (c.acik && tehlike(c.x, c.y, Math.sin(c.aci) * c.v, -Math.cos(c.aci) * c.v, c.b + 1.2)) return false;
    return !ek.some(e => tehlike(e.x, e.y, e.vx || 0, e.vy || 0, e.pay ?? 3.5));
  }
  // Yaklaşan tramvay için ışık: kırmızıysa durma yerine kalan metre
  function tramIsik(x, y, dx, dy) {
    let en = Infinity; ag.isiklar.forEach(([a, b, eksen, , r], no) => { const ux = a - x, uy = b - y, m = ux * dx + uy * dy; if (m < r + 1 || m > r + 48 || Math.abs(ux * dy - uy * dx) > Math.max(7, r * .6)) return; const g = Math.abs(Math.cos(Math.atan2(dy, dx) - eksen)) > Math.SQRT1_2 ? 0 : 1; if (isik(no, g)[0] !== 'yesil') en = Math.min(en, m - r - 3); }); return en;
  }
  return { arabalar, kare, gecebilir, tramIsik, isik, ag, get sayi() { return arabalar.filter(c => c.acik).length; } };
}
