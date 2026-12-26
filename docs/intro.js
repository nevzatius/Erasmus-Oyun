// Giriş introsu (13 sn): Kır -> Tünel -> Łódź Fabryczna Yeraltı Peronu -> Şehir.
// Ayrı sette (x=-20000) oynar; bitince veya geçilince tüm GPU/DOM kaynakları temizlenir.
import * as THREE from 'three';

const SET_X = -20000;
const TOPLAM = 13.0;
const KAYIT_ANAHTAR = 'erasmusIntro';
const YON_OYUN = new THREE.Vector3(1, 1.05, 1).normalize();
const YON_YAN = new THREE.Vector3(0.32, 0.46, 0.83).normalize();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

function modPos(x, span, min) {
  return ((((x - min) % span) + span) % span) + min;
}

export function introKur({ o, karakterYap, adim, SEC, getGorunum, baslangicNokta, hazirlaOyuncu, bitirOyuncu, yakinOlcek }) {
  let aktif = false;
  let duraklat = false;
  let t = 0;
  let sonSahne = -1;
  let spawnNokta = [-442, 425];

  // Kaynak takibi (yalnız intro'nun kendi ürettiği GPU kaynakları temizlenir; karakterYap paylaşımlılarına dokunulmaz)
  const ownGeo = new Set(), ownMat = new Set(), ownTex = new Set();
  const G = g => { ownGeo.add(g); return g; };
  const M = m => { ownMat.add(m); return m; };
  const T = tx => { ownTex.add(tx); return tx; };

  let saved = null;
  let origRender = null, hamRender = null;
  let introKam = null;
  let introGrup = null;
  let dom = null;
  let sesDurum = null;
  let sahneObj = null;

  function oynatIlkMi() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try { return localStorage.getItem(KAYIT_ANAHTAR) !== '1'; } catch { return true; }
  }

  function isaretleIzlendi() {
    try { localStorage.setItem(KAYIT_ANAHTAR, '1'); } catch { }
  }

  function perdeOpaklik(sn) {
    // Sahneler arası kısa 0.25 sn kararma (4.0, 6.0, 10.0 sn); t=0 ve t=13 tamamen açık
    for (const kesit of [4.0, 6.0, 10.0]) {
      const d = Math.abs(sn - kesit);
      if (d < 0.125) return Math.cos((d / 0.125) * Math.PI * 0.5);
    }
    return 0;
  }

  function domKur() {
    const stil = document.createElement('style');
    stil.textContent = `
      body.intro canvas{pointer-events:none}
      #introPerde{position:fixed;inset:0;background:#070a14;pointer-events:none;z-index:20;opacity:0}
      #introYazi{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:22;text-align:center;padding:0 20px;opacity:0}
      #introYazi b{display:block;font-size:clamp(44px,14vw,90px);line-height:1.02;font-weight:800;letter-spacing:.03em;color:#fff;text-shadow:0 6px 28px rgba(8,13,30,.88)}
      #introYazi span{display:block;margin-top:8px;font-size:clamp(16px,4.5vw,26px);font-weight:600;letter-spacing:.28em;text-transform:uppercase;color:#f5c542;text-shadow:0 3px 16px rgba(8,13,30,.92)}
      #introGec{position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));z-index:25;min-width:86px;min-height:46px;padding:11px 20px;border-radius:999px;border:1.5px solid rgba(255,255,255,.38);background:rgba(16,22,40,.82);color:#fff;font-size:15px;font-weight:600;cursor:pointer;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
      #introGec:hover{background:rgba(28,38,66,.95)}
      #introGec:focus-visible{outline:3px solid #f5c542;outline-offset:2px}
    `;
    const perde = document.createElement('div');
    perde.id = 'introPerde';
    const yazi = document.createElement('div');
    yazi.id = 'introYazi';
    yazi.innerHTML = '<b>Łódź</b><span>Erasmus</span>';
    const gec = document.createElement('button');
    gec.id = 'introGec';
    gec.type = 'button';
    gec.textContent = 'Geç';
    gec.onclick = () => bitir(true);

    document.head.append(stil);
    document.body.append(perde, yazi, gec);
    dom = { stil, perde, yazi, gec };
  }

  function levhaDokuYap() {
    const c = document.createElement('canvas');
    c.width = 768; c.height = 144;
    const g = c.getContext('2d');
    g.fillStyle = '#123266';
    g.fillRect(0, 0, 768, 144);
    g.strokeStyle = '#e8f0ff';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 752, 128);
    g.fillStyle = '#ffffff';
    g.font = '800 58px "Segoe UI","Arial Black",Arial,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ŁÓDŹ FABRYCZNA', 384, 74);
    const tx = T(new THREE.CanvasTexture(c));
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return tx;
  }

  function setKur() {
    const gorunum = getGorunum();
    introGrup = new THREE.Group();
    introGrup.name = 'introSet';
    introGrup.position.set(SET_X, 0, 0);

    // Ortak geometriler & malzemeler
    const kutu = G(new THREE.BoxGeometry(1, 1, 1));
    const sil = G(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
    const koni = G(new THREE.ConeGeometry(0.5, 1, 7));

    const mat = (c, ek = {}) => M(new THREE.MeshLambertMaterial({ color: c, ...ek }));
    const temelMat = (c, ek = {}) => M(new THREE.MeshBasicMaterial({ color: c, ...ek }));
    const koy = (p, geo, m, w, h, d, x, y, z) => {
      const k = new THREE.Mesh(geo, m);
      k.scale.set(w, h, d);
      k.position.set(x, y, z);
      p.add(k);
      return k;
    };

    // --- Sahne ışıkları ---
    const gunduz = /Gece/.test(document.querySelector('#isik')?.textContent || '');   // şehirde gündüzse kır da gündüz olsun
    const kirGok = new THREE.HemisphereLight(gunduz ? 0xf2f6ff : 0x9db8ea, gunduz ? 0x8d98a8 : 0x3a4664, gunduz ? 2.6 : 2.3);
    const kirYon = new THREE.DirectionalLight(gunduz ? 0xfff1d8 : 0xc2d4ff, gunduz ? 2.1 : 1.7);
    kirYon.position.set(30, 50, 40);

    const tunelGok = new THREE.HemisphereLight(0x22304c, 0x090d18, 0.55);
    const tunelIsik1 = new THREE.PointLight(0xfff0cc, 3.2, 28, 0.8);
    const tunelIsik2 = new THREE.PointLight(0xcbe0ff, 2.6, 26, 0.8);

    const peronGok = new THREE.HemisphereLight(0xeef5ff, 0x7b8394, 1.55);
    const peronYon = new THREE.DirectionalLight(0xfff9ee, 1.15);
    peronYon.position.set(16, 40, 28);

    introGrup.add(kirGok, kirYon, tunelGok, tunelIsik1, tunelIsik2, peronGok, peronYon);

    // --- TREN (3 vagon, orta vagonda pencerede karakter + sürgülü kapı) ---
    const trenG = new THREE.Group();
    const mGovde = mat(0xdce3ee);
    const mSerit = mat(0x1f3d73);
    const mCati = mat(0x323947);
    const mAlt = mat(0x1c202a);
    const mPencere = temelMat(0xffd67a);
    const mCer = mat(0x1a2232);
    const mIc = mat(0xf6e4be, { emissive: 0xffe09a, emissiveIntensity: 0.45 });
    const mFar = temelMat(0xfff6d2);
    const mStop = temelMat(0xe8382c);
    const mKapi = mat(0xc6d0e0);
    const mKapiCam = temelMat(0xffe199);

    let solKapi = null, sagKapi = null;
    const vagonX = [-16.4, 0, 16.4];
    for (let vi = 0; vi < 3; vi++) {
      const vg = new THREE.Group();
      vg.position.x = vagonX[vi];
      const L = 15.2, W = 3.0;
      // Gövde alt, yan, üst ve çatı
      koy(vg, kutu, mAlt, L - 0.6, 0.55, W - 0.3, 0, 0.55, 0);
      if (vi === 1) {
        // Orta vagon: kapı boşluğu tabana kadar açık, pencere oyuğu içeride karakterle
        koy(vg, kutu, mSerit, L, 0.95, W - 0.3, 0, 1.25, -0.15);
        koy(vg, kutu, mSerit, 7.7, 0.95, 0.3, -3.75, 1.25, W / 2 - 0.15);
        koy(vg, kutu, mSerit, 5.5, 0.95, 0.3, 4.85, 1.25, W / 2 - 0.15);
        // Arka duvar (-Z)
        koy(vg, kutu, mGovde, L, 2.0, 0.28, 0, 2.7, -W / 2 + 0.14);
        // Üst şerit ve çatı
        koy(vg, kutu, mGovde, L, 0.58, W, 0, 3.68, 0);
        // İç kabin zemini ve aydınlık arka panel (karakterin arkasında sıcak kabin ışığı)
        koy(vg, kutu, temelMat(0xffdf9c), 6.4, 1.85, 0.18, -1.0, 2.6, -0.95);
        koy(vg, kutu, temelMat(0xe8b566), 2.1, 0.05, 2.2, -2.0, 1.76, 0);   // aydınlık kabin zemini, pencere karanlık kalmasın
        koy(vg, kutu, mat(0x283e66), 1.4, 0.9, 0.4, -2.5, 2.1, -0.55); // koltuk sırtı
        // +Z yan duvar: sol kısım (x=-7.6..-3.0), orta direk (x=-1.0..0.1), kapı sağ kısım (x=2.1..7.6)
        koy(vg, kutu, mGovde, 4.6, 1.75, 0.24, -5.3, 2.55, W / 2 - 0.12);
        koy(vg, kutu, mGovde, 1.1, 1.75, 0.24, -0.45, 2.55, W / 2 - 0.12);
        koy(vg, kutu, mGovde, 5.5, 1.75, 0.24, 4.85, 2.55, W / 2 - 0.12);
        // Kapı eşiği ve kapı çerçevesi (x=0.1..2.1)
        koy(vg, kutu, mCer, 2.2, 0.14, 0.28, 1.1, 3.45, W / 2 - 0.1);
        koy(vg, kutu, mIc, 2.2, 2.55, 0.16, 1.1, 2.15, -0.45);
        // Açılan çift sürgülü kapı kanatları
        solKapi = new THREE.Group(); solKapi.position.set(0.6, 2.12, W / 2 + 0.03);
        koy(solKapi, kutu, mKapi, 0.98, 2.56, 0.10, 0, 0, 0);
        koy(solKapi, kutu, mKapiCam, 0.62, 1.18, 0.12, 0, 0.30, 0);
        sagKapi = new THREE.Group(); sagKapi.position.set(1.6, 2.12, W / 2 + 0.03);
        koy(sagKapi, kutu, mKapi, 0.98, 2.56, 0.10, 0, 0, 0);
        koy(sagKapi, kutu, mKapiCam, 0.62, 1.18, 0.12, 0, 0.30, 0);
        vg.add(solKapi, sagKapi);
        // Karakterin baktığı açık pencere çerçevesi (x=-3.0..-1.0)
        koy(vg, kutu, mCer, 2.15, 0.12, 0.28, -2.0, 3.38, W / 2 - 0.08);
        koy(vg, kutu, mCer, 2.15, 0.12, 0.28, -2.0, 1.72, W / 2 - 0.08);
        // Diğer sarı ışıklı pencereler (orta vagon)
        for (const px of [-6.4, -4.2, 3.5, 5.9]) {
          koy(vg, kutu, mCer, 1.75, 1.28, 0.08, px, 2.6, W / 2 + 0.01);
          koy(vg, kutu, mPencere, 1.58, 1.10, 0.10, px, 2.6, W / 2 + 0.03);
        }
      } else {
        koy(vg, kutu, mSerit, L, 0.95, W, 0, 1.25, 0);
        koy(vg, kutu, mGovde, L, 2.25, W, 0, 2.84, 0);
        for (let px = -5.6; px <= 5.6; px += 2.24) {
          koy(vg, kutu, mCer, 1.72, 1.28, 0.08, px, 2.6, W / 2 + 0.01);
          koy(vg, kutu, mPencere, 1.56, 1.10, 0.10, px, 2.6, W / 2 + 0.03);
        }
      }
      // Çatı ve klima kutusu
      koy(vg, kutu, mCati, L - 0.2, 0.34, W - 0.2, 0, 4.12, 0);
      koy(vg, kutu, mat(0x4b5466), 3.6, 0.26, 1.7, 0, 4.4, 0);
      // Pantograf (orta vagon çatısında)
      if (vi === 1) {
        koy(vg, kutu, mat(0x525a6a), 0.14, 0.7, 1.4, -2.6, 4.65, 0);
        koy(vg, kutu, mat(0x7a8396), 0.12, 0.10, 1.85, -2.6, 5.05, 0);
      }
      // Bojiler ve tekerlekler
      for (const bx of [-4.8, 4.8]) {
        koy(vg, kutu, mAlt, 2.6, 0.42, 2.2, bx, 0.42, 0);
        for (const wx of [-0.8, 0.8]) {
          const tk = koy(vg, sil, mat(0x161920), 0.72, 2.4, 0.72, bx + wx, 0.36, 0);
          tk.rotation.x = Math.PI / 2;
        }
      }
      // Ön burun ve farlar (sağdaki baş vagon)
      if (vi === 2) {
        koy(vg, kutu, mGovde, 1.6, 2.6, W - 0.1, L / 2 + 0.6, 2.35, 0);
        koy(vg, kutu, mSerit, 1.8, 0.9, W - 0.08, L / 2 + 0.7, 1.25, 0);
        koy(vg, kutu, mCer, 0.3, 1.2, 2.3, L / 2 + 1.38, 2.85, 0);
        for (const fz of [-0.95, 0.95]) koy(vg, kutu, mFar, 0.16, 0.28, 0.36, L / 2 + 1.52, 1.35, fz);
        koy(vg, kutu, mFar, 0.14, 0.22, 0.44, L / 2 + 1.36, 3.65, 0);
      }
      // Arka kırmızı stop lambaları
      if (vi === 0) {
        for (const fz of [-0.95, 0.95]) koy(vg, kutu, mStop, 0.14, 0.26, 0.32, -L / 2 - 0.04, 1.35, fz);
      }
      // Vagonlar arası körük bağlantısı
      if (vi < 2) koy(trenG, kutu, mat(0x1e222b), 1.3, 3.0, 2.4, vagonX[vi] + L / 2 + 0.6, 2.45, 0);
      trenG.add(vg);
    }

    // Orta vagon penceresinde dışarı bakan oyuncunun karakteri
    const krPencere = karakterYap(gorunum, false);
    krPencere.scale.setScalar(0.80);
    krPencere.position.set(-2.0, 0.98, 0.55);
    krPencere.rotation.y = 0.15;
    trenG.add(krPencere);

    // Trenden aşağı inip peronda yürüyecek karakter + bavul (yalnız Sahne 3)
    const krPeron = karakterYap(gorunum, false);
    krPeron.scale.setScalar(0.92);
    const bavulG = new THREE.Group();
    koy(bavulG, kutu, mat(0xb8322a), 0.36, 0.62, 0.52, 0, -0.35, 0);
    koy(bavulG, kutu, mat(0x232732), 0.14, 0.42, 0.08, 0, 0.12, 0);
    koy(bavulG, kutu, mat(0x232732), 0.38, 0.08, 0.54, 0, -0.66, 0);
    bavulG.position.set(-0.18, -0.58, 0.08);
    krPeron.uz[2].add(bavulG); // sağ elinde bavul (oyundaki kr'ye hiç eklenmez)
    krPeron.visible = false;

    // Tren altı temas gölgesi
    const golgeM = temelMat(0x090d18, { transparent: true, opacity: 0.45, depthWrite: false });
    koy(trenG, G(new THREE.PlaneGeometry(52, 4.4).rotateX(-Math.PI / 2)), golgeM, 1, 1, 1, 0, 0.06, 0);

    introGrup.add(trenG);

    // --- SAHNE 1: KIR (alacakaranlık, 3 katman paralaks, hafif kar) ---
    const kirG = new THREE.Group();
    // Kar kaplı kış zemini + uzak alacakaranlık ufuk bandı
    koy(kirG, G(new THREE.PlaneGeometry(190, 140).rotateX(-Math.PI / 2)), mat(gunduz ? 0xc3cedb : 0x4b5873), 1, 1, 1, 0, -0.05, -24);
    // Ufukta yumuşak alacakaranlık şeridi
    koy(kirG, G(new THREE.PlaneGeometry(190, 18)), temelMat(gunduz ? 0xb4bfd0 : 0x4a3d5f, { fog: false }), 1, 1, 1, 0, 8.5, -74);
    // Balast ve raylar
    koy(kirG, kutu, mat(0x3a3e49), 150, 0.22, 4.0, 0, -0.02, 0);
    for (const rz of [-0.85, 0.85]) koy(kirG, kutu, mat(0x7c8494), 150, 0.10, 0.12, 0, 0.12, rz);
    // Akan traversler
    const traversler = [];
    const mTrav = mat(0x2f2824);
    for (let i = 0; i < 36; i++) {
      traversler.push(koy(kirG, kutu, mTrav, 0.34, 0.08, 2.4, -54 + i * 3.0, 0.09, 0));
    }
    // Katman 1 (Yakın): katener direkleri ve yol kenarı çit/çalılar
    const yakinOgeler = [];
    const mDirek = mat(0x303746), mTel = temelMat(0x525d75), mCali = mat(0x314348);
    koy(kirG, kutu, mTel, 150, 0.04, 0.04, 0, 5.2, 0);
    for (let i = 0; i < 8; i++) {
      const dg = new THREE.Group();
      koy(dg, kutu, mDirek, 0.24, 6.2, 0.24, 0, 3.1, -3.6);
      koy(dg, kutu, mDirek, 0.14, 0.14, 4.0, 0, 5.35, -1.7);
      koy(dg, kutu, mDirek, 0.10, 0.10, 2.2, 0, 5.75, -2.5).rotation.x = 0.35;
      if (i % 2 === 0) koy(dg, koni, mCali, 1.5, 1.3, 1.5, 2.4, 0.65, -5.8);
      dg.position.x = -56 + i * 16;
      kirG.add(dg);
      yakinOgeler.push({ g: dg, x0: dg.position.x });
    }
    // Katman 2 (Orta): tarla şeritleri ve karlı ağaçlar
    const ortaOgeler = [];
    const mTarla1 = mat(gunduz ? 0xa3b394 : 0x3f4c66), mTarla2 = mat(gunduz ? 0xd4dbe4 : 0x586680);
    const mAgac = mat(0x28403d), mKarAgac = mat(0x8a9ab5), mGovdeAg = mat(0x5a4a3f);
    for (let i = 0; i < 10; i++) {
      const tg = koy(kirG, G(new THREE.PlaneGeometry(14, 24).rotateX(-Math.PI / 2)), i % 2 ? mTarla1 : mTarla2, 1, 1, 1, -70 + i * 16, 0.01, -24);
      ortaOgeler.push({ g: tg, x0: tg.position.x, span: 160, min: -80 });
    }
    for (let i = 0; i < 24; i++) {
      const ag = new THREE.Group();
      const s = 0.8 + ((i * 37) % 10) * 0.08;
      koy(ag, sil, mGovdeAg, 0.32 * s, 2.0 * s, 0.32 * s, 0, 1.0 * s, 0);
      koy(ag, koni, mAgac, 2.5 * s, 3.8 * s, 2.5 * s, 0, 3.0 * s, 0);
      koy(ag, koni, mKarAgac, 1.65 * s, 2.1 * s, 1.65 * s, 0, 4.3 * s, 0);
      const x0 = -75 + i * 6.5;
      const z0 = -12.5 - ((i * 53) % 21);
      ag.position.set(x0, 0, z0);
      kirG.add(ag);
      ortaOgeler.push({ g: ag, x0, span: 156, min: -78 });
    }
    // Katman 3 (Uzak): Polonya köy evleri (sıcak pencereli) ve uzak siluet ağaçları
    const uzakOgeler = [];
    const mEvDuvar = mat(gunduz ? 0xcbbfa8 : 0x2d354a), mEvCati = mat(gunduz ? 0x8a4c3c : 0x1f2436), mEvCam = temelMat(0xffcf72);
    for (let i = 0; i < 11; i++) {
      const ev = new THREE.Group();
      const w = 3.8 + (i % 3) * 1.4, h = 2.6 + (i % 2) * 0.9, d = 3.2;
      koy(ev, kutu, mEvDuvar, w, h, d, 0, h / 2, 0);
      const ct = koy(ev, koni, mEvCati, w * 0.95, 1.9, d * 0.95, 0, h + 0.92, 0);
      ct.rotation.y = Math.PI / 4;
      koy(ev, kutu, mEvCam, 0.55, 0.65, 0.1, -w * 0.22, h * 0.55, d / 2 + 0.06);
      koy(ev, kutu, mEvCam, 0.55, 0.65, 0.1, w * 0.22, h * 0.55, d / 2 + 0.06);
      const x0 = -78 + i * 15;
      const z0 = -43 - (i % 3) * 6;
      ev.position.set(x0, 0, z0);
      kirG.add(ev);
      uzakOgeler.push({ g: ev, x0, span: 165, min: -82 });
    }
    // Hafif kar taneleri
    const karN = 260;
    const karBase = new Float32Array(karN * 3);
    const karPos = new Float32Array(karN * 3);
    for (let i = 0; i < karN; i++) {
      karBase[i * 3] = (Math.random() - 0.5) * 76;
      karBase[i * 3 + 1] = Math.random() * 18;
      karBase[i * 3 + 2] = (Math.random() - 0.5) * 44 - 4;
    }
    const karGeo = G(new THREE.BufferGeometry());
    karGeo.setAttribute('position', new THREE.BufferAttribute(karPos, 3));
    const karPoints = new THREE.Points(karGeo, M(new THREE.PointsMaterial({ color: 0xeaf2ff, size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0.82, depthWrite: false })));
    kirG.add(karPoints);
    introGrup.add(kirG);

    // --- SAHNE 2: TÜNEL (karanlık, geçen duvar ışıkları ve pencere yansımaları) ---
    const tunelG = new THREE.Group();
    const mBetonKoyu = mat(0x131722), mBetonKem = mat(0x1c2231), mTunelLamba = temelMat(0xfff1cf);
    // Zemin, arka duvar ve tavan (kamera +Z tarafında açık kesit)
    koy(tunelG, kutu, mat(0x181c26), 140, 0.2, 12, 0, -0.05, -1);
    for (const rz of [-0.85, 0.85]) koy(tunelG, kutu, mat(0x4d5566), 140, 0.10, 0.12, 0, 0.12, rz);
    koy(tunelG, kutu, mBetonKoyu, 140, 8.0, 0.6, 0, 3.6, -4.6);
    koy(tunelG, kutu, mBetonKoyu, 140, 0.6, 12.0, 0, 7.1, 0.2);
    // Tünel giriş ağzı (4.0-4.4 sn arası hızla geriye kayar)
    const tunelAgiz = new THREE.Group();
    koy(tunelAgiz, kutu, mat(0x2a3142), 2.2, 8.2, 3.2, 0, 3.8, -4.2);
    koy(tunelAgiz, kutu, mat(0x2a3142), 2.2, 8.2, 2.2, 0, 3.8, 3.8);
    koy(tunelAgiz, kutu, mat(0x323b4e), 2.6, 2.2, 11.0, 0, 6.9, 0);
    tunelG.add(tunelAgiz);
    // Akan beton kemer kaburgaları ve tünel lambaları
    const tunelKem = [];
    for (let i = 0; i < 16; i++) {
      const kg = new THREE.Group();
      koy(kg, kutu, mBetonKem, 0.7, 7.4, 0.7, 0, 3.6, -4.2);
      koy(kg, kutu, mBetonKem, 0.7, 0.7, 9.6, 0, 6.75, 0);
      if (i % 2 === 0) koy(kg, kutu, mTunelLamba, 1.5, 0.22, 0.24, 0, 5.1, -3.75);
      kg.position.x = -56 + i * 7.5;
      tunelG.add(kg);
      tunelKem.push({ g: kg, x0: kg.position.x });
    }
    // Pencereler üzerinde akan ışık şeritleri (yansıma hissi)
    const akanIsiklar = [];
    const mYansima = temelMat(0xfff4d6, { transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const p = koy(tunelG, G(new THREE.PlaneGeometry(1.9, 2.1)), mYansima, 1, 1, 1, -30 + i * 12, 2.55, 1.62);
      akanIsiklar.push({ g: p, x0: -30 + i * 12 });
    }
    tunelG.visible = false;
    introGrup.add(tunelG);

    // --- SAHNE 3: PERON (aydınlık modern yeraltı Łódź Fabryczna peronu) ---
    const peronG = new THREE.Group();
    const mPeronZemin = mat(0xcad0db);
    const mPeronDuvar = mat(0x9ca5b5);
    const mKolon = mat(0xb5bcc9);
    const mKolonKaide = mat(0x6e7788);
    const mTavan = mat(0x7c8596);
    const mLed = temelMat(0xf5f9ff);
    const mSari = mat(0xf2c230);
    // Ray çukuru ve arka duvar
    koy(peronG, kutu, mat(0x2b303a), 140, 0.2, 6.5, 0, -0.06, -1.2);
    for (const rz of [-0.85, 0.85]) koy(peronG, kutu, mat(0x7a8291), 140, 0.10, 0.12, 0, 0.12, rz);
    koy(peronG, kutu, mPeronDuvar, 140, 8.2, 0.6, 0, 3.8, -5.0);
    // Arka duvarda modern düşey derz çizgileri
    for (let x = -48; x <= 48; x += 6) koy(peronG, kutu, mKolonKaide, 0.18, 7.6, 0.16, x, 3.8, -4.65);
    // Aydınlık beton peron döşemesi ve sarı güvenlik şeridi
    koy(peronG, kutu, mPeronZemin, 140, 0.80, 17.5, 0, 0.32, 10.65);
    koy(peronG, kutu, mat(0x525a6a), 140, 0.72, 0.25, 0, 0.36, 1.92);
    koy(peronG, kutu, mSari, 140, 0.04, 0.32, 0, 0.73, 2.35);
    // Modern beton kolonlar
    for (let i = 0; i < 8; i++) {
      const kx = -35 + i * 10.5;
      koy(peronG, kutu, mKolonKaide, 1.35, 0.65, 1.35, kx, 1.05, 8.8);
      koy(peronG, kutu, mKolon, 1.10, 6.4, 1.10, kx, 4.5, 8.8);
      koy(peronG, kutu, mKolon, 1.85, 0.6, 1.85, kx, 7.6, 8.8);
    }
    // Yüksek modern tavan kirişleri ve uzun LED aydınlatmalar
    for (let i = 0; i < 9; i++) {
      const tx = -40 + i * 10.5;
      koy(peronG, kutu, mTavan, 0.85, 0.55, 14, tx, 8.0, 1.0);
      koy(peronG, kutu, mLed, 0.36, 0.12, 9, tx + 5.2, 7.85, 2.6);
    }
    // Peron bankları
    for (const bx of [-9.5, 9.2]) {
      koy(peronG, kutu, mat(0x4b5362), 3.2, 0.48, 0.85, bx, 0.96, 6.6);
      koy(peronG, kutu, mat(0x9a6d45), 3.25, 0.12, 0.90, bx, 1.24, 6.6);
    }
    // Asılı "ŁÓDŹ FABRYCZNA" levhası (çift çelik askı çubuğu ile)
    const levhaG = new THREE.Group();
    levhaG.position.set(0.9, 4.85, 5.1);
    levhaG.rotation.y = 0.28;
    const levhaDoku = levhaDokuYap();
    const mLevha = M(new THREE.MeshBasicMaterial({ map: levhaDoku }));
    koy(levhaG, kutu, mat(0x283244), 6.2, 1.25, 0.20, 0, 0, 0);
    koy(levhaG, G(new THREE.PlaneGeometry(5.95, 1.08)), mLevha, 1, 1, 1, 0, 0, 0.12);
    for (const ax of [-2.4, 2.4]) koy(levhaG, kutu, mat(0x485264), 0.08, 3.0, 0.08, ax, 2.1, 0);
    peronG.add(levhaG);

    // Perondaki birkaç yolcu
    const yolcular = [];
    const yolcuKonum = [
      { x: 8.1, z: 6.1, aci: -0.6, hiz: 0 },
      { x: 9.7, z: 6.5, aci: -2.2, hiz: 0 },
      { x: -7.4, z: 4.5, aci: 0.4, hiz: 0 },
      { x: -4.2, z: 6.4, aci: Math.PI / 2, hiz: 1.1 },
      { x: 5.5, z: 10.6, aci: -Math.PI / 2, hiz: -0.95 },
    ];
    yolcuKonum.forEach((yc, i) => {
      const k = karakterYap({
        ten: SEC.ten[i % SEC.ten.length],
        sac: SEC.sac[(i * 2) % SEC.sac.length],
        ust: SEC.ust[(i + 2) % SEC.ust.length],
        alt: SEC.alt[i % SEC.alt.length],
        bas: SEC.bas[i % SEC.bas.length],
        cins: SEC.cins[i % SEC.cins.length],
        boy: SEC.boy[i % SEC.boy.length],
      }, false);
      k.scale.setScalar(0.92);
      k.position.set(yc.x, 0.72, yc.z);
      k.rotation.y = yc.aci;
      peronG.add(k);
      yolcular.push({ k, x0: yc.x, z: yc.z, hiz: yc.hiz, faz: i * 1.4 });
    });

    peronG.add(krPeron);
    peronG.visible = false;
    introGrup.add(peronG);

    o.sahne.add(introGrup);

    sahneObj = {
      kirG, tunelG, peronG, trenG,
      krPencere, krPeron, solKapi, sagKapi,
      kirRenk: gunduz ? 0xaebfd4 : 0x2c3d68, kirGok, kirYon, tunelGok, tunelIsik1, tunelIsik2, peronGok, peronYon,
      traversler, yakinOgeler, ortaOgeler, uzakOgeler,
      karBase, karPos, karGeo,
      tunelAgiz, tunelKem, akanIsiklar,
      yolcular,
    };
  }

  function kameraAyarla(hedefX, hedefY, hedefZ, olcekTaban, yon, mobilMinEn = 0, mesafe = 120) {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), oran = w / h;
    let olcek = olcekTaban;
    if (mobilMinEn > 0 && oran < 1) {
      olcek = Math.max(olcekTaban, Math.min(olcekTaban * 1.65, mobilMinEn / (2 * oran)));
    }
    introKam.left = -olcek * oran;
    introKam.right = olcek * oran;
    introKam.top = olcek;
    introKam.bottom = -olcek;
    introKam.far = mesafe > 500 ? 9000 : 400;
    introKam.position.set(hedefX, hedefY, hedefZ).addScaledVector(yon, mesafe);
    introKam.lookAt(hedefX, hedefY, hedefZ);
    introKam.updateProjectionMatrix();
    introKam.updateMatrixWorld();
  }

  function dunyaIsikAyarla(acik) {
    if (!saved) return;
    for (const [l, v] of saved.isiklar) l.visible = acik ? v : false;
  }

  function sesGuncelle(sn) {
    if (duraklat || !sesDurum) return;
    const ses = o.ses;
    if (!ses) return;

    // Seyrek ray tıkırtısı (Sahne 1-2 sabit aralık, Sahne 3 frenle yavaşlar)
    if (sn < 6.0) {
      if (sn >= sesDurum.sonrakiRay) {
        ses.introRay?.(sn >= 4.0 ? 0.82 : 0.68);
        sesDurum.sonrakiRay = sn + 0.96;
      }
    } else if (sn < 7.45) {
      if (sn >= sesDurum.sonrakiRay) {
        const u = clamp((sn - 6.0) / 1.5, 0, 1);
        ses.introRay?.(lerp(0.58, 0.24, u));
        sesDurum.sonrakiRay = sn + lerp(0.95, 1.55, u);
      }
    }
    // Kısa fren (Sahne 3 başı)
    if (!sesDurum.fren && sn >= 6.32) {
      sesDurum.fren = true;
      ses.introFren?.();
    }
    // İki notalı özgün kapı/anons sinyali
    if (!sesDurum.sinyal && sn >= 7.62) {
      sesDurum.sinyal = true;
      ses.introSinyal?.();
    }
    // Peronda bir iki ayak sesi
    for (const adimT of [8.28, 8.68, 9.08]) {
      if (sn >= adimT && !sesDurum.adimlar.has(adimT)) {
        sesDurum.adimlar.add(adimT);
        ses.introAdim?.();
      }
    }
    // Şehirde kısa tek sefer akor
    if (!sesDurum.akor && sn >= 10.35) {
      sesDurum.akor = true;
      ses.introAkor?.();
    }
  }

  function sahneGuncelle(sn) {
    const s = sahneObj;
    if (!s) return;

    const sahneNo = sn < 4.0 ? 1 : sn < 6.0 ? 2 : sn < 10.0 ? 3 : 4;

    if (sahneNo !== sonSahne) {
      sonSahne = sahneNo;
      const sette = sahneNo < 4;
      introGrup.visible = sette;
      s.kirG.visible = sahneNo === 1;
      s.tunelG.visible = sahneNo === 2;
      s.peronG.visible = sahneNo === 3;

      s.kirGok.visible = s.kirYon.visible = sahneNo === 1;
      s.tunelGok.visible = s.tunelIsik1.visible = s.tunelIsik2.visible = sahneNo === 2;
      s.peronGok.visible = s.peronYon.visible = sahneNo === 3;

      if (sette) {
        dunyaIsikAyarla(false);
        o.renderer.shadowMap.enabled = false;
        o.ortam.icerde = true;
        if (sahneNo === 1) {
          o.sahne.background = new THREE.Color(s.kirRenk);
          o.sahne.fog = new THREE.Fog(s.kirRenk, 132, 230);
        } else if (sahneNo === 2) {
          o.sahne.background = new THREE.Color(0x060911);
          o.sahne.fog = new THREE.Fog(0x060911, 134, 195);
        } else {
          o.sahne.background = new THREE.Color(0x273042);
          o.sahne.fog = new THREE.Fog(0x273042, 148, 250);
        }
      } else {
        // Sahne 4: gerçek şehir haritası, ışıkları ve gölgeleri
        dunyaIsikAyarla(true);
        o.renderer.shadowMap.enabled = saved.shadow;
        o.sahne.fog = saved.fog;
        o.ortam.icerde = false;
        o.isik();
        // Gölge kamerası hemen istasyon çevresine hizalansın (introAn(11) dahil)
        const gunes = saved.isiklar.find(([l]) => l.isDirectionalLight)?.[0];
        if (gunes) {
          gunes.target.position.set(spawnNokta[0], 0, -spawnNokta[1]);
          gunes.position.set(spawnNokta[0] - 900, 1500, -spawnNokta[1] + 500);
          o.renderer.shadowMap.needsUpdate = true;
        }
        // Oyun kamerası da arka planda tam son konuma yaklaşsın (t=13'te sıçrama 0)
        o.hedef.set(spawnNokta[0], 0, -spawnNokta[1]);
        o.git.set(spawnNokta[0], 0, -spawnNokta[1]);
        o.zum(yakinOlcek);
      }
    }

    // Hava.js async cevabı sahne 1-3 arka planını ezmesin
    if (sahneNo === 1) o.sahne.background?.setHex(s.kirRenk);
    else if (sahneNo === 2) o.sahne.background?.setHex(0x060911);
    else if (sahneNo === 3) o.sahne.background?.setHex(0x273042);

    // Perde (0.25 sn kararma geçişleri)
    if (dom) {
      dom.perde.style.opacity = perdeOpaklik(sn).toFixed(3);
    }

    if (sahneNo === 1) {
      // --- SAHNE 1: KIR (0-4 sn) ---
      s.trenG.position.set(0, Math.sin(sn * 19) * 0.025 + Math.sin(sn * 7.5) * 0.02, 0);
      s.krPencere.visible = true;
      s.krPeron.visible = false;
      s.solKapi.position.x = 0.6;
      s.sagKapi.position.x = 1.6;
      s.krPencere.rotation.y = 0.14 + Math.sin(sn * 1.4) * 0.12;

      const dYakin = sn * 26.0;
      const dOrta = sn * 12.5;
      const dUzak = sn * 4.4;
      for (let i = 0; i < s.traversler.length; i++) {
        s.traversler[i].position.x = modPos(-54 + i * 3.0 - dYakin, 108, -54);
      }
      for (const e of s.yakinOgeler) e.g.position.x = modPos(e.x0 - dYakin, 128, -64);
      for (const e of s.ortaOgeler) e.g.position.x = modPos(e.x0 - dOrta, e.span, e.min);
      for (const e of s.uzakOgeler) e.g.position.x = modPos(e.x0 - dUzak, e.span, e.min);

      // Hafif kar akışı
      const a = s.karPos, b = s.karBase;
      for (let i = 0; i < a.length; i += 3) {
        a[i] = modPos(b[i] - sn * 14.0, 76, -38);
        a[i + 1] = modPos(b[i + 1] - sn * 2.1, 18, 0.2);
        a[i + 2] = b[i + 2] + Math.sin(sn * 1.6 + i) * 0.35;
      }
      s.karGeo.attributes.position.needsUpdate = true;

      kameraAyarla(SET_X + lerp(-1.2, 0.8, sn / 4), 2.5, -1.5, 11.4, YON_YAN, 20);
    } else if (sahneNo === 2) {
      // --- SAHNE 2: TÜNEL (4-6 sn) ---
      const lt = sn - 4.0;
      s.trenG.position.set(0, Math.sin(sn * 23) * 0.03, 0);
      s.krPencere.visible = true;
      s.krPeron.visible = false;
      s.solKapi.position.x = 0.6;
      s.sagKapi.position.x = 1.6;

      // Tünel ağzı girişte hızla trenin yanından geçer
      s.tunelAgiz.visible = lt < 0.7;
      s.tunelAgiz.position.x = 24 - lt * 88;

      const dTunel = lt * 26.0;
      for (const k of s.tunelKem) k.g.position.x = modPos(k.x0 - dTunel, 120, -60);
      for (const y of s.akanIsiklar) y.g.position.x = modPos(y.x0 - lt * 34.0, 72, -36);

      s.tunelIsik1.position.set(modPos(24 - lt * 34.0, 48, -24), 4.6, 2.2);
      s.tunelIsik2.position.set(modPos(0 - lt * 34.0, 48, -24), 4.6, 2.2);

      kameraAyarla(SET_X + lerp(0.5, -1.0, lt / 2), 2.5, 0.2, 9.6, YON_YAN, 17);
    } else if (sahneNo === 3) {
      // --- SAHNE 3: PERON (6-10 sn) ---
      const lt = sn - 6.0;
      // Yumuşak fren eğrisi (6.0-7.6 sn arası kübik yavaşlama ile duruş)
      const frenU = clamp(lt / 1.6, 0, 1);
      const trenX = -22.0 * Math.pow(1 - frenU, 3);
      s.trenG.position.set(trenX, 0, 0);

      // Kapı 7.6-8.1 sn arası iki yana açılır
      const kapiU = smooth((lt - 1.6) / 0.5);
      s.solKapi.position.x = 0.6 - kapiU * 0.68;
      s.sagKapi.position.x = 1.6 + kapiU * 0.68;

      // 8.05 sn sonrası karakter bavuluyla kapıdan iner, 2-3 adım atar, etrafına bakar
      const inisU = clamp((lt - 2.05) / 1.25, 0, 1);
      if (lt < 2.0) {
        s.krPencere.visible = true;
        s.krPeron.visible = false;
      } else {
        s.krPencere.visible = false;
        s.krPeron.visible = true;
        const eInis = smooth(inisU);
        const kz = lerp(1.45, 4.95, eInis);
        const kx = lerp(1.1, 1.35, eInis);
        s.krPeron.position.set(kx, 0.72, kz);
        if (inisU < 1) {
          adim(s.krPeron, inisU * Math.PI * 3.0, 0.72);
          s.krPeron.uz[2].rotation.x = -0.18; // bavul tutan kol sabit/hafif geri
          s.krPeron.rotation.y = 0.14;
        } else {
          // Durup etrafına bakar (9.3-10.0 sn)
          const bakU = clamp((lt - 3.3) / 0.7, 0, 1);
          adim(s.krPeron, 0, 0);
          s.krPeron.uz[2].rotation.x = -0.08;
          s.krPeron.rotation.y = 0.18 + Math.sin(bakU * Math.PI * 2.0) * 0.68;
        }
      }

      // Perondaki yolcuların hafif hareketi
      for (const y of s.yolcular) {
        if (y.hiz) {
          y.k.position.x = modPos(y.x0 + lt * y.hiz, 36, -18);
          adim(y.k, lt * 6.5 + y.faz, 0.55);
        } else {
          adim(y.k, 0, 0);
          y.k.rotation.y = y.k.rotation.y; // sakin bekleme
        }
      }

      // Kamera treni karşılayıp karakterle levhaya odaklanır
      const kamU = easeInOut(clamp(lt / 3.4, 0, 1));
      kameraAyarla(
        SET_X + lerp(-1.8, 1.4, kamU),
        lerp(2.7, 2.5, kamU),
        lerp(2.0, 4.2, kamU),
        lerp(12.2, 9.6, kamU),
        YON_YAN,
        16,
      );
    } else {
      // --- SAHNE 4: ŞEHİR (10-13 sn) ---
      const lt = clamp(sn - 10.0, 0, 3.0);
      const sx = spawnNokta[0], sz = -spawnNokta[1];
      const catiX = -472, catiZ = -378;
      let hx, hy, hz, olcek;
      if (lt < 1.4) {
        // İstasyonun cam çatısına yakın başlar, yükselip geri çekilir
        const u = easeInOut(lt / 1.4);
        hx = lerp(catiX, -456, u);
        hy = lerp(7.0, 0, u);
        hz = lerp(catiZ, -404, u);
        olcek = lerp(38, 122, u);
      } else {
        // Şehir ışıkları göründükten sonra karakterin yanına iner (oyun kamerasıyla birebir örtüşür)
        const u = easeInOut((lt - 1.4) / 1.6);
        hx = lerp(-456, sx, u);
        hy = 0;
        hz = lerp(-404, sz, u);
        olcek = lerp(122, yakinOlcek, u);
      }
      kameraAyarla(hx, hy, hz, olcek, YON_OYUN.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), o.bakis || 0), 0, 4000);

      // "Łódź" / "Erasmus" yazısı belirir ve silinir
      if (dom) {
        let op = 0;
        if (lt >= 0.25 && lt < 0.85) op = smooth((lt - 0.25) / 0.6);
        else if (lt >= 0.85 && lt < 1.9) op = 1;
        else if (lt >= 1.9 && lt < 2.6) op = 1 - smooth((lt - 1.9) / 0.7);
        dom.yazi.style.opacity = op.toFixed(3);
        dom.yazi.style.transform = `translateY(${((1 - op) * 10).toFixed(1)}px)`;
      }
    }

    if (sahneNo < 4 && dom) {
      dom.yazi.style.opacity = '0';
    }
  }

  function tusDinle(e) {
    if (!aktif) return;
    if (e.code === 'Escape' || e.code === 'Space') {
      e.preventDefault();
      e.stopImmediatePropagation();
      bitir(true);
      return;
    }
    if (e.code === 'Enter' && e.target?.id === 'introGec') return;
    if (/^(Key[WASDETCB]|Arrow)/.test(e.code) || e.code === 'Enter') {
      e.stopImmediatePropagation();
    }
  }

  function ac(duraklatMod) {
    if (aktif) return;
    try {
      // Karakter penceresi açıksa kapat (test çağrılarında veya tekrar izlemede)
      const dlg = document.querySelector('#karakter');
      if (dlg?.open) dlg.close();

      spawnNokta = baslangicNokta();
      hazirlaOyuncu(spawnNokta);
      o.ses?.introDur?.();

      const isiklar = [];
      for (const c of o.sahne.children) if (c.isLight) isiklar.push([c, c.visible]);

      const yerlerEl = document.querySelector('#yerler');
      saved = {
        kare: o.kare,
        shadow: o.renderer.shadowMap.enabled,
        bg: o.sahne.background ? o.sahne.background.clone() : null,
        fog: o.sahne.fog,
        icerde: o.ortam.icerde,
        takip: o.takip,
        isiklar,
        yerlerHidden: yerlerEl ? yerlerEl.hidden : true,
      };

      hamRender = o.renderer.render; origRender = hamRender.bind(o.renderer);
      introKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
      o.renderer.render = (s, _c) => origRender(s, introKam);

      aktif = true;
      duraklat = duraklatMod;
      t = 0;
      sonSahne = -1;
      sesDurum = { sonrakiRay: 0.35, fren: false, sinyal: false, akor: false, adimlar: new Set() };

      document.body.classList.add('intro');
      if (yerlerEl) yerlerEl.hidden = true;

      domKur();
      setKur();
      addEventListener('keydown', tusDinle, true);

      let sonAn = performance.now();
      o.kare = dt => {
        if (!aktif) return;
        try {
          if (!duraklat) {
            const an = performance.now(); t += Math.min(Math.max(dt, (an - sonAn) / 1000), 0.5); sonAn = an;   // yavaş cihazda da 13 sn sürsün
            sesGuncelle(t);
            if (t >= TOPLAM) {
              bitir(false);
              return;
            }
          }
          sahneGuncelle(t);
          o.ciz();
        } catch (e) {
          console.warn('intro', e); bitir(true);
        }
      };
    } catch {
      temizle();
      bitirOyuncu(spawnNokta);
    }
  }

  function temizle() {
    aktif = false;
    duraklat = false;
    sonSahne = -1;
    removeEventListener('keydown', tusDinle, true);

    if (origRender) {
      o.renderer.render = hamRender;   // render örneğin kendi özelliği: silinirse oyun donar
      origRender = null;
    }

    if (introGrup) {
      o.sahne.remove(introGrup);
      introGrup = null;
    }
    sahneObj = null;
    introKam = null;

    for (const g of ownGeo) { try { g.dispose(); } catch { } }
    for (const m of ownMat) { try { m.dispose(); } catch { } }
    for (const tx of ownTex) { try { tx.dispose(); } catch { } }
    ownGeo.clear(); ownMat.clear(); ownTex.clear();

    if (dom) {
      dom.stil.remove();
      dom.perde.remove();
      dom.yazi.remove();
      dom.gec.remove();
      dom = null;
    }
    document.body.classList.remove('intro');

    if (saved) {
      o.kare = saved.kare;
      o.renderer.shadowMap.enabled = saved.shadow;
      o.sahne.fog = saved.fog;
      o.ortam.icerde = saved.icerde;
      for (const [l, v] of saved.isiklar) l.visible = v;
      if (saved.bg) o.sahne.background = saved.bg;
      const yerlerEl = document.querySelector('#yerler');
      if (yerlerEl) yerlerEl.hidden = saved.yerlerHidden;
      saved = null;
    }
    o.ortam.icerde = false;
    o.isik();
  }

  function bitir(_gecildi) {
    if (!aktif) return;
    isaretleIzlendi();
    temizle();
    // Kamera ve oyuncuyu kesintisiz biçimde istasyon önüne devret
    o.hedef.set(spawnNokta[0], 0, -spawnNokta[1]);
    o.git.set(spawnNokta[0], 0, -spawnNokta[1]);
    o.zum(yakinOlcek);
    o.takip = true;
    bitirOyuncu(spawnNokta);
    o.ciz();
  }

  function baslat() {
    if (aktif) temizle();
    ac(false);
    if (aktif) {
      try {
        sahneGuncelle(0);
        if (origRender && introKam) origRender(o.sahne, introKam);
        o.ciz();
      } catch {
        bitir(true);
      }
    }
  }

  function anCiz(sn) {
    const hedefSn = clamp(Number(sn) || 0, 0, TOPLAM);
    if (!aktif) ac(true);
    else duraklat = true;
    if (!aktif) return;
    try {
      t = hedefSn;
      sahneGuncelle(t);
      if (origRender && introKam) origRender(o.sahne, introKam);
      o.ciz();
    } catch {
      bitir(true);
    }
  }

  o.introBaslat = baslat;
  o.introAn = anCiz;

  return { oynatIlkMi, baslat, anCiz, aktifMi: () => aktif };
}
