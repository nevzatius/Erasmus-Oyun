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
  const s = o.olcek * 2.6, a = g.attributes.position.array, kar = tur === 'kar', hiz = kar ? .1 : .75, boy = kar ? s * .0028 : s * .016;
  for (let i = 0; i < N; i++) {
    const x = (P[i * 3] - .5) * s * 1.4 + o.hedef.x + (kar ? Math.sin(t + i) * s * .006 : 0), z = (P[i * 3 + 1] - .5) * s * 1.4 + o.hedef.z, y = (1 - (P[i * 3 + 2] + t * hiz * (.8 + i % 5 / 12)) % 1) * s * .6;
    a.set([x, y, z, x + (kar ? boy : 0), y + boy, z], i * 6);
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
