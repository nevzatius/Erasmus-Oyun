// Node 24: node araclar/carpisma_test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { carpismaKur } from '../docs/carpisma.js';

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
for (const yer of dizin.ozel) {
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
for (const d of duraklar) inisDene(d.p, 5);
console.log(dizin.ozel.length, 'mekân,', duraklar.length, 'durak başarılı');

const alan = carpismaKur([{ binalar: [{ p: [[0, 0], [20, 20], [0, 20]] }],
  yollar: [{ p: [[-10, 10], [30, 10]] }] }]);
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
