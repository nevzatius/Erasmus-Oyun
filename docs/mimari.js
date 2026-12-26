// Şehir mimarisi: Piotrkowska 19. yüzyıl eklektik kamienica cepheleri ve Manufaktura kırmızı tuğla iplikhaneleri.
// Yalnız ek 3B geometri üretir; binaların kendi duvarına, harita verisine ve çarpışmaya dokunmaz.
import * as THREE from 'three';
import { birlestir } from './simgeler.js';
import { duvar } from './tabela.js';

let MURALLER = [];
try { MURALLER = await (await fetch('harita/muraller.json')).json(); } catch {}

const YOL_GEN = { primary: 15, secondary: 13, tertiary: 10, residential: 7.5, living_street: 6, unclassified: 7, pedestrian: 8, service: 4 };
const ARAC_YOL = /^(primary|secondary|tertiary|residential|living_street|unclassified|service)$/;
const KOSE_YOL = /^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$/;
const PIOTR_AD = /^(ulica\s+|ul\.\s*|aleja\s+|al\.\s*)?piotrkowska$/i;
const MARKA_RE = /żabka|zabka|biedronka|lidl/i;
const IZGARA = 40;
const DILIM = 16384 * 9;   // 16384 üçgenlik Float32 dilimleri

// Soluk, doygunluğu düşük 19. yüzyıl cephe paleti: krem, açık sarı, gri taş, soluk yeşil, soluk pembe
const KAMIENICA_PALET = [0xe2d8c5, 0xdfd1a7, 0xc0c3bf, 0xbac7b8, 0xd4bcb7];

const kar = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

function alan(p) {
  let t = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    t += a[0] * b[1] - b[0] * a[1];
  }
  return t / 2;
}

function icinde(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

function parcaNokta(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / d2));
  const qx = a[0] + dx * t, qy = a[1] + dy * t;
  return [Math.hypot(qx - x, qy - y), qx, qy];
}

function izgaraEkle(iz, x0, y0, x1, y1, kayit) {
  const gx0 = Math.floor(x0 / IZGARA), gx1 = Math.floor(x1 / IZGARA);
  const gy0 = Math.floor(y0 / IZGARA), gy1 = Math.floor(y1 / IZGARA);
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gy = gy0; gy <= gy1; gy++) {
      const k = gx + ',' + gy;
      let arr = iz.get(k);
      if (!arr) iz.set(k, arr = []);
      arr.push(kayit);
    }
  }
}

/* ---------- Hızlı köşe renkli geometri toplayıcı ---------- */
function yeniTorba() {
  return {
    parcalar: [],
    p: new Float32Array(DILIM),
    n: new Float32Array(DILIM),
    c: new Float32Array(DILIM),
    o: 0,
    ucgen: 0,
  };
}

function ucEkle(T, ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, r, g, b) {
  if (T.o >= DILIM) {
    T.parcalar.push({ p: T.p, n: T.n, c: T.c, o: T.o });
    T.p = new Float32Array(DILIM);
    T.n = new Float32Array(DILIM);
    T.c = new Float32Array(DILIM);
    T.o = 0;
  }
  const o = T.o, p = T.p, n = T.n, c = T.c;
  p[o] = ax; p[o + 1] = ay; p[o + 2] = az;
  p[o + 3] = bx; p[o + 4] = by; p[o + 5] = bz;
  p[o + 6] = cx; p[o + 7] = cy; p[o + 8] = cz;
  n[o] = n[o + 3] = n[o + 6] = nx;
  n[o + 1] = n[o + 4] = n[o + 7] = ny;
  n[o + 2] = n[o + 5] = n[o + 8] = nz;
  c[o] = c[o + 3] = c[o + 6] = r;
  c[o + 1] = c[o + 4] = c[o + 7] = g;
  c[o + 2] = c[o + 5] = c[o + 8] = b;
  T.o = o + 9;
  T.ucgen++;
}

function dortgen(T, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, r, g, b) {
  ucEkle(T, ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, r, g, b);
  ucEkle(T, ax, ay, az, cx, cy, cz, dx, dy, dz, nx, ny, nz, r, g, b);
}

function torbaMesh(T, mat, golge = true) {
  const tum = [...T.parcalar];
  if (T.o > 0) tum.push({ p: T.p, n: T.n, c: T.c, o: T.o });
  if (!tum.length) return null;
  const geolar = [];
  const colArr = new Float32Array(T.ucgen * 9);
  let cOff = 0;
  for (const s of tum) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.o === DILIM ? s.p : s.p.subarray(0, s.o), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(s.o === DILIM ? s.n : s.n.subarray(0, s.o), 3));
    geolar.push(g);
    colArr.set(s.o === DILIM ? s.c : s.c.subarray(0, s.o), cOff);
    cOff += s.o;
  }
  const birlesik = birlestir(geolar);
  birlesik.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const mesh = new THREE.Mesh(birlesik, mat);
  mesh.castShadow = golge;
  mesh.receiveShadow = true;
  return mesh;
}

/* ---------- Cephe yerel eksen çizicisi: (u sağa, v yukarı, w dışarı) sağ-el sistemi ---------- */
function cepheBagla(ox, oy, ux, uy, nx, ny) {
  const oz = -oy, uz = -uy, nz = -ny;
  // yuzler bitleri: 1=ön(+w), 2=sağ(+u), 4=sol(-u), 8=üst(+v), 16=alt(-v), 32=arka(-w)
  function kutu(T, u0, u1, v0, v1, w0, w1, renk, yuzler = 31) {
    if (u1 - u0 < .005 || v1 - v0 < .005 || w1 - w0 < .003) return;
    const r = renk.r, g = renk.g, b = renk.b;
    const x00 = ox + ux * u0 + nx * w0, z00 = oz + uz * u0 + nz * w0;
    const x10 = ox + ux * u1 + nx * w0, z10 = oz + uz * u1 + nz * w0;
    const x01 = ox + ux * u0 + nx * w1, z01 = oz + uz * u0 + nz * w1;
    const x11 = ox + ux * u1 + nx * w1, z11 = oz + uz * u1 + nz * w1;
    if (yuzler & 1) dortgen(T, x01, v0, z01, x11, v0, z11, x11, v1, z11, x01, v1, z01, nx, 0, nz, r, g, b);
    if (yuzler & 2) dortgen(T, x11, v0, z11, x10, v0, z10, x10, v1, z10, x11, v1, z11, ux, 0, uz, r * .94, g * .94, b * .94);
    if (yuzler & 4) dortgen(T, x00, v0, z00, x01, v0, z01, x01, v1, z01, x00, v1, z00, -ux, 0, -uz, r * .94, g * .94, b * .94);
    if (yuzler & 8) {
      const tr = Math.min(1, r * 1.05), tg = Math.min(1, g * 1.05), tb = Math.min(1, b * 1.05);
      dortgen(T, x01, v1, z01, x11, v1, z11, x10, v1, z10, x00, v1, z00, 0, 1, 0, tr, tg, tb);
    }
    if (yuzler & 16) dortgen(T, x00, v0, z00, x10, v0, z10, x11, v0, z11, x01, v0, z01, 0, -1, 0, r * .83, g * .83, b * .83);
    if (yuzler & 32) dortgen(T, x10, v0, z10, x00, v0, z00, x00, v1, z00, x10, v1, z10, -nx, 0, -nz, r * .9, g * .9, b * .9);
  }

  function ucgenAlinlik(T, uc, gen, v0, yuk, w0, w1, renk, arka = false, altVar = true) {
    if (gen < .05 || yuk < .03 || w1 - w0 < .003) return;
    const u0 = uc - gen / 2, u1 = uc + gen / 2, v1 = v0 + yuk;
    const r = renk.r, g = renk.g, b = renk.b;
    const lx0 = ox + ux * u0 + nx * w0, lz0 = oz + uz * u0 + nz * w0;
    const lx1 = ox + ux * u0 + nx * w1, lz1 = oz + uz * u0 + nz * w1;
    const rx0 = ox + ux * u1 + nx * w0, rz0 = oz + uz * u1 + nz * w0;
    const rx1 = ox + ux * u1 + nx * w1, rz1 = oz + uz * u1 + nz * w1;
    const tx0 = ox + ux * uc + nx * w0, tz0 = oz + uz * uc + nz * w0;
    const tx1 = ox + ux * uc + nx * w1, tz1 = oz + uz * uc + nz * w1;
    ucEkle(T, lx1, v0, lz1, rx1, v0, rz1, tx1, v1, tz1, nx, 0, nz, r, g, b);
    if (arka) ucEkle(T, rx0, v0, rz0, lx0, v0, lz0, tx0, v1, tz0, -nx, 0, -nz, r * .9, g * .9, b * .9);
    const yn = gen * .5, nl = Math.hypot(yuk, yn) || 1, lu = yuk / nl, lv = yn / nl;
    const tr = Math.min(1, r * 1.04), tg = Math.min(1, g * 1.04), tb = Math.min(1, b * 1.04);
    dortgen(T, lx1, v0, lz1, tx1, v1, tz1, tx0, v1, tz0, lx0, v0, lz0, -ux * lu, lv, -uz * lu, tr, tg, tb);
    dortgen(T, tx1, v1, tz1, rx1, v0, rz1, rx0, v0, rz0, tx0, v1, tz0, ux * lu, lv, uz * lu, tr, tg, tb);
    if (altVar) dortgen(T, lx0, v0, lz0, rx0, v0, rz0, rx1, v0, rz1, lx1, v0, lz1, 0, -1, 0, r * .84, g * .84, b * .84);
  }

  function yayKemer(T, uc, rx, v0, ry, kal, w0, w1, renk, dilim = 3, arka = false, kapak = false) {
    if (rx < .04 || ry < .02 || w1 - w0 < .003) return;
    const r = renk.r, g = renk.g, b = renk.b;
    const tr = Math.min(1, r * 1.04), tg = Math.min(1, g * 1.04), tb = Math.min(1, b * 1.04);
    let ui0 = 0, vi0 = 0, uo0 = 0, vo0 = 0;
    for (let i = 0; i <= dilim; i++) {
      const t = Math.PI * (1 - i / dilim), ct = Math.cos(t), st = Math.sin(t);
      const ui1 = uc + rx * ct, vi1 = v0 + ry * st;
      const uo1 = uc + (rx + kal * .62) * ct, vo1 = v0 + (ry + kal) * st + kal * .12;
      if (i > 0) {
        const ix00 = ox + ux * ui0 + nx * w0, iz00 = oz + uz * ui0 + nz * w0;
        const ix01 = ox + ux * ui0 + nx * w1, iz01 = oz + uz * ui0 + nz * w1;
        const ix10 = ox + ux * ui1 + nx * w0, iz10 = oz + uz * ui1 + nz * w0;
        const ix11 = ox + ux * ui1 + nx * w1, iz11 = oz + uz * ui1 + nz * w1;
        const ox00 = ox + ux * uo0 + nx * w0, oz00 = oz + uz * uo0 + nz * w0;
        const ox01 = ox + ux * uo0 + nx * w1, oz01 = oz + uz * uo0 + nz * w1;
        const ox10 = ox + ux * uo1 + nx * w0, oz10 = oz + uz * uo1 + nz * w0;
        const ox11 = ox + ux * uo1 + nx * w1, oz11 = oz + uz * uo1 + nz * w1;
        dortgen(T, ix01, vi0, iz01, ix11, vi1, iz11, ox11, vo1, oz11, ox01, vo0, oz01, nx, 0, nz, r, g, b);
        if (arka) dortgen(T, ix10, vi1, iz10, ix00, vi0, iz00, ox00, vo0, oz00, ox10, vo1, oz10, -nx, 0, -nz, r * .9, g * .9, b * .9);
        const duO = uo1 - uo0, dvO = vo1 - vo0, lO = Math.hypot(duO, dvO) || 1;
        dortgen(T, ox01, vo0, oz01, ox11, vo1, oz11, ox10, vo1, oz10, ox00, vo0, oz00, -ux * dvO / lO, duO / lO, -uz * dvO / lO, tr, tg, tb);
        const duI = ui1 - ui0, dvI = vi1 - vi0, lI = Math.hypot(duI, dvI) || 1;
        dortgen(T, ix00, vi0, iz00, ix10, vi1, iz10, ix11, vi1, iz11, ix01, vi0, iz01, ux * dvI / lI, -duI / lI, uz * dvI / lI, r * .83, g * .83, b * .83);
        if (kapak && i === 1) dortgen(T, ox00, vo0, oz00, ix00, vi0, iz00, ix01, vi0, iz01, ox01, vo0, oz01, 0, -1, 0, r * .86, g * .86, b * .86);
        if (kapak && i === dilim) dortgen(T, ix11, vi1, iz11, ix10, vi1, iz10, ox10, vo1, oz10, ox11, vo1, oz11, 0, -1, 0, r * .86, g * .86, b * .86);
      }
      ui0 = ui1; vi0 = vi1; uo0 = uo1; vo0 = vo1;
    }
  }

  return { kutu, ucgenAlinlik, yayKemer };
}

