// WebAudio ses sistemi: tamamı kodda üretilir, dış dosya ya da bilinen şarkı yok.
// İlk dokunuştan sonra başlar; sekme gizlenince ya da kapalıyken susar; sürekli uğultu yatağı yok.
import { motorKur, kapiSesi, carpmaSesi, kornaSesi } from './motorses.js';
const o = window.oyun;
const ANA_SES = 0.35;
const KAYIT_ANAHTAR = 'erasmusSes';
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

// Gece mekânları (122 BPM): her mekân ayrı ton, tını ve 3 ayrı 8 ölçülük bas çizgisi (32 ölçülük düzen)
const KULUP = {
  'El Cubano': {
    kok: 38, dalga: 'triangle', filtre: 440, akor: [0, 3, 7, 10], tiz: 1,
    basA: [0, null, null, 0, null, null, 7, null, 0, null, 3, null, null, 5, 7, null],
    basB: [0, null, 7, null, 12, null, 7, null, 3, null, 5, null, 7, null, 10, null],
    basC: [0, null, null, 7, null, 10, 12, null, 7, null, 5, null, 3, null, 0, null],
  },
  'Pub Biblioteka': {
    kok: 33, dalga: 'sine', filtre: 340, akor: [0, 3, 7, 10, 14], tiz: 0,
    basA: [0, null, null, null, 7, null, 10, null, 0, null, null, 3, 5, null, 7, null],
    basB: [0, null, 3, null, 7, null, null, 5, 3, null, 0, null, 10, null, 7, null],
    basC: [0, null, 7, null, 10, null, 7, 5, 3, null, 5, null, 7, null, 12, null],
  },
  'Prywatka': {
    kok: 41, dalga: 'sawtooth', filtre: 620, akor: [0, 3, 7, 12], tiz: 2,
    basA: [0, null, 12, null, 0, null, 12, null, 0, null, 10, null, 7, null, 12, null],
    basB: [0, 0, 12, null, 3, null, 15, null, 5, null, 17, null, 7, null, 12, 10],
    basC: [0, null, 12, 10, 0, null, 7, null, 8, null, 15, null, 10, null, 12, null],
  },
  "Lordi's": {
    kok: 36, dalga: 'sawtooth', filtre: 520, akor: [0, 3, 7, 10], tiz: 3,
    basA: [0, null, 0, 0, null, 7, null, 0, 0, null, 10, null, 7, null, 5, null],
    basB: [0, null, 12, null, 0, 7, null, 10, 0, null, 12, 10, 7, null, 3, null],
    basC: [0, 0, null, 7, 10, null, 7, 5, 0, null, 3, 5, 7, null, 12, null],
  },
};
const KULUP_VARSAYILAN = KULUP["Lordi's"];
// 32 ölçülük kök değişimi (her 8 ölçüde armonik ve ritmik bölüm değişir)
const KULUP_PROG = [
  [0, 0, 5, 5, 3, 3, 7, 5],
  [0, 0, 8, 8, 5, 5, 7, 10],
  [8, 8, 10, 10, 5, 5, 7, 7],
  [0, 3, 5, 7, 8, 5, 7, 0],
];

// Indeks (78 BPM): 32 ölçülük sakin akor yürüyüşü (her 8 ölçüde değişir)
const INDEKS_AKOR = [
  // Bölüm 0: Cm9 - Fm9 - Bb9 - Ebmaj7
  [[48, 55, 58, 62, 63], [53, 56, 60, 63, 67], [46, 53, 56, 60, 62], [51, 55, 58, 62, 65]],
  // Bölüm 1: Abmaj7 - G7 - Cm9 - F9
  [[44, 51, 55, 58, 60], [43, 50, 53, 59, 62], [48, 55, 58, 62, 63], [41, 48, 51, 57, 60]],
  // Bölüm 2 (Ara / davul düşmesi): Fm9 - Bb9 - Gm7 - Cm9
  [[41, 48, 51, 55, 56], [46, 53, 56, 60, 62], [43, 50, 53, 58, 62], [48, 55, 58, 62, 63]],
  // Bölüm 3 (Dönüş): Abmaj7 - Fm9 - Bb9 - Ebmaj7
  [[44, 51, 55, 58, 60], [41, 48, 51, 55, 56], [46, 53, 56, 60, 62], [51, 55, 58, 62, 65]],
];
// Sahneye çıkınca çalan özgün, sade pentatonik melodi (32 ölçülük döngüye uyumlu 4 kalıp)
const INDEKS_MELODI = [
  [67, null, 70, null, 72, null, null, 70, 67, null, 63, null, 65, null, null, null],
  [72, null, 75, null, 72, null, 70, null, 67, null, null, 65, 63, null, null, null],
  [null, null, 65, null, 67, null, 70, null, 72, null, 70, null, 67, null, null, null],
  [75, null, 72, null, 70, null, 67, null, 70, null, 67, null, 63, null, null, null],
];

