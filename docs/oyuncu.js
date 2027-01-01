import { carpismaKur, arabaKutu } from './carpisma.js';
import { yapilar } from './tarihi.js';
import { odaBagla } from './oda.js';
import { emoteKur } from './emote.js';
// Oynanış: karakter, çarpışma, araçlar, tramvay, iç mekânlar, görevler, dokunmatik kontrol
import * as THREE from 'three';
import { mat as malz } from './malzeme.js';
import { arabaYap, arabaBoy, KLASIK, ADLAR, tramDisi, parkKur } from './tasit.js';
import { tabelaKur, duvar } from './tabela.js';
import { yayaKur } from './yayalar.js';
import { trafikAg } from './trafik.js';
import { trafikSahne } from './trafikgorunum.js';
import { esyaKur } from './esya.js';
import { kafeKur } from './kafeler.js';
import { istasyonKur } from './istasyon.js';
import { introKur } from './intro.js';
import { gozKur } from './goz.js';
import { gozSur, kusSur, sanziman, ROLANTI } from './surus.js';
import { tramIciKur } from './tramici.js';
const o = window.oyun, $ = s => document.querySelector(s), V3 = THREE.Vector3, dokunmatik = matchMedia('(pointer:coarse)').matches;
const lam = c => malz({ color: c });
const matHavuz = new Map(), paylasMat = new Set();
const lamOrtak = c => { let m = matHavuz.get(c); if (!m) { m = malz({ color: c }); matHavuz.set(c, m); paylasMat.add(m); } return m; };
const siluet = new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: .55, depthFunc: THREE.GreaterDepth, depthWrite: false });
paylasMat.add(siluet);
const kutuG = new THREE.BoxGeometry(1, 1, 1);
function kutu(g, w, h, d, x, y, z, m, gz) { const k = new THREE.Mesh(gz || kutuG, m.isMaterial ? m : lam(m)); k.scale.set(w, h, d); k.position.set(x, y, z); g.add(k); return k; }
const golgeGeo = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), golgeMat = new THREE.MeshBasicMaterial({ color: 0x080b16, transparent: true, opacity: .35, depthWrite: false });
paylasMat.add(golgeMat);
const golge = r => { const m = new THREE.Mesh(golgeGeo, golgeMat); m.scale.set(r, 1, r); m.position.y = .42; return m; };

/* ---------- Karakter ---------- */
const SEC = { ten: ['#f2c9a1', '#d9a273', '#a9744f', '#6f4a35'], sac: ['#2b2320', '#6b4226', '#c98f3c', '#a33b24', '#d8d4cc'], ust: ['#c8372d', '#2f62b8', '#2c8a57', '#e0a03a', '#6b4aa0', '#30343f'], alt: ['#2b3a5c', '#3a3a3a', '#8a7452'], bas: ['Yok', 'Bere', 'Şapka'], cins: ['Kadın', 'Erkek'], boy: ['Kısa', 'Uzun', 'At kuyruğu'] };
const kure = new THREE.SphereGeometry(.5, 14, 10), kapsul = new THREE.CapsuleGeometry(.5, .6, 4, 10);
function karakterYap(a, sil) {
  const g = new THREE.Group(), ic = new THREE.Group(), ten = lamOrtak(a.ten), ust = lamOrtak(a.ust), alt = lamOrtak(a.alt), sac = lamOrtak(a.sac), goz = lamOrtak(0x20202a), ayakkabi = lamOrtak(0xf0f0f0), ponpon = lamOrtak(0xffffff); g.add(ic);
  const kadin = a.cins === 'Kadın', boy = a.boy || 'Kısa', sapkali = a.bas === 'Bere' || a.bas === 'Şapka';
  if (kadin) { kutu(ic, .64, .56, .44, 0, 1.18, 0, ust, kapsul); kutu(ic, .72, .42, .5, 0, .84, 0, ust, kure); } else kutu(ic, .78, .62, .5, 0, 1.12, 0, ust, kapsul); kutu(ic, .82, .82, .78, 0, 2.02, 0, ten, kure);
  for (const x of [-.15, .15]) kutu(ic, .09, .13, .05, x, 2.04, .38, goz, kure);
  if (kadin) for (const x of [-1, 1]) { const k = kutu(ic, .11, .03, .03, x * .16, 2.125, .365, goz); k.rotation.z = x * .35; }   // kirpik
  if (boy === 'Uzun') { kutu(ic, .84, .72, .34, 0, 1.6, -.3, sac, kapsul); for (const x of [-.4, .4]) kutu(ic, .2, .56, .3, x, 1.72, .02, sac, kapsul); }
  if (boy === 'At kuyruğu') { kutu(ic, .26, .26, .26, 0, 2.2, -.52, ust, kure); const k = kutu(ic, .28, .52, .26, 0, 1.82, -.66, sac, kapsul); k.rotation.x = .25; }
  if (!sapkali) { kutu(ic, .9, .62, .88, 0, 2.24, -.07, sac, kure); kutu(ic, .8, .7, .4, 0, 2, -.24, sac, kure); }
  else { kutu(ic, .86, .6, .5, 0, 1.98, -.2, sac, kure); kutu(ic, .92, .6, .9, 0, 2.3, -.02, ust, kure); if (a.bas === 'Bere') kutu(ic, .22, .22, .22, 0, 2.64, 0, ponpon, kure); else kutu(ic, .7, .07, .6, 0, 2.22, .45, ust); }
  const uzuv = (x, y, w, h, m, uc) => { const p = new THREE.Group(); p.position.set(x, y, 0); kutu(p, w, h, w, 0, -h / 2, 0, m); kutu(p, w * 1.1, .15, w * (uc === ten ? 1.1 : 1.6), 0, -h - .02, uc === ten ? 0 : .06, uc); ic.add(p); return p; };
  g.uz = [uzuv(-.2, .78, .24, .64, alt, ayakkabi), uzuv(.2, .78, .24, .64, alt, ayakkabi), uzuv(-.47, 1.46, .19, .56, ust, ten), uzuv(.47, 1.46, .19, .56, ust, ten)];
  if (sil) { const hepsi = []; ic.traverse(m => m.isMesh && hepsi.push(m)); for (const m of hepsi) { const s = new THREE.Mesh(m.geometry, siluet); s.renderOrder = 4; m.add(s); } }
  g.ic = ic; g.scale.setScalar(1.5); return g;
}
const adim = (g, f, k = .75) => { const s = Math.sin(f) * k; g.uz[0].rotation.x = s; g.uz[1].rotation.x = -s; g.uz[2].rotation.x = -s; g.uz[3].rotation.x = s; g.ic.position.y = Math.abs(Math.cos(f)) * .08 * (k > 0); };

/* ---------- Şehir verisi: çarpışma ızgarası ---------- */
const { binalar, binada, dolu, kenar, yakinYol, adimAt, kurtar, inis, acik, arabaKoy, arabaSil, yakinAraba, zeminY, arabada, arabaIt, yolAcik } = carpismaKur(o.veri);
const yerler = new Map(o.dizin.ozel.map(y => [y.ad, y]));
for (const y of yerler.values()) { y.b = binalar.get(y.bina); const w = duvar(y.b, y.p); y.kapi = w ? yakinYol(w.a[0] + w.dx * w.t + w.nx * 6, w.a[1] + w.dy * w.t + w.ny * 6) : yakinYol(...y.p); }   // kapı, kameranın gördüğü cephede
const yolAgi = trafikAg(o.trafikVeri);
tabelaKur(o, binalar, (x, y) => dolu(x, y)); o.park = parkKur(o.veri, o.sahne, { dolu, yolAcik: k => yolAcik(k) && !yolAgi.kutuda(k), bosYer: [...yerler.values()].map(y => [...y.kapi, 7]) });

/* ---------- Oyuncu ve durum ---------- */
let kayit = {}; try { kayit = JSON.parse(localStorage.erasmusOyun || '{}'); } catch { }
let gorunum = kayit.gorunum || { ad: '', ten: SEC.ten[0], sac: SEC.sac[1], ust: SEC.ust[1], alt: SEC.alt[0], bas: 'Yok', cins: 'Erkek', boy: 'Kısa' }, gorev = kayit.gorev || 0, adimNo = kayit.adim || 0;
if (!SEC.bas.includes(gorunum.bas)) gorunum.bas = 'Yok'; gorunum.cins ||= 'Erkek'; gorunum.boy ||= 'Kısa';   // eski kayıtlar
const kaydet = () => { try { localStorage.erasmusOyun = JSON.stringify({ gorunum, gorev, adim: adimNo }); } catch { } };
const ben = { x: 0, y: 0, aci: 0, faz: 0, arac: null, tram: null, oda: null, hiz: 0, dir: 0, vites: 0, devir: ROLANTI, vt: 0, gaz: 0, fren: 0, carpma: 0, iniyor: false, vx: 0, vy: 0, h: .1 }; let oyunda = false, kr = null;
function giydir() { if (kr) o.sahne.remove(kr); kr = karakterYap(gorunum, true); kr.add(golge(.55)); o.sahne.add(kr); }

/* ---------- Bisiklet ve araba ---------- */
const teker = new THREE.TorusGeometry(.42, .06, 6, 16).rotateY(Math.PI / 2), silindir = new THREE.CylinderGeometry(.5, .5, 1, 12).rotateZ(Math.PI / 2);
const HIZ = { yaya: 9, bisiklet: 17, araba: 32 }, araclar = [];
const TUR_RENK = new Map(KLASIK.map(([t, r]) => [r, t])), arabaTuru = renk => TUR_RENK.get(renk) || 'polonez';
function aracYap(tur, renk, tip) {
  const g = new THREE.Group();
  if (tur === 'bisiklet') { const m = lam(renk); for (const z of [-.62, .62]) kutu(g, 1, 1, 1, 0, .5, z, 0x1f2430, teker); kutu(g, .08, .08, 1.1, 0, .82, 0, m); const e = kutu(g, .08, .6, .08, 0, .8, -.3, m); e.rotation.x = .3; kutu(g, .2, .08, .36, 0, 1.13, -.38, 0x20242e); kutu(g, .08, .65, .08, 0, .92, .55, m); kutu(g, .66, .07, .07, 0, 1.24, .5, 0x20242e); g.add(golge(.7)); }
  else return arabaYap(tip || arabaTuru(renk), renk);
  g.scale.setScalar(1.5); return g;
}
function aracKoy(tur, x, y, renk, aci = 0, tip = tur === 'araba' ? arabaTuru(renk) : '') { const a = { tur, tip, x, y, aci, renk, ad: ADLAR[tip], g: aracYap(tur, renk, tip) }; a.g.position.set(x, zeminY(x, y), -y); a.g.rotation.y = aci; o.sahne.add(a.g); araclar.push(a); return a; }
// Boş duran binilebilir arabalar da engeldir; gelmekte olan ve oyuncunun sürdüğü değildir
arabaKoy(o.park.yerler.map(a => a.kutu), () => [...araclar.filter(a => a.tur === 'araba' && a !== ben.arac && !a.gel).map(a => Object.assign(arabaKutu(a.x, a.y, a.aci, arabaBoy(a.tip)), { arac: a })), ...trafik?.kutular || []]);
let trafik = null;
const bos = (x, y, r, yolDisi) => { for (let i = 0; i < 40; i++) { const a = i * 2.4, d = r + i * .35, q = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (!dolu(...q) && !arabada(...q, 2.3) && !(yolDisi && yolAgi.seritte(...q, 3.8)) && !araclar.some(v => Math.hypot(v.x - q[0], v.y - q[1]) < 4)) return q; } return [x, y]; };
[...yerler.values()].forEach((y, i) => { const q = bos(...y.kapi, 4, true); aracKoy('bisiklet', q[0], q[1], [0xe07a2f, 0x2f8f6b, 0x3a6fc4][i % 3], i); if (i % 2 === 0) { const r = bos(...y.kapi, 9, true); aracKoy('araba', r[0], r[1], KLASIK[(i >> 1) % KLASIK.length][1], i * .8); } });

