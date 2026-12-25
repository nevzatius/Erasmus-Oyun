// Oynanış: karakter, çarpışma, araçlar, tramvay, iç mekânlar, görevler, dokunmatik kontrol
import * as THREE from 'three';
import { tabelaKur, duvar } from './tabela.js';
const o = window.oyun, $ = s => document.querySelector(s), V3 = THREE.Vector3, dokunmatik = matchMedia('(pointer:coarse)').matches;
const lam = c => new THREE.MeshLambertMaterial({ color: c });
const siluet = new THREE.MeshBasicMaterial({ color: 0xf5c542, transparent: true, opacity: .55, depthFunc: THREE.GreaterDepth, depthWrite: false });
const kutuG = new THREE.BoxGeometry(1, 1, 1);
function kutu(g, w, h, d, x, y, z, m, gz) { const k = new THREE.Mesh(gz || kutuG, m.isMaterial ? m : lam(m)); k.scale.set(w, h, d); k.position.set(x, y, z); g.add(k); return k; }
const golge = r => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x080b16, transparent: true, opacity: .35, depthWrite: false })); m.position.y = .42; return m; };

/* ---------- Karakter ---------- */
const SEC = { ten: ['#f2c9a1', '#d9a273', '#a9744f', '#6f4a35'], sac: ['#2b2320', '#6b4226', '#c98f3c', '#a33b24', '#d8d4cc'], ust: ['#c8372d', '#2f62b8', '#2c8a57', '#e0a03a', '#6b4aa0', '#30343f'], alt: ['#2b3a5c', '#3a3a3a', '#8a7452'], bas: ['Yok', 'Bere', 'Şapka'], cins: ['Kadın', 'Erkek'], boy: ['Kısa', 'Uzun', 'At kuyruğu'] };
const kure = new THREE.SphereGeometry(.5, 14, 10), kapsul = new THREE.CapsuleGeometry(.5, .6, 4, 10);
function karakterYap(a, sil) {
  const g = new THREE.Group(), ic = new THREE.Group(), ten = lam(a.ten), ust = lam(a.ust), alt = lam(a.alt), sac = lam(a.sac); g.add(ic);
  const kadin = a.cins === 'Kadın', boy = a.boy || 'Kısa', sapkali = a.bas === 'Bere' || a.bas === 'Şapka';
  if (kadin) { kutu(ic, .64, .56, .44, 0, 1.18, 0, ust, kapsul); kutu(ic, .72, .42, .5, 0, .84, 0, ust, kure); } else kutu(ic, .78, .62, .5, 0, 1.12, 0, ust, kapsul); kutu(ic, .82, .82, .78, 0, 2.02, 0, ten, kure);
  for (const x of [-.15, .15]) kutu(ic, .09, .13, .05, x, 2.04, .38, 0x20202a, kure);
  if (kadin) for (const x of [-1, 1]) { const k = kutu(ic, .11, .03, .03, x * .16, 2.125, .365, 0x20202a); k.rotation.z = x * .35; }   // kirpik
  if (boy === 'Uzun') { kutu(ic, .84, .72, .34, 0, 1.6, -.3, sac, kapsul); for (const x of [-.4, .4]) kutu(ic, .2, .56, .3, x, 1.72, .02, sac, kapsul); }
  if (boy === 'At kuyruğu') { kutu(ic, .26, .26, .26, 0, 2.2, -.52, ust, kure); const k = kutu(ic, .28, .52, .26, 0, 1.82, -.66, sac, kapsul); k.rotation.x = .25; }
  if (!sapkali) { kutu(ic, .9, .62, .88, 0, 2.24, -.07, sac, kure); kutu(ic, .8, .7, .4, 0, 2, -.24, sac, kure); }
  else { kutu(ic, .86, .6, .5, 0, 1.98, -.2, sac, kure); kutu(ic, .92, .6, .9, 0, 2.3, -.02, ust, kure); if (a.bas === 'Bere') kutu(ic, .22, .22, .22, 0, 2.64, 0, 0xffffff, kure); else kutu(ic, .7, .07, .6, 0, 2.22, .45, ust); }
  const uzuv = (x, y, w, h, m, uc) => { const p = new THREE.Group(); p.position.set(x, y, 0); kutu(p, w, h, w, 0, -h / 2, 0, m); kutu(p, w * 1.1, .15, w * (uc === ten ? 1.1 : 1.6), 0, -h - .02, uc === ten ? 0 : .06, uc); ic.add(p); return p; };
  g.uz = [uzuv(-.2, .78, .24, .64, alt, 0xf0f0f0), uzuv(.2, .78, .24, .64, alt, 0xf0f0f0), uzuv(-.47, 1.46, .19, .56, ust, ten), uzuv(.47, 1.46, .19, .56, ust, ten)];
  if (sil) { const hepsi = []; ic.traverse(m => m.isMesh && hepsi.push(m)); for (const m of hepsi) { const s = new THREE.Mesh(m.geometry, siluet); s.renderOrder = 4; m.add(s); } }
  g.ic = ic; g.scale.setScalar(1.5); return g;
}
const adim = (g, f, k = .75) => { const s = Math.sin(f) * k; g.uz[0].rotation.x = s; g.uz[1].rotation.x = -s; g.uz[2].rotation.x = -s; g.uz[3].rotation.x = s; g.ic.position.y = Math.abs(Math.cos(f)) * .08 * (k > 0); };

