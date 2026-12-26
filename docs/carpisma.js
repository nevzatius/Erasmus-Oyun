export function carpismaKur(veri) {
  const H = 40, binaI = new Map(), yolI = new Map(), binalar = new Map(), an = (x, y) => Math.floor(x / H) + ',' + Math.floor(y / H);
  function izgara(I, x0, y0, x1, y1, n) { for (let x = Math.floor(x0 / H); x <= Math.floor(x1 / H); x++) for (let y = Math.floor(y0 / H); y <= Math.floor(y1 / H); y++) { const k = x + ',' + y; I.get(k)?.push(n) ?? I.set(k, [n]); } }
  for (const z of veri) {
    for (const b of z.binalar) { binalar.set(b.id, b); if (b.tur === 'roof') continue; const X = b.p.map(p => p[0]), Y = b.p.map(p => p[1]); izgara(binaI, Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y), b); }
    for (const y of z.yollar) for (let i = 1; i < y.p.length; i++) { const a = y.p[i - 1], b = y.p[i]; izgara(yolI, Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3, [a, b]); }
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
        if (dolu(...q) || (!iceride && !acik([x, y], q))) continue;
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

  function adimAt(ben, dx, dy, goz) {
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
  return { binalar, binada, dolu, kenar, yakinYol, adimAt, kurtar, inis, acik };
}
