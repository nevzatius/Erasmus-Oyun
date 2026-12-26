// Göz hizası kamera (70° PerspectiveCamera), gök kubbe, sis, pointer lock / dokunmatik bakış, bisiklet ve araba kokpiti
import * as THREE from 'three';

const KAYIT = 'erasmusGoz';
const DIKEY_SINIR = 80 * Math.PI / 180;
const dokunmatik = matchMedia('(pointer:coarse)').matches;
const $ = s => document.querySelector(s);

function gokKubbeYap() {
  const geo = new THREE.SphereGeometry(1350, 24, 14);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      ustRenk: { value: new THREE.Color(0x0c1124) },
      ufukRenk: { value: new THREE.Color(0x212c4a) },
      altRenk: { value: new THREE.Color(0x141a2e) },
    },
    vertexShader: `
      varying vec3 vYon;
      void main() {
        vYon = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 ustRenk;
      uniform vec3 ufukRenk;
      uniform vec3 altRenk;
      varying vec3 vYon;
      void main() {
        float y = vYon.y;
        vec3 c = y >= 0.0
          ? mix(ufukRenk, ustRenk, pow(clamp(y, 0.0, 1.0), 0.58))
          : mix(ufukRenk, altRenk, clamp(-y * 3.5, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  m.visible = false;
  return { m, mat };
}

function kokpitlerKur() {
  const lam = c => new THREE.MeshLambertMaterial({ color: c });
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
  gidon.position.set(0, 1.94, -.68);
  const metal = lam(0x252a36), elcik = lam(0x14171f), gumus = lam(0xc8ced8);
  const cubukG = new THREE.CylinderGeometry(.022, .022, .72, 10).rotateZ(Math.PI / 2);
  const bogazG = new THREE.CylinderGeometry(.028, .032, .52, 8);
  const elcikG = new THREE.CylinderGeometry(.030, .030, .15, 10).rotateZ(Math.PI / 2);
  const zilG = new THREE.SphereGeometry(.042, 10, 6, 0, Math.PI * 2, 0, Math.PI * .6);
  const tekerG = new THREE.TorusGeometry(.42, .055, 8, 18).rotateY(Math.PI / 2);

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
  ekle(gidon, 1, 1, 1, .14, .032, .01, gumus, zilG);
  ekle(gidon, 1, 1, 1, 0, -.98, -.26, elcik, tekerG);
  bisiklet.add(gidon);
  bisiklet.visible = false;

  // Araba kokpiti: kaput, ön cam çerçevesi (A sütunları + üst/alt çıta), dikiz aynası, torpido ve direksiyon
  const araba = new THREE.Group();
  const icKoyu = lam(0x1c202b), cerceve = lam(0x232836), kaputMat = lam(0xb8322a), krom = lam(0x9ca4b4);
  const direkSimitG = new THREE.TorusGeometry(.19, .022, 8, 22);
  const aynaCam = new THREE.MeshBasicMaterial({ color: 0x607088 });

  // Kaput (ön camın altından görünen kısım)
  ekle(araba, 1.56, .12, 1.48, 0, 1.44, -1.62, kaputMat);
  // Torpido
  ekle(araba, 1.62, .32, .56, 0, 1.38, -.82, icKoyu);
  ekle(araba, .42, .10, .06, -.10, 1.54, -.74, 0x10141c);
  // Gösterge ışığı şeridi
  ekle(araba, .32, .045, .02, -.10, 1.54, -.70, new THREE.MeshBasicMaterial({ color: 0x4fd2ff }));
  // Ön cam çerçevesi: sol & sağ A sütunları, üst kiriş, alt çıta
  for (const s of [-1, 1]) {
    const sutun = ekle(araba, .078, .92, .085, s * .74, 1.92, -.82, cerceve);
    sutun.rotation.x = .34;
    sutun.rotation.z = s * .07;
  }
  ekle(araba, 1.56, .10, .14, 0, 2.31, -.70, cerceve);
  ekle(araba, 1.58, .06, .12, 0, 1.52, -.92, cerceve);
  // Dikiz aynası
  ekle(araba, .022, .08, .022, 0, 2.23, -.69, icKoyu);
  ekle(araba, .22, .06, .028, 0, 2.17, -.69, icKoyu);
  ekle(araba, .19, .046, .01, 0, 2.17, -.67, aynaCam);
  // Direksiyon
  const direksiyon = new THREE.Group();
  direksiyon.position.set(-.10, 1.55, -.64);
  direksiyon.rotation.x = -.30;
  ekle(direksiyon, 1, 1, 1, 0, 0, 0, elcik, direkSimitG);
  ekle(direksiyon, .10, .10, .04, 0, 0, 0, icKoyu, new THREE.CylinderGeometry(.05, .05, .04, 12).rotateX(Math.PI / 2));
  ekle(direksiyon, .34, .032, .02, 0, -.01, 0, krom);
  ekle(direksiyon, .034, .16, .02, 0, -.09, 0, krom);
  araba.add(direksiyon);
  araba.visible = false;

  return { bisiklet, gidon, araba, direksiyon, kaputMat };
}

export function gozKur(o) {
  const pkam = new THREE.PerspectiveCamera(70, innerWidth / Math.max(1, innerHeight), .1, 1400);
  pkam.rotation.order = 'YXZ';

  const { m: gokKubbe, mat: gokMat } = gokKubbeYap();
  o.sahne.add(gokKubbe);

  const sis = new THREE.Fog(0x212c4a, 500, 1300);
  const kokpit = kokpitlerKur();
  o.sahne.add(kokpit.bisiklet, kokpit.araba);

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
  let gidonAci = 0;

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
  const _ust = new THREE.Color(), _ufuk = new THREE.Color(), _alt = new THREE.Color();
  function isikGuncelle(geceMi, ortam) {
    const n = geceMi && !ortam.icerde;
    const b = ortam.icerde ? 0 : (ortam.bulut || 0);
    if (n) {
      _ust.setHex(0x0b1022).lerp(new THREE.Color(0x161b28), b);
      _ufuk.setHex(0x222e4e).lerp(new THREE.Color(0x293040), b);
      _alt.setHex(0x101526);
    } else {
      _ust.setHex(0x5288c4).lerp(new THREE.Color(0x7c8a98), b);
      _ufuk.setHex(0xd4e5f0).lerp(new THREE.Color(0xb0bac2), b);
      _alt.setHex(0x9cb0bc).lerp(new THREE.Color(0x8c969e), b);
    }
    gokMat.uniforms.ustRenk.value.copy(_ust);
    gokMat.uniforms.ufukRenk.value.copy(_ufuk);
    gokMat.uniforms.altRenk.value.copy(_alt);
    sis.color.copy(_ufuk);
    // Telefonda göz hizasında uzak bölgeler gizlendiği için sis hafif daha yakında başlar
    sis.near = dokunmatik ? 320 : 500;
    sis.far = dokunmatik ? 820 : 1300;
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
      kokpit.araba.visible = false;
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
      pkam.updateProjectionMatrix();
    }
    pkam.updateMatrixWorld();
    const px = pkam.position.x, pz = pkam.position.z;
    o.golgeGuncelle?.(px, pz, o.ortam.icerde ? 32 : 85, durdu);
  }

  function kare(dt, sx = 0, yur = false) {
    if (!etkin) return;
    const ben = o.ben;
    if (!ben) return;

    if (o.tramici?.etkin) {
      kokpit.bisiklet.visible = false;
      kokpit.araba.visible = false;
      o.tramici.kameraGuncelle(pkam, api);
      pkam.rotation.set(pitch, yaw, 0);
    } else {
      const oda = ben.oda;
      const ox = oda ? 20000 : 0;
      const arac = !oda && ben.arac;
      const arabaMi = arac && arac.tur === 'araba';
      const bisikletMi = arac && arac.tur === 'bisiklet';

      let gozY = 2.1;
      if (arabaMi) gozY = 1.88;
      else if (bisikletMi) gozY = 2.25;
      else if (yur) gozY = 2.1 + Math.abs(Math.cos(ben.faz)) * .035;

      pkam.position.set(ben.x + ox, gozY, -ben.y);
      pkam.rotation.set(pitch, yaw, 0);

      // Kokpitler ve araç gövdesi görünürlüğü
      gidonAci += (-sx * .42 - gidonAci) * Math.min(1, dt * 10);
      if (arabaMi) {
        arac.g.visible = false;
        kokpit.araba.visible = true;
        kokpit.bisiklet.visible = false;
        if (arac.renk !== undefined) kokpit.kaputMat.color.setHex(arac.renk);
        kokpit.araba.position.set(ben.x, 0, -ben.y);
        kokpit.araba.rotation.y = yaw;
        kokpit.direksiyon.rotation.z = gidonAci * 1.4;
      } else if (bisikletMi) {
        arac.g.visible = false;
        kokpit.bisiklet.visible = true;
        kokpit.araba.visible = false;
        kokpit.bisiklet.position.set(ben.x, 0, -ben.y);
        kokpit.bisiklet.rotation.y = yaw;
        kokpit.gidon.rotation.y = gidonAci * .65;
      } else {
        kokpit.bisiklet.visible = false;
        kokpit.araba.visible = false;
      }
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
      yaw -= dx * .0055;
      pitch = THREE.MathUtils.clamp(pitch - dy * .0045, -DIKEY_SINIR, DIKEY_SINIR);
      o.ciz();
      return;
    }
    if (document.pointerLockElement === tuval) return;
    if (!fareSuruk) return;
    const dx = e.clientX - fareSuruk[0], dy = e.clientY - fareSuruk[1];
    fareSuruk[0] = e.clientX; fareSuruk[1] = e.clientY;
    yaw -= dx * .0038;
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
    yaw -= e.movementX * .0024;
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