/* ---------- Şehir verisi: çarpışma ızgarası ---------- */
const H = 40, binaI = new Map(), yolI = new Map(), binalar = new Map(), an = (x, y) => Math.floor(x / H) + ',' + Math.floor(y / H);
function izgara(I, x0, y0, x1, y1, n) { for (let x = Math.floor(x0 / H); x <= Math.floor(x1 / H); x++) for (let y = Math.floor(y0 / H); y <= Math.floor(y1 / H); y++) { const k = x + ',' + y; I.get(k)?.push(n) ?? I.set(k, [n]); } }
for (const z of o.veri) {
  for (const b of z.binalar) { binalar.set(b.id, b); if (b.tur === 'roof') continue; const X = b.p.map(p => p[0]), Y = b.p.map(p => p[1]); izgara(binaI, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), b); }
  for (const y of z.yollar) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; izgara(yolI, Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3, [a, b]); }
}
const ic = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const parca = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y), a[0] + t * dx, a[1] + t * dy]; };
const binada = (x, y) => (binaI.get(an(x, y)) || []).find(b => ic(x, y, b.p) && !b.delik?.some(d => ic(x, y, d)));
// Yol çizgisi binanın içinden geçiyorsa orası kapı geçididir (kamienica avluları)
const dolu = (x, y) => binada(x, y) && !(yolI.get(an(x, y)) || []).some(s => parca(x, y, s[0], s[1])[0] < 2.6);
const kenar = (x, y, p) => Math.min(...p.map((a, i) => parca(x, y, a, p[(i + 1) % p.length])[0]));
function yakinYol(x, y) {
  let en = null; const cx = Math.floor(x / H), cy = Math.floor(y / H);
  for (let r = 0; r < 6 && !en; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of yolI.get(cx + i + ',' + (cy + j)) || []) { const d = parca(x, y, ...s); if ((!en || d[0] < en[0]) && !binada(d[1], d[2])) en = d; }
  return en ? [en[1], en[2]] : [x, y];
}
const yerler = new Map(o.dizin.ozel.map(y => [y.ad, y]));
for (const y of yerler.values()) { y.b = binalar.get(y.bina); const w = duvar(y.b, y.p); y.kapi = w ? yakinYol(w.a[0] + w.dx * w.t + w.nx * 6, w.a[1] + w.dy * w.t + w.ny * 6) : yakinYol(...y.p); }   // kapı, kameranın gördüğü cephede
tabelaKur(o, binalar);

/* ---------- Oyuncu ve durum ---------- */
let kayit = {}; try { kayit = JSON.parse(localStorage.erasmusOyun || '{}'); } catch { }
let gorunum = kayit.gorunum || { ad: '', ten: SEC.ten[0], sac: SEC.sac[1], ust: SEC.ust[1], alt: SEC.alt[0], bas: 'Yok', cins: 'Erkek', boy: 'Kısa' }, gorev = kayit.gorev || 0, adimNo = kayit.adim || 0;
if (!SEC.bas.includes(gorunum.bas)) gorunum.bas = 'Yok'; gorunum.cins ||= 'Erkek'; gorunum.boy ||= 'Kısa';   // eski kayıtlar
const kaydet = () => { try { localStorage.erasmusOyun = JSON.stringify({ gorunum, gorev, adim: adimNo }); } catch { } };
const ben = { x: 0, y: 0, aci: 0, faz: 0, arac: null, tram: null, oda: null }; let oyunda = false, kr = null;
function giydir() { if (kr) o.sahne.remove(kr); kr = karakterYap(gorunum, true); kr.add(golge(.55)); o.sahne.add(kr); }

