// Basecamp 1 (w122355291, Rewolucji 1905 r. 45). Oranlar kuzeybatı köşesi ve avlu fotoğraflarına bakılarak çizildi; güney ve dış doğu yüzleri tahmin.
import * as THREE from 'three';

const ID = 'w122355291', H = 20, ZEMIN = 4.1, BANT = 9.3, GOVDE = 18.1;
// Haritadaki taban, bir iki metrelik girintiler düzlenmiş hali; saat yönünün tersine, x doğu, y kuzey
const T = [[-631.9, 1038.3], [-611.9, 892], [-569.4, 897.9], [-576.1, 946.9], [-586.4, 945.6], [-583.4, 923.7], [-593.8, 922.2], [-607.1, 1019.8], [-580, 1023.5], [-582.8, 1044.6]];
// her kenarın türü: sokak = gri cam bantlı ve kare ızgaralı, avlu = şaşırtmalı pencereler, izgara = koyu çerçeveli
const TUR = ['sokak', 'sokak', 'izgara', 'duz', 'izgara', 'duz', 'avlu', 'izgara', 'izgara', 'sokak'];
const RENK = { beyaz: 0xe9e8e3, kirik: 0xd3d2cc, gri: 0x8f9193, dolgu: 0xa9aaa8, koyu: 0x2b2f34, beton: 0xb5aa97, cati: 0x7d8084, cim: 0x6f8f4e, cali: 0x4c7a3f, turuncu: 0xe2622b };
let r = 45; const R = () => (r = r * 16807 % 2147483647) / 2147483647;

