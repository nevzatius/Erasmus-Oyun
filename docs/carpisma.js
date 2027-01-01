import { yolGen, YAYA } from './yollar.js';
// Arabanın yerdeki kutusu: merkez, ileri yön, yarım boy, yarım en
export const arabaKutu = (x, y, aci, [b, e]) => ({ x, y, c: Math.sin(aci), s: -Math.cos(aci), b, e });
// Hareket edenin biçimi: ileri yön boyunca daireler [kayma, yarıçap]
const SEKIL = { yaya: [[0, .35]], bisiklet: [[0, .5]], araba: [[-1.5, .95], [0, .95], [1.5, .95]] };

export function carpismaKur(veri) {
  const H = 40, binaI = new Map(), yolI = new Map(), binalar = new Map(), an = (x, y) => Math.floor(x / H) + ',' + Math.floor(y / H);
  function izgara(I, x0, y0, x1, y1, n) { for (let x = Math.floor(x0 / H); x <= Math.floor(x1 / H); x++) for (let y = Math.floor(y0 / H); y <= Math.floor(y1 / H); y++) { const k = x + ',' + y; I.get(k)?.push(n) ?? I.set(k, [n]); } }
  for (const z of veri) {
    for (const b of z.binalar) { binalar.set(b.id, b); if (b.tur === 'roof') continue; const X = b.p.map(p => p[0]), Y = b.p.map(p => p[1]); izgara(binaI, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), b); }
    for (const y of z.yollar) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; izgara(yolI, Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3, [a, b, /footway|path|cycleway|steps/.test(y.tur), yolGen(y) / 2, YAYA.test(y.tur) ? .15 : .2 + Math.min(yolGen(y), 15) / 200]); }
  }
  const ic = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const parca = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y), a[0] + t * dx, a[1] + t * dy]; };
  const binada = (x, y) => (binaI.get(an(x, y)) || []).find(b => ic(x, y, b.p) && !b.delik?.some(d => ic(x, y, d)));
  // Yol çizgisi binanın içinden geçiyorsa orası kapı geçididir (kamienica avluları)
  const dolu = (x, y) => binada(x, y) && !(yolI.get(an(x, y)) || []).some(s => parca(x, y, s[0], s[1])[0] < 2.6);
  const kenar = (x, y, p) => Math.min(...p.map((a, i) => parca(x, y, a, p[(i + 1) % p.length])[0]));
  function yakinYol(x, y, sinir = Infinity) {
    let en = null; const cx = Math.floor(x / H), cy = Math.floor(y / H);
    for (let r = 0; r < 6 && (r - 1) * H < sinir; r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        for (const s of yolI.get(cx + i + ',' + (cy + j)) || []) {
          const d = parca(x, y, ...s);
          if (d[0] <= sinir && (!en || d[0] < en[0]) && !binada(d[1], d[2])) en = d;
        }
      }
      if (sinir === Infinity && en) break;
    }
    return en ? [en[1], en[2]] : sinir === Infinity ? [x, y] : null;
  }

  const yakinDuvar = (x, y) => dolu(x + .9, y) || dolu(x - .9, y) || dolu(x, y + .9) || dolu(x, y - .9);
  function acik([x, y], [u, v]) {
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / .25));
    for (let i = 0; i <= n; i++) if (dolu(x + (u - x) * i / n, y + (v - y) * i / n)) return false;
    return true;
  }

  // İnişte park yeri arama. Önce aracın yanını, sonra daha kısa adımları dene.
  function inis(x, y, r, araclar) {
    const iceride = dolu(x, y);
    let yedek;
    for (let d = Math.min(r, 4.9); d > 0; d -= .5) {
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        const q = [x + d * Math.cos(a), y + d * Math.sin(a)];
        if (dolu(...q) || arabada(...q) || (!iceride && !acik([x, y], q))) continue;
        yedek ??= q;
        if (!yakinDuvar(...q) && !araclar.some(v => Math.hypot(v.x - q[0], v.y - q[1]) < 1.5)) return q;
      }
    }
    return yedek || [x, y];
  }

  // Normal hareketten bağımsız çalışır, tuşa basmak gerekmez.
  function cikisAra(x, y) {
    for (let r = .25; r <= 15; r += .25) {
      for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16, u = x + r * Math.cos(a), v = y + r * Math.sin(a);
        if (!dolu(u, v)) return [u, v];
      }
    }
    return null;
  }
  function kurtar(ben, dt) {
    const { x, y } = ben;
    if (!dolu(x, y)) { ben.kacis = null; return false; }
    if (ben.kacis?.x !== x || ben.kacis?.y !== y) ben.kacis = { x, y, hedef: cikisAra(x, y) };
    if (!ben.kacis.hedef) return false;
    const [u, v] = ben.kacis.hedef;
    const k = Math.min(1, dt * 18 / Math.hypot(u - x, v - y));
    ben.kacis.x = ben.x = x + (u - x) * k;
    ben.kacis.y = ben.y = y + (v - y) * k;
    return true;
  }

  /* ---------- park hâlindeki arabalar ---------- */
  const AH = 8, arabaI = new Map(), ai = (i, j) => i * 65536 + j; let gezenler = () => [];
  function arabaKoy(kutular, f) { for (const k of kutular) { const n = ai(Math.floor(k.x / AH), Math.floor(k.y / AH)); arabaI.get(n)?.push(k) ?? arabaI.set(n, [k]); } if (f) gezenler = f; }
  // Noktanın kutuya uzaklığı (içerideyse eksi) ve kutudan çıkış yönü
  function kutuya(x, y, k) {
    const dx = x - k.x, dy = y - k.y, u = dx * k.c + dy * k.s, v = dy * k.c - dx * k.s, pu = Math.abs(u) - k.b, pv = Math.abs(v) - k.e;
    let d, nu, nv;
    if (pu > 0 && pv > 0) { d = Math.hypot(pu, pv); nu = Math.sign(u) * pu / d; nv = Math.sign(v) * pv / d; }
    else if (pu > pv) { d = pu; nu = u < 0 ? -1 : 1; nv = 0; } else { d = pv; nu = 0; nv = v < 0 ? -1 : 1; }
    return [d, nu * k.c - nv * k.s, nu * k.s + nv * k.c];
  }
  const yakinArabalar = (x, y) => { const L = gezenler().filter(k => Math.abs(k.x - x) < AH && Math.abs(k.y - y) < AH), a = Math.floor(x / AH), b = Math.floor(y / AH); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const h = arabaI.get(ai(i, j)); if (h) L.push(...h); } return L; };
  const arabaSil = k => { const L = arabaI.get(ai(Math.floor(k.x / AH), Math.floor(k.y / AH))), i = L ? L.indexOf(k) : -1; if (i >= 0) L.splice(i, 1); };
  // En yakın araba: [uzaklık, kutu]
  const yakinAraba = (x, y, sinir) => { let en = null; for (const k of yakinArabalar(x, y)) { if (k.trafik) continue; const d = kutuya(x, y, k)[0]; if (d < sinir && (!en || d < en[0])) en = [d, k]; } return en; };
  // Yerin yüksekliği: yol ve kaldırım çimenden biraz yüksektir
  const zeminY = (x, y) => { let h = .06; for (const s of yolI.get(an(x, y)) || []) { const m = parca(x, y, s[0], s[1])[0]; if (m < s[3]) h = Math.max(h, s[4]); else if (!s[2] && m < s[3] + 2.4) h = Math.max(h, .13); } return h; };
  const arabada = (x, y, r = .35) => yakinArabalar(x, y).some(k => kutuya(x, y, k)[0] < r);
  function enDerin(x, y, aci, sekil, L) {
    let en = [0, 0, 0]; const c = Math.sin(aci), s = -Math.cos(aci);
    for (const [m, r] of sekil) for (const k of L) { const q = kutuya(x + c * m, y + s * m, k); if (r - q[0] > en[0]) en = [r - q[0], q[1], q[2]]; }
    return en;
  }
  const arabaDerin = ben => enDerin(ben.x, ben.y, ben.aci || 0, SEKIL[ben.arac?.tur || 'yaya'], yakinArabalar(ben.x, ben.y))[0];
  // Arabaya giren oyuncuyu dışarı iter: yandan değince boyunca kayar, karşıdan gelince durur.
  // (x0, y0) önceki yer: itmek işe yaramazsa ve durum kötüleştiyse oraya dönülür, böylece içeride sıkışılmaz.
  function arabaIt(ben, x0 = ben.x, y0 = ben.y) {
    const L = yakinArabalar(ben.x, ben.y); if (!L.length) return;
    const sekil = SEKIL[ben.arac?.tur || 'yaya'], aci = ben.aci || 0; let x = ben.x, y = ben.y, d = enDerin(x, y, aci, sekil, L);
    for (let i = 0; i < 6 && d[0] > 1e-4; i++) { const m = Math.min(d[0], .6) + 1e-4, u = x + d[1] * m, v = y + d[2] * m; if (dolu(u, v)) break; x = u; y = v; d = enDerin(x, y, aci, sekil, L); }
    if (d[0] > 1e-3 && d[0] > enDerin(x0, y0, aci, sekil, L)[0] + 1e-4) { x = x0; y = y0; }
    ben.x = x; ben.y = y;
  }
  // Kutu, araçların ve yayaların kullandığı yol çizgilerini açık bırakıyor mu?
  function yolAcik(k) {
    const gordu = new Set();
    for (const i of [-4, 4]) for (const j of [-4, 4]) for (const s of yolI.get(an(k.x + i, k.y + j)) || []) {
      if (gordu.has(s)) continue; gordu.add(s);
      const [a, b, yaya] = s, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, t = (k.x - a[0]) * tx + (k.y - a[1]) * ty;
      for (let m = Math.max(0, t - 4.5); m <= Math.min(L, t + 4.5); m += .5) if (kutuya(a[0] + tx * m, a[1] + ty * m, k)[0] < (yaya ? .5 : 1.25)) return false;
    }
    return true;
  }

  function adimAt(ben, dx, dy, goz) {
    const { x, y } = ben; duvarAdim(ben, dx, dy, goz);
    if (!ben.oda && (ben.x !== x || ben.y !== y)) arabaIt(ben, x, y);
  }
  function duvarAdim(ben, dx, dy, goz) {
    const { x, y, oda } = ben;
    function dene(u, v) {
      if (oda) {
        const { W, D, engel } = oda;
        if (Math.abs(u) > W / 2 - .8 || v > D / 2 - .8 || v < -D / 2 + .5 ||
            engel.some(e => u > e[0] && u < e[2] && -v > e[1] && -v < e[3])) return false;
      } else if (dolu(u, v) || (goz && yakinDuvar(u, v) && !yakinDuvar(x, y))) return false;
      ben.x = u; ben.y = v;
      return true;
    }
    if (dene(x + dx, y + dy)) return;
    // Eğik cephelerde hareketin duvara paralel bileşenini koru.
    const b = !oda && binada(x + dx, y + dy);
    if (b) {
      let en = Infinity, sx = 0, sy = 0;
      for (const p of [b.p, ...(b.delik || [])]) for (let i = 0; i < p.length; i++) {
        const a = p[i], q = p[(i + 1) % p.length], d = parca(x, y, a, q)[0];
        const u = q[0] - a[0], v = q[1] - a[1], l2 = u * u + v * v;
        if (!l2 || d >= en) continue;
        const k = (dx * u + dy * v) / l2;
        en = d; sx = u * k; sy = v * k;
      }
      if (Math.hypot(sx, sy) > .0001 && dene(x + sx, y + sy)) return;
    }
    if (dx && dene(x + dx, y)) return;
    if (dy) dene(x, y + dy);
  }
  return { binalar, binada, dolu, kenar, yakinYol, adimAt, kurtar, inis, acik, arabaKoy, arabaSil, yakinAraba, zeminY, arabada, arabaDerin, arabaIt, yolAcik };
}
