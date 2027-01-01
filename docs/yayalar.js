// Yaya yollarında yürüyen sokak insanları: yalnız oyuncunun 150 m çevresinde, sabit havuzla.
// Yolu yaya geçidinden geçerler: ışık varsa yeşili, yoksa arabanın durmasını beklerler.
import * as THREE from 'three';
import { HAFIF } from './malzeme.js';

const YAYA_TUR = /^(footway|pedestrian|path|living_street)$/;
const SAYI = HAFIF ? 24 : 34;
const YARICAP = 150;
const H = 50;
const EK_UST = ['#c8372d', '#2f62b8', '#2c8a57', '#e0a03a', '#6b4aa0', '#30343f', '#c7684b', '#3a7d8c', '#8c536e', '#58704a', '#b58d52', '#4c566a'];

const dk = p => Math.round(p[0]) + ',' + Math.round(p[1]);

function nokta(e, s) {
  let i = 1;
  while (i < e.u.length - 1 && e.u[i] < s) i++;
  const u0 = e.u[i - 1], du = e.u[i] - u0 || 1, t = Math.max(0, Math.min(1, (s - u0) / du));
  const a = e.p[i - 1], b = e.p[i];
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  return [a[0] + dx * t, a[1] + dy * t, dx / L, dy / L];
}

// Yürüme ağı: yaya yolları ve (varsa) yaya geçitleri. Geçidin ucu bir kaldırımın ortasına da bağlanabilir.
export function yayaAg(veri, trafik) {
  const gecitler = trafik?.gecitler || [];
  const yollar = [], dugum = new Map(), izgara = new Map();
  const ekle = e => { for (const key of [dk(e.p[0]), dk(e.p[e.p.length - 1])]) { const arr = dugum.get(key); if (arr) arr.push(e); else dugum.set(key, [e]); } };
  for (const z of veri) {
    for (const y of z.yollar) {
      const k = y.tur.replace('_link', '');
      if (!YAYA_TUR.test(k) || y.p.length < 2) continue;
      let L = 0;
      const u = [0];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < y.p.length; i++) {
        const pt = y.p[i];
        if (pt[0] < x0) x0 = pt[0]; if (pt[0] > x1) x1 = pt[0];
        if (pt[1] < y0) y0 = pt[1]; if (pt[1] > y1) y1 = pt[1];
        if (i) u.push(L += Math.hypot(pt[0] - y.p[i - 1][0], pt[1] - y.p[i - 1][1]));
      }
      if (L < 3) continue;
      const e = { p: y.p, u, L, genis: k === 'pedestrian' || k === 'living_street' };
      yollar.push(e);
      ekle(e);
      for (let gx = Math.floor(x0 / H); gx <= Math.floor(x1 / H); gx++) {
        for (let gy = Math.floor(y0 / H); gy <= Math.floor(y1 / H); gy++) {
          const key = gx + ',' + gy;
          let arr = izgara.get(key);
          if (!arr) izgara.set(key, arr = []);
          arr.push(e);
        }
      }
    }
  }

  const gec = gecitler.filter(g => g.P).map(g => ({ p: g.P, u: g.u, L: g.L, r: g.r, dar: true }));
  // Geçit çizgisi olmadan yolu kesen yaya yolları: orada da kenarda beklenir
  if (trafik) for (const e of yollar) for (const r of trafik.kesenler(e)) { (e.r ||= []).push(r); gecitler.push({ r: [r] }); }
  for (const e of gec) ekle(e);
  for (const e of gec) for (const uc of [0, 1]) {
    const q = e.p[uc ? e.p.length - 1 : 0]; let en = null;
    for (const f of izgara.get(Math.floor(q[0] / H) + ',' + Math.floor(q[1] / H)) || []) for (let i = 1; i < f.p.length; i++) {
      const a = f.p[i - 1], b = f.p[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), m = Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]), s = f.u[i - 1] + (f.u[i] - f.u[i - 1]) * t;
      if (m < 1.8 && s > .8 && s < f.L - .8 && (!en || m < en[0])) en = [m, f, s];
    }
    if (en) { (en[1].ek ||= []).push({ s: en[2], e, yon: uc ? -1 : 1 }); (e.uc ||= [])[uc] = { e: en[1], s: en[2] }; }
  }
  for (const e of gec) for (const q of [e.p[0], e.p[e.p.length - 1]]) for (const f of dugum.get(dk(q))) f.yakin = true;
  for (const e of yollar) if (e.ek) e.yakin = true;   // yaya geçidine çıkan yollar
  return { yollar, dugum, izgara, gec };
}

