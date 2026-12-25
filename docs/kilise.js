// Kościół św. Teresy od Dzieciątka Jezus i św. Jana Bosko (w103651313). Oranlar Vikipedi'deki kuzey cephesi fotoğrafına bakılarak çizildi; doğu, güney ve batı yüzleri tahmin.
import * as THREE from 'three';
import { birlestir } from './simgeler.js';

function doku(ciz, tekrar) { const c = document.createElement('canvas'); c.width = c.height = 256; ciz(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tekrar, 1 / tekrar); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
let r = 7; const R = () => (r = r * 16807 % 2147483647) / 2147483647;
const beton = g => {   // dökme beton: levha derzleri, yağmur izi, benek
  g.fillStyle = '#aaa69c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { g.fillStyle = R() > .5 ? 'rgba(255,250,235,.10)' : 'rgba(50,44,36,.10)'; g.fillRect(R() * 256, R() * 256, 1 + R() * 5, 1 + R() * 3); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,54,46,${.04 + R() * .07})`; g.fillRect(R() * 256, 0, 2 + R() * 9, 256); }
  g.fillStyle = 'rgba(60,52,42,.38)'; for (const y of [0, 85, 170]) g.fillRect(0, y, 256, 2); g.fillRect(0, 0, 2, 256); g.fillRect(128, 0, 2, 256);
}, bakir = g => {   // yeşermiş bakır
  g.fillStyle = '#6d938b'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(150,190,178,.16)', 'rgba(52,72,68,.18)', 'rgba(96,80,58,.10)'][i % 3]; g.fillRect(R() * 256, R() * 256, 3 + R() * 10, 12 + R() * 60); }
};
function uvKur(g) {   // doku metre cinsinden otursun
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const yat = Math.abs(n.getY(i)) > .7; uv[i * 2] = yat ? p.getX(i) : Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i); uv[i * 2 + 1] = yat ? p.getZ(i) : p.getY(i); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function kiliseKur(o) {
  let b = null; for (const z of o.veri) b ??= z.binalar.find(q => q.id === 'w103651313'); if (!b) return;
  const T = [], B = [], C = [], H = [], h = b.h, A = b.p.reduce((s, q, i) => { const w = b.p[(i + 1) % b.p.length]; return s + q[0] * w[1] - w[0] * q[1]; }, 0), P = A > 0 ? b.p : [...b.p].reverse();
  // binanın kendi eksenleri: u doğuya, v kuzeye
  const u = [.9915, .13], v = [-.13, .9915], Us = P.map(q => q[0] * u[0] + q[1] * u[1]), Vs = P.map(q => q[0] * v[0] + q[1] * v[1]), or = L => (Math.min(...L) + Math.max(...L)) / 2, cu = or(Us), cv = or(Vs);
  const nokta = (a, c) => [(cu + a) * u[0] + (cv + c) * v[0], (cu + a) * u[1] + (cv + c) * v[1]], [mx, my] = nokta(0, 0);
  const sekil = k => new THREE.Shape(P.map(q => new THREE.Vector2(mx + (q[0] - mx) * k, my + (q[1] - my) * k))), kat = (k, y, d) => new THREE.ExtrudeGeometry(sekil(k), { depth: d, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0);
  T.push(kat(1, 0, h), kat(1.012, 0, 1.1), kat(1.02, h - 3.4, .4), kat(1.03, h - .9, .9)); T.push(kat(.985, h, .12));
  // uzun yüzler: ince ayaklar arasında üç bölmeli ızgara pencere, kuzeyde sütunlu giriş
  for (let i = 0; i < P.length; i++) {
    const a = P[i], q = P[(i + 1) % P.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < 18) continue;
    const e = [dx / L, dy / L], n = [e[1], -e[0]], ac = Math.atan2(e[1], e[0]), kuzey = n[1] > .8, G = Math.min(L - 3, 23), kutu = (L2, s, y, w, hh, d, dis) => { const x = a[0] + e[0] * s + n[0] * dis, yy = a[1] + e[1] * s + n[1] * dis; L2.push(new THREE.BoxGeometry(w, hh, d).rotateY(ac).translate(x, y + hh / 2, -yy)); };
    const bas = kuzey ? 7 : 4.5, son = h - 3.9, m = L / 2;
    kutu(H, m, bas, G, son - bas, .12, .04); if (kuzey) kutu(H, m, 1.2, G, 5, .12, .04);
    for (let k = 0; k <= 3; k++) kutu(T, m - G / 2 + G * k / 3, kuzey ? 1.1 : bas - .4, .95, son - (kuzey ? 1.1 : bas - .4) + .4, .8, .3);
    for (let k = 0; k < 9; k++) if (k % 3) kutu(T, m - G / 2 + G * k / 9, bas, .45, son - bas, .5, .2);
    for (let k = 0; k <= 27; k++) if (k % 3) kutu(T, m - G / 2 + G * k / 27, bas, .1, son - bas, .25, .12);
    for (let k = 0; k < 9; k++) kutu(T, m, bas + (son - bas) * k / 9, G, k % 3 ? .12 : .42, k % 3 ? .25 : .5, k % 3 ? .12 : .2);
    if (kuzey) { for (let k = 1; k < 9; k++) if (k % 3) kutu(T, m - G / 2 + G * k / 9, 1.1, .55, 5.6, .6, .3); kutu(T, m, 6.2, G + 1, .8, .9, .3); for (let k = 0; k < 5; k++) kutu(T, m, 0, G + 2, 1.1 - k * .22, .9, .6 + k * .5); }
  }
  // kubbe: kasnak, sütunlar, nervürlü yarım küre, fener ve haç
  const sil = (L2, x, y, r1, r2, yk, hh, s = 24) => L2.push(new THREE.CylinderGeometry(r1, r2, hh, s).translate(x, yk + hh / 2, -y));
  function kubbe(x, y, r, y0, kas, sutun, dik, acik) {
    sil(T, x, y, r * 1.12, r * 1.16, y0, kas * .1); const g0 = y0 + kas * .1, gh = kas * .78;
    if (acik) sil(H, x, y, r * .45, r * .45, g0, gh, 12); else sil(H, x, y, r * .97, r * .97, g0, gh, 40);
    for (let i = 0; i < sutun; i++) { const t = i * Math.PI * 2 / sutun, w = acik ? r * .2 : r * .16; T.push(new THREE.BoxGeometry(w, gh, w * (acik ? 1 : 1.1)).rotateY(-t).translate(x + Math.cos(t) * r * .95, g0 + gh / 2, -y + Math.sin(t) * r * .95)); }
    sil(T, x, y, r * 1.14, r * 1.05, g0 + gh, kas * .12, 32); const k0 = y0 + kas;
    C.push(new THREE.SphereGeometry(r * 1.02, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, dik, 1).translate(x, k0, -y));
    for (let i = 0; i < (acik ? 6 : 14); i++) C.push(new THREE.TorusGeometry(r * 1.025, r * .014, 4, 18, Math.PI).rotateY(i * Math.PI / (acik ? 6 : 14)).scale(1, dik, 1).translate(x, k0, -y));
    const t0 = k0 + r * dik * .96, fr = r * .22, fh = r * .52; sil(H, x, y, fr * .7, fr * .7, t0, fh, 12); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; T.push(new THREE.BoxGeometry(fr * .26, fh, fr * .26).rotateY(-t).translate(x + Math.cos(t) * fr * .9, t0 + fh / 2, -y + Math.sin(t) * fr * .9)); }
    sil(T, x, y, fr * 1.2, fr * 1.1, t0 + fh, fr * .22, 16); C.push(new THREE.SphereGeometry(fr * 1.05, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, t0 + fh + fr * .22, -y));
    const c0 = t0 + fh + fr * 1.2, ch = r * .34, cw = Math.max(.16, r * .025); B.push(new THREE.BoxGeometry(cw, ch, cw).translate(x, c0 + ch / 2, -y), new THREE.BoxGeometry(ch * .62, cw, cw).translate(x, c0 + ch * .68, -y));
  }
  sil(T, mx, my, 11.4, 11.8, h, 1.6, 8); kubbe(mx, my, 9.6, h + 1.4, 11, 24, .92, false);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const [x, y] = nokta(s * 14.6, t * 15.2); T.push(new THREE.BoxGeometry(8, 1.2, 8).rotateY(.13).translate(x, h + .6, -y)); kubbe(x, y, 3.1, h + 1.1, 5.6, 10, 1, true); }
  const g = new THREE.Group(), ek = (L, m) => { const k = new THREE.Mesh(uvKur(birlestir(L)), m); k.castShadow = k.receiveShadow = true; g.add(k); };
  ek(T, new THREE.MeshLambertMaterial({ map: doku(beton, 4) })); ek(C, new THREE.MeshLambertMaterial({ map: doku(bakir, 7) })); ek(H, new THREE.MeshLambertMaterial({ color: 0x343d42 })); ek(B, new THREE.MeshLambertMaterial({ color: 0x2b2b2d }));
  g.name = 'teresa'; o.sahne.add(g); o.ciz(); return g;
}
