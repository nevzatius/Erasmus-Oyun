import * as THREE from 'three';
import { lambaSistemiKur } from './lambalar.js';
import { kameraKur } from './kamera.js';
import { simgelerKur } from './simgeler.js';
import { kiliseKur } from './kilise.js';
import { mimariKur } from './mimari.js';
const $ = s => document.querySelector(s), al = async f => (await fetch('harita/' + f)).json();
const TUR = { yurt: ['Yurtlar', 0x4f86e0], gece: ['Gece hayatı', 0xd9428f], market: ['Marketler', 0x3fa66b], okul: ['Üniversite', 0xe0a03a], kafe: ['Kafe ve yemek', 0xb5653a] };
const DUVAR = [0xd8c3a5, 0xc98d6b, 0xb8705a, 0xe0d5c0, 0xa9b0ba, 0xcdb48a, 0x9c6a58, 0xbfc7c4].map(c => new THREE.Color(c));
const CATI = [0x8c5a4c, 0x6d7484, 0x7a6a66, 0x59637a].map(c => new THREE.Color(c));
const YOL = { primary: 15, secondary: 13, tertiary: 10, residential: 7.5, living_street: 6, unclassified: 7, pedestrian: 8, service: 4, footway: 2, path: 1.6, cycleway: 2.2, steps: 2, track: 3 };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement); const tuval = renderer.domElement;
const sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
const YON = new THREE.Vector3(1, 1.05, 1).normalize();
const lambalar = lambaSistemiKur(YOL, YON);
const hedef = new THREE.Vector3(), git = new THREE.Vector3(); let olcek = 260, gitOlcek = 260, kirli = true;
const gok = new THREE.HemisphereLight(), gunes = new THREE.DirectionalLight(); gunes.castShadow = true;
gunes.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches ? 1024 : 2048); gunes.shadow.bias = -.0006; gunes.shadow.normalBias = .6; sahne.add(gok, gunes, gunes.target);