/* ---------- Bisiklet ve araba ---------- */
const teker = new THREE.TorusGeometry(.42, .06, 6, 16).rotateY(Math.PI / 2), silindir = new THREE.CylinderGeometry(.5, .5, 1, 12).rotateZ(Math.PI / 2);
const HIZ = { yaya: 9, bisiklet: 17, araba: 32 }, araclar = [];
function aracYap(tur, renk) {
  const g = new THREE.Group();
  if (tur === 'bisiklet') { const m = lam(renk); for (const z of [-.62, .62]) kutu(g, 1, 1, 1, 0, .5, z, 0x1f2430, teker); kutu(g, .08, .08, 1.1, 0, .82, 0, m); const e = kutu(g, .08, .6, .08, 0, .8, -.3, m); e.rotation.x = .3; kutu(g, .2, .08, .36, 0, 1.13, -.38, 0x20242e); kutu(g, .08, .65, .08, 0, .92, .55, m); kutu(g, .66, .07, .07, 0, 1.24, .5, 0x20242e); g.add(golge(.7)); }
  else { const m = lam(renk), cam = lam(0x26344a); kutu(g, 1.8, .6, 4.1, 0, .72, 0, m); kutu(g, 1.58, .56, 2.1, 0, 1.28, -.25, cam); kutu(g, 1.6, .1, 1.9, 0, 1.58, -.25, m); for (const x of [-.85, .85]) for (const z of [-1.25, 1.25]) kutu(g, .26, .7, .7, x, .38, z, 0x171a22, silindir); for (const x of [-.6, .6]) { kutu(g, .36, .16, .06, x, .8, 2.06, new THREE.MeshBasicMaterial({ color: 0xfff2c0 })); kutu(g, .36, .14, .06, x, .8, -2.06, new THREE.MeshBasicMaterial({ color: 0xd02828 })); } const s = golge(1.4); s.scale.z = 1.7; g.add(s); }
  g.scale.setScalar(tur === 'araba' ? 1.35 : 1.5); return g;
}
function aracKoy(tur, x, y, renk, aci = 0) { const a = { tur, x, y, aci, g: aracYap(tur, renk) }; a.g.position.set(x, 0, -y); a.g.rotation.y = aci; o.sahne.add(a.g); araclar.push(a); return a; }
const bos = (x, y, r) => { for (let i = 0; i < 40; i++) { const a = i * 2.4, d = r + i * .35, q = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (!dolu(...q) && !araclar.some(v => Math.hypot(v.x - q[0], v.y - q[1]) < 4)) return q; } return [x, y]; };
[...yerler.values()].forEach((y, i) => { const q = bos(...y.kapi, 4); aracKoy('bisiklet', q[0], q[1], [0xe07a2f, 0x2f8f6b, 0x3a6fc4][i % 3], i); if (i % 2 === 0) { const r = bos(...y.kapi, 9); aracKoy('araba', r[0], r[1], [0xb8322a, 0x3b5fa8, 0xd9d9d6, 0x2d3036, 0xd6a436][i % 5], i * .8); } });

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
  const g = [0, 1].map(k => { const v = new THREE.Group(), s = lam(0xd8342b), sari = lam(0xf2c230), c = new THREE.MeshBasicMaterial({ color: 0xffe6a8 }); kutu(v, 2.5, 1.1, 12, 0, 1, 0, s); kutu(v, 2.45, 1.1, 11.8, 0, 2.05, 0, c); kutu(v, 2.5, .5, 12, 0, 2.85, 0, sari); for (let z = -5; z <= 5; z += 2) kutu(v, 2.54, 1.1, .3, 0, 2.05, z, s); kutu(v, 1.4, .2, 3, 0, 3.2, 0, 0x4a4f5c); v.scale.setScalar(1.25); o.sahne.add(v); return v; });
  tramlar.push({ e: uzunRay[i * 3 % uzunRay.length], s: 5, yon: 1, bekle: 0, sonDurak: null, iz: [], g, x: 0, y: 0 });
}
function tramKare(dt) {
  for (const t of tramlar) {
    if (t.bekle > 0) t.bekle -= dt; else {
      ilerle(t, 17 * dt); const [x, y] = nokta(t.e, t.s); t.x = x; t.y = y; if (!t.iz.length || Math.hypot(t.iz[0][0] - x, t.iz[0][1] - y) > 1) { t.iz.unshift([x, y]); if (t.iz.length > 40) t.iz.pop(); }
      const d = duraklar.find(d => Math.hypot(d.p[0] - x, d.p[1] - y) < 9); if (d && d.ad !== t.sonDurak) { t.sonDurak = d.ad; t.bekle = 5; if (ben.tram === t) bildir('Durak: ' + (d.ad || 'adsız')); }
    }
    const yer = m => t.iz[Math.min(t.iz.length - 1, m)] || [t.x, t.y];
    [[0, 14], [16, 30]].forEach(([a, b], i) => { const A = i ? yer(a) : [t.x, t.y], B = yer(b), v = t.g[i]; v.position.set((A[0] + B[0]) / 2, .4, -(A[1] + B[1]) / 2); if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 2) v.rotation.y = Math.atan2(A[0] - B[0], -(A[1] - B[1])); v.visible = t.iz.length > b * .6; });
  }
}

