// Üç özel iç mekân: Manekin (krep), The Brick Coffee Factory (kahveci), Czupito (shot barı)
import * as THREE from 'three';

function seri(g, geo, mat, list) {
  if (!list.length) return null;
  const inst = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  const s = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    p.set(it.p[0], it.p[1], it.p[2]);
    if (it.r) q.setFromEuler(e.set(it.r[0] || 0, it.r[1] || 0, it.r[2] || 0));
    else q.identity();
    s.set(it.s[0], it.s[1], it.s[2]);
    m4.compose(p, q, s);
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.setHex(it.c));
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  g.add(inst);
  return inst;
}

function tuvalDoku(w, h, ciz, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function pano(g, w, h, x, y, z, ry, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  g.add(m);
  return m;
}

function tuglaMat(rx, ry) {
  const pal = ['#9b3b2c', '#8c3224', '#ab4634', '#7e2d22', '#a2402e', '#923828'];
  const tex = tuvalDoku(256, 256, (q, w, h) => {
    q.fillStyle = '#b6ada0';
    q.fillRect(0, 0, w, h);
    const satir = 8, sutun = 4, bw = w / sutun, bh = h / satir;
    for (let r = 0; r < satir; r++) {
      const kay = (r & 1) ? bw / 2 : 0;
      for (let c = -1; c <= sutun; c++) {
        const bx = c * bw + kay + 2, by = r * bh + 2;
        q.fillStyle = pal[((r * 7 + (c + 2) * 3) & 15) % pal.length];
        q.fillRect(bx, by, bw - 4, bh - 4);
        q.fillStyle = 'rgba(0,0,0,0.12)';
        q.fillRect(bx, by + bh - 8, bw - 4, 4);
      }
    }
  }, [rx, ry]);
  return new THREE.MeshLambertMaterial({ map: tex });
}

/* ---------- 1. Manekin (sıcak, biraz tiyatro havasında krep restoranı) ---------- */
function manekinKur({ kutu, nk, kisi, parlak, kure, engel, odaIsik, W, D, g }) {
  const bx = [], cy = [], sp = [];
  const b = (x, y, z, w, h, d, c, r) => bx.push({ p: [x, y, z], s: [w, h, d], c, r });
  const s = (x, y, z, r1, h, c, rot) => cy.push({ p: [x, y, z], s: [r1 * 2, h, r1 * 2], c, r: rot });
  const k = (x, y, z, r1, c, sy = 1) => sp.push({ p: [x, y, z], s: [r1 * 2, r1 * 2 * sy, r1 * 2], c });

  // Ahşap lambri ve tiyatro havasında bordo perde saçakları
  b(0, .9, -D / 2 + .24, W, 1.8, .12, 0x5c3622);
  b(-W / 2 + .24, .9, 0, .12, 1.8, D, 0x5c3622);
  b(0, 5.55, -D / 2 + .32, W - .4, .75, .28, 0x731d28);
  for (const x of [-10.2, -6.2, 1.6, 10.2]) b(x, 3.6, -D / 2 + .3, .7, 3.8, .24, 0x641822);
  b(-W / 2 + .32, 5.55, 0, .28, .75, D - .4, 0x731d28);

  // Duvar çerçeveleri (arka ve sol duvar)
  const cerceve = (x, y, z, ry, resimRenk, icRenk) => {
    const d = ry ? [0.08, 1.45, 1.1] : [1.1, 1.45, 0.08];
    const d2 = ry ? [0.09, 1.18, .84] : [.84, 1.18, 0.09];
    const d3 = ry ? [0.10, .42, .46] : [.46, .42, 0.10];
    b(x, y, z, d[0], d[1], d[2], 0xb88b44);
    b(x + (ry ? .02 : 0), y, z + (ry ? 0 : .02), d2[0], d2[1], d2[2], resimRenk);
    b(x + (ry ? .03 : 0), y + .12, z + (ry ? 0 : .03), d3[0], d3[1], d3[2], icRenk);
  };
  cerceve(-7.6, 3.4, -D / 2 + .28, 0, 0xf2e4cc, 0x8f2932);
  cerceve(4.2, 3.4, -D / 2 + .28, 0, 0xf0dfc4, 0x2c5664);
  cerceve(7.4, 3.4, -D / 2 + .28, 0, 0xf2e4cc, 0xb86f2c);
  cerceve(-W / 2 + .28, 3.4, -3.6, 1, 0xf2e4cc, 0x7a2b38);
  cerceve(-W / 2 + .28, 3.4, .2, 1, 0xefe1c8, 0xc48a34);
  cerceve(-W / 2 + .28, 3.4, 4.0, 1, 0xf2e4cc, 0x355c52);

  // İç tabela: sıcak krem zeminli MANEKIN panosu
  const panoMat = new THREE.MeshBasicMaterial({
    map: tuvalDoku(512, 128, (q, w, h) => {
      q.fillStyle = '#f5ead6'; q.fillRect(0, 0, w, h);
      q.strokeStyle = '#6d1f2a'; q.lineWidth = 8; q.strokeRect(8, 8, w - 16, h - 16);
      q.strokeStyle = '#c49648'; q.lineWidth = 2; q.strokeRect(16, 16, w - 32, h - 32);
      q.fillStyle = '#2d1810'; q.font = 'bold 64px Georgia,serif';
      q.textAlign = 'center'; q.textBaseline = 'middle';
      q.fillText('MANEKIN', w / 2, h / 2 + 2);
    }),
  });
  pano(g, 5.2, 1.3, -2.5, 4.4, -D / 2 + .28, 0, panoMat);

  // Açık krep tezgâhı: yuvarlak saclar, üstünde krep, kase ve tabaklar
  engel.push([-6.7, -6.8, 1.7, -4.0]);
  b(-2.5, .8, -5.4, 7.4, 1.6, 1.8, 0x6e4128);
  b(-2.5, 1.64, -5.4, 7.6, .1, 1.95, 0xeadbc4);
  b(-2.5, .8, -4.46, 7.0, 1.2, .08, 0x522e1c);
  for (const gx of [-4.0, -1.2]) {
    s(gx, 1.75, -5.4, .62, .12, 0x22242a);           // yuvarlak döküm krep sacı
    s(gx, 1.83, -5.4, .50, .035, 0xe8b658);          // üstünde pişen krep
  }
  b(-1.05, 1.88, -5.35, .52, .05, .28, 0xd89c42, [0, .35, 0]);  // katlanmaya başlayan krep
  b(-4.65, 1.88, -5.2, .52, .04, .04, 0xc89a64, [0, .5, 0]);    // tahta krep spatulası
  s(-2.6, 1.88, -5.75, .26, .32, 0xf2ede4);                     // hamur kasesi
  s(.35, 1.86, -5.4, .34, .32, 0xf7f4ee);                       // tabak yığını

  // Vitrin mankenleri (3 dekoratif terzi/vitrin mankeni)
  const manken = (mx, mz, kusakRenk, aci) => {
    engel.push([mx - 1.0, mz - 1.0, mx + 1.0, mz + 1.0]);
    b(mx, .28, mz, 1.25, .56, 1.25, 0x4d2a1b);
    s(mx, 1.15, mz, .06, 1.2, 0xb88b44);             // pirinç ayak
    s(mx, 1.85, mz, .24, .52, 0xebe0cc);             // bel
    s(mx, 2.38, mz, .32, .56, 0xf2e8d5);             // gövde
    b(mx, 2.32, mz, .68, .16, .48, kusakRenk, [0, aci, .28]);  // tiyatro kuşağı
    s(mx, 2.78, mz, .10, .24, 0xe5d8c0);             // boyun
    k(mx, 3.08, mz, .22, 0xf2e8d5, 1.18);            // baş
    s(mx, 3.30, mz, .26, .08, kusakRenk);            // küçük şapka kenarı
  };
  manken(-8.8, -6.4, 0x8a1f2d, .4);
  manken(8.6, -6.2, 0x265c68, -.5);
  manken(-9.2, 3.8, 0xb8742a, .8);

  // Ahşap masalar, sandalyeler ve masalarda tabakta katlanmış krep
  const masa = (mx, mz) => {
    engel.push([mx - 1.7, mz - 1.6, mx + 1.7, mz + 1.6]);
    b(mx, 1.22, mz, 2.4, .12, 1.6, 0x7c4a2b);        // masa tablası
    for (const dx of [-1.0, 1.0]) for (const dz of [-.62, .62]) b(mx + dx, .6, mz + dz, .12, 1.2, .12, 0x56321d);
    // 2 sandalye (kuzey ve güney)
    for (const dir of [-1, 1]) {
      const sz = mz + dir * 1.05;
      b(mx, .72, sz, .82, .1, .76, 0x6b3e24);
      b(mx, 1.22, sz + dir * .34, .82, .92, .1, 0x6b3e24);
      b(mx, .36, sz, .7, .7, .64, 0x4f2c18);
    }
    // Tabaklar ve katlanmış krepler
    for (const dx of [-.62, .62]) {
      s(mx + dx, 1.31, mz + (dx < 0 ? .18 : -.18), .33, .05, 0xf8f6f0);
      b(mx + dx, 1.37, mz + (dx < 0 ? .18 : -.18), .38, .06, .24, 0xe4ad4e, [0, dx * .7, 0]);
      b(mx + dx + .04, 1.42, mz + (dx < 0 ? .16 : -.16), .30, .05, .18, 0xcf8c34, [0, dx * .7 + .35, 0]);
      k(mx + dx, 1.47, mz + (dx < 0 ? .18 : -.18), .06, dx < 0 ? 0x9c202c : 0x462616);
    }
    s(mx, 1.42, mz, .09, .28, 0xc89a42);             // küçük mumluk/vazo
  };
  masa(-6.2, -.4); masa(5.2, -2.6); masa(5.6, 2.6); masa(-5.6, 4.2);

  // Sarkıt lambalar (4 sıcak sarkıt lamba + odaIsik)
  [[-2.5, -5.4], [-6.2, -.4], [5.2, -2.6], [5.6, 2.6]].forEach(([lx, lz], i) => {
    s(lx, 5.05, lz, .035, 1.7, 0x262022);
    s(lx, 4.18, lz, .44, .34, 0x7c222e);
    const lm = parlak(0xffd888);
    kutu(g, .32, .32, .32, lx, 3.92, lz, lm, kure);
    odaIsik.push({ m: lm, mod: 'mum', i });
  });

  seri(g, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), bx);
  seri(g, new THREE.CylinderGeometry(.5, .5, 1, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }), cy);
  seri(g, new THREE.SphereGeometry(.5, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), sp);

  // Garson ve bir konuk
  kisi(-2.5, -7.1, 0, 3);
  kisi(7.7, -2.6, -Math.PI / 2, 1);

  nk('krep', -2.5, -2.8, 'Krep sipariş et');
  nk('masa', 2.4, 2.6, 'Masaya otur');
}