/* ---------- Dünya ekseninde silindir ve kubbe yardımcıları (köşe kubbeleri için) ---------- */
function silindirEkle(T, cx, cy, rAlt, rUst, y0, y1, dilim, renk) {
  const cz = -cy, r = renk.r, g = renk.g, b = renk.b, egim = (rAlt - rUst) / Math.max(.05, y1 - y0), nl = Math.hypot(1, egim);
  const tr = Math.min(1, r * 1.04), tg = Math.min(1, g * 1.04), tb = Math.min(1, b * 1.04);
  for (let i = 0; i < dilim; i++) {
    const a0 = i * Math.PI * 2 / dilim, a1 = (i + 1) * Math.PI * 2 / dilim;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const cm = Math.cos((a0 + a1) * .5), sm = Math.sin((a0 + a1) * .5);
    const k = .94 + .08 * ((i & 1) ? 1 : 0);
    dortgen(
      T,
      cx + c0 * rAlt, y0, cz - s0 * rAlt,
      cx + c1 * rAlt, y0, cz - s1 * rAlt,
      cx + c1 * rUst, y1, cz - s1 * rUst,
      cx + c0 * rUst, y1, cz - s0 * rUst,
      cm / nl, egim / nl, -sm / nl, r * k, g * k, b * k,
    );
    if (rUst > .03) {
      ucEkle(T, cx, y1, cz, cx + c0 * rUst, y1, cz - s0 * rUst, cx + c1 * rUst, y1, cz - s1 * rUst, 0, 1, 0, tr, tg, tb);
    }
  }
}

function kubbeEkle(T, cx, cy, y0, r, dik, radDilim, yukDilim, renk) {
  const cz = -cy;
  for (let j = 0; j < yukDilim; j++) {
    const p0 = (j / yukDilim) * Math.PI * .52, p1 = ((j + 1) / yukDilim) * Math.PI * .52;
    const sp0 = Math.sin(p0), cp0 = Math.cos(p0), sp1 = Math.sin(p1), cp1 = Math.cos(p1);
    const yA = y0 + cp0 * r * dik, yB = y0 + cp1 * r * dik;
    const rA = sp0 * r, rB = sp1 * r;
    const pm = (p0 + p1) * .5, ny = Math.cos(pm) / dik, nr = Math.sin(pm), nl = Math.hypot(nr, ny) || 1;
    for (let i = 0; i < radDilim; i++) {
      const a0 = i * Math.PI * 2 / radDilim, a1 = (i + 1) * Math.PI * 2 / radDilim;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const cm = Math.cos((a0 + a1) * .5), sm = Math.sin((a0 + a1) * .5);
      const ton = .93 + .07 * ((i + j) & 1) + .04 * (1 - j / yukDilim);
      const cr = Math.min(1, renk.r * ton), cg = Math.min(1, renk.g * ton), cb = Math.min(1, renk.b * ton);
      const nxW = (cm * nr) / nl, nyW = ny / nl, nzW = (-sm * nr) / nl;
      if (j === 0) {
        ucEkle(T, cx, yA, cz, cx + c0 * rB, yB, cz - s0 * rB, cx + c1 * rB, yB, cz - s1 * rB, nxW, nyW, nzW, cr, cg, cb);
      } else {
        dortgen(
          T,
          cx + c0 * rB, yB, cz - s0 * rB,
          cx + c1 * rB, yB, cz - s1 * rB,
          cx + c1 * rA, yA, cz - s1 * rA,
          cx + c0 * rA, yA, cz - s0 * rA,
          nxW, nyW, nzW, cr, cg, cb,
        );
      }
    }
  }
}

function koseKubbesiCiz(SIVA, METAL, cx, cy, h, r, tasRenk, kubbeRenk) {
  const dh = r * .72;
  silindirEkle(SIVA, cx, cy, r * 1.05, r * 1.01, h, h + dh, 8, tasRenk);
  silindirEkle(SIVA, cx, cy, r * 1.13, r * 1.08, h + dh, h + dh + .24, 8, tasRenk);
  const k0 = h + dh + .22;
  kubbeEkle(METAL, cx, cy, k0, r * 1.01, 1.16, 10, 5, kubbeRenk);
  const f0 = k0 + r * 1.14;
  silindirEkle(SIVA, cx, cy, r * .25, r * .23, f0, f0 + r * .36, 6, tasRenk);
  silindirEkle(METAL, cx, cy, r * .30, .03, f0 + r * .36, f0 + r * .78, 6, kubbeRenk);
  silindirEkle(METAL, cx, cy, .05, .02, f0 + r * .76, f0 + r * 1.18, 5, kubbeRenk);
}

/* ---------- Dış halkadaki neredeyse doğrusal komşu kenarları mantıksal cephede birleştir ---------- */
function cephelerCikar(b) {
  const P = alan(b.p) > 0 ? b.p : [...b.p].reverse();
  const ham = [];
  for (let i = 0; i < P.length; i++) {
    const p0 = P[i], p1 = P[(i + 1) % P.length];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy);
    if (L < .15) continue;
    const ux = dx / L, uy = dy / L;
    ham.push({ p0, p1, ux, uy, nx: uy, ny: -ux, L });
  }
  if (!ham.length) return [];
  if (ham.length > 1) {
    let bas = 0;
    for (let i = 0; i < ham.length; i++) {
      const prev = ham[(i + ham.length - 1) % ham.length], cur = ham[i];
      if (prev.ux * cur.ux + prev.uy * cur.uy <= .994) { bas = i; break; }
    }
    if (bas > 0) ham.push(...ham.splice(0, bas));
  }
  const gruplar = [];
  for (const k of ham) {
    const son = gruplar[gruplar.length - 1];
    if (son && son.ilkUx * k.ux + son.ilkUy * k.uy > .994 && son.sonUx * k.ux + son.sonUy * k.uy > .992) {
      son.liste.push(k);
      son.sonUx = k.ux; son.sonUy = k.uy;
    } else {
      gruplar.push({ ilkUx: k.ux, ilkUy: k.uy, sonUx: k.ux, sonUy: k.uy, liste: [k] });
    }
  }
  const sonuc = [];
  for (const gr of gruplar) {
    const p0 = gr.liste[0].p0, p1 = gr.liste[gr.liste.length - 1].p1;
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy);
    if (L < .5) continue;
    const ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
    const alt = [];
    for (const e of gr.liste) {
      const s0 = Math.max(0, (e.p0[0] - p0[0]) * ux + (e.p0[1] - p0[1]) * uy);
      const s1 = Math.min(L, (e.p1[0] - p0[0]) * ux + (e.p1[1] - p0[1]) * uy);
      if (s1 - s0 > .2) alt.push({ s0, s1, L: s1 - s0 });
    }
    sonuc.push({
      p0, p1, ux, uy, nx, ny, L, alt,
      mx: (p0[0] + p1[0]) * .5,
      my: (p0[1] + p1[1]) * .5,
    });
  }
  return sonuc;
}

function pencereAkslari(cephe, uAdim) {
  const akslar = [];
  for (const e of cephe.alt) {
    if (e.L < 2) continue;
    const n = Math.max(1, Math.round(e.L / uAdim)), bw = e.L / n;
    for (let j = 0; j < n; j++) akslar.push({ u: e.s0 + (j + .5) * bw, bw });
  }
  return akslar;
}

/* ---------- A) Piotrkowska 19. yüzyıl eklektik kamienica cephesi ---------- */
function kamienicaRenkleri(b, tohum) {
  const rIdx = (tohum >>> 4) % KAMIENICA_PALET.length;
  let ana;
  if (b.renk) {
    ana = new THREE.Color(b.renk);
    const hsl = {}; ana.getHSL(hsl);
    if (hsl.s > .26) ana.setHSL(hsl.h, .22, THREE.MathUtils.clamp(hsl.l, .52, .80));
    ana.lerp(new THREE.Color(KAMIENICA_PALET[rIdx]), .15);
  } else {
    ana = new THREE.Color(KAMIENICA_PALET[rIdx]);
    const hsl = {}; ana.getHSL(hsl);
    const dh = (((tohum >>> 11) % 11) - 5) * .0035;
    const dl = (((tohum >>> 15) % 15) - 7) * .007;
    ana.setHSL((hsl.h + dh + 1) % 1, THREE.MathUtils.clamp(hsl.s, .04, .21), THREE.MathUtils.clamp(hsl.l + dl, .56, .83));
  }
  const acik = ana.clone().lerp(new THREE.Color(0xf3eee3), .52);
  const koyu = ana.clone().multiplyScalar(.85);
  const kaide = ana.clone().multiplyScalar(.67).lerp(new THREE.Color(0x6b6760), .38);
  return { ana, acik, koyu, kaide };
}

