// Yönetim paneli. Yetkiyi bu sayfa değil veritabanı kuralları verir: yoneticiler/<uid> = true olmayan hiçbir şey okuyamaz.
import { AYAR, SDK } from './baglanti.js';
const $ = id => document.getElementById(id), GUN = 86400000, SURESIZ = 4102444800000;
const el = (ad, metin, sinif) => Object.assign(document.createElement(ad), { textContent: metin ?? '', className: sinif ?? '' });
const dugme = (metin, is, sinif) => { const b = el('button', metin, sinif); b.onclick = is; return b; };
const saat = t => new Date(t).toLocaleString('tr', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

// v: { odalar, mesajlar, yasaklar } veritabanındaki hâliyle. is: { cikar, yasakla, kapat, kaldir }
export function ciz(v, is) {
  const odalar = Object.entries(v.odalar || {}), simdi = Date.now();
  const kisiSayisi = odalar.reduce((n, [, u]) => n + Object.keys(u).length, 0);
  $('ozet').textContent = odalar.length + ' oda · ' + kisiSayisi + ' oyuncu';
  $('odalar').replaceChildren(...odalar.map(([kod, uyeler]) => {
    const k = el('div', '', 'oda'), bas = el('div');
    bas.append(el('b', kod.toUpperCase()), dugme('Odayı kapat', () => is.kapat(kod), 'kir')); k.append(bas);
    for (const [uid, u] of Object.entries(uyeler)) {
      const s = el('div', '', 'kisi'), ad = el('span', u.ad + ' ');
      ad.append(el('small', (u.yer || 'Şehir') + (u.arac ? ' · ' + u.arac : '') + (simdi - u.t > 90000 ? ' · bağlantısı kopuk' : '')));
      s.append(ad, dugme('Çıkar', () => is.cikar(kod, uid)), dugme('Yasakla', () => is.yasakla(uid, u.ad), 'kir')); k.append(s);
    }
    return k;
  }));
  if (!odalar.length) $('odalar').append(el('p', 'Şu an açık oda yok.', 'bos'));

  const hepsi = Object.values(v.mesajlar || {}).flatMap(s => Object.values(s.m || {})).filter(m => m.t > simdi - GUN).sort((a, b) => b.t - a.t);
  const secili = $('odaSuz').value, kodlar = [...new Set(hepsi.map(m => m.oda))];
  $('odaSuz').replaceChildren(new Option('Tüm odalar', ''), ...kodlar.map(k => new Option(k.toUpperCase(), k)));
  $('odaSuz').value = kodlar.includes(secili) ? secili : '';
  const ara = $('ara').value.trim().toLocaleLowerCase('tr'), oda = $('odaSuz').value;
  const gorunen = hepsi.filter(m => (!oda || m.oda === oda) && (!ara || (m.ad + ' ' + m.m).toLocaleLowerCase('tr').includes(ara)));
  $('mesajlar').replaceChildren(...gorunen.map(m => {
    const s = el('div', '', 'm'), p = el('p'); const kan = m.k === 'ozel' ? 'Özel → ' + m.al : m.k === 'yakin' ? 'Yakın → ' + m.al : '';
    p.append(el('b', m.ad + ': '), m.m); if (kan) p.append(el('br'), el('small', kan));
    s.append(el('small', saat(m.t) + ' · ' + m.oda.toUpperCase()), p, dugme('Yasakla', () => is.yasakla(m.uid, m.ad), 'kir'));
    return s;
  }));
  if (!gorunen.length) $('mesajlar').append(el('p', hepsi.length ? 'Aramana uyan mesaj yok.' : 'Son 24 saatte mesaj yok.', 'bos'));

  const yasaklar = Object.entries(v.yasaklar || {}).filter(([, y]) => y.bitis > simdi);
  $('yasaklar').replaceChildren(...yasaklar.map(([uid, y]) => {
    const s = el('div', '', 'yasak'), a = el('span', (y.ad || 'Adsız') + ' ');
    a.append(el('small', (y.bitis >= SURESIZ ? 'süresiz' : saat(y.bitis) + ' tarihine kadar') + (y.neden ? ' · ' + y.neden : '')));
    s.append(a, dugme('Kaldır', () => is.kaldir(uid))); return s;
  }));
  if (!yasaklar.length) $('yasaklar').append(el('p', 'Yasaklı oyuncu yok.', 'bos'));
}

function yasakSor(ad) {
  const d = $('yasakla'); $('yasakAd').textContent = ad + ' yasaklansın mı?'; d.returnValue = ''; d.showModal();
  return new Promise(r => { d.onclose = () => r(d.returnValue === 'evet' && { gun: +$('yasakSure').value, neden: $('yasakNeden').value.trim() }); });
}

export async function baslat() {
  const goster = m => { $('panel').hidden = true; $('giris').hidden = false; $('girisMetin').replaceChildren(...[m].flat()); };
  try {
    const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(SDK + m + '.js')));
    const app = A.initializeApp(AYAR, 'yonetim');   // ayrı ad: oyundaki anonim kimlikle karışmasın
    const auth = U.getAuth(app), db = D.getDatabase(app), kok = D.ref(db);
    let birak = [];
    $('girisBtn').onclick = () => U.signInWithPopup(auth, new U.GoogleAuthProvider()).catch(e => goster('Giriş yapılamadı: ' + e.code));
    $('cikis').onclick = () => U.signOut(auth);
    U.onAuthStateChanged(auth, async k => {
      birak.forEach(f => f()); birak = [];
      $('girisBtn').hidden = !!k; $('cikis').hidden = !k; $('ozet').textContent = '';
      if (!k) return goster('Yalnız oyunun yöneticisi girebilir.');
      const yetki = await D.get(D.ref(db, 'yoneticiler/' + k.uid)).then(s => s.val() === true, () => false);
      if (auth.currentUser !== k) return;
      if (!yetki) return goster(['Bu hesap yönetici değil. Yönetici yapmak için Firebase konsolunda yoneticiler altına bu numarayı ekle, değeri true olsun: ', el('code', k.uid)]);
      $('giris').hidden = true; $('panel').hidden = false;

      const v = {}, hata = e => alert('İşlem yapılamadı: ' + (e.code || e.message));
      const is = {
        cikar: (kod, uid) => D.remove(D.ref(db, 'odalar/' + kod + '/' + uid)).catch(hata),
        kapat: kod => { if (confirm(kod.toUpperCase() + ' odası kapansın, içindekiler çıkarılsın mı?')) D.remove(D.ref(db, 'odalar/' + kod)).catch(hata); },
        kaldir: uid => D.remove(D.ref(db, 'yasaklar/' + uid)).catch(hata),
        async yasakla(uid, ad) {
          const c = await yasakSor(ad); if (!c) return;
          const f = { ['yasaklar/' + uid]: { ad, neden: c.neden, bitis: c.gun ? Date.now() + c.gun * GUN : SURESIZ, t: D.serverTimestamp() } };
          for (const [kod, u] of Object.entries(v.odalar || {})) if (u[uid]) f['odalar/' + kod + '/' + uid] = null;
          D.update(kok, f).catch(hata);
        }
      };
      let sira; const yenile = () => { sira ??= setTimeout(() => { sira = null; ciz(v, is); }, 500); };   // konumlar sık değişir
      for (const y of ['odalar', 'mesajlar', 'yasaklar']) birak.push(D.onValue(D.ref(db, y), s => { v[y] = s.val(); yenile(); }, e => goster('Okunamadı: ' + e.code)));
      // Süresi dolan mesajları ve biten yasakları sil
      const temizle = async () => {
        const f = {}, sinir = Date.now() - GUN;
        const [m, y] = await Promise.all(['mesajlar', 'yasaklar'].map(a => D.get(D.ref(db, a))));
        m.forEach(s => { if (!(s.child('son').val() > sinir)) f['mesajlar/' + s.key] = null; });
        y.forEach(s => { if (s.val().bitis < Date.now()) f['yasaklar/' + s.key] = null; });
        if (Object.keys(f).length) await D.update(kok, f);
      };
      temizle().catch(() => {});
      const saatlik = setInterval(() => { temizle().catch(() => {}); yenile(); }, 600000);
      birak.push(() => { clearInterval(saatlik); clearTimeout(sira); sira = null; });
      $('odaSuz').onchange = $('ara').oninput = () => ciz(v, is);
    });
  } catch { goster('Firebase yüklenemedi. İnternetini kontrol edip sayfayı yenile.'); }
}