// Pencereler dokuyla değil gölgelendiriciyle: her duvarda tam sayıda pencere, uzakta titreme yok
// Dokular da kodla: sıva lekesi, tuğla, kiremit, asfalt ve çim; uzaklaşınca kendiliğinden silinir
const GURULTU = `varying vec3 vWp; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 float sil(vec2 p){vec2 w=fwidth(p);return 1.-smoothstep(.25,.8,max(w.x,w.y));}`;
const dunya = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GURULTU); };
const DOKU = {
  cim: 'vec2 q=vWp.xz; diffuseColor.rgb*=.86+.16*gr(q*.09)+.12*gr(q*.45)+.22*(hs(floor(q*2.6))-.5)*sil(q*2.6);',
  asfalt: 'vec2 q=vWp.xz; diffuseColor.rgb*=.9+.12*gr(q*.16)+.2*(hs(floor(q*3.2))-.5)*sil(q*3.2); diffuseColor.rgb*=1.-.13*smoothstep(.62,.7,gr(q*.33))*sil(q*.6);',
  tas: 'vec2 q=vWp.xz*1.1; q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); diffuseColor.rgb*=.95+.12*(hs(floor(q))-.5)*sil(q)-.2*(1.-step(.09,min(f.x,f.y)))*sil(q);',
  su: 'diffuseColor.rgb*=.9+.2*gr(vWp.xz*vec2(.25,.6));',
};
const dokulu = (m, k) => { m.onBeforeCompile = s => { dunya(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{' + DOKU[k] + '}'); }; m.customProgramCacheKey = () => k; return m; };
const gece = { value: 1 };
const duvarMat = new THREE.MeshLambertMaterial({ vertexColors: true });
duvarMat.onBeforeCompile = s => {
  s.uniforms.gece = gece; dunya(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pen; attribute vec3 cephe; varying vec3 vPen; varying vec3 vCephe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPen=pen; vCephe=cephe;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gece; varying vec3 vPen; varying vec3 vCephe; float yak;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 f=fract(vPen.xy), w=fwidth(vPen.xy)+1e-4; float stil=floor(vPen.z), tohum=fract(vPen.z), zeminKat=1.-step(1.,vPen.y);
      float fab=step(2.5,stil)*step(stil,3.5), sar=step(3.5,stil), uzak=1.-smoothstep(.35,.9,max(w.x,w.y));
      vec4 k=stil<.5?vec4(.27,.73,.20,.82):stil<1.5?vec4(.14,.86,.30,.80):stil<2.5?vec4(.06,.94,.10,.92):stil<3.5?vec4(.16,.84,.15,.85):vec4(.27,.73,.14,.86);   // kamienica, blok, cam, fabrika, saray
      vec2 m=smoothstep(k.xz-w,k.xz+w,f)*(1.-smoothstep(k.yw-w,k.yw+w,f));
      vec2 kem=vec2((f.x-.5)/.34,max(0.,f.y-.60)/.25); float kemR=length(kem), kemW=max(w.x/.34,w.y/.25);
      float fabPenc=smoothstep(.15-w.y,.15+w.y,f.y)*(1.-smoothstep(1.-kemW,1.+kemW,kemR));
      float hamPenc=mix(m.x*m.y,fabPenc,fab);
      float ustMes=vCephe.y, koseMes=min(vCephe.x,vCephe.z-vCephe.x);
      float sarPil=sar*step(2.4,vCephe.z)*(1.-smoothstep(.60,.74,koseMes)), fabSacak=fab*(1.-smoothstep(.19,.23,ustMes));
      if(vPen.z>=0.) hamPenc*=1.-max(sarPil,fabSacak);
      float dolu=mix((k.y-k.x)*(k.w-k.z),.42,fab)*(1.-sarPil*.5), pc=mix(dolu,hamPenc,uzak)*step(0.,vPen.z);
      float r=fract(sin(dot(floor(vPen.xy),vec2(12.99,78.23))+tohum*37.7)*43758.5); yak=mix(.3,step(stil>1.5&&stil<2.5?.62:stil>2.5?.66:.7,r),uzak)*pc*gece;
      if(vPen.z>=0.){ float bant=stil<.5?zeminKat*.22+(1.-smoothstep(.06,.06+w.y,f.y))*.16*uzak:stil<1.5?(1.-smoothstep(.10,.10+w.y,f.y))*.24*uzak+step(.5,fract(floor(vPen.x)*.5))*.05:0.; diffuseColor.rgb*=1.-bant; }
      float leke=gr(vec2(vWp.x+vWp.z,vWp.y)*.35), kirmizi=max(step(1.3,diffuseColor.r/max(diffuseColor.g,.01)),fab);
      diffuseColor.rgb*=.88+.2*leke+.1*(1.-smoothstep(0.,2.5,vWp.y))*(leke-1.);
      vec2 tg=vec2(vPen.x*7.,vPen.y*13.); tg.x+=.5*mod(floor(tg.y),2.); vec2 tf=fract(tg); float derz=1.-step(.1,tf.x)*step(.16,tf.y);
      diffuseColor.rgb*=1.+kirmizi*sil(tg)*(.24*(hs(floor(tg))-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.58+vec3(.17),derz*kirmizi*sil(tg)*(fab>.5?.80:.6));
      if(vPen.z>=0.&&fab>.5){
        vec3 acikTugla=vec3(.82,.72,.56)*(.92+.14*hs(floor(tg)));
        float kBant=step(.5,vPen.y)*step(.24,ustMes)*(1.-smoothstep(.085,.085+w.y,f.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,acikTugla,kBant*uzak*.84);
        float kemHalka=step(.59,f.y)*smoothstep(.98-kemW,.98+kemW,kemR)*(1.-smoothstep(1.16-kemW,1.16+kemW,kemR));
        float denizlik=smoothstep(.10-w.y,.10+w.y,f.y)*(1.-smoothstep(.15-w.y,.15+w.y,f.y))*smoothstep(.13-w.x,.13+w.x,f.x)*(1.-smoothstep(.87-w.x,.87+w.x,f.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,acikTugla,max(kemHalka,denizlik)*uzak*.80);
        float disli=step(.09,ustMes)*(1.-smoothstep(.20,.22,ustMes)), dis=step(.48,fract(vPen.x*6.)), ustBant=1.-smoothstep(.085,.095,ustMes);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.55,acikTugla,.74*dis),disli*uzak*.90);
        diffuseColor.rgb=mix(diffuseColor.rgb,acikTugla*.92,ustBant*.86);
      }
      if(vPen.z>=0.&&sar>.5){
        vec2 ts=vec2(vPen.x*3.,vPen.y*5.); ts.x+=.5*mod(floor(ts.y),2.); vec2 tsf=fract(ts);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.82,(1.-step(.06,tsf.x)*step(.09,tsf.y))*sil(ts)*.45);
        diffuseColor.rgb*=1.-zeminKat*.08;
        vec3 tasAcik=vec3(.92,.89,.82);
        float silme=(1.-smoothstep(.07,.07+w.y,f.y))+step(.95,f.y)*.5, ustKornis=1.-smoothstep(.12,.16,ustMes);
        diffuseColor.rgb=mix(diffuseColor.rgb,tasAcik,min(silme,1.)*uzak*.78);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.78,smoothstep(.89,.95,f.y)*(1.-smoothstep(.95,.99,f.y))*uzak*.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,tasAcik,ustKornis*.84);
        vec2 sp=smoothstep(k.xz-.045-w,k.xz-.045+w,f)*(1.-smoothstep(k.yw+.045-w,k.yw+.045+w,f));
        float alinlik=smoothstep(.86-w.y,.86+w.y,f.y)*(1.-smoothstep(.93-w.y,.93+w.y,f.y))*smoothstep(.20-w.x,.20+w.x,f.x)*(1.-smoothstep(.80-w.x,.80+w.x,f.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,tasAcik,max(sp.x*sp.y,alinlik)*uzak*(1.-sarPil)*.82);
        float pilKenar=smoothstep(.58,.66,koseMes)*(1.-smoothstep(.68,.76,koseMes));
        diffuseColor.rgb=mix(diffuseColor.rgb,tasAcik,sarPil*.80);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72,pilKenar*sar*step(2.4,vCephe.z)*.65);
      }
      vec2 cm=smoothstep(k.xz-.05-w,k.xz-.05+w,f)*(1.-smoothstep(k.yw+.05-w,k.yw+.05+w,f)); if(vPen.z>=0.&&stil<1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.79),cm.x*cm.y*uzak*.75);
      float orta=fab>.5?(step(abs(fract((f.x-.16)/.68*3.)-.5),.085)+step(abs(fract((f.y-.15)/.70*4.)-.5),.085)):sar>.5?(step(abs(f.x-.5),.024)+step(abs(f.y-.38),.018)+step(abs(f.y-.66),.018)):(step(abs(f.x-.5),.022)+step(abs(f.y-mix(k.z,k.w,.68)),.018));
      float cubukSil=1.-smoothstep(.02,.08,max(w.x,w.y));
      if(vPen.z>=0.&&fab>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.23),hamPenc*uzak*min(orta,1.)*cubukSil*.92);
      pc*=1.-(fab>.5?.82:.85)*min(orta,1.)*uzak*cubukSil;
      vec3 camGun=stil>3.5?vec3(.25,.34,.44):stil>2.5?vec3(.20,.26,.33):stil>1.5?vec3(.36,.50,.60):vec3(.30,.40,.50);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(camGun,vec3(.07,.10,.17),gece),pc);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.32)*yak*.95;');
};
const karU = { value: 0 }, catiMat = new THREE.MeshLambertMaterial({ vertexColors: true });
catiMat.onBeforeCompile = s => { s.uniforms.kar = karU; dunya(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kar;').replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 q=vWp.xz; float kr=step(1.25,diffuseColor.r/max(diffuseColor.b,.01)); vec2 t=q*vec2(1.6,2.4); t.x+=.5*mod(floor(t.y),2.); diffuseColor.rgb*=.88+.2*gr(q*.22); diffuseColor.rgb*=1.-kr*sil(t)*(.28*(1.-step(.2,fract(t.y)))+.16*(hs(floor(t))-.3)); diffuseColor.rgb*=1.-(1.-kr)*.14*(hs(floor(q*2.2))-.5)*sil(q*2.2);}\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.96),kar*.75);'); };
const duz = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
const M = { zemin: duz(0x7f9a6c), yesil: duz(0x5f8f55), su: duz(0x4f8fb5), otopark: duz(0x6b7080), yol: duz(0x565b6b), yaya: duz(0xb9ad98), tram: duz(0xb8bdc9), cizgi: duz(0xe8e6da), agac: new THREE.MeshLambertMaterial({ flatShading: true }), govde: duz(0x6a4c3a) };
for (const [m, k] of [['zemin', 'cim'], ['yesil', 'cim'], ['otopark', 'asfalt'], ['yol', 'asfalt'], ['yaya', 'tas'], ['su', 'su']]) dokulu(M[m], k);
const zemin = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), M.zemin); zemin.position.y = -.3; zemin.receiveShadow = true; sahne.add(zemin);

