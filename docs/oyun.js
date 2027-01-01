import * as THREE from 'three';
import { lambaSistemiKur } from './lambalar.js';
import { kameraKur } from './kamera.js';
import { simgelerKur } from './simgeler.js';
import { kiliseKur } from './kilise.js';
import { yapilar, tarihiKur } from './tarihi.js';
import { mimariKur } from './mimari.js';
import { basecampKur } from './basecamp.js';
import { YOL, yolKatmanlari } from './yollar.js';
import { U, mat, zeminMat, duvarMat, catiMat, kalite, kaliteSec, HAFIF } from './malzeme.js';
import { GUNES_OFSET } from './gok.js';
import { cizimKur } from './cizim.js';
import { maskeKur, agacSistemi, susKur, mobilyaKur } from './cevre.js';
const $ = s => document.querySelector(s), al = async f => (await fetch('harita/' + f)).json();
const TUR = { yurt: ['Yurtlar', 0x4f86e0], gece: ['Gece hayatı', 0xd9428f], market: ['Marketler', 0x3fa66b], okul: ['Üniversite', 0xe0a03a], kafe: ['Kafe ve yemek', 0xb5653a] };
const DUVAR = [0xd8c3a5, 0xc98d6b, 0xb8705a, 0xe0d5c0, 0xa9b0ba, 0xcdb48a, 0x9c6a58, 0xbfc7c4].map(c => new THREE.Color(c));
const CATI = [0x8c5a4c, 0x6d7484, 0x7a6a66, 0x59637a].map(c => new THREE.Color(c));

const renderer = new THREE.WebGLRenderer({ antialias: HAFIF, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement); const tuval = renderer.domElement;
const sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
let aktifKam = kam;
const YON = new THREE.Vector3(1, 1.05, 1).normalize();
const lambalar = lambaSistemiKur(YOL, YON);
const hedef = new THREE.Vector3(), git = new THREE.Vector3(); let olcek = 260, gitOlcek = 260, kirli = true;
const gok = new THREE.HemisphereLight(), gunes = new THREE.DirectionalLight(); gunes.castShadow = true;
sahne.add(gok, gunes, gunes.target);

const duz = (c, ek) => mat({ color: c, side: THREE.DoubleSide, ...ek });
const M = { zemin: zeminMat('zemin'), yesil: zeminMat('cim'), su: zeminMat('su'), otopark: zeminMat('asfalt'), yol: zeminMat('asfalt'), yaya: zeminMat('levha'), tas: zeminMat('tas'), tram: duz(0x5d5b58), ray: duz(0xb9bcc2, { metalness: 1, roughness: .28 }), bordur: duz(0x8f8c86), peron: duz(0x97948c), tunel: new THREE.MeshBasicMaterial({ color: 0x08090b, side: THREE.DoubleSide }), cizgi: duz(0xcfcdc6, { roughness: .7 }) };
const zemin = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), M.zemin); zemin.position.y = -.04; zemin.receiveShadow = true; sahne.add(zemin);