let acik = true;
try { const k = localStorage.getItem(KAYIT_ANAHTAR); if (k === '0') acik = false; } catch { }

let ctx = null, ana = null, gurultu = null, dokundu = false, gizli = document.hidden;
let aktifKanal = null;
let sahneBitis = 0;

// Kalıcı sürekli kaynaklar (yalnız araba sürerken ya da yağmur yağarken çalışır)
let arabaSes = null, yagmurSes = null, yagmurAcik = false;
let sonAdimSay = null, sonAracTur = null, sonOdaAd = null, sonX = null, sonY = null, marsla = false;
let marketSayac = 0, kafeSayac = 0, raySayac = 0;
const tramBekleDurum = new WeakMap();

const sesBtn = document.querySelector('#sesBtn');
function dugmeYaz() {
  if (!sesBtn) return;
  sesBtn.classList.toggle('acik', acik);
  sesBtn.setAttribute('aria-pressed', String(acik));
  sesBtn.setAttribute('aria-label', acik ? 'Ses açık, kapatmak için dokun' : 'Ses kapalı, açmak için dokun');
}
dugmeYaz();

function hazirla() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
    ana = ctx.createGain();
    ana.gain.value = (acik && !gizli) ? ANA_SES : 0;
    ana.connect(ctx.destination);

    // Tek seferlik beyaz gürültü tamponu (hi-hat, trampet, adım, ray, yağmur paylaşır)
    const boy = Math.floor(ctx.sampleRate * 1.5);
    gurultu = ctx.createBuffer(1, boy, ctx.sampleRate);
    const d = gurultu.getChannelData(0);
    for (let i = 0; i < boy; i++) d[i] = Math.random() * 2 - 1;
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

function aktifMi() { return !!(ctx && dokundu && acik && !gizli); }

function durumGuncelle() {
  if (!ctx || !ana) return;
  const simdi = ctx.currentTime;
  ana.gain.cancelScheduledValues(simdi);
  ana.gain.setValueAtTime(ana.gain.value, simdi);
  if (acik && !gizli && dokundu) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
    ana.gain.linearRampToValueAtTime(ANA_SES, simdi + 0.12);
  } else {
    ana.gain.linearRampToValueAtTime(0, simdi + 0.08);
    if (aktifKanal) kanalSondur(aktifKanal, 0.12);
    aktifKanal = null;
    arabaKapat(0.08);
    yagmurAyarla(false, 0.08);
    setTimeout(() => {
      if (ctx && (!acik || gizli) && ctx.state === 'running') ctx.suspend().catch(() => { });
    }, 150);
  }
}

function ilkDokunus(e) {
  if (dokundu) return;
  if (sesBtn && (e.target === sesBtn || sesBtn.contains(e.target))) return;
  dokundu = true;
  if (acik) { hazirla(); durumGuncelle(); }
}
for (const ev of ['pointerdown', 'keydown', 'click']) addEventListener(ev, ilkDokunus, { passive: true, capture: true });

if (sesBtn) {
  sesBtn.onclick = () => {
    dokundu = true;
    acik = !acik;
    try { localStorage.setItem(KAYIT_ANAHTAR, acik ? '1' : '0'); } catch { }
    dugmeYaz();
    if (acik) hazirla();
    durumGuncelle();
    sesBtn.blur();
  };
}
document.addEventListener('visibilitychange', () => {
  gizli = document.hidden;
  durumGuncelle();
});

/* ---------- Temel sentez sesleri (kısa ömürlü, biter bitmez temizlenir) ---------- */
function kick(hedef, t, vol = 0.65, yumusak = false) {
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(yumusak ? 108 : 138, t);
  osc.frequency.exponentialRampToValueAtTime(yumusak ? 42 : 44, t + (yumusak ? 0.12 : 0.095));
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + (yumusak ? 0.24 : 0.28));
  osc.connect(g).connect(hedef);
  osc.start(t); osc.stop(t + 0.3);
}

