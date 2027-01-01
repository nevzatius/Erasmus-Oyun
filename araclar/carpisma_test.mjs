// Node 24: node araclar/carpisma_test.mjs   Hızlı: bölümler ayrı ayrı aynı anda çalışır: ... carpisma_test.mjs mekan | park | parkSik | diger
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { carpismaKur } from '../docs/carpisma.js';
import { trafikAg } from '../docs/trafik.js';
const BOLUM = process.argv[2], calis = ad => !BOLUM || BOLUM === ad;

// Tarayıcıdaki importmap ile aynı Three.js dosyasını kullan.
const three = new URL('../docs/lib/three.module.js', import.meta.url).href;
registerHooks({ resolve(id, ctx, next) {
  return id === 'three' ? { url: three, shortCircuit: true } : next(id, ctx);
} });
const { duvar } = await import('../docs/tabela.js');
const oku = id => JSON.parse(readFileSync(new URL('../docs/harita/' + id + '.json', import.meta.url)));
const dizin = oku('index'), veri = dizin.bolgeler.map(b => oku(b.id));
const { dolu, binalar, yakinYol, adimAt, acik, inis } = carpismaKur(veri);
let tohum = 1234;
const rastgele = () => (tohum = Math.imul(tohum, 1664525) + 1013904223 >>> 0) / 2 ** 32;
function inisDene([x, y], r) {
  const q = inis(x, y, r, [{ x, y }]);
  assert.ok(Math.hypot(q[0] - x, q[1] - y) <= 5);
  assert.ok(!dolu(...q));
  if (!dolu(x, y)) assert.ok(acik([x, y], q));
}

// Her mekânda 10 dakika, sabit tohumla tekrarlanabilir.
if (calis('mekan')) for (const yer of dizin.ozel) {
  const w = duvar(binalar.get(yer.bina), yer.p);
  const kapi = w ? yakinYol(w.a[0] + w.dx * w.t + w.nx * 6, w.a[1] + w.dy * w.t + w.ny * 6) : yakinYol(...yer.p);
  assert.ok(!dolu(...kapi), yer.ad);
  for (let tur = 0; tur < 60; tur++) {
    const ben = { x: kapi[0], y: kapi[1] };
    const mesafe = [9, 17, 32][tur % 3] / 20, n = Math.ceil(mesafe / .5);
    let a;
    for (let i = 0; i < 200; i++) {
      if (i % 15 === 0) a = rastgele() * 2 * Math.PI;
      const { x, y } = ben;
      for (let j = 0; j < n; j++) adimAt(ben, Math.cos(a) * mesafe / n, Math.sin(a) * mesafe / n, tur % 2);
      assert.ok(Math.hypot(ben.x - x, ben.y - y) <= mesafe + 1e-8);
      assert.ok(!dolu(ben.x, ben.y), yer.ad);
    }
    inisDene([ben.x, ben.y], 2.4);
  }
}
const duraklar = veri.flatMap(z => z.mekanlar.filter(m => m.tur === 'durak'));
if (calis('mekan')) for (const d of duraklar) inisDene(d.p, 5);
if (calis('mekan')) console.log(dizin.ozel.length, 'mekân,', duraklar.length, 'durak başarılı');

const alan = carpismaKur([{ binalar: [{ p: [[0, 0], [20, 20], [0, 20]] }],
  yollar: [{ tur: 'residential', p: [[-10, 10], [30, 10]] }] }]);
const ben = { x: 3.01, y: 3 };
alan.adimAt(ben, 0, .4, false);
assert.ok(ben.x > 3.1 && ben.y > 3.1 && !alan.dolu(ben.x, ben.y));
assert.ok(alan.acik([-10, 10], [30, 10]));
assert.equal(alan.yakinYol(30, 30, 15), null);
Object.assign(ben, { x: 5, y: 16 });
assert.ok(alan.dolu(ben.x, ben.y));
for (let i = 0; i < 20; i++) {
  const { x, y } = ben;
  alan.kurtar(ben, .05);
  assert.ok(Math.hypot(ben.x - x, ben.y - y) <= .901);
}
assert.ok(!alan.dolu(ben.x, ben.y));
console.log('Duvar, geçit ve otomatik kurtarma başarılı');

