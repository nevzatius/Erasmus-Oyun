// Göz hizası kamera, gök kubbe, sis, pointer lock / dokunmatik bakış, bisiklet gidonu ve arabanın içi
import * as THREE from 'three';
import { mat as malz } from './malzeme.js';
import { gokKubbeYap } from './gok.js';
import { arabaIci } from './kokpit.js';

const KAYIT = 'erasmusGoz';
const DIKEY_SINIR = 80 * Math.PI / 180;
const dokunmatik = matchMedia('(pointer:coarse)').matches;
const $ = s => document.querySelector(s);

function kokpitlerKur() {
  const lam = c => malz({ color: c });
  const kutuG = new THREE.BoxGeometry(1, 1, 1);
  const ekle = (g, w, h, d, x, y, z, m, geo) => {
    const k = new THREE.Mesh(geo || kutuG, m.isMaterial ? m : lam(m));
    k.scale.set(w, h, d);
    k.position.set(x, y, z);
    g.add(k);
    return k;
  };

  // Bisiklet kokpiti: gidon, elcikler, fren kolları, zil ve gidon boğazı
  const bisiklet = new THREE.Group();
  const gidon = new THREE.Group();
  gidon.position.set(0, 1.20, -.70);
  const metal = lam(0x252a36), elcik = lam(0x14171f), gumus = lam(0xc8ced8);
  const cubukG = new THREE.CylinderGeometry(.022, .022, .72, 10).rotateZ(Math.PI / 2);
  const bogazG = new THREE.CylinderGeometry(.028, .032, .52, 8);
  const elcikG = new THREE.CylinderGeometry(.030, .030, .15, 10).rotateZ(Math.PI / 2);
  const zilG = new THREE.SphereGeometry(.026, 12, 8, 0, Math.PI * 2, 0, Math.PI * .6);
  const tekerG = new THREE.TorusGeometry(.35, .03, 8, 28).rotateY(Math.PI / 2);

  ekle(gidon, 1, 1, 1, 0, 0, 0, metal, cubukG);
  const bogaz = ekle(gidon, 1, 1, 1, 0, -.24, -.04, metal, bogazG);
  bogaz.rotation.x = .24;
  for (const s of [-1, 1]) {
    ekle(gidon, 1, 1, 1, s * .31, 0, .01, elcik, elcikG);
    const fren = ekle(gidon, .11, .016, .04, s * .19, -.025, -.05, gumus);
    fren.rotation.y = s * .18;
    const masa = ekle(gidon, .032, .62, .038, s * .07, -.62, -.15, metal);
    masa.rotation.x = .22;
  }
  ekle(gidon, 1, 1, 1, .15, .022, .01, gumus, zilG);
  ekle(gidon, 1, 1, 1, 0, -.80, -.30, elcik, tekerG);
  bisiklet.add(gidon);
  bisiklet.visible = false;

  return { bisiklet, gidon };
}