/* ---------- Araba çağırma: en yakın boş araba yoldan gelir ---------- */
function cagirilabilir() { return !ben.oda && !ben.arac && !ben.tram && !araclar.some(a => a.gel); }
const yolBos = (p, u) => { const n = Math.ceil(Math.hypot(p[0] - u[0], p[1] - u[1])); for (let i = 0; i <= n; i++) if (arabada(p[0] + (u[0] - p[0]) * i / n, p[1] + (u[1] - p[1]) * i / n, 1.05)) return false; return true; };   // çağrılan araba park edenlerin içinden geçmesin
function arabaCagir() {
  if (!cagirilabilir()) return; const u = yakinYol(ben.x, ben.y); let bas = u, son = u;
  if (Math.hypot(u[0] - ben.x, u[1] - ben.y) > 60) return bildir('Buraya yol yok, bir sokağa yaklaş');
  if (dolu(...u)) return bildir("Bir sokağa yaklaş");
  let puan = 0; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = yakinYol(u[0] + Math.cos(a) * 48, u[1] + Math.sin(a) * 48), d = Math.hypot(p[0] - u[0], p[1] - u[1]); if (d > puan && d < 75 && acik(p, u) && yolBos(p, u)) { puan = d; bas = p; } }
  if (puan > 8) { const k = 3.2 / puan; son = [u[0] + (bas[0] - u[0]) * k, u[1] + (bas[1] - u[1]) * k]; }   // oyuncunun üstünde değil, az önünde durur
  const a = araclar.filter(v => v.tur === 'araba').sort((p, q) => Math.hypot(p.x - ben.x, p.y - ben.y) - Math.hypot(q.x - ben.x, q.y - ben.y))[0];
  a.g.userData.tasit?.yakin(true); a.g.userData.tasit?.sur(true); a.gel = { bas, son, t: 0, sure: Math.max(.8, puan / 17) }; bildir('Araban geliyor');
}
function gelenKare(dt) {
  for (const a of araclar) if (a.gel) {
    const g = a.gel, dx = g.son[0] - g.bas[0], dy = g.son[1] - g.bas[1]; g.t = Math.min(1, g.t + dt / g.sure); const e = 1 - (1 - g.t) ** 2;
    a.x = g.bas[0] + dx * e; a.y = g.bas[1] + dy * e; if (Math.hypot(dx, dy) > 1) a.aci = Math.atan2(dx, -dy); a.g.position.set(a.x, zeminY(a.x, a.y), -a.y); a.g.rotation.y = a.aci; if (g.t >= 1) { a.gel = null; a.g.userData.tasit?.sur(false); bildir('Araban geldi'); }
  }
}

/* ---------- Tramvay: ray ağında gezer, duraklarda bekler ---------- */
const ray = [], dugum = new Map(), dk = p => Math.round(p[0]) + ',' + Math.round(p[1]);
for (const z of o.veri) for (const p of z.tramvay) { let L = 0; const u = [0]; for (let i = 1; i < p.length; i++) u.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); if (L < 1) continue; const e = { p, u, L }; ray.push(e); for (const k of [dk(p[0]), dk(p.at(-1))]) dugum.get(k)?.push(e) ?? dugum.set(k, [e]); }
const duraklar = o.veri.flatMap(z => z.mekanlar.filter(m => m.tur === 'durak')), tramlar = [];
const nokta = (e, s) => { let i = 1; while (i < e.u.length - 1 && e.u[i] < s) i++; const t = (s - e.u[i - 1]) / (e.u[i] - e.u[i - 1] || 1), a = e.p[i - 1], b = e.p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]]; };
function ilerle(t, m) {
  t.s += m * t.yon;
  while (t.s < 0 || t.s > t.e.L) {
    const son = t.s > t.e.L, fazla = son ? t.s - t.e.L : -t.s, uc = son ? t.e.p.at(-1) : t.e.p[0], n = nokta(t.e, son ? t.e.L : 0), D = [n[2] * t.yon, n[3] * t.yon], dl = Math.hypot(...D) || 1;
    let en = null; for (const e of dugum.get(dk(uc)) || []) if (e !== t.e) { const bas = dk(e.p[0]) === dk(uc), q = nokta(e, bas ? 0 : e.L), y = bas ? 1 : -1, c = (q[2] * D[0] + q[3] * D[1]) * y / (dl * (Math.hypot(q[2], q[3]) || 1)); if (c > .3) { const puan = c + Math.random() * .35; if (!en || puan > en.puan) en = { e, y, puan }; } }
    if (!en) { t.yon *= -1; t.s = son ? t.e.L - fazla : fazla; t.iz.length = 0; if (t.e.L < fazla) t.s = t.e.L / 2; return; }
    t.e = en.e; t.yon = en.y; t.s = en.y > 0 ? fazla : en.e.L - fazla;
  }
}
const uzunRay = [...ray].sort((a, b) => b.L - a.L);
for (let i = 0; i < Math.min(14, ray.length); i++) {
  const g = [0, 1].map(k => { const v = new THREE.Group(), dis = tramDisi(k); v.add(dis); v.userData.dis = dis; v.scale.setScalar(1.25); o.sahne.add(v); return v; });
  tramlar.push({ e: uzunRay[i * 3 % uzunRay.length], s: 5, yon: 1, bekle: 0, hiz: 0, kal: 0, yonu: [1, 0], sonDurak: null, iz: [], g, x: 0, y: 0 });
}
// Yakındaki tramvay kırmızıda ve önü kapalıyken yavaşlayıp durur
function tramHiz(t, dt) {
  const [, , a, b] = nokta(t.e, t.s), l = Math.hypot(a, b) || 1; t.yonu = [a / l * t.yon, b / l * t.yon]; let v = 17;
  if (trafik && oyunda && Math.hypot(t.x - ben.x, t.y - ben.y) < 230) {
    const onde = m => { const s = t.s + m * t.yon, k = Math.max(0, Math.min(t.e.L, s)), q = nokta(t.e, k), f = Math.abs(s - k); return [q[0] + t.yonu[0] * f, q[1] + t.yonu[1] * f]; };
    const m = trafik.tramOnu(t, onde, t.hiz * t.hiz / 5 + 8); v = Math.min(v, Math.sqrt(5 * Math.max(0, m - 1)));
  }
  if (v < .4) v = 0; t.hiz = v > t.hiz ? Math.min(v, t.hiz + 2.4 * dt) : Math.max(v, t.hiz - 6 * dt); return t.hiz;
}
function tramKare(dt) {
  for (const t of tramlar) {
    if (t.bekle > 0) { t.bekle -= dt; t.hiz = 0; } else {
      ilerle(t, tramHiz(t, dt) * dt); const [x, y] = nokta(t.e, t.s); t.x = x; t.y = y; if (!t.iz.length || Math.hypot(t.iz[0][0] - x, t.iz[0][1] - y) > 1) { t.iz.unshift([x, y]); if (t.iz.length > 40) t.iz.pop(); }
      const d = duraklar.find(d => Math.hypot(d.p[0] - x, d.p[1] - y) < 9); if (d && d.ad !== t.sonDurak) { t.sonDurak = d.ad; t.bekle = 5; tramici.durakOldu(t, d); }
    }
    const yer = m => t.iz[Math.min(t.iz.length - 1, m)] || [t.x, t.y];
    [[0, 14], [16, 30]].forEach(([a, b], i) => { const A = i ? yer(a) : [t.x, t.y], B = yer(b), v = t.g[i]; v.position.set((A[0] + B[0]) / 2, .4, -(A[1] + B[1]) / 2); if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 2) v.rotation.y = Math.atan2(A[0] - B[0], -(A[1] - B[1])); v.visible = t.iz.length > b * .6; });
  }
}

trafik = trafikSahne({ o, ag: yolAgi, ben, araclar, tramlar, zeminY, dolu });
let esya = null; const yayaSistemi = yayaKur({ o, karakterYap, adim, SEC, golge, trafik });

