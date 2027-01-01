// Sokak lambaları: yolların kenarına 35 m arayla InstancedMesh, gece ışık halesi (gündüz hale yok).
import * as THREE from 'three';

const LAMBA_YOL = /^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$/;
const ARALIK = 35;
const MIN_MESAFE = 24;
const H_LAMBA = 24;
const H_BINA = 40;

function birlestir(geolar) {
  const arr = geolar.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0;
  for (const g of arr) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let off = 0;
  for (const g of arr) {
    pos.set(g.attributes.position.array, off);
    nor.set(g.attributes.normal.array, off);
    off += g.attributes.position.count * 3;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

function haleDoku(duraklar) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, renk] of duraklar) gr.addColorStop(k, renk);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function noktaIcinde(x, y, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

export function lambaSistemiKur(YOL, YON) {
  const direkGeo = birlestir([
    new THREE.CylinderGeometry(.09, .14, 6.2, 5).translate(0, 3.1, 0),
    new THREE.CylinderGeometry(.21, .26, .55, 5).translate(0, .275, 0),
    new THREE.BoxGeometry(1.3, .1, .1).translate(.62, 6.14, 0),
    new THREE.BoxGeometry(.65, .14, .34).translate(1.25, 6.13, 0),
  ]);
  const ampulGeo = new THREE.BoxGeometry(.5, .12, .26).translate(1.25, 6.02, 0);

  const havaHaleGeo = new THREE.PlaneGeometry(4.4, 4.4);
  const tabanPos = new Float32Array(havaHaleGeo.attributes.position.array);
  const qKam = new THREE.Quaternion(), v = new THREE.Vector3(), zEksen = new THREE.Vector3(0, 0, 1);
  function bakisAyarla(yon) {
    qKam.setFromUnitVectors(zEksen, yon);
    const arr = havaHaleGeo.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      v.set(tabanPos[i], tabanPos[i + 1], tabanPos[i + 2]).applyQuaternion(qKam);
      arr[i] = v.x; arr[i + 1] = v.y; arr[i + 2] = v.z;
    }
    havaHaleGeo.attributes.position.needsUpdate = true;
  }
  bakisAyarla(YON);
  const yerHaleGeo = new THREE.PlaneGeometry(13.5, 13.5).rotateX(-Math.PI / 2);

  const direkMat = new THREE.MeshLambertMaterial({ color: 0x353c4a });
  const ampulMat = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });
  const havaHaleMat = new THREE.MeshBasicMaterial({
    map: haleDoku([[0, 'rgba(255,248,212,1)'], [.26, 'rgba(255,204,110,.58)'], [.58, 'rgba(255,170,70,.16)'], [1, 'rgba(255,150,50,0)']]),
    transparent: true, opacity: .78, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const yerHaleMat = new THREE.MeshBasicMaterial({
    map: haleDoku([[0, 'rgba(255,214,132,.85)'], [.38, 'rgba(255,188,92,.42)'], [.72, 'rgba(255,160,65,.11)'], [1, 'rgba(255,145,45,0)']]),
    transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  });

  const lambaIzgara = new Map();
  const havaHaleler = [], yerHaleler = [];
  let sonGece = true;
  let gozModu = false;
  let toplam = 0;

  function yakinLamba(x, y) {
    const gx = Math.floor(x / H_LAMBA), gy = Math.floor(y / H_LAMBA);
    const m2 = MIN_MESAFE * MIN_MESAFE;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const arr = lambaIzgara.get((gx + i) + ',' + (gy + j));
        if (!arr) continue;
        for (const p of arr) if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < m2) return true;
      }
    }
    return false;
  }

  function lambaKaydet(x, y) {
    const k = Math.floor(x / H_LAMBA) + ',' + Math.floor(y / H_LAMBA);
    let arr = lambaIzgara.get(k);
    if (!arr) lambaIzgara.set(k, arr = []);
    arr.push([x, y]);
  }

  function bolgeEkle(z, grup) {
    const binaIz = new Map();
    for (const b of z.binalar) {
      if (b.tur === 'roof') continue;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const q of b.p) {
        if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
        if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1];
      }
      for (let gx = Math.floor((x0 - 1) / H_BINA); gx <= Math.floor((x1 + 1) / H_BINA); gx++) {
        for (let gy = Math.floor((y0 - 1) / H_BINA); gy <= Math.floor((y1 + 1) / H_BINA); gy++) {
          const k = gx + ',' + gy;
          let arr = binaIz.get(k);
          if (!arr) binaIz.set(k, arr = []);
          arr.push(b);
        }
      }
    }
    const binadaMi = (x, y) => {
      const arr = binaIz.get(Math.floor(x / H_BINA) + ',' + Math.floor(y / H_BINA));
      if (!arr) return false;
      for (const b of arr) {
        if (noktaIcinde(x, y, b.p) && !b.delik?.some(d => noktaIcinde(x, y, d))) return true;
      }
      return false;
    };

    const noktalar = [];
    let sira = 0;
    for (const y of z.yollar) {
      const k = y.tur.replace('_link', '');
      if (!LAMBA_YOL.test(k) || y.p.length < 2) continue;
      const w = y.w || YOL[k] || 7;
      const kenar = w / 2 + .65;
      let biriken = 0, hedef = ARALIK * .5;
      for (let i = 1; i < y.p.length; i++) {
        const a = y.p[i - 1], b = y.p[i];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        if (L < .2) continue;
        const tx = dx / L, ty = dy / L;
        while (biriken + L >= hedef) {
          const t = (hedef - biriken) / L;
          const px = a[0] + dx * t, py = a[1] + dy * t;
          const ilkTaraf = (sira++ & 1) ? 1 : -1;
          for (const taraf of [ilkTaraf, -ilkTaraf]) {
            const nx = ty * taraf, ny = -tx * taraf;
            const lx = px + nx * kenar, ly = py + ny * kenar;
            if (!yakinLamba(lx, ly) && !binadaMi(lx, ly)) {
              lambaKaydet(lx, ly);
              noktalar.push([lx, ly, -nx, -ny]);
              break;
            }
          }
          hedef += ARALIK;
        }
        biriken += L;
      }
    }

    const n = noktalar.length;
    if (!n) return 0;
    toplam += n;

    const direk = new THREE.InstancedMesh(direkGeo, direkMat, n);
    const ampul = new THREE.InstancedMesh(ampulGeo, ampulMat, n);
    const havaHale = new THREE.InstancedMesh(havaHaleGeo, havaHaleMat, n);
    const yerHale = new THREE.InstancedMesh(yerHaleGeo, yerHaleMat, n);

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), olc = new THREE.Vector3(1, 1, 1), eksen = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const [lx, ly, ix, iy] = noktalar[i];
      const aci = Math.atan2(iy, ix);
      m4.compose(pos.set(lx, 0, -ly), q.setFromAxisAngle(eksen, aci), olc);
      direk.setMatrixAt(i, m4);
      ampul.setMatrixAt(i, m4);

      const hx = lx + ix * 1.25, hz = -(ly + iy * 1.25);
      m4.makeTranslation(hx, 5.95, hz);
      havaHale.setMatrixAt(i, m4);
      m4.makeTranslation(hx, .42, hz);
      yerHale.setMatrixAt(i, m4);
    }
    direk.instanceMatrix.needsUpdate = ampul.instanceMatrix.needsUpdate = havaHale.instanceMatrix.needsUpdate = yerHale.instanceMatrix.needsUpdate = true;
    direk.frustumCulled = ampul.frustumCulled = havaHale.frustumCulled = yerHale.frustumCulled = false;
    havaHale.renderOrder = 2;
    yerHale.renderOrder = 1;
    havaHale.visible = sonGece && !gozModu;
    yerHale.visible = sonGece;

    havaHaleler.push(havaHale);
    yerHaleler.push(yerHale);
    grup.add(direk, ampul, havaHale, yerHale);
    return n;
  }

  function geceAyarla(n) {
    sonGece = !!n;
    ampulMat.color.setHex(sonGece ? 0xffe6a3 : 0x7c828f);
    for (const h of havaHaleler) h.visible = sonGece && !gozModu;
    for (const h of yerHaleler) h.visible = sonGece;
  }

  function gozAyarla(etkin) {
    gozModu = !!etkin;
    for (const h of havaHaleler) h.visible = sonGece && !gozModu;
  }

  return { bolgeEkle, geceAyarla, gozAyarla, bakisAyarla, get sayi() { return toplam; } };
}