// Köşeleri kaydırarak çokgeni içeri (d > 0) alır
function iceri(d) {
  return T.map((p, i) => {
    const a = T[(i + T.length - 1) % T.length], b = T[(i + 1) % T.length], n = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], L = Math.hypot(x, y); return [y / L, -x / L]; };
    const m = n(a, p), k = n(p, b), c = 1 + m[0] * k[0] + m[1] * k[1]; return [p[0] - d * (m[0] + k[0]) / c, p[1] - d * (m[1] + k[1]) / c];
  });
}
function levha(d, y, h) { return new THREE.ExtrudeGeometry(new THREE.Shape(iceri(d).map(p => new THREE.Vector2(...p))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0); }
function topla(liste, renkli) {   // [geometri, renk] listesini tek geometriye indirir
  const G = liste.map(([g, c]) => [g.index ? g.toNonIndexed() : g, new THREE.Color(c)]), n = G.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = renkli && new Float32Array(n * 3); let k = 0;
  for (const [g, c] of G) { P.set(g.attributes.position.array, k * 3); N.set(g.attributes.normal.array, k * 3); if (C) for (let i = 0; i < g.attributes.position.count; i++) c.toArray(C, (k + i) * 3); k += g.attributes.position.count; g.dispose(); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (C) s.setAttribute('color', new THREE.BufferAttribute(C, 3)); return s;
}
function tabela() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#24282c'; g.fillRect(0, 0, 512, 256); g.strokeStyle = g.fillStyle = '#f4f2ec'; g.lineWidth = 12; g.strokeRect(18, 18, 476, 220);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 118px Arial, sans-serif'; g.fillText('BASE', 256, 98); g.font = '700 58px Arial, sans-serif'; g.fillText('C A M P', 256, 192);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t });
}
export function basecampKur(o) {
  let b = null; for (const z of o.veri) b ??= z.binalar.find(q => q.id === ID); if (!b) return;
  const K = [], CAM = [], ISIK = [], TAB = [], ek = (g, c) => K.push([g, c]);
  // zemin geri çekik cam, üstünde gövde; cam, gövdenin 45 cm içindeki koyu yüzeyde durur
  ek(levha(2.6, 0, ZEMIN), RENK.koyu); ek(levha(.5, ZEMIN, GOVDE - ZEMIN + .9), RENK.beyaz); ek(levha(0, ZEMIN - .05, .5), RENK.kirik); ek(levha(0, GOVDE - .25, .45), RENK.beyaz); ek(levha(.45, GOVDE + .9, .1), RENK.cati);
  T.forEach((a, i) => {
    const q = T[(i + 1) % T.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy), e = [dx / L, dy / L], n = [e[1], -e[0]], ac = Math.atan2(dy, dx), tur = TUR[i];
    // s: kenar boyunca orta, y: alt, w-h-d: ölçüler, dis: orta noktanın duvardan dışa uzaklığı
    const koy = (g, s, y, dis) => g.rotateY(ac).translate(a[0] + e[0] * s + n[0] * dis, y, -(a[1] + e[1] * s + n[1] * dis));
    const kutu = (c, s, y, w, h, d, dis) => ek(koy(new THREE.BoxGeometry(w, h, d), s, y + h / 2, dis), c);
    const cam = (s, y, w, h, dis, p = .3) => (R() < p ? ISIK : CAM).push([koy(new THREE.PlaneGeometry(w, h), s, y + h / 2, dis), 0]);
    const plaka = (s, y, w, h, dis) => TAB.push([a, e, n, ac, s, y, w, h, dis]);
    // zemin kat: koyu camlar ve doğramalar
    const zn = Math.max(1, Math.round((L - 5.2) / 3)), zw = (L - 5.2) / zn; if (L > 9) for (let k = 0; k < zn; k++) cam(2.6 + zw * (k + .5), .35, zw - .22, ZEMIN - .8, -2.55, .45);
    // V ayaklar
    if (tur !== 'duz') { const vn = Math.max(1, Math.round(L / 8.7)), vw = L / vn; for (let k = 0; k < vn; k++) for (const t of [-1, 1]) { const eg = 1.75, boy = Math.hypot(ZEMIN, eg); ek(koy(new THREE.BoxGeometry(.85, boy, .75).rotateZ(-t * Math.atan2(eg, ZEMIN)), vw * (k + .5) + t * (eg / 2 + .32), ZEMIN / 2, -.75), RENK.beton); } }
    // dişli korkuluk
    const dn = Math.round(L / 1.15); for (let k = 0; k < dn; k++) kutu(RENK.beyaz, L * (k + .5) / dn, GOVDE + .15, .62, H - GOVDE - .5, .4, -.22); kutu(RENK.beyaz, L / 2, H - .4, L, .4, .5, -.25);
    // çerçeveli düzgün ızgara
    const izgara = (s0, s1, y0, y1, adim, kat, cita, renk, d) => {
      const G = s1 - s0, m = Math.round(G / adim), w = G / m, h = (y1 - y0) / kat;
      for (let k = 0; k <= m; k++) kutu(renk, s0 + w * k, y0, cita, y1 - y0, d, -d / 2); for (let j = 0; j <= kat; j++) kutu(renk, (s0 + s1) / 2, y0 + h * j - cita / 2, G + cita, cita, d, -d / 2);
      for (let k = 0; k < m; k++) for (let j = 0; j < kat; j++) cam(s0 + w * (k + .5), y0 + h * j, w, h, -.46);
    };
    if (tur === 'sokak') {
      const kose = 5; for (const s of [kose / 2, L - kose / 2]) kutu(RENK.beyaz, s, BANT, kose, GOVDE - BANT, .5, -.25);
      izgara(kose, L - kose, BANT + .5, GOVDE - .3, 1.75, 5, .5, RENK.beyaz, .5);
      // dışarı taşan gri kat ve cam bandı
      const s0 = i === 9 ? 4 : 13, s1 = i === 9 ? L - 13 : L - 4, D = .95, G = s1 - s0, m = Math.round(G / 1.9);
      kutu(RENK.gri, L / 2, ZEMIN - .1, L + D * 2, 1, D + .4, D / 2 - .2); kutu(RENK.gri, L / 2, BANT - .75, L + D * 2, .9, D + .4, D / 2 - .2); kutu(RENK.gri, (s0 - D) / 2, ZEMIN, s0 + D, BANT - ZEMIN, D + .4, D / 2 - .2); kutu(RENK.gri, (s1 + L + D) / 2, ZEMIN, L - s1 + D, BANT - ZEMIN, D + .4, D / 2 - .2);
      for (let k = 0; k < m; k++) cam(s0 + G * (k + .5) / m, ZEMIN + .8, G / m, BANT - ZEMIN - 1.4, .5, .4);
      for (let k = 0; k <= m; k++) kutu(RENK.koyu, s0 + G * k / m, ZEMIN + .8, .13, BANT - ZEMIN - 1.4, .3, .6); kutu(RENK.koyu, (s0 + s1) / 2, ZEMIN + 3, G, .12, .28, .6);
      if (i === 0) plaka(6.8, ZEMIN + 1, 6.4, 3.2, D + .06); if (i === 9) plaka(L - 2.5, GOVDE - 3.3, 4.2, 2.1, .06);
    } else if (tur === 'avlu') {
      const m = Math.round(L / 3.2), w = L / m, kh = (GOVDE - ZEMIN - .5) / 4; kutu(RENK.beyaz, L / 2, ZEMIN, L, .75, .5, -.25);
      for (let j = 0; j < 4; j++) {
        let s = 0; const y = ZEMIN + .75 + j * kh, ph = 2.35, say = [];
        for (let k = 0; k < m; k++) { const g = [1.05, 1.35, 2.1][Math.floor(R() * 3)], c = w * (k + .5) + (j % 2 ? .55 : -.55) * (g < 2 ? 1 : .3); say.push([c, g]); }
        for (const [c, g] of say) {
          const sol = c - g / 2; if (sol > s) kutu(RENK.beyaz, (s + sol) / 2, y, sol - s, kh, .5, -.25); s = c + g / 2;
          const alt = j ? .75 : .1; kutu(RENK.dolgu, c, y, g, alt, .34, -.33); kutu(RENK.beyaz, c, y + alt + ph, g, kh - alt - ph, .5, -.25); cam(c, y + alt, g, ph, -.42);
          for (const t of [-1, 1]) kutu(RENK.koyu, c + t * (g / 2 - .05), y + alt, .1, ph, .2, -.36); for (const t of [0, .72, 1]) kutu(RENK.koyu, c, y + alt + t * (ph - .1), g, .1, .2, -.36); if (g > 2) kutu(RENK.koyu, c, y + alt, .1, ph, .2, -.36);
          if (!j) { for (const t of [.12, 1.05]) kutu(RENK.koyu, c, y + t, g + .16, .06, .06, .06); const pn = Math.round(g / .22); for (let p = 0; p <= pn; p++) kutu(RENK.koyu, c - g / 2 + g * p / pn, y + .12, .035, .95, .035, .06); }
        }
        if (s < L) kutu(RENK.beyaz, (s + L) / 2, y, L - s, kh, .5, -.25);
      }
    } else if (tur === 'izgara') { for (const s of [.5, L - .5]) kutu(RENK.beyaz, s, ZEMIN, 1, GOVDE - ZEMIN, .5, -.25); izgara(1, L - 1, ZEMIN + .6, GOVDE - .3, 2.4, 4, .6, RENK.kirik, .5); }
    else kutu(RENK.beyaz, L / 2, ZEMIN, L, GOVDE - ZEMIN, .5, -.25);
  });
  // avlu: çim ve alçak bitki
  const u = [.991, .135], v = [-.135, .991], c0 = [-586.2, 971.5], nokta = (s, t) => [c0[0] + u[0] * s + v[0] * t, c0[1] + u[1] * s + v[1] * t];
  ek(new THREE.BoxGeometry(6, .16, 78).rotateY(.1354).translate(c0[0], .03, -c0[1]), RENK.cim);
  for (let k = 0; k < 110; k++) { const p = nokta(1.2 + R() * 1.6, (R() - .5) * 76), s = .22 + R() * .26; if (Math.hypot(p[0] + 594, p[1] - 970) < 13) continue; ek(new THREE.IcosahedronGeometry(s, 0).scale(1, .8, 1).rotateY(R() * 6).translate(p[0], .1 + s * .5, -p[1]), RENK.cali); }
  const g = new THREE.Group(); g.name = 'basecamp1';
  const govde = new THREE.Mesh(topla(K, true), new THREE.MeshLambertMaterial({ vertexColors: true })); govde.castShadow = govde.receiveShadow = true;
  const cam = new THREE.Mesh(topla(CAM), new THREE.MeshLambertMaterial({ color: 0x4a6070 })), im = new THREE.MeshLambertMaterial({ color: 0x5a7080, emissive: 0xffc873, emissiveIntensity: 0 }), isik = new THREE.Mesh(topla(ISIK), im);
  isik.onBeforeRender = () => { im.emissiveIntensity = o.geceMi ? .85 : 0; }; g.add(govde, cam, isik);
  const tm = tabela(); for (const [a, e, n, ac, s, y, w, h, dis] of TAB) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tm); m.rotation.y = ac; m.position.set(a[0] + e[0] * s + n[0] * dis, y + h / 2, -(a[1] + e[1] * s + n[1] * dis)); g.add(m); }
  // görünmez kabuk: haritadaki tıklama ve vurgu çerçevesi için
  const yer = o.dizin.ozel.filter(y => y.bina === ID), kabuk = new THREE.Mesh(levha(0, 0, H), new THREE.MeshBasicMaterial()); kabuk.visible = false; kabuk.userData.yerler = yer; g.add(kabuk); if (yer.length) { o.secilebilir.push(kabuk); for (const y of yer) y.mesh = [kabuk, kabuk]; }
  o.sahne.add(g); o.golgeYenile(); o.ciz(); return g;
}