export function gozKur(o) {
  const pkam = new THREE.PerspectiveCamera(60, innerWidth / Math.max(1, innerHeight), dokunmatik ? .2 : .25, 1500);
  pkam.rotation.order = 'YXZ';

  const gokKubbe = gokKubbeYap();
  o.sahne.add(gokKubbe);

  const sis = new THREE.Fog(0x212c4a, 500, 1300);
  const kokpit = kokpitlerKur();
  o.sahne.add(kokpit.bisiklet);

  let kayitli = false;
  try { kayitli = localStorage.getItem(KAYIT) === '1'; } catch { }

  let etkin = false;
  let zorla = false;
  let tramOnceki = false;
  let haritaOnceki = false;
  let yaw = 0;
  let pitch = 0;
  let oyunda = false;
  let sonBolgeX = 1e9, sonBolgeY = 1e9;
  // Ölçüler (m): göz yerden 1,70; odaların içi ve eşyası iri olduğundan orada göz de yüksek
  const GOZ = 1.70, ODA_GOZ = 2.92, BISIKLET_GOZ = 1.68, SURUS_EGIM = -.09;
  let ic = null, sonArac = null, sonAci = 0, sonBakis = 0, gecis = null, salin = 0, sonHiz = 0, ivme = 0, sarsinti = 0;
  const _v = new THREE.Vector3(), sar = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Arabanın içini gösterir ya da saklar; gerçek gövdeden yalnızca kaput kalır
  function iciAyarla(arac) {
    const y = arac ? arabaIci(arac.tip) : null;
    if (ic && ic !== y) ic.g.visible = false;
    if (y && !y.g.parent) o.sahne.add(y.g);
    ic = y; if (ic) ic.g.visible = true;
    arac?.g.userData.tasit?.icten(ic.kes);
  }

  const btn = $('#gozBtn');
  const tuval = o.renderer.domElement;
  const haritadaMi = () => document.body.classList.contains('haritada');
  const dialogAcikMi = () => !!document.querySelector('dialog[open]');

  function dugmeYaz() {
    if (!btn) return;
    btn.classList.toggle('acik', etkin);
    btn.setAttribute('aria-pressed', String(etkin));
  }

  // Gök kubbe ve sis renklerini isik() ile senkron tut
  const _bulut = new THREE.Color();
  function isikGuncelle(geceMi, ortam) {
    const n = geceMi && !ortam.icerde, b = ortam.icerde ? 0 : (ortam.bulut || 0);
    if (n) sis.color.setRGB(.030, .026, .028); else sis.color.setRGB(.50, .58, .66).lerp(_bulut.setRGB(.44, .48, .53), b);
    // Telefonda göz hizasında uzak bölgeler gizlendiği için sis daha yakında kapanır
    sis.near = n ? 20 : 30; sis.far = dokunmatik ? 520 : (n ? 480 : 950) * (ortam.yagmur ? .75 : 1);
    if (etkin) {
      o.sahne.fog = ortam.icerde ? null : sis;
      gokKubbe.visible = !ortam.icerde;
    } else {
      o.sahne.fog = null;
      gokKubbe.visible = false;
    }
  }

  function bolgeGorunurluk(zorunlu = false) {
    const gruplar = o.bolgeGruplari;
    if (!gruplar || !gruplar.length) return;
    if (!etkin || o.ortam.icerde) {
      if (zorunlu) {
        for (const bg of gruplar) bg.g.visible = !o.ortam.icerde;
      }
      return;
    }
    const bx = o.ben?.x || 0, by = o.ben?.y || 0;
    if (!zorunlu && (bx - sonBolgeX) ** 2 + (by - sonBolgeY) ** 2 < 225) return;
    sonBolgeX = bx; sonBolgeY = by;
    // Telefonda göz hizasında uzak bölgeleri gizle; masaüstünde kamera far sınırının dışını gizle
    const sinir = dokunmatik ? 420 : 1450;
    const s2 = sinir * sinir;
    for (const bg of gruplar) {
      const k = bg.kutu;
      const dx = bx < k[0] ? k[0] - bx : bx > k[2] ? bx - k[2] : 0;
      const dy = by < k[1] ? k[1] - by : by > k[3] ? by - k[3] : 0;
      bg.g.visible = dx * dx + dy * dy <= s2;
    }
  }

  function odaKapakAyarla() {
    if (o.ben?.oda?.gozKapak) o.ben.oda.gozKapak.visible = etkin;
  }

  function ac(v, kalici = true) {
    v = !!v;
    if (v && haritadaMi()) return;
    if (kalici) {
      kayitli = v;
      try { localStorage.setItem(KAYIT, v ? '1' : '0'); } catch { }
    }
    if (v === etkin) { dugmeYaz(); return; }
    etkin = v;
    document.body.classList.toggle('gozde', etkin);
    if (etkin) {
      if (o.ben && !o.tramici?.etkin) yaw = o.ben.aci + Math.PI;
      pitch = 0;
      o.kam = pkam;
      o.lambalar?.gozAyarla(true);
      odaKapakAyarla();
      isikGuncelle(o.geceMi, o.ortam);
      sonBolgeX = 1e9;
      bolgeGorunurluk(true);
    } else {
      if (document.pointerLockElement === tuval) {
        try { document.exitPointerLock(); } catch { }
      }
      o.kam = o.kamOrto;
      o.sahne.fog = null;
      gokKubbe.visible = false;
      kokpit.bisiklet.visible = false;
      iciAyarla(null); o.ben?.arac?.g.userData.tasit?.icten(null); sonArac = null; gecis = null;
      o.lambalar?.gozAyarla(false);
      odaKapakAyarla();
      if (o.ben?.arac?.g) o.ben.arac.g.visible = true;
      if (o.bolgeGruplari) for (const bg of o.bolgeGruplari) bg.g.visible = true;
      if (o.ben) {
        if (o.ben.oda) {
          o.git.set(20000, 0, 0);
          o.hedef.set(20000, 0, 0);
        } else {
          o.git.set(o.ben.x, 0, -o.ben.y);
          o.hedef.set(o.ben.x, 0, -o.ben.y);
          o.takip = true;
        }
      }
    }
    o.golgeYenile?.();
    dugmeYaz();
    o.ciz();
  }

  function tramZorla(aktif) {
    if (aktif) {
      tramOnceki = etkin;
      zorla = true;
      ac(true, false);
    } else {
      zorla = false;
      if (haritadaMi()) haritaOnceki = tramOnceki;
      ac(tramOnceki, false);
    }
  }

  function haritaDegisti(haritada) {
    if (haritada) {
      haritaOnceki = etkin;
      if (etkin) ac(false, false);
    } else {
      if (haritaOnceki) ac(true, false);
      haritaOnceki = false;
    }
  }

  function oyunBasladi() {
    oyunda = true;
    if (kayitli && !haritadaMi()) ac(true, false);
  }

  function odaDegisti() {
    odaKapakAyarla();
    if (etkin) {
      isikGuncelle(o.geceMi, o.ortam);
      sonBolgeX = 1e9;
      bolgeGorunurluk(true);
      if (o.ben?.oda) {
        yaw = o.ben.aci + Math.PI;
        pitch = 0;
      }
    }
  }

  function yerlestir(durdu) {
    const w = innerWidth, h = Math.max(1, innerHeight);
    const oran = w / h;
    if (Math.abs(pkam.aspect - oran) > 1e-4) {
      pkam.aspect = oran;
      pkam.fov = THREE.MathUtils.clamp(2 * Math.atan(.44 / oran) * 180 / Math.PI, 60, 80);   // dik telefonda yanlar da görünsün
      pkam.updateProjectionMatrix();
    }
    pkam.updateMatrixWorld();
    const px = pkam.position.x, pz = pkam.position.z;
    o.golgeGuncelle?.(px, pz, o.ortam.icerde ? 32 : 85, durdu);
  }

  function kare(dt) {
    if (!etkin) return;
    const ben = o.ben;
    if (!ben) return;

    if (o.tramici?.etkin) {
      kokpit.bisiklet.visible = false;
      iciAyarla(null); sonArac = null; gecis = null;
      o.tramici.kameraGuncelle(pkam, api);
      pkam.rotation.set(pitch, yaw, 0);
    } else {
      const arac = ben.oda ? null : ben.arac, araba = arac?.tur === 'araba', yer = ben.oda ? 0 : ben.h, hiz = Math.abs(ben.hiz);
      if (arac !== sonArac) {   // binerken ve inerken kamera yerinden sıçramaz, koltuğa kayar
        gecis = { p: pkam.position.clone(), yaw, pitch, t: 0 };
        if (sonArac) { sonArac.g.userData.tasit?.icten(null); sonArac.g.visible = true; }
        iciAyarla(null); kokpit.bisiklet.visible = false;
        if (arac) { yaw = ben.aci + Math.PI; pitch = SURUS_EGIM; gecis.yaw = yaw - sar(yaw - gecis.yaw); } else pitch = 0;
        sonArac = arac; sonAci = ben.aci;
      }
      let roll = 0, egim = 0;
      if (arac) {
        // Bakış araçla döner; fare serbestçe etrafa bakar, sürerken yavaşça öne gelir
        yaw += sar(ben.aci - sonAci); sonAci = ben.aci;
        let f = sar(yaw - ben.aci - Math.PI); const sinirli = THREE.MathUtils.clamp(f, -2.5, 2.5); yaw += sinirli - f; f = sinirli;
        if (hiz > 2 && performance.now() - sonBakis > 1400) { const k = Math.min(1, dt * 2.6); yaw -= f * k; pitch += (SURUS_EGIM - pitch) * k; }
        ivme += (THREE.MathUtils.clamp((ben.hiz - sonHiz) / Math.max(dt, .004), -14, 9) - ivme) * Math.min(1, dt * 6); sonHiz = ben.hiz;
        const sx = Math.sin(ben.aci), cx = Math.cos(ben.aci), sn = performance.now() / 1000; if (ben.carpma > 1.5) sarsinti = Math.min(1, ben.carpma / 9); sarsinti *= Math.exp(-dt * 7);
        const titre = araba ? Math.sin(sn * ben.devir * .105) * .0011 * Math.max(0, 1 - hiz / 3) : 0, sars = Math.sin(sn * 31) * Math.min(1, hiz / 14) * .004 + titre + Math.sin(sn * 62) * sarsinti * .05;   // rölantide gövde hafifçe titrer
        if (araba) {
          const g = arabaIci(arac.tip).goz; _v.set(ben.x + g.x * cx + g.z * sx, yer + g.y + sars, -ben.y - g.x * sx + g.z * cx);
          roll = ben.dir * Math.min(1, hiz / 12) * .018; egim = ivme * .0024 + Math.sin(sn * 47) * sarsinti * .02;
        } else { _v.set(ben.x - sx * .1, yer + BISIKLET_GOZ + sars, -ben.y - cx * .1); roll = -ben.dir * Math.min(1, hiz / 7) * .09; }
      } else {
        const v = Math.hypot(ben.vx, ben.vy); salin += (Math.min(1, v / 5) - salin) * Math.min(1, dt * 8); sonHiz = 0;
        const b = ben.oda ? 1.5 : 1, yanal = Math.sin(ben.faz) * .022 * salin * b; _v.set(ben.x + (ben.oda ? 20000 : 0) + Math.cos(yaw) * yanal, yer + (ben.oda ? ODA_GOZ : GOZ) + (Math.abs(Math.sin(ben.faz)) - .6) * .045 * salin * b, -ben.y - Math.sin(yaw) * yanal);
      }
      let y = yaw, p = pitch + egim, icte = !!arac;
      if (gecis) {
        gecis.t += dt / .5; const k = Math.min(1, gecis.t), e = k * k * (3 - 2 * k);
        if (k >= 1 || gecis.p.distanceTo(_v) > 9) gecis = null;
        else { _v.lerpVectors(gecis.p, _v, e); y = gecis.yaw + sar(y - gecis.yaw) * e; p = gecis.pitch + (p - gecis.pitch) * e; icte = icte && k > .55; }
      }
      pkam.position.copy(_v); pkam.rotation.set(p, y, roll);

      if (araba && icte) {
        if (!ic) iciAyarla(arac);
        ic.g.position.set(ben.x, yer, -ben.y); ic.g.rotation.y = ben.aci; ic.kare(ben);
      }
      const bis = icte && !araba; kokpit.bisiklet.visible = bis; if (arac && !araba) arac.g.visible = !bis;
      if (bis) { kokpit.bisiklet.position.set(ben.x, yer, -ben.y); kokpit.bisiklet.rotation.y = ben.aci + Math.PI; kokpit.gidon.rotation.y = -ben.dir * .35; }
    }

    if (!o.ortam.icerde) {
      gokKubbe.position.copy(pkam.position);
      gokKubbe.visible = true;
      if (o.sahne.fog !== sis) o.sahne.fog = sis;
      bolgeGorunurluk(false);
    } else {
      gokKubbe.visible = false;
      if (o.sahne.fog) o.sahne.fog = null;
    }
  }

  /* ---------- Girdi: düğme, V tuşu, pointer lock, dokunmatik sağ yarı ---------- */
  if (btn) {
    btn.onclick = () => {
      if (!oyunda || haritadaMi()) return;
      if (zorla) { o.bildir?.('Tramvayda göz hizası açık kalır'); btn.blur(); return; }
      ac(!etkin, true);
      btn.blur();
    };
  }

  addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || e.repeat || !oyunda || e.target.tagName === 'INPUT' || dialogAcikMi() || haritadaMi()) return;
    if (zorla) { o.bildir?.('Tramvayda göz hizası açık kalır'); return; }
    ac(!etkin, true);
  });

  // Masaüstü: fareye tıklayınca pointer lock, Esc bırakır; kilitsiz sürükleme de yedek olarak çalışır
  let fareSuruk = null;
  let dokunId = null, dokunX = 0, dokunY = 0;

  tuval.addEventListener('pointerdown', e => {
    if (!etkin || !oyunda || dialogAcikMi()) return;
    if (e.pointerType === 'touch') {
      // Ekranın sağ yarısını sürükleme bakış, sol yarıdaki kol yürüme
      if (e.clientX >= innerWidth * .42 && dokunId === null) {
        dokunId = e.pointerId;
        dokunX = e.clientX;
        dokunY = e.clientY;
        try { tuval.setPointerCapture(e.pointerId); } catch { }
      }
      return;
    }
    if (e.button !== 0) return;
    if (document.pointerLockElement !== tuval && tuval.requestPointerLock) {
      try { tuval.requestPointerLock(); } catch { }
    }
    fareSuruk = [e.clientX, e.clientY];
  });

  tuval.addEventListener('pointermove', e => {
    if (!etkin || !oyunda) return;
    if (e.pointerType === 'touch') {
      if (e.pointerId !== dokunId) return;
      const dx = e.clientX - dokunX, dy = e.clientY - dokunY;
      dokunX = e.clientX; dokunY = e.clientY;
      yaw -= dx * .0055; sonBakis = performance.now();
      pitch = THREE.MathUtils.clamp(pitch - dy * .0045, -DIKEY_SINIR, DIKEY_SINIR);
      o.ciz();
      return;
    }
    if (document.pointerLockElement === tuval) return;
    if (!fareSuruk) return;
    const dx = e.clientX - fareSuruk[0], dy = e.clientY - fareSuruk[1];
    fareSuruk[0] = e.clientX; fareSuruk[1] = e.clientY;
    yaw -= dx * .0038; sonBakis = performance.now();
    pitch = THREE.MathUtils.clamp(pitch - dy * .0032, -DIKEY_SINIR, DIKEY_SINIR);
    o.ciz();
  });

  const birak = e => {
    if (e.pointerId === dokunId) dokunId = null;
    if (e.pointerType !== 'touch') fareSuruk = null;
  };
  tuval.addEventListener('pointerup', birak);
  tuval.addEventListener('pointercancel', birak);

  addEventListener('mousemove', e => {
    if (!etkin || document.pointerLockElement !== tuval) return;
    yaw -= e.movementX * .0024; sonBakis = performance.now();
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * .0022, -DIKEY_SINIR, DIKEY_SINIR);
    o.ciz();
  });

  addEventListener('blur', () => { dokunId = null; fareSuruk = null; });

  const api = {
    get etkin() { return etkin; },
    get pkam() { return pkam; },
    get yaw() { return yaw; },
    set yaw(v) { yaw = v; },
    get pitch() { return pitch; },
    set pitch(v) { pitch = THREE.MathUtils.clamp(v, -DIKEY_SINIR, DIKEY_SINIR); },
    ac,
    tramZorla,
    haritaDegisti,
    oyunBasladi,
    odaDegisti,
    isikGuncelle,
    yerlestir,
    kare,
  };
  o.goz = api;
  dugmeYaz();
  return api;
}