const DEMIR_RENK = new THREE.Color(0x272b32);
const VITRIN_METAL = new THREE.Color(0x343840);
const VITRIN_CAM = new THREE.Color(0x556c80);
const MANSART_RENK = new THREE.Color(0x4b515c);
const KUBBE_BAKIR = [new THREE.Color(0x4f685f), new THREE.Color(0x58626d), new THREE.Color(0x5b6c66)];

function balkonCiz(C, SIVA, METAL, u0, u1, vTaban, wTaban, cik, tasRenk) {
  const w = u1 - u0;
  if (w < 1.0 || cik - wTaban < .26) return;
  C.kutu(SIVA, u0, u1, vTaban - .16, vTaban + .02, wTaban, cik, tasRenk, 31);
  const kSay = w > 3.4 ? 3 : 2;
  for (let i = 0; i < kSay; i++) {
    const ku = kSay === 2 ? (i === 0 ? u0 + .22 : u1 - .22) : u0 + .22 + (w - .44) * i / (kSay - 1);
    C.kutu(SIVA, ku - .09, ku + .09, vTaban - .44, vTaban - .16, wTaban, wTaban + (cik - wTaban) * .72, tasRenk, 23);
  }
  const rUst = vTaban + .96, rAlt = vTaban + .10, t = .045;
  C.kutu(METAL, u0 + .02, u1 - .02, rUst - .05, rUst, cik - t, cik, DEMIR_RENK, 47);
  C.kutu(METAL, u0 + .02, u1 - .02, rAlt, rAlt + .04, cik - t, cik, DEMIR_RENK, 47);
  C.kutu(METAL, u0 + .02, u0 + .02 + t, rUst - .05, rUst, wTaban + .02, cik - t, DEMIR_RENK, 47);
  C.kutu(METAL, u1 - .02 - t, u1 - .02, rUst - .05, rUst, wTaban + .02, cik - t, DEMIR_RENK, 47);
  const cubukSay = Math.max(3, Math.min(9, Math.round(w / .48)));
  for (let i = 0; i <= cubukSay; i++) {
    const cu = u0 + .04 + (w - .08) * i / cubukSay;
    C.kutu(METAL, cu - .02, cu + .02, vTaban + .02, rUst - .05, cik - t, cik - .005, DEMIR_RENK, 7);
  }
  for (const yanU of [u0 + .04, u1 - .04]) {
    const cw = (wTaban + cik) * .5;
    C.kutu(METAL, yanU - .02, yanU + .02, vTaban + .02, rUst - .05, cw - .02, cw + .02, DEMIR_RENK, 7);
  }
}

function cumbaCiz(C, SIVA, METAL, CAM, uc, gen, katH, basKat, sonKat, wTaban, cik, pal, ustBalkon) {
  const u0 = uc - gen / 2, u1 = uc + gen / 2;
  const v0 = basKat * katH, v1 = (sonKat + 1) * katH - .08;
  if (v1 - v0 < 2.2 || cik - wTaban < .36) return;
  C.kutu(SIVA, u0 - .08, u1 + .08, v0 - .22, v0, wTaban, cik + .06, pal.acik, 31);
  for (const ku of [u0 + .26, u1 - .26]) {
    C.kutu(SIVA, ku - .13, ku + .13, v0 - .54, v0 - .22, wTaban, wTaban + (cik - wTaban) * .74, pal.acik, 31);
    C.kutu(SIVA, ku - .11, ku + .11, v0 - .84, v0 - .54, wTaban, wTaban + (cik - wTaban) * .40, pal.acik, 31);
  }
  C.kutu(SIVA, u0, u1, v0, v1, wTaban, cik, pal.ana, 31);
  const kp = Math.min(.26, gen * .11);
  C.kutu(SIVA, u0 - .04, u0 + kp, v0, v1, cik - .03, cik + .045, pal.acik, 31);
  C.kutu(SIVA, u1 - kp, u1 + .04, v0, v1, cik - .03, cik + .045, pal.acik, 31);
  for (let f = basKat; f <= sonKat; f++) {
    const fy = f * katH;
    if (f > basKat) C.kutu(SIVA, u0 - .06, u1 + .06, fy - .09, fy + .09, wTaban, cik + .07, pal.acik, 31);
    const pv0 = fy + katH * .22, pv1 = Math.min(v1 - .18, fy + katH * .80);
    if (pv1 - pv0 > .7) {
      const pu0 = u0 + kp + .14, pu1 = u1 - kp - .14;
      if (pu1 - pu0 > .55) {
        C.kutu(METAL, pu0 - .05, pu1 + .05, pv0 - .04, pv1 + .04, cik, cik + .03, VITRIN_METAL, 31);
        C.kutu(CAM, pu0, pu1, pv0, pv1, cik + .03, cik + .07, VITRIN_CAM, 1);
        C.kutu(METAL, uc - .025, uc + .025, pv0, pv1, cik + .07, cik + .095, VITRIN_METAL, 7);
        C.kutu(SIVA, pu0 - .10, pu1 + .10, pv0 - .12, pv0 - .04, cik, cik + .09, pal.acik, 31);
        C.kutu(SIVA, pu0 - .10, pu1 + .10, pv1 + .04, pv1 + .14, cik, cik + .10, pal.acik, 31);
      }
      if (cik - wTaban > .52) {
        C.kutu(CAM, u0 - .045, u0 - .005, pv0 + .06, pv1 - .06, wTaban + .16, cik - .16, VITRIN_CAM, 4);
        C.kutu(CAM, u1 + .005, u1 + .045, pv0 + .06, pv1 - .06, wTaban + .16, cik - .16, VITRIN_CAM, 2);
      }
    }
  }
  C.kutu(SIVA, u0 - .10, u1 + .10, v1, v1 + .20, wTaban, cik + .10, pal.acik, 31);
  if (ustBalkon) {
    balkonCiz(C, SIVA, METAL, u0 - .04, u1 + .04, v1 + .20, wTaban, cik + .06, pal.acik);
  } else {
    C.ucgenAlinlik(SIVA, uc, gen + .14, v1 + .20, Math.min(.58, gen * .22), wTaban, cik + .08, pal.acik, false, false);
  }
}