/* ---------- İç mekânlar ---------- */
const ODA = new V3(20000, 0, 0); let odaG = null, odaIsik = [];
const GECE_TEMA = {
  'Indeks': [0x252d3f, 0x592d34, 0x323b52],
  'El Cubano': [0x945232, 0xd45b36, 0xde8e3a],
  'Pub Biblioteka': [0x4d3422, 0x5e242a, 0x224234],
  'Prywatka': [0x161228, 0x28174a, 0x1e1842],
  "Lordi's": [0x12141e, 0x1b1e2e, 0x221b30],
};
function odaKur(y) {
  const g = new THREE.Group(), buyuk = y.ad === "Lordi's";
  const W = y.tur === 'yurt' ? 13 : buyuk ? 28 : 22, D = y.tur === 'yurt' ? 11 : buyuk ? 22 : 17, E = [], engel = [], donen = [];
  g.position.copy(ODA); odaIsik = [];
  const T = y.tur === 'gece' ? (GECE_TEMA[y.ad] || [0x2c2438, 0x3b2a4d, 0x4a2b4a]) : { yurt: [0xb98a5a, 0xe8dfcf, 0xcfdcea], market: [0xdadde0, 0xf4f4f0, 0xe6ebe4], okul: [0xa88b68, 0xeceae2, 0xd9e2e4], kafe: [0x9a6b42, 0xc98a5e, 0xe9dcc6] }[y.tur];
  kutu(g, W, .4, D, 0, -.2, 0, T[0]); for (let i = 0; i < W; i += 2) kutu(g, .05, .02, D, i - W / 2, .01, 0, new THREE.Color(T[0]).multiplyScalar(.82).getHex());
  kutu(g, W, 6, .4, 0, 3, -D / 2, T[1]); kutu(g, .4, 6, D, -W / 2, 3, 0, T[2]);
  const es = (w, h, d, x, z, c, k = true) => { const m = kutu(g, w, h, d, x, h / 2, z, c); if (k) engel.push([x - w / 2 - .5, z - d / 2 - .5, x + w / 2 + .5, z + d / 2 + .5]); return m; };
  const nk = (tur, x, z, metin) => { E.push({ tur, x, z, metin }); const h = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5c542 })); h.position.set(x, .05, z); g.add(h); };
  const kisi = (x, z, aci, i, yy = 0) => { const k = karakterYap({ ten: SEC.ten[i % 4], sac: SEC.sac[i % 5], ust: SEC.ust[(i * 2 + 1) % 6], alt: SEC.alt[i % 3], bas: SEC.bas[i % 3], cins: SEC.cins[i % 2], boy: i % 2 ? 'Kısa' : SEC.boy[1 + (i >> 1) % 2] }); k.position.set(x, yy, z); k.rotation.y = aci; g.add(k); return k; };
  const parlak = c => new THREE.MeshBasicMaterial({ color: c });
  const dans = []; let karaokeci = null;
  const ozelOda = kafeKur(y, { kutu, es, nk, kisi, parlak, lam, kure, engel, odaIsik, donen, dans, W, D, g });
  if (y.tur === 'yurt') { es(3, .9, 6, -4.6, -1.8, 0x8a5f3c); es(2.8, .4, 5.8, -4.6, -1.8, 0x5a86c8, false).position.y = 1.1; es(2, .4, 1.1, -4.6, -4.1, 0xffffff, false).position.y = 1.45; es(4.5, 1.8, 1.8, 2, -4.3, 0xa87c4f); es(1.4, 1, .15, 2, -4.4, 0x20242e, false).position.y = 2.4; es(1.2, 1, 1.2, 2, -2.4, 0x3a4458); es(2.4, 4.4, 1.5, 5, -4.4, 0x9a6d45); kutu(g, 3.4, 2.6, .1, 2, 3.7, -D / 2 + .25, parlak(0x9cc4ea)); es(1.4, 1.6, .9, -1.9, 1, 0xc8372d); nk('yatak', -2, -1.2, 'Yatağın yanına yerleş'); nk('masa', 3.6, -2.4, 'Masaya otur'); }
  if (y.tur === 'market' && /Nano/.test(y.ad)) {   // kasiyersiz: turnike, tavanda kameralar, duvar boyu dolaplar
    es(17, 3, 1.6, 0, -7, 0x12351f); for (let k = 0; k < 48; k++) { const r = kutu(g, .55, .6, .4, -7.8 + (k % 16) * 1.04, .7 + Math.floor(k / 16) * .95, -6.1, [0xd9382c, 0xf2b52c, 0x3a9a55, 0x2f62b8, 0xe9e4d8][(k * 7) % 5]); r.scale.z = .5; }
    es(1.6, 1.6, 6, -4, 0, 0xc9ced4); es(1.6, 1.6, 6, 2, 0, 0xc9ced4); for (const x of [-6, -1, 4]) kutu(g, .5, .3, .5, x, 4.6, -3, 0x1b1d24);
    for (const x of [5.4, 8]) es(.35, 1.3, 1.6, x, 4.4, 0x3ecf4a); kutu(g, 1.2, .8, .1, 9.4, 1.9, 4.4, new THREE.MeshBasicMaterial({ color: 0x7dff3a }));
    kisi(-1, 2.6, 2, 1); nk('raf', -1, -4.2, 'Raftan al'); nk('kasa', 6.7, 5.6, 'Al ve çık: kasa yok');
  } else if (y.tur === 'market') { for (let i = 0; i < 3; i++) { es(1.6, 3, 8, -6 + i * 4.6, -2.6, 0xc9ced4); for (let k = 0; k < 30; k++) { const r = kutu(g, .5, .5, .5, -6 + i * 4.6 + .85, .6 + (k % 3) * .95, -6 + Math.floor(k / 3) * .8, [0xd9382c, 0xf2b52c, 0x3a9a55, 0x2f62b8, 0xe9e4d8][(k * 7 + i) % 5]); r.scale.z = .6; } } es(4, 1.7, 1.6, 5.5, 4.6, /abka/.test(y.ad) ? 0x1f8a3f : /Lidl/.test(y.ad) ? 0x1f4fa8 : 0xc8202a); kisi(5.5, 2.9, 0, 3); kisi(-1.2, 3, 2, 1); nk('raf', 1.2, -1, 'Raftan al'); nk('kasa', 5.5, 6.6, 'Kasada öde'); }
  if (y.tur === 'okul') { for (let i = 0; i < 6; i++) { es(3.4, 1.7, 1.6, -5 + (i % 3) * 5.4, -1.6 + Math.floor(i / 3) * 4.6, 0xb08a5c); } es(8, 3, .2, 0, -D / 2 + .4, 0x2f5a48, false).position.y = 3.2; for (let i = 0; i < 3; i++) es(1.3, 4, 3.4, -W / 2 + 1, -5 + i * 4.4, 0x7a5638); kisi(-5, .4, Math.PI, 0); kisi(5.8, 5, Math.PI, 4); kisi(1.8, -6.2, 0, 2); nk('masa', .4, .6, 'Masaya otur'); }
  if (!ozelOda && y.tur === 'gece') {
    const siseler = (x, z0, n, renkler) => { for (let i = 0; i < n; i++) kutu(g, .28, .78, .28, x, 2.5 + (i % 2) * 1.25, z0 + Math.floor(i / 2) * 1.15, parlak(renkler[i % renkler.length])); };
    if (y.ad === 'Indeks') {
      // Öğrenci kulübü: karaoke sahnesi + iki yeşil çuhalı bilardo masası
      es(2.2, 2.2, 8.4, -8.6, -1.6, 0x5c3b28); siseler(-10.4, -5.2, 12, [0xf2b52c, 0x4ec27a, 0xe05a50, 0x59b6e8]);
      es(7.6, .8, 3.0, 3.5, -6.5, 0x3b2230); kutu(g, 7.6, .12, .12, 3.5, .82, -5.0, parlak(0x30e8ff));
      for (const x of [-1.2, 8.2]) es(1.2, 3.2, 1.2, x, -6.8, 0x161820);
      kutu(g, 6.6, 2.6, .14, 3.5, 3.8, -D / 2 + .28, parlak(0x30e8ff));
      kutu(g, 6.2, 2.2, .16, 3.5, 3.8, -D / 2 + .33, parlak(0x0d1f3a));
      for (let i = 0; i < 6; i++) { const m = parlak(0x30e8ff); kutu(g, 4.4 - (i % 3) * 1.1, .16, .1, 3.5 - (i % 2) * .4, 3.0 + i * .32, -D / 2 + .42, m); odaIsik.push({ m, mod: 'karaoke', i }); }
      for (const mx of [1.4, 5.8]) { kutu(g, .09, 1.8, .09, mx, 1.7, -5.5, 0xc8ccd6); kutu(g, .26, .26, .26, mx, 2.65, -5.5, 0x1c1e26, kure); }
      const bilardo = (bx, bz) => {
        engel.push([bx - 2.6, bz - 1.75, bx + 2.6, bz + 1.75]);
        for (const dx of [-1.8, 1.8]) for (const dz of [-.95, .95]) kutu(g, .26, 1.2, .26, bx + dx, .6, bz + dz, 0x4a2917);
        kutu(g, 4.2, .34, 2.5, bx, 1.25, bz, 0x5e341d);
        kutu(g, 3.7, .08, 2.0, bx, 1.44, bz, 0x1d964e);
        for (const dx of [-1.8, 0, 1.8]) for (const dz of [-.95, .95]) kutu(g, .22, .1, .22, bx + dx, 1.45, bz + dz, 0x121418);
        kutu(g, .18, .18, .18, bx - 1.0, 1.56, bz, 0xf8f8f5, kure);
        [[.5, 0, 0xe0342c], [.72, -.14, 0xf2c630], [.72, .14, 0x2b62c8], [.94, -.26, 0x18181e], [.94, 0, 0xd85090], [.94, .26, 0x2c9a54]].forEach(([ox, oz, c]) => kutu(g, .18, .18, .18, bx + ox, 1.56, bz + oz, c, kure));
        kutu(g, 2.4, .06, .06, bx - .3, 1.5, bz + 1.15, 0xd4ad74);
        kutu(g, .06, 1.5, .06, bx, 5.2, bz, 0x262830); kutu(g, 2.4, .4, .75, bx, 4.35, bz, 0x1e6b3a); kutu(g, 2.1, .08, .55, bx, 4.14, bz, parlak(0xfff1c4));
      };
      bilardo(.2, 1.0); bilardo(6.4, 1.0); bilardo(7.6, 5.7);
      // Eski usul pub: ahşap lambri, neon tabela, posterler, ampul dizisi, localar ve pizza
      kutu(g, W, 1.9, .12, 0, .95, -D / 2 + .24, 0x4d2e1d); kutu(g, .12, 1.9, D, -W / 2 + .24, .95, 0, 0x4d2e1d);
      kutu(g, W, .14, .26, 0, 1.95, -D / 2 + .28, 0x2f1b10); kutu(g, .26, .14, D, -W / 2 + .28, 1.95, 0, 0x2f1b10);
      const yazi = (metin, en, renk, x, yy, z, aci) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); q.font = '900 92px "Arial Black",Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = renk; q.shadowBlur = 24; q.fillStyle = renk; for (let i = 0; i < 2; i++) q.fillText(metin, 256, 68, 470); const m = new THREE.Mesh(new THREE.PlaneGeometry(en, en / 4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); m.position.set(x, yy, z); m.rotation.y = aci; g.add(m); };
      yazi('INDEKS', 6, '#ffb52e', -5.6, 4.2, -D / 2 + .32, 0); yazi('PIZZA', 3.2, '#ff5a4a', -W / 2 + .34, 4.6, 5.2, Math.PI / 2);
      [[3.6, 0xc8412f], [5.2, 0xe0b040], [6.8, 0x3b7f8c]].forEach(([z, c]) => { kutu(g, .06, 1.35, 1.05, -W / 2 + .3, 3.1, z, 0x21160f); kutu(g, .06, 1.15, .85, -W / 2 + .34, 3.1, z, c); kutu(g, .05, .3, .5, -W / 2 + .38, 3.2, z, 0xf2e8d2); });
      for (let i = 0; i < 22; i++) { const m = parlak(0xffd27a), arka = i < 13, t = arka ? i / 12 : (i - 13) / 8; kutu(g, .17, .22, .17, arka ? -W / 2 + .8 + t * (W - 1.6) : -W / 2 + .5, 5.55 - Math.sin(t * Math.PI * 3) ** 2 * .35, arka ? -D / 2 + .5 : -D / 2 + 1 + t * (D - 2), m, kure); odaIsik.push({ m, mod: 'mum', i }); }
      es(.7, 1.9, 4.2, -10.2, 5.2, 0x6b2a22); es(1.5, 1.1, 2.6, -8.6, 5.2, 0x5c3b28); kutu(g, .8, .9, 3.6, -9.6, .45, 5.2, 0x7d342a);
      const pizza = (x, yy, z) => { const d = (r, h2, c, dy) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h2, 18), lam(c)); m.position.set(x, yy + dy, z); g.add(m); }; d(.56, .05, 0xd9d4c8, 0); d(.48, .07, 0xc98a3c, .05); d(.41, .08, 0xf0c04a, .06); for (let k = 0; k < 6; k++) kutu(g, .13, .05, .13, x + Math.cos(k * 1.05) * .24, yy + .12, z + Math.sin(k * 1.05) * .24, 0xb5281e, kure); };
      pizza(-8.6, 1.13, 5.7); pizza(-8.4, 2.23, 1.2); for (const [x, yy, z] of [[-8.3, 1.4, 4.6], [-8.9, 1.4, 4.9], [-8.2, 2.5, -.6], [-8.2, 2.5, -3.2]]) { kutu(g, .24, .5, .24, x, yy, z, 0xe8a22c); kutu(g, .26, .13, .26, x, yy + .29, z, 0xfff6e0); }
      // Indeks'in karaokecisi: büyük kırmızı yuvarlak gözlük ve sağ elinde mikrofon
      const kg = karakterYap({ ten: SEC.ten[0], sac: SEC.sac[0], ust: '#30343f', alt: SEC.alt[0], bas: 'Yok', cins: 'Erkek', boy: 'Kısa' });
      const gozMat = malz({ color: 0xe21c24, emissive: 0x3b0608 });
      const halkaG = new THREE.TorusGeometry(.155, .03, 8, 20);
      for (const sx of [-1, 1]) {
        const halka = new THREE.Mesh(halkaG, gozMat);
        halka.position.set(sx * .2, 2.04, .43);
        kg.ic.add(halka);
        const sap = kutu(kg.ic, .038, .042, .46, sx * .395, 2.04, .2, gozMat);
        sap.rotation.y = -sx * .08;
      }
      kutu(kg.ic, .12, .042, .045, 0, 2.06, .43, gozMat);
      const mik = new THREE.Group();
      mik.position.set(0, -.58, 0);
      mik.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(.4, -.74, .54).normalize());
      mik.add(new THREE.Mesh(new THREE.CylinderGeometry(.048, .038, .36, 8).translate(0, .04, 0), lam(0x1b1d24)));
      mik.add(new THREE.Mesh(new THREE.SphereGeometry(.115, 10, 8).translate(0, .28, 0), lam(0xb8bec8)));
      kg.uz[2].add(mik);
      kg.uz[2].rotation.set(-2.05, 0, .48);
      kg.position.set(3.5, .8, -6.0); kg.rotation.y = .22; g.add(kg);
      karaokeci = { g: kg, x: 3.5, aci: .22, eslik: 0, egilSayac: 2.6, egilSure: 0, adimFaz: 0 };
      kisi(-10, -1, Math.PI / 2, 2); kisi(-2.8, 1.0, Math.PI / 2, 0); kisi(9.4, 1.0, -Math.PI / 2, 4); kisi(-4.6, -3.4, .6, 5); kisi(5.4, -2.8, -.4, 3);
      nk('bar', -6.2, -1.5, 'Bardan içecek al'); nk('sahne', 3.5, -3.5, 'Sahnede karaoke söyle'); nk('bilardo', 3.3, 3.6, 'Bilardo oyna');
    } else if (y.ad === 'El Cubano') {
      // Küba salsa kulübü: palmiyeler, sıcak renkler, bambu bar, conga ve salsa pisti
      const palmiye = (px, pz) => {
        engel.push([px - 1.05, pz - 1.05, px + 1.05, pz + 1.05]);
        kutu(g, 1.2, 1.0, 1.2, px, .5, pz, 0xb84c28);
        for (let k = 0; k < 5; k++) kutu(g, .36 - k * .03, .82, .36 - k * .03, px + k * .05, 1.2 + k * .72, pz - k * .04, 0x7c4c2a);
        const tx = px + .22, ty = 4.65, tz = pz - .18;
        for (let a = 0; a < 7; a++) {
          const aci = a * Math.PI * 2 / 7, yp = new THREE.Group();
          yp.position.set(tx, ty, tz); yp.rotation.y = aci;
          const yaprak = kutu(yp, 2.3, .08, .62, 1.1, .1, 0, a % 2 ? 0x289642 : 0x44b84a); yaprak.rotation.z = -.26;
          const uc = kutu(yp, 1.2, .07, .42, 2.55, -.38, 0, 0x3aa848); uc.rotation.z = -.62;
          g.add(yp);
        }
        for (const [cx, cz] of [[-.22, .12], [.22, .12], [0, -.22]]) kutu(g, .3, .3, .3, tx + cx, ty - .25, tz + cz, 0x5c361c, kure);
      };
      palmiye(-9.0, -6.6); palmiye(9.0, -6.6); palmiye(9.0, 5.2); palmiye(-8.8, 5.2);
      es(2.2, 2.2, 8.2, -8.6, -1.0, 0xc28a46);
      for (let i = 0; i < 6; i++) kutu(g, 2.8, .28, 1.38, -8.6, 4.45, -4.4 + i * 1.4, i % 2 ? 0xd9a84e : 0xc83e26);
      siseler(-10.4, -4.4, 12, [0xffb830, 0xe85a2a, 0x3ec48a, 0xffdf6b]);
      for (let i = 0; i < 20; i++) { const m = parlak(0xff8c32); kutu(g, 1.88, .08, 1.88, -1.6 + (i % 5) * 2, .05, -2.0 + Math.floor(i / 5) * 2, m); odaIsik.push({ m, mod: 'sicak', i }); }
      es(6.8, .7, 2.6, 2.2, -6.6, 0x824426);
      for (const dx of [-1.2, -.3]) { kutu(g, .56, 1.4, .56, 2.2 + dx, 1.4, -6.3, 0xb8682c); kutu(g, .58, .12, .58, 2.2 + dx, 2.12, -6.3, 0xf2e4c8); }
      kutu(g, 6.6, 1.45, .14, 2.2, 4.2, -D / 2 + .28, parlak(0xffb830));
      kutu(g, 6.1, 1.05, .16, 2.2, 4.2, -D / 2 + .33, parlak(0x8c2418));
      for (let i = 0; i < 10; i++) kutu(g, .3, .3, .3, -7 + i * 1.6, 5.25 - Math.sin(i * .7) * .25, -D / 2 + .4, parlak([0xffe066, 0xff6b35, 0xff4258, 0x45d9b8][i % 4]), kure);
      for (let i = 0; i < 6; i++) dans.push(kisi(-1.2 + (i * 2.9) % 7.6, -1.4 + (i * 1.8) % 5.2, i * 1.4, i));
      kisi(-10, -1, Math.PI / 2, 2); kisi(3.6, -6.4, .1, 4, .7);
      nk('bar', -6.2, -1.0, 'Mojito al'); nk('pist', 2.2, 5.6, 'Salsa yap');
    } else if (y.ad === 'Pub Biblioteka') {
      // Kütüphane pub: boydan boya dolu kitap rafları, merdiven, halı ve okuma koltukları
      const kitapRenk = [0xa82a2a, 0x264b7a, 0x2a6b42, 0xc99632, 0xd8cdb8, 0x6b3a5c, 0x8c4a26, 0x355c54];
      const kitaplik = (kx, kz, dikey) => {
        const w = dikey ? 1.1 : 3.5, d = dikey ? 3.4 : 1.1;
        es(w, 5.2, d, kx, kz, 0x4c2c18);
        for (let raf = 0; raf < 4; raf++) {
          const ry = .85 + raf * 1.18;
          if (!dikey) {
            kutu(g, w - .15, .1, d + .06, kx, ry - .4, kz + .04, 0x3a2010);
            for (let b = 0; b < 9; b++) {
              const bh = .62 + ((b * 5 + raf * 3) % 4) * .09;
              kutu(g, .3, bh, .52, kx - 1.42 + b * .355, ry - .35 + bh / 2, kz + .34, lamOrtak(kitapRenk[(b + raf * 3 + Math.abs(Math.round(kx))) % kitapRenk.length]));
            }
          } else {
            kutu(g, w + .06, .1, d - .15, kx + .04, ry - .4, kz, 0x3a2010);
            for (let b = 0; b < 9; b++) {
              const bh = .62 + ((b * 7 + raf) % 4) * .09;
              kutu(g, .52, bh, .3, kx + .34, ry - .35 + bh / 2, kz - 1.38 + b * .345, lamOrtak(kitapRenk[(b * 2 + raf + Math.abs(Math.round(kz))) % kitapRenk.length]));
            }
          }
        }
      };
      for (const kx of [-7.6, -3.8, 0, 3.8, 7.6]) kitaplik(kx, -7.7, false);
      kitaplik(-10.1, -4.9, true); kitaplik(-10.1, -1.4, true);
      // Kütüphane merdiveni
      const merd = new THREE.Group(); merd.position.set(1.5, 0, -6.5); merd.rotation.x = -.22;
      for (const lx of [-.38, .38]) kutu(merd, .1, 4.9, .1, lx, 2.45, 0, 0x9c6b3a);
      for (let s = 0; s < 9; s++) kutu(merd, .78, .08, .12, 0, .55 + s * .48, 0, 0x9c6b3a);
      g.add(merd);
      // Halı, ahşap pub barı ve okuma masaları
      kutu(g, 10.6, .06, 7.2, 1.8, .03, -.2, 0x7d262e); kutu(g, 9.6, .07, 6.2, 1.8, .035, -.2, 0xb88938); kutu(g, 8.8, .08, 5.4, 1.8, .04, -.2, 0x6b2028);
      es(2.2, 2.1, 6.0, -8.6, 3.8, 0x52311d);
      for (const dz of [2.0, 3.4, 4.8]) { kutu(g, .24, .7, .24, -7.9, 2.45, dz, 0xd8a838); kutu(g, .16, .16, .35, -7.75, 2.68, dz, 0xe8c45a); }
      const masa = (mx, mz) => {
        es(2.8, 1.25, 1.8, mx, mz, 0x6e4326);
        kutu(g, .65, .08, .48, mx - .55, 1.32, mz + .15, 0xf2ead6);
        kutu(g, .22, .45, .22, mx + .65, 1.48, mz - .2, 0x3a2a1e);
        const lm = parlak(0xffcf70); kutu(g, .56, .36, .56, mx + .65, 1.82, mz - .2, lm); odaIsik.push({ m: lm, mod: 'mum', i: mx });
      };
      masa(.2, -1.6); masa(6.2, -1.6);
      es(3.6, 1.5, 1.6, 6.4, 3.4, 0x6b282e); kutu(g, 3.6, .8, .4, 6.4, 1.65, 4.0, 0x592026);
      es(2.2, .9, 1.2, 6.4, 1.4, 0x5a361e); kutu(g, .55, .09, .4, 6.1, .98, 1.4, 0xe8dec6);
      kisi(-10, 3.8, Math.PI / 2, 2); kisi(.2, .2, Math.PI, 0); kisi(6.2, .2, Math.PI, 3); kisi(-3.8, -5.6, Math.PI, 4); kisi(6.4, 2.4, Math.PI, 1);
      nk('bar', -6.0, 3.8, 'Bardan içecek al'); nk('kitap', 2.0, -5.2, 'Kitaplara göz at'); nk('koltuk', 3.4, 3.6, 'Koltukta dinlen');
    } else if (y.ad === 'Prywatka') {
      // 80'ler disko: neon şeritler, dev kaset dekoru, dönen disko topu ve dama tahtası neon pist
      for (const [yy, c] of [[4.8, 0xff2ea6], [4.35, 0x00f0ff], [3.9, 0xffe838]]) {
        kutu(g, W - .8, .18, .12, 0, yy, -D / 2 + .26, parlak(c));
        kutu(g, .12, .18, D - .8, -W / 2 + .26, yy, 0, parlak(c));
      }
      es(2.2, 2.2, 8.4, -8.6, -1.2, 0x2c1b46); kutu(g, .16, .16, 8.4, -7.45, 2.22, -1.2, parlak(0xff2ea6));
      siseler(-10.4, -4.6, 12, [0xff2ea6, 0x00f0ff, 0xffe838, 0xb84dff]);
      // 80'ler kaset duvar dekoru
      kutu(g, 6.4, 2.7, .22, 2.0, 3.65, -D / 2 + .34, 0x1e182e);
      kutu(g, 6.6, .14, .24, 2.0, 5.02, -D / 2 + .34, parlak(0xff2ea6)); kutu(g, 6.6, .14, .24, 2.0, 2.28, -D / 2 + .34, parlak(0x00f0ff));
      kutu(g, 5.4, 1.05, .26, 2.0, 4.15, -D / 2 + .38, 0xf2eef8); kutu(g, 3.6, .72, .28, 2.0, 3.25, -D / 2 + .4, 0x120e1e);
      for (const rx of [.95, 3.05]) { const makara = kutu(g, .56, .56, .32, rx, 3.25, -D / 2 + .42, 0xffe838, kure); donen.push({ m: makara, eksen: 'z', hiz: 2.2 }); }
      // DJ kabini ve plaklar
      es(6.4, 1.7, 2.0, 2.0, -6.4, 0x1a142e); kutu(g, 6.4, .14, .14, 2.0, 1.72, -5.36, parlak(0x00f0ff));
      for (const px of [.7, 3.3]) { kutu(g, 1.25, .12, 1.25, px, 1.76, -6.3, 0x111118); kutu(g, .42, .14, .42, px, 1.79, -6.3, parlak(0xff2ea6), kure); }
      for (const sx of [-2.4, 6.4]) { es(1.5, 3.4, 1.4, sx, -6.6, 0x141222); kutu(g, .95, .95, .12, sx, 2.35, -5.85, parlak(0x00f0ff), kure); kutu(g, .7, .7, .12, sx, 1.05, -5.85, parlak(0xff2ea6), kure); }
      // Dönen disko topu
      kutu(g, .08, 1.4, .08, 2.0, 5.9, .6, 0xc8ccd8);
      const top = new THREE.Group(); top.position.set(2.0, 5.1, .6);
      top.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), malz({ color: 0xe6eeff, flatShading: true })));
      for (let i = 0; i < 14; i++) { const f = i * 2.399, yk = 1 - (i / 13) * 2, r = Math.sqrt(Math.max(0, 1 - yk * yk)) * 1.06; kutu(top, .24, .24, .24, Math.cos(f) * r, yk * 1.06, Math.sin(f) * r, parlak(i % 2 ? 0xffffff : 0x7ef6ff)); }
      g.add(top); donen.push({ m: top, eksen: 'y', hiz: 1.4 });
      // 80'ler dama tahtası disko pisti (6x5)
      for (let i = 0; i < 30; i++) { const m = parlak(0xff2ea6); kutu(g, 1.68, .08, 1.68, -2.5 + (i % 6) * 1.8, .05, -3.0 + Math.floor(i / 6) * 1.8, m); odaIsik.push({ m, mod: 'disko80', i }); }
      for (let i = 0; i < 7; i++) dans.push(kisi(-2.2 + (i * 2.8) % 8.4, -2.4 + (i * 2.1) % 6.2, i * 1.5, i));
      kisi(-10, -1.2, Math.PI / 2, 2); kisi(2.0, -7.7, 0, 5);
      nk('bar', -6.2, -1.2, 'Bardan içecek al'); nk('pist', 2.0, 5.7, "80'ler pistinde dans et"); nk('dj', 2.0, -4.1, "Plak seç (80'ler DJ)");
    } else if (y.ad === "Lordi's") {
      // Büyük kulüp: devasa 8x6 orta pist, LED ekolayzer duvarı, uzun bar ve VIP loca
      for (let i = 0; i < 5; i++) kutu(g, .22, 5.6, .16, -11 + i * 5.5, 3.0, -D / 2 + .28, parlak(i % 2 ? 0x3b82ff : 0xf5c542));
      for (let z = -8; z <= 8; z += 5.3) kutu(g, .16, 5.6, .22, -W / 2 + .28, 3.0, z, parlak(0x3b82ff));
      // Devasa orta pist (8x6 = 48 karo) + altın çevre şeridi
      kutu(g, 16.4, .06, 12.4, .5, .03, .8, parlak(0xf5c542));
      for (let i = 0; i < 48; i++) { const m = parlak(0x3b82ff); kutu(g, 1.86, .09, 1.86, -6.5 + (i % 8) * 2.0, .06, -4.2 + Math.floor(i / 8) * 2.0, m); odaIsik.push({ m, mod: 'buyuk', i }); }
      // Büyük DJ sahnesi, truss ve LED ekolayzer duvarı
      es(11.6, 1.0, 3.0, .5, -9.0, 0x181a26);
      kutu(g, 4.6, 1.1, 1.2, .5, 1.55, -8.3, 0x262a3d); kutu(g, 4.6, .14, .14, .5, 2.12, -7.68, parlak(0xf5c542));
      for (const sx of [-6.8, 7.8]) es(1.8, 3.8, 1.6, sx, -9.0, 0x12131c);
      for (const tx of [-5.2, 6.2]) kutu(g, .35, 5.2, .35, tx, 3.1, -7.8, 0x6c7386);
      kutu(g, 11.8, .35, .35, .5, 5.6, -7.8, 0x6c7386);
      for (let i = 0; i < 5; i++) kutu(g, .42, .36, .42, -3.5 + i * 2.0, 5.32, -7.6, parlak(i % 2 ? 0x38d8ff : 0xff4ad8));
      kutu(g, 11.4, 3.1, .16, .5, 3.7, -D / 2 + .3, 0x0c0e18);
      for (let i = 0; i < 10; i++) { const m = parlak(0x38d8ff); kutu(g, .86, 1.8 + (i % 3) * .45, .18, -4.0 + i * 1.0, 3.2, -D / 2 + .38, m); odaIsik.push({ m, mod: 'buyuk', i: i * 3 }); }
      // Uzun kulüp barı (sol)
      es(2.2, 2.2, 12.6, -11.4, -1.0, 0x241c2c); kutu(g, .16, .16, 12.6, -10.25, 2.22, -1.0, parlak(0xf5c542));
      siseler(-13.3, -6.4, 18, [0xf5c542, 0x38d8ff, 0xff4ad8, 0x4ec27a]);
      // VIP loca (sağ)
      kutu(g, 4.2, .08, 11.0, 11.4, .04, -.5, 0x6b1428);
      for (const vz of [-3.2, 2.2]) { es(1.6, 1.5, 4.0, 12.2, vz, 0x2a1828); es(1.2, .9, 2.0, 10.3, vz, 0x385878); kutu(g, 1.24, .08, 2.04, 10.3, .95, vz, parlak(0x66b8ff)); }
      for (let i = 0; i < 12; i++) dans.push(kisi(-5.4 + (i * 2.9) % 11.8, -3.4 + (i * 2.3) % 8.4, i * 1.3, i));
      kisi(-12.9, -3.2, Math.PI / 2, 2); kisi(-12.9, 1.6, Math.PI / 2, 5); kisi(.5, -9.4, 0, 4, 1.0);
      nk('bar', -8.8, -1.0, 'Bardan içecek al'); nk('pist', .5, 7.4, 'Büyük pistte dans et'); nk('vip', 8.5, 2.2, 'VIP locaya geç');
    } else {
      es(2.2, 2.2, 9, -8.6, -2, 0x5b3a2a); siseler(-10.4, -6, 14, [0xf2b52c, 0x4ec27a, 0xd94a9a, 0x59b6e8]);
      for (let i = 0; i < 20; i++) { const m = parlak(0xff00ff); kutu(g, 1.9, .08, 1.9, -1.2 + (i % 5) * 2, .05, -1.4 + Math.floor(i / 5) * 2, m); odaIsik.push({ m, mod: 'disko80', i }); }
      es(7, .9, 3, 3, -6.4, 0x1c1a28); for (const x of [-1.6, 7.6]) es(1.4, 3.4, 1.4, x, -7, 0x14141c);
      for (let i = 0; i < 7; i++) dans.push(kisi(-1 + (i * 3.1) % 8, -1 + (i * 1.9) % 6, i * 1.7, i));
      kisi(-10, 1, Math.PI / 2, 2); nk('bar', -6.6, -1, 'Bardan içecek al'); nk('pist', 2.4, 5.8, 'Dans et'); nk('sahne', 3, -4, 'Sahneye çık');
    }
  }
  // Göz hizasında odanın eksik iki duvarı ve tavanı
  const gozKapak = new THREE.Group(); kutu(gozKapak, W, 6, .4, 0, 3, D / 2 + .2, T[1]); kutu(gozKapak, .4, 6, D, W / 2 + .2, 3, 0, T[2]); kutu(gozKapak, W + .8, .3, D + .8, 0, 6.15, 0, T[1]); kutu(gozKapak, 2.4, 3.6, .1, 0, 1.8, D / 2 - .05, 0x5a3b26); gozKapak.visible = !!o.goz?.etkin; g.add(gozKapak);
  E.push({ tur: 'cikis', x: 0, z: D / 2 - 1, metin: 'Dışarı çık' }); kutu(g, 3, .06, 1.6, 0, .05, D / 2 - .9, 0x3a9a55);
  return { g, W, D, E, engel, dans, donen, karaokeci, gozKapak, y };
}
function gir(y) {
  if (ben.arac) in_(); tramici.in();   // önce araçtan in: sonra inerse karakter odanın dışına fırlıyor
  const oda = odaKur(y); odaG = oda.g; o.sahne.add(odaG); Object.assign(ben, { oda, disari: [...y.kapi], x: 0, y: -(oda.D / 2 - 2.4), aci: Math.PI });
  o.ortam.icerde = true; o.isik(); o.zum(oda.W * .62); o.git.copy(ODA); o.hedef.copy(ODA); $('#bolgeAd').textContent = y.ad; o.goz.odaDegisti(); ilerlet('gir', y.ad); bildir(y.ad);
}
function cik() { const d = ben.disari; o.sahne.remove(odaG); odaG.traverse(m => { if (m.isMesh) { if (m.geometry !== kutuG && m.geometry !== kure && m.geometry !== kapsul && m.geometry !== golgeGeo) m.geometry.dispose(); if (!paylasMat.has(m.material)) { m.material.map?.dispose(); m.material.dispose(); } if (m.isInstancedMesh) m.dispose(); } }); odaG = null; Object.assign(ben, { oda: null, x: d[0], y: d[1] }); o.ortam.icerde = false; o.isik(); o.zum(YAKIN); o.takip = true; o.hedef.set(d[0], 0, -d[1]); o.goz.odaDegisti(); }

