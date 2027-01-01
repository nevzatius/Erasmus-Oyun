import * as THREE from 'three';
import { odayaGir } from './baglanti.js';
import { EMOTE, emoteAdi, pozVer } from './emote.js';
import { etkinlikKur } from './etkinlik.js';

export function odaBagla({o, ben, SEC, gorunum, karakterYap, aracYap, adim, ODA, bildir, tus, kol}) {
  const $ = id => document.getElementById(id);
  const panel = $('odaPanel'), btn = document.createElement('button');
  btn.id = 'odaBtn'; btn.textContent = 'Arkadaşlar';
  $('baslik').after(btn);
  const kisiler = new Map(), konum = new THREE.Vector3(), alanlar = Object.keys(SEC);
  const yer = () => ben.oda?.y.ad || '';
  const YAKIN = 40;   // sokakta yakın sohbetin menzili (metre); içeride aynı mekân yeter
  const kutu = $('sohbetKutu'), kanal = $('kanal');
  let oturum, istek = 0, okunmamis = 0;
  const etkinlik = etkinlikKur({ ben, kutu: $('etkinlik'), bildir });
  btn.onclick = () => {
    tus.clear(); kol.x = kol.y = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    panel.showModal();
  };
  panel.onkeydown = e => e.stopPropagation();
  $('odaKapat').onclick = () => panel.close();
  kutu.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') document.activeElement.blur(); };
  kutu.onfocusin = () => { tus.clear(); kol.x = kol.y = 0; };
  const sohbetAc = a => {
    $('sohbetIc').hidden = !a; $('sohbetBas').setAttribute('aria-expanded', a);
    if (a) { okunmamis = 0; $('sohbet').scrollTop = $('sohbet').scrollHeight; }
    $('sohbetBas').textContent = 'Sohbet' + (okunmamis ? ' (' + okunmamis + ')' : '') + (a ? ' ▾' : ' ▸');
  };
  $('sohbetBas').onclick = () => { sohbetAc($('sohbetIc').hidden); $('sohbetBas').blur(); };
  // Odadayken Enter sohbete geçer (eylem için E); oyunun kendi Enter dinleyicisinden önce çalışır
  addEventListener('keydown', e => {
    if (e.code !== 'Enter' || !oturum || e.target !== document.body || document.querySelector('dialog[open]')) return;
    e.preventDefault(); e.stopImmediatePropagation(); sohbetAc(true);
    if (document.pointerLockElement) document.exitPointerLock();
    $('mesaj').focus();
  }, true);

  function sil(id) {
    const k = kisiler.get(id);
    k.et.remove();
    o.sahne.remove(k.g);
    // Araç geometrileri ortak, malzemeleri bu araca ait.
    k.tasit?.traverse(m => { if (m.isMesh && !m.material.transparent) m.material.dispose(); });
    kisiler.delete(id);
  }
  function guncelle(liste) {
    for (const id of kisiler.keys()) if (!liste.some(p => p.id === id)) sil(id);
    for (const p of liste) {
      const imza = p.g.join(',') + '/' + p.arac;
      let k = kisiler.get(p.id);
      if (k && k.imza !== imza) { sil(p.id); k = null; }
      if (!k) {
        const g = new THREE.Group(), et = document.createElement('div');
        et.append(document.createElement('b'), document.createElement('span'));
        et.className = 'arkadasAd'; et.hidden = true; document.body.append(et);
        const gor = Object.fromEntries(alanlar.map((key,i)=>[key,SEC[key][p.g[i]] ?? SEC[key][0]]));
        const model = karakterYap(gor);
        if (p.arac !== 'araba') g.add(model);
        if (p.arac === 'bisiklet') model.position.y = .45;
        const tasit = ['araba','bisiklet'].includes(p.arac) ? aracYap(p.arac,0x286ba6) : null;
        if (tasit) g.add(tasit);
        o.sahne.add(g);
        k = {g, et, model, tasit, imza, faz:0, x:p.x, y:p.y, a:p.a, ifade:'', it:0, balon:0};
        kisiler.set(p.id,k);
      }
      if (k.p?.yer !== p.yer || Math.hypot(k.x-p.x,k.y-p.y)>15) { k.x=p.x; k.y=p.y; }
      k.p = p;
      if (p.ifade !== k.ifade) { k.ifade = p.ifade; k.it = 0; }
    }
    const kadro = ['Sen', ...liste.map(p=>p.ad+' · '+(p.yer || p.arac || 'Şehir'))].join(' / ');
    if ($('kadro').textContent !== kadro) $('kadro').textContent = kadro;
    // Kanal listesi: seçili kişi ayrılırsa Herkes'e döner
    const kanallar = [['herkes', 'Herkes'], ['yakin', 'Yakındakiler'], ...liste.map(p => [p.id, 'Özel: ' + p.ad])], im = kanallar.join('|');
    if (kanal.dataset.im !== im) { const secili = kanal.value; kanal.dataset.im = im; kanal.replaceChildren(...kanallar.map(([v, t]) => new Option(t, v))); kanal.value = kanallar.some(q => q[0] === secili) ? secili : 'herkes'; }
    const baslik = 'Oda · ' + (liste.length + 1);
    if (btn.textContent !== baslik) btn.textContent = baslik;
  }

  function kare(dt) {
    if (oturum) etkinlik.kare(dt, [{ x: ben.x, y: ben.y, yer: yer(), arac: ben.arac?.tur || '', ifade: ben.ifade, olay: ben.olay }, ...[...kisiler.values()].map(k => k.p)]);
    for (const k of kisiler.values()) {
      const {g,et,p,model} = k;
      g.visible = p.yer === yer() && Math.hypot(p.x-ben.x,p.y-ben.y)<450;
      et.hidden = true;
      if (!g.visible) continue;
      const f = 1-Math.exp(-dt*13), dx=p.x-k.x, dy=p.y-k.y;
      k.x+=dx*f; k.y+=dy*f;
      k.a+=Math.atan2(Math.sin(p.a-k.a),Math.cos(p.a-k.a))*f;
      g.position.set(k.x+(p.yer?ODA.x:0),0,-k.y); g.rotation.y=k.a;
      if (!p.yer) model.scale.setScalar(o.goz?.etkin ? o.INSAN : 1.5);
      k.faz+=dt*11;
      adim(model,k.faz,!p.arac && Math.hypot(dx,dy)>.08 ? .75 : 0);
      k.it += dt; k.balon -= dt;
      const em = p.arac ? '' : emoteAdi(k.ifade);
      pozVer(model, em, k.it);
      const ad = (em && (k.it < 4 || !EMOTE[em].sure) ? EMOTE[em].simge + ' ' : '') + p.ad + (p.arac ? ' · ' + p.arac : ''), [eAd, eBalon] = k.et.children;
      if (eAd.textContent !== ad) eAd.textContent = ad;
      eBalon.hidden = k.balon <= 0;
      konum.copy(g.position); konum.y=o.goz?.etkin && !p.yer ? 2.6 : 4.5; konum.project(o.kam);
      if (Math.abs(konum.z)>1 || Math.abs(konum.x)>1 || Math.abs(konum.y)>1) continue;
      et.hidden=false;
      et.style.transform='translate('+((1+konum.x)*innerWidth/2)+'px,'+((1-konum.y)*innerHeight/2)+'px) translate(-50%,-100%)';
    }
  }
  const yuvarla = n => Math.round(n * 100) / 100;
  const durum = () => ({
    ad: (gorunum.ad || 'Misafir').slice(0, 20), gor: alanlar.map(k => Math.max(0, SEC[k].indexOf(gorunum[k]))).join(','),
    yer: yer().slice(0, 40), arac: ben.tram ? 'tramvay' : ben.arac?.tur || '',
    ifade: ben.ifade || '', olay: ben.olay || '',
    x: yuvarla(ben.x), y: yuvarla(ben.y), a: yuvarla(Math.atan2(Math.sin(ben.aci), Math.cos(ben.aci)))
  });
  // "/me kahvesini içer" -> "* Ece kahvesini içer"
  const rol = (ad, m) => /^\/me\s+/i.test(m) ? '* ' + ad + ' ' + m.replace(/^\/me\s+/i, '') : '';
  function satir(ad, m, k, sinif = '') {
    const log = $('sohbet'), d = document.createElement('div'), r = rol(ad, m);
    d.className = k + ' ' + sinif + (r ? ' rol' : '');
    d.textContent = (k === 'yakin' ? '[Yakın] ' : k === 'ozel' ? '[Özel] ' : '') + (r || ad + ': ' + m);
    log.append(d);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  const not = m => { $('sohbetNot').textContent = m; };
  function geldi(v) {
    satir(v.ad, v.m, v.k);
    const k = kisiler.get(v.uid);
    if (k && v.k !== 'ozel') { k.et.children[1].textContent = rol(v.ad, v.m) || v.m; k.balon = 6; }
    if ($('sohbetIc').hidden) { okunmamis++; sohbetAc(false); bildir((v.k === 'ozel' ? '[Özel] ' : '') + (rol(v.ad, v.m) || v.ad + ': ' + v.m)); }
  }
  const degisti = liste => guncelle(liste.map(v => ({ id: v.id, ad: v.ad || 'Misafir', g: String(v.gor || '').split(',').map(Number), yer: v.yer || '', arac: v.arac || '', ifade: v.ifade || '', olay: v.olay || '', x: v.x, y: v.y, a: v.a || 0 })));
  function ayril(neden = '') {
    istek++;
    oturum?.ayril(); oturum = null;
    etkinlik.sifirla(); kutu.hidden = true; not('');
    for (const id of kisiler.keys()) sil(id);
    btn.textContent = 'Arkadaşlar'; btn.classList.remove('bagli');
    $('odaIci').hidden = true; $('odaGiris').hidden = false;
    $('sohbet').replaceChildren(); $('mesaj').value = '';
    $('odaBilgi').textContent = neden;
    if (neden && !panel.open) bildir(neden);
  }
  const HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // karışan 0/O ve 1/I yok
  async function gir(kod, yeni) {
    const no = ++istek, dugmeler = $('odaGiris').querySelectorAll('button');
    dugmeler.forEach(b => b.disabled = true);
    $('odaBilgi').textContent = 'Bağlanılıyor…';
    try {
      const yeniOturum = await odayaGir({
        kod, yeni, durum,
        degisti: l => { if (no === istek) degisti(l); },
        geldi: v => { if (no === istek) geldi(v); },
        baglandi: acik => { if (no === istek) $('odaBilgi').textContent = acik ? '' : 'Yeniden bağlanılıyor…'; },
        koptu: neden => { if (no === istek) ayril(neden); }
      });
      if (no !== istek) return yeniOturum.ayril();
      oturum = yeniOturum;
      $('odaKod').value = $('paylasKod').textContent = kod;
      $('odaIci').hidden = false; $('odaGiris').hidden = true; $('odaBilgi').textContent = '';
      btn.classList.add('bagli');
      if (!kisiler.size) guncelle([]);
      kutu.hidden = false; sohbetAc(!matchMedia('(pointer:coarse),(max-width:620px)').matches);
    } catch (e) {
      if (no === istek) ayril(e.kullanici || 'Çevrimiçi sunucuya ulaşılamadı. İnternetini kontrol edip yeniden dene.');
    } finally { dugmeler.forEach(b => b.disabled = false); }
  }
  $('odaKur').onclick = () => gir(Array.from(crypto.getRandomValues(new Uint8Array(8)), n => HARF[n % 32]).join(''), true);
  $('odaKatil').onsubmit = e => {
    e.preventDefault();
    const kod = $('odaKod').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(kod)) { $('odaBilgi').textContent = 'Oda kodu 8 harf ve rakamdan oluşur.'; return; }
    gir(kod, false);
  };
  $('odaAyril').onclick = () => ayril();
  kanal.onchange = () => { not(kanal.value === 'herkes' ? '' : kanal.value === 'yakin' ? 'Aynı mekândakiler ya da sokakta ' + YAKIN + ' metre içindekiler görür.' : 'Yalnız bu oyuncu ve oyunun yöneticisi görebilir.'); $('mesaj').focus(); };
  $('odaYaz').onsubmit = async e => {
    e.preventDefault();
    const kutucuk = $('mesaj'), m = kutucuk.value.trim(), b = e.currentTarget.querySelector('button'), o1 = oturum;
    if (!m || !oturum || b.disabled) return;
    const hepsi = [...kisiler.values()].map(k => k.p), sec = kanal.value, tur = sec === 'herkes' || sec === 'yakin' ? sec : 'ozel';
    const alici = tur === 'herkes' ? hepsi : tur === 'ozel' ? hepsi.filter(p => p.id === sec) : hepsi.filter(p => p.yer === yer() && (p.yer || Math.hypot(p.x - ben.x, p.y - ben.y) <= YAKIN));
    if (!alici.length) return not(tur === 'yakin' ? 'Yakınında kimse yok.' : 'Odada senden başka kimse yok.');
    b.disabled = true; kutucuk.value = '';
    try { await oturum.mesaj(m, tur, alici.map(p => ({ id: p.id, ad: p.ad }))); if (oturum === o1) { satir(tur === 'ozel' ? 'Sen → ' + alici[0].ad : rol('', m) ? gorunum.ad || 'Misafir' : 'Sen', m, tur, 'benden'); not(''); } }
    catch { if (oturum === o1) { kutucuk.value = m; not('Mesaj gönderilemedi.'); } }
    setTimeout(() => b.disabled = false, 750);
  };
  return kare;
}