function piotrkowskaCephe(cephe, b, tohum, yolBosluk, tabelaMi, kucukCati, SIVA, METAL, CAM) {
  const L = cephe.L, h = b.h;
  const maxW = Math.min(.88, Math.max(.08, yolBosluk));
  if (yolBosluk < .08) return;
  const C = cepheBagla(cephe.p0[0], cephe.p0[1], cephe.ux, cephe.uy, cephe.nx, cephe.ny);
  const pal = kamienicaRenkleri(b, tohum);
  const sarayMi = b.stil === 'saray', fabrikaMi = b.stil === 'fabrika';
  const tip = (tohum + (sarayMi ? 1 : 0)) % 5;

  const vAdim = (sarayMi || fabrikaMi) ? 3.5 : 3.3;
  const uAdim = fabrikaMi ? 3.8 : sarayMi ? 3.2 : 3.4;
  const katSay = Math.max(1, Math.round(h / vAdim)), katH = h / katSay;
  const akslar = pencereAkslari(cephe, uAdim);
  const nAks = akslar.length;

  // Duvardan 5.5 cm önde ince sıva cephe katmanı (pencereler tam açık bırakılır; fabrika tuğlası varsa tuğla açık kalır)
  const wTen = fabrikaMi ? 0 : .055;

  // Tabela olan binalarda 3-6 m yüksekliğindeki orta şeritte çıkıntı bırakma
  const yYasak0 = 2.65, yYasak1 = 6.25;
  const uYasak0 = Math.min(L * .10, 1.4), uYasak1 = Math.max(L * .90, L - 1.4);
  const ortaYasak = (u, v0, v1) => tabelaMi && v1 > yYasak0 && v0 < yYasak1 && u > uYasak0 && u < uYasak1;
  const yataySerit = (T, u0, u1, v0, v1, w0, w1, renk) => {
    if (tabelaMi && v1 > yYasak0 && v0 < yYasak1) {
      if (u0 < uYasak0) C.kutu(T, u0, Math.min(u1, uYasak0), v0, v1, w0, w1, renk, 15);
      if (u1 > uYasak1) C.kutu(T, Math.max(u0, uYasak1), u1, v0, v1, w0, w1, renk, 15);
    } else {
      C.kutu(T, u0, u1, v0, v1, w0, w1, renk, 15);
    }
  };

  // Cephe sıva derisi: pencere boşlukları hariç cepheye kamienica rengini verir (sıfır z-fighting, camları hiç kapatmaz)
  if (!fabrikaMi) {
    C.kutu(SIVA, .01, .06, 0, h, 0, wTen, pal.ana, 4);
    C.kutu(SIVA, L - .06, L - .01, 0, h, 0, wTen, pal.ana, 2);
    if (!nAks) {
      C.kutu(SIVA, .01, L - .01, 0, katH, 0, wTen, pal.koyu, 1);
      if (katSay > 1) C.kutu(SIVA, .01, L - .01, katH, h, 0, wTen, pal.ana, 1);
    } else {
      const pAltOran = sarayMi ? .13 : .19, pUstOran = sarayMi ? .87 : .83;
      // Zemin kat yatay ve dikey sıva şeritleri (daha koyu kaide tonu)
      const zPv0 = katH * pAltOran, zPv1 = katH * pUstOran;
      C.kutu(SIVA, .01, L - .01, 0, zPv0, 0, wTen, pal.koyu, 1);
      C.kutu(SIVA, .01, L - .01, zPv1, katH, 0, wTen, pal.koyu, 1);
      let imlec = .01;
      for (let i = 0; i < nAks; i++) {
        const pSol = akslar[i].u - akslar[i].bw * .245, pSag = akslar[i].u + akslar[i].bw * .245;
        if (pSol > imlec + .02) C.kutu(SIVA, imlec, pSol, zPv0, zPv1, 0, wTen, pal.koyu, 1);
        imlec = Math.max(imlec, pSag);
      }
      if (L - .01 > imlec + .02) C.kutu(SIVA, imlec, L - .01, zPv0, zPv1, 0, wTen, pal.koyu, 1);

      // Üst katlar: pencere aralarındaki dikey sıva ayakları tek parça (katH..h), yalnız kat arası yatay bantlar eklenir
      if (katSay > 1) {
        imlec = .01;
        for (let i = 0; i < nAks; i++) {
          const pSol = akslar[i].u - akslar[i].bw * .245, pSag = akslar[i].u + akslar[i].bw * .245;
          if (pSol > imlec + .02) C.kutu(SIVA, imlec, pSol, katH, h, 0, wTen, pal.ana, 1);
          for (let f = 1; f < katSay; f++) {
            const fy = f * katH, pv0 = fy + katH * pAltOran, pv1 = fy + katH * pUstOran;
            const uA = Math.max(.01, pSol), uB = Math.min(L - .01, pSag);
            if (uB > uA + .02) {
              C.kutu(SIVA, uA, uB, fy, pv0, 0, wTen, pal.ana, 1);
              C.kutu(SIVA, uA, uB, pv1, fy + katH, 0, wTen, pal.ana, 1);
            }
          }
          imlec = Math.max(imlec, pSag);
        }
        if (L - .01 > imlec + .02) C.kutu(SIVA, imlec, L - .01, katH, h, 0, wTen, pal.ana, 1);
      }
    }
  }

  // Orta cumba planı
  let cumba = null;
  const ortaIdx = nAks >> 1;
  if (!tabelaMi && maxW >= .56 && katSay >= 3 && nAks >= 3 && L >= 10.5 && (tip === 1 || (tip === 3 && (tohum & 2)) || (tip === 4 && (tohum & 1)))) {
    const aks = akslar[ortaIdx];
    const cw = Math.min(2.9, Math.max(1.85, aks.bw * .86));
    const sonKat = katSay >= 4 && (tohum & 4) ? katSay - 2 : katSay - 1;
    if (aks.u - cw * .5 > .9 && aks.u + cw * .5 < L - .9) {
      cumba = { idx: ortaIdx, uc: aks.u, gen: cw, basKat: 1, sonKat, ustBalkon: sonKat < katSay - 1 };
    }
  }

  // 1) Zemin kat: taş kaide, bosajlı kuşak, kemerli kapı ve vitrin çerçeveleri
  const kapiIdx = nAks ? ((tip === 0 || tip === 1 || tip === 4) ? ortaIdx : ((tohum & 8) ? 0 : nAks - 1)) : -1;
  const wBosaj = Math.min(maxW, .125), wKaide = Math.min(maxW, .145);
  if (nAks > 0) {
    const zeminUst = tabelaMi ? Math.min(katH - .14, yYasak0 - .05) : katH - .14;
    const kapiU0 = kapiIdx >= 0 ? akslar[kapiIdx].u - Math.min(1.05, akslar[kapiIdx].bw * .31) : -1;
    const kapiU1 = kapiIdx >= 0 ? akslar[kapiIdx].u + Math.min(1.05, akslar[kapiIdx].bw * .31) : -1;
    if (kapiIdx >= 0) {
      if (kapiU0 > .06) C.kutu(SIVA, .03, kapiU0, 0, .48, wTen, wKaide, pal.kaide, 15);
      if (L - .03 > kapiU1) C.kutu(SIVA, kapiU1, L - .03, 0, .48, wTen, wKaide, pal.kaide, 15);
    } else {
      C.kutu(SIVA, .03, L - .03, 0, .48, wTen, wKaide, pal.kaide, 15);
    }

    const ayakNoktalar = [0];
    for (let i = 0; i < nAks - 1; i++) ayakNoktalar.push((akslar[i].u + akslar[i + 1].u) * .5);
    ayakNoktalar.push(L);

    const bSay = (tip === 2 || tip === 3) ? 3 : 4;
    for (let i = 0; i < ayakNoktalar.length; i++) {
      const merkez = ayakNoktalar[i];
      const disMi = i === 0 || i === ayakNoktalar.length - 1;
      const yari = disMi ? .56 : Math.min(.48, akslar[Math.min(i, nAks - 1)].bw * .21);
      const a0 = Math.max(.03, merkez - yari), a1 = Math.min(L - .03, merkez + yari);
      if (a1 - a0 < .22) continue;
      const bAdim = Math.max(.28, (zeminUst - .50) / bSay);
      for (let k = 0; k < bSay; k++) {
        const bv0 = .51 + k * bAdim, bv1 = Math.min(zeminUst, bv0 + bAdim - .07);
        if (bv1 - bv0 > .10) C.kutu(SIVA, a0, a1, bv0, bv1, wTen, wBosaj, (k & 1) ? pal.koyu : pal.ana, disMi ? 15 : 9);
      }
    }

    for (let i = 0; i < nAks; i++) {
      const { u: uc, bw } = akslar[i];
      if (i === kapiIdx) {
        const kw = Math.min(2.10, bw * .60), kh = Math.min(zeminUst - .05, katH * .88);
        if (kh > 1.8 && kw > .9) {
          const wKapi = Math.min(maxW, .22);
          C.kutu(SIVA, uc - kw * .5 - .22, uc - kw * .5, 0, kh * .73, wTen, wKapi, pal.acik, 7);
          C.kutu(SIVA, uc + kw * .5, uc + kw * .5 + .22, 0, kh * .73, wTen, wKapi, pal.acik, 7);
          if (tip !== 2) {
            const ry = Math.min(.50, kh * .22);
            C.yayKemer(SIVA, uc, kw * .5, kh * .71, ry, .22, wTen, Math.min(maxW, wKapi + .02), pal.acik, 3, false);
            C.kutu(SIVA, uc - .13, uc + .13, kh * .71 + ry - .03, kh * .71 + ry + .26, wTen, Math.min(maxW, wKapi + .06), pal.acik, 15);
          } else {
            C.kutu(SIVA, uc - kw * .5 - .28, uc + kw * .5 + .28, kh * .73, kh * .73 + .22, wTen, Math.min(maxW, wKapi + .05), pal.acik, 31);
          }
        }
      } else if (bw >= 2.4 && zeminUst > 2.0) {
        const vw = Math.min(2.15, bw * .56), vh = Math.min(zeminUst - .18, katH * .80);
        const wVit = Math.min(maxW, .17);
        C.kutu(METAL, uc - vw * .5 - .07, uc - vw * .5, .48, vh, wTen, wVit * .88, VITRIN_METAL, 7);
        C.kutu(METAL, uc + vw * .5, uc + vw * .5 + .07, .48, vh, wTen, wVit * .88, VITRIN_METAL, 7);
        C.kutu(METAL, uc - vw * .5 - .08, uc + vw * .5 + .08, vh, vh + .13, wTen, wVit, VITRIN_METAL, 7);
        C.kutu(SIVA, uc - vw * .5 - .13, uc + vw * .5 + .13, vh + .13, vh + .24, wTen, Math.min(maxW, wVit + .04), pal.acik, 15);
      }
    }
  } else {
    C.kutu(SIVA, .04, L - .04, 0, .52, wTen, wKaide, pal.kaide, 15);
  }

  // Kat silmeleri
  for (let f = 1; f < katSay; f++) {
    const fy = f * katH;
    const kal = f === 1 ? .24 : .16;
    const cik = Math.min(maxW, f === 1 ? .25 : .19);
    yataySerit(SIVA, .02, L - .02, fy - kal * .5, fy + kal * .5, wTen, cik, pal.acik);
  }

  // 2) Köşe bosajları ve dikey cephe plasterleri
  const wPil = Math.min(maxW, .165);
  const pilUst = h - .58;
  if (pilUst > katH + .8 && wPil > wTen + .02) {
    const koseGen = Math.min(.58, L * .07);
    if (tip === 0) {
      const tasAdim = .88, nTas = Math.floor((pilUst - katH) / tasAdim);
      for (let t = 0; t < nTas; t++) {
        const tv0 = katH + .14 + t * tasAdim, tv1 = Math.min(pilUst, tv0 + tasAdim - .08);
        if (tv1 - tv0 < .16) continue;
        const g = (t & 1) ? koseGen * .72 : koseGen;
        C.kutu(SIVA, .03, .03 + g, tv0, tv1, wTen, wPil, pal.acik, 15);
        C.kutu(SIVA, L - .03 - g, L - .03, tv0, tv1, wTen, wPil, pal.acik, 15);
      }
    } else {
      const bitUst = tip === 3 && !kucukCati ? h + .55 : pilUst;
      for (const [p0u, p1u] of [[.04, .04 + koseGen], [L - .04 - koseGen, L - .04]]) {
        C.kutu(SIVA, p0u, p1u, katH + .14, bitUst, wTen, wPil, pal.acik, 15);
        C.kutu(SIVA, p0u - .03, p1u + .03, pilUst - .24, pilUst, wTen, Math.min(maxW, wPil + .04), pal.acik, 15);
      }
    }
    if ((tip === 1 || tip === 2 || tip === 3) && nAks >= 3) {
      const adim = tip === 3 ? 1 : 2;
      for (let i = adim - 1; i < nAks - 1; i += adim) {
        if (cumba && (i === cumba.idx - 1 || i === cumba.idx)) continue;
        const pu = (akslar[i].u + akslar[i + 1].u) * .5;
        if (pu < 1.3 || pu > L - 1.3) continue;
        const pYari = tip === 3 ? .14 : .20;
        const wAra = Math.max(wTen + .03, wPil - .015);
        if (tabelaMi) {
          if (yYasak0 > katH + .3) C.kutu(SIVA, pu - pYari, pu + pYari, katH + .14, yYasak0, wTen, wAra, pal.acik, 7);
          if (pilUst > yYasak1 + .2) C.kutu(SIVA, pu - pYari, pu + pYari, yYasak1, pilUst, wTen, wAra, pal.acik, 7);
        } else {
          const ustV = tip === 3 && !kucukCati ? h + .38 : pilUst;
          C.kutu(SIVA, pu - pYari, pu + pYari, katH + .14, ustV, wTen, wAra, pal.acik, tip === 3 && !kucukCati ? 15 : 7);
        }
      }
    }
  }

  // 3) Üst kat pencere söveleri, denizlikler ve üçgen/yay alınlıklar
  const wDeniz = Math.min(maxW, .175), wAlin = Math.min(maxW, .20), wSove = Math.min(maxW, .115);
  for (let f = 1; f < katSay; f++) {
    const fy = f * katH;
    const ustSinir = f === katSay - 1 ? h - .62 : (f + 1) * katH - .14;
    const soveVar = f === 1 || (f === 2 && katSay >= 5);
    const anaKat = f === 1 || (f === 2 && katSay >= 4);
    for (let i = 0; i < nAks; i++) {
      if (cumba && i === cumba.idx && f >= cumba.basKat && f <= cumba.sonKat) continue;
      const { u: uc, bw } = akslar[i];
      if (ortaYasak(uc, fy + katH * .12, fy + katH * .95)) continue;

      const pYari = bw * (fabrikaMi ? .345 : .245);
      const pv0 = fy + katH * (fabrikaMi ? .15 : sarayMi ? .14 : .20);
      const pv1 = fy + katH * (fabrikaMi ? .85 : sarayMi ? .85 : .82);
      if (pv1 + .16 > ustSinir + .12) continue;

      C.kutu(SIVA, uc - pYari - .11, uc + pYari + .11, pv0 - .10, pv0 - .01, wTen, wDeniz, pal.acik, 15);
      if (soveVar) {
        C.kutu(SIVA, uc - pYari - .08, uc - pYari - .005, pv0 - .01, pv1 + .02, wTen, wSove, pal.acik, 7);
        C.kutu(SIVA, uc + pYari + .005, uc + pYari + .08, pv0 - .01, pv1 + .02, wTen, wSove, pal.acik, 7);
      }

      const gen = (pYari + .11) * 2;
      const bosPay = ustSinir - pv1;
      if (anaKat && bosPay >= .28) {
        let alinTur = 0;
        if (tip === 0) alinTur = f === 1 ? ((i & 1) ? 2 : 1) : 0;
        else if (tip === 1) alinTur = 2;
        else if (tip === 2) alinTur = (f === 1 || i === ortaIdx) ? 1 : 0;
        else if (tip === 3) alinTur = f === 1 ? 2 : 0;
        else alinTur = f === 1 ? 1 : 2;

        if (alinTur === 1) {
          C.kutu(SIVA, uc - gen * .52, uc + gen * .52, pv1 + .01, pv1 + .09, wTen, Math.max(wTen + .02, wAlin - .015), pal.acik, 7);
          C.ucgenAlinlik(SIVA, uc, gen * 1.04, pv1 + .09, Math.min(.34, bosPay - .08), wTen, wAlin, pal.acik, false, false);
        } else if (alinTur === 2) {
          C.yayKemer(SIVA, uc, gen * .48, pv1 + .03, Math.min(.24, bosPay - .12), .11, wTen, wAlin, pal.acik, 3, false);
        } else {
          C.kutu(SIVA, uc - gen * .53, uc + gen * .53, pv1 + .02, pv1 + .14, wTen, wAlin, pal.acik, 15);
        }
      } else {
        C.kutu(SIVA, uc - gen * .52, uc + gen * .52, pv1 + .02, pv1 + .12, wTen, Math.max(wTen + .02, wAlin - .015), pal.acik, 15);
      }
    }
  }

  // 4) Ortada demir korkuluklu balkon ya da cumba
  if (cumba) {
    cumbaCiz(C, SIVA, METAL, CAM, cumba.uc, cumba.gen, katH, cumba.basKat, cumba.sonKat, wTen, Math.min(maxW - .10, .78), pal, cumba.ustBalkon);
  } else if (maxW >= .44 && katSay >= 2 && nAks >= 2) {
    const bKat = tabelaMi ? (katSay >= 3 && 2 * katH - .55 > yYasak1 ? 2 : -1) : 1;
    if (bKat > 0 && bKat < katSay) {
      const ciftAks = nAks >= 4 && L >= 15 && (tohum & 16);
      const uSol = ciftAks ? akslar[ortaIdx - 1].u - akslar[ortaIdx - 1].bw * .38 : akslar[ortaIdx].u - Math.min(1.38, akslar[ortaIdx].bw * .46);
      const uSag = ciftAks ? akslar[ortaIdx].u + akslar[ortaIdx].bw * .38 : akslar[ortaIdx].u + Math.min(1.38, akslar[ortaIdx].bw * .46);
      const bCik = Math.min(maxW, .76);
      if (uSol > .5 && uSag < L - .5) {
        balkonCiz(C, SIVA, METAL, uSol, uSag, bKat * katH + .10, wTen, bCik, pal.acik);
        if (katSay >= 4 && bKat === 1 && ((tohum & 32) || tip === 4)) {
          balkonCiz(C, SIVA, METAL, uSol + .08, uSag - .08, 2 * katH + .10, wTen, bCik * .92, pal.acik);
        }
      }
      if (!tabelaMi && katSay >= 4 && nAks >= 5 && L >= 18 && (tip === 0 || tip === 4)) {
        for (const yanIdx of [1, nAks - 2]) {
          if (Math.abs(yanIdx - ortaIdx) < 2) continue;
          const a = akslar[yanIdx], yw = Math.min(1.15, a.bw * .40);
          balkonCiz(C, SIVA, METAL, a.u - yw, a.u + yw, 2 * katH + .10, wTen, bCik * .84, pal.acik);
        }
      }
    }
  }

  // 5) Çıkıntılı taç korniş ve altında konsollar
  const wFriz = Math.min(maxW, .19), wKonsol = Math.min(maxW, .46), wKornis = Math.min(maxW, .60);
  C.kutu(SIVA, .02, L - .02, h - .60, h - .38, wTen, wFriz, pal.koyu, 15);
  const kAralik = tip === 1 || tip === 4 ? 1.70 : 2.05;
  const kAdet = Math.min(18, Math.max(3, Math.floor((L - .7) / kAralik)));
  for (let i = 0; i <= kAdet; i++) {
    const ku = .35 + (L - .70) * i / kAdet;
    C.kutu(SIVA, ku - .09, ku + .09, h - .52, h - .21, wTen, wKonsol, pal.acik, 23);
  }
  C.kutu(SIVA, 0, L, h - .22, h - .09, wTen, wKornis * .80, pal.acik, 23);
  C.kutu(SIVA, -.04, L + .04, h - .09, h + .07, wTen, wKornis, pal.acik, 31);

  // 6) Mansart çatı üstü süs / alınlık (attika) — alt yüz çatıya gömülü (yuzler=47, z-fighting yok)
  const attSecim = (tohum >>> 8) % 5;
  if (!kucukCati && L >= 7.5 && maxW >= .22 && (attSecim !== 0 || tip === 1 || tip === 3)) {
    const attTip = (tip + attSecim) % 4;
    const orta = L * .5, aw = Math.min(L * .46, Math.max(3.0, L * .30));
    const wAtt = Math.min(maxW - .06, .28);
    if (attTip === 0) {
      C.kutu(SIVA, orta - aw * .5, orta + aw * .5, h, h + .72, -.24, wAtt, pal.ana, 47);
      C.ucgenAlinlik(SIVA, orta, aw + .36, h + .72, Math.min(1.05, aw * .24), -.26, Math.min(maxW, wAtt + .06), pal.acik, true, true);
      for (const su of [.28, L - .28]) C.kutu(SIVA, su - .26, su + .26, h, h + .68, -.22, wAtt, pal.acik, 47);
    } else if (attTip === 1) {
      C.kutu(SIVA, orta - aw * .56, orta + aw * .56, h, h + .62, -.24, wAtt, pal.ana, 47);
      C.kutu(SIVA, orta - aw * .32, orta + aw * .32, h + .62, h + 1.12, -.22, Math.min(maxW, wAtt + .02), pal.ana, 47);
      C.yayKemer(SIVA, orta, aw * .30, h + 1.10, .42, .16, -.24, Math.min(maxW, wAtt + .06), pal.acik, 3, true, true);
      for (const su of [orta - aw * .52, orta + aw * .52]) C.kutu(SIVA, su - .20, su + .20, h + .62, h + .96, -.20, Math.min(maxW, wAtt + .04), pal.acik, 47);
    } else if (attTip === 2) {
      C.kutu(METAL, .35, L - .35, h, h + .85, -.75, -.05, MANSART_RENK, 47);
      C.kutu(METAL, .55, L - .55, h + .85, h + 1.38, -1.05, -.32, MANSART_RENK, 47);
      C.kutu(SIVA, .45, L - .45, h + 1.38, h + 1.50, -1.08, -.26, pal.acik, 47);
      const lukSay = L > 16 ? 3 : L > 10 ? 2 : 1;
      const wLuk = Math.min(maxW - .06, .14);
      for (let i = 0; i < lukSay; i++) {
        const lu = L * (i + 1) / (lukSay + 1);
        C.kutu(SIVA, lu - .52, lu + .52, h, h + 1.05, -.45, wLuk, pal.acik, 47);
        C.kutu(CAM, lu - .32, lu + .32, h + .20, h + .92, wLuk, Math.min(maxW, wLuk + .045), VITRIN_CAM, 1);
        C.ucgenAlinlik(SIVA, lu, 1.18, h + 1.05, .42, -.46, Math.min(maxW, wLuk + .06), pal.acik, true, true);
      }
    } else {
      C.kutu(SIVA, .20, L - .20, h, h + .22, -.20, wAtt * .85, pal.acik, 47);
      C.kutu(SIVA, .18, L - .18, h + .62, h + .76, -.22, wAtt * .95, pal.acik, 63);
      const bAdet = Math.min(14, Math.max(4, Math.floor((L - .6) / 1.45)));
      for (let i = 0; i <= bAdet; i++) {
        const bu = .30 + (L - .60) * i / bAdet;
        C.kutu(SIVA, bu - .14, bu + .14, h + .22, h + .62, -.18, wAtt * .82, pal.ana, 39);
      }
      C.kutu(SIVA, orta - 1.25, orta + 1.25, h + .22, h + 1.18, -.22, Math.min(maxW, wAtt + .04), pal.acik, 47);
    }
  }
}

