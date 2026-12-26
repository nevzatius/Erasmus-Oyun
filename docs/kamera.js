// Dört yönlü kamera döndürme: 90 derece adımlarla 0,35 sn yumuşak geçiş, Q/R, sağ sürükleme ve ekran düğmeleri.
const SURE = .35;
const SURUKLE_ADIM = 120;
const ACILAR = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

export function kameraKur({ YON, ortam, tuval, lambalar, ciz }) {
  const x0 = YON.x, y0 = YON.y, z0 = YON.z;
  let adim = 0, bakis = 0, basAci = 0, fark = 0, t = 1, donuyor = false, icerde = !!ortam.icerde;
  let sagId = null, sagX = 0;

  function uygula(aci) {
    const c = Math.cos(aci), s = Math.sin(aci);
    YON.set(x0 * c + z0 * s, y0, -x0 * s + z0 * c);
    lambalar.bakisAyarla(YON);
  }

  function don(yon) {
    if (ortam.icerde || window.oyun?.goz?.etkin) return;
    const s = Math.sign(yon);
    if (!s) return;
    adim = (adim + s + 4) & 3;
    const hedefAci = ACILAR[adim];
    basAci = bakis;
    fark = Math.atan2(Math.sin(hedefAci - basAci), Math.cos(hedefAci - basAci));
    if (Math.abs(fark) < 1e-6) { bakis = hedefAci; donuyor = false; t = 1; uygula(bakis); ciz(); return; }
    if (Math.abs(Math.abs(fark) - Math.PI) < 1e-5) fark = s * Math.PI;
    t = 0;
    donuyor = true;
    ciz();
  }

  // Ekranda iki küçük yuvarlak düğme (sola / sağa 90 derece)
  const kutu = document.createElement('div');
  kutu.className = 'donKutu';
  const dugmeYap = (simge, sinif, etiket, ipucu, yon) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'donBtn ' + sinif;
    b.textContent = simge;
    b.title = ipucu;
    b.setAttribute('aria-label', etiket);
    b.onclick = () => { don(yon); b.blur(); };
    return b;
  };
  kutu.append(
    dugmeYap('⟲', 'donSol', 'Kamerayı sola döndür', 'Sola döndür (Q)', -1),
    dugmeYap('⟳', 'donSag', 'Kamerayı sağa döndür', 'Sağa döndür (R)', 1),
  );
  kutu.hidden = icerde;
  document.body.append(kutu);

  function icerdeAyarla(ic) {
    const yeni = !!ic;
    if (yeni === icerde) return false;
    icerde = yeni;
    kutu.hidden = icerde;
    if (icerde) {
      if (donuyor) { bakis = ACILAR[adim]; donuyor = false; t = 1; }
      if (sagId !== null) { sagId = null; tuval.classList.remove('tut'); }
      uygula(0);
    } else {
      bakis = ACILAR[adim];
      uygula(bakis);
    }
    ciz();
    return true;
  }

  function kare(dt) {
    if (ortam.icerde !== icerde) { icerdeAyarla(ortam.icerde); return true; }
    if (!donuyor || icerde) return false;
    t = Math.min(1, t + Math.max(0, dt) / SURE);
    if (t >= 1) {
      bakis = ACILAR[adim];
      donuyor = false;
    } else {
      const e = 1 - (1 - t) ** 3;
      bakis = basAci + fark * e;
    }
    uygula(bakis);
    return true;
  }

  function sagBas(e) {
    if (e.button !== 2) return false;
    if (ortam.icerde) return true;
    tuval.setPointerCapture(e.pointerId);
    sagId = e.pointerId;
    sagX = e.clientX;
    tuval.classList.add('tut');
    return true;
  }

  function sagSurukle(e) {
    if (e.pointerId !== sagId) return false;
    if (ortam.icerde || (e.pointerType === 'mouse' && !(e.buttons & 2))) { sagBirak(e); return true; }
    let d = e.clientX - sagX;
    while (Math.abs(d) >= SURUKLE_ADIM) {
      const s = Math.sign(d);
      don(s);
      sagX += s * SURUKLE_ADIM;
      d = e.clientX - sagX;
    }
    return true;
  }

  function sagBirak(e) {
    if (e.pointerId !== sagId) return false;
    sagId = null;
    tuval.classList.remove('tut');
    return true;
  }

  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ortam.icerde) return;
    const h = e.target;
    if (h && (h.tagName === 'INPUT' || h.tagName === 'TEXTAREA' || h.isContentEditable)) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.code === 'KeyQ') don(-1);
    else if (e.code === 'KeyR') don(1);
  });
  addEventListener('blur', () => {
    if (sagId !== null) { sagId = null; tuval.classList.remove('tut'); }
  });

  return {
    don,
    kare,
    icerdeAyarla,
    sagBas,
    sagSurukle,
    sagBirak,
    get bakis() { return ortam.icerde ? 0 : bakis; },
  };
}
