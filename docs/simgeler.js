// Simge yapılar: Poznański Sarayı kubbeleri, Manufaktura giriş kapısı, EC1 baca ve soğutma kulesi.
// Tüm konumlar o.veri içindeki gerçek bina çokgenlerinden hesaplanır; yolların üstüne taşmaz.
import * as THREE from 'three';

const ARAC_YOL = /^(primary|secondary|tertiary|residential|living_street|unclassified|service)$/;

export function birlestir(geolar) {
  const arr = geolar.map(g => g.index ? g.toNonIndexed() : g);
  const uvVar = arr.every(g => g.attributes.uv);
  let n = 0;
  for (const g of arr) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = uvVar ? new Float32Array(n * 2) : null;
  let off = 0, uvOff = 0;
  for (const g of arr) {
    pos.set(g.attributes.position.array, off);
    if (!g.attributes.normal) g.computeVertexNormals();
    nor.set(g.attributes.normal.array, off);
    if (uv) { uv.set(g.attributes.uv.array, uvOff); uvOff += g.attributes.position.count * 2; }
    off += g.attributes.position.count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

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

function parcaMesafe(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / d2));
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
}

function aracYolMesafe(x, y, yollar) {
  let en = Infinity;
  for (const yl of yollar) {
    if (!ARAC_YOL.test(yl.tur.replace('_link', ''))) continue;
    for (let i = 1; i < yl.p.length; i++) {
      const d = parcaMesafe(x, y, yl.p[i - 1], yl.p[i]);
      if (d < en) en = d;
    }
  }
  return en;
}

function binalarBul(o, id) {
  const sonuc = [];
  for (const z of o.veri) for (const b of z.binalar) if (b.id === id) sonuc.push({ b, z });
  return sonuc;
}

function enUzunKenar(p) {
  let en = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    if (!en || L > en.L) en = { a, b, dx, dy, L };
  }
  return en;
}

function ekleMesh(grup, geolar, mat, golge = true) {
  if (!geolar.length) return null;
  const m = new THREE.Mesh(birlestir(geolar), mat);
  m.castShadow = m.receiveShadow = golge;
  grup.add(m);
  return m;
}

/* ---------- 1. Poznański Sarayı (w37550695): köşelere koyu yeşil-gri kubbe ---------- */
function poznanskiKubbeleri(o, grup) {
  const bul = binalarBul(o, 'w37550695')[0];
  if (!bul) return;
  const { b } = bul, p = b.p, h = b.h;
  const k = enUzunKenar(p);
  if (!k) return;
  // Doğu cephesi boyunca kuzeye giden eN, doğuya bakan eE
  let nx = k.dx / k.L, ny = k.dy / k.L;
  if (ny < 0) { nx = -nx; ny = -ny; }
  const ex = ny, ey = -nx;

  const uc = (wx, wy) => p.reduce((en, q) => {
    const s = q[0] * (wx * ex + wy * nx) + q[1] * (wx * ey + wy * ny);
    return !en || s > en.s ? { q, s } : en;
  }, null).q;

  const gd = uc(1, -1), kd = uc(1, 1), gb = uc(-1, -1);
  const ort = [(gd[0] + kd[0]) / 2, (gd[1] + kd[1]) / 2];

  const iceriCek = (q, dx, dy) => {
    let x = q[0] + dx, y = q[1] + dy;
    if (icinde(x, y, p)) return [x, y];
    for (let s = .85; s >= .2; s -= .15) {
      const tx = q[0] + dx * s, ty = q[1] + dy * s;
      if (icinde(tx, ty, p)) return [tx, ty];
    }
    return [x, y];
  };

  const noktalar = [
    { c: iceriCek(gd, -7.8 * ex + 7.8 * nx, -7.8 * ey + 7.8 * ny), r: 5.5, dh: 2.5 },
    { c: iceriCek(kd, -7.8 * ex - 7.8 * nx, -7.8 * ey - 7.8 * ny), r: 4.3, dh: 2.0 },
    { c: iceriCek(gb, 7.8 * ex + 7.8 * nx, 7.8 * ey + 7.8 * ny), r: 4.3, dh: 2.0 },
    { c: iceriCek(ort, -7.8 * ex, -7.8 * ey), r: 4.4, dh: 2.1 },
  ];

  const tasG = [], kubbeG = [];
  for (const { c: [x, y], r, dh } of noktalar) {
    const z = -y;
    tasG.push(
      new THREE.CylinderGeometry(r * 1.03, r * 1.08, dh, 12).translate(x, h + dh / 2, z),
      new THREE.CylinderGeometry(r * 1.12, r * 1.06, .42, 12).translate(x, h + dh + .15, z),
    );
    const kTop = h + dh + .32;
    kubbeG.push(
      new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI * .54).scale(1, 1.18, 1).translate(x, kTop, z),
      new THREE.CylinderGeometry(r * .23, r * .28, r * .36, 8).translate(x, kTop + r * 1.15, z),
      new THREE.ConeGeometry(r * .27, r * .46, 8).translate(x, kTop + r * 1.54, z),
      new THREE.CylinderGeometry(.06, .12, r * .42, 6).translate(x, kTop + r * 1.92, z),
    );
  }
  ekleMesh(grup, tasG, new THREE.MeshLambertMaterial({ color: 0xd4cbb6 }));
  ekleMesh(grup, kubbeG, new THREE.MeshLambertMaterial({ color: 0x4b5f58, flatShading: true }));
}