const kar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const alan = p => p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function geo(pos, ek = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const k in ek) g.setAttribute(k, new THREE.Float32BufferAttribute(ek[k], 3)); g.computeVertexNormals(); return g;
}
function egimliCati(p, h, D, C, renk, catiRenk) {
  for (let i = 0; i < 4; i++) {
    const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 1e-3) return false;
  }
  const L = [0, 1, 2, 3].map(i => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]));
  const a0 = (L[0] + L[2]) / 2, a1 = (L[1] + L[3]) / 2, en = Math.min(a0, a1);
  if (en < 1.5) return false;
  const [A, B, K, E] = a0 <= a1 ? p : [p[1], p[2], p[3], p[0]];
  const rh = Math.min(h < 4.5 ? 2.0 : 3.4, Math.max(.9, en * .27));
  const m1x = (A[0] + B[0]) / 2, m1y = (A[1] + B[1]) / 2, m2x = (K[0] + E[0]) / 2, m2y = (K[1] + E[1]) / 2;
  const catiUc = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    C.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (let k = 0; k < 3; k++) C.color.push(catiRenk.r, catiRenk.g, catiRenk.b);
  };
  const duvarUc = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    D.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    D.pen.push(0, 0, -1, 0, 0, -1, 0, 0, -1);
    D.cephe.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    for (let k = 0; k < 3; k++) D.color.push(renk.r, renk.g, renk.b);
  };
  catiUc(B[0], h, -B[1], K[0], h, -K[1], m2x, h + rh, -m2y);
  catiUc(B[0], h, -B[1], m2x, h + rh, -m2y, m1x, h + rh, -m1y);
  catiUc(E[0], h, -E[1], A[0], h, -A[1], m1x, h + rh, -m1y);
  catiUc(E[0], h, -E[1], m1x, h + rh, -m1y, m2x, h + rh, -m2y);
  duvarUc(A[0], h, -A[1], B[0], h, -B[1], m1x, h + rh, -m1y);
  duvarUc(K[0], h, -K[1], E[0], h, -E[1], m2x, h + rh, -m2y);
  return true;
}
function binaYaz(b, D, C, renk, catiRenk) {
  if (b.renk) renk = new THREE.Color(b.renk); if (b.cati) catiRenk = new THREE.Color(b.cati);
  const tohum = kar(b.id) % 997 / 997, h = b.h, cik = b.tur === 'roof', basit = cik || h < 5 && /garage|shed/.test(b.tur);
  const stilNo = b.stil === 'saray' ? 4 : b.stil === 'fabrika' ? 3 : b.stil === 'cam' ? 2 : b.stil === 'blok' ? 1 : 0;
  const uAdim = stilNo === 3 ? 3.8 : stilNo === 4 ? 3.2 : 3.4, vAdim = stilNo >= 3 ? 3.5 : 3.3;
  const halka = [[b.p, 1], ...(b.delik || []).map(d => [d, -1])].map(([p, y]) => alan(p) * y > 0 ? p : [...p].reverse());
  if (!cik) for (const p of halka) for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i], [X, Y] = p[(i + 1) % p.length], L = Math.hypot(X - x, Y - y); if (L < .05) continue;
    const u = Math.max(L < 2 ? 0 : 1, Math.round(L / uAdim)), v = Math.max(1, Math.round(h / vAdim)), s = basit || !u ? -1 : tohum * .99 + stilNo, o = i * 17;
    D.pos.push(x, 0, -y, X, 0, -Y, X, h, -Y, x, 0, -y, X, h, -Y, x, h, -y);
    D.pen.push(o, 0, s, o + u, 0, s, o + u, v, s, o, 0, s, o + u, v, s, o, v, s);
    D.cephe.push(0, v, L, L, v, L, L, 0, L, 0, v, L, L, 0, L, 0, 0, L);
    for (let k = 0; k < 6; k++) D.color.push(renk.r, renk.g, renk.b);
  }
  const kiremit = catiRenk.r / Math.max(catiRenk.b, .01) >= 1.25;
  const egimli = !cik && !b.delik?.length && !stilNo && kiremit && halka[0].length === 4 && Math.abs(alan(halka[0])) < 250 && egimliCati(halka[0], h, D, C, renk, catiRenk);
  if (!egimli) {
    const V = halka.map(p => p.map(q => new THREE.Vector2(...q))), hepsi = V.flat();
    for (const t of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) for (const i of t) { C.pos.push(hepsi[i].x, h, -hepsi[i].y); C.color.push(catiRenk.r, catiRenk.g, catiRenk.b); }
  }
}
const yeni = () => ({ pos: [], pen: [], cephe: [], color: [] });
function binaMesh(D, C, grup) {
  const a = new THREE.Mesh(geo(D.pos, { pen: D.pen, cephe: D.cephe, color: D.color }), duvarMat), b = new THREE.Mesh(geo(C.pos, { color: C.color }), catiMat);
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; grup.add(m); } return [a, b];
}
function serit(P, w, y, pos) {
  const n = P.length, k = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let g = w / 2; if (i && i < n - 1) { const ex = p[0] - a[0], ey = p[1] - a[1], l = Math.hypot(ex, ey) || 1; g /= Math.max(.5, (ex * dx + ey * dy) / l); }
    return [p[0] - dy * g, p[1] + dx * g, p[0] + dy * g, p[1] - dx * g];
  });
  for (let i = 0; i < n - 1; i++) { const a = k[i], b = k[i + 1]; pos.push(a[2], y, -a[3], b[2], y, -b[3], b[0], y, -b[1], a[2], y, -a[3], b[0], y, -b[1], a[0], y, -a[1]); }
}
function yuzey(L, y, mat, grup) {
  const pos = []; for (const p of L) { const v = p.map(q => new THREE.Vector2(...q)); if (alan(p) < 0) v.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of t) pos.push(v[i].x, y, -v[i].y); }
  ekle(pos, mat, grup);
}
function ekle(pos, mat, grup) { if (!pos.length) return; const m = new THREE.Mesh(geo(pos), mat); m.receiveShadow = true; grup.add(m); }
const tac = new THREE.IcosahedronGeometry(2.6, 0).scale(1, 1.15, 1).translate(0, 5, 0), govde = new THREE.CylinderGeometry(.3, .4, 3, 5).translate(0, 1.5, 0);