/* ---------- B) Manufaktura kırmızı tuğla iplikhaneleri, andel's oteli ve AVM ---------- */
const TUGLA_ANA = new THREE.Color(0x933e2b);
const TUGLA_KEMER = new THREE.Color(0xb2563c);
const TUGLA_ACIK = new THREE.Color(0xcfb998);
const CELIK_RENK = new THREE.Color(0x2f3540);
const CELIK_ACIK = new THREE.Color(0x4b5362);
const SACAK_CAM = new THREE.Color(0x6c8ca3);

function fabrikaTuglaRenk(b, tohum) {
  const ana = new THREE.Color(b.renk || TUGLA_ANA);
  const f = .94 + ((tohum % 13) / 100);
  ana.multiplyScalar(f);
  return {
    ana,
    pilaster: ana.clone().multiplyScalar(.88),
    kemer: ana.clone().lerp(TUGLA_KEMER, .55),
    tas: TUGLA_ACIK,
  };
}

function camSacakCiz(C, METAL, CAM, u0, u1, sy, cik, kirisAdet, askiVar) {
  const cerK = .12;
  // Ön, arka ve yan çelik çerçeve kirişleri
  C.kutu(METAL, u0, u1, sy - .08, sy + .09, Math.max(.04, cik - cerK), cik, CELIK_RENK, 63);
  C.kutu(METAL, u0, u1, sy - .08, sy + .09, .02, .15, CELIK_RENK, 31);
  // Bölmeler arası çelik kaburgalar ve aralarında açık cam paneller (z-fighting yok)
  for (let i = 0; i <= kirisAdet; i++) {
    const bu = u0 + (u1 - u0) * i / kirisAdet;
    C.kutu(METAL, bu - .06, bu + .06, sy - .10, sy + .11, .02, cik, CELIK_ACIK, 63);
    if (i < kirisAdet) {
      const nu = u0 + (u1 - u0) * (i + 1) / kirisAdet;
      if (nu - bu > .24 && cik > .34) {
        C.kutu(CAM, bu + .06, nu - .06, sy - .02, sy + .05, .15, cik - cerK, SACAK_CAM, 24);
      }
    }
    if (askiVar && (i === 0 || i === kirisAdet || kirisAdet <= 3)) {
      C.kutu(METAL, bu - .035, bu + .035, sy + .11, sy + .88, cik * .44, cik * .54, CELIK_ACIK, 63);
      C.kutu(METAL, bu - .035, bu + .035, sy + .84, sy + 1.58, .04, cik * .48, CELIK_ACIK, 63);
    }
  }
}