/* ---------- 2. Manufaktura: tuğla kemerli büyük giriş kapısı ve "MANUFAKTURA" yazısı ---------- */
function manufakturaKapisi(o, grup) {
  const bBati = binalarBul(o, 'w36894066')[0], bDogu = binalarBul(o, 'w188336616')[0];
  if (!bBati || !bDogu) return;

  const kenarSec = (p, doguMu) => {
    let en = null;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 14) continue;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const puan = doguMu ? mx : -mx;
      if (!en || puan > en.puan) en = { mx, my, puan };
    }
    return en;
  };
  const k1 = kenarSec(bBati.b.p, true), k2 = kenarSec(bDogu.b.p, false);
  if (!k1 || !k2) return;

  const cx = (k1.mx + k2.mx) / 2, cy = (k1.my + k2.my) / 2;
  const dx = k2.mx - k1.mx, dy = k2.my - k1.my, bosluk = Math.hypot(dx, dy);
  if (bosluk < 8 || aracYolMesafe(cx, cy, bBati.z.yollar) < 6) return;

  const aci = Math.atan2(dy, dx);
  const W = Math.min(16.4, Math.max(11, bosluk - 1.2)), hw = W / 2, D = 3.0;
  const aR = Math.min(3.3, W * .21), yR = Math.min(1.05, W * .068);
  const yanX = aR + (hw - aR) * .48;

  // Tek kapalı şekille üç tuğla kemer ve basamaklı alınlık (deliksiz, düşük çokgen)
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(-yanX - yR, 0);
  sh.lineTo(-yanX - yR, 3.6);
  sh.absarc(-yanX, 3.6, yR, Math.PI, 0, true);
  sh.lineTo(-yanX + yR, 0);
  sh.lineTo(-aR, 0);
  sh.lineTo(-aR, 4.6);
  sh.absarc(0, 4.6, aR, Math.PI, 0, true);
  sh.lineTo(aR, 0);
  sh.lineTo(yanX - yR, 0);
  sh.lineTo(yanX - yR, 3.6);
  sh.absarc(yanX, 3.6, yR, Math.PI, 0, true);
  sh.lineTo(yanX + yR, 0);
  sh.lineTo(hw, 0);
  sh.lineTo(hw, 11.0);
  sh.lineTo(4.9, 11.0);
  sh.lineTo(4.9, 13.4);
  sh.lineTo(-4.9, 13.4);
  sh.lineTo(-4.9, 11.0);
  sh.lineTo(-hw, 11.0);
  sh.closePath();

  const m4 = new THREE.Matrix4().compose(
    new THREE.Vector3(cx, 0, -cy),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), aci),
    new THREE.Vector3(1, 1, 1),
  );
  const ekle = (arr, g) => { g.applyMatrix4(m4); arr.push(g); };

  const tuglaG = [], susG = [];
  ekle(tuglaG, new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -D / 2));
  // Köşe kulecikleri / pilastr başlıkları
  for (const px of [-hw + .55, -4.85, 4.85, hw - .55]) {
    const ust = Math.abs(px) < 5.5 ? 14.3 : 12.1;
    ekle(tuglaG, new THREE.BoxGeometry(1.15, ust, D + .36).translate(px, ust / 2, 0));
    ekle(susG, new THREE.BoxGeometry(1.38, .34, D + .56).translate(px, ust + .16, 0));
  }
  // Yatay açık tuğla/taş kuşaklar ve dişli saçak
  ekle(susG, new THREE.BoxGeometry(W + .3, .36, D + .34).translate(0, 8.6, 0));
  ekle(susG, new THREE.BoxGeometry(W + .42, .42, D + .46).translate(0, 11.05, 0));
  ekle(susG, new THREE.BoxGeometry(10.2, .42, D + .46).translate(0, 13.45, 0));
  for (let x = -hw + .6; x <= hw - .5; x += 1.05) {
    ekle(susG, new THREE.BoxGeometry(.42, .38, D + .38).translate(x, 10.65, 0));
  }

  ekleMesh(grup, tuglaG, new THREE.MeshLambertMaterial({ color: 0x9a4632 }));
  ekleMesh(grup, susG, new THREE.MeshLambertMaterial({ color: 0xd9c8a9 }));

  // "MANUFAKTURA" tabelası (ön ve arka yüzde okunur)
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 96;
  const g2 = cv.getContext('2d');
  g2.fillStyle = '#2b1815'; g2.fillRect(0, 0, 512, 96);
  g2.strokeStyle = '#d9c8a9'; g2.lineWidth = 5; g2.strokeRect(7, 7, 498, 82);
  g2.fillStyle = '#f6ebd4'; g2.font = '900 54px "Segoe UI","Arial Black",Arial,sans-serif';
  g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.fillText('MANUFAKTURA', 256, 51);
  const doku = new THREE.CanvasTexture(cv);
  doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 4;
  const tabelaMat = new THREE.MeshLambertMaterial({ map: doku, emissive: 0x3b2a1a, emissiveMap: doku, emissiveIntensity: .45 });
  const tabelaGeo = birlestir([
    new THREE.PlaneGeometry(8.9, 1.62).translate(0, 12.18, D / 2 + .12),
    new THREE.PlaneGeometry(8.9, 1.62).rotateY(Math.PI).translate(0, 12.18, -(D / 2 + .12)),
  ]);
  tabelaGeo.applyMatrix4(m4);
  const tabela = new THREE.Mesh(tabelaGeo, tabelaMat);
  grup.add(tabela);
}

