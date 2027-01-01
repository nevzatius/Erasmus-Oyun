// Araba sesleri: silindir ateşlemelerinden örülen motor, vites, kapı, marş, fren, çarpma ve korna. Hazır kayıt kullanılmaz.
// Motor iki katmandır (düşük ve yüksek devir); devir değişince çalma hızı değişir, katmanlar birbirine geçer.
const TIP = {
  maluch: { sil: 2, kaba: .20, govde: [95, 215, 470, 980], parlak: 1.15, ses: 1, korna: [425] },
  fiat125: { sil: 4, kaba: .10, govde: [85, 180, 390, 820], parlak: 1, ses: 1, korna: [405, 505] },
  polonez: { sil: 4, kaba: .09, govde: [78, 170, 360, 760], parlak: .95, ses: 1, korna: [395, 495] },
  zuk: { sil: 4, kaba: .22, govde: [62, 140, 300, 640], parlak: .85, ses: 1.1, korna: [330, 415] },
  yeni: { sil: 4, kaba: .03, govde: [70, 150, 310, 600], parlak: .6, ses: .72, korna: [440, 554] },
  suv: { sil: 4, kaba: .03, govde: [60, 135, 280, 560], parlak: .6, ses: .75, korna: [392, 494] },
};
const DUSUK = 1400, YUKSEK = 3800, tampon = new WeakMap();

// 8 motor çevrimi; dalgalar sondan başa sarar, döngüde kesinti duyulmaz
function katman(ctx, tip, devir) {
  const H = tampon.get(ctx) || tampon.set(ctx, {}).get(ctx), ad = tip + devir; if (H[ad]) return H[ad];
  const A = TIP[tip], sr = ctx.sampleRate, n = 8 * A.sil, ara = 60 / devir * 2 / A.sil, N = Math.round(n * ara * sr), b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0);
  let t = 7 + tip.length * 31 + devir; const rnd = () => (t = t * 16807 % 2147483647) / 2147483647, sil = Array.from({ length: A.sil }, () => 1 + (rnd() - .5) * A.kaba * 2.2), K = Math.min(N, Math.round(.11 * sr)), son = [.030, .015, .008, .004], guc = [1, .75, .42, .22];
  for (let i = 0; i < n; i++) {
    const s0 = Math.round((i + (rnd() - .5) * A.kaba * .22) * ara * sr), a = sil[i % A.sil] * (1 + (rnd() - .5) * A.kaba);
    for (let j = 0; j < K; j++) { const u = j / sr; let v = 0; for (let k = 0; k < 4; k++) v += guc[k] * Math.exp(-u / son[k]) * Math.sin(6.2832 * A.govde[k] * u); v += (rnd() - .5) * .5 * Math.exp(-u / .007); d[((s0 + j) % N + N) % N] += v * a; }
  }
  let ort = 0, g = 0; for (const v of d) ort += v / N; for (let i = 0; i < N; i++) { d[i] -= ort; g += d[i] * d[i] / N; } g = .25 / Math.sqrt(g); for (let i = 0; i < N; i++) d[i] *= g; return H[ad] = b;
}

// Kısa sesler
function vur(ctx, hedef, gurultu, t, { f = 1000, q = 1, v = .2, s = .05, tip = 'bandpass', f2 }) { const k = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); k.buffer = gurultu; fl.type = tip; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + s); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + s); k.connect(fl).connect(g).connect(hedef); k.start(t, Math.random() * .5, s + .02); }
function gum(ctx, hedef, t, f, f2, v, s) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + s); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g).connect(hedef); o.start(t); o.stop(t + s + .02); }
export function kapiSesi(ctx, hedef, G, t) { vur(ctx, hedef, G, t, { f: 2600, q: 3, v: .16, s: .03 }); const k = t + .30; gum(ctx, hedef, k, 120, 48, .5, .16); vur(ctx, hedef, G, k, { f: 520, q: .8, v: .5, s: .09 }); vur(ctx, hedef, G, k + .018, { f: 2100, q: 2, v: .14, s: .04 }); }
export function carpmaSesi(ctx, hedef, G, t, guc) { const v = Math.min(1, guc / 10); gum(ctx, hedef, t, 105, 36, .35 + .5 * v, .22); vur(ctx, hedef, G, t, { f: 700, q: .6, v: .35 + .5 * v, s: .12 + .12 * v }); vur(ctx, hedef, G, t + .01, { f: 2900, q: 4, v: .12 + .2 * v, s: .16 }); if (v > .5) for (let i = 0; i < 4; i++) vur(ctx, hedef, G, t + .07 + i * .05, { f: 2400 + i * 700, q: 6, v: .10, s: .05 }); }
export function kornaSesi(ctx, hedef, t, tip) { for (const f of TIP[tip].korna) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'bandpass'; fl.frequency.value = 1500; fl.Q.value = .7; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.34, t + .015); g.gain.setValueAtTime(.34, t + .32); g.gain.exponentialRampToValueAtTime(.0001, t + .40); o.connect(fl).connect(g).connect(hedef); o.start(t); o.stop(t + .42); } }