function fabrikaCephe(cephe, b, tohum, yolBosluk, noktaBoslukFn, andelsMi, tabelaMi, SIVA, TUGLA, METAL, CAM) {
  const L = cephe.L, h = b.h;
  const maxGenel = Math.min(.88, Math.max(.06, yolBosluk));
  if (yolBosluk < .06) return;
  const C = cepheBagla(cephe.p0[0], cephe.p0[1], cephe.ux, cephe.uy, cephe.nx, cephe.ny);
  const pal = fabrikaTuglaRenk(b, tohum);

  const katSay = Math.max(1, Math.round(h / 3.5)), katH = h / katSay;
  const akslar = pencereAkslari(cephe, 3.8);

  const yYasak0 = h < 6.3 ? Math.max(1.4, h - 3.2) : 2.65;
  const yYasak1 = h < 6.3 ? h + .20 : 6.25;
  const uYasak0 = Math.min(L * .10, 1.4), uYasak1 = Math.max(L * .90, L - 1.4);
  const yatayFab = (T, u0, u1, v0, v1, w0, w1, renk, yuz = 15) => {
    if (tabelaMi && v1 > yYasak0 && v0 < yYasak1) {
      if (u0 < uYasak0) C.kutu(T, u0, Math.min(u1, uYasak0), v0, v1, w0, w1, renk, yuz);
      if (u1 > uYasak1) C.kutu(T, Math.max(u0, uYasak1), u1, v0, v1, w0, w1, renk, yuz);
    } else {
      C.kutu(T, u0, u1, v0, v1, w0, w1, renk, yuz);
    }
  };

  // andel's (w36894066, ~190 m uzun cepheler): merdiven kuleleri (<=2 m) ve orta giriş saçağı (<=0.9 m)
  const kuleler = [];
  let giris = null;
  if (andelsMi && L > 120) {
    for (const oran of [.15, .37, .63, .85]) {
      const ku = L * oran;
      let minBos = 9.0;
      for (const du of [-3.1, 0, 3.1]) {
        const kx = cephe.p0[0] + cephe.ux * (ku + du), ky = cephe.p0[1] + cephe.uy * (ku + du);
        const yb = noktaBoslukFn(kx, ky, cephe.nx, cephe.ny, cephe.ux, cephe.uy);
        if (yb < minBos) minBos = yb;
      }
      const kuleCik = Math.min(1.84, Math.max(0, minBos - .15));
      if (kuleCik >= .65) kuleler.push({ u0: ku - 3.0, u1: ku + 3.0, uc: ku, cik: kuleCik });
    }
    let gMinBos = 9.0;
    for (const du of [-5.6, 0, 5.6]) {
      const gx = cephe.p0[0] + cephe.ux * (L * .5 + du), gy = cephe.p0[1] + cephe.uy * (L * .5 + du);
      const gb = noktaBoslukFn(gx, gy, cephe.nx, cephe.ny, cephe.ux, cephe.uy);
      if (gb < gMinBos) gMinBos = gb;
    }
    const sacakCik = Math.min(.86, Math.max(0, gMinBos));
    if (sacakCik >= .45) giris = { u0: L * .5 - 5.6, u1: L * .5 + 5.6, uc: L * .5, cik: sacakCik };
  }
  const kuledeMi = u => kuleler.some(k => u > k.u0 - .35 && u < k.u1 + .35);

  // 1) Zemin tuğla baza
  const wBaza = Math.min(maxGenel, .18);
  C.kutu(TUGLA, .02, L - .02, 0, .78, 0, wBaza, pal.pilaster, 15);
  C.kutu(SIVA, .02, L - .02, .78, .92, 0, Math.min(maxGenel, wBaza + .03), pal.tas, 15);

  // 2) Kat silmeleri
  const wSilme = Math.min(maxGenel, .19);
  for (let f = 1; f < katSay; f++) {
    const fy = f * katH;
    yatayFab(TUGLA, .02, L - .02, fy - .15, fy + .04, 0, wSilme, pal.kemer, 15);
    yatayFab(SIVA, .02, L - .02, fy + .04, fy + .15, 0, Math.min(maxGenel, wSilme + .03), pal.tas, 15);
  }

  // 3) Dikey tuğla plasterler (duvar boyunca 5-6 m arayla, pencere aralarına hizalı)
  if (L >= 4.0 && h >= 3.6) {
    const wPil = Math.min(maxGenel, .21), pilUst = h - .56;
    const pilKonum = [];
    if (akslar.length >= 2) {
      pilKonum.push(.32);
      let sonU = .32;
      for (let i = 0; i < akslar.length - 1; i++) {
        const ortaAyak = (akslar[i].u + akslar[i + 1].u) * .5;
        const kalan = (L - .32) - ortaAyak;
        if (ortaAyak - sonU >= 4.8 && kalan >= 3.4) {
          pilKonum.push(ortaAyak);
          sonU = ortaAyak;
        }
      }
      pilKonum.push(L - .32);
    } else {
      const nP = Math.max(1, Math.round(L / 5.5));
      for (let i = 0; i <= nP; i++) pilKonum.push(.30 + (L - .60) * i / nP);
    }

    for (const pu of pilKonum) {
      if (kuledeMi(pu)) continue;
      if (giris && pu > giris.u0 + .4 && pu < giris.u1 - .4) continue;
      const yari = .27;
      const u0 = Math.max(.02, pu - yari), u1 = Math.min(L - .02, pu + yari);
      if (u1 - u0 < .18 || pilUst < 1.2) continue;
      C.kutu(TUGLA, u0 - .04, u1 + .04, 0, .92, 0, Math.min(maxGenel, wPil + .04), pal.pilaster, 15);
      if (tabelaMi && pu > uYasak0 && pu < uYasak1) {
        if (yYasak0 > .98) C.kutu(TUGLA, u0, u1, .92, Math.min(pilUst, yYasak0), 0, wPil, pal.pilaster, 7);
        if (pilUst > yYasak1 + .22) {
          C.kutu(TUGLA, u0, u1, yYasak1, pilUst, 0, wPil, pal.pilaster, 7);
          C.kutu(SIVA, u0 - .04, u1 + .04, pilUst - .18, pilUst, 0, Math.min(maxGenel, wPil + .05), pal.tas, 15);
        }
      } else {
        C.kutu(TUGLA, u0, u1, .92, pilUst, 0, wPil, pal.pilaster, 7);
        C.kutu(SIVA, u0 - .04, u1 + .04, pilUst - .18, pilUst, 0, Math.min(maxGenel, wPil + .05), pal.tas, 15);
      }
    }
  }

  // 4) Üstte dişli tuğla korniş
  if (h >= 3.6 && !(tabelaMi && h < 6.3)) {
    const wAlt = Math.min(maxGenel, .19), wDis = Math.min(maxGenel, .29), wUst = Math.min(maxGenel, .38);
    C.kutu(TUGLA, .01, L - .01, h - .62, h - .46, 0, wAlt, pal.pilaster, 15);
    if (L >= 2.4) {
      const disAdet = Math.max(2, Math.floor((L - .4) / 1.35));
      for (let i = 0; i <= disAdet; i++) {
        const du = .22 + (L - .44) * i / disAdet;
        if (kuledeMi(du)) continue;
        C.kutu(SIVA, du - .18, du + .18, h - .46, h - .22, 0, wDis, (i & 1) ? pal.tas : pal.kemer, 7);
      }
    }
    C.kutu(TUGLA, 0, L, h - .22, h - .06, 0, wUst, pal.pilaster, 23);
    C.kutu(SIVA, -.02, L + .02, h - .06, h + .08, 0, Math.min(maxGenel, wUst + .04), pal.tas, 31);
    if (L >= 6) C.kutu(TUGLA, .04, L - .04, h + .08, h + .32, -.20, Math.min(maxGenel, .16), pal.ana, 47);
  }

  // 5) w36894066 (andel's Hotel) özel: yüksek basık kemerli pencere çerçeveleri, merdiven kuleleri ve orta giriş saçağı
  if (!andelsMi) return;

  const wCer = Math.min(maxGenel, .13), wDen = Math.min(maxGenel, .15);
  for (let f = 0; f < katSay; f++) {
    const fy = f * katH;
    for (const { u: uc, bw } of akslar) {
      if (kuledeMi(uc)) continue;
      if (f === 0 && giris && uc > giris.u0 - .4 && uc < giris.u1 + .4) continue;
      const rx = bw * .345;
      const pv0 = Math.max(.94, fy + katH * .15);
      const kemV = fy + katH * .60;
      const kemRy = katH * .245;
      if (kemV + kemRy + .22 > h - .58) continue;
      C.kutu(SIVA, uc - rx - .12, uc + rx + .12, pv0 - .10, pv0 - .01, 0, wDen, pal.tas, 15);
      C.kutu(TUGLA, uc - rx - .11, uc - rx, pv0 - .01, kemV + .02, 0, wCer, pal.kemer, 7);
      C.kutu(TUGLA, uc + rx, uc + rx + .11, pv0 - .01, kemV + .02, 0, wCer, pal.kemer, 7);
      C.yayKemer(TUGLA, uc, rx, kemV, kemRy, .14, 0, Math.min(maxGenel, wCer + .015), pal.kemer, 3, false);
    }
  }

  // Merdiven kuleleri / risalitler ve tepelerinde mazgallı küçük parapet
  for (const k of kuleler) {
    const kh = h + 2.35, kc = k.cik, kw = k.u1 - k.u0;
    C.kutu(TUGLA, k.u0, k.u1, 0, kh, 0, kc, pal.ana, 31);
    C.kutu(TUGLA, k.u0 - .14, k.u1 + .14, 0, 1.15, 0, Math.min(2, kc + .10), pal.pilaster, 31);
    C.kutu(TUGLA, k.u0 - .08, k.u0 + .56, 1.15, kh - .35, .02, Math.min(2, kc + .08), pal.pilaster, 31);
    C.kutu(TUGLA, k.u1 - .56, k.u1 + .08, 1.15, kh - .35, .02, Math.min(2, kc + .08), pal.pilaster, 31);

    for (let f = 1; f <= katSay; f++) {
      const fy = f * katH;
      C.kutu(SIVA, k.u0 - .10, k.u1 + .10, fy - .08, fy + .08, 0, Math.min(2, kc + .09), pal.tas, 31);
    }
    for (let f = 0; f < katSay; f++) {
      const fy = f * katH + (f === 0 ? .55 : .25);
      for (const du of [-.92, .92]) {
        const pu = k.uc + du;
        C.kutu(METAL, pu - .36, pu + .36, fy + .35, fy + 2.05, kc, kc + .025, CELIK_RENK, 31);
        C.kutu(CAM, pu - .28, pu + .28, fy + .42, fy + 1.98, kc + .025, kc + .065, VITRIN_CAM, 1);
        C.yayKemer(SIVA, pu, .36, fy + 2.02, .22, .12, kc, Math.min(2, kc + .09), pal.tas, 3, false);
        C.kutu(SIVA, pu - .42, pu + .42, fy + .24, fy + .35, kc, Math.min(2, kc + .09), pal.tas, 31);
      }
    }
    C.kutu(SIVA, k.u0 - .14, k.u1 + .14, kh - .32, kh - .14, -.12, Math.min(2, kc + .14), pal.tas, 63);
    C.kutu(TUGLA, k.u0 - .08, k.u1 + .08, kh - .14, kh + .22, -.12, Math.min(2, kc + .08), pal.pilaster, 47);
    const mazgalSay = 5, mGen = .66;
    for (let m = 0; m < mazgalSay; m++) {
      const mu = k.u0 + mGen * .5 + (kw - mGen) * m / (mazgalSay - 1);
      C.kutu(TUGLA, mu - mGen * .5, mu + mGen * .5, kh + .22, kh + .88, Math.max(.05, kc - .38), Math.min(2, kc + .06), pal.pilaster, 47);
      C.kutu(SIVA, mu - mGen * .54, mu + mGen * .54, kh + .88, kh + .98, Math.max(.03, kc - .41), Math.min(2, kc + .09), pal.tas, 63);
    }
    for (const yanU of [k.u0, k.u1 - .40]) {
      for (const mw of [.22, kc * .58]) {
        if (mw + .42 < kc - .15) {
          C.kutu(TUGLA, yanU, yanU + .40, kh + .22, kh + .82, mw, mw + .46, pal.pilaster, 47);
          C.kutu(SIVA, yanU - .03, yanU + .43, kh + .82, kh + .92, mw - .03, mw + .49, pal.tas, 63);
        }
      }
    }
  }

  // Ortada giriş saçağı
  if (giris) {
    const { u0, u1, cik } = giris;
    const sy = 3.65;
    C.kutu(METAL, u0 + .8, u1 - .8, 0, sy - .08, 0, .18, CELIK_RENK, 31);
    C.kutu(CAM, u0 + 1.05, u1 - 1.05, .12, sy - .24, .18, .225, SACAK_CAM, 1);
    for (let i = 0; i <= 4; i++) {
      const mu = u0 + 1.05 + (u1 - u0 - 2.10) * i / 4;
      C.kutu(METAL, mu - .06, mu + .06, 0, sy - .08, .225, .285, CELIK_RENK, 31);
    }
    camSacakCiz(C, METAL, CAM, u0, u1, sy, cik, 4, true);
  }
}