/* ---------- 3. EC1 (r16510680): yüksek tuğla baca ve soğutma kulesi ---------- */
function ec1Yapilari(o, grup) {
  const parcalar = binalarBul(o, 'r16510680');
  if (!parcalar.length) return;
  const ana = parcalar.reduce((en, q) => Math.abs(alan(q.b.p)) > Math.abs(alan(en.b.p)) ? q : en);
  const { b, z } = ana, p = b.p, h = b.h;
  const k = enUzunKenar(p);
  if (!k) return;

  // Ana bina eksenleri: eX doğuya, eY kuzeye
  let ex = k.dx / k.L, ey = k.dy / k.L;
  if (ex < 0) { ex = -ex; ey = -ey; }
  const nx = -ey, ny = ex;
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const q of p) {
    const u = q[0] * ex + q[1] * ey, v = q[0] * nx + q[1] * ny;
    if (u < minU) minU = u; if (u > maxU) maxU = u;
    if (v < minV) minV = v; if (v > maxV) maxV = v;
  }
  const uv = (u, v) => [u * ex + v * nx, u * ey + v * ny];
  const aci = Math.atan2(ey, ex);

  // Yüksek tuğla baca: EC1 kazan dairesinin batı ucundan yükselir (yola asla taşmaz)
  let [bx, by] = uv(minU + (maxU - minU) * .17, maxV - 5.5);
  if (!icinde(bx, by, p)) [bx, by] = uv((minU + maxU) / 2, (minV + maxV) / 2);

  const bacaTugla = [], bacaSus = [];
  const bacaQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), aci);
  const bacaM = new THREE.Matrix4().compose(new THREE.Vector3(bx, 0, -by), bacaQ, new THREE.Vector3(1, 1, 1));
  const bacaH = Math.max(54, h + 33);
  const kaideH = h + 5.2, govdeH = bacaH - kaideH;

  bacaTugla.push(
    new THREE.BoxGeometry(5.6, kaideH, 5.6).translate(0, kaideH / 2, 0).applyMatrix4(bacaM),
    new THREE.CylinderGeometry(1.75, 2.85, govdeH, 8).translate(bx, kaideH + govdeH / 2, -by),
    new THREE.CylinderGeometry(2.18, 1.82, 1.4, 8).translate(bx, bacaH - .4, -by),
  );
  bacaSus.push(
    new THREE.BoxGeometry(6.1, .65, 6.1).translate(0, kaideH, 0).applyMatrix4(bacaM),
    new THREE.CylinderGeometry(2.58, 2.66, .55, 8).translate(bx, kaideH + govdeH * .33, -by),
    new THREE.CylinderGeometry(2.22, 2.30, .55, 8).translate(bx, kaideH + govdeH * .66, -by),
    new THREE.CylinderGeometry(2.34, 2.26, .45, 8).translate(bx, bacaH + .28, -by),
  );
  const koyuG = [new THREE.CylinderGeometry(1.55, 1.55, .4, 8).translate(bx, bacaH + .38, -by)];

  // Hiperbolik soğutma kulesi: EC1'in kuzey avlusunda, bina ve yollardan temiz mesafede
  const adaylar = [
    [minU + (maxU - minU) * .76, maxV + 8.6],
    [minU + (maxU - minU) * .72, maxV + 9.5],
    [minU + (maxU - minU) * .80, maxV + 8.0],
    [minU + (maxU - minU) * .18, maxV + 10.0],
  ];
  const bosMu = (x, y) => {
    if (aracYolMesafe(x, y, z.yollar) < 9) return false;
    for (const q of z.binalar) {
      if (q.tur === 'roof') continue;
      if (icinde(x, y, q.p)) return false;
      for (let i = 0; i < q.p.length; i++) {
        if (parcaMesafe(x, y, q.p[i], q.p[(i + 1) % q.p.length]) < 6.4) return false;
      }
    }
    return true;
  };
  let kuleYer = uv(...adaylar[0]);
  for (const a of adaylar) {
    const q = uv(...a);
    if (bosMu(q[0], q[1])) { kuleYer = q; break; }
  }
  const [kx, ky] = kuleYer, kz = -ky, kuleH = 35;

  // Hiperbolik kabuk (LatheGeometry, 16 dilim — düşük çokgen, temiz siluet)
  const profil = [
    [6.3, 3.0], [5.85, 7.2], [5.32, 12.0], [4.80, 17.0],
    [4.42, 22.0], [4.32, 25.5], [4.52, 29.5], [4.95, kuleH],
    [4.62, kuleH], [4.25, 29.5],
  ].map(([r, yy]) => new THREE.Vector2(r, yy));
  const betonG = [
    new THREE.LatheGeometry(profil, 16).translate(kx, 0, kz),
    new THREE.CylinderGeometry(6.55, 6.75, 1.2, 16).translate(kx, .6, kz),
  ];
  // Alt beton ayaklar (10 adet)
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10;
    const ax = kx + Math.cos(a) * 6.05, az = kz + Math.sin(a) * 6.05;
    betonG.push(new THREE.BoxGeometry(.46, 2.5, .46).translate(ax, 2.1, az));
  }
  // Soğutma kulesi üst koyu ağız ve şerit
  koyuG.push(
    new THREE.CylinderGeometry(4.55, 4.2, 1.8, 16).translate(kx, kuleH - 1.2, kz),
    new THREE.CylinderGeometry(5.04, 4.92, .45, 16).translate(kx, kuleH - .25, kz),
  );

  ekleMesh(grup, bacaTugla, new THREE.MeshLambertMaterial({ color: 0x96422f }));
  ekleMesh(grup, bacaSus, new THREE.MeshLambertMaterial({ color: 0xd8c6a6 }));
  ekleMesh(grup, betonG, new THREE.MeshLambertMaterial({ color: 0x9c9890 }));
  ekleMesh(grup, koyuG, new THREE.MeshLambertMaterial({ color: 0x262932 }));
}

