// Emote'lar: oyuncunun ve odadaki arkadaşların hareketleri. sure 0: yürüyene kadar sürer
export const EMOTE = {
  selam: { ad: 'Selam ver', simge: '👋', sure: 3 }, dans: { ad: 'Dans et', simge: '💃', sure: 0 },
  otur: { ad: 'Otur', simge: '🪑', sure: 0 }, alkis: { ad: 'Alkışla', simge: '👏', sure: 3 },
  gul: { ad: 'Gül', simge: '😂', sure: 3 }, kadeh: { ad: 'Kadeh kaldır', simge: '🍻', sure: 4 },
  kalp: { ad: 'Kalp yap', simge: '❤️', sure: 3 }, uzgun: { ad: 'Üzül', simge: '😢', sure: 3 }
};
export const emoteAdi = s => { const ad = String(s || '').split(':')[0]; return Object.hasOwn(EMOTE, ad) ? ad : ''; };

// adim()'dan sonra çağrılır; ad boşsa emote'un döndürdüğü eklemleri düzeltir
export function pozVer(g, ad, t) {
  const [sb, , sk, sgk] = g.uz, ic = g.ic;   // bacaklar 0-1, kollar 2-3
  if (g.pozda) { sk.rotation.z = sgk.rotation.z = 0; ic.rotation.set(0, 0, 0); g.pozda = false; }
  if (!ad) return;
  g.pozda = true; const s = Math.sin(t * 10);
  if (ad === 'selam') { sgk.rotation.x = -2.8; sgk.rotation.z = s * .4; }
  else if (ad === 'dans') { ic.rotation.y = Math.sin(t * 5) * .7; ic.position.y = Math.abs(s) * .12; sb.rotation.x = s * .5; g.uz[1].rotation.x = -s * .5; sk.rotation.x = -2.4 + s * .5; sgk.rotation.x = -2.4 - s * .5; }
  else if (ad === 'otur') { sb.rotation.x = g.uz[1].rotation.x = -1.5; ic.position.y = -.62; sk.rotation.x = sgk.rotation.x = -.6; }
  else if (ad === 'alkis') { const k = .3 + Math.abs(Math.sin(t * 9)) * .4; sk.rotation.x = sgk.rotation.x = -1.4; sk.rotation.z = k; sgk.rotation.z = -k; }
  else if (ad === 'gul') { ic.rotation.x = .12 + Math.sin(t * 16) * .1; sk.rotation.x = sgk.rotation.x = -.9; sk.rotation.z = .5; sgk.rotation.z = -.5; }
  else if (ad === 'kadeh') { sgk.rotation.x = -1.9 - Math.sin(Math.min(t, 1) * Math.PI / 2) * .7; }
  else if (ad === 'kalp') { sk.rotation.x = sgk.rotation.x = -2.6; sk.rotation.z = .55; sgk.rotation.z = -.55; ic.rotation.z = Math.sin(t * 4) * .1; }
  else if (ad === 'uzgun') { ic.rotation.x = .3; sk.rotation.x = sgk.rotation.x = -.15 + Math.sin(t * 3) * .05; }
}

export function emoteKur({ ben, dokunmatik, oyunda, yapildi }) {
  const btn = document.createElement('button'), menu = document.createElement('div');
  btn.id = 'emoteBtn'; btn.textContent = dokunmatik ? 'Emote' : 'G: Emote'; btn.setAttribute('aria-expanded', false);
  menu.id = 'emoteMenu'; menu.hidden = true; document.body.append(menu, btn);
  let ad = '', t = 0, no = 0;
  const ac = a => { menu.hidden = !a; btn.setAttribute('aria-expanded', a); };
  const dur = () => { ad = ''; ben.ifade = ''; };
  function yap(yeni) {
    ac(false); if (ben.arac || ben.tram) return;
    if (ad === yeni && !EMOTE[ad].sure) return dur();   // oturuyorsa kalk
    ad = yeni; t = 0; ben.dans = 0; ben.ifade = ad + ':' + (no = (no + 1) % 1000); yapildi(ad);
  }
  Object.entries(EMOTE).forEach(([k, e], i) => { const b = document.createElement('button'); b.textContent = e.simge + ' ' + e.ad + (dokunmatik ? '' : ' (' + (i + 1) + ')'); b.onclick = () => { yap(k); b.blur(); }; menu.append(b); });
  btn.onclick = () => { ac(menu.hidden); btn.blur(); };
  addEventListener('keydown', e => {
    if (!oyunda() || e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    const n = /^Digit([1-8])$/.exec(e.code);
    if (e.code === 'KeyG') ac(menu.hidden); else if (e.code === 'Escape') ac(false); else if (n) yap(Object.keys(EMOTE)[n[1] - 1]);
  });
  return { kare(g, dt, yur) {
    if (ad && (yur || ben.arac || ben.tram || EMOTE[ad].sure && t > EMOTE[ad].sure)) dur();
    t += dt; pozVer(g, ad, t);
  } };
}
