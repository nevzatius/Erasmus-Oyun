// Yerde duran küçük sürprizler: yanına gelince ya da fareyle üzerine gelince yazısı çıkar
import * as THREE from 'three';
export function esyaKur({ o, bildir, bos, yakinYol }) {
  const siyah = new THREE.MeshLambertMaterial({ color: 0x17181d }), bilek = new THREE.MeshLambertMaterial({ color: 0x2c2e37 });
  function eldiven() {
    const g = new THREE.Group(), kap = (r, l, x, z, a, m = siyah) => { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 3, 8).rotateX(Math.PI / 2), m); k.position.set(x, .16, z); k.rotation.y = a; k.castShadow = true; g.add(k); };
    const avuc = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 8), siyah); avuc.scale.set(.82, .34, .9); avuc.position.y = .17; avuc.castShadow = true; g.add(avuc);
    [[-.29, .26, -.16], [-.1, .36, -.05], [.1, .34, .06], [.28, .24, .18]].forEach(([x, l, a]) => kap(.095, l, x * 1.12, -.56, -a)); kap(.11, .26, .48, -.1, -.85);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.33, .37, .34, 12).rotateX(Math.PI / 2), bilek); b.scale.y = .42; b.position.set(0, .16, .52); b.castShadow = true; g.add(b); return g;
  }
  // Olimp yurdunun kapısından (oyunun başladığı yer) yurt yoluna doğru, yol kenarında boş bir nokta
  const k = o.yerler.get('X. Yurt Olimp').kapi; let yer = null;
  const acik = p => { for (let t = 2; t < 70; t += 2) if (o.binada(p[0] + t, p[1] - t)?.h > t * 1.05) return false; return true; };   // yukarıdan bakan kameradan bina arkasında kalmasın
  for (let r = 22; r < 90 && !yer; r += 6) for (let i = 0; i < 16 && !yer; i++) { const p = yakinYol(k[0] + Math.cos(i * Math.PI / 8) * r, k[1] + Math.sin(i * Math.PI / 8) * r), d = Math.hypot(p[0] - k[0], p[1] - k[1]); if (d > 14 && d < 90 && bos(p) && acik(p)) yer = p; }
  yer ??= k; const L = [{ x: yer[0], y: yer[1], g: eldiven(), yazi: 'Burak düşürmüş galiba', yakin: false }];
  for (const e of L) { e.g.position.set(e.x, .12, -e.y); e.g.rotation.y = .7; e.g.scale.setScalar(1.25); o.sahne.add(e.g); }
  const isin = new THREE.Raycaster(), n = new THREE.Vector2(); let ust = null, son = 0;
  o.renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || o.ben.oda || performance.now() - son < 60) return; son = performance.now();
    isin.setFromCamera(n.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), o.kam);
    const v = L.find(q => isin.ray.distanceToPoint(q.g.position) < 1.1) || null; if (v && v !== ust) bildir(v.yazi); ust = v;
  });
  return { esyalar: L, kare(ben) { for (const e of L) { const d = ben.oda || ben.tram ? 99 : Math.hypot(ben.x - e.x, ben.y - e.y); if (d < 2.4 && !e.yakin) { e.yakin = true; bildir(e.yazi); } else if (d > 5) e.yakin = false; } } };
}