/* ---------- 2. The Brick Coffee Factory (fabrika havalı kahveci) ---------- */
function brickKur({ kutu, nk, kisi, parlak, kure, engel, odaIsik, W, D, g }) {
  const bx = [], cy = [], sp = [];
  const b = (x, y, z, w, h, d, c, r) => bx.push({ p: [x, y, z], s: [w, h, d], c, r });
  const s = (x, y, z, r1, h, c, rot) => cy.push({ p: [x, y, z], s: [r1 * 2, h, r1 * 2], c, r: rot });
  const k = (x, y, z, r1, c, sy = 1) => sp.push({ p: [x, y, z], s: [r1 * 2, r1 * 2 * sy, r1 * 2], c });

  // Çıplak kırmızı tuğla duvarlar (küçük canvas doku)
  pano(g, W, 6, 0, 3, -D / 2 + .22, 0, tuglaMat(5.5, 2));
  pano(g, D, 6, -W / 2 + .22, 3, 0, Math.PI / 2, tuglaMat(4.25, 2));
  // Endüstriyel siyah çelik dikmeler
  for (const x of [-6.5, 4.5]) b(x, 3, -D / 2 + .3, .28, 6, .22, 0x1d1f24);

  // Tebeşir tahtası menü (arka duvarda)
  b(-1.0, 3.85, -D / 2 + .28, 6.5, 2.45, .14, 0x3a2a1e);
  const menuMat = new THREE.MeshBasicMaterial({
    map: tuvalDoku(640, 256, (q, w, h) => {
      q.fillStyle = '#1d2124'; q.fillRect(0, 0, w, h);
      q.strokeStyle = 'rgba(240,236,225,0.45)'; q.lineWidth = 4; q.strokeRect(12, 12, w - 24, h - 24);
      q.fillStyle = '#f2d49b'; q.font = 'bold 34px "Segoe UI",sans-serif';
      q.textAlign = 'center'; q.textBaseline = 'middle';
      q.fillText('THE BRICK  ·  COFFEE', w / 2, 46);
      q.strokeStyle = 'rgba(242,212,155,0.5)'; q.lineWidth = 2;
      q.beginPath(); q.moveTo(46, 72); q.lineTo(w - 46, 72); q.stroke();
      q.fillStyle = '#ece9e0'; q.font = '600 22px "Segoe UI",sans-serif'; q.textAlign = 'left';
      const sol = ['ESPRESSO ..... 11 zł', 'FLAT WHITE ... 16 zł', 'CAPPUCCINO ... 15 zł', 'LATTE ........ 17 zł'];
      const sag = ['V60 DRIP ..... 18 zł', 'CHEMEX ....... 20 zł', 'COLD BREW .... 17 zł', 'BROWNIE ...... 16 zł'];
      sol.forEach((t, i) => q.fillText(t, 44, 108 + i * 34));
      sag.forEach((t, i) => q.fillText(t, 344, 108 + i * 34));
    }),
  });
  pano(g, 6.2, 2.2, -1.0, 3.85, -D / 2 + .36, 0, menuMat);

  // Kahve barı ve pirinç / siyah espresso makinesi
  engel.push([-5.7, -6.2, 3.7, -3.4]);
  b(-1.0, .82, -4.8, 8.4, 1.64, 1.8, 0x3b2a20);
  b(-1.0, 1.69, -4.8, 8.6, .12, 1.95, 0x24262b);
  for (const dx of [-5.0, -1.0, 3.0]) b(dx, .82, -3.86, .14, 1.64, .1, 0x181a1e);
  // Pirinç/siyah espresso makinesi
  b(-2.6, 2.18, -4.8, 2.15, .86, 1.0, 0x191b20);
  b(-2.6, 2.66, -4.8, 2.22, .12, 1.05, 0xd4a23e);     // pirinç üst bant
  b(-2.6, 2.52, -4.27, 2.1, .16, .08, 0xd4a23e);      // pirinç ön şerit
  b(-2.6, 1.80, -4.25, 2.0, .08, .36, 0xb8bcc4);      // damlama tepsisi
  for (const gx of [-3.15, -2.05]) {
    s(gx, 2.24, -4.22, .16, .24, 0xc89a3c);           // grup başlığı
    s(gx, 1.92, -4.22, .11, .18, 0xf4f1ea);           // espresso fincanı
  }
  for (const cx of [-3.2, -2.7, -2.2]) s(cx, 2.82, -4.9, .12, .2, 0xf2efe8); // üstte fincanlar
  // Değirmen + V60 standı
  b(-.2, 2.04, -4.8, .54, .58, .54, 0x1b1d22);
  s(-.2, 2.55, -4.8, .22, .48, 0x6b4426);             // çekirdek haznesi
  b(1.6, 1.98, -4.8, 1.1, .46, .5, 0x24262b);
  s(1.3, 2.34, -4.8, .18, .28, 0xd6d2c8);             // V60 karaf
  s(2.0, 2.28, -4.8, .18, .36, 0xc89a3c);             // pirinç ibrik

  // Siyah metal raflar + kavanozlar (sol duvar ve sağ arka)
  const raf = (rx, rz, d, dikey) => {
    const w = dikey ? 1.1 : d, dd = dikey ? d : 1.1;
    engel.push([rx - w / 2 - .5, rz - dd / 2 - .5, rx + w / 2 + .5, rz + dd / 2 + .5]);
    const kose = dikey ? [[-.48, -d / 2 + .1], [.48, -d / 2 + .1], [-.48, d / 2 - .1], [.48, d / 2 - .1]]
                       : [[-d / 2 + .1, -.48], [d / 2 - .1, -.48], [-d / 2 + .1, .48], [d / 2 - .1, .48]];
    for (const [dx, dz] of kose) b(rx + dx, 2.25, rz + dz, .09, 4.5, .09, 0x181a1f);
    const jarRenk = [0x6e4326, 0xc88a3a, 0x422a1b, 0xd8cdb8, 0x8c4e2a];
    for (let kat = 0; kat < 4; kat++) {
      const yy = .75 + kat * 1.12;
      b(rx, yy, rz, w, .08, dd, 0x22252b);
      for (let j = 0; j < 4; j++) {
        const of = -d / 2 + .6 + j * ((d - 1.2) / 3);
        const jx = dikey ? rx + .1 : rx + of, jz = dikey ? rz + of : rz + .1;
        s(jx, yy + .28, jz, .18, .46, jarRenk[(kat * 3 + j) % jarRenk.length]);
        s(jx, yy + .53, jz, .16, .08, 0x1a1c20);      // kavanoz kapağı
      }
    }
  };
  raf(-9.9, -4.2, 4.2, true);
  raf(-9.9, 1.4, 4.2, true);
  raf(8.1, -6.5, 2.8, false);

  // Çuvallar (kahve çekirdeği çuvalları)
  const cuval = (cx, cz, adet) => {
    engel.push([cx - 1.0, cz - 1.0, cx + 1.0, cz + 1.0]);
    for (let i = 0; i < adet; i++) {
      const ox = (i % 2) * .62 - .3, oz = Math.floor(i / 2) * .55 - .2;
      k(cx + ox, .42 + (i === 2 ? .58 : 0), cz + oz, .48, i % 2 ? 0xa68356 : 0xb89668, .85);
      s(cx + ox, .82 + (i === 2 ? .58 : 0), cz + oz, .14, .18, 0x7c5e3a);
    }
  };
  cuval(-7.8, -6.6, 3);
  cuval(-7.8, 3.4, 2);
  cuval(7.2, -5.2, 2);

  // İki küçük endüstriyel masa ve tabureler
  for (const [mx, mz] of [[-4.8, 1.8], [2.4, 1.6]]) {
    engel.push([mx - 1.5, mz - 1.3, mx + 1.5, mz + 1.3]);
    b(mx, 1.22, mz, 2.0, .1, 1.5, 0x6b462b);
    for (const dx of [-.85, .85]) b(mx + dx, .6, mz, .1, 1.2, 1.3, 0x1c1e24);
    s(mx - .35, 1.38, mz, .12, .22, 0xf2efe8);
    for (const dir of [-1, 1]) {
      s(mx, .78, mz + dir * .95, .30, .1, 0x7c5032);
      s(mx, .39, mz + dir * .95, .07, .75, 0x1b1d22);
    }
  }

  // Cam önü bar tezgâhı ve bar tabureleri (sağ cephe)
  engel.push([7.0, -3.0, 10.2, 5.2]);
  b(9.1, 1.72, 1.1, 1.15, .12, 7.2, 0x7a4e2e);
  for (const dz of [-2.2, 1.1, 4.4]) {
    b(9.1, .86, dz, .9, 1.7, .12, 0x1b1d22);
    b(10.0, 2.5, dz, .12, 5.0, .14, 0x1b1d22);        // cam cephe dikmesi
  }
  b(10.0, .35, 1.1, .14, .7, 7.6, 0x262930);          // cam alt pervazı
  for (const sz of [-1.6, .2, 2.0, 3.8]) {
    s(7.65, 1.12, sz, .32, .1, 0x865634);             // bar taburesi oturağı
    s(7.65, .56, sz, .07, 1.1, 0x1b1d22);
    s(7.65, .06, sz, .28, .08, 0x1b1d22);
  }
  s(9.0, 1.9, .4, .12, .24, 0xf4f0e8);                // cam kenarında kahve fincanı
  b(9.0, 1.82, 2.1, .55, .06, .75, 0x2d323c);         // defter/laptop

  // Sarkan ampuller (4 çıplak Edison ampul + odaIsik)
  [[-3.2, -4.6], [1.2, -4.6], [-4.8, 1.8], [7.6, 1.1]].forEach(([lx, lz], i) => {
    s(lx, 5.1, lz, .03, 1.6, 0x18191e);
    s(lx, 4.28, lz, .09, .18, 0xb88b44);              // pirinç duy
    const lm = parlak(0xffcf70);
    kutu(g, .26, .34, .26, lx, 4.02, lz, lm, kure);
    odaIsik.push({ m: lm, mod: 'mum', i });
  });

  seri(g, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), bx);
  seri(g, new THREE.CylinderGeometry(.5, .5, 1, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }), cy);
  seri(g, new THREE.SphereGeometry(.5, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), sp);

  // Barista ve bir müşteri
  kisi(-1.0, -6.6, 0, 5);
  kisi(-4.8, 4.2, Math.PI, 3);

  nk('kahve', -1.0, -2.0, 'Kahve al');
  nk('cam', 5.8, 1.1, 'Cam kenarına otur');
}

