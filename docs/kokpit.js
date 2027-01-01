// Arabanın içi: her modelin kendi cam, direk ve tavan ölçüsüne göre kurulur. Ölçüler arabanın kendi biriminde, ileri = +z, sol = +x.
import * as THREE from 'three';
import { HAFIF, U, mat } from './malzeme.js';
import { govdeOlcu, OLCEK } from './tasit.js';
import { KIRMIZI } from './surus.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), kutuG = new THREE.BoxGeometry(1, 1, 1);
const KLASIK_IC = { torpido: 0x16171a, kapi: 0x5b4733, koltuk: 0x6a4c35, tavan: 0xa9a393, direk: 0x1a1b1e }, YENI_IC = { torpido: 0x1b1d21, kapi: 0x26282c, koltuk: 0x2b2d32, tavan: 0x8f9194, direk: 0x1c1d20 };
// Göstergenin yüzü: hız kadranı, altında küçük yazı
function kadran(max) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = g.fillStyle = '#e9e6da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 25px sans-serif';
  for (let v = 0; v <= max; v += 10) { const a = (-.75 + 1.5 * v / max) * Math.PI - Math.PI / 2, b = v % 20 === 0; g.lineWidth = b ? 6 : 3; g.beginPath(); g.moveTo(Math.cos(a) * 116, Math.sin(a) * 116); g.lineTo(Math.cos(a) * (b ? 97 : 104), Math.sin(a) * (b ? 97 : 104)); g.stroke(); if (b) g.fillText(v, Math.cos(a) * 75, Math.sin(a) * 75); }
  g.font = '18px sans-serif'; g.fillText('km/h', 0, 62); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Küçük gösterge: devir (x1000) ve ortasında vites
