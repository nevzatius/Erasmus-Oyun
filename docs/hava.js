// Łódź'un anlık havası: Open-Meteo (anahtarsız, CC BY 4.0). Ulaşılamazsa oyun açık havayla sürer.
import * as THREE from 'three';
const o = window.oyun, N = 1100, g = new THREE.BufferGeometry(), P = new Float32Array(N * 3).map(Math.random);
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
const mat = new THREE.LineBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .55, depthTest: false }), yagis = new THREE.LineSegments(g, mat);
yagis.frustumCulled = false; yagis.visible = false; yagis.renderOrder = 5; o.sahne.add(yagis);
let tur = null, t = 0;
const AD = k => k === 0 ? 'Açık' : k <= 2 ? 'Az bulutlu' : k === 3 ? 'Kapalı' : k <= 48 ? 'Sisli' : k <= 57 ? 'Çiseleyen yağmur' : k <= 67 ? 'Yağmurlu' : k <= 77 ? 'Karlı' : k <= 82 ? 'Sağanak' : k <= 86 ? 'Kar sağanağı' : 'Fırtınalı';
export function uygula(kod, derece, gunduz) {
  const kar = kod >= 71 && kod <= 77 || kod === 85 || kod === 86, yag = !kar && kod >= 51; tur = kar ? 'kar' : yag ? 'yagmur' : null;
  o.ortam.bulut = kod <= 1 ? 0 : kod === 2 ? .35 : kod <= 48 ? .8 : 1; o.ortam.kar = kar ? 1 : 0; o.ortam.yagmur = yag ? 1 : 0;
  mat.color.set(kar ? 0xffffff : 0xb9cdf0); mat.opacity = kar ? .95 : .45; yagis.visible = !!tur; o.geceYap(!gunduz);
  document.querySelector('#hava').textContent = `Łódź şu an: ${Math.round(derece)}°, ${AD(kod).toLowerCase()}`;
}
o.havaKare = dt => {
  yagis.visible = !!tur && !o.ortam.icerde; if (!yagis.visible) return; t += dt;
  const goz = !!o.goz?.etkin;
  const s = goz ? 36 : o.olcek * 2.6;
  const cx = goz ? o.kam.position.x : o.hedef.x;
  const cz = goz ? o.kam.position.z : o.hedef.z;
  const a = g.attributes.position.array, kar = tur === 'kar', hiz = kar ? (goz ? .14 : .1) : (goz ? 1.15 : .75);
  const boy = goz ? (kar ? .14 : .65) : (kar ? s * .0028 : s * .016);
  const alan = s * 1.4, yuk = s * .6, kay = kar ? s * .006 : 0;
  if (mat.depthTest !== goz) { mat.depthTest = goz; mat.needsUpdate = true; }
  for (let i = 0; i < N; i++) {
    const j = i * 3, k = i * 6;
    const x = (P[j] - .5) * alan + cx + (kar ? Math.sin(t + i) * kay : 0);
    const z = (P[j + 1] - .5) * alan + cz;
    const y = (1 - (P[j + 2] + t * hiz * (.8 + (i % 5) / 12)) % 1) * yuk;
    a[k] = x; a[k + 1] = y; a[k + 2] = z;
    a[k + 3] = x + (kar ? boy : 0); a[k + 4] = y + boy; a[k + 5] = z;
  }
  g.attributes.position.needsUpdate = true;
};
async function cek() {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=51.766&longitude=19.475&current=temperature_2m,weather_code,is_day&timezone=Europe%2FWarsaw');
    if (!r.ok) throw new Error(r.status); const c = (await r.json()).current; uygula(c.weather_code, c.temperature_2m, c.is_day === 1);
  } catch { document.querySelector('#hava').textContent = 'Hava bilgisi alınamadı'; }
}
o.havaUygula = uygula; cek(); setInterval(cek, 15 * 60e3);