// Park hâlindeki arabalar: yolu kapatmaz, içine girilmez, yanında sıkışılmaz.
const { parkYerleri } = await import('../docs/tasit.js');
const ag = trafikAg(oku('trafik'));
for (const seyrek of [true, false].filter(s => calis(s ? 'park' : 'parkSik'))) {
  const c = carpismaKur(veri), L = parkYerleri(veri, { ...c, seyrek, yolAcik: k => c.yolAcik(k) && !ag.kutuda(k) }); c.arabaKoy(L.map(a => a.kutu));
  assert.ok(L.length > 3000); assert.ok(L.every(a => c.yolAcik(a.kutu)));
  let takilan = 0, deneme = 0; const SINIR = { yaya: [9, .6], bisiklet: [17, .8], araba: [32, 1.2] };
  for (let n = 0; n < 1500; n++) {
    const a = L[Math.floor(rastgele() * L.length)], tur = ['yaya', 'bisiklet', 'araba'][n % 3], yon = rastgele() * 2 * Math.PI, hiz = SINIR[tur][0];
    const b = { x: a[0] + Math.cos(yon) * 7, y: a[1] + Math.sin(yon) * 7, aci: 0, arac: tur === 'yaya' ? null : { tur } };
    if (c.dolu(b.x, b.y) || c.arabada(b.x, b.y, 3)) continue; deneme++;
    // arabaya doğru sür, sonra rastgele dön
    const sur = (A, kare) => { for (let i = 0; i < kare; i++) { const m = hiz / 30, k = Math.ceil(m / .5); for (let j = 0; j < k; j++) c.adimAt(b, Math.cos(A) * m / k, Math.sin(A) * m / k, false); const h = Math.atan2(Math.cos(A), -Math.sin(A)); let f = h - b.aci; f = Math.atan2(Math.sin(f), Math.cos(f)); b.aci += f * Math.min(1, (tur === 'araba' ? 6 : 12) / 30); c.arabaIt(b); assert.ok(Number.isFinite(b.x + b.y)); assert.ok(!c.dolu(b.x, b.y)); assert.ok(!c.arabada(b.x, b.y, .2), tur + ' arabanın içine girdi'); } };
    sur(yon + Math.PI, 30); sur(rastgele() * 2 * Math.PI, 30); const [x, y] = [b.x, b.y];
    inisDene2(c, b); let en = 0; for (let k = 0; k < 8 && en < 4; k++) { b.x = x; b.y = y; sur(k * Math.PI / 4, 30); en = Math.max(en, Math.hypot(b.x - x, b.y - y)); } if (en < 4) takilan++;
  }
  console.log(L.length, 'park arabası,', deneme, 'çarpma denemesi, sıkışan', takilan); assert.ok(takilan <= deneme * .005);
}
function inisDene2(c, b) { const q = c.inis(b.x, b.y, 2.4, []); assert.ok(!c.dolu(...q) && (!c.arabada(...q, .3) || (q[0] === b.x && q[1] === b.y))); }

// Sürüş: hız sınırı, geri vites, direksiyon yönü; dururken araç dönmez.
const { gozSur, kusSur, ARAC } = await import('../docs/surus.js');
if (calis('diger')) for (const tur of ['araba', 'bisiklet']) {
  const d = { hiz: 0, dir: 0 }; let aci = 0;
  for (let i = 0; i < 30; i++) aci = gozSur(d, aci, 0, 1, 1 / 30, tur); assert.equal(aci, 0);
  d.dir = 0; for (let i = 0; i < 300; i++) aci = gozSur(d, aci, 1, 0, 1 / 30, tur); assert.ok(d.hiz > ARAC[tur].gozMax * .8 && d.hiz <= ARAC[tur].gozMax && Math.abs(aci) < 1e-9);
  const a0 = aci; for (let i = 0; i < 10; i++) aci = gozSur(d, aci, 1, 1, 1 / 30, tur); assert.ok(aci < a0, 'D sağa döndürür');
  for (let i = 0; i < 200; i++) aci = gozSur(d, aci, -1, 0, 1 / 30, tur); assert.ok(d.hiz < 0 && d.hiz >= -ARAC[tur].geri);
  const k = { hiz: 0, dir: 0 }; let b = 0; for (let i = 0; i < 90; i++) b = kusSur(k, b, 2, 1, 1 / 30, tur); assert.ok(Math.abs(b - 2) < .01 && k.hiz <= ARAC[tur].max);
  for (let i = 0; i < 90; i++) b = kusSur(k, b, null, 0, 1 / 30, tur); assert.equal(k.hiz, 0);
}
console.log('Sürüş başarılı');

// Vites: sırayla büyür, devir sınırda kalır, sabit hızda vites gidip gelmez, durunca boşa döner.
const { sanziman, SANZIMAN, ROLANTI, KIRMIZI } = await import('../docs/surus.js');
if (calis('diger')) for (const tip of Object.keys(SANZIMAN)) for (const kus of [false, true]) {
  const d = { hiz: 0, dir: 0, vites: 0, devir: ROLANTI, vt: 0 }, gecis = []; let aci = 0, t = 0;
  const kare = gaz => { const v = d.vites; if (kus) aci = kusSur(d, aci, gaz > 0 ? 0 : null, gaz, 1 / 60, 'araba'); else aci = gozSur(d, aci, gaz, 0, 1 / 60, 'araba'); sanziman(d, tip, Math.max(0, gaz), 1 / 60); t += 1 / 60; assert.ok(d.devir >= ROLANTI - 1 && d.devir <= KIRMIZI + 1); if (d.vites !== v) gecis.push([+t.toFixed(1), d.vites]); };
  for (let i = 0; i < 720; i++) kare(1); const ust = gecis.map(g => g[1]); assert.deepEqual(ust, ust.map((_, i) => i + 1), tip + ' ' + JSON.stringify(gecis)); assert.ok(ust.length >= 3);
  const n = gecis.length; for (let i = 0; i < 300; i++) kare(1); assert.equal(gecis.length, n, 'sabit hızda vites oynamaz');
  if (!kus) console.log(tip, gecis.map(g => g.join('sn→')).join(' '), 'hız', d.hiz.toFixed(1));
  for (let i = 0; i < 900; i++) kare(0); assert.ok(d.hiz === 0 && d.vites === 0 && d.devir < ROLANTI + 20);
  if (!kus) { for (let i = 0; i < 60; i++) kare(-1); assert.equal(d.vites, -1); }
}
