// Çevre: zemin maskesi (kaldırım, çim, sokak lambası ışığı), yapraklı ağaçlar, saçaklar ve bacalar.
import * as THREE from 'three';
import { HAFIF, YUKSEK, U, mat } from './malzeme.js';
import { yolTur, yolGen, YAYA } from './yollar.js';
import { GUNES_OFSET } from './gok.js';
const V3 = THREE.Vector3;
let th = 7; const rnd = () => (th = (th * 16807) % 2147483647) / 2147483647;

/* ---------- zemin maskesi: bütün şehrin kuşbakışı resmi. R: taş döşeli yer, G: lamba ışığı ---------- */
export function maskeKur(veri, lambalar) {
  const N = HAFIF ? 2048 : 4096, B = 5200, ox = -450, oy = -100, k = N / B, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; g.strokeStyle = g.fillStyle = '#f00'; g.lineJoin = g.lineCap = 'round';
  const X = x => (x - ox) * k + N / 2, Y = y => N / 2 - (y - oy) * k, yol = p => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); };
  for (const z of veri) {
    for (const y of z.yollar) { const t = yolTur(y); if (YAYA.test(t) && t !== 'pedestrian') continue; yol(y.p); g.lineWidth = (yolGen(y) + (t === 'pedestrian' ? 9 : t === 'service' ? 1 : 7)) * k; g.stroke(); }
    for (const b of z.binalar) { yol(b.p); g.closePath(); g.lineWidth = (b.h < 5 ? 2 : 5) * k; g.stroke(); g.fill(); }
  }
  const r = 19 * k, h = document.createElement('canvas'); h.width = h.height = Math.ceil(r * 2); const hg = h.getContext('2d'), gr = hg.createRadialGradient(r, r, 0, r, r, r);
  for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, `rgba(0,255,0,${(.62 * (1 - i / 8) ** 1.9).toFixed(3)})`); hg.fillStyle = gr; hg.fillRect(0, 0, r * 2, r * 2);
  for (const [x, y, ix, iy] of lambalar) g.drawImage(h, X(x + ix * 1.25) - r, Y(y + iy * 1.25) - r);
  const t = new THREE.CanvasTexture(c); t.anisotropy = HAFIF ? 1 : 4; U.maske.value = t; U.maskeK.value.set(ox, -oy, B);
}

