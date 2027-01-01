// Sürüş: hız, direksiyon ve dönüş. Sahneye dokunmaz; testler de kullanır.
// aci: araç yönü; oyun düzleminde ileri = (sin aci, -cos aci), sola dönüş +
export const ARAC = {
  araba: { max: 30, gozMax: 21, geri: 6, ivme: 8, fren: 20, dingil: 2.9, direk: .62 },
  bisiklet: { max: 17, gozMax: 9, geri: 1.5, ivme: 5.5, fren: 12, dingil: 1.5, direk: .6 },
};
const sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const yaklas = (v, h, m) => v < h ? Math.min(h, v + m) : Math.max(h, v - m);

// Göz hizası: gaz/fren ve direksiyon. d = { hiz, dir }
export function gozSur(d, aci, gaz, don, dt, tur) {
  const A = ARAC[tur];
  if (gaz > .1) d.hiz = d.hiz < 0 ? yaklas(d.hiz, 0, A.fren * dt) : Math.min(A.gozMax * Math.min(1, gaz * 1.1), d.hiz + A.ivme * gaz * (1 - .6 * (d.hiz / A.gozMax) ** 2) * dt) || 0;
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
  d.hiz = yaklas(d.hiz, h, (d.hiz > h ? A.fren : A.ivme * 1.7) * dt);
  return aci + donus;
}