/* ---------- İç mekânlar ---------- */
const ODA = new V3(20000, 0, 0); let odaG = null, odaIsik = [];
function odaKur(y) {
  const g = new THREE.Group(), W = y.tur === 'yurt' ? 13 : 22, D = y.tur === 'yurt' ? 11 : 17, E = [], engel = []; g.position.copy(ODA); odaIsik = [];
  const T = { yurt: [0xb98a5a, 0xe8dfcf, 0xcfdcea], gece: [0x2c2438, 0x3b2a4d, 0x4a2b4a], market: [0xdadde0, 0xf4f4f0, 0xe6ebe4], okul: [0xa88b68, 0xeceae2, 0xd9e2e4] }[y.tur];
  kutu(g, W, .4, D, 0, -.2, 0, T[0]); for (let i = 0; i < W; i += 2) kutu(g, .05, .02, D, i - W / 2, .01, 0, new THREE.Color(T[0]).multiplyScalar(.82).getHex());
  kutu(g, W, 6, .4, 0, 3, -D / 2, T[1]); kutu(g, .4, 6, D, -W / 2, 3, 0, T[2]);
  const es = (w, h, d, x, z, c, k = true) => { const m = kutu(g, w, h, d, x, h / 2, z, c); if (k) engel.push([x - w / 2 - .5, z - d / 2 - .5, x + w / 2 + .5, z + d / 2 + .5]); return m; };
  const nk = (tur, x, z, metin) => { E.push({ tur, x, z, metin }); const h = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf5c542 })); h.position.set(x, .05, z); g.add(h); };
  const kisi = (x, z, aci, i) => { const k = karakterYap({ ten: SEC.ten[i % 4], sac: SEC.sac[i % 5], ust: SEC.ust[(i * 2 + 1) % 6], alt: SEC.alt[i % 3], bas: SEC.bas[i % 3], cins: SEC.cins[i % 2], boy: i % 2 ? 'Kısa' : SEC.boy[1 + (i >> 1) % 2] }); k.position.set(x, 0, z); k.rotation.y = aci; g.add(k); return k; };
  const dans = [];
  if (y.tur === 'yurt') { es(3, .9, 6, -4.6, -1.8, 0x8a5f3c); es(2.8, .4, 5.8, -4.6, -1.8, 0x5a86c8, false).position.y = 1.1; es(2, .4, 1.1, -4.6, -4.1, 0xffffff, false).position.y = 1.45; es(4.5, 1.8, 1.8, 2, -4.3, 0xa87c4f); es(1.4, 1, .15, 2, -4.4, 0x20242e, false).position.y = 2.4; es(1.2, 1, 1.2, 2, -2.4, 0x3a4458); es(2.4, 4.4, 1.5, 5, -4.4, 0x9a6d45); kutu(g, 3.4, 2.6, .1, 2, 3.7, -D / 2 + .25, new THREE.MeshBasicMaterial({ color: 0x9cc4ea })); es(1.4, 1.6, .9, -1.9, 1, 0xc8372d); nk('yatak', -2, -1.2, 'Yatağın yanına yerleş'); nk('masa', 3.6, -2.4, 'Masaya otur'); }
  if (y.tur === 'market') { for (let i = 0; i < 3; i++) { es(1.6, 3, 8, -6 + i * 4.6, -2.6, 0xc9ced4); for (let k = 0; k < 30; k++) { const r = kutu(g, .5, .5, .5, -6 + i * 4.6 + .85, .6 + (k % 3) * .95, -6 + Math.floor(k / 3) * .8, [0xd9382c, 0xf2b52c, 0x3a9a55, 0x2f62b8, 0xe9e4d8][(k * 7 + i) % 5]); r.scale.z = .6; } } es(4, 1.7, 1.6, 5.5, 4.6, /abka/.test(y.ad) ? 0x1f8a3f : /Lidl/.test(y.ad) ? 0x1f4fa8 : 0xc8202a); kisi(5.5, 2.9, 0, 3); kisi(-1.2, 3, 2, 1); nk('raf', 1.2, -1, 'Raftan al'); nk('kasa', 5.5, 6.6, 'Kasada öde'); }
  if (y.tur === 'okul') { for (let i = 0; i < 6; i++) { es(3.4, 1.7, 1.6, -5 + (i % 3) * 5.4, -1.6 + Math.floor(i / 3) * 4.6, 0xb08a5c); } es(8, 3, .2, 0, -D / 2 + .4, 0x2f5a48, false).position.y = 3.2; for (let i = 0; i < 3; i++) es(1.3, 4, 3.4, -W / 2 + 1, -5 + i * 4.4, 0x7a5638); kisi(-5, .4, Math.PI, 0); kisi(5.8, 5, Math.PI, 4); kisi(1.8, -6.2, 0, 2); nk('masa', .4, .6, 'Masaya otur'); }
  if (y.tur === 'gece') { es(2.2, 2.2, 9, -8.6, -2, 0x5b3a2a); for (let i = 0; i < 14; i++) kutu(g, .3, .8, .3, -10.4, 2.6 + (i % 2) * 1.4, -6 + Math.floor(i / 2) * 1.2, new THREE.MeshBasicMaterial({ color: [0xf2b52c, 0x4ec27a, 0xd94a9a, 0x59b6e8][i % 4] })); for (let i = 0; i < 20; i++) { const m = new THREE.MeshBasicMaterial({ color: 0xff00ff }); kutu(g, 1.9, .08, 1.9, -1.2 + (i % 5) * 2, .05, -1.4 + Math.floor(i / 5) * 2, m); odaIsik.push(m); } es(7, .9, 3, 3, -6.4, 0x1c1a28); kutu(g, .1, 2, .1, 3, 1.9, -5.6, 0xb8bcc8); kutu(g, .28, .28, .28, 3, 3, -5.6, 0x15151c, kure); for (const x of [-1.6, 7.6]) es(1.4, 3.4, 1.4, x, -7, 0x14141c); kutu(g, 7, 1.6, .1, 3, 4.4, -D / 2 + .3, new THREE.MeshBasicMaterial({ color: 0xe0408f })); for (let i = 0; i < 7; i++) dans.push(kisi(-1 + (i * 3.1) % 8, -1 + (i * 1.9) % 6, i * 1.7, i)); kisi(-10, 1, Math.PI / 2, 2); nk('bar', -6.6, -1, 'Bardan içecek al'); nk('pist', 2.4, 5.8, 'Dans et'); nk('sahne', 3, -4, 'Sahneye çık'); }
  E.push({ tur: 'cikis', x: 0, z: D / 2 - 1, metin: 'Dışarı çık' }); kutu(g, 3, .06, 1.6, 0, .05, D / 2 - .9, 0x3a9a55);
  return { g, W, D, E, engel, dans, y };
}
function gir(y) {
  const oda = odaKur(y); odaG = oda.g; o.sahne.add(odaG); Object.assign(ben, { oda, disari: [...y.kapi], x: 0, y: -(oda.D / 2 - 2.4), aci: Math.PI }); if (ben.arac) in_();
  o.ortam.icerde = true; o.isik(); o.zum(oda.W * .62); o.git.copy(ODA); o.hedef.copy(ODA); $('#bolgeAd').textContent = y.ad; ilerlet('gir', y.ad); bildir(y.ad);
}
function cik() { const d = ben.disari; o.sahne.remove(odaG); odaG.traverse(m => { if (m.isMesh) { if (m.geometry !== kutuG && m.geometry !== kure && m.geometry !== kapsul) m.geometry.dispose(); m.material.dispose(); } }); odaG = null; Object.assign(ben, { oda: null, x: d[0], y: d[1] }); o.ortam.icerde = false; o.isik(); o.zum(YAKIN); o.takip = true; o.hedef.set(d[0], 0, -d[1]); }