/* ---------- ağaç: dallar + yaprak kartları. Yakında ayrıntılı, uzakta sade ---------- */
const birles = L => { const c = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { if (!L[0].attributes[k]) continue; const a = new Float32Array(L.reduce((t, g) => t + g.attributes.position.count, 0) * s); let i = 0; for (const g of L) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } c.setAttribute(k, new THREE.BufferAttribute(a, s)); } return c; };
function yaprakDoku() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.scale(.5, .5);
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 215, s = 15 + rnd() * 15, l = 20 + rnd() * 20; g.save(); g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.rotate(rnd() * 6.28); g.fillStyle = `hsl(${78 + rnd() * 26},${30 + rnd() * 20}%,${l}%)`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * .1, -s * .62, s, 0); g.quadraticCurveTo(-s * .1, s * .62, -s, 0); g.fill(); g.strokeStyle = `hsla(70,30%,${l + 14}%,.6)`; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function dal(a, b, r0, r1, n) {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, n, 1, true).translate(0, L / 2, 0).toNonIndexed(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z);
  const m = g.attributes.position.count, k = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const f = .7 + .5 * Math.abs(Math.sin(g.attributes.position.getX(i) * 31 + g.attributes.position.getZ(i) * 47)); k.set([.105 * f, .073 * f, .051 * f], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return g;
}
function agacYap(kart, boy, kenar) {
  const od = [], blob = [], ust = new V3((rnd() - .5) * .5, 3.1, (rnd() - .5) * .5); od.push(dal(new V3(), ust, .26, .15, kenar)); if (kenar > 5) od.push(dal(new V3(0, -.1, 0), new V3(0, .45, 0), .38, .23, kenar));
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + rnd(), r = i < 7 ? 1.5 + rnd() * .7 : .3 + rnd() * .7, y = i < 7 ? 4.2 + rnd() * 1.7 : 6.3 + rnd() * 1.4, p = new V3(Math.cos(a) * r, y, Math.sin(a) * r); blob.push([p, 1 + rnd() * .45]); if (kenar > 5 || i % 3 === 0) od.push(dal(ust.clone().setY(2.3 + rnd() * .9), p, .085, .03, Math.max(3, kenar - 3))); }
  const pos = [], nor = [], uv = [], col = [], mer = new V3(0, 5.3, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), a = new V3(), b = new V3(), K = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  for (const [c, r] of blob) for (let i = 0; i < kart; i++) {
    const p = c.clone().addScaledVector(new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), r * Math.cbrt(.25 + .75 * rnd())), s = boy * (.7 + rnd() * .66); q.setFromEuler(e.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3)); a.set(1, 0, 0).applyQuaternion(q); b.set(0, 1, 0).applyQuaternion(q);
    const n = p.clone().sub(c).multiplyScalar(.9).add(p.clone().sub(mer).multiplyScalar(.5)).normalize(), ic = Math.min(1, p.distanceTo(mer) / 2.9), f = (.55 + .6 * ic * ic) * (.8 + .4 * rnd()) * (.75 + .25 * Math.min(1, Math.max(0, (p.y - 3.4) / 2.5)));
    for (const [u, v] of K) { pos.push(p.x + (a.x * u + b.x * v) * s, p.y + (a.y * u + b.y * v) * s, p.z + (a.z * u + b.z * v) * s); nor.push(n.x, n.y, n.z); uv.push(u / 2 + .5, v / 2 + .5); col.push(f, f, f * .9); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); return [g, birles(od)];
}
export function agacSistemi(sahne) {
  const R = HAFIF ? 0 : YUKSEK ? 110 : 75, doku = yaprakDoku(), yak = { value: new THREE.Vector3(1e9, 1e9, 0) }, gY = { value: GUNES_OFSET.clone().normalize() };
  const gizle = s => { s.uniforms.yak = yak; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 yak;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nif(distance(instanceMatrix[3].xz,yak.xy)<yak.z) transformed*=0.;\n#endif'); };
  const isilti = s => { s.uniforms.gY = gY; s.uniforms.gc = U.gece; s.uniforms.kr = U.kar; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 gY; uniform float gc, kr;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.74,.8),kr*.55*smoothstep(.1,.7,inverseTransformDirection(normalize(vNormal),viewMatrix).y));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,1.25,.5)*(1.-gc)*(.10+.45*pow(max(0.,dot(normalize(-vViewPosition),(viewMatrix*vec4(gY,0.)).xyz)),2.));'); if (!HAFIF) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);'); };
  const malz = (p, uzak, yaprak) => { const m = mat(p), eski = m.onBeforeCompile; m.onBeforeCompile = s => { if (yaprak) isilti(s); if (uzak) gizle(s); eski(s); }; m.customProgramCacheKey = () => 'agac' + uzak + yaprak; return m; };
  const Y = { map: doku, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .72 }, O = { vertexColors: true, roughness: .95 };
  const uzakM = [malz(Y, 1, 1), malz(O, 1, 0)], yakinM = [malz(Y, 0, 1), malz(O, 0, 0)], derin = [Y, {}].map(p => { const m = new THREE.MeshDepthMaterial(p.map ? { map: doku, alphaTest: .42, side: THREE.DoubleSide } : {}); m.onBeforeCompile = gizle; return m; });
  const uzakG = [0, 1].map(() => agacYap(HAFIF ? 5 : 16, HAFIF ? 1.1 : .62, 4)), yakinG = R ? [0, 1, 2, 3].map(() => agacYap(105, .30, 9)) : [], hepsi = [], gordu = new Set(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ey = new V3(0, 1, 0), c = new THREE.Color();
  const yaz = (a, n, M) => { const [x, y, i] = a, s = .78 + (i * 7919 % 100) / 190; m4.compose(new V3(x, 0, -y), q.setFromAxisAngle(ey, i * 1.7), new V3(s, s * (.95 + (i % 5) / 30), s)); for (const k of M) k.setMatrixAt(n, m4); M[0].setColorAt(n, c.setRGB(.86 + (i % 7) / 22, .9 + (i % 4) / 30, .72 + (i % 3) / 12)); };
  const kur = (g, ml, n, ek) => g.map((b, i) => { const k = new THREE.InstancedMesh(b, ml[i], n); k.castShadow = k.receiveShadow = true; if (ek) k.customDepthMaterial = derin[i]; return k; });
  const yk = yakinG.map(g => { const M = kur(g, yakinM, 260); for (const k of M) { k.frustumCulled = false; k.count = 0; sahne.add(k); } return M; }); let px = 1e9, py = 1e9;
  return {
    ekle(z, grup) {
      const KARE = 330, parca = new Map(); z.agaclar.forEach(([x, y], i) => { const k = Math.round(x) + ',' + Math.round(y); if (gordu.has(k)) return; gordu.add(k); const a = [x, y, i]; hepsi.push(a); const p = Math.floor(x / KARE) + ',' + Math.floor(y / KARE); parca.has(p) ? parca.get(p).push(a) : parca.set(p, [a]); });
      let t = 0; for (const L of parca.values()) { const M = kur(uzakG[t++ % 2], uzakM, L.length, R); L.forEach((a, n) => yaz(a, n, M)); for (const k of M) { k.computeBoundingSphere(); grup.add(k); } }
      px = 1e9;
    },
    // Oyuncunun çevresindekiler ayrıntılı modele geçer
    guncelle(x, y) {
      if (!R || (x - px) ** 2 + (y - py) ** 2 < 144) return false; px = x; py = y; const n = yk.map(() => 0);
      const L = hepsi.filter(a => (a[0] - x) ** 2 + (a[1] - y) ** 2 < R * R); if (L.some((a, i) => i > 900)) L.length = 900;
      for (const a of L) { const t = a[2] % 4; if (n[t] < 260) yaz(a, n[t]++, yk[t]); } yk.forEach((M, t) => M.forEach(k => { k.count = n[t]; k.instanceMatrix.needsUpdate = true; if (k.instanceColor) k.instanceColor.needsUpdate = true; })); yak.value.set(x, -y, R); return true;
    },
  };
}

