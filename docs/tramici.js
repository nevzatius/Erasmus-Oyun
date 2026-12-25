// Tramvay içi (vagonun çocuğu), camdan şehir izleme, bilet alma/okutma ve kontrolör
import * as THREE from 'three';

const HATLAR = ['15', '12', '17', '11', '8', '2', '18', '3', '6', '10', '14', '16', '7', '9'];
const HIZ_CARPAN = 30;   // 1 gerçek saniye = 30 oyun saniyesi (20 dk bilet ~40 sn sürer)

function saatYaz() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function kalanYaz(sn) {
  const top = Math.max(0, Math.ceil(sn));
  const dk = Math.floor(top / 60), s = top % 60;
  return dk > 0 ? `${dk} dk ${String(s).padStart(2, '0')} sn` : `${s} sn`;
}

function icGovdeYap({ lam, kutu, karakterYap }) {
  const g = new THREE.Group();
  const kirmizi = lam(0xd8342b), sari = lam(0xf2c230), krem = lam(0xe2ded2), tavanIc = lam(0xedf0f5);
  const zeminMat = lam(0x3a404c), koridorMat = lam(0x282d38), koltukMat = lam(0xb82e35), koyu = lam(0x222630);
  const demirMat = lam(0xf4c424), makineMat = lam(0xf5c528);
  const camMat = new THREE.MeshBasicMaterial({ color: 0xaad4f5, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
  const isikMat = new THREE.MeshBasicMaterial({ color: 0xfff8e2 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf5b82e });

  // Taban ve koridor
  kutu(g, 2.48, .14, 11.9, 0, .52, 0, zeminMat);
  kutu(g, .84, .02, 11.5, 0, .60, 0, koridorMat);

  // Alt yan duvarlar (dış kırmızı, iç açık krem)
  for (const s of [-1, 1]) {
    kutu(g, .07, .88, 11.9, s * 1.22, 1.00, 0, kirmizi);
    kutu(g, .04, .84, 11.7, s * 1.16, 1.00, 0, krem);
    // Büyük yan camlar
    const cam = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.22), camMat);
    cam.position.set(s * 1.20, 2.04, 0);
    cam.rotation.y = Math.PI / 2;
    g.add(cam);
    // İnce pencere direkleri
    for (let z = -5.85; z <= 5.9; z += 1.95) {
      kutu(g, .11, 1.24, .16, s * 1.20, 2.04, z, kirmizi);
    }
    // Pencere alt çıtası
    kutu(g, .12, .07, 11.8, s * 1.18, 1.44, 0, koyu);
  }

  // Ön ve arka duvarlar + ön/arka geniş camlar
  for (const sz of [-1, 1]) {
    kutu(g, 2.48, .92, .12, 0, 1.02, sz * 5.94, kirmizi);
    kutu(g, 2.32, .86, .06, 0, 1.02, sz * 5.86, krem);
    const onCam = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.18), camMat);
    onCam.position.set(0, 2.04, sz * 5.94);
    g.add(onCam);
  }
  // Vatman kabini ön konsol
  kutu(g, 2.20, .38, .65, 0, 1.32, 5.42, koyu);

  // Tavan, sarı dış şerit, iç aydınlatma ve pantograf
  kutu(g, 2.52, .34, 12.0, 0, 2.86, 0, sari);
  kutu(g, 2.34, .08, 11.8, 0, 2.68, 0, tavanIc);
  kutu(g, .26, .04, 10.4, 0, 2.62, 0, isikMat);
  kutu(g, 1.4, .2, 3, 0, 3.16, 0, 0x4a4f5c);

  // İki sıra koltuk (sol ve sağ)
  for (const z of [-4.4, -2.9, -1.4, .1, 1.6, 3.1, 4.4]) {
    for (const s of [-1, 1]) {
      const kx = s * .80;
      kutu(g, .22, .34, .22, kx, .76, z, koyu);
      kutu(g, .56, .11, .52, kx, .96, z, koltukMat);
      kutu(g, .56, .62, .10, kx, 1.30, z - .22, koltukMat);
    }
  }

  // Sarı tutunma demirleri (dikey direkler + üst yatay borular + tutamaklar)
  const dikeyG = new THREE.CylinderGeometry(.026, .026, 2.06, 8);
  const yatayG = new THREE.CylinderGeometry(.024, .024, 10.6, 8).rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    for (const z of [-3.6, -.65, 2.35, 4.7]) {
      const p = new THREE.Mesh(dikeyG, demirMat);
      p.position.set(s * .42, 1.62, z);
      g.add(p);
    }
    const bar = new THREE.Mesh(yatayG, demirMat);
    bar.position.set(s * .42, 2.40, .2);
    g.add(bar);
    for (let z = -3.0; z <= 4.0; z += 1.4) {
      kutu(g, .03, .22, .03, s * .42, 2.28, z, koyu);
      kutu(g, .09, .09, .03, s * .42, 2.16, z, demirMat);
    }
  }

  // Sarı bilet makinesi (kasownik) — ön-sağ direğin üstünde, oyuncunun görüş alanında
  const mak = new THREE.Group();
  mak.position.set(-.42, 1.68, 2.22);
  kutu(mak, .24, .36, .20, 0, 0, 0, makineMat);
  kutu(mak, .15, .045, .04, 0, -.06, -.10, koyu);
  kutu(mak, .14, .07, .03, 0, .08, -.10, 0x16241b);
  kutu(mak, .04, .04, .03, .05, .13, -.10, ledMat);
  g.add(mak);

  // Kontrolör figürü (her 3 durakta bir koridorda kısa süre görünür)
  let kontrolor = null;
  if (karakterYap) {
    kontrolor = karakterYap({
      ten: '#f2c9a1', sac: '#2b2320', ust: '#1f2d4f', alt: '#1a2030',
      bas: 'Şapka', cins: 'Erkek', boy: 'Kısa',
    }, false);
    kontrolor.scale.setScalar(.76);
    kontrolor.position.set(0, .59, 1.85);
    kontrolor.rotation.y = Math.PI;
    kontrolor.visible = false;
    g.add(kontrolor);
  }

  return { g, ledMat, kontrolor };
}