/* ---------- Görevler ---------- */
const gorevler = await (await fetch('gorevler.json')).json();
const suAnki = () => gorevler[gorev]?.adimlar[adimNo];
function ilerlet(tur, deger) {
  const a = suAnki(); if (!a || a.tur !== tur || ![a.yer, a.arac, a.esya, ...(a.bolge || [])].includes(deger)) return;
  if (++adimNo >= gorevler[gorev].adimlar.length) { const g = gorevler[gorev]; bildir(`Görev tamam: ${g.ad}` + (g.ani ? `. ${g.ani}` : ''), 5000); gorev++; adimNo = 0; } else bildir('Tamam. Sıradaki: ' + suAnki().metin); kaydet(); gorevYaz();
}
function gorevYaz() { const g = gorevler[gorev]; $('#gorevAd').textContent = g ? `${gorev + 1}/${gorevler.length} ${g.ad}` : 'Bütün görevler bitti'; $('#gorevMetin').textContent = g ? suAnki().metin : 'Şehir senin, istediğin gibi gez.'; }
const isaret = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xf5c542, depthTest: false })); isaret.renderOrder = 6; o.sahne.add(isaret);
function hedefYer() {
  const a = suAnki(); if (!a) return null; if (a.tur === 'gir') return yerler.get(a.yer).kapi; const en = L => L.reduce((e, v) => { const d = Math.hypot(v.x - ben.x, v.y - ben.y); return !e || d < e[0] ? [d, v] : e; }, null)?.[1];
  if (a.tur === 'bin') { const v = a.arac === 'tramvay' ? en(tramlar) : en(araclar.filter(v => v.tur === a.arac)); return v && [v.x, v.y]; }
  if (a.tur === 'bolge') return yerler.get("Lordi's").kapi; const y = gorevler[gorev].adimlar.slice(0, adimNo).findLast(q => q.tur === 'gir'); return y && yerler.get(y.yer).kapi;
}

