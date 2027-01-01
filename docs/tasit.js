// Taşıtlar: Polonya klasikleri, yeni arabalar, tramvayın dışı ve park yerleri. Yakındaki ayrıntılı, uzaktaki sade modelle çizilir.
import * as THREE from 'three';
import { MODEL, polonyaArabasi, FAR, STOP, SINYAL, RENKLER } from './polonya-arabalar.js';
import { HAFIF, U, mat } from './malzeme.js';
import { yolTur, yolGen } from './yollar.js';
import { arabaKutu } from './carpisma.js';
const V3 = THREE.Vector3; export const OLCEK = 1.25;

/* ---------- tek malzeme: yuz = (pürüz, metal, ışık türü, boya). Boya rengi her arabada ayrı ---------- */
const kesZ = { value: new THREE.Vector2(9, 9) };   // içeriden bakarken ön camın gerisi çizilmez, gerçek kaput kalır
function tasitMat(isik, kes) {
  const m = mat({ vertexColors: true, side: THREE.DoubleSide }), eski = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    eski(s); s.uniforms.gece = U.gece; s.uniforms.kesZ = kesZ;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 yuz; varying vec3 vYuz; varying vec2 vOnZ;').replace('#include <color_vertex>', '#include <color_vertex>\nvOnZ=position.zy;\nvColor.rgb=color;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=mix(vec3(1.),instanceColor.rgb,yuz.w);\n#endif\nvYuz=yuz.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gece; uniform vec2 kesZ; varying vec3 vYuz; varying vec2 vOnZ;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (kes ? '\nif(vOnZ.x<kesZ.x||vOnZ.y>kesZ.y) discard;' : '')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vYuz.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vYuz.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float t=floor(vYuz.z*4.+.5); totalEmissiveRadiance+=t<.5?vec3(0.):t<1.5?vec3(1.,.9,.72)*(.4+4.5*gece)*${isik}.:t<2.5?vec3(1.,.05,.02)*(.1+1.5*gece)*${isik}.:t<3.5?vec3(1.,.74,.44)*.13*gece:vec3(1.,.55,.08)*1.1; }`);
  };
  m.customProgramCacheKey = () => 'tasit' + isik + (kes ? 'k' : ''); return m;
}
const parkM = tasitMat(0), surusM = tasitMat(1), icM = tasitMat(1, true);
// Bir grubun bütün parçalarını tek geometriye indirir; plakalar resimli olduğu için ayrı kalır
function topla(G) {
  const L = [], pl = []; G.updateMatrixWorld(true); G.traverse(m => { if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); (m.material.map ? pl : L).push([g, m.material]); });
  const n = L.reduce((t, [g]) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint8Array(n * 3), Y = new Uint8Array(n * 4); let i = 0;
  for (const [g, m] of L) { const k = g.attributes.position.count, boya = m.clearcoat === .9, c = boya ? { r: 1, g: 1, b: 1 } : m.color, isi = m.userData.isi ?? (m === FAR || m.emissive?.getHex() === 0xfff1d6 ? 1 : m === STOP || m.emissive?.getHex() === 0xff1508 ? 2 : 0), y = [Math.round((boya ? .3 : m.roughness) * 255), Math.round((boya ? .1 : m.metalness) * 255), Math.round(isi / 4 * 255), boya ? 255 : 0]; P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); for (let v = i; v < i + k; v++) { C[v * 3] = c.r * 255; C[v * 3 + 1] = c.g * 255; C[v * 3 + 2] = c.b * 255; Y.set(y, v * 4); } i += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('yuz', new THREE.BufferAttribute(Y, 4, true));
  let plaka = null; if (pl.length) { const p = [], u = []; for (const [q] of pl) { p.push(...q.attributes.position.array); u.push(...q.attributes.uv.array); } const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); a.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); a.computeVertexNormals(); plaka = [a, mat({ map: pl[0][1].map, roughness: .5 })]; }
  return { g, plaka };
}