/* ---------- 4. Yakın binalar (60 m) ve simgeler: saçak çıkıntısı ve balkon (InstancedMesh, <= 400) ---------- */
function cepheDetayKur(o, grup) {
  const MAX_SACAK = 220, MAX_BALKON = 180, H_IZ = 60;
  const SIMGE_ID = new Set(['w37550695', 'w36894066', 'w188336616', 'r16510680']);
  for (const y of o.dizin?.ozel || []) if (y.bina) SIMGE_ID.add(y.bina);

  const sacakGeo = birlestir([
    new THREE.BoxGeometry(1, .28, .50).translate(0, -.16, .25),
    new THREE.BoxGeometry(1, .14, .68).translate(0, .05, .34),
  ]);
  const balkonGeo = birlestir([
    new THREE.BoxGeometry(2.3, .15, 1.02).translate(0, 0, .51),
    new THREE.BoxGeometry(2.3, .06, .06).translate(0, .94, .99),
    new THREE.BoxGeometry(.06, .06, 1.02).translate(-1.12, .94, .51),
    new THREE.BoxGeometry(.06, .06, 1.02).translate(1.12, .94, .51),
    new THREE.BoxGeometry(2.26, .24, .05).translate(0, .18, .98),
    new THREE.BoxGeometry(.05, .88, .05).translate(-1.12, .48, .98),
    new THREE.BoxGeometry(.05, .88, .05).translate(-.56, .48, .98),
    new THREE.BoxGeometry(.05, .88, .05).translate(0, .48, .98),
    new THREE.BoxGeometry(.05, .88, .05).translate(.56, .48, .98),
    new THREE.BoxGeometry(.05, .88, .05).translate(1.12, .48, .98),
    new THREE.BoxGeometry(.14, .22, .56).translate(-.82, -.16, .28),
    new THREE.BoxGeometry(.14, .22, .56).translate(.82, -.16, .28),
  ]);

  const sacakMat = new THREE.MeshLambertMaterial({ color: 0xe6dfd0 });
  const balkonMat = new THREE.MeshLambertMaterial({ color: 0xd9d2c4 });
  const sacakMesh = new THREE.InstancedMesh(sacakGeo, sacakMat, MAX_SACAK);
  const balkonMesh = new THREE.InstancedMesh(balkonGeo, balkonMat, MAX_BALKON);
  sacakMesh.count = balkonMesh.count = 0;
  sacakMesh.receiveShadow = balkonMesh.receiveShadow = true;
  sacakMesh.frustumCulled = balkonMesh.frustumCulled = false;
  grup.add(sacakMesh, balkonMesh);

  const izgara = new Map(), simgeListe = [];
  for (const z of o.veri) {
    for (const b of z.binalar) {
      if (b.tur === 'roof' || b.h < 6 || b.stil === 'cam' || /garage|shed/.test(b.tur || '')) continue;
      const p = b.p;
      if (!p || p.length < 3) continue;
      const A = alan(p), s = A >= 0 ? 1 : -1;
      let sx = 0, sy = 0;
      for (const q of p) { sx += q[0]; sy += q[1]; }
      const cx = sx / p.length, cy = sy / p.length;
      let r = 0;
      const kenarlar = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], q = p[(i + 1) % p.length];
        const d = Math.hypot(a[0] - cx, a[1] - cy);
        if (d > r) r = d;
        const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy);
        if (L < 4.2) continue;
        const nx = s * dy / L, ny = -s * dx / L;
        kenarlar.push({
          ax: a[0], ay: a[1], dx, dy,
          mx: (a[0] + q[0]) / 2, my: (a[1] + q[1]) / 2,
          L, nx, ny, aci: Math.atan2(nx, -ny),
        });
      }
      if (!kenarlar.length) continue;
      const simgeMi = SIMGE_ID.has(b.id);
      const kayit = {
        b, cx, cy, r, h: b.h, stil: b.stil || '', simgeMi, kenarlar,
        renk: b.stil === 'fabrika' ? 0xd9c7a8 : b.stil === 'saray' ? 0xefe9db : 0xe0d8c8,
      };
      if (simgeMi) simgeListe.push(kayit);
      const gx0 = Math.floor((cx - r) / H_IZ), gx1 = Math.floor((cx + r) / H_IZ);
      const gy0 = Math.floor((cy - r) / H_IZ), gy1 = Math.floor((cy + r) / H_IZ);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const k = gx + ',' + gy;
          let arr = izgara.get(k);
          if (!arr) izgara.set(k, arr = []);
          arr.push(kayit);
        }
      }
    }
  }

  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _pos = new THREE.Vector3(), _olc = new THREE.Vector3(), _eks = new THREE.Vector3(0, 1, 0), _col = new THREE.Color();
  const _gordu = new Set(), _aday = [];
  let sonX = 1e9, sonY = 1e9;

  function guncelle(bx, by, icerde) {
    if (icerde) {
      sacakMesh.visible = balkonMesh.visible = false;
      return;
    }
    sacakMesh.visible = balkonMesh.visible = true;
    const dx0 = bx - sonX, dy0 = by - sonY;
    if (dx0 * dx0 + dy0 * dy0 < 144) return;
    sonX = bx; sonY = by;

    _gordu.clear();
    _aday.length = 0;

    // 1) Ana simge binalar (260 m içindeyse öncelikli)
    for (let i = 0; i < simgeListe.length; i++) {
      const k = simgeListe[i];
      const d = Math.hypot(k.cx - bx, k.cy - by) - k.r;
      if (d < 260) {
        _gordu.add(k);
        k._d = d - 40;   // simge önceliği
        _aday.push(k);
      }
    }

    // 2) Oyuncuya 60 m'den yakın binalar
    const gx0 = Math.floor((bx - 60) / H_IZ), gx1 = Math.floor((bx + 60) / H_IZ);
    const gy0 = Math.floor((by - 60) / H_IZ), gy1 = Math.floor((by + 60) / H_IZ);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        const arr = izgara.get(gx + ',' + gy);
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const k = arr[i];
          if (_gordu.has(k)) continue;
          const d = Math.hypot(k.cx - bx, k.cy - by) - k.r;
          if (d <= 60) {
            _gordu.add(k);
            k._d = d;
            _aday.push(k);
          }
        }
      }
    }

    _aday.sort((a, b) => a._d - b._d);

    let sN = 0, bN = 0;
    for (let i = 0; i < _aday.length && (sN + bN) < 400; i++) {
      const k = _aday[i];
      _col.setHex(k.renk);
      const katAdim = k.stil === 'fabrika' || k.stil === 'saray' ? 3.5 : 3.3;
      const katSay = Math.round(k.h / katAdim);
      const balkonlu = k.stil !== 'fabrika' && katSay >= 3;

      for (let j = 0; j < k.kenarlar.length && (sN + bN) < 400; j++) {
        const e = k.kenarlar[j];
        if (sN < MAX_SACAK) {
          _q.setFromAxisAngle(_eks, e.aci);
          _m4.compose(_pos.set(e.mx, k.h - .04, -e.my), _q, _olc.set(e.L + .36, 1, 1));
          sacakMesh.setMatrixAt(sN, _m4);
          sacakMesh.setColorAt(sN, _col);
          sN++;
        }
        if (balkonlu && bN < MAX_BALKON && e.L >= 6.8 && (sN + bN) < 400) {
          _q.setFromAxisAngle(_eks, e.aci);
          const adet = e.L >= 16 ? 2 : 1;
          const ustKat = Math.min(4, katSay - 1);
          for (let kat = 2; kat <= ustKat && bN < MAX_BALKON && (sN + bN) < 400; kat++) {
            const byuk = k.stil === '' && katSay >= 2 ? (1.18 + (kat - 1) * (katSay - 1.18) / (katSay - 1)) * katAdim : kat * katAdim;
            for (let m = 0; m < adet && bN < MAX_BALKON && (sN + bN) < 400; m++) {
              const t = adet === 1 ? .5 : (m === 0 ? .30 : .70);
              const px = e.ax + e.dx * t, py = e.ay + e.dy * t;
              _m4.compose(_pos.set(px, byuk - .08, -py), _q, _olc.set(1, 1, 1));
              balkonMesh.setMatrixAt(bN, _m4);
              balkonMesh.setColorAt(bN, _col);
              bN++;
            }
          }
        }
      }
    }

    sacakMesh.count = sN;
    balkonMesh.count = bN;
    sacakMesh.instanceMatrix.needsUpdate = true;
    balkonMesh.instanceMatrix.needsUpdate = true;
    if (sacakMesh.instanceColor) sacakMesh.instanceColor.needsUpdate = true;
    if (balkonMesh.instanceColor) balkonMesh.instanceColor.needsUpdate = true;
  }

  return guncelle;
}

export function simgelerKur(o) {
  const grup = new THREE.Group();
  grup.name = 'simgeler';
  poznanskiKubbeleri(o, grup);
  manufakturaKapisi(o, grup);
  ec1Yapilari(o, grup);
  o.detayGuncelle = cepheDetayKur(o, grup);
  o.sahne.add(grup);
  o.simgeler = grup;
  o.ciz();
  return grup;
}