const ozelId = new Map(), secilebilir = [], sokaklar = [];
const veri = [];
function bolgeKur(z) {
  veri.push(z);
  const g = new THREE.Group(), D = yeni(), C = yeni();
  for (const b of z.binalar) {
    if (b.stil === 'ozel') continue;   // kendi dosyasında çizilir (kilise.js)
    const o = ozelId.get(b.id), t = kar(b.id);
    if (o) { const r = new THREE.Color(TUR[o[0].tur][1]), d = yeni(), c = yeni(); binaYaz(b, d, c, DUVAR[t % DUVAR.length].clone().lerp(r, .28), r.clone().lerp(new THREE.Color(0x6d7484), .5)); const m = binaMesh(d, c, g); for (const x of m) { x.userData.yerler = o; secilebilir.push(x); } o.forEach(q => q.mesh = m); }
    else binaYaz(b, D, C, DUVAR[t % DUVAR.length], CATI[(t >>> 4) % CATI.length]);
  }
  binaMesh(D, C, g);
  yuzey(z.yesil, .02, M.yesil, g); yuzey(z.su, .06, M.su, g); yuzey(z.otopark, .1, M.otopark, g);
  for (const y of z.yollar) if (y.ad && !/footway|service|path|steps/.test(y.tur)) { let L = 0; for (let i = 1; i < y.p.length; i++) L += Math.hypot(y.p[i][0] - y.p[i - 1][0], y.p[i][1] - y.p[i - 1][1]); if (L > 30) sokaklar.push({ L, ad: y.ad, p: y.p.length > 2 ? y.p[y.p.length >> 1] : [(y.p[0][0] + y.p[1][0]) / 2, (y.p[0][1] + y.p[1][1]) / 2] }); }
  const yol = [], yaya = [], tram = [], cizgi = [];
  for (const y of z.yollar) { const k = y.tur.replace('_link', ''), w = YOL[k] || 3, yy = /footway|path|cycleway|steps|pedestrian/.test(k); serit(y.p, w, yy ? .15 : .2 + w / 200, yy ? yaya : yol); if (w >= 10) serit(y.p, .35, .32, cizgi); }
  for (const t of z.tramvay) serit(t, 1.6, .36, tram);
  ekle(yaya, M.yaya, g); ekle(yol, M.yol, g); ekle(cizgi, M.cizgi, g); ekle(tram, M.tram, g);
  const n = z.agaclar.length, T = new THREE.InstancedMesh(tac, M.agac, n), G = new THREE.InstancedMesh(govde, M.govde, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), r = new THREE.Color();
  z.agaclar.forEach(([x, y], i) => { const s = .8 + (i * 7919 % 100) / 160; m4.compose(new THREE.Vector3(x, 0, -y), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), new THREE.Vector3(s, s, s)); T.setMatrixAt(i, m4); G.setMatrixAt(i, m4); T.setColorAt(i, r.setHSL(.26 + (i % 9) / 90, .34, .32 + (i % 5) / 40)); });
  T.castShadow = true; T.frustumCulled = G.frustumCulled = false; g.add(T, G); lambalar.bolgeEkle(z, g); sahne.add(g); golgeZorla = kirli = true;
}
let geceMi = true, golgeZorla = true;
const ortam = { bulut: 0, kar: 0, icerde: false };   // hava.js ve oyuncu.js değiştirir, sonra isik() çağırır
const kamera = kameraKur({ YON, ortam, tuval, lambalar, ciz: () => { kirli = true; } });
const ZEMIN0 = M.zemin.color.clone(), YESIL0 = M.yesil.color.clone(), BEYAZ = new THREE.Color(0xe4e9f1);
function isik() {
  kamera.icerdeAyarla(ortam.icerde);
  const n = geceMi && !ortam.icerde, b = ortam.icerde ? 0 : ortam.bulut; gece.value = +n; karU.value = ortam.kar; lambalar.geceAyarla(n);
  M.zemin.color.copy(ZEMIN0).lerp(BEYAZ, ortam.kar * .8); M.yesil.color.copy(YESIL0).lerp(BEYAZ, ortam.kar * .7);
  sahne.background = new THREE.Color(ortam.icerde ? 0x1b2036 : n ? 0x141a2e : 0xbcd3e0).lerp(new THREE.Color(n ? 0x1d2230 : 0x9aa5ae), b);
  gok.color.set(n ? 0xa9b2d0 : 0xe6f0ff); gok.groundColor.set(n ? 0x2a2f4a : 0x9a9078); gok.intensity = n ? 1.15 : 1.7 + b * .2;
  gunes.color.set(n ? 0x9fb4ff : 0xfff0d6); gunes.intensity = (n ? .9 : 2.4) * (1 - b * .65); $('#isik').textContent = geceMi ? 'Gündüz yap' : 'Gece yap'; golgeZorla = kirli = true;
}
$('#isik').onclick = () => { geceMi = !geceMi; isik(); };
const golgeYer = new THREE.Vector3(1e9, 0, 0); let golgeOlcek = 0;
function yerlestir(durdu) {
  const w = innerWidth, h = innerHeight, o = w / h; kam.left = -olcek * o; kam.right = olcek * o; kam.top = olcek; kam.bottom = -olcek;
  kam.position.copy(hedef).addScaledVector(YON, 4000); kam.lookAt(hedef); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
  const s = Math.min(olcek * Math.max(1.9, o * 1.5), 1600);
  if (golgeYer.distanceTo(hedef) < s * .22 && s < golgeOlcek * 1.05 && !(durdu && s < golgeOlcek * .8) && !golgeZorla) return;
  golgeZorla = false; golgeYer.copy(hedef); golgeOlcek = s; const c = gunes.shadow.camera; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 5000 }); c.updateProjectionMatrix();
  gunes.target.position.copy(hedef); gunes.position.copy(hedef).add(new THREE.Vector3(-900, 1500, 500)); renderer.shadowMap.needsUpdate = true;
}
const boyut = () => { renderer.setSize(innerWidth, innerHeight); kirli = true; }; addEventListener('resize', boyut); boyut();
// Kontrol: sürükle kaydır, tekerlek ya da iki parmak yakınlaştır
const isin = new THREE.Raycaster(), duzlem = new THREE.Plane(new THREE.Vector3(0, 1, 0)), nk = new THREE.Vector2();
const isinla = (x, y) => (isin.setFromCamera(nk.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), kam), isin);
const yer = (x, y) => isinla(x, y).ray.intersectPlane(duzlem, new THREE.Vector3());
const par = new Map(); let ustunde = null, kaydi = 0;
const kisit = () => { git.x = THREE.MathUtils.clamp(git.x, -2800, 1800); git.z = THREE.MathUtils.clamp(git.z, -1850, 2100); };
function yakin(k) { gitOlcek = THREE.MathUtils.clamp(gitOlcek * k, 20, 1500); }
tuval.onpointerdown = e => { if (kamera.sagBas(e)) return; tuval.setPointerCapture(e.pointerId); par.set(e.pointerId, [e.clientX, e.clientY]); kaydi = 0; };
const oyun = window.oyun = { renderer, sahne, kam, hedef, git, veri, ortam, isik, yereGit, bolgeyeGit, kare: null, takip: false, ciz() { kirli = true; }, zum(k) { gitOlcek = k; }, geceYap(g) { geceMi = g; isik(); }, don: kamera.don, get bakis() { return kamera.bakis; }, get olcek() { return olcek; } };
tuval.oncontextmenu = e => e.preventDefault();
tuval.onpointermove = e => {
  if (kamera.sagSurukle(e)) return;
  const o = par.get(e.pointerId);
  if (!o) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; const y = v?.object.userData.yerler[0] || null; if (y !== ustunde) { ustunde = y; vurgula(y); } tuval.classList.toggle('sec', !!y); return; }
  if (par.size === 2) { const [a, b] = [...par.values()], once = Math.hypot(a[0] - b[0], a[1] - b[1]); par.set(e.pointerId, [e.clientX, e.clientY]); const [c, d] = [...par.values()]; yakin(once / (Math.hypot(c[0] - d[0], c[1] - d[1]) || 1)); kaydi = 9; return; }
  if (ortam.icerde) return;   // oda haritanın çok dışında: kaydırma kamerayı şehre fırlatır
  const a = yer(...o), b = yer(e.clientX, e.clientY); git.add(a.sub(b)); kisit(); hedef.copy(git); oyun.takip = false; kaydi += Math.hypot(e.clientX - o[0], e.clientY - o[1]); par.set(e.pointerId, [e.clientX, e.clientY]); tuval.classList.add('tut'); kirli = true;
};
tuval.onpointerup = tuval.onpointercancel = e => { if (kamera.sagBirak(e)) return; const vardi = par.delete(e.pointerId); tuval.classList.remove('tut'); if (vardi && kaydi < 5 && e.type === 'pointerup' && !ortam.icerde) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; if (v) { oyun.takip = false; yereGit(v.object.userData.yerler[0]); } } };
tuval.addEventListener('wheel', e => { e.preventDefault(); yakin(Math.exp(e.deltaY * .0012)); }, { passive: false });
let kontur = null;
function vurgula(y) {
  if (kontur) { sahne.remove(kontur); kontur.geometry.dispose(); kontur = null; }
  if (y?.mesh) { kontur = new THREE.LineSegments(new THREE.EdgesGeometry(y.mesh[1].geometry, 30), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })); kontur.position.y = .3; sahne.add(kontur); }
  kirli = true;
}
let dizin, bolgeId = null;
function yereGit(y) { if (ortam.icerde) return; git.set(y.p[0], 0, -y.p[1]); gitOlcek = 110; ustunde = y; vurgula(y); }
function bolgeyeGit(b) { if (ortam.icerde) return; const k = b.kutu; git.set((k[0] + k[2]) / 2, 0, -(k[1] + k[3]) / 2); gitOlcek = Math.min((k[2] - k[0]) / 2.6, (k[3] - k[1]) / 1.7); }
const baslikKutu = () => { const k = $('#baslik').getBoundingClientRect(); return [k.left, k.top, k.right, k.bottom]; };
const sokakEt = Array.from({ length: 16 }, () => { const e = Object.assign(document.createElement('div'), { className: 'sokak' }); document.body.append(e); return e; });
function sokakAdlari(dolu, v) {
  let n = 0; const yazilan = new Set();   // sokak başına ekranda tek ad
  if (olcek < 300) for (const k of sokaklar) {
    if (yazilan.has(k.ad)) continue;
    v.set(k.p[0], 0, -k.p[1]).project(kam); if (Math.abs(v.x) > .95 || Math.abs(v.y) > .85) continue;
    const x = (v.x + 1) / 2 * innerWidth, t = (1 - v.y) / 2 * innerHeight, w = k.ad.length * 3.6 + 6, r = [x - w, t - 9, x + w, t + 9];
    if (dolu.some(d => r[0] < d[2] && r[2] > d[0] && r[1] < d[3] && r[3] > d[1])) continue;
    dolu.push(r); yazilan.add(k.ad); const e = sokakEt[n++]; e.textContent = k.ad; e.style.transform = `translate(${x | 0}px,${t | 0}px) translate(-50%,-50%)`; if (n === sokakEt.length) break;
  }
  sokakEt.forEach((e, i) => e.hidden = i >= n);
}
function etiketler() {
  if (ortam.icerde) { for (const e of document.querySelectorAll('.et')) e.style.visibility = 'hidden'; sokakEt.forEach(e => e.hidden = true); return; }
  const v = new THREE.Vector3(), dolu = [baslikKutu()], sira = [...dizin.ozel].sort((a, b) => (b === ustunde) - (a === ustunde));
  for (const y of sira) {
    v.set(y.p[0], y.h + 3, -y.p[1]).project(kam); const x = (v.x + 1) / 2 * innerWidth, t = (1 - v.y) / 2 * innerHeight, w = y.et.offsetWidth || y.ad.length * 8 + 18;
    const r = [x - w / 2, t - 28, x + w / 2, t]; const ok = Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && !dolu.some(d => r[0] < d[2] && r[2] > d[0] && r[1] < d[3] && r[3] > d[1]);
    y.et.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { dolu.push(r); y.et.style.transform = `translate(${r[0] | 0}px,${r[1] | 0}px)`; } y.et.classList.toggle('uzerinde', y === ustunde);
  }
  sokakAdlari(dolu, v);
  const b = dizin.bolgeler.find(b => hedef.x >= b.kutu[0] && hedef.x <= b.kutu[2] && -hedef.z >= b.kutu[1] && -hedef.z <= b.kutu[3]);
  if (b && b.id !== bolgeId) { bolgeId = b.id; $('#bolgeAd').textContent = b.ad; for (const d of $('#alt').children) { d.classList.toggle('acik', d.dataset.id === b.id); if (d.dataset.id === b.id) $('#alt').scrollTo({ left: d.offsetLeft - innerWidth / 2 + d.offsetWidth / 2, behavior: 'smooth' }); } }
}
let onceki = 0, hareketli = false;
renderer.setAnimationLoop(an => {
  if (!dizin) return; const dt = Math.min(an - onceki, 60) / 1000, k = 1 - Math.exp(-Math.min(an - onceki, 200) / 110); if (kamera.kare(dt)) kirli = true; oyun.kare?.(dt); onceki = an; const d = hedef.distanceTo(git), f = Math.abs(gitOlcek - olcek);
  if (d > .3 || f > .1) { hedef.lerp(git, k); olcek += (gitOlcek - olcek) * k; hareketli = kirli = true; } else if (hareketli) { hareketli = false; kirli = true; }
  if (kirli) { kirli = false; yerlestir(!hareketli); renderer.render(sahne, kam); etiketler(); }
});
$('#yerBtn').onclick = e => { const p = $('#yerler'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
isik(); dizin = await al('index.json');
for (const y of dizin.ozel) { y.et = Object.assign(document.createElement('div'), { className: 'et ' + y.tur, textContent: y.ad }); document.body.append(y.et); ozelId.has(y.bina) ? ozelId.get(y.bina).push(y) : ozelId.set(y.bina, [y]); }
for (const b of dizin.bolgeler) { const d = Object.assign(document.createElement('button'), { textContent: b.ad.split(':')[0], onclick: () => bolgeyeGit(b) }); d.dataset.id = b.id; $('#alt').append(d); }
for (const t in TUR) { $('#yerler').append(Object.assign(document.createElement('h3'), { textContent: TUR[t][0] })); for (const y of dizin.ozel.filter(y => y.tur === t)) $('#yerler').append(Object.assign(document.createElement('button'), { textContent: y.ad, onclick: () => yereGit(y) })); }
bolgeyeGit(dizin.bolgeler[0]); hedef.copy(git); olcek = gitOlcek; let n = 0;
await Promise.all(dizin.bolgeler.map(async b => { bolgeKur({ id: b.id, ...await al(b.id + '.json') }); sokaklar.sort((a, b) => b.L - a.L); $('#durum').textContent = ++n < dizin.bolgeler.length ? `Yükleniyor ${n}/${dizin.bolgeler.length}` : `${dizin.bolgeler.reduce((t, b) => t + b.bina, 0).toLocaleString('tr')} gerçek bina`; }));
oyun.dizin = dizin;
simgelerKur(oyun); kiliseKur(oyun); mimariKur(oyun);
await import('./oyuncu.js'); import('./hava.js'); import('./ses.js');