/* ---------- Görevler ---------- */
const gorevler = await (await fetch('gorevler.json')).json();
const suAnki = () => gorevler[gorev]?.adimlar[adimNo];
function ilerlet(tur, deger) {
  const a = suAnki(); if (!a || a.tur !== tur || a.icinde && ben.oda?.y.ad !== a.icinde || ![a.yer, a.arac, a.esya, a.ifade, ...(a.bolge || [])].includes(deger)) return;
  if (++adimNo >= gorevler[gorev].adimlar.length) { const g = gorevler[gorev]; bildir(`Görev tamam: ${g.ad}` + (g.ani ? `. ${g.ani}` : ''), 5000); gorev++; adimNo = 0; } else bildir('Tamam. Sıradaki: ' + suAnki().metin); kaydet(); gorevYaz();
}
function gorevYaz() { const g = gorevler[gorev]; $('#gorevAd').textContent = g ? `${gorev + 1}/${gorevler.length} ${g.ad}` : 'Bütün görevler bitti'; $('#gorevMetin').textContent = g ? suAnki().metin : 'Şehir senin, istediğin gibi gez.'; }
const isaret = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xf5c542, depthTest: false })); isaret.renderOrder = 6; o.sahne.add(isaret);
// Arabanın üstünde duran, göreve dönen ok
const okSekil = new THREE.Shape([[0, 1.9], [1.35, .1], [.5, .1], [.5, -1.5], [-.5, -1.5], [-.5, .1], [-1.35, .1]].map(p => new THREE.Vector2(...p)));
const arabaOk = new THREE.Mesh(new THREE.ExtrudeGeometry(okSekil, { depth: .3, bevelEnabled: false }).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5c542, depthTest: false }));
arabaOk.add(new THREE.LineSegments(new THREE.EdgesGeometry(arabaOk.geometry), new THREE.LineBasicMaterial({ color: 0x4a3200, depthTest: false }))); arabaOk.renderOrder = 7; arabaOk.children[0].renderOrder = 8; arabaOk.visible = false; o.sahne.add(arabaOk);
function hedefYer() {
  const a = suAnki(); if (!a) return null; if (a.tur === 'gir') return yerler.get(a.yer).kapi; const en = L => L.reduce((e, v) => { const d = Math.hypot(v.x - ben.x, v.y - ben.y); return !e || d < e[0] ? [d, v] : e; }, null)?.[1];
  if (a.tur === 'bin') { const v = a.arac === 'tramvay' ? en(tramlar) : en(araclar.filter(v => v.tur === a.arac)); return v && [v.x, v.y]; }
  if (a.tur === 'bolge') return yerler.get("Lordi's").kapi; const y = gorevler[gorev].adimlar.slice(0, adimNo).findLast(q => q.tur === 'gir'); return y && yerler.get(y.yer).kapi;
}

