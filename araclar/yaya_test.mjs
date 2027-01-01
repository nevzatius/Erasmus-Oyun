// Node 24: node araclar/yaya_test.mjs   Yayalar geçitten geçer, kırmızıda yola adım atmaz, arabayla çakışmaz
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const three = new URL('../docs/lib/three.module.js', import.meta.url).href;
registerHooks({ resolve(id, c, n) { return id === 'three' ? { url: three, shortCircuit: true } : n(id, c); } });
const THREE = await import('three'), { yayaKur, yayaAg } = await import('../docs/yayalar.js'), { trafikAg, trafikKur } = await import('../docs/trafik.js');
const oku = id => JSON.parse(readFileSync(new URL('../docs/harita/' + id + '.json', import.meta.url))), veri = oku('index').bolgeler.map(b => oku(b.id));
let th = 99; Math.random = () => (th = th * 16807 % 2147483647) / 2147483647; globalThis.innerWidth = 1600; globalThis.innerHeight = 900;
const ag = trafikAg(oku('trafik')), tipler = Array.from({ length: 14 }, () => ({ tip: 'yeni', b: 2.7, e: 1.1 }));
{ const A = yayaAg(veri, trafikAg(oku('trafik'))), bagli = A.gec.filter(e => [0, 1].every(u => e.uc?.[u] || A.dugum.get(e.p.at(u ? -1 : 0).map(Math.round).join()).length > 1)).length; console.log('iki ucu bağlı geçit', bagli, '/', A.gec.length); assert.ok(bagli > A.gec.length * .7); }
let gecen = 0, isikli = 0, yanlis = 0, carpma = 0, sicrama = 0, enBekleme = 0;
for (const [x, y] of [[-520, 430], [-900, 300], [-1400, 800], [300, 200], [-1200, -1100], [700, -600]]) {
  const sim = trafikKur(ag, tipler), o = { veri, sahne: new THREE.Group(), olcek: 30, hedef: { x, z: -y } }, S = ['#fff'];
  const Y = yayaKur({ o, karakterYap: () => new THREE.Group(), adim() { }, golge: () => new THREE.Group(), SEC: { ten: S, sac: S, alt: S, cins: ['Kadın', 'Erkek'], boy: ['Kısa', 'Uzun', 'At kuyruğu'] }, trafik: { ag, gecebilir: r => sim.gecebilir(r, []) } });
  const bek = new Map(); let T = 50, ben = { x, y }; const degen = new Set();
  for (let i = 0; i < 30 * 300; i++) {
    T += 1 / 30; sim.kare(1 / 30, x, y, Y.yayalar.filter(p => p.e && !p.r).map(p => ({ x: p.x, y: p.y, r: .35, tur: 'yaya' })), T); const once = Y.yayalar.map(p => [p.gecis, p.x, p.y, p.r, p.e]); Y.kare(1 / 30, ben, false);
    Y.yayalar.forEach((p, j) => {
      const [g, px, py, r, e] = once[j]; if (p.gecis && !g && !(p.s > p.r.a && p.s < p.r.b)) { gecen++; if (p.r.no >= 0) { isikli++; if (sim.isik(p.r.no, p.r.grup)[0] !== 'kirmizi') yanlis++; } }
      if (e && p.e && Math.hypot(p.x - px, p.y - py) > .6 && Math.hypot(px - x, py - y) < 138) { sicrama++; if (process.env.AYRINTI && sicrama < 9) console.log('sıçrama', Math.hypot(p.x - px, p.y - py).toFixed(1), e === p.e, !!p.e.dar, !!e.dar, p.yan.toFixed(1)); }
      bek.set(p, p.r && !p.gecis ? (bek.get(p) || 0) + 1 / 30 : 0); enBekleme = Math.max(enBekleme, bek.get(p));
      for (const c of sim.arabalar) if (c.acik) { const dx = p.x - c.x, dy = p.y - c.y, s = Math.sin(c.aci), k = -Math.cos(c.aci); if (Math.abs(dx * s + dy * k) < c.b && Math.abs(dy * s - dx * k) < c.e) { const a = j + '-' + c.id; if (!degen.has(a)) { degen.add(a); carpma++; if (process.env.AYRINTI) console.log('çarpma', x, y, p.x.toFixed(), p.y.toFixed(), 'geçitte', !!p.gecis, p.r?.no, 'hız', c.v.toFixed(1), c.neden, c.yol.tur); } } }
    });
  }
}
console.log('geçişe başlayan', gecen, ', ışıklı', isikli, ', kırmızıda', yanlis, ', arabayla çakışma', carpma, ', sıçrama', sicrama, ', en uzun bekleme', enBekleme.toFixed(), 'sn');
assert.ok(gecen > 60 && isikli > 10); assert.equal(yanlis, 0); assert.ok(carpma <= 3); assert.equal(sicrama, 0); assert.ok(enBekleme < 90);