/* ---------- Eylem ---------- */
let bz; function bildir(m, sure = 2600) { const b = $('#bildirim'); b.textContent = m; b.hidden = false; clearTimeout(bz); bz = setTimeout(() => b.hidden = true, sure); }
const in_ = () => { const a = ben.arac; if (!a) return; a.x = ben.x; a.y = ben.y; ben.arac = null; const q = bos(ben.x, ben.y, 2.4); ben.x = q[0]; ben.y = q[1]; };
function eylem() {   // o an yapılabilecek tek eylem: [yazı, işlev]
  if (ben.oda) { const e = ben.oda.E.map(e => [Math.hypot(e.x - ben.x, e.z + ben.y), e]).sort((a, b) => a[0] - b[0])[0]; return e[0] < 2.4 ? [e[1].metin, () => { if (e[1].tur === 'cikis') return cik(); const t = e[1].tur; if (t === 'pist' || t === 'sahne') ben.dans = 4; bildir({ yatak: 'Yerleştin', raf: 'Sepete kondu', kasa: 'Ödendi, dziękuję!', masa: 'Oturdun, ders başlıyor', bar: 'Na zdrowie!', pist: 'Pist senin', sahne: 'Bütün mekân sana eşlik ediyor' }[t]); ilerlet('kullan', t); }] : null; }
  if (ben.tram) return ben.tram.bekle > 0 ? ['Tramvaydan in', () => { const q = bos(ben.tram.x, ben.tram.y, 5); ben.tram = null; ben.x = q[0]; ben.y = q[1]; }] : ['Durakta inebilirsin', () => bildir('Tramvay hareket hâlinde, durağı bekle')];
  let y = null, yd = 1e9; for (const q of yerler.values()) { const d = Math.min(kenar(ben.x, ben.y, q.b.p) - 5, Math.hypot(q.kapi[0] - ben.x, q.kapi[1] - ben.y)); if (d < 5 && d < yd) { yd = d; y = q; } }
  const istenen = suAnki()?.yer === y?.ad;
  const a = !ben.arac && araclar.map(v => [Math.hypot(v.x - ben.x, v.y - ben.y), v]).sort((p, q) => p[0] - q[0])[0], bisikletIste = suAnki()?.tur === 'bin';
  if (y && (istenen || !(a && a[0] < 3)) && !(bisikletIste && a && a[0] < 4)) return [y.ad + ': gir', () => gir(y)];
  if (ben.arac) return [ben.arac.tur === 'araba' ? 'Arabadan in' : 'Bisikletten in', in_];
  const t = tramlar.find(t => Math.hypot(t.x - ben.x, t.y - ben.y) < 15); if (t) return ['Tramvaya bin', () => { ben.tram = t; t.bekle = Math.min(t.bekle, 1); ilerlet('bin', 'tramvay'); }];
  if (a && a[0] < 4) return [a[1].tur === 'araba' ? 'Arabaya bin' : 'Bisiklete bin', () => { ben.arac = a[1]; ben.x = a[1].x; ben.y = a[1].y; ben.aci = a[1].aci; ilerlet('bin', a[1].tur); }];
  return null;
}

