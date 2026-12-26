// Dworzec Łódź Fabryczna (r6791118): mevcut 3 parça üstüne modern kavisli çelik kaburgalı cam çatı,
// cam cephe, giriş saçakları ve "ŁÓDŹ FABRYCZNA" yazıları. Malzeme başına tek mesh (4 mesh, <15 bin üçgen).
import * as THREE from 'three';
import { birlestir } from './simgeler.js';

function alan(p) {
  let t = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    t += a[0] * b[1] - b[0] * a[1];
  }
  return t / 2;
}

function binalarBul(o, id) {
  const sonuc = [];
  for (const z of o.veri) for (const b of z.binalar) if (b.id === id) sonuc.push({ b, z });
  return sonuc;
}

function camDokuYap() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4f7f9e');
  gr.addColorStop(0.5, '#6da0bc');
  gr.addColorStop(1, '#3a627d');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  // Cam panellerde hafif iç mekan sıcak ışığı ve gökyüzü yansıması
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const sicak = (x * 7 + y * 13) % 5 === 0;
      g.fillStyle = sicak ? 'rgba(255, 224, 158, 0.24)' : ((x + y) % 2 ? 'rgba(210, 238, 255, 0.14)' : 'rgba(24, 42, 62, 0.14)');
      g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
  }
  g.strokeStyle = 'rgba(30, 42, 56, 0.72)';
  g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    const p = i * 64;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function tabelaDokuYap() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#14243b';
  g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#f5c542';
  g.fillRect(0, 0, 1024, 9);
  g.fillRect(0, 151, 1024, 9);
  g.strokeStyle = 'rgba(218, 232, 248, 0.45)';
  g.lineWidth = 3;
  g.strokeRect(10, 16, 1004, 128);
  g.fillStyle = '#f4f8ff';
  g.font = '800 72px "Segoe UI","Arial Black",Arial,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ŁÓDŹ FABRYCZNA', 512, 83);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function kutuSegment(a, b, en, boy) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const L = Math.hypot(dx, dy, dz);
  if (L < 0.05) return null;
  const g = new THREE.BoxGeometry(en, boy, L + 0.06);
  const m = new THREE.Matrix4();
  const orta = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const yon = new THREE.Vector3(dx / L, dy / L, dz / L);
  const yuk = Math.abs(yon.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sag = new THREE.Vector3().crossVectors(yuk, yon).normalize();
  const gercekYuk = new THREE.Vector3().crossVectors(yon, sag).normalize();
  m.makeBasis(sag, gercekYuk, yon);
  m.setPosition(orta);
  g.applyMatrix4(m);
  return g;
}

