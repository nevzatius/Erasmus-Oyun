// Node 24: node araclar/trafik_test.mjs   Trafik: ışık, çarpışma, akış ve yaya geçitleri
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trafikAg, trafikKur, evre, nokta } from '../docs/trafik.js';
const ag = trafikAg(JSON.parse(readFileSync(new URL('../docs/harita/trafik.json', import.meta.url))));

// Işık: iki yön aynı anda açık olmaz, yeşilden sonra sarı gelir, kırmızıdan yeşile "hazır" ile geçilir.
for (const kavsak of [0, 1]) { let once; for (let t = 0; t < 80; t += .05) { const e = evre(3, kavsak, t).map(q => q[0]); assert.ok(e.some(q => q === 'kirmizi' || q === 'hazir'), e.join()); if (once) e.forEach((q, i) => { if (q !== once[i]) assert.equal(q, { yesil: 'sari', sari: 'kirmizi', kirmizi: 'hazir', hazir: 'yesil' }[once[i]]); }); once = e; } }

// Hiçbir araba çıkmaza girmez.
for (let d = 0; d < ag.yollar.length * 2; d++) if (ag.acik(d)) assert.ok(ag.devam(d).length, 'çıkmaz yön ' + d);

let th = 7; const rnd = () => (th = th * 16807 % 2147483647) / 2147483647;
const tipler = Array.from({ length: 14 }, (_, i) => ({ tip: 'yeni', b: i % 3 ? 2.7 : 2, e: 1.1 }));
const kose = c => { const s = Math.sin(c.aci), k = -Math.cos(c.aci); return [-1, -.5, 0, .5, 1].map(m => [c.x + s * m * (c.b - .9), c.y + k * m * (c.b - .9)]); };
const YER = [[-520, 430], [-900, 300], [-1400, 800], [-700, 1000], [1200, 1500], [300, 200], [-1200, -1100], [-400, -1200], [700, -600], [-2100, 1400]];
let yol = 0, sure = 0, kesisme = 0, kirmizi = 0, uzun = 0, toplam = 0;
for (const [x, y] of YER) {
  const t = trafikKur(ag, tipler, { rnd }); let T = rnd() * 100, enUzun = 0; const ic = new Set();
  for (let i = 0; i < 30 * 300; i++) {
    const once = t.arabalar.map(c => [c.acik, c.yol, c.s]); T += 1 / 30; t.kare(1 / 30, x, y, [], T);
    const A = t.arabalar.filter(c => c.acik); toplam += A.length;
    t.arabalar.forEach((c, j) => { const [a, q, s] = once[j]; if (!a || !c.acik) return; yol += c.v / 30; sure += 1 / 30; assert.ok(Number.isFinite(c.x + c.y + c.v + c.aci)); if (q.dur && c.yol === q && s <= q.dur.s && c.s > q.dur.s && t.isik(q.dur.no, q.dur.grup)[0] === 'kirmizi') { kirmizi++; if (process.env.AYRINTI) console.log('kırmızı', c.x.toFixed(), c.y.toFixed(), c.v.toFixed(1), c.neden); } if (c.bekle > 45) { if (!enUzun && process.env.AYRINTI) console.log('bekleyen', c.x.toFixed(), c.y.toFixed(), c.neden, c.yol.tur); enUzun = Math.max(enUzun, c.bekle); } });
    if (i % 5 === 0) for (const a of A) for (const b of A) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 6 && kose(a).some(p => kose(b).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.7))) { const k = a.id + '-' + b.id; if (!ic.has(k)) { ic.add(k); kesisme++; if (process.env.AYRINTI) console.log('değme', x, y, i, k, [a, b].map(c => [c.x.toFixed(), c.y.toFixed(), c.v.toFixed(1), c.yol.tur, c.neden, c.aci.toFixed(1)].join(' '))); } }
  }
  if (enUzun) uzun++; console.log([x, y].join(), 'araba', t.sayi, 'en uzun bekleme', enUzun.toFixed());
}
console.log('ortalama hız', (yol / sure).toFixed(1), 'm/s, ortalama araba', (toplam / YER.length / 9000).toFixed(1), ', değme', kesisme, ', kırmızıda geçen', kirmizi);
assert.equal(kirmizi, 0); assert.ok(yol / sure > 3.5); assert.ok(kesisme <= 3); assert.equal(uzun, 0);
