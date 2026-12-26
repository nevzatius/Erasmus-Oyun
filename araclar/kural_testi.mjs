// Yayındaki Firebase kurallarını gerçek bağlantıyla sınar: node araclar/kural_testi.mjs
// İki geçici anonim hesap açar, sonunda siler. Anahtar yalnız oyunun adreslerinden çalıştığı için Referer gönderir. Yazdığı bir test mesajı 24 saat sonra silinir.
import { AYAR } from '../docs/baglanti.js';
const DB = AYAR.databaseURL, KIM = 'https://identitytoolkit.googleapis.com/v1/accounts:', ts = { '.sv': 'timestamp' };
const ist = (u, m, b) => fetch(u, { method: m, headers: { Referer: 'https://nevzatius.github.io/' }, body: b === undefined ? undefined : JSON.stringify(b), signal: AbortSignal.timeout(15000) }).then(async r => [r.status, await r.json()]);
const ac = async () => (await ist(KIM + 'signUp?key=' + AYAR.apiKey, 'POST', { returnSecureToken: true }))[1];
const [a, b, c] = await Promise.all([ac(), ac(), ac()]);
const oda = 'test' + Date.now().toString(36), saat = String(Math.floor(Date.now() / 3600000));
const yol = (p, k) => DB + '/' + p + '.json' + (k ? '?auth=' + k.idToken : '');
let hata = 0;
async function bekle(ad, izin, u, m, v) { const [k] = await ist(u, m, v), tamam = (k === 200) === izin; if (!tamam) hata++; console.log(tamam ? 'geçti ' : 'KALDI ', ad, k); }
const kayit = { ad: 'Test', x: 1, y: 1, a: 0, arac: '', yer: '', gor: '0,0', ifade: 'selam:1', olay: '', t: ts };
const mesaj = (kim, al, id, ek = {}) => ({ ['mesajlar/' + saat + '/son']: ts, ['mesajlar/' + saat + '/m/' + id]: { uid: kim.localId, ad: 'Test', oda, m: 'kural testi', k: 'ozel', al: 'Test', t: ts }, ['kutu/' + al.localId + '/' + id]: { uid: kim.localId, ad: 'Test', oda, m: 'kural testi', k: 'ozel', s: saat, t: ts, ...ek } });
const id = 't' + Date.now().toString(36);
try {
  await bekle('kendi kaydını yazar', true, yol(`odalar/${oda}/${a.localId}`, a), 'PUT', kayit);
  await bekle('ikinci oyuncu katılır', true, yol(`odalar/${oda}/${b.localId}`, b), 'PUT', kayit);
  await bekle('başkasının kaydını yazamaz', false, yol(`odalar/${oda}/${a.localId}`, b), 'PUT', kayit);
  await bekle('başkasını odadan çıkaramaz', false, yol(`odalar/${oda}/${a.localId}`, b), 'DELETE');
  await bekle('girişsiz oda okunmaz', false, yol('odalar/' + oda), 'GET');
  await bekle('oyuncu bütün odaları okuyamaz', false, yol('odalar', a), 'GET');
  await bekle('özel mesaj gider', true, yol('', a), 'PATCH', mesaj(a, b, id));
  await bekle('alıcı kutusunu okur', true, yol('kutu/' + b.localId, b), 'GET');
  await bekle('üçüncü kişi özel mesajı okuyamaz', false, yol('kutu/' + b.localId, c), 'GET');
  await bekle('gönderen alıcının kutusunu okuyamaz', false, yol('kutu/' + b.localId, a), 'GET');
  await bekle('odada olmayan mesaj atamaz', false, yol('', c), 'PATCH', mesaj(c, b, id + 'c'));
  await bekle('başkasının adına mesaj atılamaz', false, yol('', a), 'PATCH', mesaj(b, b, id + 'd'));
  await bekle('kayda düşmeyen mesaj atılamaz', false, yol(`kutu/${b.localId}/${id}e`, a), 'PUT', mesaj(a, b, id + 'e')[`kutu/${b.localId}/${id}e`]);
  await bekle('alıcı okuduğunu siler', true, yol(`kutu/${b.localId}/${id}`, b), 'DELETE');
  await bekle('oyuncu sohbet geçmişini okuyamaz', false, yol('mesajlar', a), 'GET');
  await bekle('oyuncu yeni geçmişi silemez', false, yol('mesajlar/' + saat, a), 'DELETE');
  await bekle('olmayan eski grup silinebilir', true, yol('mesajlar/' + (saat - 30), a), 'DELETE');
  await bekle('oyuncu kendini yönetici yapamaz', false, yol('yoneticiler/' + a.localId, a), 'PUT', true);
  await bekle('oyuncu yasak koyamaz', false, yol('yasaklar/' + b.localId, a), 'PUT', { bitis: 1, t: ts });
  await bekle('oyuncu yasakları okuyamaz', false, yol('yasaklar', a), 'GET');
} finally {
  await Promise.allSettled([a, b].map(k => ist(yol(`odalar/${oda}/${k.localId}`, k), 'DELETE')));
  await Promise.allSettled([a, b, c].map(k => ist(KIM + 'delete?key=' + AYAR.apiKey, 'POST', { idToken: k.idToken })));
}
console.log(hata ? hata + ' kural beklendiği gibi değil' : 'Bütün kurallar doğru'); process.exitCode = hata ? 1 : 0;