function avmCephe(cephe, b, yolBosluk, tabelaAraliklar, METAL, CAM) {
  const L = cephe.L, h = b.h;
  const maxCik = Math.min(.88, Math.max(.08, yolBosluk));
  if (yolBosluk < .08 || L < 5.5) return;
  const C = cepheBagla(cephe.p0[0], cephe.p0[1], cephe.ux, cephe.uy, cephe.nx, cephe.ny);

  // İnce çelik kolonlar
  const wKol = Math.min(maxCik, .24);
  const nKol = Math.max(1, Math.round(L / 6.5));
  for (let i = 0; i <= nKol; i++) {
    const ku = .22 + (L - .44) * i / nKol;
    const tabelada = tabelaAraliklar.some(([a, z]) => ku > a && ku < z);
    if (tabelada) {
      C.kutu(METAL, ku - .11, ku + .11, 0, 2.62, 0, wKol, CELIK_RENK, 7);
      if (h > 6.35) C.kutu(METAL, ku - .11, ku + .11, 6.30, h - .20, 0, wKol, CELIK_RENK, 7);
    } else {
      C.kutu(METAL, ku - .11, ku + .11, 0, h - .20, 0, wKol, CELIK_RENK, 7);
      C.kutu(METAL, ku - .16, ku + .16, 0, .38, 0, Math.min(maxCik, wKol + .05), CELIK_ACIK, 15);
    }
  }

  // Üst ince çelik saçak
  const ustSacak = Math.min(maxCik, .56);
  C.kutu(METAL, 0, L, h - .20, h + .04, 0, ustSacak, CELIK_RENK, 63);
  C.kutu(METAL, .04, L - .04, h - .32, h - .20, 0, Math.min(maxCik, .26), CELIK_ACIK, 31);

  // Alt giriş/yürüyüş saçağı (2.56 m: 3-6 m tabela bandının altında)
  if (L >= 12 && maxCik >= .40) {
    const altSacak = Math.min(maxCik, .84), sy = 2.56;
    const s0 = Math.min(1.4, L * .06), s1 = L - s0;
    const nKiris = Math.max(2, Math.min(16, Math.round((s1 - s0) / 6.5)));
    camSacakCiz(C, METAL, CAM, s0, s1, sy, altSacak, nKiris, false);
  }
}