/* ---------- yeni araba: kesit boyunca örülen gövde ---------- */
const ege = (T, z) => { for (let i = 1; i < T.length; i++) if (z <= T[i][0]) { let t = (z - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); t = t * t * (3 - 2 * t); return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * t; } return T.at(-1)[1]; };
function orgu(nz, ns, f) { const pos = [], idx = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= ns; j++) pos.push(...f(i / nz, j / ns)); for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) { const a = i * (ns + 1) + j, b = a + ns + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const camM = new THREE.MeshPhysicalMaterial({ color: 0x0a0d10, roughness: .04, metalness: 0, clearcoat: 1, side: THREE.DoubleSide }), lastik = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .9, side: THREE.DoubleSide }), jant = new THREE.MeshStandardMaterial({ color: 0xa9adb2, metalness: 1, roughness: .3 }), siyahM = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .6, side: THREE.DoubleSide });
const onL = new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: .08, metalness: .3, emissive: 0xfff1d6, emissiveIntensity: 0 }), arL = new THREE.MeshStandardMaterial({ color: 0x8a0d0d, roughness: .15, emissive: 0xff1508, emissiveIntensity: 0 });
function yeniAraba(renk, suv = 0) { const G = new THREE.Group(), boya = new THREE.MeshPhysicalMaterial({ color: renk, metalness: .35, roughness: .34, clearcoat: .9, clearcoatRoughness: .05, side: THREE.DoubleSide }), U = 2.16, ek = suv ? .14 : 0;
  const ust = z => ege([[-U, .78 + ek], [-1.95, .96 + ek], [-1.2, .99 + ek], [.75, .95 + ek], [1.5, .84 + ek], [2.0, .68 + ek], [U, .55]], z), alt = z => ege([[-U, .42], [-1.9, .24], [1.9, .22], [U, .36]], z), en = z => .895 * Math.pow(1 - Math.pow(Math.abs(z / (U + .045)), 7), .32) * (1 - .03 * z / U);
  G.add(new THREE.Mesh(orgu(44, 16, (a, b) => { const kp = a === 0 || a === 1 ? 0 : 1, a2 = Math.max(.008, Math.min(.992, a * .2 + .8 * (.5 - .5 * Math.cos(a * Math.PI)))), z = (a2 * 2 - 1) * U * (kp ? 1 : 1.002), t = b * Math.PI, ym = (alt(z) + ust(z)) / 2, W = en(z) * kp, y0 = kp ? alt(z) : ym, y1 = kp ? ust(z) : ym, c = Math.cos(t), s = Math.sin(t), X = Math.sign(c) * Math.pow(Math.abs(c), .22) * W, yy = Math.pow(s, .5); const omuz = 1 - .055 * Math.pow(yy, 3); let y = y0 + (y1 - y0) * yy; if (yy > .55 && yy < .63) return [X * omuz * .99, y, z]; return [X * omuz * (1 - .04 * (1 - yy) ** 2), y, z]; }), boya)); G.add(new THREE.Mesh(orgu(2, 2, (a, b) => [(b * 2 - 1) * .8, .25, (a * 2 - 1) * 2]), siyahM));
  const kab = (a, b, sh) => { const arka = suv ? -2.0 : -1.72, z0 = arka + a * (1.18 - arka), cz = z0; const h = ege(suv ? [[-2.0, 0], [-1.8, .50], [-1.2, .59], [.1, .58], [1.18, 0]] : [[-1.72, 0], [-1.05, .44], [-.5, .53], [.15, .52], [1.18, 0]], cz), t = b * Math.PI, c = Math.cos(t), s = Math.pow(Math.sin(t), .55), W = .80 - .20 * s * Math.min(1, h / .5), taban = ust(cz) - .05; return [Math.sign(c) * Math.pow(Math.abs(c), .25) * (W + sh), taban + (h + .05) * s + sh, cz]; };
  G.add(new THREE.Mesh(orgu(22, 14, (a, b) => kab(a, b, 0)), camM));
  const serit = (a0, a1, b0, b1) => G.add(new THREE.Mesh(orgu(8, 4, (a, b) => kab(a0 + (a1 - a0) * a, b0 + (b1 - b0) * b, .008)), boya)); serit(suv ? .09 : .25, .64, .21, .79); for (const [p, q] of [[.235, .30], [.51, .545], [.66, .70]]) for (const [u, v] of [[0.02, .24], [.76, .98]]) serit(suv ? p - .12 : p, suv ? q - .1 : q, u, v); for (const [u, v] of [[.16, .215], [.785, .84]]) serit(.62, .985, u, v);
  for (const s of [-1, 1]) { for (const z of [-1.3, 1.34]) { const x = s * .80, ya = .33 + ek * .2; const kem = new THREE.Mesh(new THREE.CylinderGeometry(.395, .395, .22, 16).rotateZ(Math.PI / 2), siyahM); kem.position.set(s * .792, ya + .02, z); const t = new THREE.Mesh(new THREE.TorusGeometry(.245, .085, 6, 18).rotateY(Math.PI / 2), lastik); t.position.set(s * .80, ya, z); t.scale.x = 1.1; const j = new THREE.Mesh(new THREE.CylinderGeometry(.205, .205, .03, 14).rotateZ(Math.PI / 2), siyahM); j.position.set(s * .875, ya, z); G.add(kem, t, j); for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(.03, .40, .055), jant); k.position.set(s * .893, ya, z); k.rotation.x = i * Math.PI / 5; G.add(k); } const hl = new THREE.Mesh(new THREE.TorusGeometry(.205, .016, 4, 16).rotateY(Math.PI / 2), jant); hl.position.set(s * .893, ya, z); G.add(hl); }
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), onL); f.scale.set(.19, .055, .07); f.position.set(s * .63, .665 + ek, 2.045); f.rotation.y = s * .42; const r = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), arL); r.scale.set(.17, .065, .045); r.position.set(s * .64, .83 + ek, -2.085); r.rotation.y = -s * .35; const ay = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), boya); ay.scale.set(.10, .065, .055); ay.position.set(s * .97, 1.02 + ek, .70); G.add(f, r, ay); for (const z of [.72, -.28, -1.05]) { const d = new THREE.Mesh(new THREE.BoxGeometry(.012, .50, .010), siyahM); d.position.set(s * .875, .68 + ek * .6, z); G.add(d); } }
  const iz = new THREE.Mesh(new THREE.BoxGeometry(.86, .13, .05), siyahM); iz.position.set(0, .50, 2.155); const pl = new THREE.Mesh(new THREE.BoxGeometry(.52, .11, .02), new THREE.MeshStandardMaterial({ color: 0xeeeeea })); pl.position.set(0, .42, 2.19); const pa = pl.clone(); pa.position.set(0, .62, -2.165); G.add(iz, pl, pa); G.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return G; }