const kar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const alan = p => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function geo(pos, ek = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const k in ek) g.setAttribute(k, new THREE.Float32BufferAttribute(ek[k], 3)); g.computeVertexNormals(); return g;
}
function egimliCati(p, h, D, C, renk, catiRenk) {
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 1e-3) return false;
  }
  const L = [0, 1, 2, 3].map(i => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]));
  const a0 = (L[0] + L[2]) / 2, a1 = (L[1] + L[3]) / 2, en = Math.min(a0, a1);
  if (en < 1.5) return false;
  const [A, B, K, E] = a0 <= a1 ? p : [p[1], p[2], p[3], p[0]];
  const rh = Math.min(h < 4.5 ? 2.0 : 3.4, Math.max(.9, en * .27));
  const m1x = (A[0] + B[0]) / 2, m1y = (A[1] + B[1]) / 2, m2x = (K[0] + E[0]) / 2, m2y = (K[1] + E[1]) / 2;
  const catiUc = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    C.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (let k = 0; k < 3; k++) C.color.push(catiRenk.r, catiRenk.g, catiRenk.b);
  };
  const duvarUc = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    D.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    D.pen.push(0, 0, -1, 0, 0, -1, 0, 0, -1);
    D.cephe.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    for (let k = 0; k < 3; k++) D.color.push(renk.r, renk.g, renk.b);
  };
  catiUc(B[0], h, -B[1], K[0], h, -K[1], m2x, h + rh, -m2y);
  catiUc(B[0], h, -B[1], m2x, h + rh, -m2y, m1x, h + rh, -m1y);
  catiUc(E[0], h, -E[1], A[0], h, -A[1], m1x, h + rh, -m1y);
  catiUc(E[0], h, -E[1], m1x, h + rh, -m1y, m2x, h + rh, -m2y);
  duvarUc(A[0], h, -A[1], B[0], h, -B[1], m1x, h + rh, -m1y);
  duvarUc(K[0], h, -K[1], E[0], h, -E[1], m2x, h + rh, -m2y);
  return true;
}
function binaYaz(b, D, C, renk, catiRenk) {
  if (b.renk) renk = new THREE.Color(b.renk); if (b.cati) catiRenk = new THREE.Color(b.cati);
  const tohum = kar(b.id) % 997 / 997, h = b.h, cik = b.tur === 'roof', basit = cik || h < 5 && /garage|shed/.test(b.tur);
  const stilNo = b.stil === 'saray' ? 4 : b.stil === 'fabrika' ? 3 : b.stil === 'cam' ? 2 : b.stil === 'blok' ? 1 : 0;
  const uAdim = stilNo === 3 ? 3.8 : stilNo === 4 ? 3.2 : 3.4, vAdim = stilNo >= 3 ? 3.5 : 3.3;
  const halka = [[b.p, 1], ...(b.delik || []).map(d => [d, -1])].map(([p, y]) => alan(p) * y > 0 ? p : [...p].reverse());
  if (!cik) for (const p of halka) for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i], [X, Y] = p[(i + 1) % p.length], L = Math.hypot(X - x, Y - y); if (L < .05) continue;
    const u = Math.max(L < 2 ? 0 : 1, Math.round(L / uAdim)), v = Math.max(1, Math.round(h / vAdim)), s = basit || !u ? -1 : Math.floor(tohum * 253) / 256 + stilNo, o = i * 17;
    D.pos.push(x, 0, -y, X, 0, -Y, X, h, -Y, x, 0, -y, X, h, -Y, x, h, -y);
    D.pen.push(o, 0, s, o + u, 0, s, o + u, v, s, o, 0, s, o + u, v, s, o, v, s);
    D.cephe.push(0, v, L, L, v, L, L, 0, L, 0, v, L, L, 0, L, 0, 0, L);
    for (let k = 0; k < 6; k++) D.color.push(renk.r, renk.g, renk.b);
  }
  const kiremit = catiRenk.r / Math.max(catiRenk.b, .01) >= 1.25;
  const egimli = !cik && !b.delik?.length && !stilNo && kiremit && halka[0].length === 4 && Math.abs(alan(halka[0])) < 250 && egimliCati(halka[0], h, D, C, renk, catiRenk);
  if (!egimli) {
    const V = halka.map(p => p.map(q => new THREE.Vector2(...q))), hepsi = V.flat();
    for (const t of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) for (const i of t) { C.pos.push(hepsi[i].x, h, -hepsi[i].y); C.color.push(catiRenk.r, catiRenk.g, catiRenk.b); }
  }
}
const yeni = () => ({ pos: [], pen: [], cephe: [], color: [] });
function binaMesh(D, C, grup) {
  const a = new THREE.Mesh(geo(D.pos, { pen: D.pen, cephe: D.cephe, color: D.color }), duvarMat), b = new THREE.Mesh(geo(C.pos, { color: C.color }), catiMat);
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; grup.add(m); } return [a, b];
}
function yuzey(L, y, mat, grup) {
  const pos = []; for (const p of L) { const v = p.map(q => new THREE.Vector2(...q)); if (alan(p) < 0) v.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of t) pos.push(v[i].x, y, -v[i].y); }
  ekle(pos, mat, grup);
}
function ekle(pos, mat, grup) { if (!pos.length) return; const m = new THREE.Mesh(geo(pos), mat); m.receiveShadow = true; grup.add(m); }
const agaclar = agacSistemi(sahne);