function hihat(hedef, t, vol = 0.14, acikHat = false) {
  const src = ctx.createBufferSource(); src.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(acikHat ? 6400 : 7800, t);
  const g = ctx.createGain();
  const sure = acikHat ? 0.16 : 0.055;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
  src.connect(f).connect(g).connect(hedef);
  src.start(t, Math.random() * 0.8, sure + 0.02);
}

function alkis(hedef, t, vol = 0.18, firca = false) {
  const src = ctx.createBufferSource(); src.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(firca ? 1900 : 1450, t); f.Q.value = firca ? 1.1 : 1.5;
  const g = ctx.createGain();
  const sure = firca ? 0.09 : 0.13;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
  src.connect(f).connect(g).connect(hedef);
  src.start(t, Math.random() * 0.8, sure + 0.02);
}

function basNota(hedef, t, freq, sure, dalga, filtreHz, vol = 0.34) {
  const osc = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = dalga;
  osc.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(filtreHz * 1.4, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(120, filtreHz * 0.65), t + sure);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
  osc.connect(f).connect(g).connect(hedef);
  osc.start(t); osc.stop(t + sure + 0.03);
}

function akorCal(hedef, t, notalar, sure, vol = 0.085, filtreHz = 1200, dalga = 'triangle') {
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'lowpass'; f.frequency.setValueAtTime(filtreHz, t);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.035);
  g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
  f.connect(g).connect(hedef);
  for (const n of notalar) {
    const osc = ctx.createOscillator();
    osc.type = dalga;
    osc.frequency.setValueAtTime(midi(n), t);
    osc.connect(f);
    osc.start(t); osc.stop(t + sure + 0.04);
  }
}

function melodiNota(hedef, t, freq, sure, vol = 0.14) {
  const osc = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
  osc.connect(f).connect(g).connect(hedef);
  osc.start(t); osc.stop(t + sure + 0.04);
}

/* ---------- Müzik kanalı ve 0.5 sn geçiş söndürmesi ---------- */
function kanalKur(ad, tur, baslangicFreq, baslangicVol) {
  const simdi = ctx.currentTime;
  const filtre = ctx.createBiquadFilter();
  filtre.type = 'lowpass';
  filtre.Q.value = 0.7;
  filtre.frequency.setValueAtTime(baslangicFreq, simdi);
  const kazanc = ctx.createGain();
  kazanc.gain.setValueAtTime(0.0001, simdi);
  kazanc.gain.linearRampToValueAtTime(baslangicVol, simdi + 0.35);
  filtre.connect(kazanc).connect(ana);

  const bpm = tur === 'indeks' ? 78 : 122;
  return {
    ad, tur, filtre, kazanc,
    aktif: true,
    adimSure: 60 / bpm / 4,
    sonrakiT: simdi + 0.04,
    adim: 0,
  };
}

function kanalSondur(k, sure = 0.5) {
  if (!k || !k.aktif) return;
  k.aktif = false;
  const simdi = ctx.currentTime;
  k.kazanc.gain.cancelScheduledValues(simdi);
  k.kazanc.gain.setValueAtTime(k.kazanc.gain.value, simdi);
  k.kazanc.gain.linearRampToValueAtTime(0, simdi + sure);
  setTimeout(() => {
    try { k.filtre.disconnect(); k.kazanc.disconnect(); } catch { }
  }, Math.round(sure * 1000) + 120);
}