/* ---------- Ana kurulum ---------- */
export function mimariKur(o) {
  const t0 = performance.now();
  if (o.mimari) {
    o.sahne.remove(o.mimari);
    o.mimari.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
    o.mimari = null;
  }

  const piotrParcalar = [];
  let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
  const aracYolIz = new Map();
  const yanYolIz = new Map();
  const binaIz = new Map();
  const binalarMap = new Map();

  for (const z of o.veri) {
    for (const b of z.binalar) {
      binalarMap.set(b.id, b);
      if (b.tur === 'roof' || b.h < 5.5) continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of b.p) {
        if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
        if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1];
      }
      izgaraEkle(binaIz, x0, y0, x1, y1, b);
    }
    for (const yl of z.yollar) {
      const tur = yl.tur.replace('_link', '');
      const ad = yl.ad ? yl.ad.trim() : '';
      const piotrMu = ad && PIOTR_AD.test(ad);
      const aracMi = ARAC_YOL.test(tur);
      const koseMi = !piotrMu && KOSE_YOL.test(tur) && ad;
      const yariGen = (YOL_GEN[tur] || 4) * .5;

      for (let i = 1; i < yl.p.length; i++) {
        const a = yl.p[i - 1], b = yl.p[i];
        const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]);
        const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
        if (piotrMu) {
          piotrParcalar.push([a, b]);
          if (x0 < pMinX) pMinX = x0; if (x1 > pMaxX) pMaxX = x1;
          if (y0 < pMinY) pMinY = y0; if (y1 > pMaxY) pMaxY = y1;
        }
        if (aracMi) izgaraEkle(aracYolIz, x0 - yariGen - 3, y0 - yariGen - 3, x1 + yariGen + 3, y1 + yariGen + 3, [a, b, yariGen, tur]);
        if (koseMi) izgaraEkle(yanYolIz, x0 - 24, y0 - 24, x1 + 24, y1 + 24, [a, b]);
      }
    }
  }

  // Mural binaları ve duvarlarını atla (muraller.json)
  const murList = o.muraller || MURALLER || [];
  const muralBinalar = new Set();
  const muralNoktalar = [];
  for (const m of murList) {
    if (m.bina) muralBinalar.add(m.bina);
    if (m.p) muralNoktalar.push(m.p);
  }

  // Tabela binalarını belirle (tabela.js ile aynı eşleşme)
  const tabelaBinalar = new Set();
  const tabelaNoktalar = new Map();
  const tabEkle = (id, p) => {
    tabelaBinalar.add(id);
    if (!p) return;
    let arr = tabelaNoktalar.get(id);
    if (!arr) tabelaNoktalar.set(id, arr = []);
    arr.push(p);
  };
  for (const y of (o.dizin?.ozel || [])) {
    if (y.bina) tabEkle(y.bina, y.p);
  }
  const tumBinalar = [...binalarMap.values()];
  for (const z of o.veri) {
    for (const m of (z.mekanlar || [])) {
      if (!MARKA_RE.test(m.ad || '')) continue;
      let en = null;
      for (const b of tumBinalar) {
        const d = Math.abs(b.p[0][0] - m.p[0]) + Math.abs(b.p[0][1] - m.p[1]);
        if (d > 220) continue;
        const w = duvar(b, m.p);
        if (w && (!en || w.d < en.d)) en = { d: w.d, b };
      }
      if (en) tabEkle(en.b.id, m.p);
    }
  }

  function muralYakin(cephe) {
    for (const mp of muralNoktalar) {
      if (Math.abs(mp[0] - cephe.mx) > 30 || Math.abs(mp[1] - cephe.my) > 30) continue;
      const [d] = parcaNokta(mp[0], mp[1], cephe.p0, cephe.p1);
      if (d < 4.5) return true;
    }
    return false;
  }

  function baskaBinada(x, y, kendi) {
    const arr = binaIz.get(Math.floor(x / IZGARA) + ',' + Math.floor(y / IZGARA));
    if (!arr) return false;
    for (const q of arr) {
      if (q === kendi) continue;
      if (icinde(x, y, q.p) && !q.delik?.some(d => icinde(x, y, d))) return true;
    }
    return false;
  }

  function noktaAracBosluk(px, py, nx, ny, ux, uy) {
    let en = 9.0;
    const arr = aracYolIz.get(Math.floor(px / IZGARA) + ',' + Math.floor(py / IZGARA));
    if (!arr) return en;
    for (const [a, b, yg, tur] of arr) {
      // Kamienica avlu kapısından içeri dik giren service geçitleri cephe boyunca çıkıntıyı sıfırlamasın
      if (tur === 'service') {
        const rdx = b[0] - a[0], rdy = b[1] - a[1], rl = Math.hypot(rdx, rdy) || 1;
        if (Math.abs(rdx * ux + rdy * uy) / rl < .42) continue;
      }
      const [d, qx, qy] = parcaNokta(px, py, a, b);
      if ((qx - px) * nx + (qy - py) * ny < -.2) continue;
      const bos = d - yg - .25;
      if (bos < en) en = bos;
    }
    return en;
  }

  function aracBoslukHesapla(cephe) {
    let en = 9.0;
    for (const t of [.2, .5, .8]) {
      const px = cephe.p0[0] + (cephe.p1[0] - cephe.p0[0]) * t;
      const py = cephe.p0[1] + (cephe.p1[1] - cephe.p0[1]) * t;
      const b = noktaAracBosluk(px, py, cephe.nx, cephe.ny, cephe.ux, cephe.uy);
      if (b < en) en = b;
    }
    return en;
  }

  function piotrkowskaBakarMi(cephe) {
    let enD = Infinity, enQx = 0, enQy = 0, enPx = cephe.mx, enPy = cephe.my;
    for (const t of [.25, .5, .75]) {
      const px = cephe.p0[0] + (cephe.p1[0] - cephe.p0[0]) * t;
      const py = cephe.p0[1] + (cephe.p1[1] - cephe.p0[1]) * t;
      for (const [a, b] of piotrParcalar) {
        const [d, qx, qy] = parcaNokta(px, py, a, b);
        if (d < enD) { enD = d; enQx = qx; enQy = qy; enPx = px; enPy = py; }
      }
    }
    if (enD > 22) return false;
    // Orta nokta da 23 m'den uzaklaşmasın (yan sokağa uzanan derin kanatları ele)
    let ortaD = Infinity;
    for (const [a, b] of piotrParcalar) {
      const [d] = parcaNokta(cephe.mx, cephe.my, a, b);
      if (d < ortaD) ortaD = d;
    }
    if (ortaD > 23) return false;
    const vx = enQx - enPx, vy = enQy - enPy, vl = Math.hypot(vx, vy) || 1;
    return (vx * cephe.nx + vy * cephe.ny) / vl > .52;
  }

  function yanSokagaBakarMi(cephe) {
    const arr = yanYolIz.get(Math.floor(cephe.mx / IZGARA) + ',' + Math.floor(cephe.my / IZGARA));
    if (!arr) return false;
    let enD = Infinity, enQx = 0, enQy = 0;
    for (const [a, b] of arr) {
      const [d, qx, qy] = parcaNokta(cephe.mx, cephe.my, a, b);
      if (d < enD) { enD = d; enQx = qx; enQy = qy; }
    }
    if (enD > 22) return false;
    const vx = enQx - cephe.mx, vy = enQy - cephe.my, vl = Math.hypot(vx, vy) || 1;
    return (vx * cephe.nx + vy * cephe.ny) / vl > .38;
  }

  const SIVA = yeniTorba();
  const TUGLA = yeniTorba();
  const METAL = yeniTorba();
  const CAM = yeniTorba();

  const islenenIdler = new Set();

  for (const z of o.veri) {
    const manufakturaBolge = z.id === 'manufaktura';
    for (const b of z.binalar) {
      if (b.tur === 'roof' || muralBinalar.has(b.id)) continue;

      // B1) Manufaktura AVM (w174638513): yalnız ince çelik kolon ve saçak
      if (manufakturaBolge && b.id === 'w174638513') {
        const cepheler = cephelerCikar(b);
        const tDuvarlar = (tabelaNoktalar.get(b.id) || []).map(tp => duvar(b, tp) || duvar(b, tp, 1.5)).filter(Boolean);
        let eklendi = false;
        for (const cp of cepheler) {
          if (cp.L < 5.5 || muralYakin(cp) || baskaBinada(cp.mx + cp.nx * 1.6, cp.my + cp.ny * 1.6, b)) continue;
          const araliklar = [];
          for (const td of tDuvarlar) {
            const tx = td.a[0] + td.dx * td.t, ty = td.a[1] + td.dy * td.t;
            const [d] = parcaNokta(tx, ty, cp.p0, cp.p1);
            if (d < 1.5) {
              const tu = (tx - cp.p0[0]) * cp.ux + (ty - cp.p0[1]) * cp.uy;
              araliklar.push([Math.max(0, tu - 7.2), Math.min(cp.L, tu + 7.2)]);
            }
          }
          const once = METAL.ucgen;
          avmCephe(cp, b, aracBoslukHesapla(cp), araliklar, METAL, CAM);
          if (METAL.ucgen > once) eklendi = true;
        }
        if (eklendi) islenenIdler.add(b.id);
        continue;
      }

      // B2) Manufaktura fabrika binaları (w36894066 andel's oteli özel)
      if (manufakturaBolge && b.stil === 'fabrika') {
        const cepheler = cephelerCikar(b);
        const tohum = kar(b.id);
        const andelsMi = b.id === 'w36894066';
        const tabelaMi = tabelaBinalar.has(b.id);
        let eklendi = false;
        for (const cp of cepheler) {
          if (cp.L < 2.2 || muralYakin(cp) || baskaBinada(cp.mx + cp.nx * 1.4, cp.my + cp.ny * 1.4, b)) continue;
          const once = TUGLA.ucgen + SIVA.ucgen;
          fabrikaCephe(cp, b, tohum, aracBoslukHesapla(cp), noktaAracBosluk, andelsMi, tabelaMi, SIVA, TUGLA, METAL, CAM);
          if (TUGLA.ucgen + SIVA.ucgen > once) eklendi = true;
        }
        if (eklendi) islenenIdler.add(b.id);
        continue;
      }

      // A) Piotrkowska kamienica'ları: h 7-25 m; stil 'cam','blok','ozel' hariç; Piotrkowska'ya <=22 m, yola bakan ve >=6 m dış duvarlar
      if (!piotrParcalar.length) continue;
      if (b.h < 7 || b.h > 25) continue;
      if (b.stil === 'cam' || b.stil === 'blok' || b.stil === 'ozel') continue;
      const p0x = b.p[0][0], p0y = b.p[0][1];
      if (p0x < pMinX - 110 || p0x > pMaxX + 110 || p0y < pMinY - 110 || p0y > pMaxY + 110) continue;

      const cepheler = cephelerCikar(b);
      if (!cepheler.length) continue;

      const piotrCepheler = [];
      const yanCepheler = [];
      for (const cp of cepheler) {
        if (cp.L < 6) continue;
        if (muralYakin(cp) || baskaBinada(cp.mx + cp.nx * 1.8, cp.my + cp.ny * 1.8, b)) continue;
        if (piotrkowskaBakarMi(cp)) piotrCepheler.push(cp);
        else if (yanSokagaBakarMi(cp)) yanCepheler.push(cp);
      }
      if (!piotrCepheler.length) continue;

      const tohum = kar(b.id);
      const tabelaMi = tabelaBinalar.has(b.id);
      const kucukCati = !b.delik?.length && !b.stil && b.p.length === 4 && Math.abs(alan(b.p)) < 250;
      let eklendi = false;

      for (const cp of piotrCepheler) {
        const once = SIVA.ucgen;
        piotrkowskaCephe(cp, b, tohum, aracBoslukHesapla(cp), tabelaMi, kucukCati, SIVA, METAL, CAM);
        if (SIVA.ucgen > once) eklendi = true;
      }

      // Köşe binada küçük kubbe
      if (eklendi && !kucukCati && b.h >= 10 && ((tohum % 3) !== 1 || b.stil === 'saray')) {
        let koseNokta = null, iYonX = 0, iYonY = 0, minKenar = 12;
        const anaCp = piotrCepheler[0];
        const adaylar = [...piotrCepheler.slice(1), ...yanCepheler];
        for (const yCp of adaylar) {
          const skaler = anaCp.nx * yCp.nx + anaCp.ny * yCp.ny;
          if (skaler > .86 || skaler < -.45) continue;
          const ciftler = [
            [anaCp.p0, yCp.p1], [anaCp.p1, yCp.p0],
            [anaCp.p0, yCp.p0], [anaCp.p1, yCp.p1],
          ];
          for (const [q1, q2] of ciftler) {
            if (Math.hypot(q1[0] - q2[0], q1[1] - q2[1]) < 6.5) {
              koseNokta = [(q1[0] + q2[0]) * .5, (q1[1] + q2[1]) * .5];
              iYonX = -(anaCp.nx + yCp.nx);
              iYonY = -(anaCp.ny + yCp.ny);
              minKenar = Math.min(anaCp.L, yCp.L);
              break;
            }
          }
          if (koseNokta) break;
        }
        if (koseNokta) {
          const il = Math.hypot(iYonX, iYonY) || 1;
          iYonX /= il; iYonY /= il;
          const r = THREE.MathUtils.clamp(minKenar * .14, 1.45, 2.25);
          let sec = null;
          for (const carpan of [1.25, 1.5, 1.8, 1.0]) {
            const tx = koseNokta[0] + iYonX * r * carpan;
            const ty = koseNokta[1] + iYonY * r * carpan;
            if (!icinde(tx, ty, b.p) || b.delik?.some(d => icinde(tx, ty, d))) continue;
            let kenarEn = Infinity;
            for (let i = 0; i < b.p.length; i++) {
              const [kd] = parcaNokta(tx, ty, b.p[i], b.p[(i + 1) % b.p.length]);
              if (kd < kenarEn) kenarEn = kd;
            }
            if (kenarEn >= r * .72) { sec = [tx, ty]; break; }
          }
          if (sec) {
            const pal = kamienicaRenkleri(b, tohum);
            const kRenk = KUBBE_BAKIR[tohum % KUBBE_BAKIR.length];
            koseKubbesiCiz(SIVA, METAL, sec[0], sec[1], b.h, r, pal.acik, kRenk);
          }
        }
      }

      if (eklendi) islenenIdler.add(b.id);
    }
  }

  // Malzeme başına TEK mesh (toplam en çok 4 çizim çağrısı, hepsi vertexColors: true)
  const g = new THREE.Group();
  g.name = 'mimari';

  const sivaMesh = torbaMesh(SIVA, new THREE.MeshLambertMaterial({ vertexColors: true }), true);
  const tuglaMesh = torbaMesh(TUGLA, new THREE.MeshLambertMaterial({ vertexColors: true }), true);
  const metalMesh = torbaMesh(METAL, new THREE.MeshLambertMaterial({ vertexColors: true }), true);
  const camMesh = torbaMesh(CAM, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .60 }), false);

  for (const [m, ad] of [[sivaMesh, 'siva'], [tuglaMesh, 'tugla'], [metalMesh, 'metal'], [camMesh, 'cam']]) {
    if (m) { m.name = ad; g.add(m); }
  }

  const ucgen = SIVA.ucgen + TUGLA.ucgen + METAL.ucgen + CAM.ucgen;
  const ms = Math.round((performance.now() - t0) * 10) / 10;
  g.userData.say = { bina: islenenIdler.size, ucgen, ms };

  o.sahne.add(g);
  o.mimari = g;
  o.ciz?.();
  return g;
}
