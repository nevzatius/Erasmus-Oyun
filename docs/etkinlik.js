// Odadakilerle birlikte yapılan etkinlikler. Sunucuda ayrı kayıt yok: başlatanın kaydında "ad:başlangıç" durur, her oyuncu koşulu kendi hesaplar.
import { emoteAdi } from './emote.js';
const ic = (yer, ifade) => p => p.yer === yer && emoteAdi(p.ifade) === ifade;
const yakin = (p, L, m) => L.every(q => q.yer === p.yer && Math.hypot(q.x - p.x, q.y - p.y) < m);
export const ETKINLIK = {
  parti: { ad: "Indeks'te parti", metin: "Indeks'e girin, hep birlikte dans edin", sure: 10, uygun: ic('Indeks', 'dans') },
  kahve: { ad: 'Kahve molası', metin: "The Brick Coffee Factory'de birlikte oturun", sure: 15, uygun: ic('The Brick Coffee Factory', 'otur') },
  yurt: { ad: 'Yurt sohbeti', metin: "Basecamp 1'de birlikte oturun", sure: 20, uygun: ic('Basecamp 1', 'otur') },
  kadeh: { ad: 'Na zdrowie!', metin: "Pub Biblioteka'da aynı anda kadeh kaldırın", sure: .5, uygun: ic('Pub Biblioteka', 'kadeh') },
  foto: { ad: 'Toplu fotoğraf', metin: 'Dışarıda yan yana gelip aynı anda el sallayın', sure: .5, uygun: (p, L) => !p.yer && emoteAdi(p.ifade) === 'selam' && yakin(p, L, 12) },
  tur: { ad: 'Bisiklet turu', metin: 'Hepiniz bisiklete binin ve birbirinizden ayrılmayın', sure: 40, uygun: (p, L) => !p.yer && p.arac === 'bisiklet' && yakin(p, L, 45) }
};
const oku = s => { const [k, t] = String(s || '').split(':'); return Object.hasOwn(ETKINLIK, k) && +t ? { k, t: +t, ham: s } : null; };

export function etkinlikKur({ ben, kutu, bildir }) {
  let sayilar = {}; try { sayilar = JSON.parse(localStorage.erasmusEtkinlik || '{}') || {}; } catch { }
  const sec = document.getElementById('etkinlikSec'), bas = document.getElementById('etkinlikBasla');
  let gecen = 0, su = null, bitmis = '';
  const liste = () => sec.replaceChildren(...Object.entries(ETKINLIK).map(([k, e]) => new Option(e.ad + (sayilar[k] ? ' ✓' + sayilar[k] : ''), k)));
  liste();
  bas.onclick = () => { ben.olay = ben.olay ? '' : sec.value + ':' + Date.now(); };
  return {
    kare(dt, liste_) {   // liste_: ben dahil odadakiler
      const yeni = liste_.map(p => oku(p.olay)).filter(Boolean).sort((a, b) => b.t - a.t)[0] || null;
      if (yeni?.ham !== su?.ham) { su = yeni; gecen = 0; if (su && su.ham !== bitmis) bildir('Etkinlik: ' + ETKINLIK[su.k].ad + '. ' + ETKINLIK[su.k].metin, 5000); }
      const bm = ben.olay ? 'Etkinliği bitir' : 'Başlat'; if (bas.textContent !== bm) bas.textContent = bm;
      kutu.hidden = !su || su.ham === bitmis; if (kutu.hidden) return;
      const e = ETKINLIK[su.k], hazir = liste_.filter(p => e.uygun(p, liste_)).length, tam = liste_.length > 1 && hazir === liste_.length;
      gecen = tam ? gecen + dt : 0;
      const m = '🎉 ' + e.ad + ': ' + e.metin + (liste_.length < 2 ? ' · en az 2 kişi gerekir' : ` · ${hazir}/${liste_.length} hazır` + (e.sure > 1 && tam ? ` · ${Math.floor(gecen)}/${e.sure} sn` : ''));
      if (kutu.textContent !== m) kutu.textContent = m;
      if (gecen < e.sure) return;
      bitmis = su.ham; sayilar[su.k] = (sayilar[su.k] || 0) + 1;
      try { localStorage.erasmusEtkinlik = JSON.stringify(sayilar); } catch { }
      liste(); bildir('Etkinlik tamam: ' + e.ad + ' 🎉', 5000);
      const ham = su.ham; if (ben.olay === ham) setTimeout(() => { if (ben.olay === ham) ben.olay = ''; }, 3000);   // öbürleri de tamamlayabilsin
    },
    sifirla() { ben.olay = ''; su = null; kutu.hidden = true; bas.textContent = 'Başlat'; }
  };
}