const ozelId = new Map(), secilebilir = [], sokaklar = [], bolgeGruplari = [];
const veri = [];
function bolgeKur(z, kutu) {
  veri.push(z);
  const g = new THREE.Group(), D = yeni(), C = yeni();
  for (const b of z.binalar) {
    if (yapilar.has(b.id)) { b.stil = 'ozel'; tarihiKur(b, g); continue; }
    if (b.stil === 'ozel') continue;   // kendi dosyasında çizilir (kilise.js)
    const o = ozelId.get(b.id), t = kar(b.id);
    if (o) { const d = yeni(), c = yeni(); binaYaz(b, d, c, DUVAR[t % DUVAR.length].clone(), CATI[(t >>> 4) % CATI.length].clone()); const m = binaMesh(d, c, g); for (const x of m) { x.userData.yerler = o; secilebilir.push(x); } o.forEach(q => q.mesh = m); }
    else binaYaz(b, D, C, DUVAR[t % DUVAR.length], CATI[(t >>> 4) % CATI.length]);
  }
  binaMesh(D, C, g);
  yuzey(z.yesil, .02, M.yesil, g); yuzey(z.su, .06, M.su, g); yuzey(z.otopark, .1, M.otopark, g);
  for (const y of z.yollar) if (y.ad && !/footway|service|path|steps/.test(y.tur)) { let L = 0; for (let i = 1; i < y.p.length; i++) L += Math.hypot(y.p[i][0] - y.p[i - 1][0], y.p[i][1] - y.p[i - 1][1]); if (L > 30) sokaklar.push({ L, ad: y.ad, p: y.p.length > 2 ? y.p[y.p.length >> 1] : [(y.p[0][0] + y.p[1][0]) / 2, (y.p[0][1] + y.p[1][1]) / 2] }); }
  yuzey(z.meydan || [], .13, M.tas, g); yuzey((z.peron || []).filter(p => p.at(-1) !== 0), .42, M.peron, g);
  const K = yolKatmanlari(z); for (const k in K) ekle(K[k], M[k], g);
  agaclar.ekle(z, g); susKur(z, g, b => yapilar.has(b.id)); lambalar.bolgeEkle(z, g); sahne.add(g);
  if (kutu) bolgeGruplari.push({ id: z.id, kutu, g });
  golgeZorla = kirli = true;
}
let geceMi = true, golgeZorla = true;
const ortam = { bulut: 0, kar: 0, icerde: false };   // hava.js ve oyuncu.js değiştirir, sonra isik() çağırır
const kamera = kameraKur({ YON, ortam, tuval, lambalar, ciz: () => { kirli = true; } });
const cizim = cizimKur({ renderer, sahne, gok, gunes, ortam });
const _arkaA = new THREE.Color(), _arkaB = new THREE.Color();
function isik() {
  kamera.icerdeAyarla(ortam.icerde);
  const n = geceMi && !ortam.icerde, b = ortam.icerde ? 0 : ortam.bulut; U.gece.value = +n; U.lambaG.value = n ? 2.3 : 0; U.kar.value = ortam.kar; U.islak.value = ortam.yagmur && !ortam.kar && !ortam.icerde ? 1 : 0; lambalar.geceAyarla(n);
  _arkaA.setHex(ortam.icerde ? 0x1b2036 : n ? 0x04060b : 0x9fb4c6).lerp(_arkaB.setHex(n ? 0x0a0b0f : 0x8a949c), b);
  if (!sahne.background) sahne.background = _arkaA.clone(); else sahne.background.copy(_arkaA);
  U.gokRenk.value.setHex(n ? 0x1c2540 : 0x8fbce0).lerp(_arkaB.setHex(n ? 0x222838 : 0x9aa6b0), b);
  gok.color.set(n ? 0xa9b2d0 : 0xe6f0ff); gok.groundColor.set(n ? 0x2a2f4a : 0x9a9078); gok.intensity = n ? 1.15 : 1.7 + b * .2;
  gunes.color.set(n ? 0x9fb4ff : 0xfff0d6); gunes.intensity = (n ? .9 : 2.4) * (1 - b * .65); $('#isik').textContent = geceMi ? 'Gündüz yap' : 'Gece yap';
  cizim.isik(n, b, ortam.kar);
  oyun?.goz?.isikGuncelle(geceMi, ortam);
  golgeZorla = kirli = true;
}
$('#isik').onclick = () => { geceMi = !geceMi; isik(); };
const golgeYer = new THREE.Vector3(1e9, 0, 0); let golgeOlcek = 0;
function golgeGuncelle(cx, cz, s, durdu) {
  const dx = golgeYer.x - cx, dz = golgeYer.z - cz;
  if (dx * dx + dz * dz < (s * .22) ** 2 && s < golgeOlcek * 1.05 && !(durdu && s < golgeOlcek * .8) && !golgeZorla) return;
  golgeZorla = false; golgeYer.set(cx, 0, cz); golgeOlcek = s; const c = gunes.shadow.camera; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 5000 }); c.updateProjectionMatrix();
  gunes.target.position.set(cx, 0, cz); gunes.position.set(cx + GUNES_OFSET.x, GUNES_OFSET.y, cz + GUNES_OFSET.z); renderer.shadowMap.needsUpdate = true;
}
function yerlestir(durdu) {
  if (oyun.goz?.etkin) { oyun.goz.yerlestir(durdu); return; }
  const w = innerWidth, h = innerHeight, o = w / h; kam.left = -olcek * o; kam.right = olcek * o; kam.top = olcek; kam.bottom = -olcek;
  kam.position.copy(hedef).addScaledVector(YON, 4000); kam.lookAt(hedef); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
  const s = Math.min(olcek * Math.max(1.9, o * 1.5), 1600);
  golgeGuncelle(hedef.x, hedef.z, s, durdu);
}
let dizin, bolgeId = null;
let _baslikK = [0, 0, 0, 0], _baslikKirli = true;
const boyut = () => { renderer.setSize(innerWidth, innerHeight); _baslikKirli = true; if (dizin) for (const y of dizin.ozel) y.etW = 0; kirli = true; }; addEventListener('resize', boyut); boyut();
// Kontrol: sürükle kaydır, tekerlek ya da iki parmak yakınlaştır
const isin = new THREE.Raycaster(), duzlem = new THREE.Plane(new THREE.Vector3(0, 1, 0)), nk = new THREE.Vector2(), _yerV = new THREE.Vector3();
const isinla = (x, y) => (isin.setFromCamera(nk.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), aktifKam), isin);
const yer = (x, y) => isinla(x, y).ray.intersectPlane(duzlem, _yerV.set(0, 0, 0));
const par = new Map(); let ustunde = null, kaydi = 0;
const kisit = () => { git.x = THREE.MathUtils.clamp(git.x, -2800, 1800); git.z = THREE.MathUtils.clamp(git.z, -1850, 2100); };
function yakin(k) { gitOlcek = THREE.MathUtils.clamp(gitOlcek * k, 20, 1500); }
tuval.onpointerdown = e => { if (oyun.goz?.etkin || kamera.sagBas(e)) return; tuval.setPointerCapture(e.pointerId); par.set(e.pointerId, [e.clientX, e.clientY]); kaydi = 0; };
const oyun = window.oyun = {
  renderer, sahne,
  get kam() { return aktifKam; },
  set kam(k) { aktifKam = k || kam; },
  kamOrto: kam, lambalar, bolgeGruplari,
  get geceMi() { return geceMi; },
  cizim, kalite, M, hedef, git, veri, secilebilir, ortam, isik, yereGit, bolgeyeGit, golgeGuncelle,
  golgeYenile() { golgeZorla = true; },
  kare: null, takip: false, ciz() { kirli = true; }, zum(k) { gitOlcek = k; }, geceYap(g) { geceMi = g; isik(); }, don: kamera.don, get bakis() { return kamera.bakis; }, get olcek() { return olcek; },
};
const _yerA = new THREE.Vector3();
tuval.onpointermove = e => {
  if (oyun.goz?.etkin || kamera.sagSurukle(e)) return;
  const o = par.get(e.pointerId);
  if (!o) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; const y = v?.object.userData.yerler[0] || null; if (y !== ustunde) { ustunde = y; vurgula(y); } tuval.classList.toggle('sec', !!y); return; }
  if (par.size === 2) { const [a, b] = [...par.values()], once = Math.hypot(a[0] - b[0], a[1] - b[1]); par.set(e.pointerId, [e.clientX, e.clientY]); const [c, d] = [...par.values()]; yakin(once / (Math.hypot(c[0] - d[0], c[1] - d[1]) || 1)); kaydi = 9; return; }
  if (ortam.icerde) return;   // oda haritanın çok dışında: kaydırma kamerayı şehre fırlatır
  const a = yer(...o); if (!a) return; _yerA.copy(a); const b = yer(e.clientX, e.clientY); if (!b) return;
  git.add(_yerA.sub(b)); kisit(); hedef.copy(git); oyun.takip = false; kaydi += Math.hypot(e.clientX - o[0], e.clientY - o[1]); par.set(e.pointerId, [e.clientX, e.clientY]); tuval.classList.add('tut'); kirli = true;
};
tuval.onpointerup = tuval.onpointercancel = e => { if (oyun.goz?.etkin) { par.clear(); return; } if (kamera.sagBirak(e)) return; const vardi = par.delete(e.pointerId); tuval.classList.remove('tut'); if (vardi && kaydi < 5 && e.type === 'pointerup' && !ortam.icerde) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; if (v) { oyun.takip = false; yereGit(v.object.userData.yerler[0]); } } };
tuval.addEventListener('wheel', e => { if (oyun.goz?.etkin) return; e.preventDefault(); yakin(Math.exp(e.deltaY * .0012)); }, { passive: false });
tuval.oncontextmenu = e => e.preventDefault();
let kontur = null;
function vurgula(y) {
  if (kontur) { sahne.remove(kontur); kontur.geometry.dispose(); kontur = null; }
  if (y?.mesh) { kontur = new THREE.LineSegments(new THREE.EdgesGeometry(y.mesh[1].geometry, 30), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })); kontur.position.y = .3; sahne.add(kontur); }
  kirli = true;
}
function yereGit(y) { if (ortam.icerde) return; git.set(y.p[0], 0, -y.p[1]); gitOlcek = 110; ustunde = y; vurgula(y); }
function bolgeyeGit(b) { if (ortam.icerde) return; const k = b.kutu; git.set((k[0] + k[2]) / 2, 0, -(k[1] + k[3]) / 2); gitOlcek = Math.min((k[2] - k[0]) / 2.6, (k[3] - k[1]) / 1.7); }
function baslikKutu() {
  if (_baslikKirli) { const k = $('#baslik').getBoundingClientRect(); _baslikK[0] = k.left; _baslikK[1] = k.top; _baslikK[2] = k.right; _baslikK[3] = k.bottom; _baslikKirli = false; }
  return _baslikK;
}
const sokakEt = Array.from({ length: 16 }, () => { const e = Object.assign(document.createElement('div'), { className: 'sokak' }); document.body.append(e); return e; });
const _v = new THREE.Vector3(), _yazilan = new Set(), _dolu = [], _ozelSira = [];
function sokakAdlari(dolu, v, gozEtkin) {
  let n = 0; _yazilan.clear();   // sokak başına ekranda tek ad
  const cx = aktifKam.position.x, cz = aktifKam.position.z;
  if (olcek < 300 || gozEtkin) for (let i = 0; i < sokaklar.length; i++) {
    const k = sokaklar[i];
    if (_yazilan.has(k.ad)) continue;
    if (gozEtkin && (k.p[0] - cx) ** 2 + (-k.p[1] - cz) ** 2 > 150 * 150) continue;
    v.set(k.p[0], gozEtkin ? 2 : 0, -k.p[1]).project(aktifKam);
    if (v.z > 1 || v.z < -1 || Math.abs(v.x) > .95 || Math.abs(v.y) > .85) continue;
    const x = (v.x + 1) / 2 * innerWidth, t = (1 - v.y) / 2 * innerHeight, w = k.ad.length * 3.6 + 6;
    const r0 = x - w, r1 = t - 9, r2 = x + w, r3 = t + 9;
    let cakisti = false;
    for (let j = 0; j < dolu.length; j++) { const d = dolu[j]; if (r0 < d[2] && r2 > d[0] && r1 < d[3] && r3 > d[1]) { cakisti = true; break; } }
    if (cakisti) continue;
    dolu.push([r0, r1, r2, r3]); _yazilan.add(k.ad); const e = sokakEt[n++];
    if (e.textContent !== k.ad) e.textContent = k.ad;
    e.style.transform = `translate(${x | 0}px,${t | 0}px) translate(-50%,-50%)`;
    if (n === sokakEt.length) break;
  }
  for (let i = 0; i < sokakEt.length; i++) { const h = i >= n; if (sokakEt[i].hidden !== h) sokakEt[i].hidden = h; }
}
let _sonUstunde = undefined;
function etiketler() {
  if (ortam.icerde) {
    for (let i = 0; i < dizin.ozel.length; i++) { const e = dizin.ozel[i].et; if (e.style.visibility !== 'hidden') e.style.visibility = 'hidden'; }
    for (let i = 0; i < sokakEt.length; i++) if (!sokakEt[i].hidden) sokakEt[i].hidden = true;
    return;
  }
  const gozEtkin = !!oyun.goz?.etkin;
  const cx = aktifKam.position.x, cz = aktifKam.position.z;
  _dolu.length = 0; _dolu.push(baslikKutu());
  if (_ozelSira.length !== dizin.ozel.length) { _ozelSira.length = 0; for (const y of dizin.ozel) _ozelSira.push(y); _sonUstunde = undefined; }
  if (gozEtkin) {
    for (let i = 0; i < _ozelSira.length; i++) { const y = _ozelSira[i]; y._d2 = (y.p[0] - cx) ** 2 + (-y.p[1] - cz) ** 2; }
    _ozelSira.sort((a, b) => a._d2 - b._d2);
    _sonUstunde = undefined;
  } else if (ustunde !== _sonUstunde) {
    _sonUstunde = ustunde;
    _ozelSira.sort((a, b) => (b === ustunde) - (a === ustunde));
  }
  for (let i = 0; i < _ozelSira.length; i++) {
    const y = _ozelSira[i];
    if (gozEtkin && y._d2 > 380 * 380) { if (y.et.style.visibility !== 'hidden') y.et.style.visibility = 'hidden'; continue; }
    _v.set(y.p[0], y.h + 3, -y.p[1]).project(aktifKam);
    let ok = _v.z <= 1 && _v.z >= -1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05;
    let r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    if (ok) {
      const x = (_v.x + 1) / 2 * innerWidth, t = (1 - _v.y) / 2 * innerHeight;
      const w = y.etW || (y.etW = y.et.offsetWidth || y.ad.length * 8 + 18);
      r0 = x - w / 2; r1 = t - 28; r2 = x + w / 2; r3 = t;
      for (let j = 0; j < _dolu.length; j++) { const d = _dolu[j]; if (r0 < d[2] && r2 > d[0] && r1 < d[3] && r3 > d[1]) { ok = false; break; } }
    }
    const vis = ok ? 'visible' : 'hidden';
    if (y.et.style.visibility !== vis) y.et.style.visibility = vis;
    if (ok) { _dolu.push([r0, r1, r2, r3]); y.et.style.transform = `translate(${r0 | 0}px,${r1 | 0}px)`; }
    y.et.classList.toggle('uzerinde', y === ustunde);
  }
  sokakAdlari(_dolu, _v, gozEtkin);
  const bx = gozEtkin ? (oyun.ben?.x ?? hedef.x) : hedef.x;
  const by = gozEtkin ? (oyun.ben?.y ?? -hedef.z) : -hedef.z;
  const b = dizin.bolgeler.find(b => bx >= b.kutu[0] && bx <= b.kutu[2] && by >= b.kutu[1] && by <= b.kutu[3]);
  if (b && b.id !== bolgeId) { bolgeId = b.id; $('#bolgeAd').textContent = b.ad; _baslikKirli = true; for (const d of $('#alt').children) { d.classList.toggle('acik', d.dataset.id === b.id); if (d.dataset.id === b.id) $('#alt').scrollTo({ left: d.offsetLeft - innerWidth / 2 + d.offsetWidth / 2, behavior: 'smooth' }); } }
}
let onceki = 0, hareketli = false;
renderer.setAnimationLoop(an => {
  if (!dizin) return; if (kirli) cizim.hizOlc(an - onceki); const k = 1 - Math.exp(-Math.min(an - onceki, 200) / 110); const dt = Math.min(an - onceki, 60) / 1000; if (kamera.kare(dt)) kirli = true; oyun.kare?.(dt); onceki = an;
  if (!oyun.goz?.etkin) {
    const d = hedef.distanceTo(git), f = Math.abs(gitOlcek - olcek);
    if (d > .3 || f > .1) { hedef.lerp(git, k); olcek += (gitOlcek - olcek) * k; hareketli = kirli = true; } else if (hareketli) { hareketli = false; kirli = true; }
  }
  const bn = oyun.ben, gz = oyun.goz?.etkin; if (!ortam.icerde) { const x = gz && bn ? bn.x : hedef.x, y = gz && bn ? bn.y : -hedef.z, a = agaclar.guncelle(x, y); if (oyun.park?.guncelle(x, y) || a) golgeZorla = kirli = true; }
  if (kirli) { kirli = false; yerlestir(!hareketli); cizim.ciz(aktifKam); etiketler(); }
});
$('#kaliteSec').value = kalite; $('#kaliteSec').onchange = e => kaliteSec(e.target.value);   // sayfa seçilen kaliteyle yenilenir
$('#yerBtn').onclick = e => { const p = $('#yerler'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
isik(); dizin = await al('index.json');
for (const y of dizin.ozel) { y.et = Object.assign(document.createElement('div'), { className: 'et ' + y.tur, textContent: y.ad }); document.body.append(y.et); ozelId.has(y.bina) ? ozelId.get(y.bina).push(y) : ozelId.set(y.bina, [y]); }
for (const b of dizin.bolgeler) { const d = Object.assign(document.createElement('button'), { textContent: b.ad.split(':')[0], onclick: () => bolgeyeGit(b) }); d.dataset.id = b.id; $('#alt').append(d); }
for (const t in TUR) { $('#yerler').append(Object.assign(document.createElement('h3'), { textContent: TUR[t][0] })); for (const y of dizin.ozel.filter(y => y.tur === t)) $('#yerler').append(Object.assign(document.createElement('button'), { textContent: y.ad, onclick: () => yereGit(y) })); }
bolgeyeGit(dizin.bolgeler[0]); hedef.copy(git); olcek = gitOlcek; let n = 0;
await Promise.all(dizin.bolgeler.map(async b => { bolgeKur({ id: b.id, ...await al(b.id + '.json') }, b.kutu); sokaklar.sort((a, b) => b.L - a.L); $('#durum').textContent = ++n < dizin.bolgeler.length ? `Yükleniyor ${n}/${dizin.bolgeler.length}` : `${dizin.bolgeler.reduce((t, b) => t + b.bina, 0).toLocaleString('tr')} gerçek bina`; _baslikKirli = true; }));
maskeKur(veri, lambalar.noktalar); mobilyaKur(veri, sahne); oyun.dizin = dizin; kirli = true;
oyun.trafikVeri = await al('trafik.json'); simgelerKur(oyun); kiliseKur(oyun); basecampKur(oyun); mimariKur(oyun);
await import('./oyuncu.js'); import('./hava.js'); import('./ses.js');