/* ---------- uzak model: yan görünüşten sade gövde ---------- */
const bMat = new THREE.MeshPhysicalMaterial({ clearcoat: .9 }), cMat = new THREE.MeshStandardMaterial({ color: 0x0c1013, roughness: .08 }), lMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .9 });
const YENI = { W: .89, r: .33, teker: [1.34, -1.30], kemer: .93, govde: [[2.0, .24], [2.16, .42], [2.14, .6], [1.95, .72], [1.2, .9], [-1.2, .97], [-2.0, .93], [-2.15, .7], [-2.12, .42], [-2.0, .24]], kabin: [[1.1, .9], [.3, 1.42], [-.7, 1.43], [-1.65, .95]] }, YUKSEK_ARABA = { ...YENI, govde: YENI.govde.map(([z, y]) => [z, y > .5 ? y + .14 : y]), kabin: [[1.1, 1.04], [.35, 1.62], [-1.6, 1.60], [-1.98, 1.08]] };
function uzakYap(o) {
  const G = new THREE.Group(), ek = (p, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); G.add(new THREE.Mesh(g, m)); }, dort = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), b = [], c = [], k = o.kabin, n = o.govde.length, T = THREE.ShapeUtils.triangulateShape(o.govde.map(q => new THREE.Vector2(q[0], q[1])), []);
  for (const s of [-1, 1]) for (const t of T) for (const i of s > 0 ? t : [...t].reverse()) b.push(s * o.W, o.govde[i][1], o.govde[i][0]);
  for (let i = 0; i < n; i++) { const p = o.govde[i], q = o.govde[(i + 1) % n]; dort(b, [-o.W, p[1], p[0]], [-o.W, q[1], q[0]], [o.W, q[1], q[0]], [o.W, p[1], p[0]]); }
  const u = o.W - .05, v = o.W - .05 - (o.egim ?? .3) * (k[1][1] - k[0][1]), A = s => [[s * u, k[0][1], k[0][0]], [s * v, k[1][1], k[1][0]], [s * v, k[2][1], k[2][0]], [s * u, k[3][1], k[3][0]]], R = A(1), L = A(-1);
  dort(c, R[3], R[2], R[1], R[0]); dort(c, L[0], L[1], L[2], L[3]); dort(c, L[0], R[0], R[1], L[1]); dort(c, R[3], L[3], L[2], R[2]); dort(b, L[1], R[1], R[2], L[2]); ek(b, bMat); ek(c, cMat);
  for (const z of o.teker) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, .17, 9).rotateZ(Math.PI / 2), lMat); w.position.set(s * (o.W - .07), o.r, z); G.add(w); }
  for (const s of [-1, 1]) { const z1 = Math.max(...o.govde.map(p => p[0])), z0 = Math.min(...o.govde.map(p => p[0])); for (const [z, m, y] of [[z1, FAR, .62], [z0, STOP, .72]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.24, .13, .06), m); f.position.set(s * (o.W - .22), y + (o.esik > .4 ? .2 : 0), z); G.add(f); } } return topla(G).g;
}
const YENI_RENK = [0x8f9396, 0x1b1e22, 0xd8d8d4, 0x1d2f4c, 0x6a1518, 0x3b4045, 0x40503f, 0xb9bbbd], TUR = ['maluch', 'fiat125', 'polonez', 'zuk', 'yeni', 'suv'], kalip = {};
export const govdeOlcu = t => t === 'yeni' ? YENI : t === 'suv' ? YUKSEK_ARABA : MODEL[t];
const yarim = o => [Math.max(...o.govde.map(p => Math.abs(p[0]))) * OLCEK, o.W * OLCEK];
// Çarpışma için yarım boy ve yarım en
export const arabaBoy = t => yarim(govdeOlcu(t));
export const ADLAR = { maluch: 'Fiat 126p "Maluch"', fiat125: 'Polski Fiat 125p', polonez: 'FSO Polonez', zuk: 'FSC Żuk' };
const model = t => kalip[t] ??= { ...topla(t === 'yeni' ? yeniAraba(0xffffff) : t === 'suv' ? yeniAraba(0xffffff, 1) : polonyaArabasi(t, 0xffffff)) }, uzak = {}, uzakG = t => uzak[t] ??= uzakYap(t === 'yeni' ? YENI : t === 'suv' ? YUKSEK_ARABA : MODEL[t]);
const renkler = t => RENKLER[t] || YENI_RENK;
export const arabaRenk = (t, i) => renkler(t)[i % renkler(t).length];

