// Trafiğin görünen yüzü: arabalar, trafik lambaları, yaya ışıkları. Sürüş kuralları trafik.js içinde.
import * as THREE from 'three';
import { HAFIF, mat } from './malzeme.js';
import { arabaKutu } from './carpisma.js';
import { arabaYap, arabaBoy, arabaRenk } from './tasit.js';
import { trafikKur, evre } from './trafik.js';
const SAYI = HAFIF ? 7 : 12, TIPLER = ['yeni', 'suv', 'yeni', 'polonez', 'suv', 'yeni', 'fiat125', 'yeni', 'suv', 'maluch', 'yeni', 'zuk'];
const YANIK = [0xff2a1c, 0xffb21e, 0x2cff6a], SONUK = [0x2c0907, 0x2a1c05, 0x06260f], SIRA = { kirmizi: [1, 0, 0], hazir: [1, 1, 0], yesil: [0, 0, 1], sari: [0, 1, 0] };

export function trafikSahne({ o, ag, ben, araclar, tramlar, zeminY, dolu }) {
  const sim = trafikKur(ag, Array.from({ length: SAYI }, (_, i) => { const tip = TIPLER[i], [b, e] = arabaBoy(tip); return { tip, b, e }; })), saat = () => Date.now() / 1000;

  /* ---------- arabalar ---------- */
  const golgeC = Object.assign(document.createElement('canvas'), { width: 64, height: 128 }), q2 = golgeC.getContext('2d'); q2.filter = 'blur(7px)'; q2.fillStyle = '#000'; q2.fillRect(13, 14, 38, 100);
  const golgeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(golgeC), transparent: true, opacity: .55, depthWrite: false }), golgeG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const grup = new THREE.Group(); o.sahne.add(grup);
  // Gölge haritası her kare çizilmez; hareket edenin gölgesi yerde iz bırakmasın diye altına yumuşak gölge konur
  const golgesiz = g => g.traverse(m => { m.castShadow = false; });
  const govde = sim.arabalar.map((c, i) => { const g = arabaYap(c.tip, arabaRenk(c.tip, i * 5 + 1)), t = g.userData.tasit; t.kendi = true; t.sur(true); const s = new THREE.Mesh(golgeG, golgeM), k = g.scale.x; s.scale.set(c.e * 3.1 / k, 1, c.b * 2.5 / k); s.position.y = .1; g.add(s); golgesiz(g); g.visible = false; grup.add(g); return { g, t, yakin: false }; });

  /* ---------- lambalar: direk, kutu ve camlar üç toplu çizimde ---------- */
  const direk = [], kutu = [], cam = [], Y = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), dn = new THREE.Quaternion(), ol = new THREE.Vector3(), yr = new THREE.Vector3(), boyaNo = ag.isiklar.map(() => []);
  const ekle = (L, x, y, h, aci, a, b, c) => L.push(m4.compose(yr.set(x, h, -y), dn.setFromAxisAngle(Y, aci), ol.set(a, b, c)).clone());
  // (fx, fy): camların baktığı yön
  const baslik = (x, y, h, fx, fy, no, grup, yaya) => {
    const aci = Math.atan2(fx, -fy), n = yaya ? 2 : 3, a = yaya ? .3 : .4; ekle(kutu, x, y, h, aci, yaya ? .42 : .52, n * a + .16, .3);
    for (let i = 0; i < n; i++) { boyaNo[no].push([cam.length, grup, yaya ? i * 2 : i, yaya]); ekle(cam, x + fx * .16, y + fy * .16, h + ((n - 1) / 2 - i) * a, aci, a * .84, a * .84, 1); }
  };
  ag.yollar.forEach((y, i) => { for (const t of [0, 1]) {
    const d = y['d' + t]; if (!d) continue; const P = t ? [...y.p].reverse() : y.p; let s = d[0] + 1.3, j = 1, L = 0; while (j < P.length - 1 && L + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]) < s) { L += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); j++; }
    const a = P[j - 1], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, k = y.w / 2 + .7, x = a[0] + dx * (s - L) + dy * k, yy = a[1] + dy * (s - L) - dx * k;
    if (dolu(x, yy)) continue; const uzun = y.w >= 9, H = uzun ? 6.2 : 3.9; ekle(direk, x, yy, H / 2, 0, 1, H, 1); baslik(x - dx * .22, yy - dy * .22, 3.1, -dx, -dy, d[1], d[2]);
    if (uzun) { const u = Math.min(y.w * .55, 6); ekle(kutu, x - dy * u / 2, yy + dx * u / 2, 6.1, Math.atan2(dx, -dy), u, .12, .12); baslik(x - dy * u - dx * .1, yy + dx * u - dy * .1, 5.75, -dx, -dy, d[1], d[2]); }
  } });
  for (const g of ag.gecitler) for (const r of g.r) if (r.no >= 0) { const L = r.b - r.a || 1, ux = (r.B[0] - r.A[0]) / L, uy = (r.B[1] - r.A[1]) / L; for (const [p, k] of [[r.A, 1], [r.B, -1]]) { const x = p[0] - ux * k * .9 - uy * k * 1.9, y = p[1] - uy * k * .9 + ux * k * 1.9; if (dolu(x, y)) continue; ekle(direk, x, y, 1.45, 0, .8, 2.9, .8); baslik(x + ux * k * .2, y + uy * k * .2, 2.5, ux * k, uy * k, r.no, r.grup, true); } }
  const toplu = (geo, m, L) => { const k = new THREE.InstancedMesh(geo, m, L.length); L.forEach((q, i) => k.setMatrixAt(i, q)); k.castShadow = false; k.receiveShadow = !HAFIF; k.computeBoundingSphere(); o.sahne.add(k); return k; };
  toplu(new THREE.CylinderGeometry(.075, .095, 1, 6), mat({ color: 0x4a4f55 }), direk); toplu(new THREE.BoxGeometry(1, 1, 1), mat({ color: 0x15171a }), kutu);
  const camlar = toplu(new THREE.CircleGeometry(.5, HAFIF ? 8 : 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), cam), renk = new THREE.Color(), sonHal = []; cam.forEach((_, i) => camlar.setColorAt(i, renk.setHex(0x0a0a0a)));
  function lambaKare(t) {
    let degisti = false;
    ag.isiklar.forEach(([, , , kavsak], no) => {
      const E = evre(no, kavsak, t), yaya = [0, 1].map(g => { const [d, kalan] = E[1 - g]; return E[g][0] !== 'kirmizi' || d !== 'yesil' ? 0 : kalan > 4 ? 1 : kalan * 2 % 1 > .5 ? 1 : 2; }), hal = E[0][0] + E[1][0] + yaya; if (sonHal[no] === hal) return; sonHal[no] = hal; degisti = true;
      for (const [i, g, c, y] of boyaNo[no]) { const yan = y ? c ? yaya[g] === 1 : yaya[g] === 0 : SIRA[E[g][0]][c]; camlar.setColorAt(i, renk.setHex((yan ? YANIK : SONUK)[c])); }
    });
    if (degisti) camlar.instanceColor.needsUpdate = true;
  }

  /* ---------- çevredeki engeller ---------- */
  const engel = [], ek = []; let bx = 0, by = 0, durdu = 0, kutular = [], kornaBekle = 0;
  const uzunArac = (x, y, aci, [b, e], ekstra) => { for (const m of [-1, 0, 1]) engel.push({ x: x + Math.sin(aci) * m * (b - e), y: y - Math.cos(aci) * m * (b - e), r: e, ...ekstra }); };
  function engeller(dt) {
    engel.length = ek.length = 0; let vx = (ben.x - bx) / Math.max(dt, .004), vy = (ben.y - by) / Math.max(dt, .004); bx = ben.x; by = ben.y; const h = Math.hypot(vx, vy); if (h > 45) vx = vy = 0; durdu = h < .3 ? durdu + dt : 0;
    if (!ben.tram) {
      const k = { vx, vy, tur: 'oyuncu', sabit: durdu > 5 };
      if (ben.arac?.tur === 'araba') { uzunArac(ben.x, ben.y, ben.aci, arabaBoy(ben.arac.tip), k); ek.push({ x: ben.x, y: ben.y, vx, vy }); }
      else { engel.push({ x: ben.x, y: ben.y, r: .7, ...k }); if (h > 1) engel.push({ x: ben.x + vx * .7, y: ben.y + vy * .7, r: .7, ...k, sabit: false }); if (ben.arac) ek.push({ x: ben.x, y: ben.y, vx, vy, pay: 1.5 }); }
    }
    for (const a of araclar) if (a !== ben.arac && Math.abs(a.x - ben.x) < 220 && Math.abs(a.y - ben.y) < 220) { if (a.tur === 'araba') uzunArac(a.x, a.y, a.aci, arabaBoy(a.tip), { tur: 'sabit', sabit: !a.gel }); else engel.push({ x: a.x, y: a.y, r: .6, tur: 'sabit', sabit: true }); }
    for (const t of tramlar) if (Math.hypot(t.x - ben.x, t.y - ben.y) < 240 && t.iz.length) {
      const v = t.bekle > 0 ? 0 : t.hiz, [dx, dy] = t.yonu, k = { vx: dx * v, vy: dy * v, r: 1.45, tur: 'tramvay' }; engel.push({ x: t.x, y: t.y, ...k }); ek.push({ x: t.x, y: t.y, vx: k.vx, vy: k.vy, pay: 2.5 });
      for (let i = 3; i < Math.min(31, t.iz.length); i += 3) { const [x, y] = t.iz[i]; engel.push({ x, y, ...k }); ek.push({ x, y, pay: 2.2 }); }
      for (let m = 3; m < v * 2.5; m += 3) engel.push({ x: t.x + dx * m, y: t.y + dy * m, ...k, gelecek: true });
    }
    for (const p of o.yayalar || []) if (p.e && !p.r) engel.push({ x: p.x, y: p.y, r: .35, tur: 'yaya' });
    return engel;
  }
  // Tramvayın önündeki en yakın engele ya da kırmızı ışığa kalan yol. onde(m): raylarda m metre ileri
  function tramOnu(t, onde, D) {
    let en = sim.tramIsik(t.x, t.y, ...t.yonu);
    for (let m = 2; m < D && m < en; m += 2) {
      const [x, y] = onde(m), dokun = (u, v, r) => (u - x) ** 2 + (v - y) ** 2 < r * r;
      if (sim.arabalar.some(c => c.acik && (dokun(c.F[0], c.F[1], 2.3) || dokun(c.A[0], c.A[1], 2.3))) || ben.tram !== t && !ben.oda && (ben.arac?.tur === 'araba' ? dokun(ben.x, ben.y, 3) : dokun(ben.x, ben.y, 1.9)) || tramlar.some(k => k !== t && k.yonu && k.yonu[0] * t.yonu[0] + k.yonu[1] * t.yonu[1] > .5 && k.iz.some((q, i) => i % 3 === 0 && i < 31 && dokun(q[0], q[1], 1.6)))) en = Math.min(en, m - 3);
    }
    return en;
  }

  function kare(dt, gizle) {
    const t = saat(); lambaKare(t); grup.visible = !gizle; if (gizle || dt <= 0) { kutular = []; return; }
    sim.kare(dt, ben.x, ben.y, engeller(dt), t); kutular = []; kornaBekle -= dt;
    sim.arabalar.forEach((c, i) => {
      const k = govde[i]; k.g.visible = c.acik; if (!c.acik) return; const u = Math.hypot(c.x - ben.x, c.y - ben.y), yakin = u < (HAFIF ? 14 : k.yakin ? 44 : 38);
      if (yakin !== k.yakin) { k.yakin = yakin; k.t.yakin(yakin); k.t.sur(true); golgesiz(k.g); }
      k.g.position.set(c.x, zeminY(c.x, c.y), -c.y); k.g.rotation.y = c.aci; kutular.push(Object.assign(arabaKutu(c.x, c.y, c.aci, [c.b, c.e]), { trafik: c }));
      if (c.neden === 'oyuncu' && c.bekle > 3.5 && u < 25 && kornaBekle <= 0) { kornaBekle = 9; o.ses?.korna?.(c.tip, u); }
    });
  }
  return { kare, tramOnu, ag, sim, arabalar: sim.arabalar, get kutular() { return kutular; }, gecebilir: r => sim.gecebilir(r, ek) };
}