/* ---------- Eylem ---------- */
let bz; function bildir(m, sure = 2600) { const b = $('#bildirim'); b.textContent = m; b.hidden = false; clearTimeout(bz); bz = setTimeout(() => b.hidden = true, sure); }
// Bırakılan araç durduğu yerde kalır
const birak = () => { const a = ben.arac; if (!a) return null; a.x = ben.x; a.y = ben.y; a.aci = ben.aci; a.g.userData.tasit?.icten(null); a.g.userData.tasit?.sur(false); ben.arac = null; ben.hiz = ben.dir = 0; ben.iniyor = false; return a; };
// Önce sürücü kapısı (sol), doluysa sağ kapı, o da doluysa en yakın boş yer
const in_ = () => {
  const a = birak(); if (!a) return; const e = a.tur === 'araba' ? arabaBoy(a.tip)[1] + .6 : .9, c = Math.cos(a.aci), s = Math.sin(a.aci);
  for (const y of [1, -1]) { const q = [a.x + (c * y) * e + s * .15, a.y + (s * y) * e - c * .15]; if (!dolu(...q) && !arabada(...q) && acik([a.x, a.y], q)) { [ben.x, ben.y] = q; return; } }
  [ben.x, ben.y] = inisYeri(ben.x, ben.y, 2.4);
};
const durupIn = () => { if (Math.abs(ben.hiz) > 1.5) ben.iniyor = true; else in_(); };
// Binme: kapı önündekiler, çağrılanlar ve sokakta park etmiş bütün arabalar
const sokaktan = [];
function bin(v) {
  if (v.yer) {
    const p = o.park.al(v.yer); if (!p) return; arabaSil(v); v = aracKoy('araba', p.x, p.y, p.renk, p.aci, p.tip); sokaktan.push(v);
    const i = sokaktan.length > 10 ? sokaktan.findIndex(a => a !== v && !a.gel && Math.hypot(a.x - ben.x, a.y - ben.y) > 120) : -1;
    if (i >= 0) { const [a] = sokaktan.splice(i, 1); araclar.splice(araclar.indexOf(a), 1); a.g.userData.tasit.sok(); }
  }
  ben.arac = v; ben.hiz = ben.dir = ben.vites = ben.vt = ben.gaz = ben.fren = 0; ben.devir = ROLANTI; ben.iniyor = false; v.g.userData.tasit?.yakin(true); v.g.userData.tasit?.sur(true); ben.x = v.x; ben.y = v.y; ben.aci = v.aci; ben.dans = 0; ilerlet('bin', v.tur);
}
// Uzanınca yetişilen araç: [uzaklık, araç, karşısında mı]. Arabada merkeze değil gövdeye uzaklık sayılır
function yakinArac() {
  const k = yakinAraba(ben.x, ben.y, 2.4); let en = k && [k[0], k[1].arac || k[1], k[1]];
  for (const v of araclar) if (v.tur === 'bisiklet') { const d = Math.hypot(v.x - ben.x, v.y - ben.y) - .5; if (d < 2 && (!en || d < en[0])) en = [d, v, v]; }
  if (!en) return null; const a = goz.etkin ? goz.yaw + Math.PI : ben.aci, dx = en[2].x - ben.x, dy = en[2].y - ben.y;
  return [en[0], en[1], Math.sin(a) * dx - Math.cos(a) * dy > .3 * Math.hypot(dx, dy)];
}
function eylem() {   // o an yapılabilecek tek eylem: [yazı, işlev]
  if (ben.oda) { const e = ben.oda.E.map(e => [Math.hypot(e.x - ben.x, e.z + ben.y), e]).sort((a, b) => a[0] - b[0])[0]; return e[0] < 2.4 ? [e[1].metin, () => { if (e[1].tur === 'cikis') return cik(); const t = e[1].tur; if (t === 'pist' || t === 'sahne' || t === 'dj') ben.dans = 4; if (t === 'kasa') o.ses?.kasaBip(); if (t === 'sahne' && ben.oda.y.ad === 'Indeks') { o.ses?.sahneBasla(18); if (ben.oda.karaokeci) ben.oda.karaokeci.eslik = 16; } bildir({ yatak: 'Yerleştin', raf: 'Sepete kondu', kasa: 'Ödendi, dziękuję!', masa: ben.oda.y.tur === 'kafe' ? 'Masaya oturdun, keyifli bir mola' : 'Oturdun, ders başlıyor', bar: 'Na zdrowie!', pist: 'Pist senin', sahne: 'Bütün mekân sana eşlik ediyor', bilardo: 'Güzel atış! 8 topu cebe gidiyor', kitap: 'Raftan eski bir Łódź romanı aldın', koltuk: 'Loş ışıkta biraz soluklandın', dj: "80'ler hitleri çalıyor!", vip: 'VIP locada gece devam ediyor', krep: 'Sıcak krep geliyor, smacznego!', kahve: 'Taze kavrulmuş kahven hazır', cam: 'Cam kenarında kahveni yudumluyorsun', shot: 'Renkli shot geldi, na zdrowie!' }[t] || 'Tamam'); ilerlet('kullan', t); }] : null; }
  if (ben.tram) return ben.tram.bekle > 0 ? ['Tramvaydan in', () => tramici.in()] : ['Durakta inebilirsin', () => bildir('Tramvay hareket hâlinde, durağı bekle')];
  if (ben.arac) return [ben.arac.tur === 'araba' ? 'Arabadan in' : 'Bisikletten in', durupIn];
  const a = yakinArac(), binis = a && [(a[1].tur === 'bisiklet' ? 'Bisiklet' : a[1].ad || ADLAR[a[1].yer && o.park.tip(a[1].yer)] || 'Araba') + ': bin', () => bin(a[1])];
  let y = null, yd = 1e9; for (const q of yerler.values()) { const d = Math.min(kenar(ben.x, ben.y, q.b.p) - 5, Math.hypot(q.kapi[0] - ben.x, q.kapi[1] - ben.y)); if (d < 5 && d < yd) { yd = d; y = q; } }
  if (binis && (a[2] || suAnki()?.tur === 'bin' && suAnki().arac === a[1].tur)) return binis;   // baktığın araç önce gelir
  if (y) return [y.ad + ': gir', () => gir(y)];
  const t = tramlar.find(t => Math.hypot(t.x - ben.x, t.y - ben.y) < 15); if (binis && !(t?.bekle > 0)) return binis;   // geçip giden tramvay arabaya binmeyi engellemez
  if (t) return ['Tramvaya bin', () => tramici.bin(t)];
  return binis;
}