function kulupAdimi(k, t, adim) {
  const cfg = KULUP[k.ad] || KULUP_VARSAYILAN;
  const olcu = (adim >> 4) % 32;
  const bolum = olcu >> 3;          // 0..3: her 8 ölçüde değişim
  const olcuIc = olcu & 7;
  const s = adim & 15;
  const kayma = KULUP_PROG[bolum][olcuIc];
  const bus = k.filtre;

  // 1. Kick (dört vuruş; 3. bölümde 4 ölçü düşer, sonra yarı zamanlı döner)
  if (bolum === 0 || bolum === 1 || bolum === 3) {
    if (s % 4 === 0) kick(bus, t, bolum === 3 ? 0.68 : 0.60);
    if (olcuIc === 7 && s === 14) kick(bus, t, 0.36);
  } else if (bolum === 2) {
    if (olcuIc >= 4 && olcuIc < 7 && (s === 0 || s === 8)) kick(bus, t, 0.42, true);
    if (olcuIc === 7 && (s === 0 || s === 4 || s === 8)) kick(bus, t, 0.38, true);
  }

  // 2. Off-beat hi-hat (bölüme göre açık/hayalet varyasyon)
  if (s % 4 === 2) {
    const acikHat = (bolum === 1 || bolum === 3) && (s === 6 || s === 14) && (olcu & 1) === 1;
    hihat(bus, t, bolum === 2 ? 0.09 : acikHat ? 0.16 : 0.12, acikHat);
  } else if ((bolum === 1 || bolum === 3) && (s === 7 || s === 15)) {
    hihat(bus, t, 0.055, false);
  }

  // 3. Clap / rim (2. ve 4. bölümde, 3. bölüm son ölçüde yükseliş)
  if ((bolum === 1 || bolum === 3) && (s === 4 || s === 12)) {
    alkis(bus, t, cfg.tiz === 2 ? 0.17 : 0.12, cfg.tiz === 0);
  } else if (bolum === 2 && olcuIc === 7 && (s === 4 || s === 8 || s === 10 || s === 12 || s === 14 || s === 15)) {
    alkis(bus, t, 0.07 + s * 0.008, false);
  }

  // 4. Bas çizgisi (her 8 ölçüde değişen kalıp + 32 ölçülük kök yürüyüşü)
  if (bolum === 2 && olcuIc < 4) {
    if (s === 0 || s === 10) basNota(bus, t, midi(cfg.kok + kayma), k.adimSure * 3.2, 'sine', 260, 0.30);
  } else {
    const dizi = bolum === 0 ? cfg.basA : bolum === 1 ? cfg.basB : bolum === 2 ? cfg.basA : cfg.basC;
    const ofset = dizi[s];
    if (ofset !== null) {
      basNota(bus, t, midi(cfg.kok + kayma + ofset), k.adimSure * 1.75, cfg.dalga, cfg.filtre, 0.32);
    }
  }

  // 5. Mekâna özgü yumuşak akor dokunuşu (kısa döngüyü kırar)
  if (bolum === 2 && s === 0 && (olcu & 1) === 0) {
    akorCal(bus, t, cfg.akor.map(n => cfg.kok + 24 + kayma + n), k.adimSure * 14, 0.065, 950, 'triangle');
  } else if (bolum === 1 && s === 6 && (olcu & 1) === 0) {
    akorCal(bus, t, cfg.akor.map(n => cfg.kok + 24 + kayma + n), k.adimSure * 3.5, 0.055, 1100, 'triangle');
  } else if (bolum === 3 && olcuIc >= 4 && (s === 2 || s === 10)) {
    akorCal(bus, t, cfg.akor.map(n => cfg.kok + 24 + kayma + n), k.adimSure * 2.4, 0.05, 1300, 'sine');
  }
}

function indeksAdimi(k, t, adim) {
  const olcu = (adim >> 4) % 32;
  const bolum = olcu >> 3;          // 0..3: her 8 ölçüde değişim
  const olcuIc = olcu & 7;
  const s = adim & 15;
  const akor = INDEKS_AKOR[bolum][olcuIc >> 1];
  const bus = k.filtre;

  // Yumuşak akor (elektrik piyano tınısı)
  if (s === 0) akorCal(bus, t, akor, k.adimSure * 13, 0.085, 1150, 'triangle');
  else if (s === 10 && (olcu & 1) === 1) akorCal(bus, t, akor.slice(1), k.adimSure * 4.5, 0.05, 950, 'sine');

  // Yumuşak bas
  if (s === 0 || (bolum !== 2 && s === 10)) {
    basNota(bus, t, midi(akor[0] - 12), k.adimSure * (s === 0 ? 5.5 : 3.0), 'sine', 280, 0.25);
  }

  // Hafif davul (3. bölümde ilk 4 ölçüde davul düşer)
  const davulVar = !(bolum === 2 && olcuIc < 4);
  if (davulVar) {
    if (s === 0 || (olcu & 1 ? s === 6 : s === 10)) kick(bus, t, 0.34, true);
    if (s === 4 || s === 12) alkis(bus, t, 0.075, true);
    if (s % 2 === 0) hihat(bus, t, (s % 4 === 2 ? 0.055 : 0.032), false);
  }

  // Sahneye çıkınca basit, özgün karaoke melodisi eklenir
  if (t < sahneBitis) {
    const mNota = INDEKS_MELODI[(olcu >> 1) % INDEKS_MELODI.length][s];
    if (mNota !== null) melodiNota(bus, t, midi(mNota), k.adimSure * 2.2, 0.13);
  }
}