/* ---------- saçak ve baca ---------- */
const sacakMat = mat({ vertexColors: true, roughness: .9 }), TAS = [0xb9b2a4, 0xa8a59d, 0xc2b79f, 0x9d8f80].map(c => new THREE.Color(c)), BACA = [0x8a5240, 0x77736c, 0x9aa0a4, 0x39434c].map(c => new THREE.Color(c));
const icinde = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export function susKur(z, grup, atla) {
  if (HAFIF) return; const pos = [], col = [], dort = (a, b, c, d, r) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) col.push(r.r * 255, r.g * 255, r.b * 255); };
  const kutu = (x, y, z0, w, h, d, s, c, r) => { const k = (u, v, t) => [x + (u * w * c - v * d * s) / 2, y + t * h, z0 - (u * w * s + v * d * c) / 2], A = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = A[i], b = A[(i + 1) % 4]; dort(k(...a, 0), k(...b, 0), k(...b, 1), k(...a, 1), r); } dort(k(-1, -1, 1), k(1, -1, 1), k(1, 1, 1), k(-1, 1, 1), r); };
  for (const b of z.binalar) {
    if (b.tur === 'roof' || b.stil === 'ozel' || b.stil === 'cam' || b.h < 5 || atla?.(b)) continue; let al = 0; b.p.forEach((a, i) => { const c = b.p[(i + 1) % b.p.length]; al += a[0] * c[1] - c[0] * a[1]; }); al /= 2;
    const tas = TAS[Math.abs(b.p[0][0] * 7 | 0) % 4], ince = b.stil === 'blok', PR = ince ? [[0, -.28], [.14, -.28], [.14, .1], [-.2, .1]] : [[0, -.62], [.12, -.55], [.16, -.30], [.36, -.16], [.42, .12], [-.25, .12]], n = b.p.length, L = al > 0 ? b.p : [...b.p].reverse();
    // köşe açıortayı boyunca kaydırılan profil: köşelerde boşluk kalmaz
    const kay = L.map((p, i) => { const a = L[(i + n - 1) % n], c = L[(i + 1) % n], n1 = [p[1] - a[1], a[0] - p[0]], n2 = [c[1] - p[1], p[0] - c[0]], l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1; let x = n1[0] / l1 + n2[0] / l2, y = n1[1] / l1 + n2[1] / l2; const k = Math.max(.35, (x * x + y * y) / 2); return [x / k, y / k]; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = L[i], q = L[j]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .5) continue; for (let s = 1; s < PR.length; s++) { const [u0, h0] = PR[s - 1], [u1, h1] = PR[s], P = (o, k, u, h) => [o[0] + k[0] * u, b.h + h, -(o[1] + k[1] * u)]; dort(P(p, kay[i], u0, h0), P(q, kay[j], u0, h0), P(q, kay[j], u1, h1), P(p, kay[i], u1, h1), tas); } }
    const x0 = Math.min(...b.p.map(p => p[0])), x1 = Math.max(...b.p.map(p => p[0])), y0 = Math.min(...b.p.map(p => p[1])), y1 = Math.max(...b.p.map(p => p[1])), ac = Math.atan2(b.p[1][1] - b.p[0][1], b.p[1][0] - b.p[0][0]), S = Math.sin(ac), C = Math.cos(ac), N = Math.min(9, 1 + Math.abs(al) / 260 | 0);
    for (let i = 0, d = 0; i < N && d < 30; d++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (!icinde(x, y, b.p) || b.delik?.some(D => icinde(x, y, D))) continue; i++; const t = rnd(); if (t < .6) { kutu(x, b.h - .1, -y, 1.1, 2, .55, S, C, BACA[0]); kutu(x, b.h + 1.9, -y, 1.25, .14, .7, S, C, BACA[1]); } else if (t < .8) kutu(x, b.h - .1, -y, 1.3, .9, 1, S, C, BACA[2]); else kutu(x, b.h - .1, -y, 1.1, .32, 1.5, S, C, BACA[3]); }
  }
  if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, sacakMat); m.castShadow = m.receiveShadow = true; grup.add(m);
}