// s = { devir, gaz, hiz (işaretli), vites, vt (vites değişiyor mu), fren (m/s²), icinde }
export function motorKur(ctx, hedef, G, tip, mars = true) {
  const A = TIP[tip], t0 = ctx.currentTime, yap = (b, v) => { const k = ctx.createBufferSource(), g = ctx.createGain(); k.buffer = b; k.loop = true; g.gain.value = v; k.connect(g); k.start(t0, Math.random() * .2); return [k, g]; }, suz = (type, f, Q = .7, gain = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.gain.value = gain; return b; };
  const [d, dg] = yap(katman(ctx, tip, DUSUK), 1), [y, yg] = yap(katman(ctx, tip, YUKSEK), 0), ana = ctx.createGain(), kapi = ctx.createGain(), ton = suz('lowpass', 600), govde = suz('peaking', A.govde[1] * 1.3, 1.1, 5), egzoz = ctx.createWaveShaper(), kabin = suz('lowpass', 8000, .5);
  egzoz.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.9) / Math.tanh(1.9)); dg.connect(egzoz); yg.connect(egzoz); egzoz.connect(ton).connect(govde).connect(ana); ana.gain.value = 0;
  const [n, ng] = yap(G, 0), emme = suz('bandpass', 700, .8); ng.connect(emme).connect(ana);                    // emme hırıltısı
  const [r, rg] = yap(G, 0), yol = suz('lowpass', 420, .4); rg.connect(yol).connect(kapi);                       // lastik ve rüzgâr
  const [c, cg] = yap(G, 0), cigl = suz('bandpass', 1150, 5); cg.connect(cigl).connect(kapi);                    // fren çığlığı
  const diz = ctx.createOscillator(), dig = ctx.createGain(); diz.type = 'triangle'; diz.frequency.value = 200; dig.gain.value = 0; diz.connect(dig).connect(kapi); diz.start(t0);   // düz dişli: geri vites
  ana.connect(kapi); kapi.gain.value = 1; kapi.connect(kabin).connect(hedef);
  let calisti = t0 + (mars ? 1.02 : 0), vites = null, patlama = 0;
  if (mars) {   // marş: dişli vınlaması üç dört kez ıkınır, sonra motor tutar
    const o = ctx.createOscillator(), lf = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), f = suz('bandpass', 620, .9), b = t0 + .44; o.type = 'sawtooth'; o.frequency.setValueAtTime(92, b); o.frequency.linearRampToValueAtTime(128, calisti); lf.frequency.value = tip === 'yeni' || tip === 'suv' ? 11 : 7.5; lg.gain.value = .10; g.gain.setValueAtTime(0, t0); g.gain.setValueAtTime(0, b); g.gain.linearRampToValueAtTime(.16, b + .03); g.gain.setValueAtTime(.16, calisti - .03); g.gain.linearRampToValueAtTime(0, calisti + .05); lf.connect(lg).connect(g.gain); lg.gain.setValueAtTime(0, t0); lg.gain.setValueAtTime(.10, b); lg.gain.setValueAtTime(0, calisti); o.connect(f).connect(g).connect(kapi); o.start(b); lf.start(b); o.stop(calisti + .1); lf.stop(calisti + .1);
  }
  return {
    get calisiyor() { return ctx.currentTime >= calisti; },
    kare(s) {
      const t = ctx.currentTime, hiz = Math.abs(s.hiz);
      if (t < calisti) { if (s.gaz > .2 && hiz > .6) calisti = t; else return; }
      const ilk = Math.max(0, 1 - (t - calisti) / .55) * (mars ? 1 : 0), dv = s.devir + 1150 * Math.sin(ilk * Math.PI) * (ilk > 0 ? 1 : 0), x = Math.min(1, Math.max(0, (dv - 900) / 4700)), yuk = s.vt > 0 ? 0 : s.gaz, hava = Math.min(1, Math.max(0, (dv - 1900) / 1900));
      const titre = dv < 1300 ? 1 + Math.sin(t * 21) * A.kaba * .10 + Math.sin(t * 8.3) * A.kaba * .12 : 1;      // rölantide hafif düzensizlik
      d.playbackRate.setTargetAtTime(dv * titre / DUSUK, t, .018); y.playbackRate.setTargetAtTime(dv / YUKSEK, t, .018);
      dg.gain.setTargetAtTime(Math.cos(hava * 1.5708), t, .03); yg.gain.setTargetAtTime(Math.sin(hava * 1.5708), t, .03);
      ton.frequency.setTargetAtTime((420 + x * 1700 + yuk * (500 + x * 2300)) * A.parlak, t, .035);
      ana.gain.setTargetAtTime((.30 + x * .22 + yuk * (.20 + x * .10)) * A.ses, t, s.vt > 0 ? .025 : .05);
      emme.frequency.setTargetAtTime(500 + x * 1300, t, .05); ng.gain.setTargetAtTime(yuk * (.03 + x * .16), t, .05);
      rg.gain.setTargetAtTime(Math.min(1, hiz / 26) ** 1.4 * .55, t, .12); yol.frequency.setTargetAtTime(240 + hiz * 26, t, .12);
      cg.gain.setTargetAtTime(s.fren > 13 && hiz > 4 ? Math.min(.5, (s.fren - 11) * .05) : 0, t, .05); cigl.frequency.setTargetAtTime(900 + hiz * 22, t, .05);
      dig.gain.setTargetAtTime(s.vites < 0 ? Math.min(.10, hiz * .03) : 0, t, .05); diz.frequency.setTargetAtTime(140 + hiz * 95, t, .03);
      kabin.frequency.setTargetAtTime(s.icinde ? 2300 : 7000, t, .1);
      if (vites !== null && s.vites !== vites) {   // kol bir yuvadan çıkar, öbürüne oturur
        const yeni = tip === 'yeni' || tip === 'suv', v = yeni ? .5 : 1; vur(ctx, kapi, G, t, { f: 1500, q: 2.5, v: .16 * v, s: .03 }); vur(ctx, kapi, G, t + (yeni ? .10 : .17), { f: 900, q: 1.6, v: .34 * v, s: .05 }); gum(ctx, kapi, t + (yeni ? .10 : .17), 150, 62, .28 * v, .07);
        if (!yeni && s.vites > vites && dv > 3900 && t > patlama) { patlama = t + 1.5; for (const g of [.05, .13]) vur(ctx, ana, G, t + g, { f: 260, q: .9, v: .5, s: .05 }); }   // gaz kesilince egzozda hafif patırtı
      }
      vites = s.vites;
    },
    kapat(sure = .2, sondur = false) {
      const t = ctx.currentTime, son = sondur ? .5 : sure; for (const p of [d.playbackRate, y.playbackRate]) { p.cancelScheduledValues(t); p.setTargetAtTime(sondur ? .12 : p.value, t, sondur ? .16 : 1); }
      kapi.gain.cancelScheduledValues(t); kapi.gain.setValueAtTime(kapi.gain.value, t); kapi.gain.linearRampToValueAtTime(0, t + son); for (const k of [d, y, n, r, c, diz]) try { k.stop(t + son + .05); } catch { } setTimeout(() => kabin.disconnect(), (son + .2) * 1000);
    },
  };
}