/* ---------- 3. Czupito (küçük, renkli shot barı) ---------- */
function czupitoKur({ kutu, nk, kisi, parlak, kure, engel, odaIsik, dans, W, D, g }) {
  const bx = [], cy = [], shot = [];
  const b = (x, y, z, w, h, d, c, r) => bx.push({ p: [x, y, z], s: [w, h, d], c, r });
  const s = (x, y, z, r1, h, c) => cy.push({ p: [x, y, z], s: [r1 * 2, h, r1 * 2], c });

  // Uzun bar (sol taraf) + arka şişe rafları
  engel.push([-8.3, -6.6, -5.3, 5.8]);
  b(-6.8, .95, -.4, 2.0, 1.9, 11.4, 0x261736);
  b(-6.8, 1.94, -.4, 2.18, .1, 11.6, 0x160e22);
  b(-5.68, .24, -.4, .16, .1, 11.0, 0x9aa2b4);        // ayak demiri
  for (const ry of [2.4, 3.4]) b(-10.35, ry, -.4, .65, .1, 10.4, 0x1e132b);
  const siseRenk = [0xff2e97, 0x00e5ff, 0xffe135, 0x39ff14, 0xff6b2b, 0xb44cff];
  for (let i = 0; i < 16; i++) {
    s(-10.3, 2.82 + (i % 2) * 1.0, -4.8 + Math.floor(i / 2) * 1.25, .14, .72, siseRenk[i % siseRenk.length]);
  }

  // Sıra sıra renkli shot bardakları (InstancedMesh)
  const shotRenk = [0xff2e97, 0x00e5ff, 0xffe135, 0x39ff14, 0xff6b2b, 0xb44cff, 0xff3b4e, 0x2ef2b8];
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 14; i++) {
      shot.push({
        p: [-6.15 - r * .55, 2.16, -5.0 + i * .72],
        s: [.24, .34, .24],
        c: shotRenk[(i * 3 + r * 5) % shotRenk.length],
      });
    }
  }
  // Birinde küçük alev (odaIsik ile titreyen)
  s(-6.15, 2.38, .04, .11, .12, 0x28b8ff);            // mavi alev tabanı
  const alev1 = parlak(0xff8c1a), alev2 = parlak(0xffe84a);
  kutu(g, .24, .44, .24, -6.15, 2.58, .04, alev1, kure);
  kutu(g, .13, .26, .13, -6.15, 2.52, .04, alev2, kure);
  odaIsik.push({ m: alev1, mod: 'alev', i: 0 }, { m: alev2, mod: 'alev', i: 2 });

  // Arkada yalnız isimlerin yazdığı büyük tahta (uydurma, zararsız isimler)
  b(2.2, 3.25, -D / 2 + .28, 11.7, 4.0, .14, 0x120d1d);
  const tahtaMat = new THREE.MeshBasicMaterial({
    map: tuvalDoku(1024, 384, (q, w, h) => {
      q.fillStyle = '#151320'; q.fillRect(0, 0, w, h);
      q.strokeStyle = '#ff3ca6'; q.lineWidth = 5; q.strokeRect(10, 10, w - 20, h - 20);
      const adlar = [
        'Bursztyn', 'Łódzka Noc', 'Zielony Tramwaj', 'Różowy Neon', 'Czerwona Cegła', 'Złoty Bilet',
        'Cytrynowy Deszcz', 'Błękitna Fala', 'Miętowy Wiatr', 'Słonecznik', 'Fioletowy Sen', 'Kometka',
        'Iskra', 'Mango Twist', 'Polarny', 'Tęcza', 'Szmaragd', 'Gwiazdka',
        'Rubin', 'Lawenda', 'Koral', 'Północ', 'Aksamit', 'Zorza',
      ];
      const renkler = ['#ff7ac8', '#5ceeff', '#ffe76b', '#7aff9c', '#ffb067', '#c896ff'];
      q.font = '700 24px "Segoe UI",sans-serif';
      q.textAlign = 'left'; q.textBaseline = 'middle';
      adlar.forEach((ad, i) => {
        const col = Math.floor(i / 6), row = i % 6;
        q.fillStyle = renkler[(i + col * 2) % renkler.length];
        q.fillText(ad, 36 + col * 246, 54 + row * 54, 224);
      });
    }),
  });
  pano(g, 11.4, 3.8, 2.2, 3.25, -D / 2 + .36, 0, tahtaMat);

  // Neon CZUPITO yazısı (sol duvar) + titreyen/değişen neon şeritler
  const neonMat = new THREE.MeshBasicMaterial({
    map: tuvalDoku(512, 128, (q, w, h) => {
      q.fillStyle = '#140922'; q.fillRect(0, 0, w, h);
      q.strokeStyle = '#00f0ff'; q.lineWidth = 6; q.shadowColor = '#00f0ff'; q.shadowBlur = 20;
      q.strokeRect(10, 10, w - 20, h - 20);
      q.font = '900 76px "Arial Black",Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
      q.shadowColor = '#ff3ca6'; q.fillStyle = '#ff3ca6'; q.fillText('CZUPITO', w / 2, h / 2 + 4);
      q.shadowBlur = 0; q.globalAlpha = .55; q.fillStyle = '#fff'; q.fillText('CZUPITO', w / 2, h / 2 + 4);
    }),
  });
  pano(g, 6.2, 1.55, -W / 2 + .3, 5.05, -.4, Math.PI / 2, neonMat);

  const nBar = parlak(0x00f0ff), nUst = parlak(0xff3ca6);
  kutu(g, .14, .14, 11.4, -5.72, 1.88, -.4, nBar);
  kutu(g, 11.6, .16, .14, 2.2, 5.45, -D / 2 + .32, nUst);
  odaIsik.push({ m: nBar, mod: 'karaoke', i: 1 }, { m: nUst, mod: 'disko80', i: 0 });

  // Küçük ışıklı dans alanı + yüksek bistro masaları + hoparlörler
  b(2.8, .03, .4, 5.6, .02, 4.4, 0x201536);
  b(2.8, .042, -1.8, 5.6, .01, .14, 0xff3ca6);
  b(2.8, .042, 2.6, 5.6, .01, .14, 0x00f0ff);
  for (const [sx, sz] of [[-3.2, -7.2], [7.8, -7.2]]) {
    engel.push([sx - .9, sz - .8, sx + .9, sz + .8]);
    b(sx, 1.2, sz, 1.0, 2.4, .9, 0x161420);
  }
  for (const mz of [-3.4, 2.6]) {
    engel.push([7.2, mz - 1.2, 9.6, mz + 1.2]);
    s(8.4, 1.55, mz, .62, .1, 0x2a1b3d);
    s(8.4, .78, mz, .09, 1.5, 0x161420);
    s(8.4, .06, mz, .42, .08, 0x161420);
    shot.push({ p: [8.2, 1.77, mz - .12], s: [.24, .34, .24], c: 0x00e5ff });
    shot.push({ p: [8.6, 1.77, mz + .12], s: [.24, .34, .24], c: 0xff2e97 });
  }

  seri(g, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), bx);
  seri(g, new THREE.CylinderGeometry(.5, .5, 1, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }), cy);
  seri(g, new THREE.CylinderGeometry(.42, .34, 1, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), shot);

  // Barmen ve birkaç kişi
  kisi(-9.4, -.6, Math.PI / 2, 3);
  dans.push(kisi(2.0, -1.0, .4, 2));
  dans.push(kisi(4.8, .2, -.7, 1));

  nk('shot', -3.8, .2, 'Shot söyle');
  nk('pist', 2.6, 2.8, 'Dans et');
}

export function kafeKur(y, arac) {
  if (y.ad === 'Manekin') { manekinKur(arac); return true; }
  if (y.ad === 'The Brick Coffee Factory') { brickKur(arac); return true; }
  if (y.ad === 'Czupito') { czupitoKur(arac); return true; }
  return false;
}
