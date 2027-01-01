// Marka tabelaları, mekân neonları ve duvar resimleri. Hepsi kodla çizilir; dışarıdan logo kullanılmaz. Fotoğraflı duvar resimleri: murallar/kaynaklar.html
import * as THREE from 'three';
import { mat as malz } from './malzeme.js';
const YAZI = '"Arial Black","Segoe UI Black",Arial,sans-serif';
function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; ciz(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, color: 0xa8a8a8 }); }
function yaz(g, s, x, y, enB, boy, renk, font = YAZI) { do g.font = `${boy}px ${font}`; while (g.measureText(s).width > enB && --boy > 8); g.fillStyle = renk; g.fillText(s, x, y); }
const neon = (g, s, w, h, renk, zemin) => { g.fillStyle = zemin; g.fillRect(0, 0, w, h); g.strokeStyle = renk; g.lineWidth = 6; g.shadowColor = renk; g.shadowBlur = 22; g.strokeRect(12, 12, w - 24, h - 24); yaz(g, s, w / 2, h / 2 + 4, w - 60, h * .6, renk); g.shadowBlur = 0; g.globalAlpha = .55; yaz(g, s, w / 2, h / 2 + 4, w - 60, h * .6, '#fff'); g.globalAlpha = 1; };
function bocek(g, x, y, r) {
  g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(x, y - r * .8, r * .5, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = r * .1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .2, y - r * 1.2); g.quadraticCurveTo(x + s * r * .35, y - r * 1.6, x + s * r * .7, y - r * 1.6); g.stroke(); }
  g.fillStyle = '#e2231a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); g.fillStyle = '#1b1b1b'; for (const [a, b] of [[-.5, -.35], [.5, -.35], [-.45, .35], [.45, .35]]) { g.beginPath(); g.arc(x + a * r, y + b * r, r * .19, 0, 7); g.fill(); }
}
const MARKA = {
  zabka: () => tuval(512, 128, (g, w, h) => neon(g, 'żabka', w, h, '#7dff3a', '#06451f')),
  nano: () => tuval(512, 128, (g, w, h) => neon(g, 'żabka nano', w, h, '#7dff3a', '#06451f')),
  biedronka: () => tuval(640, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2231a'; g.fillRect(0, h - 14, w, 14); bocek(g, 72, 68, 36); yaz(g, 'Biedronka', w / 2 + 62, h / 2 - 2, w - 170, 84, '#e2231a'); }),
  lidl: () => tuval(256, 256, (g, w) => { g.fillStyle = '#0a4ea2'; g.fillRect(0, 0, w, w); g.fillStyle = '#e2231a'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = '#ffe500'; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); yaz(g, 'LiDL', 128, 134, 160, 80, '#0a4ea2'); }),
  manekin: () => tuval(512, 128, (g, w, h) => { g.fillStyle = '#f5ead6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a2420'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.strokeStyle = '#c49648'; g.lineWidth = 2; g.strokeRect(16, 16, w - 32, h - 32); g.font = 'bold 68px Georgia,serif'; g.fillStyle = '#2d1810'; g.fillText('MANEKIN', w / 2, h / 2 + 2, w - 80); }),
  brick: () => tuval(512, 128, (g, w, h) => { g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h); for (const bx of [14, w - 66]) for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#a93e2b' : '#8c3123'; g.fillRect(bx + (r & 1) * 10, 14 + r * 26, 40, 18); } yaz(g, 'THE BRICK', w / 2, 50, w - 160, 56, '#fff'); yaz(g, 'COFFEE FACTORY', w / 2, 96, w - 170, 26, '#e2d8c8'); }),
  czupito: () => tuval(512, 128, (g, w, h) => { neon(g, 'CZUPITO', w, h, '#ff3ca6', '#160924'); g.strokeStyle = '#00f0ff'; g.lineWidth = 3; g.strokeRect(20, 20, w - 40, h - 40); }),
};
const marka = s => /żabka nano/i.test(s) ? 'nano' : /żabka|zabka/i.test(s) ? 'zabka' : /biedronka/i.test(s) ? 'biedronka' : /lidl/i.test(s) ? 'lidl' : /manekin/i.test(s) ? 'manekin' : /brick coffee/i.test(s) ? 'brick' : /czupito/i.test(s) ? 'czupito' : null;
// Kameranın gördüğü duvarlardan (yon=1 güney/doğu, yon=-1 kuzey/batı) p'ye en yakın olanı
export function duvar(b, p, enAz = 4, yon = 1, uzun = .5) {
  let en = null, A = 0; const P = b.p; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; A += P[i][0] * q[1] - q[0] * P[i][1]; }
  for (let i = 0; i < P.length; i++) {
    const a = P[i], q = P[(i + 1) % P.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy), s = A > 0 ? 1 : -1, nx = s * dy / L, ny = -s * dx / L; if (L < enAz || (nx - ny) * yon < .35) continue;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (L * L))), d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) - Math.min(L, 25) * uzun; if (!en || d < en.d) en = { d, a, dx, dy, L, nx, ny, t };
  }
  return en;
}
// Fotoğraflı duvar resminin gerçek duvarı: yöne bakmadan p'ye en yakın, önü açık olan
function gercekDuvar(b, p, dolu) {
  let en = null, A = 0; const P = b.p; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; A += P[i][0] * q[1] - q[0] * P[i][1]; }
  for (let i = 0; i < P.length; i++) {
    const a = P[i], q = P[(i + 1) % P.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy), s = A > 0 ? 1 : -1, nx = s * dy / L, ny = -s * dx / L; if (L < 5) continue;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (L * L))), x = a[0] + t * dx, y = a[1] + t * dy; let acik = 0; const c = Math.max(.15, Math.min(.85, t));
    while (acik < 12 && !dolu(a[0] + c * dx + nx * (acik + 1), a[1] + c * dy + ny * (acik + 1))) acik++;
    const d = Math.hypot(x - p[0], y - p[1]) + (12 - acik) * 2; if (!en || d < en.d) en = { d, a, dx, dy, L, nx, ny, t };
  }
  return en;
}
function as(o, w, m, en, boy, y) {
  const pay = Math.min(.5, en / 2 / w.L), t = Math.max(pay, Math.min(1 - pay, w.t)), k = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), m);
  k.position.set(w.a[0] + w.dx * t + w.nx * .3, y, -(w.a[1] + w.dy * t + w.ny * .3)); k.rotation.y = Math.atan2(w.nx, -w.ny); o.sahne.add(k); return k;
}
function resim(tohum) {   // özgün duvar resimleri: sekiz farklı kompozisyon
  let r = tohum * 9301 + 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, PAL = [['#0f3d5c', '#f2b134', '#ed553b', '#f6e7cb', '#3caea3'], ['#2d1e40', '#ff6f59', '#ffd97d', '#aaf0d1', '#5b6ee1'], ['#16302b', '#f4d35e', '#ee964b', '#faf0ca', '#83c5be'], ['#4a1942', '#eabfcb', '#f5853f', '#fff1d0', '#2a9d8f']][Math.floor(R() * 4)], [z, a, b, c, d] = PAL;
  const t = tuval(384, 512, (g, w, h) => {
    g.fillStyle = z; g.fillRect(0, 0, w, h); const daire = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, elips = (x, y, rx, ry, q, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, q, 0, 7); g.fill(); };
    for (let i = 0; i < 7; i++) { g.globalAlpha = .28; elips(R() * w, R() * h, 60 + R() * 90, 14 + R() * 26, R() * 3, PAL[1 + i % 4]); } g.globalAlpha = 1;
    switch (tohum % 8) {
      case 0: daire(192, 150, 92, a); for (let i = 0; i < 16; i++) { g.save(); g.translate(192, 150); g.rotate(i * Math.PI / 8); g.fillStyle = i % 2 ? b : c; g.beginPath(); g.moveTo(-10, 104); g.lineTo(10, 104); g.lineTo(0, 150); g.fill(); g.restore(); } elips(192, 420, 34, 88, 0, c); daire(192, 312, 34, c); for (const s of [-1, 1]) elips(192 + s * 70, 380, 78, 18, s * -.7, c); break;   // güneşe uzanan
      case 1: elips(200, 300, 120, 72, -.35, b); daire(296, 214, 46, b); daire(308, 204, 8, z); g.fillStyle = a; g.beginPath(); g.moveTo(334, 206); g.lineTo(378, 222); g.lineTo(332, 232); g.fill(); for (let i = 0; i < 5; i++) elips(168 - i * 20, 292 + i * 20, 88, 15, -.5 - i * .14, PAL[1 + i % 4]); g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 420); g.quadraticCurveTo(190, 380, 384, 440); g.stroke(); break;   // kuş
      case 2: g.fillStyle = c; g.beginPath(); g.moveTo(120, 512); g.lineTo(126, 380); g.quadraticCurveTo(40, 300, 90, 180); g.quadraticCurveTo(150, 70, 250, 110); g.quadraticCurveTo(300, 150, 288, 220); g.lineTo(316, 280); g.lineTo(284, 296); g.quadraticCurveTo(290, 360, 236, 366); g.lineTo(244, 512); g.fill(); elips(246, 214, 20, 9, 0, z); for (let i = 0; i < 13; i++) daire(70 + R() * 150, 60 + R() * 170, 16 + R() * 24, PAL[1 + i % 4]); break;   // çiçekli profil
      case 3: for (let i = 0; i < 8; i++) { const x = i * 50 - 8, y = 170 + R() * 160; g.fillStyle = PAL[1 + i % 4]; g.fillRect(x, y, 48, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24, y - 46); g.lineTo(x + 48, y); g.fill(); g.fillStyle = z; for (let k = 0; k < 6; k++) g.fillRect(x + 9 + k % 2 * 18, y + 18 + Math.floor(k / 2) * 40, 11, 22); } daire(290, 84, 44, c); break;   // şehir
      case 4: for (let i = 9; i > 0; i--) daire(192, 256, i * 27, PAL[1 + i % 4]); elips(192, 256, 118, 54, 0, c); daire(192, 256, 46, b); daire(192, 256, 21, z); daire(206, 242, 9, c); break;   // göz
      case 5: elips(170, 320, 112, 80, 0, a); g.fillStyle = a; g.fillRect(90, 350, 26, 120); g.fillRect(224, 350, 26, 120); daire(276, 210, 60, a); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(276 + s * 54, 190); g.lineTo(276 + s * 44, 118); g.lineTo(276 + s * 6, 158); g.fill(); daire(276 + s * 22, 204, 9, z); } elips(276, 238, 11, 7, 0, b); g.strokeStyle = b; g.lineWidth = 22; g.beginPath(); g.moveTo(64, 320); g.quadraticCurveTo(0, 220, 60, 150); g.stroke(); break;   // kedi
      case 6: for (let i = 0; i < 9; i++) { const x = 40 + R() * 300, y = 60 + R() * 330, q = 26 + R() * 26; g.strokeStyle = d; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, (y + 512) / 2, 192, 512); g.stroke(); for (let k = 0; k < 6; k++) elips(x + Math.cos(k * 1.047) * q, y + Math.sin(k * 1.047) * q, q * .72, q * .42, k * 1.047, PAL[1 + i % 3]); daire(x, y, q * .42, z); } break;   // çiçekler
      default: for (let i = 0; i < 16; i++) { const x = i % 4 * 96, y = Math.floor(i / 4) * 128; g.fillStyle = PAL[1 + Math.floor(R() * 4)]; if (i % 3 === 0) g.fillRect(x, y, 96, 128); else if (i % 3 === 1) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 96, y + 128); g.lineTo(x, y + 128); g.fill(); } else elips(x + 48, y + 64, 44, 58, 0, g.fillStyle); }   // geometrik
    }
  });
  return malz({ map: t.map });   // tabela gibi parlamaz, güneşten ve lambadan ışık alır
}
export async function tabelaKur(o, binalar, dolu) {
  const M = {}, al = k => M[k] ??= MARKA[k](), kap = new Set(), ekle = (ad, p, b, tur, uzun = .5) => {
    if (!b) return; const m = marka(ad), duvarlar = [duvar(b, p, 4, 1, uzun) || duvar(b, p, 1.5), duvar(b, p, 4, -1, uzun) || duvar(b, p, 1.5, -1)].filter(Boolean); if (!duvarlar.length) return; const k = b.id + (m || ad); if (kap.has(k)) return; kap.add(k);
    const mat = m ? al(m) : tuval(512, 112, (g, W, H) => tur === 'gece' ? neon(g, ad, W, H, '#ff5ac0', '#1c0f2a') : (g.fillStyle = tur === 'yurt' ? '#1d4a94' : '#6f4208', g.fillRect(0, 0, W, H), yaz(g, ad, W / 2, H / 2 + 3, W - 36, 70, '#fff'))), oran = m === 'lidl' ? 1 : m === 'biedronka' ? 5 : m ? 4 : 4.57;
    for (const w of duvarlar) {
      const en = Math.min(w.L * .95, m === 'lidl' ? 5 : m === 'zabka' ? 8 : 12), boy = en / oran; as(o, w, mat, en, boy, Math.max(boy / 2 + .4, Math.min(b.h - boy / 2 - .3, 4.4)));
      if (m === 'zabka' || m === 'nano') as(o, w, serit, Math.min(w.L * .95, 11), .45, 3);
    }
  }, serit = new THREE.MeshBasicMaterial({ color: 0x1f5210 });
  for (const y of o.dizin.ozel) ekle(y.ad, y.ad === 'Czupito' ? [-1234, -227] : y.p /* kaydı köşede; tabela Piotrkowska cephesine */, binalar.get(y.bina), y.tur, y.tur === 'kafe' || y.ad === 'Czupito' ? 0 : .5);
  const L = [...binalar.values()]; for (const z of o.veri) for (const m of z.mekanlar) if (marka(m.ad) && !o.dizin.ozel.some(y => marka(y.ad) === marka(m.ad) && Math.hypot(y.p[0] - m.p[0], y.p[1] - m.p[1]) < 30)) { let en = null; for (const b of L) { const d = Math.abs(b.p[0][0] - m.p[0]) + Math.abs(b.p[0][1] - m.p[1]); if (d > 220) continue; const w = duvar(b, m.p); if (w && (!en || w.d < en.d)) en = { d: w.d, b }; } if (en) ekle(m.ad, m.p, en.b); }
  const [mur, foto] = await Promise.all(['muraller', 'mural-foto'].map(async a => (await fetch(`harita/${a}.json`)).json())); let n = 0; const yukle = new THREE.TextureLoader();
  mur.forEach((m, i) => { const b = binalar.get(m.bina), f = foto[m.bina], w = b && b.h > 5 && (f && gercekDuvar(b, m.p, dolu) || duvar(b, m.p, 5) || duvar(b, m.p, 3)); if (!w) return; const oran = f ? f[1] : .75, boy = Math.min(b.h - 1.2, w.L * .92 / oran, f ? 60 : 24), k = as(o, w, f ? malz({ color: 0x8d8a84 }) : resim(i), boy * oran, boy, b.h - boy / 2 - .5); k.userData.mural = m; n++;
    if (f) yukle.load(`murallar/${f[0]}.jpg`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; k.material.map = t; k.material.color.set(0xffffff); k.material.needsUpdate = true; o.ciz(); }); });
  o.muralSayisi = n; o.muraller = mur; o.ciz();
}
