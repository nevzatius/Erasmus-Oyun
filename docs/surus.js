// Sürüş: hız, direksiyon ve dönüş. Sahneye dokunmaz; testler de kullanır.
// aci: araç yönü; oyun düzleminde ileri = (sin aci, -cos aci), sola dönüş +
export const ARAC = {
  araba: { max: 30, gozMax: 21, geri: 6, ivme: 5.4, fren: 20, dingil: 2.9, direk: .62 },
  bisiklet: { max: 17, gozMax: 9, geri: 1.5, ivme: 5.5, fren: 12, dingil: 1.5, direk: .6 },
};
// Şanzıman: her vitesin en yüksek devirdeki hızı (m/s), vites değiştirme süresi
export const SANZIMAN = {
  maluch: { ust: [5.2, 10, 17, 31.5], sure: .30 }, fiat125: { ust: [6, 11, 17.5, 32], sure: .28 }, polonez: { ust: [6, 11, 17, 24, 35], sure: .27 },
  zuk: { ust: [4.8, 9.5, 16.5, 31], sure: .36 }, yeni: { ust: [6.5, 11.5, 17.5, 24.5, 37], sure: .17 }, suv: { ust: [6.2, 11, 17, 24, 36], sure: .19 },
};
export const ROLANTI = 850, KIRMIZI = 5600, CEKIS = [1.2, 1, .8, .64, .52];
// d = { hiz, vites, devir, vt }; vites -1 geri, 0 boş, 1… ileri. Hafif gazda erken, tam gazda geç büyütür.
export function sanziman(d, tip, gaz, dt) {
  const S = SANZIMAN[tip] || SANZIMAN.polonez, v = Math.abs(d.hiz), N = S.ust.length, teker = g => v / S.ust[g - 1] * KIRMIZI; d.vt = Math.max(0, d.vt - dt);
  const koy = g => { if (g !== d.vites) { if (d.vites > 0 && g > 0) d.vt = S.sure; d.vites = g; } };
  if (d.hiz < -.15) koy(-1);
  else if (v < .15) koy(gaz > .05 ? 1 : 0);
  else if (d.vites < 1) { let g = 1; while (g < N && teker(g) > 4300) g++; koy(g); }
  else if (d.vt <= 0) {
    if (d.vites < N && gaz > .15 && teker(d.vites) > 2700 + gaz * 2250) koy(d.vites + 1);
    else if (d.vites > 1 && teker(d.vites) < 1350 + gaz * 450) koy(d.vites - 1);
  }
  const bagli = d.vites > 0 ? teker(d.vites) : d.vites < 0 ? v / 6 * 3600 : 0, kaydir = v < 3.5 ? gaz * 1500 : 0;   // kalkışta debriyaj kaydırır, motor boğulmaz
  const h = Math.min(KIRMIZI, Math.max(ROLANTI + kaydir, bagli)); d.devir += (h - d.devir) * Math.min(1, dt * (d.vt > 0 ? 11 : 16)); return d.devir;
}
const sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const yaklas = (v, h, m) => v < h ? Math.min(h, v + m) : Math.max(h, v - m);

const cekis = d => d.vt > 0 ? 0 : d.vites > 0 ? CEKIS[d.vites - 1] : 1;   // vites değişirken çekiş kesilir
// Göz hizası: gaz/fren ve direksiyon. d = { hiz, dir }
export function gozSur(d, aci, gaz, don, dt, tur) {
  const A = ARAC[tur];
  if (gaz > .1) d.hiz = d.hiz < 0 ? yaklas(d.hiz, 0, A.fren * dt) : Math.min(A.gozMax * Math.min(1, gaz * 1.1), d.hiz + A.ivme * gaz * cekis(d) * (1 - .6 * (d.hiz / A.gozMax) ** 2) * dt) || 0;
  else if (gaz < -.1) d.hiz = d.hiz > .2 ? Math.max(0, d.hiz + A.fren * gaz * dt) : Math.max(-A.geri, d.hiz + A.ivme * .6 * gaz * dt);
  else d.hiz = yaklas(d.hiz, 0, 3.5 * dt);
  d.dir += (don - d.dir) * Math.min(1, dt * 7);
  const teker = d.dir * A.direk / (1 + (Math.abs(d.hiz) / 9) ** 1.6);
  return aci - d.hiz * Math.tan(teker) / A.dingil * dt;
}
// Kuş bakışı: basılan yöne direksiyon kırılır, araç hep burnunun gösterdiği yöne gider
export function kusSur(d, aci, hedef, guc, dt, tur) {
  const A = ARAC[tur], f = hedef === null ? 0 : sar(hedef - aci), donus = Math.sign(f) * Math.min(Math.abs(f), (2.4 + Math.min(Math.abs(d.hiz), 10) * .2) * dt);
  d.dir += (-Math.sign(f) * Math.min(1, Math.abs(f) * 1.5) - d.dir) * Math.min(1, dt * 7);
  const h = hedef === null ? 0 : A.max * guc * Math.max(.1, Math.cos(f));
  d.hiz = yaklas(d.hiz, h, (d.hiz > h ? A.fren : A.ivme * 2 * cekis(d)) * dt);
  return aci + donus;
}