/* ---------- Girdi: klavye ve ekran kolu ---------- */
const tus = new Set(), kol = { x: 0, y: 0 }, kolD = $('#kol');
addEventListener('keydown', e => { if (!oyunda || e.target.tagName === 'INPUT') return; if (e.code === 'KeyE' || e.code === 'Enter' && e.target === document.body) { if (!e.repeat) eylem()?.[1](); return; } if (e.code === 'KeyT' && oyunda) { if (!e.repeat) isinListe(); return; } if (e.code === 'KeyC') { if (!e.repeat) arabaCagir(); return; } if (/^(Arrow|Key[WASD]|Shift)/.test(e.code)) { tus.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => tus.delete(e.code)); addEventListener('blur', () => { tus.clear(); kol.x = kol.y = 0; });
const kolAyar = e => { const r = kolD.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R, l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kol.x = Math.hypot(x, y) < .15 ? 0 : x; kol.y = Math.hypot(x, y) < .15 ? 0 : -y; kolD.firstElementChild.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; };
kolD.onpointerdown = e => { kolD.setPointerCapture(e.pointerId); kolAyar(e); }; kolD.onpointermove = e => { if (kolD.hasPointerCapture(e.pointerId)) kolAyar(e); }; kolD.onpointerup = kolD.onpointercancel = () => { kol.x = kol.y = 0; kolD.firstElementChild.style.transform = ''; };
$('#cagir').textContent = dokunmatik ? 'Araba çağır' : 'C: Araba çağır'; $('#cagir').onclick = () => { arabaCagir(); $('#cagir').blur(); };
$('#eylem').onclick = () => { eylem()?.[1](); $('#eylem').blur(); };

const goz = gozKur(o), tramici = tramIciKur({ o, ben, tramlar, duraklar, bos: inisYeri, bildir, ilerlet, lam, kutu, karakterYap });

const emote = emoteKur({ ben, dokunmatik, oyunda: () => oyunda && !document.body.classList.contains('haritada'), yapildi: ad => ilerlet('emote', ad) });

/* ---------- Her kare ---------- */
const YAKIN = dokunmatik ? 34 : 30, c45 = Math.SQRT1_2; let sonBolge = null, sayac = 0;
// Kuş bakışında insanlar uzaktan seçilsin diye iri çizilir; göz hizasında gerçek boylarına iner
o.INSAN = .77;
function boyAyar(gz) { const k = gz ? o.INSAN : 1.5, b = gz ? .88 : 1.5; for (const y of yayaSistemi.yayalar) if (y.g.scale.x !== k) y.g.scale.setScalar(k); for (const a of araclar) if (a.tur === 'bisiklet' && a.g.scale.x !== b) a.g.scale.setScalar(b); }
function surKare(dt, sx, sy, gz) {
  const tur = ben.arac.tur, araba = tur === 'araba', once = ben.hiz; let aci, gaz = 0; ben.carpma = 0;
  if (ben.iniyor) { ben.hiz = Math.sign(ben.hiz) * Math.max(0, Math.abs(ben.hiz) - 26 * dt); aci = ben.aci; if (Math.abs(ben.hiz) < .5) return in_(); }
  else if (gz) { gaz = ben.hiz < -.2 ? Math.max(0, -sy) : ben.hiz < .2 ? Math.abs(sy) : Math.max(0, sy); aci = gozSur(ben, ben.aci, sy, sx, dt, tur); }
  else { const cb = Math.cos(o.bakis), sb = Math.sin(o.bakis), a = (sx - sy) * c45, b = (sx + sy) * c45, g = Math.hypot(sx, sy); aci = kusSur(ben, ben.aci, g > .1 ? Math.atan2(a * cb - b * sb, -(a * sb + b * cb)) : null, Math.min(1, g), dt, tur); gaz = g > .1 ? ben.hiz > once + .01 || ben.vt > 0 ? g : ben.hiz < once - .01 ? 0 : .35 : 0; }
  ben.gaz += (gaz - ben.gaz) * Math.min(1, dt * 14); ben.fren += (Math.max(0, (Math.abs(once) - Math.abs(ben.hiz)) / Math.max(dt, .004)) - ben.fren) * Math.min(1, dt * 14); if (araba) sanziman(ben, ben.arac.tip, gaz, dt);
  ben.aci = Math.atan2(Math.sin(aci), Math.cos(aci)); if (Math.abs(ben.hiz) < .02) { if (araba) arabaIt(ben); return; } o.takip = true;
  const s = Math.sin(ben.aci), c = -Math.cos(ben.aci), yol = ben.hiz * dt, n = Math.max(1, Math.ceil(Math.abs(yol) / .5)), x = ben.x, y = ben.y, uc = araba ? Math.sign(yol) * (arabaBoy(ben.arac.tip)[0] - .3) : 0;
  for (let i = 0; i < n; i++) { if (araba && dolu(ben.x + s * uc, ben.y + c * uc)) break; adimAt(ben, s * yol / n, c * yol / n, gz); }   // burun ya da arka duvara değince durur
  if (araba) arabaIt(ben);
  const giden = ((ben.x - x) * s + (ben.y - y) * c) / yol; if (giden < .85) { const v = Math.abs(ben.hiz); ben.hiz *= Math.max(0, giden); ben.carpma = v - Math.abs(ben.hiz); }   // çarpınca hız kaybolur
  ben.faz += Math.abs(ben.hiz) * dt * .9;
}
function inisYeri(x, y, r) { return inis(x, y, r, araclar); }
o.kare = dt => {
  o.havaKare?.(dt); tramKare(dt); gelenKare(dt); if (!oyunda) { trafik.kare(dt, true); yayaSistemi.kare(dt, ben, true); o.ciz(); return; } sayac += dt;
  trafik.kare(dt, !!ben.oda); yayaSistemi.kare(dt, ben, !!ben.oda); esya?.kare(ben);
  let sx = kol.x + (tus.has('KeyD') || tus.has('ArrowRight')) - (tus.has('KeyA') || tus.has('ArrowLeft')), sy = kol.y + (tus.has('KeyW') || tus.has('ArrowUp')) - (tus.has('KeyS') || tus.has('ArrowDown')); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
  const gz = goz.etkin; if (ben.iniyor) sx = sy = 0;
  const yur = l > .1 && !ben.tram && !ben.iniyor; if (yur) { ben.dans = 0; o.takip = true; }
  if (ben.tram) { ben.x = ben.tram.x; ben.y = ben.tram.y; }
  else if (!ben.oda && kurtar(ben, dt)) { o.takip = true; ben.hiz = 0; }
  else if (ben.arac && !ben.oda) surKare(dt, sx, sy, gz);
  else if (gz ? yur || Math.hypot(ben.vx, ben.vy) > .05 : yur) {
    // ekran yönünden dünya yönüne: kamera bakis açısıyla döner; y kuzey = -z
    const cb = Math.cos(o.bakis), sb = Math.sin(o.bakis), dx0 = (sx - sy) * c45, dy0 = (sx + sy) * c45, cy = Math.cos(goz.yaw), sy2 = Math.sin(goz.yaw), kos = tus.has('ShiftLeft'), hiz = ben.oda ? 6 : gz ? kos ? 8.5 : 4.8 : HIZ.yaya * (kos ? 1.6 : 1), n = Math.max(1, Math.ceil(hiz * dt / .5));
    let dx = dx0 * cb - dy0 * sb, dy = dx0 * sb + dy0 * cb;
    if (gz) { const f = Math.min(1, dt * 11); ben.vx += ((sx * cy - sy * sy2) * hiz - ben.vx) * f; ben.vy += ((sx * sy2 + sy * cy) * hiz - ben.vy) * f; dx = ben.vx / hiz; dy = ben.vy / hiz; }   // göz hizasında adım yumuşak başlar ve durur
    const mesafe = hiz * dt / n;
    for (let i = 0; i < n; i++) adimAt(ben, dx * mesafe, dy * mesafe, gz);
    const hedefAci = Math.atan2(dx, -dy); let f = hedefAci - ben.aci; f = Math.atan2(Math.sin(f), Math.cos(f)); ben.aci += f * Math.min(1, dt * 12); ben.faz += dt * (gz ? Math.hypot(ben.vx, ben.vy) * (ben.oda ? 1.9 : 2.3) : hiz > 10 ? 15 : 11);
  }
  const taban = ben.oda ? ODA : null; ben.h += (zeminY(ben.x, ben.y) - ben.h) * Math.min(1, dt * 12); kr.position.set(ben.x + (taban?.x || 0), ben.oda ? 0 : ben.h + (ben.arac?.tur === 'bisiklet' ? .45 : 0), -ben.y); kr.rotation.y = ben.aci; kr.visible = !gz && !ben.tram && ben.arac?.tur !== 'araba';
  if (ben.arac) { ben.arac.x = ben.x; ben.arac.y = ben.y; ben.arac.g.position.set(ben.x, ben.h, -ben.y); ben.arac.g.rotation.y = ben.arac.aci = ben.aci; if (ben.arac.tur === 'bisiklet') { adim(kr, yur ? ben.faz : 1.2, .55); kr.uz[2].rotation.x = kr.uz[3].rotation.x = -1.1; } }
  else if (ben.dans > 0) { ben.dans -= dt; kr.rotation.y += Math.sin(sayac * 7) * .8; adim(kr, sayac * 12, 1); kr.uz[2].rotation.x = -2.4 + Math.sin(sayac * 12) * .5; } else adim(kr, yur ? ben.faz : 0, yur ? .75 : 0);
  emote.kare(kr, dt, yur);
  if (ben.oda) {
    odaIsik.forEach(({ m, mod, i }) => {
      if (mod === 'sicak') m.color.setHSL(.02 + ((i * .037 + Math.floor(sayac * 2) * .045) % .14), .88, .52);
      else if (mod === 'karaoke') m.color.setHSL(.52 + ((i * .08 + Math.floor(sayac * 3) * .09) % .38), .85, .58);
      else if (mod === 'mum') m.color.setHSL(.10, .92, .68 + Math.sin(sayac * 6 + i) * .05);
      else if (mod === 'alev') m.color.setHSL(.05 + Math.sin(sayac * 13 + i) * .04, .98, .56 + Math.sin(sayac * 21 + i * 2) * .16);
      else if (mod === 'buyuk') m.color.setHSL((.56 + ((i % 8) * .04 + Math.floor(i / 8) * .06 + sayac * .16) % .42) % 1, .82, .52);
      else m.color.setHSL([.90, .52, .15, .78][(i + Math.floor(sayac * 2.6)) % 4], .9, .54);
    });
    ben.oda.donen?.forEach(d => { d.m.rotation[d.eksen] += dt * d.hiz; });
    ben.oda.dans.forEach((k, i) => { adim(k, sayac * 9 + i, .8); k.uz[3].rotation.x = -2 + Math.sin(sayac * 9 + i) * .6; k.rotation.y += dt * Math.sin(sayac + i); });
    const ks = ben.oda.karaokeci;
    if (ks) {
      if (ks.eslik > 0) ks.eslik = Math.max(0, ks.eslik - dt);
      const hedefX = ks.eslik > 0 ? 5.6 : 3.5, hedefAci = ks.eslik > 0 ? -.42 : .22;
      const dx = hedefX - ks.x, yuruyor = Math.abs(dx) > .03;
      if (yuruyor) { ks.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 2.4); ks.adimFaz += dt * 9; }
      ks.aci += (hedefAci - ks.aci) * Math.min(1, dt * 5);
      ks.egilSayac -= dt;
      if (ks.egilSayac <= 0) { ks.egilSure = 1.6; ks.egilSayac = 4.2 + Math.random() * 1.8; }
      let egil = 0;
      if (ks.egilSure > 0) { ks.egilSure = Math.max(0, ks.egilSure - dt); egil = Math.sin((ks.egilSure / 1.6) * Math.PI); }
      const ritim = sayac * 4.084;
      ks.g.position.set(ks.x, .8, -6.0);
      ks.g.rotation.y = ks.aci + Math.sin(ritim * .5) * .08;
      ks.g.ic.rotation.z = Math.sin(ritim * .5) * (ks.eslik > 0 ? .11 : .075);
      ks.g.ic.rotation.x = egil * .28;
      ks.g.ic.position.y = Math.abs(Math.sin(ritim)) * (ks.eslik > 0 ? .06 : .035);
      const bacak = yuruyor ? Math.sin(ks.adimFaz) * .55 : Math.sin(ritim * .5) * .06;
      ks.g.uz[0].rotation.x = bacak; ks.g.uz[1].rotation.x = -bacak;
      ks.g.uz[2].rotation.set(-2.05 - egil * .14 + Math.sin(ritim) * .04, 0, .48 + egil * .05);
      ks.g.uz[3].rotation.x = ks.eslik > 0 ? -1.15 + Math.sin(ritim) * .35 : -.35 + Math.sin(ritim * .5) * .3;
    }
  }
  else if (o.takip) o.git.set(ben.x, 0, -ben.y);
  tramici.kare(dt); goz.kare(dt); boyAyar(gz && !ben.oda);
  arkadasKare(dt);
  o.ses?.kare(dt);
  const h = !ben.oda && hedefYer(); isaret.visible = !!h; if (h) { isaret.position.set(h[0], 7 + Math.sin(sayac * 3), -h[1]); isaret.rotation.y = sayac; isaret.scale.setScalar(gz ? 1 : Math.max(1, o.olcek / 90)); }
  $('#cagir').hidden = !cagirilabilir();
  const e = eylem(), d = $('#eylem'); d.hidden = !e; if (e) { const y = (dokunmatik ? '' : 'E: ') + e[0]; if (d.textContent !== y) d.textContent = y; }
  const u = h ? Math.hypot(h[0] - ben.x, h[1] - ben.y) : 0; $('#mesafe').textContent = h ? (u > 950 ? (u / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(u / 5) * 5 + ' m') : ''; if (h) { const ax = h[0] - ben.x, ay = h[1] - ben.y; $('#ok').style.transform = `rotate(${gz ? Math.atan2(ax * Math.cos(goz.yaw) + ay * Math.sin(goz.yaw), ay * Math.cos(goz.yaw) - ax * Math.sin(goz.yaw)) : Math.atan2(ax + ay, ay - ax) + o.bakis}rad)`; } $('#ok').hidden = !h;
  arabaOk.visible = !!h && ben.arac?.tur === 'araba' && u > 12; if (arabaOk.visible) { arabaOk.position.set(ben.x, 4.6 + Math.sin(sayac * 4) * .2, -ben.y); arabaOk.rotation.y = Math.atan2(h[0] - ben.x, -(h[1] - ben.y)); arabaOk.scale.setScalar(gz ? .4 : Math.max(1, o.olcek / 40)); if (gz) arabaOk.position.set(ben.x - Math.sin(goz.yaw) * 7, 3.6, -ben.y - Math.cos(goz.yaw) * 7); }
  if (sayac - (sonBolge || 0) > .5) { sonBolge = sayac; if (!ben.oda) { const b = o.veri.findIndex(z => z.binalar.some(b => Math.hypot(b.p[0][0] - ben.x, b.p[0][1] - ben.y) < 60)); if (b >= 0) ilerlet('bolge', o.veri[b].id); } }
  o.ciz();
};

/* ---------- Karakter ekranı ---------- */
const vit = new THREE.WebGLRenderer({ canvas: $('#vitrin'), antialias: true, alpha: true }), vs = new THREE.Scene(), vk = new THREE.PerspectiveCamera(30, 1, .1, 50); vit.setSize(180, 220, false); vk.aspect = 180 / 220; vk.position.set(0, 2.6, 9); vk.lookAt(0, 1.9, 0); vk.updateProjectionMatrix(); vs.add(new THREE.HemisphereLight(0xffffff, 0x8890a8, 2.6)); let vm;
const vitrin = () => { if (vm) vs.remove(vm); vm = karakterYap(gorunum); vm.rotation.y = vaci; vs.add(vm); vit.render(vs, vk); };
let vaci = .35, vson = 0; const don = t => { if ($('#karakter').open) { vaci += Math.min(t - vson, 50) * .0009; vm.rotation.y = vaci; vit.render(vs, vk); } vson = t; requestAnimationFrame(don); }; requestAnimationFrame(don);   // saçın arkası da görünsün
const AD = { cins: 'Cinsiyet', boy: 'Saç', ten: 'Ten', sac: 'Saç rengi', bas: 'Şapka', ust: 'Üst', alt: 'Alt' };
for (const k of ['cins', 'boy', 'sac', 'ten', 'bas', 'ust', 'alt']) { const f = document.createElement('fieldset'); f.append(Object.assign(document.createElement('legend'), { textContent: AD[k] })); SEC[k].forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; if (v[0] !== '#') b.textContent = v; else { b.className = 'renk'; b.style.background = v; b.setAttribute('aria-label', `${AD[k]} ${i + 1}`); } b.setAttribute('aria-pressed', gorunum[k] === v); b.onclick = () => { gorunum[k] = v; f.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); vitrin(); }; f.append(b); }); $('#secenek').append(f); }
$('#ad').value = gorunum.ad; vitrin(); $('#karakter').showModal(); $('#karakter').oncancel = e => { if (!oyunda) e.preventDefault(); };
const istasyonOnu = () => bos(-442, 425, 1);
const oyunaBasla = q => { if (!oyunda) { ben.x = q[0]; ben.y = q[1]; o.hedef.set(ben.x, 0, -ben.y); o.git.copy(o.hedef); } oyunda = true; document.body.classList.add('oyunda'); mod(true); o.goz.oyunBasladi(); gorevYaz(); bildir(`Hoş geldin${gorunum.ad ? ', ' + gorunum.ad : ''}. ${dokunmatik ? 'Soldaki kolla yürü.' : 'WASD ya da oklarla yürü, Shift koş, E ile etkileş.'}`, 6000); };
const introAc = () => { tramici.in(); o.goz.ac(false, false); intro.baslat(); };
const intro = introKur({
  o, karakterYap, adim, SEC, getGorunum: () => gorunum, baslangicNokta: istasyonOnu, yakinOlcek: YAKIN,
  hazirlaOyuncu: q => { if (ben.oda) cik(); if (ben.arac) in_(); tramici.in(); ben.x = q[0]; ben.y = q[1]; ben.aci = Math.PI * .25; giydir(); kr.position.set(ben.x, 0, -ben.y); kr.rotation.y = ben.aci; isaret.visible = arabaOk.visible = false; },
  bitirOyuncu: q => { ben.x = q[0]; ben.y = q[1]; ben.aci = Math.PI * .25; oyunaBasla(q); },
});
istasyonKur(o);
$('#karakterForm').onsubmit = () => { gorunum.ad = $('#ad').value.trim(); kaydet(); giydir(); if (!oyunda && intro.oynatIlkMi()) { introAc(); return; } oyunaBasla(istasyonOnu()); };
$('#introBtn').onclick = () => { gorunum.ad = $('#ad').value.trim(); kaydet(); giydir(); introAc(); };
function mod(oyna) { document.body.classList.toggle('haritada', !oyna); o.goz.haritaDegisti(!oyna); $('#haritaBtn').textContent = oyna ? 'Harita' : 'Oyuna dön'; if (oyna && !ben.oda) { o.takip = true; o.zum(YAKIN); } else if (!ben.oda) { o.takip = false; o.zum(900); } }
$('#isinBtn').textContent = dokunmatik ? 'Işınlan' : 'T: Işınlan'; // Işınlan ile açılan listede yerin adına dokunmak yeter; Yerler ile açılanda ad haritada gösterir
const yardim = document.createElement('button');
yardim.textContent = 'Takıldım';
$('#yerler').prepend(yardim);
const tarihiBaslik = document.createElement('h3');
tarihiBaslik.textContent = 'Tarihî yapılar';
const ziyaret = [...yapilar.values()].map(({ad, p}) => {
  const dugme = document.createElement('button');
  dugme.textContent = ad + ' · ziyaret et';
  dugme.onclick = () => { isinlan({ ad, kapi: yakinYol(...p) }); o.zum(65); };
  return dugme;
});
yardim.after(tarihiBaslik, ...ziyaret);
yardim.onclick = () => {
  if (!oyunda) return;
  $('#yerler').hidden = true;
  $('#yerBtn').setAttribute('aria-expanded', false);
  if (ben.tram) return bildir('Durakta tramvaydan inebilirsin');
  if (ben.oda) { cik(); mod(true); return; }
  const yol = yakinYol(ben.x, ben.y, 15);
  if (!yol) return bildir('15 metre içinde yol yok. Işınlan ile bir yer seçebilirsin.');
  [ben.x, ben.y] = yol;
  mod(true);
  bildir('En yakın yola döndün');
};
function isinListe() { const L = $('#yerler'), ac = L.hidden || !L.classList.contains('isinMod'); L.hidden = !ac; L.classList.toggle('isinMod', ac); $('#yerBtn').setAttribute('aria-expanded', ac); }
$('#yerBtn').addEventListener('click', () => $('#yerler').classList.remove('isinMod'));
$('#yerler').addEventListener('click', e => { const y = $('#yerler').classList.contains('isinMod') && yerler.get(e.target.closest('.yer')?.firstChild.textContent); if (y) { e.stopPropagation(); isinlan(y); } }, true);
$('#isinBtn').onclick = () => { isinListe(); $('#isinBtn').blur(); };
// Işınlanma: Yerler listesinde her yerin yanında
function isinlan(y) { if (!oyunda) return; if (ben.oda) cik(); tramici.in(); birak(); ben.x = y.kapi[0]; ben.y = y.kapi[1]; mod(true); o.git.set(ben.x, 0, -ben.y); o.hedef.copy(o.git); $('#yerler').hidden = true; $('#yerBtn').setAttribute('aria-expanded', false); bildir(y.ad); }
for (const b of document.querySelectorAll('#yerler button')) { const y = yerler.get(b.textContent); if (!y) continue; const r = document.createElement('div'), i = Object.assign(document.createElement('button'), { textContent: 'Işınlan', className: 'isin', onclick: () => isinlan(y) }); i.setAttribute('aria-label', y.ad + ': ışınlan'); r.className = 'yer'; b.replaceWith(r); r.append(b, i); }
$('#haritaBtn').onclick = () => ben.oda ? bildir('Önce dışarı çık') : mod(document.body.classList.contains('haritada')); $('#karakterBtn').onclick = () => { vitrin(); $('#karakter').showModal(); };
$('#sifirla').onclick = () => { gorev = adimNo = 0; kaydet(); gorevYaz(); bildir('Görevler baştan başladı'); };
Object.assign(o, { arabaOk, arabaCagir, binada, ben, yerler, araclar, tramlar, yayalar: yayaSistemi.yayalar, trafik, zeminY, bin, eylem, dolu, arabada, gir, cik, gorevDurum: () => [gorev, adimNo], isinla(ad) { const y = yerler.get(ad); ben.x = y.kapi[0]; ben.y = y.kapi[1]; o.takip = true; } });
esya = esyaKur({ o, bildir, yakinYol, bos: p => !dolu(...p) && !arabada(...p, 1) }); o.esyalar = esya.esyalar;
// Üst çubuk uzun bölge adı, oda düğmesi ya da dar ekranla büyür; görev kutusu hep onun altında dursun
const ustOlc = new ResizeObserver(() => { for (const [k, ad] of [['#ust', '--ustAlt'], ['#gorev', '--gorevAlt']]) { const b = $(k).getBoundingClientRect().bottom; if (b) document.body.style.setProperty(ad, b + 8 + 'px'); } });
ustOlc.observe($('#ust')); ustOlc.observe($('#gorev'));
const arkadasKare = odaBagla({o, ben, SEC, gorunum, karakterYap, aracYap, adim, ODA, bildir, tus, kol});