function quadGeo(a, b, c, d, u0, v0, u1, v1) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array([
    a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
    a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z,
  ]);
  const uv = new Float32Array([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function kesitSpan(puv, u) {
  const vs = [];
  for (let i = 0; i < puv.length; i++) {
    const a = puv[i], b = puv[(i + 1) % puv.length];
    if ((a[0] <= u && b[0] > u) || (b[0] <= u && a[0] > u)) {
      const t = (u - a[0]) / (b[0] - a[0]);
      vs.push(a[1] + t * (b[1] - a[1]));
    }
  }
  if (vs.length < 2) return null;
  return [Math.min(...vs), Math.max(...vs)];
}

export function istasyonKur(o) {
  const parcalar = binalarBul(o, 'r6791118');
  if (!parcalar.length) return null;

  // Üç parça ortak eksende (batı -> doğu hafif güneydoğuya eğik)
  const eU = [0.9963, -0.0860], eV = [0.0860, 0.9963];
  const uvTo3 = (u, v, y) => new THREE.Vector3(u * eU[0] + v * eV[0], y, -(u * eU[1] + v * eV[1]));

  const celikG = [], camG = [], aydinG = [], tabelaG = [];

  const tabelaEkle = (x, y, z, aci, en, boy, ciftYon = false) => {
    const kasa = new THREE.BoxGeometry(en + 0.35, boy + 0.25, 0.24).rotateY(aci).translate(x, y, z);
    celikG.push(kasa);
    const nx = Math.sin(aci), nz = Math.cos(aci);
    tabelaG.push(new THREE.PlaneGeometry(en, boy).rotateY(aci).translate(x + nx * 0.14, y, z + nz * 0.14));
    if (ciftYon) tabelaG.push(new THREE.PlaneGeometry(en, boy).rotateY(aci + Math.PI).translate(x - nx * 0.14, y, z - nz * 0.14));
  };

  const sacakEkle = (cx, cy, nx, ny, genislik, derinlik, yukseklik) => {
    const aci = Math.atan2(nx, -ny);
    const ex = -ny, ey = nx; // cephe boyunca birim vektör
    const ox = cx + nx * (derinlik / 2 + 0.2), oy = cy + ny * (derinlik / 2 + 0.2);
    // Üst çelik çerçeve + cam tavan + sıcak ışıklı tavan altlığı
    celikG.push(new THREE.BoxGeometry(genislik + 0.5, 0.34, derinlik + 0.4).rotateY(aci).translate(ox, yukseklik, -oy));
    camG.push(new THREE.BoxGeometry(genislik - 0.3, 0.12, derinlik - 0.2).rotateY(aci).translate(ox, yukseklik + 0.2, -oy));
    aydinG.push(new THREE.BoxGeometry(genislik - 0.6, 0.12, derinlik - 0.6).rotateY(aci).translate(ox, yukseklik - 0.2, -oy));
    // İnce V-tipi destek kolonları
    const sutunN = Math.max(2, Math.round(genislik / 9) + 1);
    for (let i = 0; i < sutunN; i++) {
      const s = (i / (sutunN - 1) - 0.5) * (genislik - 2.2);
      const bx = cx + ex * s + nx * (derinlik - 0.6);
      const by = cy + ey * s + ny * (derinlik - 0.6);
      const taban = new THREE.Vector3(bx, 0, -by);
      const ust1 = new THREE.Vector3(bx + ex * 0.55, yukseklik - 0.15, -(by + ey * 0.55));
      const ust2 = new THREE.Vector3(bx - ex * 0.55, yukseklik - 0.15, -(by - ey * 0.55));
      const k1 = kutuSegment(taban, ust1, 0.24, 0.24);
      const k2 = kutuSegment(taban, ust2, 0.24, 0.24);
      if (k1) celikG.push(k1);
      if (k2) celikG.push(k2);
    }
  };

  // Parçaları batıdan doğuya sırala
  const sirali = [...parcalar].sort((a, b) => {
    const mx = p => p.reduce((s, q) => s + q[0], 0) / p.length;
    return mx(a.b.p) - mx(b.b.p);
  });

  sirali.forEach(({ b }, idx) => {
    const h = b.h || 7.2;
    const P = alan(b.p) > 0 ? b.p : [...b.p].reverse();
    const puv = P.map(([x, y]) => [x * eU[0] + y * eU[1], x * eV[0] + y * eV[1]]);
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [u, v] of puv) {
      if (u < minU) minU = u; if (u > maxU) maxU = u;
      if (v < minV) minV = v; if (v > maxV) maxV = v;
    }
    const boyU = maxU - minU, enV = maxV - minV;
    const yukselis = enV > 60 ? 11.2 : enV > 32 ? 7.2 : 5.4;
    const dilimU = Math.max(6, Math.min(12, Math.round(boyU / 9.5)));
    const yayAdim = 10;

    // 1. Kavisli çelik kaburgalı cam çatı (her kesitte gerçek çokgen genişliğine oturur)
    const kesitler = [];
    for (let i = 0; i <= dilimU; i++) {
      const u = minU + 1.1 + (boyU - 2.2) * (i / dilimU);
      const sp = kesitSpan(puv, u);
      if (!sp || sp[1] - sp[0] < 6) continue;
      const v0 = sp[0] + 0.45, v1 = sp[1] - 0.45;
      const gen = v1 - v0;
      const nokta = [];
      for (let j = 0; j <= yayAdim; j++) {
        const s = j / yayAdim;
        const v = v0 + gen * s;
        const yay = Math.pow(Math.sin(Math.PI * s), 0.78);
        const y = h + 0.55 + yukselis * (gen / Math.max(enV, 1)) * yay;
        nokta.push(uvTo3(u, v, y));
      }
      kesitler.push({ u, v0, v1, nokta });
    }

    for (let i = 0; i < kesitler.length; i++) {
      const k = kesitler[i];
      // Kavisli çelik kaburga
      for (let j = 0; j < yayAdim; j++) {
        const a = k.nokta[j].clone().add(new THREE.Vector3(0, 0.22, 0));
        const q = k.nokta[j + 1].clone().add(new THREE.Vector3(0, 0.22, 0));
        const seg = kutuSegment(a, q, 0.46, 0.52);
        if (seg) celikG.push(seg);
      }
      // Cam çatı yüzeyi ve boyuna çelik aşıklar
      if (i < kesitler.length - 1) {
        const kn = kesitler[i + 1];
        for (let j = 0; j < yayAdim; j++) {
          camG.push(quadGeo(k.nokta[j], kn.nokta[j], kn.nokta[j + 1], k.nokta[j + 1], i * 1.1, j * 0.5, (i + 1) * 1.1, (j + 1) * 0.5));
          // İki yönlü görünüm için alt kaplama yok, dışarıdan her zaman kapalı
        }
        for (const jj of [0, 2, 5, 8, yayAdim]) {
          const a = k.nokta[jj].clone().add(new THREE.Vector3(0, 0.16, 0));
          const q = kn.nokta[jj].clone().add(new THREE.Vector3(0, 0.16, 0));
          const seg = kutuSegment(a, q, 0.30, 0.34);
          if (seg) celikG.push(seg);
        }
        // Çatı tepesinde sıcak iç aydınlatma şeridi
        const t1 = k.nokta[5].clone().add(new THREE.Vector3(0, -0.35, 0));
        const t2 = kn.nokta[5].clone().add(new THREE.Vector3(0, -0.35, 0));
        const isikSeg = kutuSegment(t1, t2, 1.8, 0.22);
        if (isikSeg) aydinG.push(isikSeg);
      }
    }

    // Kavisli çatının iki ucundaki cam alınlıklar
    if (kesitler.length >= 2) {
      for (const [k, ters] of [[kesitler[0], true], [kesitler[kesitler.length - 1], false]]) {
        for (let j = 0; j < yayAdim; j++) {
          const p0 = k.nokta[j], p1 = k.nokta[j + 1];
          const b0 = new THREE.Vector3(p0.x, h + 0.2, p0.z);
          const b1 = new THREE.Vector3(p1.x, h + 0.2, p1.z);
          camG.push(ters ? quadGeo(b1, b0, p0, p1, 0, 0, 1, 1) : quadGeo(b0, b1, p1, p0, 0, 0, 1, 1));
        }
      }
    }

    // 2. Cam cephe kaplaması, dikmeler ve üst parapet kirişi
    let doguSacakVar = false;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], q = P[(i + 1) % P.length];
      const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy);
      if (L < 3.5) continue;
      const nx = dy / L, ny = -dx / L;
      const aci = Math.atan2(nx, -ny);
      const mx = (a[0] + q[0]) / 2 + nx * 0.24;
      const my = (a[1] + q[1]) / 2 + ny * 0.24;

      const camPlaka = new THREE.PlaneGeometry(L, h - 0.3);
      const uv = camPlaka.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (L / 9), uv.getY(k) * (h / 7));
      camPlaka.rotateY(aci).translate(mx, h / 2 + 0.1, -my);
      camG.push(camPlaka);

      // Yatay üst ve orta çelik kirişler
      celikG.push(
        new THREE.BoxGeometry(L + 0.2, 0.45, 0.38).rotateY(aci).translate(mx, h + 0.2, -my),
        new THREE.BoxGeometry(L, 0.22, 0.30).rotateY(aci).translate(mx, h * 0.52, -my),
      );

      // Düşey cephe dikmeleri (her ~6.5 m)
      const dikN = Math.max(2, Math.round(L / 6.5));
      for (let d = 0; d <= dikN; d++) {
        const t = d / dikN;
        const px = a[0] + dx * t + nx * 0.28;
        const py = a[1] + dy * t + ny * 0.28;
        celikG.push(new THREE.BoxGeometry(0.24, h + 0.3, 0.32).rotateY(aci).translate(px, h / 2 + 0.1, -py));
      }

      // 3. Giriş saçakları ve "ŁÓDŹ FABRYCZNA" yazıları
      const guney = ny < -0.75;
      const dogu = nx > 0.75;
      const kuzey = ny > 0.75;

      // Batı ana salon (idx === 0): kuzey giriş, doğu giriş ve güney ana cephe
      if (idx === 0) {
        if (kuzey && L > 35) {
          // Kuzey ana giriş saçağı ve "ŁÓDŹ FABRYCZNA" tabelası (yaya meydanı, w459892178 pavyonunun batısında temiz alan)
          const gx = a[0] + dx * 0.72, gy = a[1] + dy * 0.72;
          sacakEkle(gx, gy, nx, ny, 20, 4.4, 6.2);
          tabelaEkle(gx + nx * 4.7, 7.6, -(gy + ny * 4.7), aci, 15.5, 2.3, true);
        } else if (dogu && L > 50) {
          // Doğu yüz (kameranın doğrudan gördüğü ve oyuncunun (-442, 425) hemen yanında kalan yüz)
          const gx = a[0] + dx * 0.76, gy = a[1] + dy * 0.76;
          sacakEkle(gx, gy, nx, ny, 22, 4.4, 5.8);
          tabelaEkle(gx + nx * 4.8, 7.2, -(gy + ny * 4.8), aci, 16.5, 2.4);
          // Güney-doğu kısımda yüksek çatı alınlık tabelası
          const tx = a[0] + dx * 0.30, ty = a[1] + dy * 0.30;
          tabelaEkle(tx + nx * 0.7, h + 2.1, -(ty + ny * 0.7), aci, 18.0, 2.6);
        } else if (guney && L > 50) {
          // Güney ana cephe (kameranın gördüğü geniş güney yüz)
          const gx = a[0] + dx * 0.5, gy = a[1] + dy * 0.5;
          sacakEkle(gx, gy, nx, ny, 26, 4.8, 5.8);
          tabelaEkle(gx + nx * 0.7, h + 2.2, -(gy + ny * 0.7), aci, 21.0, 3.0);
        }
      }

      // Orta salon (idx === 1): kuzey meydan giriş saçağı ve tabelası ((-442, 425) güneyinde)
      if (idx === 1 && kuzey && L > 40) {
        const gx = a[0] + dx * 0.78, gy = a[1] + dy * 0.78;
        sacakEkle(gx, gy, nx, ny, 18, 4.2, 5.6);
        tabelaEkle(gx + nx * 4.5, 7.0, -(gy + ny * 4.5), aci, 14.5, 2.1, true);
      }

      // Doğu salon (idx === 2): güney cephe ve doğu giriş saçağı + tabelalar
      if (idx === 2) {
        if (guney && L > 40) {
          const gx = a[0] + dx * 0.5, gy = a[1] + dy * 0.5;
          tabelaEkle(gx + nx * 0.6, h + 2.0, -(gy + ny * 0.6), aci, 19.0, 2.7);
        } else if (dogu && L > 14 && !doguSacakVar) {
          doguSacakVar = true;
          const gx = a[0] + dx * 0.5, gy = a[1] + dy * 0.5;
          sacakEkle(gx, gy, nx, ny, 14, 3.8, 5.6);
          tabelaEkle(gx + nx * 4.1, 7.0, -(gy + ny * 4.1), aci, 13.0, 2.0);
        }
      }
    }
  });

  const grup = new THREE.Group();
  grup.name = 'istasyon';

  const camDoku = camDokuYap();
  const tabelaDoku = tabelaDokuYap();

  const celikMat = new THREE.MeshLambertMaterial({ color: 0x343e4c });
  const camMat = new THREE.MeshLambertMaterial({
    map: camDoku,
    emissive: 0x264b68,
    emissiveMap: camDoku,
    emissiveIntensity: 0.48,
    side: THREE.DoubleSide,
  });
  const aydinMat = new THREE.MeshLambertMaterial({
    color: 0xf4eee0,
    emissive: 0xffd78a,
    emissiveIntensity: 0.62,
  });
  const tabelaMat = new THREE.MeshLambertMaterial({
    map: tabelaDoku,
    emissive: 0xcfe2ff,
    emissiveMap: tabelaDoku,
    emissiveIntensity: 0.55,
  });

  const ekle = (geolar, mat, golge) => {
    if (!geolar.length) return null;
    const m = new THREE.Mesh(birlestir(geolar), mat);
    m.castShadow = m.receiveShadow = golge;
    grup.add(m);
    return m;
  };

  ekle(celikG, celikMat, true);
  ekle(camG, camMat, true);
  ekle(aydinG, aydinMat, false);
  ekle(tabelaG, tabelaMat, false);

  o.sahne.add(grup);
  o.istasyon = grup;
  o.ciz();
  return grup;
}