function muzikPlanla() {
  if (!aktifKanal || !aktifKanal.aktif || !aktifMi()) return;
  const ufuk = ctx.currentTime + 0.14;
  let guven = 8;
  while (aktifKanal.sonrakiT < ufuk && guven-- > 0) {
    if (aktifKanal.tur === 'indeks') indeksAdimi(aktifKanal, aktifKanal.sonrakiT, aktifKanal.adim);
    else kulupAdimi(aktifKanal, aktifKanal.sonrakiT, aktifKanal.adim);
    aktifKanal.sonrakiT += aktifKanal.adimSure;
    aktifKanal.adim++;
  }
  if (aktifKanal.sonrakiT < ctx.currentTime - 0.25) aktifKanal.sonrakiT = ctx.currentTime + 0.03;
}

/* ---------- Tekil efekt sesleri ---------- */
function marketKapiZili() {
  if (!aktifMi()) return;
  const t = ctx.currentTime;
  for (const [f, gec] of [[659.25, 0], [523.25, 0.14]]) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + gec);
    g.gain.setValueAtTime(0.0008, t + gec);
    g.gain.linearRampToValueAtTime(0.18, t + gec + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.48);
    osc.connect(g).connect(ana);
    osc.start(t + gec); osc.stop(t + gec + 0.52);
  }
}

function kasaBip() {
  if (!aktifMi()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine'; osc.frequency.setValueAtTime(2180, t);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(0.11, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
  osc.connect(g).connect(ana);
  osc.start(t); osc.stop(t + 0.085);
}

function biletBip() {
  if (!aktifMi()) return;
  const t = ctx.currentTime;
  for (const [f, gec, sure] of [[1560, 0, 0.075], [2080, 0.09, 0.11]]) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + gec);
    g.gain.setValueAtTime(0.0008, t + gec);
    g.gain.linearRampToValueAtTime(0.15, t + gec + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + gec + sure);
    osc.connect(g).connect(ana);
    osc.start(t + gec); osc.stop(t + gec + sure + 0.02);
  }
}

// Kafe ortamı: seyrek fincan tabağı ya da kaşık tıkırtısı (uğultu ve müzik yok)
function kafeSesi() {
  if (!aktifMi()) return;
  const t = ctx.currentTime, kasik = Math.random() < 0.55;
  const kay = 0.93 + Math.random() * 0.14;
  if (kasik) {
    const vurus = Math.random() < 0.45 ? [0, 0.14] : [0];
    for (const gec of vurus) {
      for (const [f, oran] of [[2620 * kay, 1], [4210 * kay, 0.42], [6080 * kay, 0.16]]) {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + gec);
        g.gain.setValueAtTime(0.0005, t + gec);
        g.gain.linearRampToValueAtTime(0.036 * oran, t + gec + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0005, t + gec + 0.17);
        osc.connect(g).connect(ana);
        osc.start(t + gec); osc.stop(t + gec + 0.19);
      }
    }
  } else {
    for (const [f, oran] of [[1460 * kay, 1], [2890 * kay, 0.35]]) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.042 * oran, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.10);
      osc.connect(g).connect(ana);
      osc.start(t); osc.stop(t + 0.12);
    }
    const src = ctx.createBufferSource(); src.buffer = gurultu;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(1850 * kay, t); fl.Q.value = 2.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.032, t);
    ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.028);
    src.connect(fl).connect(ng).connect(ana);
    src.start(t, Math.random() * 0.8, 0.04);
  }
}

function tramvayCan(yakinlik) {
  if (!aktifMi() || yakinlik <= 0.02) return;
  const t = ctx.currentTime;
  for (const gec of [0, 0.16]) {
    for (const [f, oran] of [[1180, 1], [2420, 0.45], [3560, 0.2]]) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + gec);
      g.gain.setValueAtTime(0.0008, t + gec);
      g.gain.linearRampToValueAtTime(0.13 * yakinlik * oran, t + gec + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.38);
      osc.connect(g).connect(ana);
      osc.start(t + gec); osc.stop(t + gec + 0.42);
    }
  }
}