/* ---------- oyuncunun binebildiği araba ---------- */
const surulen = [], bir = new THREE.Matrix4();
export function arabaYap(tur, renk) {
  const g = new THREE.Group(), tek = (geo, m) => { const k = new THREE.InstancedMesh(geo, m, 1); k.setMatrixAt(0, bir); k.setColorAt(0, new THREE.Color(renk)); k.castShadow = k.receiveShadow = true; k.computeBoundingSphere(); g.add(k); return k; };
  const u = tek(uzakG(tur), parkM); let y = null; g.scale.setScalar(OLCEK);
  let surer = false; const a = { g, yakin(v) { if (v && !y) { const k = model(tur); y = [tek(k.g, parkM)]; if (k.plaka) { const p = new THREE.Mesh(...k.plaka); g.add(p); y.push(p); } } if (y) for (const k of y) k.visible = v; u.visible = !v; }, sur(v) { surer = v; u.material = v ? surusM : parkM; if (y) y[0].material = v ? surusM : parkM; },
    icten(kes) { if (!y) return; const v = kes !== null; if (v) kesZ.value.set(...kes); y[0].material = v ? icM : surer ? surusM : parkM; if (y[1]) y[1].visible = !v; },
    sok() { surulen.splice(surulen.indexOf(a), 1); g.parent?.remove(g); u.dispose(); y?.[0].dispose(); } }; surulen.push(a); g.userData.tasit = a; return g;
}
export const KLASIK = [['maluch', 0], ['fiat125', 0], ['polonez', 0], ['maluch', 1], ['zuk', 0], ['fiat125', 1], ['maluch', 2], ['polonez', 2]].map(([t, i]) => [t, RENKLER[t][i]]);