export function tramIciKur({ o, ben, tramlar, duraklar, bos, bildir, ilerlet, lam, kutu, karakterYap }) {
  tramlar.forEach((t, i) => { t.hat = HATLAR[i % HATLAR.length]; });

  const { g: icGovde, ledMat, kontrolor } = icGovdeYap({ lam, kutu, karakterYap });

  // Arayüz elemanları (375x812 telefonda üst üste binmeden alta yerleşir)
  const bar = document.createElement('div');
  bar.id = 'tramBar';
  bar.hidden = true;
  bar.innerHTML = `
    <div id="tramUst"><b id="tramHat"></b><span id="tramDurak"></span></div>
    <div id="tramBilet" hidden><span id="tramBiletSol"></span><span id="tramBiletSag"></span></div>
    <div id="tramDugme">
      <button type="button" id="biletAlBtn">Bilet al</button>
      <button type="button" id="biletOkutBtn">Bileti okut</button>
      <button type="button" id="tramInBtn" disabled>Durakta in</button>
    </div>`;
  document.body.append(bar);

  const sec = document.createElement('div');
  sec.id = 'biletSec';
  sec.hidden = true;
  sec.innerHTML = `
    <b>Tramvay bileti seç</b>
    <button type="button" data-tur="20">20 dakika</button>
    <button type="button" data-tur="40">40 dakika</button>
    <button type="button" data-tur="gunluk">Günlük</button>
    <button type="button" class="kapat">Vazgeç</button>`;
  document.body.append(sec);

  const hatEl = bar.querySelector('#tramHat');
  const durakEl = bar.querySelector('#tramDurak');
  const biletKut = bar.querySelector('#tramBilet');
  const biletSol = bar.querySelector('#tramBiletSol');
  const biletSag = bar.querySelector('#tramBiletSag');
  const alBtn = bar.querySelector('#biletAlBtn');
  const okutBtn = bar.querySelector('#biletOkutBtn');
  const inBtn = bar.querySelector('#tramInBtn');

  let bilet = null;   // { tur, etiket, sureSn, kalan, okutuldu, gunluk, hat, saat }
  let durakSayac = 0;
  let zorunluIn = false;
  let sonVagonAci = 0;
  let kontrolorSure = 0;
  let sonDurakYazi = '', sonBiletSol = '', sonBiletSag = '', sonInKapali = null;

  const _koltukW = new THREE.Vector3();

  function biletGecerliMi() {
    return !!(bilet && bilet.okutuldu && (bilet.gunluk || bilet.kalan > 0));
  }

  function arayuzGuncelle() {
    const t = ben.tram;
    if (!t) return;
    if (hatEl.textContent !== 'Hat ' + t.hat) hatEl.textContent = 'Hat ' + t.hat;

    const kapali = t.bekle <= 0;
    if (kapali !== sonInKapali) {
      sonInKapali = kapali;
      inBtn.disabled = kapali;
    }

    okutBtn.disabled = !bilet || bilet.okutuldu;

    if (bilet && bilet.okutuldu) {
      biletKut.hidden = false;
      const sol = `Bilet · Hat ${bilet.hat} · ${bilet.saat}`;
      const sag = bilet.gunluk ? 'Günlük · geçerli' : (bilet.kalan > 0 ? 'Kalan: ' + kalanYaz(bilet.kalan) : 'Süresi doldu');
      if (sol !== sonBiletSol) { sonBiletSol = sol; biletSol.textContent = sol; }
      if (sag !== sonBiletSag) { sonBiletSag = sag; biletSag.textContent = sag; }
    } else if (bilet && !bilet.okutuldu) {
      biletKut.hidden = false;
      const sol = `Alınan bilet: ${bilet.etiket}`;
      const sag = 'Okutulmadı';
      if (sol !== sonBiletSol) { sonBiletSol = sol; biletSol.textContent = sol; }
      if (sag !== sonBiletSag) { sonBiletSag = sag; biletSag.textContent = sag; }
    } else {
      biletKut.hidden = true;
    }
  }

  function biletSec(tur) {
    const tanim = tur === '20'
      ? { etiket: '20 dakika', sureSn: 20 * 60, gunluk: false }
      : tur === '40'
        ? { etiket: '40 dakika', sureSn: 40 * 60, gunluk: false }
        : { etiket: 'Günlük', sureSn: 0, gunluk: true };
    bilet = { tur, ...tanim, kalan: tanim.sureSn, okutuldu: false, hat: null, saat: '' };
    ledMat.color.setHex(0xf5b82e);
    sec.hidden = true;
    arayuzGuncelle();
    bildir(`${tanim.etiket} bilet alındı. Şimdi bileti okut!`);
  }

  function biletOkut() {
    if (!ben.tram) return;
    if (!bilet) { bildir('Önce bilet al'); return; }
    if (bilet.okutuldu) { bildir('Biletin zaten okutuldu'); return; }
    bilet.okutuldu = true;
    bilet.hat = ben.tram.hat;
    bilet.saat = saatYaz();
    ledMat.color.setHex(0x35e06a);
    o.ses?.biletBip?.();
    arayuzGuncelle();
    bildir(`Bilet okutuldu · Hat ${bilet.hat} (${bilet.saat})`);
  }

  alBtn.onclick = () => { sec.hidden = !sec.hidden; alBtn.blur(); };
  okutBtn.onclick = () => { biletOkut(); okutBtn.blur(); };
  inBtn.onclick = () => {
    if (!ben.tram) return;
    if (ben.tram.bekle <= 0) { bildir('Tramvay hareket hâlinde, durağı bekle'); return; }
    in_();
    inBtn.blur();
  };
  sec.onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.tur) biletSec(btn.dataset.tur);
    else sec.hidden = true;
  };

  function yaklasanDurak(t) {
    // Tramvayın ilerlediği yönde 95 m içindeki en yakın durağı bul
    const e = t.e;
    if (!e || !duraklar.length) return null;
    let i = 1;
    while (i < e.u.length - 1 && e.u[i] < t.s) i++;
    const a = e.p[i - 1], b = e.p[i];
    let fx = (b[0] - a[0]) * t.yon, fy = (b[1] - a[1]) * t.yon;
    const L = Math.hypot(fx, fy) || 1;
    fx /= L; fy /= L;

    let en = null, enD = 95;
    for (const d of duraklar) {
      if (d.ad && d.ad === t.sonDurak) continue;
      const dx = d.p[0] - t.x, dy = d.p[1] - t.y;
      const ileri = dx * fx + dy * fy;
      if (ileri <= 4 || ileri >= enD) continue;
      const yan = Math.abs(dx * -fy + dy * fx);
      if (yan < 28) { enD = ileri; en = d; }
    }
    return en;
  }

  function bin(t) {
    if (ben.tram) return;
    ben.tram = t;
    t.bekle = Math.min(t.bekle, 1.5);
    t.g[0].visible = true;
    if (t.g[0].userData.dis) t.g[0].userData.dis.visible = false;
    t.g[0].add(icGovde);

    durakSayac = 0;
    zorunluIn = false;
    kontrolorSure = 0;
    if (kontrolor) kontrolor.visible = false;
    sonVagonAci = t.g[0].rotation.y;
    sonDurakYazi = ''; sonBiletSol = ''; sonBiletSag = ''; sonInKapali = null;

    ledMat.color.setHex(biletGecerliMi() ? 0x35e06a : 0xf5b82e);

    document.body.classList.add('tramda');
    bar.hidden = false;
    sec.hidden = true;

    o.goz?.tramZorla(true);
    if (o.goz) {
      // Koltukta ileri-cam yönüne baksın
      o.goz.yaw = t.g[0].rotation.y + Math.PI + .42;
      o.goz.pitch = 0;
    }

    arayuzGuncelle();
    ilerlet('bin', 'tramvay');
    bildir(`Hat ${t.hat} tramvayına bindin`, 2600);
  }

  function in_(neden) {
    const t = ben.tram;
    if (!t) return;
    if (t.g[0].userData.dis) t.g[0].userData.dis.visible = true;
    t.g[0].remove(icGovde);
    if (kontrolor) kontrolor.visible = false;

    const q = bos(t.x, t.y, 5);
    ben.tram = null;
    ben.x = q[0];
    ben.y = q[1];
    zorunluIn = false;
    kontrolorSure = 0;

    document.body.classList.remove('tramda');
    bar.hidden = true;
    sec.hidden = true;

    o.goz?.tramZorla(false);
    if (neden) bildir(neden, 3600);
  }

  function durakOldu(t, d) {
    if (ben.tram !== t) return;
    t.bekle = Math.max(t.bekle, 6.5);
    const ad = d.ad || 'adsız durak';

    if (zorunluIn) {
      in_('Kontrolör seni bu durakta indirdi: ' + ad);
      return;
    }

    durakSayac++;
    bildir('Durak: ' + ad, 2600);

    // Her üç durakta bir kontrolör gelir
    if (durakSayac % 3 === 0) {
      kontrolorSure = 5.5;
      if (kontrolor) kontrolor.visible = true;
      if (biletGecerliMi()) {
        bildir('Kontrolör: Biletin geçerli, iyi yolculuklar!', 3400);
      } else {
        zorunluIn = true;
        bildir('Kontrolör: Biletin yok! Bir sonraki durakta iniyorsun.', 4500);
      }
    }
    arayuzGuncelle();
  }

  function kare(dt) {
    const t = ben.tram;
    // Bilet süresi akışı (bilet geçerliyse tramvayda hızlı akar)
    if (bilet && bilet.okutuldu && !bilet.gunluk && bilet.kalan > 0) {
      const once = bilet.kalan;
      bilet.kalan = Math.max(0, bilet.kalan - dt * HIZ_CARPAN);
      if (once > 0 && bilet.kalan === 0) {
        ledMat.color.setHex(0xf5b82e);
        if (t) bildir('Biletin süresi doldu');
      }
    }

    if (!t) return;
    t.g[0].visible = true;

    if (kontrolorSure > 0) {
      kontrolorSure -= dt;
      if (kontrolorSure <= 0 && kontrolor) kontrolor.visible = false;
    }

    let yazi;
    if (t.bekle > 0) {
      yazi = 'Durak: ' + (t.sonDurak || 'durak');
    } else {
      const y = yaklasanDurak(t);
      yazi = y ? 'Yaklaşan durak: ' + (y.ad || 'durak') : 'Hareket hâlinde';
    }
    if (yazi !== sonDurakYazi) {
      sonDurakYazi = yazi;
      durakEl.textContent = yazi;
    }
    arayuzGuncelle();
  }

  function kameraGuncelle(pkam, goz) {
    const t = ben.tram;
    if (!t) return;
    const v = t.g[0];
    v.updateMatrixWorld();
    // Sağ pencere kenarındaki koltuktan göz hizası
    _koltukW.set(-.64, 2.02, .35);
    v.localToWorld(_koltukW);
    pkam.position.copy(_koltukW);

    // Tramvay dönerken bakış vagonla birlikte döner
    let dAci = v.rotation.y - sonVagonAci;
    dAci = Math.atan2(Math.sin(dAci), Math.cos(dAci));
    if (Math.abs(dAci) > 1e-5) {
      goz.yaw += dAci;
      sonVagonAci = v.rotation.y;
    }
  }

  const api = {
    get etkin() { return !!ben.tram; },
    get bilet() { return bilet; },
    bin,
    in: in_,
    durakOldu,
    kare,
    kameraGuncelle,
    biletSec,
    biletOkut,
  };
  o.tramici = api;
  return api;
}