function devirYuz() {
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; let eski = null;
  return { t, yaz(v) {
    if (v === eski) return; eski = v; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 192, 192); g.translate(96, 96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 22px sans-serif';
    for (let i = 0; i <= 7; i++) { const a = (-.75 + 1.5 * i / 7) * Math.PI - Math.PI / 2; g.strokeStyle = g.fillStyle = i * 1000 > KIRMIZI ? '#ff5a3c' : '#e9e6da'; g.lineWidth = 5; g.beginPath(); g.moveTo(Math.cos(a) * 88, Math.sin(a) * 88); g.lineTo(Math.cos(a) * 74, Math.sin(a) * 74); g.stroke(); g.fillText(i, Math.cos(a) * 57, Math.sin(a) * 57); }
    g.fillStyle = '#ffb347'; g.font = 'bold 44px sans-serif'; g.fillText(v < 0 ? 'R' : v || 'N', 0, 62); t.needsUpdate = true;
  } };
}
const hazir = {};
export function arabaIci(tip) {
  if (hazir[tip]) return hazir[tip];
  const o = govdeOlcu(tip), [[z0, y0], [z1, y1], [z2, y2], [z3, y3]] = o.kabin, W = o.W, R = tip === 'yeni' || tip === 'suv' ? YENI_IC : KLASIK_IC, G = new THREE.Group(), zuk = tip === 'zuk';
  const M = {}; for (const k in R) M[k] = mat({ color: R[k], roughness: k === 'torpido' ? .62 : .85 });
  const krom = mat({ color: 0xb9bcc0, metalness: 1, roughness: .22 }), ayna = mat({ color: HAFIF ? 0x7c8894 : 0xaab4bd, metalness: 1, roughness: .04 }), siyah = mat({ color: 0x0d0e10, roughness: .5 });
  const ek = (m, g, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.receiveShadow = true; G.add(k); return k; }, kutu = (m, w, h, d, x, y, z) => { const k = ek(m, kutuG, x, y, z); k.scale.set(w, h, d); return k; };
  const cubuk = (a, b, en, kal, m) => { const k = kutu(m, en, kal, a.distanceTo(b) + .02, ...a.clone().add(b).multiplyScalar(.5)); k.lookAt(b); return k; };
  const gen = y => W - .055 - (o.egim ?? .3) * Math.max(0, y - y0), yan = (s, y, z) => V(s * gen(y), y, z);
  const goz = V(W * .46, Math.min(y1 - .15, y0 + (zuk ? .37 : .42)), z1 - (zuk ? .44 : .30)), surucu = goz.x;

  // torpido: ön camın altından sürücüye doğru yuvarlanan dolgu
  const S = new THREE.Shape([[z0 + .02, y0 - .03], [z0 - .16, y0 - .005], [z0 - .25, y0 - .02], [z0 - .29, y0 - .07], [z0 - .28, y0 - .16], [z0 - .20, y0 - .34], [z0 + .02, y0 - .40]].map(p => new THREE.Vector2(...p)));
  const tg = new THREE.ExtrudeGeometry(S, { depth: 2 * W - .1, bevelEnabled: false }).translate(0, 0, -(W - .05)).rotateY(-Math.PI / 2); ek(M.torpido, tg);
  // gösterge yuvası, kadran ve ibre
  const gz = z0 - .245, gy = y0 + .022; { const g = new THREE.CylinderGeometry(1, 1, .17, 26, 1, false).rotateX(Math.PI / 2), k = ek(M.torpido, g, surucu, gy - .012, gz + .09); k.scale.set(.155, .088, 1); const t = ek(siyah, new THREE.TorusGeometry(1, .035, 6, 30, Math.PI), surucu, gy - .012, gz + .003); t.scale.set(.155, .088, .25); }
  const yuz = new THREE.MeshBasicMaterial({ map: kadran(tip === 'yeni' || tip === 'suv' ? 220 : tip === 'zuk' ? 120 : 160) }), _ = ek(yuz, new THREE.CircleGeometry(.054, 28).rotateY(Math.PI), surucu + .06, gy + .008, gz);
  ek(krom, new THREE.TorusGeometry(.055, .004, 6, 28), surucu + .06, gy + .008, gz); const dv = devirYuz(), yuz2 = new THREE.MeshBasicMaterial({ map: dv.t }); ek(yuz2, new THREE.CircleGeometry(.040, 24).rotateY(Math.PI), surucu - .075, gy + .004, gz);
  ek(krom, new THREE.TorusGeometry(.041, .003, 6, 24), surucu - .075, gy + .004, gz);
  const ibreM = new THREE.MeshBasicMaterial({ color: 0xff4a1c }), ibre = new THREE.Group(), ik = new THREE.Mesh(kutuG, ibreM); ik.scale.set(.004, .046, .002); ik.position.y = .019; ibre.add(ik); ibre.position.set(surucu + .06, gy + .008, gz - .003); G.add(ibre); const ibre2 = ibre.clone(); ibre2.scale.setScalar(.72); ibre2.position.set(surucu - .075, gy + .004, gz - .003); G.add(ibre2);
  const kol = new THREE.Group(); kol.position.set(0, y0 - .52, z0 - .50); G.add(kol); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.007, .009, .30, 10), krom), b = new THREE.Mesh(new THREE.SphereGeometry(.027, 16, 12), siyah); c.position.y = .15; b.position.y = .31; kol.add(c, b); }   // vites kolu
  // orta kısım: radyo, düğmeler, havalandırma
  kutu(siyah, .20, .058, .012, 0, y0 - .125, z0 - .285); for (const x of [-.075, .075]) ek(krom, new THREE.CylinderGeometry(.011, .011, .02, 12).rotateX(Math.PI / 2), x, y0 - .125, z0 - .297); for (const x of [-.34, -.52]) kutu(siyah, .13, .045, .01, x, y0 - .07, z0 - .291);
  // direksiyon
  const sim = new THREE.Group(), don = new THREE.Group(), r = zuk ? .22 : .185; sim.position.set(surucu, y0 - .075, z0 - .41); sim.rotation.x = zuk ? .95 : .42; sim.add(don); G.add(sim);
  don.add(new THREE.Mesh(new THREE.TorusGeometry(r, .0125, 10, 40), siyah)); for (const a of tip === 'yeni' || tip === 'suv' ? [0, Math.PI, -Math.PI / 2] : [.18, Math.PI - .18]) { const k = new THREE.Mesh(kutuG, R === YENI_IC ? siyah : krom); k.scale.set(r, .022, .008); k.position.set(Math.cos(a) * r / 2, Math.sin(a) * r / 2, .004); k.rotation.z = a; don.add(k); }
  don.add(new THREE.Mesh(new THREE.CylinderGeometry(.052, .058, .035, 22).rotateX(Math.PI / 2), siyah)); const mil = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, .3, 12).rotateX(Math.PI / 2), M.torpido); mil.position.z = .16; sim.add(mil);

  // ön cam çerçevesi, tavan, yan direkler
  const B = zuk ? .5 : tip === 'maluch' ? -.245 : -.10;
  for (const s of [-1, 1]) {
    cubuk(yan(s, y0 - .02, z0), yan(s, y1, z1), .05, .055, M.direk); cubuk(yan(s, y1, z1), yan(s, y2, z2), .07, .05, M.tavan); cubuk(yan(s, y2, z2), yan(s, y3, z3), .09, .06, M.direk);
    const by = y1 + (y2 - y1) * (z1 - B) / (z1 - z2); cubuk(yan(s, y0 - .3, B), yan(s, by, B), .05, .08, M.direk);
    kutu(M.kapi, .05, .46, z0 - B + .25, s * (W - .05), y0 - .235, (z0 + B) / 2 - .1); kutu(M.torpido, .07, .03, z0 - B + .25, s * (W - .05), y0 + .002, (z0 + B) / 2 - .1); kutu(M.torpido, .07, .045, .30, s * (W - .10), y0 - .16, B + .38); ek(krom, new THREE.SphereGeometry(.014, 10, 8), s * (W - .085), y0 - .09, B + .52);
    kutu(M.kapi, .05, .46, Math.max(.2, B - z3), s * (W - .05), y0 - .235, (B + z3) / 2);
  }
  cubuk(yan(-1, y1, z1), yan(1, y1, z1), .06, .05, M.direk); const tv = new THREE.BufferGeometry(), A = [yan(-1, y1, z1), yan(1, y1, z1), yan(1, y2, z2), yan(-1, y2, z2)].map(p => [p.x, p.y + .005, p.z]); tv.setAttribute('position', new THREE.Float32BufferAttribute([...A[0], ...A[1], ...A[2], ...A[0], ...A[2], ...A[3]], 3)); tv.computeVertexNormals(); const tm = mat({ color: R.tavan, roughness: .95, side: THREE.DoubleSide }); ek(tm, tv);
  for (const s of [-1, 1]) { const g = kutu(M.tavan, W * .62, .012, .12, s * W * .40, y1 - .006, z1 - .05); g.rotation.x = -.12; }   // güneşlikler
  kutu(siyah, .012, .05, .012, 0, y1 - .035, z1 + .02); kutu(siyah, .19, .052, .016, 0, y1 - .07, z1 + .02); kutu(ayna, .178, .042, .004, 0, y1 - .07, z1 + .010);
  kutu(siyah, .125, .078, .04, W + .07, y0 + .07, z0 - .15); kutu(ayna, .112, .066, .004, W + .07, y0 + .07, z0 - .172); kutu(siyah, .05, .016, .016, W, y0 + .045, z0 - .14);
  // koltuklar, zemin, arka
  for (const s of [-1, 1]) { const x = s * W * .46, k = kutu(M.koltuk, .46, .56, .12, x, y0 - .18, goz.z - .30); k.rotation.x = -.16; kutu(M.koltuk, .46, .13, .48, x, y0 - .44, goz.z - .04); if (R === YENI_IC) kutu(M.koltuk, .24, .16, .08, x, y0 + .18, goz.z - .37); }
  kutu(M.torpido, 2 * W - .1, .04, z0 - z3, 0, Math.max(.22, y0 - .62), (z0 + z3) / 2);
  if (zuk) { kutu(M.tavan, 2 * W - .1, y1 - y0 + .5, .04, 0, (y1 + y0) / 2 - .25, goz.z - .46); } else { kutu(M.koltuk, 2 * W - .22, .46, .14, 0, y0 - .14, z3 + .38); kutu(M.torpido, 2 * W - .16, .03, .34, 0, y0 - .01, z3 + .16); cubuk(yan(-1, y2, z2), yan(1, y2, z2), .05, .05, M.tavan); }
  G.scale.setScalar(OLCEK); G.visible = false;
  const api = { g: G, goz: goz.multiplyScalar(OLCEK), kes: [z0 - .01, y0 + .022],
    kare(b) {
      const hiz = b.hiz; don.rotation.z = b.dir * 1.9; dv.yaz(b.vites); ibre2.rotation.z = (-.75 + 1.5 * Math.min(1, b.devir / 7000)) * Math.PI;
      const v = b.vt > 0 ? 0 : b.vites, s = v < 0 ? [-1, -1] : v ? [v < 3 ? 1 : v < 5 ? 0 : -1, v & 1 ? 1 : -1] : [0, 0]; kol.rotation.z += (-s[0] * .16 - kol.rotation.z) * .3; kol.rotation.x += (s[1] * .2 - kol.rotation.x) * .3;
      ibre.rotation.z = (-.75 + 1.5 * Math.min(1, Math.abs(hiz) * 3.6 / (tip === 'yeni' || tip === 'suv' ? 220 : zuk ? 120 : 160))) * Math.PI; const l = U.gece.value > .5 ? .5 : .75; yuz.color.setScalar(l); yuz2.color.setScalar(l); ibreM.color.setRGB(l, l * .2, l * .06); } };
  return hazir[tip] = api;
}