/* ---------- tramvayın dışı: yuvarlak burunlu, bant camlı iki vagon ---------- */
const S = (c, r, m = 0, isi = 0) => { const k = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); k.userData.isi = isi; return k; }, TK = { kirmizi: S(0xb3211c, .34), sari: S(0xe0a81e, .38), cam: S(0x0d1114, .06, 0, 3), koyu: S(0x17191c, .7), gri: S(0x6b6f74, .7), far: S(0xe8ecef, .1, 0, 1), stop: S(0x8a0d0d, .2, 0, 2), led: S(0x2a1a06, .5, 0, 4) }; let tramG = {};
function tramGeo(k) {
  if (tramG[k]) return tramG[k]; const G = new THREE.Group(), W = 1.25, Z = 6.1, yon = k ? -1 : 1;
  // vagonun üstten görünen çevresi; burun tarafı daralır ve yukarı doğru geriye yatar
  const cevre = y => { const P = [], yat = Math.max(0, y - 1.2) * .42 + Math.max(0, 1.1 - y) * .18, b = Z - yat; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * Math.abs(c) ** .42 * W, b - 1.25 + Math.abs(s) ** .62 * 1.25]); } P.push([-W, -Z + .06], [-W + .06, -Z], [W - .06, -Z], [W, -Z + .06]); return P; };
  const halka = (y0, y1, ic0, ic1, m) => { const a = cevre(y0), b = cevre(y1), p = [], ix = [], n = a.length, f = (q, ic, y) => p.push(q[0] * (1 - ic / W), y, (q[1] - Math.sign(q[1]) * ic * .8) * yon); for (let i = 0; i < n; i++) { f(a[i], ic0, y0); f(b[i], ic1, y1); const k = i * 2, l = (i + 1) % n * 2; ix.push(...(yon > 0 ? [l, k, k + 1, l, k + 1, l + 1] : [k, l, l + 1, k, l + 1, k + 1])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); G.add(new THREE.Mesh(g, m)); };
  halka(.28, .5, .10, .04, TK.koyu); halka(.5, 1.38, .02, 0, TK.kirmizi); halka(1.38, 1.46, 0, 0, TK.sari); halka(1.46, 2.58, .012, .035, TK.cam); halka(2.58, 2.86, .03, .07, TK.sari); halka(2.86, 3.02, .07, .26, TK.gri); halka(3.02, 3.06, .26, 1.1, TK.gri);
  const ku = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z * yon); G.add(q); return q; };
  for (const s of [-1, 1]) { for (const z of [3.3, -.2, -3.7]) { ku(.03, 2.02, 1.32, s * 1.245, 1.5, z, TK.koyu); for (const d of [-.32, .32]) { ku(.02, 1.84, .56, s * 1.262, 1.55, z + d, TK.cam); ku(.022, .34, .58, s * 1.264, .70, z + d, TK.kirmizi); } } for (const z of [1.55, -1.95, -5.2]) ku(.014, 1.12, .07, s * 1.235, 2.02, z, TK.koyu); ku(.34, .15, .1, s * .74, .98, 6.0, TK.far).rotation.y = s * yon * .32; if (k) ku(.30, .16, .06, s * .76, 1.02, 6.06, TK.stop).rotation.y = s * yon * .3; }
  ku(1.5, .24, .05, 0, 2.70, 5.30, TK.led); ku(1.5, .34, 2.6, 0, 3.15, .6, TK.gri); ku(1.3, .28, 1.9, 0, 3.12, -3.2, TK.gri); ku(2.1, 2.3, .5, 0, 1.75, -6.2, TK.koyu); for (const z of [-4.2, 3.9]) ku(2.0, .34, 1.9, 0, .30, z, TK.koyu);
  if (!k) { ku(.05, .05, 1.2, -.5, 3.55, 0, TK.koyu).rotation.x = .7; ku(.05, .05, 1.2, .5, 3.55, 0, TK.koyu).rotation.x = .7; ku(1.5, .05, .12, 0, 3.95, .42, TK.koyu); } return tramG[k] = topla(G).g;
}
export function tramDisi(k) { const m = new THREE.Mesh(tramGeo(k), surusM); m.castShadow = m.receiveShadow = true; return m; }