/* ---------- Girdi: klavye ve ekran kolu ---------- */
const tus = new Set(), kol = { x: 0, y: 0 }, kolD = $('#kol');
addEventListener('keydown', e => { if (!oyunda || e.target.tagName === 'INPUT') return; if (e.code === 'KeyE' || e.code === 'Enter' && e.target === document.body) { if (!e.repeat) eylem()?.[1](); return; } if (/^(Arrow|Key[WASD]|Shift)/.test(e.code)) { tus.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => tus.delete(e.code)); addEventListener('blur', () => { tus.clear(); kol.x = kol.y = 0; });
const kolAyar = e => { const r = kolD.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R, l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } kol.x = Math.hypot(x, y) < .15 ? 0 : x; kol.y = Math.hypot(x, y) < .15 ? 0 : -y; kolD.firstElementChild.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; };
kolD.onpointerdown = e => { kolD.setPointerCapture(e.pointerId); kolAyar(e); }; kolD.onpointermove = e => { if (kolD.hasPointerCapture(e.pointerId)) kolAyar(e); }; kolD.onpointerup = kolD.onpointercancel = () => { kol.x = kol.y = 0; kolD.firstElementChild.style.transform = ''; };
$('#eylem').onclick = () => { eylem()?.[1](); $('#eylem').blur(); };

/* ---------- Her kare ---------- */
const YAKIN = dokunmatik ? 34 : 30, c45 = Math.SQRT1_2; let sonBolge = null, sayac = 0;
o.kare = dt => {
  o.havaKare?.(dt); tramKare(dt); if (!oyunda) { o.ciz(); return; } sayac += dt;
  let sx = kol.x + (tus.has('KeyD') || tus.has('ArrowRight')) - (tus.has('KeyA') || tus.has('ArrowLeft')), sy = kol.y + (tus.has('KeyW') || tus.has('ArrowUp')) - (tus.has('KeyS') || tus.has('ArrowDown')); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; }
  const yur = l > .1 && !ben.tram; if (yur) { ben.dans = 0; o.takip = true; }
  if (ben.tram) { ben.x = ben.tram.x; ben.y = ben.tram.y; }
  else if (yur) {
    // ekran yönünden dünya yönüne: kamera (1,1) köşesinden bakar; y kuzey = -z
    const dx = (sx - sy) * c45, dy = (sx + sy) * c45, hiz = ben.oda ? 6 : HIZ[ben.arac?.tur || 'yaya'] * (tus.has('ShiftLeft') && !ben.arac ? 1.6 : 1), n = Math.max(1, Math.ceil(hiz * dt / .5));
    const engelli = ben.oda ? (x, y) => { const { W, D, engel } = ben.oda; return Math.abs(x) > W / 2 - .8 || y > D / 2 - .8 || y < -D / 2 + .5 || engel.some(e => x > e[0] && x < e[2] && -y > e[1] && -y < e[3]); } : (x, y) => dolu(x, y) && !dolu(ben.x, ben.y);
    for (let i = 0; i < n; i++) { const X = ben.x + dx * hiz * dt / n, Y = ben.y + dy * hiz * dt / n; if (!engelli(X, Y)) { ben.x = X; ben.y = Y; } else if (!engelli(X, ben.y)) ben.x = X; else if (!engelli(ben.x, Y)) ben.y = Y; }
    const hedefAci = Math.atan2(dx, -dy); let f = hedefAci - ben.aci; f = Math.atan2(Math.sin(f), Math.cos(f)); ben.aci += f * Math.min(1, dt * (ben.arac?.tur === 'araba' ? 6 : 12)); ben.faz += dt * (hiz > 10 ? 15 : 11);
  }
  const taban = ben.oda ? ODA : null; kr.position.set(ben.x + (taban?.x || 0), ben.arac?.tur === 'bisiklet' ? .45 : 0, -ben.y); kr.rotation.y = ben.aci; kr.visible = !ben.tram && ben.arac?.tur !== 'araba';
  if (ben.arac) { ben.arac.g.position.set(ben.x, 0, -ben.y); ben.arac.g.rotation.y = ben.arac.aci = ben.aci; if (ben.arac.tur === 'bisiklet') { adim(kr, yur ? ben.faz : 1.2, .55); kr.uz[2].rotation.x = kr.uz[3].rotation.x = -1.1; } }
  else if (ben.dans > 0) { ben.dans -= dt; kr.rotation.y += Math.sin(sayac * 7) * .8; adim(kr, sayac * 12, 1); kr.uz[2].rotation.x = -2.4 + Math.sin(sayac * 12) * .5; } else adim(kr, yur ? ben.faz : 0, yur ? .75 : 0);
  if (ben.oda) { odaIsik.forEach((m, i) => m.color.setHSL((i * .13 + Math.floor(sayac * 2.5) * .21) % 1, .75, .5)); ben.oda.dans.forEach((k, i) => { adim(k, sayac * 9 + i, .8); k.uz[3].rotation.x = -2 + Math.sin(sayac * 9 + i) * .6; k.rotation.y += dt * Math.sin(sayac + i); }); }
  else if (o.takip) o.git.set(ben.x, 0, -ben.y);
  const h = !ben.oda && hedefYer(); isaret.visible = !!h; if (h) { isaret.position.set(h[0], 7 + Math.sin(sayac * 3), -h[1]); isaret.rotation.y = sayac; isaret.scale.setScalar(Math.max(1, o.olcek / 90)); }
  const e = eylem(), d = $('#eylem'); d.hidden = !e; if (e) { const y = (dokunmatik ? '' : 'E: ') + e[0]; if (d.textContent !== y) d.textContent = y; }
  const u = h ? Math.hypot(h[0] - ben.x, h[1] - ben.y) : 0; $('#mesafe').textContent = h ? (u > 950 ? (u / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(u / 5) * 5 + ' m') : ''; if (h) { const ax = h[0] - ben.x, ay = h[1] - ben.y; $('#ok').style.transform = `rotate(${Math.atan2(ax + ay, ay - ax)}rad)`; } $('#ok').hidden = !h;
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
$('#karakterForm').onsubmit = () => { gorunum.ad = $('#ad').value.trim(); kaydet(); giydir(); if (!oyunda) { const k = yerler.get('X. Yurt Olimp').kapi, q = bos(...k, 1); ben.x = q[0]; ben.y = q[1]; } oyunda = true; document.body.classList.add('oyunda'); mod(true); gorevYaz(); bildir(`Hoş geldin${gorunum.ad ? ', ' + gorunum.ad : ''}. ${dokunmatik ? 'Soldaki kolla yürü.' : 'WASD ya da oklarla yürü, Shift koş, E ile etkileş.'}`, 6000); };
function mod(oyna) { document.body.classList.toggle('haritada', !oyna); $('#haritaBtn').textContent = oyna ? 'Harita' : 'Oyuna dön'; if (oyna && !ben.oda) { o.takip = true; o.zum(YAKIN); } else if (!ben.oda) { o.takip = false; o.zum(900); } }
$('#haritaBtn').onclick = () => ben.oda ? bildir('Önce dışarı çık') : mod(document.body.classList.contains('haritada')); $('#karakterBtn').onclick = () => { vitrin(); $('#karakter').showModal(); };
$('#sifirla').onclick = () => { gorev = adimNo = 0; kaydet(); gorevYaz(); bildir('Görevler baştan başladı'); };
Object.assign(o, { ben, yerler, araclar, tramlar, eylem, dolu, gir, cik, gorevDurum: () => [gorev, adimNo], isinla(ad) { const y = yerler.get(ad); ben.x = y.kapi[0]; ben.y = y.kapi[1]; o.takip = true; } });