/* ---------- kafe bahçeleri ve banklar: Piotrkowska boyunca ---------- */
export function mobilyaKur(veri, sahne) {
  if (HAFIF) return; const A = mat({ color: 0x6b4a31, roughness: .7 }), D = mat({ color: 0x1b1d20, roughness: .45, metalness: .7 }), BZ = mat({ roughness: .9, side: THREE.DoubleSide });
  const top = L => { const c = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) c.setAttribute(k, new THREE.Float32BufferAttribute(L.flatMap(g => [...g.attributes[k].array]), 3)); return c; }, kt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), sl = (r, h, n, x, y, z) => new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z).toNonIndexed();
  const bez = top([new THREE.ConeGeometry(1.75, .55, 8, 1, true).translate(0, 2.65, 0).toNonIndexed(), new THREE.CylinderGeometry(1.75, 1.75, .2, 8, 1, true).translate(0, 2.28, 0).toNonIndexed()]), ah = [], dm = [sl(.028, 2.8, 8, 0, 1.4, 0), sl(.31, .07, 14, 0, .04, 0)];
  for (const x of [-.75, .75]) { ah.push(sl(.36, .03, 16, x, .74, 0)); dm.push(sl(.02, .74, 6, x, .37, 0)); for (const z of [-.62, .62]) { ah.push(kt(.4, .035, .4, x, .46, z), kt(.4, .42, .03, x, .72, z + Math.sign(z) * .19)); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) dm.push(kt(.022, .45, .022, x + a, .23, z + b)); } }
  const ba = [], bd = []; for (let i = 0; i < 4; i++) ba.push(kt(1.8, .035, .09, 0, .45, i * .11 - .16)); for (let i = 0; i < 3; i++) ba.push(kt(1.8, .09, .03, 0, .58 + i * .12, -.24 - i * .025)); for (const x of [-.75, .75]) bd.push(kt(.05, .45, .42, x, .22, 0), kt(.05, .5, .05, x, .68, -.27));
  const bina = veri.flatMap(z => z.binalar).filter(b => b.p[0][0] > -1420 && b.p[0][0] < -1120), dolu = (x, y) => bina.some(b => icinde(x, y, b.p)), S = [], B = [];
  const gordu = new Set(); for (const z of veri) for (const y of z.yollar) if (y.ad === 'Piotrkowska' && y.tur === 'pedestrian') { const an = y.p.flat().join(); if (gordu.has(an)) continue; gordu.add(an); let s0 = 0; for (let i = 1; i < y.p.length; i++) {
    const a = y.p[i - 1], b = y.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L;
    for (let s = 4.2 - s0 % 4.2; s < L; s += 4.2) { const n = Math.floor((a[1] + ty * s) / 4.2), grup = Math.floor(n / 5), h = Math.abs(Math.sin(grup * 12.9898) * 43758.5) % 1, yan = grup & 1 ? 1 : -1, u = 6.6 * yan, x = a[0] + tx * s + ty * u, yy = a[1] + ty * s - tx * u, aci = Math.atan2(tx, -ty), ic = (x2, y2) => dolu(x2 + ty * yan * 2.4, y2 - tx * yan * 2.4);
      if (((n % 5) + 5) % 5 === 4) { if (h > .3) { const v = 4.9 * yan, p = a[0] + tx * s + ty * v, q = a[1] + ty * s - tx * v; if (!dolu(p, q)) B.push([p, q, aci - yan * Math.PI / 2]); } } else if (h < .5 && !ic(x, yy)) S.push([x, yy, aci, Math.floor(h * 6) % 3]); } s0 += L; } }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new V3(0, 1, 0), bir = new V3(1, 1, 1), renk = [0xd8cdb8, 0x7a2b2a, 0x2f4038].map(c => new THREE.Color(c));
  for (const [L, ps] of [[S, [[bez, BZ, 1], [top(ah), A], [top(dm), D]]], [B, [[top(ba), A], [top(bd), D]]]]) if (L.length) for (const [g, m, r] of ps) { const k = new THREE.InstancedMesh(g, m, L.length); L.forEach((p, i) => { k.setMatrixAt(i, m4.compose(new V3(p[0], .13, -p[1]), q.setFromAxisAngle(Y, p[2]), bir)); if (r) k.setColorAt(i, renk[p[3]]); }); k.castShadow = k.receiveShadow = true; k.computeBoundingSphere(); sahne.add(k); }
}