/* ---------- park yerleri: sokak kenarları ve otoparklar ---------- */
// Yerler ayrı hesaplanır: testler sahne kurmadan kullanır. bosYer: [x, y, r] araba konmayacak daireler (kapılar)
export function parkYerleri(veri, { dolu, yolAcik, bosYer = [], seyrek = HAFIF }) {
  let th = 91; const rnd = () => (th = (th * 16807) % 2147483647) / 2147483647, H = 8, engel = new Map(), an = (x, y) => Math.floor(x / H) * 4096 + Math.floor(y / H), koy = (x, y, r, id) => { const k = an(x, y); engel.get(k)?.push([x, y, r, id]) ?? engel.set(k, [[x, y, r, id]]); };
  const engelli = (x, y, id) => { const a = Math.floor(x / H), b = Math.floor(y / H); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const e of engel.get(i * 4096 + j) || []) if ((e[3] !== id || e[3] === undefined) && (e[0] - x) ** 2 + (e[1] - y) ** 2 < e[2] ** 2) return true; return false; };
  const boyunca = (p, adim, f) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; for (let s = 0; s < L; s += adim) f(a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L, (b[0] - a[0]) / L, (b[1] - a[1]) / L); } };
  const yollar = [], gordu = new Set(); for (const z of veri) { for (const y of z.yollar) { const k = y.p[0].join() + y.p.at(-1).join(); if (gordu.has(k) || /footway|path|cycleway|steps/.test(y.tur)) continue; gordu.add(k); yollar.push(y); } for (const t of z.tramvay) boyunca(t, 3, (x, y) => koy(x, y, 3.3)); for (const g of z.gecit || []) koy((g[0] + g[2]) / 2, (g[1] + g[3]) / 2, 8.5); }
  const ad = new Map(); yollar.forEach((y, i) => { y.kim = y.ad ? ad.get(y.ad) ?? (ad.set(y.ad, i), i) : i + .5; const w = yolGen(y) / 2; boyunca(y.p, 2.5, (x, q) => koy(x, q, w + 2.2, y.kim)); });
  const L = [], ekle = (x, y, aci, sokak) => { const r = rnd(), t = r < .15 ? 0 : r < .24 ? 1 : r < .33 ? 2 : r < .37 ? 3 : r < .75 ? 4 : 5, ri = rnd() * 64 | 0, kutu = arabaKutu(x, y, aci, arabaBoy(TUR[t])); if (!yolAcik(kutu) || bosYer.some(b => (b[0] - x) ** 2 + (b[1] - y) ** 2 < b[2] ** 2)) return; L.push(Object.assign([x, y, aci, t, ri, sokak ? .24 : .1], { kutu })); kutu.yer = L.at(-1); koy(x, y, sokak ? 5.4 : 2.4); }, kosede = (x, y, tx, ty) => dolu(x + tx * 2, y + ty * 2) || dolu(x - tx * 2, y - ty * 2) || dolu(x, y);
  for (const y of yollar) { const k = yolTur(y), w = yolGen(y); if (!/residential|tertiary|unclassified|living_street/.test(k) || w < 5.4) continue; const uc = y.p[0], son = y.p.at(-1), tek = Math.floor(y.kim) & 1; boyunca(y.p, 6.4, (x, q, tx, ty) => { if (rnd() < (seyrek ? .6 : .34) || Math.hypot(x - uc[0], q - uc[1]) < 11 || Math.hypot(x - son[0], q - son[1]) < 11) return; const yan = (w < 7.5 ? tek : rnd() < .5) ? 1 : -1, d = Math.max(w / 2 + .35, 2.55), px = x - ty * d * yan, py = q + tx * d * yan; if (engelli(px, py, y.kim) || kosede(px, py, tx, ty)) return; ekle(px, py, Math.atan2(tx, -ty) + (yan > 0 ? Math.PI : 0), 1); }); }
  const ic = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const lot = new Set(); for (const z of veri) for (const p of z.otopark) {   // en uzun kenara paralel sıralar
    const k = p[0].join() + p.length; if (lot.has(k)) continue; lot.add(k); let en = 0, tx = 1, ty = 0, a0 = p[0]; p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > en) { en = l; tx = (b[0] - a[0]) / l; ty = (b[1] - a[1]) / l; a0 = a; } }); if (en < 9) continue;
    const K = p.map(q => [(q[0] - a0[0]) * tx + (q[1] - a0[1]) * ty, -(q[0] - a0[0]) * ty + (q[1] - a0[1]) * tx]), u0 = Math.min(...K.map(q => q[0])), u1 = Math.max(...K.map(q => q[0])), v0 = Math.min(...K.map(q => q[1])), v1 = Math.max(...K.map(q => q[1]));
    for (let v = v0 + 3, s = 0; v < v1 - 2.6; v += s++ & 1 ? 5.9 : 12) for (let u = u0 + 1.8; u < u1 - 1.6; u += 3) { if (rnd() < (seyrek ? .65 : .42)) continue; const x = a0[0] + tx * u - ty * v, y = a0[1] + ty * u + tx * v, f = (d, e) => ic(x + tx * d - ty * e, y + ty * d + tx * e, p); if (!f(-1, -2.4) || !f(1, 2.4) || !f(1, -2.4) || !f(-1, 2.4) || engelli(x, y) || kosede(x, y, -ty, tx)) continue; ekle(x, y, Math.atan2(-ty, -tx) + (s & 1 ? Math.PI : 0) + (rnd() - .5) * .05); }
  }
  return L;
}
export function parkKur(veri, sahne, kural) {
  const L = parkYerleri(veri, kural);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new V3(0, 1, 0), o1 = new V3(OLCEK, OLCEK, OLCEK), o0 = new V3(1e-4, 1e-4, 1e-4), c = new THREE.Color(), KARE = 260, parca = new Map(), uzaklar = [];
  const mtr = (a, v) => m4.compose(new V3(a[0], a[5], -a[1]), q.setFromAxisAngle(Y, a[2]), v), renk = a => { const R = renkler(TUR[a[3]]); return c.setHex(R[a[4] % R.length]); };
  for (const a of L) { const k = Math.floor(a[0] / KARE) + ',' + Math.floor(a[1] / KARE) + ',' + a[3]; parca.has(k) ? parca.get(k).push(a) : parca.set(k, [a]); }
  for (const A of parca.values()) { const k = new THREE.InstancedMesh(uzakG(TUR[A[0][3]]), parkM, A.length); A.forEach((a, i) => { k.setMatrixAt(i, mtr(a, o1)); k.setColorAt(i, renk(a)); a.push(k, i); }); k.castShadow = !HAFIF; k.receiveShadow = true; k.computeBoundingSphere(); sahne.add(k); uzaklar.push(k); }
  const R = HAFIF ? 0 : 34, N = 26, yk = []; let px = 1e9, py = 1e9, acik = [];
  return {
    say: L.length, yerler: L,
    tip: a => TUR[a[3]],
    // Oyuncu park hâlindeki bir arabaya binince o araba buradan alınır
    al(a) {
      const i = L.indexOf(a); if (i < 0) return null; L.splice(i, 1); acik = acik.filter(q => q !== a); a[6].setMatrixAt(a[7], mtr(a, o0)); a[6].instanceMatrix.needsUpdate = true; px = 1e9;
      return { tip: TUR[a[3]], renk: renk(a).getHex(), x: a[0], y: a[1], aci: a[2] };
    },
    guncelle(x, y) {
      if ((x - px) ** 2 + (y - py) ** 2 < 36) return false; px = x; py = y;
      for (const a of surulen) { if (a.kendi) continue; const p = a.g.position; a.yakin((p.x - x) ** 2 + (p.z + y) ** 2 < (HAFIF ? 14 : 45) ** 2); }
      if (!R) { for (const k of uzaklar) { const c = k.boundingSphere.center; k.visible = !document.body.classList.contains('gozde') || (c.x - x) ** 2 + (c.z + y) ** 2 < 420 ** 2; } return true; } for (const a of acik) { a[6].setMatrixAt(a[7], mtr(a, o1)); a[6].instanceMatrix.needsUpdate = true; } acik = []; const n = TUR.map(() => 0);
      for (const a of L) if ((a[0] - x) ** 2 + (a[1] - y) ** 2 < R * R && n[a[3]] < N) { const t = a[3], M = yk[t] ??= (k => [[k.g, parkM], k.plaka].filter(Boolean).map(([g, m], i) => { const b = new THREE.InstancedMesh(g, m, N); b.frustumCulled = false; b.castShadow = !i; b.receiveShadow = true; b.setColorAt(0, c.setHex(0xffffff)); sahne.add(b); return b; }))(model(TUR[t])); for (const [i, b] of M.entries()) { b.setMatrixAt(n[t], mtr(a, o1)); b.setColorAt(n[t], i ? c.setHex(0xffffff) : renk(a)); } n[t]++; a[6].setMatrixAt(a[7], mtr(a, o0)); a[6].instanceMatrix.needsUpdate = true; acik.push(a); }
      yk.forEach((M, t) => M?.forEach(b => { b.count = n[t]; b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true; })); return true;
    },
  };
}
