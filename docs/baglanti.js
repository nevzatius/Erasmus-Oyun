// Çevrimiçi oda bağlantısı (Firebase Realtime Database). Yalnız odaya girilince yüklenir.
// Bu ayar gizli değildir; erişimi veritabani-kurallari.json sınırlar.
export const AYAR = {
  apiKey: 'AIzaSyAryILCiEDzn6Bpiux_omk36RXPR6oSjvo',
  authDomain: 'erasmus-oyun.firebaseapp.com',
  databaseURL: 'https://erasmus-oyun-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'erasmus-oyun',
  storageBucket: 'erasmus-oyun.firebasestorage.app',
  messagingSenderId: '778370815417',
  appId: '1:778370815417:web:7a41e9cbbc06ec66b95268'
};
export const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const AZAMI = 8, NABIZ = 20000, ESKI = 90000;   // kişi; hareketsizken yazma aralığı; bağlantısı kopmuş sayılma süresi
const SAAT = 3600000, GUN = 24;

let hazir;
function kur() {
  return hazir ??= (async () => {
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(SDK + m + '.js')));
    const app = A.initializeApp(AYAR);
    // Kimlik tarayıcıda kalır; yasak, sayfayı yenileyince kalkmasın
    const auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] });
    await auth.authStateReady();
    const uid = (auth.currentUser || (await U.signInAnonymously(auth)).user).uid;
    return { D, db: D.getDatabase(app), uid };
  })().catch(e => { hazir = null; throw e; });
}
const sureli = (s, ms = 12000) => Promise.race([s, new Promise((_, r) => setTimeout(() => r(new Error('zaman aşımı')), ms))]);

const hata = kullanici => Object.assign(new Error(kullanici), { kullanici });
// Aynı kimlik iki sekmede birden oynamasın. Boşsa bırakma işlevi, doluysa null döner
const kilitAl = () => !navigator.locks ? Promise.resolve(() => {}) : new Promise(al => navigator.locks.request('erasmus-oda', { ifAvailable: true }, k => {
  if (!k) return al(null);
  return new Promise(birak => al(birak));
}));
async function yasak(D, db, uid) {
  const v = (await sureli(D.get(D.ref(db, 'yasaklar/' + uid))).catch(() => null))?.val();
  if (!v || v.bitis < Date.now()) return '';
  return 'Yönetici çevrimiçi odalara girişini ' + (v.bitis > 4e12 ? 'süresiz' : new Date(v.bitis).toLocaleString('tr') + ' tarihine kadar') + ' kapattı.' + (v.neden ? ' Neden: ' + v.neden : '');
}
// 24 saati dolan sohbet gruplarını okumadan siler (kural yalnız eskiye izin verir)
function eskiSil(D, db, simdi) {
  const h = Math.floor(simdi / SAAT), f = {};
  for (let i = GUN + 1; i <= GUN * 14; i++) f[h - i] = null;
  D.update(D.ref(db, 'mesajlar'), f).catch(() => {});
}