function rayTikirtisi(yakinlik) {
  if (!aktifMi() || yakinlik <= 0.02) return;
  const t = ctx.currentTime;
  for (const gec of [0, 0.115]) {
    const src = ctx.createBufferSource(); src.buffer = gurultu;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(620 + Math.random() * 140, t + gec); f.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16 * yakinlik, t + gec);
    g.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.055);
    src.connect(f).connect(g).connect(ana);
    src.start(t + gec, Math.random() * 0.7, 0.07);

    const osc = ctx.createOscillator(), og = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(110, t + gec);
    osc.frequency.exponentialRampToValueAtTime(52, t + gec + 0.045);
    og.gain.setValueAtTime(0.11 * yakinlik, t + gec);
    og.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.055);
    osc.connect(og).connect(ana);
    osc.start(t + gec); osc.stop(t + gec + 0.065);
  }
}

function adimSesi(icerde, kosuyor) {
  if (!aktifMi()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = gurultu;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime((icerde ? 340 : 620) + Math.random() * 140, t);
  f.Q.value = icerde ? 1.4 : 1.0;
  const g = ctx.createGain();
  g.gain.setValueAtTime(kosuyor ? 0.14 : 0.095, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.052);
  src.connect(f).connect(g).connect(ana);
  src.start(t, Math.random() * 0.8, 0.065);
}

function bisikletZili() {
  if (!aktifMi()) return;
  const t = ctx.currentTime;
  for (const gec of [0, 0.13]) {
    for (const [f, oran] of [[2820, 1], [5680, 0.35]]) {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(f, t + gec);
      g.gain.setValueAtTime(0.0008, t + gec);
      g.gain.linearRampToValueAtTime(0.14 * oran, t + gec + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.30);
      osc.connect(g).connect(ana);
      osc.start(t + gec); osc.stop(t + gec + 0.34);
    }
  }
}

/* ---------- Araba motoru: devir ve vites oyundan gelir (yalnız arabadayken var) ---------- */
function arabaGuncelle(ben, mars) {
  if (!aktifMi()) { arabaKapat(); return; }
  const tip = ben.arac.tip;
  if (arabaSes && arabaSes.tip !== tip) arabaKapat();
  if (!arabaSes) { arabaSes = motorKur(ctx, ana, gurultu, tip, mars); arabaSes.tip = tip; if (mars) kapiSesi(ctx, ana, gurultu, ctx.currentTime); }
  arabaSes.kare({ devir: ben.devir, gaz: ben.gaz, hiz: ben.hiz, vites: ben.vites, vt: ben.vt, fren: ben.fren, icinde: !!o.goz?.etkin });
  if (ben.carpma > 1.5 && ctx.currentTime - sonCarpma > .35) { sonCarpma = ctx.currentTime; carpmaSesi(ctx, ana, gurultu, sonCarpma, ben.carpma); }
}
let sonCarpma = 0;
function arabaKapat(sure = 0.2, sondur = false) {
  const s = arabaSes; arabaSes = null;
  if (s && ctx) s.kapat(sure, sondur);
}

/* ---------- Yağmur varken hafif yağmur (yalnız dışarıda yağmur varken) ---------- */
function yagmurAyarla(istenen, sure = 0.45) {
  if (istenen === yagmurAcik && (!istenen || yagmurSes)) return;
  yagmurAcik = istenen;
  if (!ctx) return;
  const t = ctx.currentTime;
  if (istenen && aktifMi()) {
    if (!yagmurSes) {
      const src = ctx.createBufferSource(); src.buffer = gurultu; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 0.55;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3100;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      src.connect(bp).connect(lp).connect(g).connect(ana);
      src.start(t);
      yagmurSes = { src, g };
    }
    yagmurSes.g.gain.cancelScheduledValues(t);
    yagmurSes.g.gain.setValueAtTime(yagmurSes.g.gain.value, t);
    yagmurSes.g.gain.linearRampToValueAtTime(0.095, t + sure);
  } else if (yagmurSes) {
    const s = yagmurSes; yagmurSes = null;
    s.g.gain.cancelScheduledValues(t);
    s.g.gain.setValueAtTime(s.g.gain.value, t);
    s.g.gain.linearRampToValueAtTime(0, t + sure);
    try { s.src.stop(t + sure + 0.04); } catch { }
  }
}

/* ---------- Her kare güncellemesi (oyuncu.js çağırır) ---------- */
const geceYerler = () => [...(o.yerler?.values() || [])].filter(y => y.tur === 'gece');
let geceListe = null;

function kare(dt) {
  const ben = o.ben;
  if (!ben) return;
  if (!aktifMi()) {
    sonX = ben.x; sonY = ben.y;
    return;
  }
  if (!geceListe && o.yerler) geceListe = geceYerler();

  const simdi = ctx.currentTime;
  const oda = ben.oda;
  const odaAd = oda?.y.ad || null;

  // Mekân giriş olayı (market kapı zili, kafe başlangıç sayacı)
  if (odaAd !== sonOdaAd) {
    if (oda?.y.tur === 'market') {
      marketKapiZili();
      marketSayac = 2.8 + Math.random() * 3.5;
    } else if (oda?.y.tur === 'kafe') {
      kafeSayac = 1.6 + Math.random() * 2.4;
    }
    if (odaAd !== 'Indeks') sahneBitis = 0;
    sonOdaAd = odaAd;
  }

  // 1 & 2. Gece mekânı ve Indeks müziği (dışarıda 30 m'den boğuk, içeride açık; geçişte 0.5 sn sönme)
  let hedefAd = null, hedefTur = null, hedefFreq = 14000, hedefVol = 0.85;
  if (oda?.y.tur === 'gece') {
    hedefAd = oda.y.ad;
    hedefTur = oda.y.ad === 'Indeks' ? 'indeks' : 'kulup';
    hedefFreq = 14500;
    hedefVol = 0.88;
  } else if (!oda && geceListe) {
    let enYakin = null, enD = 30;
    for (const y of geceListe) {
      const d = Math.min(
        Math.hypot(y.kapi[0] - ben.x, y.kapi[1] - ben.y),
        Math.hypot(y.p[0] - ben.x, y.p[1] - ben.y),
      );
      if (d < enD) { enD = d; enYakin = y; }
    }
    if (enYakin) {
      hedefAd = enYakin.ad;
      hedefTur = enYakin.ad === 'Indeks' ? 'indeks' : 'kulup';
      const ykn = 1 - enD / 30;
      hedefFreq = 210 + ykn * 290;        // Dışarıda alçak geçiren filtreyle boğuk
      hedefVol = Math.pow(ykn, 1.45) * 0.55;
    }
  }

  if (hedefAd !== (aktifKanal?.ad || null)) {
    if (aktifKanal) kanalSondur(aktifKanal, 0.5);
    aktifKanal = hedefAd ? kanalKur(hedefAd, hedefTur, hedefFreq, hedefVol) : null;
  } else if (aktifKanal) {
    aktifKanal.filtre.frequency.setTargetAtTime(hedefFreq, simdi, 0.12);
    aktifKanal.kazanc.gain.setTargetAtTime(hedefVol, simdi, 0.12);
  }
  muzikPlanla();

  // 3. Market: seyrek kasa bip'i; kafe: seyrek fincan/kaşık tıkırtısı
  if (oda?.y.tur === 'market') {
    marketSayac -= dt;
    if (marketSayac <= 0) {
      kasaBip();
      marketSayac = 4.2 + Math.random() * 4.8;
    }
  } else if (oda?.y.tur === 'kafe') {
    kafeSayac -= dt;
    if (kafeSayac <= 0) {
      kafeSesi();
      kafeSayac = 3.6 + Math.random() * 5.2;
    }
  }

  // 4. Tramvay: yaklaşınca ray tıkırtısı, durakta çan
  if (!oda && o.tramlar) {
    let enD = 45, hareketliYakin = 0;
    for (const t of o.tramlar) {
      const d = ben.tram === t ? 0 : Math.hypot(t.x - ben.x, t.y - ben.y);
      const duruyor = t.bekle > 0;
      const onceDur = tramBekleDurum.get(t);
      if (d < 45 && duruyor && onceDur === false) {
        tramvayCan(Math.pow(1 - d / 45, 1.2));
      }
      tramBekleDurum.set(t, duruyor);
      if (!duruyor && d < enD) {
        enD = d;
        hareketliYakin = Math.pow(1 - d / 45, 1.35);
      }
    }
    if (hareketliYakin > 0.03) {
      raySayac -= dt;
      if (raySayac <= 0) {
        rayTikirtisi(hareketliYakin);
        raySayac = 0.68;
      }
    } else {
      raySayac = Math.min(raySayac, 0.15);
    }
  }

  // 5. Adım, bisiklet zili, araba motoru (hıza bağlı)
  const aracTur = oda ? null : (ben.arac?.tur || null);
  if (aracTur !== sonAracTur) {
    if (aracTur === 'bisiklet') bisikletZili();
    if (sonAracTur === 'araba' && aracTur !== 'araba') { arabaKapat(.2, true); if (aktifMi() && !oda) kapiSesi(ctx, ana, gurultu, ctx.currentTime + .1); }
    marsla = aracTur === 'araba';
    sonAracTur = aracTur;
  }

  const anlikHiz = (sonX !== null && dt > 0.001) ? Math.hypot(ben.x - sonX, ben.y - sonY) / dt : 0;
  sonX = ben.x; sonY = ben.y;

  if (aracTur === 'araba') {
    arabaGuncelle(ben, marsla); marsla = false;
  } else {
    if (arabaSes) arabaKapat();
  }

  if (!aracTur && !ben.tram && !(ben.dans > 0)) {
    const adimSay = Math.floor(ben.faz / Math.PI);
    if (sonAdimSay !== null && adimSay !== sonAdimSay && anlikHiz > 0.5) {
      adimSesi(!!oda, anlikHiz > 11);
    }
    sonAdimSay = adimSay;
  } else {
    sonAdimSay = Math.floor(ben.faz / Math.PI);
  }

  // 6. Yağmur varken hafif yağmur (dışarıda)
  yagmurAyarla(!!(o.ortam.yagmur && !o.ortam.icerde));
}

// Boşluk ya da B: bisiklette zil, arabada korna
addEventListener('keydown', e => {
  if ((e.code === 'Space' || e.code === 'KeyB') && !e.repeat && o.ben?.arac?.tur === 'bisiklet' && !o.ben.oda && e.target.tagName !== 'INPUT') {
    bisikletZili();
  }
  if ((e.code === 'Space' || e.code === 'KeyB') && !e.repeat && o.ben?.arac?.tur === 'araba' && e.target.tagName !== 'INPUT' && aktifMi()) kornaSesi(ctx, ana, ctx.currentTime, o.ben.arac.tip);
});

/* ---------- Intro tekil sesleri (döngü ya da sürekli uğultu yok, ses anahtarına uyar) ---------- */
function introHazir() {
  if (!acik || gizli) return false;
  if (dokundu && !ctx) { hazirla(); durumGuncelle(); }
  return aktifMi();
}
function introDur() {
  if (aktifKanal) { kanalSondur(aktifKanal, 0.15); aktifKanal = null; }
  arabaKapat(0.12);
  yagmurAyarla(false, 0.12);
}
function introRay(siddet = 0.7) { if (introHazir()) rayTikirtisi(siddet); }
function introAdim() { if (introHazir()) adimSesi(true, false); }
function introFren() {
  if (!introHazir()) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3.2;
  f.frequency.setValueAtTime(1650, t); f.frequency.exponentialRampToValueAtTime(520, t + 0.85);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0008, t); g.gain.linearRampToValueAtTime(0.11, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.88);
  src.connect(f).connect(g).connect(ana);
  src.start(t, Math.random() * 0.4, 0.92);
}
function introSinyal() {
  if (!introHazir()) return;
  const t = ctx.currentTime;
  for (const [hz, gec] of [[587.33, 0], [880, 0.18]]) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(hz, t + gec);
    g.gain.setValueAtTime(0.0008, t + gec); g.gain.linearRampToValueAtTime(0.16, t + gec + 0.014); g.gain.exponentialRampToValueAtTime(0.0008, t + gec + 0.46);
    osc.connect(g).connect(ana);
    osc.start(t + gec); osc.stop(t + gec + 0.5);
  }
}
function introAkor() {
  if (!introHazir()) return;
  const t = ctx.currentTime;
  akorCal(ana, t, [60, 67, 74, 76], 1.75, 0.13, 1900, 'triangle');
}

o.ses = {
  kare,
  kasaBip,
  biletBip,
  bisikletZili,
  // Yolu kapatılan arabanın kornası, uzaklığa göre kısılır
  korna(tip, uzak) { if (!aktifMi()) return; const g = ctx.createGain(); g.gain.value = .5 * Math.max(0, 1 - uzak / 40); g.connect(ana); kornaSesi(ctx, g, ctx.currentTime, tip); setTimeout(() => g.disconnect(), 2000); },
  introDur, introRay, introFren, introSinyal, introAdim, introAkor,
  sahneBasla(sure = 18) { if (ctx) sahneBitis = ctx.currentTime + sure; },
  get acik() { return acik; },
  ayarla(v) {
    acik = !!v;
    try { localStorage.setItem(KAYIT_ANAHTAR, acik ? '1' : '0'); } catch { }
    dugmeYaz();
    if (acik && dokundu) hazirla();
    durumGuncelle();
  },
};