export function yayaKur({ o, karakterYap, adim, SEC, golge, trafik }) {
  const { yollar, dugum, izgara } = yayaAg(o.veri, trafik?.ag);
  const grup = new THREE.Group();
  grup.visible = false;
  o.sahne.add(grup);

  const yayalar = [];
  for (let i = 0; i < SAYI; i++) {
    const gorunum = {
      ten: SEC.ten[(i * 3) % SEC.ten.length],
      sac: SEC.sac[(i * 7 + 1) % SEC.sac.length],
      ust: EK_UST[i % EK_UST.length],
      alt: SEC.alt[(i * 5 + 2) % SEC.alt.length],
      bas: i % 5 === 0 ? 'Bere' : i % 7 === 0 ? 'Şapka' : 'Saç',
    };
    gorunum.cins = SEC.cins[Math.floor(Math.random() * 2)]; gorunum.boy = gorunum.cins === 'Kadın' ? SEC.boy[Math.floor(Math.random() * 3)] : 'Kısa';
    const g = karakterYap(gorunum, false);
    g.add(golge(.48));
    g.visible = false;
    grup.add(g);
    yayalar.push({
      g, e: null, s: 0, yon: 1, yan: 0,
      hiz: 2.3 + (i * 37 % 15) * .1,
      x: 0, y: 0, aci: 0, faz: i * 1.1, ox: 0, oy: 0, r: null, gecis: false, geri: i % 4 * .45, son: 0,
    });
  }

  let havuz = [], gecitli = [], sonX = 1e9, sonY = 1e9;
  const r2Max = YARICAP * YARICAP;

  function cevreYollar(cx, cy) {
    const gordu = new Set(), sonuc = [];
    const gx0 = Math.floor((cx - YARICAP) / H), gx1 = Math.floor((cx + YARICAP) / H);
    const gy0 = Math.floor((cy - YARICAP) / H), gy1 = Math.floor((cy + YARICAP) / H);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        const hucre = izgara.get(gx + ',' + gy);
        if (!hucre) continue;
        for (const e of hucre) {
          if (gordu.has(e)) continue;
          gordu.add(e);
          let yakin = false;
          for (let i = 1; i < e.p.length; i++) {
            const a = e.p[i - 1], b = e.p[i], dx = b[0] - a[0], dy = b[1] - a[1];
            const t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / (dx * dx + dy * dy || 1)));
            if ((a[0] + dx * t - cx) ** 2 + (a[1] + dy * t - cy) ** 2 <= r2Max) { yakin = true; break; }
          }
          if (yakin) sonuc.push(e);
        }
      }
    }
    return sonuc;
  }

  const birak = p => { p.r?.yaya.delete(p); p.r = null; p.gecis = false; };
  function yerlestir(p, cx, cy, disHalka) {
    birak(p); p.ox = p.oy = 0;
    if (!havuz.length) { p.e = null; p.g.visible = false; return; }
    let en = null;
    for (let deneme = 0; deneme < 8; deneme++) {
      const H = gecitli.length && Math.random() < .5 ? gecitli : havuz, e1 = H[(Math.random() * H.length) | 0], e2 = H[(Math.random() * H.length) | 0];
      const e = e2.L > e1.L ? e2 : e1;
      const s = Math.random() * e.L;
      const [x, y, dx, dy] = nokta(e, s);
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 > (YARICAP - 5) ** 2 || e.r?.some(r => s > r.a - 2 && s < r.b + 2)) continue;
      en = { e, s, x, y, dx, dy };
      if (!disHalka || d2 >= 42 * 42) break;
    }
    if (!en) { p.e = null; p.g.visible = false; return; }
    p.e = en.e;
    p.s = en.s;
    p.yon = Math.random() < .5 ? 1 : -1;
    p.yan = (Math.random() - .5) * (en.e.genis ? 4.2 : 1.0);
    p.x = en.x - en.dy * p.yan;
    p.y = en.y + en.dx * p.yan;
    p.aci = Math.atan2(en.dx * p.yon, -en.dy * p.yon);
    p.g.position.set(p.x, .14, -p.y);
    p.g.rotation.y = p.aci;
  }

  // Kaldırım kenarında bekler, sıra gelince yola adım atar. Yürünebilecek metreyi verir
  function gecit(p, m) {
    const e = p.e;
    if (p.r) {
      const uzak = p.yon > 0 ? p.s > p.r.b + .3 : p.s < p.r.a - .3;
      if (uzak) birak(p); else if (p.gecis) return m;
    }
    for (const r of e.r) {
      if (p.s > r.a && p.s < r.b) { birak(p); p.r = r; r.yaya.add(p); p.gecis = true; return m; }   // geçişin devamı başka bir yol parçasında
      const kal = p.yon > 0 ? r.a - .7 - p.geri - p.s : p.s - r.b - .7 - p.geri;
      if (kal > m || (p.yon > 0 ? p.s > r.a : p.s < r.b)) continue;
      if (p.r !== r) { birak(p); p.r = r; r.yaya.add(p); }
      if (trafik.gecebilir(r)) { p.gecis = true; return m; }
      return Math.max(0, Math.min(m, kal));
    }
    return m;
  }
  // Girilecek parça hemen yolla başlıyorsa önce geçiş sırası beklenir
  const girer = (p, e, yon, s = yon > 0 ? 0 : e.L) => { const r = !p.gecis && e.r?.find(r => s > r.a - .7 && s < r.b + .7); return !r || trafik.gecebilir(r); };
  function ilerle(p, m) {
    if (p.e.r) { m = gecit(p, m); if (!m) return 0; }
    const s0 = p.s; p.s += m * p.yon; p.son -= m;
    // yanından geçilen yaya geçidine dönülebilir
    if (p.e.ek && p.son <= 0) for (const k of p.e.ek) if ((k.s - s0) * (k.s - p.s) <= 0 && Math.random() < .7 && girer(p, k.e, k.yon)) {
      p.e = k.e; p.yon = k.yon; p.s = k.yon > 0 ? 0 : k.e.L; p.yan = Math.max(-1.1, Math.min(1.1, p.yan)); p.son = 12; return m;
    }
    let guven = 4;
    while ((p.s < 0 || p.s > p.e.L) && guven-- > 0) {
      const son = p.s > p.e.L;
      const fazla = son ? p.s - p.e.L : -p.s;
      const uc = son ? p.e.p[p.e.p.length - 1] : p.e.p[0];
      const [, , dx0, dy0] = nokta(p.e, son ? p.e.L : 0);
      const vx = dx0 * p.yon, vy = dy0 * p.yon;
      const orta = p.e.uc?.[son ? 1 : 0];
      if (orta && !girer(p, orta.e, 1, orta.s)) { p.s = son ? p.e.L : 0; return 0; }
      if (orta) { birak(p); const [, , qx, qy] = nokta(orta.e, orta.s), c = qx * vx + qy * vy; p.e = orta.e; p.s = orta.s; p.yon = Math.abs(c) > .3 ? Math.sign(c) : Math.random() < .5 ? 1 : -1; p.son = 12; return m; }
      let sec = null, enPuan = -1e9;
      for (const e of dugum.get(dk(uc)) || []) {
        if (e === p.e) continue;
        const bas = dk(e.p[0]) === dk(uc);
        const [, , qx, qy] = nokta(e, bas ? 0 : e.L);
        const y = bas ? 1 : -1;
        const c = (qx * vx + qy * vy) * y;
        if (c > -.35) {
          const puan = c + Math.random() * .9 + (e.dar && p.son <= 0 ? .7 : 0);
          if (puan > enPuan) { enPuan = puan; sec = { e, y }; }
        }
      }
      if (!sec) {
        p.yon *= -1;
        p.s = Math.max(0, Math.min(p.e.L, son ? p.e.L - fazla : fazla));
        return m;
      }
      if (!girer(p, sec.e, sec.y)) { p.s = son ? p.e.L : 0; return 0; }
      birak(p);
      p.e = sec.e;
      p.yon = sec.y;
      p.yan = Math.max(-2.1, Math.min(2.1, p.yan * (sec.e.genis ? 1 : .35)));
      p.s = sec.y > 0 ? Math.min(fazla, sec.e.L) : Math.max(0, sec.e.L - fazla);
      if (sec.e.r) return m;
    }
    return m;
  }

  function kare(dt, ben, gizle) {
    if (gizle || !yollar.length) { grup.visible = false; return; }
    grup.visible = true;
    const cx = ben.x, cy = ben.y;
    if ((cx - sonX) ** 2 + (cy - sonY) ** 2 > 25 * 25) {
      sonX = cx; sonY = cy;
      havuz = cevreYollar(cx, cy); gecitli = havuz.filter(e => e.yakin);
    }
    const oran = innerWidth / Math.max(1, innerHeight);
    const ekranR = o.olcek * Math.hypot(1.85, oran) + 16;
    // Göz hizasında kuş bakışı hedefi yerinde kalır; görünürlük oyuncunun çevresine göredir
    const gz = !!o.goz?.etkin, ekranR2 = gz ? r2Max : ekranR * ekranR;
    const hx = gz ? cx : o.hedef.x, hz = gz ? -cy : o.hedef.z;

    for (const p of yayalar) {
      if (!p.e || (p.x - cx) ** 2 + (p.y - cy) ** 2 > r2Max) {
        yerlestir(p, cx, cy, p.e !== null);
        if (!p.e) continue;
      }
      const e0 = p.e, yol = ilerle(p, p.hiz * dt);
      const [x, y, dx, dy] = nokta(p.e, p.s), nx = x - dy * p.yan, ny = y + dx * p.yan;
      if (p.e !== e0 || Math.hypot(nx + p.ox - p.x, ny + p.oy - p.y) > yol + .15) { p.ox = p.x - nx; p.oy = p.y - ny; }   // yol değişince yer sıçramaz, yumuşakça kayar
      const az = Math.exp(-dt * 2.5); p.ox *= az; p.oy *= az;
      p.x = nx + p.ox; p.y = ny + p.oy;
      if ((p.x - cx) ** 2 + (p.y - cy) ** 2 > r2Max) {
        yerlestir(p, cx, cy, true);
        if (!p.e) continue;
      }
      const gorunur = (p.x - hx) ** 2 + (-p.y - hz) ** 2 <= ekranR2;
      p.g.visible = gorunur;
      if (!gorunur) continue;
      const hedefAci = Math.atan2(dx * p.yon, -dy * p.yon);
      let fark = hedefAci - p.aci;
      fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      p.aci += fark * Math.min(1, dt * 8);
      p.faz += yol * 3.1;
      p.g.position.set(p.x, .14, -p.y);
      p.g.rotation.y = p.aci;
      adim(p.g, yol ? p.faz : 0, yol ? .65 : 0);
    }
  }

  return { kare, yayalar, grup };
}