// durum(): o anki kayıt. degisti(liste): odadaki öbür oyuncular. geldi(mesaj): bana gelen mesaj. baglandi(acik): bağlantı gidip gelince. koptu(neden): oda erişimi kesilince
export async function odayaGir(secenek) {
  const birak = await kilitAl();
  if (!birak) throw hata('Başka bir sekmede zaten bir odadasın.');
  try { return await gir(secenek, birak); } catch (e) { birak(); throw e; }
}
async function gir({ kod, yeni, durum, degisti, geldi, baglandi, koptu }, kilitBirak) {
  const { D, db, uid } = await sureli(kur()), engel = await yasak(D, db, uid);
  if (engel) throw hata(engel);
  const oda = D.ref(db, 'odalar/' + kod.toLowerCase()), benim = D.child(oda, uid), kutum = D.ref(db, 'kutu/' + uid), birak = [];
  let fark = 0, uyeler = {}, son = {}, sonYazma = 0, kapali = false, acik = false, yazildi = false;
  const canli = () => Object.entries(uyeler).filter(([k, v]) => k !== uid && Date.now() + fark - v.t < ESKI).map(([id, v]) => ({ ...v, id }));

  birak.push(D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { fark = s.val() || 0; }));
  try {
    uyeler = (await sureli(D.get(oda))).val() || {};
    if (!yeni && !canli().length) throw hata('Oda bulunamadı. Kodu kontrol et.');
    if (canli().length >= AZAMI) throw hata('Oda dolu.');
    await sureli(D.onDisconnect(benim).remove());
    son = durum();
    await sureli(D.set(benim, { ...son, t: D.serverTimestamp() }));
    sonYazma = Date.now();
  } catch (e) { birak.forEach(f => f()); D.remove(benim).catch(() => {}); throw e; }

  eskiSil(D, db, Date.now() + fark);
  D.onDisconnect(kutum).remove().catch(() => {});
  await D.remove(kutum).catch(() => {});   // önceki oturumdan kalan
  birak.push(D.onChildAdded(kutum, s => { const v = s.val(); D.remove(s.ref).catch(() => {}); if (v.oda === oda.key) geldi(v); }, () => {}));
  const cikarildi = async () => {
    if (kapali) return;
    bitir();
    koptu(await yasak(D, db, uid) || 'Yönetici seni odadan çıkardı ya da odayı kapattı.');
  };
  birak.push(D.onValue(oda, s => {
    uyeler = s.val() || {};
    if (yazildi && acik && !uyeler[uid]) return cikarildi();
    degisti(canli());
  }, cikarildi));
  birak.push(D.onValue(D.ref(db, '.info/connected'), async s => {
    const once = acik; acik = s.val() === true;
    if (once !== acik) baglandi(acik);
    if (!acik) yazildi = false;
    if (!acik || kapali) return;
    // Kopunca sunucu kaydı siler; geri gelince baştan yazılır
    D.onDisconnect(kutum).remove().catch(() => {});
    await D.onDisconnect(benim).remove().catch(() => {});
    if (!kapali) { son = durum(); await D.set(benim, { ...son, t: D.serverTimestamp() }).then(() => { yazildi = acik; }, () => {}); }
  }));
  const saat = setInterval(() => {
    if (!acik || !yazildi) return;
    const d = durum(), f = {};
    for (const k in d) if (d[k] !== son[k]) f[k] = d[k];
    if (!Object.keys(f).length && Date.now() - sonYazma < NABIZ) return;
    son = d; sonYazma = Date.now();
    D.update(benim, { ...f, t: D.serverTimestamp() }).catch(() => {});
  }, 200);
  const tazele = setInterval(() => degisti(canli()), 5000);   // sessizce kaybolanları ayıkla

  function bitir() {
    kapali = true;
    clearInterval(saat); clearInterval(tazele); birak.forEach(f => f()); kilitBirak();
    D.onDisconnect(benim).cancel().catch(() => {});
  }
  return {
    // Mesaj yalnız alıcıların kutusuna gider: özel ve yakın sohbeti öbür oyuncular alamaz. 24 saatlik kopyayı yalnız yönetici okur.
    // kanal: herkes | yakin | ozel. alicilar: [{ id, ad }]
    mesaj(m, kanal, alicilar) {
      const t = D.serverTimestamp(), s = String(Math.floor((Date.now() + fark) / SAAT)), h = 'mesajlar/' + s, id = D.push(D.ref(db, h)).key;
      const f = { [h + '/son']: t, [h + '/m/' + id]: { uid, ad: son.ad, oda: oda.key, m, k: kanal, al: kanal === 'herkes' ? '' : alicilar.map(a => a.ad).join(', ').slice(0, 200), t } };
      for (const a of alicilar) f['kutu/' + a.id + '/' + id] = { uid, ad: son.ad, oda: oda.key, m, k: kanal, s, t };
      return sureli(D.update(D.ref(db), f));
    },
    ayril() {
      if (kapali) return;
      bitir(); D.remove(benim).catch(() => {}); D.remove(kutum).catch(() => {});
    }
  };
}
