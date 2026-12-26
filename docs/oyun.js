import * as THREE from 'three';
import { lambaSistemiKur } from './lambalar.js';
import { kameraKur } from './kamera.js';
import { simgelerKur } from './simgeler.js';
import { kiliseKur } from './kilise.js';
import { yapilar, tarihiKur } from './tarihi.js';
import { mimariKur } from './mimari.js';
import { basecampKur } from './basecamp.js';
const $ = s => document.querySelector(s), al = async f => (await fetch('harita/' + f)).json();
const TUR = { yurt: ['Yurtlar', 0x4f86e0], gece: ['Gece hayatı', 0xd9428f], market: ['Marketler', 0x3fa66b], okul: ['Üniversite', 0xe0a03a], kafe: ['Kafe ve yemek', 0xb5653a] };
const DUVAR = [0xd8c3a5, 0xc98d6b, 0xb8705a, 0xe0d5c0, 0xa9b0ba, 0xcdb48a, 0x9c6a58, 0xbfc7c4].map(c => new THREE.Color(c));
const CATI = [0x8c5a4c, 0x6d7484, 0x7a6a66, 0x59637a].map(c => new THREE.Color(c));
const YOL = { primary: 15, secondary: 13, tertiary: 10, residential: 7.5, living_street: 6, unclassified: 7, pedestrian: 8, service: 4, footway: 2, path: 1.6, cycleway: 2.2, steps: 2, track: 3 };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement); const tuval = renderer.domElement;
const sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
let aktifKam = kam;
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
const gece = { value: 1 }, gokRenkU = { value: new THREE.Color(0x88b4dc) };
const duvarMat = new THREE.MeshLambertMaterial({ vertexColors: true });
duvarMat.onBeforeCompile = s => {
  s.uniforms.gece = gece; s.uniforms.gokRenk = gokRenkU; dunya(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pen; attribute vec3 cephe; varying vec3 vPen; varying vec3 vCephe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPen=pen; vCephe=cephe;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gece; uniform vec3 gokRenk; varying vec3 vPen; varying vec3 vCephe; float yak;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float stil=floor(vPen.z), tohum=floor(fract(vPen.z)*256.+.5)/256., ustMes=vCephe.y, topKat=vPen.y+ustMes;
      float kamZem=step(stil,.5)*step(1.8,topKat), py=vPen.y;
      if(kamZem>.5) py=py<1.18?py/1.18:1.+(py-1.18)*(topKat-1.)/(topKat-1.18);
      vec2 pUv=vec2(vPen.x,py), f=fract(pUv), w=fwidth(pUv)+1e-4;
      float zeminKat=1.-step(1.,py), fab=step(2.5,stil)*step(stil,3.5), sar=step(3.5,stil);
      float mw=max(w.x,w.y), uzak=1.-smoothstep(.35,.9,mw), yakin=1.-smoothstep(.045,.18,mw);
      vec4 k=stil<.5?vec4(.27,.73,.20,.82):stil<1.5?vec4(.14,.86,.30,.80):stil<2.5?vec4(.06,.94,.10,.92):stil<3.5?vec4(.24,.76,.15,.85):vec4(.27,.73,.14,.86);   // kamienica, blok, cam, fabrika, saray
      float kapiBay=zeminKat*step(0.,vPen.z)*step(stil,1.5)*step(.74,hs(vec2(floor(vPen.x),tohum*53.1)));
      float dukkanBay=zeminKat*step(0.,vPen.z)*step(stil,1.5)*(1.-kapiBay)*step(.22,hs(vec2(floor(vPen.x)+7.,tohum*31.7))+kamZem*.5);
      if(dukkanBay>.5) k=vec4(.10,.90,.24,.84);
      vec2 m=smoothstep(k.xz-w,k.xz+w,f)*(1.-smoothstep(k.yw-w,k.yw+w,f));
      vec2 kem=vec2((f.x-.5)/.26,max(0.,f.y-.60)/.25); float kemR=length(kem), kemW=max(w.x/.26,w.y/.25);
      float fabPenc=smoothstep(.15-w.y,.15+w.y,f.y)*(1.-smoothstep(1.-kemW,1.+kemW,kemR));
      float hamPenc=mix(m.x*m.y,fabPenc,fab)*(1.-kapiBay);
      float koseMes=min(vCephe.x,vCephe.z-vCephe.x);
      float sarPil=sar*step(2.4,vCephe.z)*(1.-smoothstep(.60,.74,koseMes)), fabSacak=fab*(1.-smoothstep(.19,.23,ustMes));
      if(vPen.z>=0.) hamPenc*=1.-max(sarPil,fabSacak);
      float dolu=mix((k.y-k.x)*(k.w-k.z),.32,fab)*(1.-sarPil*.5)*(1.-kapiBay*.8), pc=mix(dolu,hamPenc,uzak)*step(0.,vPen.z);
      float r=fract(sin(dot(floor(pUv),vec2(12.99,78.23))+tohum*37.7)*43758.5); yak=mix(.3,step(stil>1.5&&stil<2.5?.62:stil>2.5?.66:.7,r),uzak)*pc*gece;
      if(vPen.z>=0.){ float bant=stil<.5?zeminKat*.18+(1.-smoothstep(.06,.06+w.y,f.y))*.14*uzak:stil<1.5?(1.-smoothstep(.10,.10+w.y,f.y))*.22*uzak+step(.5,fract(floor(vPen.x)*.5))*.05:0.; diffuseColor.rgb*=1.-bant; }
      vec2 wp2=vec2(vWp.x+vWp.z,vWp.y);
      float leke=gr(wp2*.35), renkFark=(gr(wp2*.14)-.5)*sil(wp2*.14);
      float kirmizi=max(step(1.3,diffuseColor.r/max(diffuseColor.g,.01)),fab);
      diffuseColor.rgb*=.89+.18*leke+.08*(1.-smoothstep(0.,2.5,vWp.y))*(leke-1.);
      diffuseColor.rgb+=vec3(.03,.015,-.02)*renkFark*(1.-kirmizi);
      vec2 yagUv=vec2((vWp.x+vWp.z)*1.5,vWp.y*.22);
      float yagIz=smoothstep(.52,.86,gr(yagUv))*sil(yagUv)*yakin*(.35+.65*(1.-smoothstep(0.,.55,ustMes)));
      diffuseColor.rgb*=1.-yagIz*.13;
      float koseW=max(.35,fwidth(koseMes)*2.), koseAO=1.-smoothstep(0.,koseW+.45,koseMes);
      float sacakAO=1.-smoothstep(0.,.34,ustMes);
      diffuseColor.rgb*=1.-koseAO*.14-sacakAO*.16;
      vec2 tg=vec2(vPen.x*7.,vPen.y*13.); tg.x+=.5*mod(floor(tg.y),2.); vec2 tf=fract(tg); float derz=1.-step(.1,tf.x)*step(.16,tf.y);
      diffuseColor.rgb*=1.+kirmizi*sil(tg)*(.24*(hs(floor(tg))-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.58+vec3(.17),derz*kirmizi*sil(tg)*(fab>.5?.80:.6));
      if(vPen.z>=0.&&(stil<1.5||stil>2.5)){
        float kaideH=stil<.5?.88:.66, kw=max(.04,fwidth(vWp.y)*1.5);
        float kaide=1.-smoothstep(kaideH-kw,kaideH+kw,vWp.y);
        vec2 kt=vec2((vWp.x+vWp.z)*1.15,vWp.y*2.4); kt.x+=.5*mod(floor(kt.y),2.); vec2 kf=fract(kt);
        float kDerz=(1.-step(.06,kf.x)*step(.10,kf.y))*sil(kt);
        vec3 tasRenk=mix(diffuseColor.rgb*.62,vec3(.45,.44,.41),.58)*(1.-kDerz*.26+(.10*(hs(floor(kt))-.5))*sil(kt));
        diffuseColor.rgb=mix(diffuseColor.rgb,tasRenk,kaide*uzak);
        float kaideGolge=smoothstep(kaideH-kw,kaideH+kw,vWp.y)*(1.-smoothstep(kaideH+.04,kaideH+.14,vWp.y));
        diffuseColor.rgb*=1.-kaideGolge*.18*yakin;
      }
      if(kapiBay>.5){
        vec2 kp=smoothstep(vec2(.25,.02)-w,vec2(.25,.02)+w,f)*(1.-smoothstep(vec2(.75,.84)-w,vec2(.75,.84)+w,f));
        vec2 kCer=smoothstep(vec2(.20,.0)-w,vec2(.20,.0)+w,f)*(1.-smoothstep(vec2(.80,.89)-w,vec2(.80,.89)+w,f));
        float kAc=kp.x*kp.y*uzak, kDis=kCer.x*kCer.y*uzak*(1.-kAc);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.79,.73),kDis*.78);
        vec3 kapiR=mix(vec3(.22,.16,.13),vec3(.16,.19,.24),step(.5,tohum));
        float kPanel=smoothstep(.04,.07,abs(f.x-.5))*yakin;
        float ustCam=smoothstep(.68-w.y,.68+w.y,f.y)*(1.-smoothstep(.81-w.y,.81+w.y,f.y))*smoothstep(.29-w.x,.29+w.x,f.x)*(1.-smoothstep(.71-w.x,.71+w.x,f.x));
        vec3 kIci=mix(kapiR*(.84+.16*kPanel),mix(gokRenk*.55,vec3(.78,.56,.26),gece*.7),ustCam*yakin);
        diffuseColor.rgb=mix(diffuseColor.rgb,kIci,kAc);
      }
      if(dukkanBay>.5){
        float tabelaBant=smoothstep(.86-w.y,.86+w.y,f.y)*(1.-smoothstep(.97-w.y,.97+w.y,f.y))*smoothstep(.07-w.x,.07+w.x,f.x)*(1.-smoothstep(.93-w.x,.93+w.x,f.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.52+vec3(.12,.14,.18),tabelaBant*yakin*.85);
      }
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
      if(vPen.z>=0.&&stil<1.5&&kapiBay<.5){
        vec2 cm=smoothstep(k.xz-.052-w,k.xz-.052+w,f)*(1.-smoothstep(k.yw+.052-w,k.yw+.052+w,f));
        float perv=cm.x*cm.y*(1.-hamPenc)*uzak;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.79),perv*.76);
        float den=smoothstep(k.z-.062-w.y,k.z-.062+w.y,f.y)*(1.-smoothstep(k.z-w.y,k.z+w.y,f.y))*smoothstep(k.x-.075-w.x,k.x-.075+w.x,f.x)*(1.-smoothstep(k.y+.075-w.x,k.y+.075+w.x,f.x));
        float denG=smoothstep(k.z-.095-w.y,k.z-.095+w.y,f.y)*(1.-smoothstep(k.z-.062-w.y,k.z-.062+w.y,f.y))*smoothstep(k.x-.065-w.x,k.x-.065+w.x,f.x)*(1.-smoothstep(k.y+.065-w.x,k.y+.065+w.x,f.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.71),den*yakin*.92);
        diffuseColor.rgb*=1.-denG*yakin*.26;
      }
      float orta=fab>.5?(step(abs(fract((f.x-.24)/.52*2.)-.5),.085)+step(abs(fract((f.y-.15)/.70*4.)-.5),.085)):sar>.5?(step(abs(f.x-.5),.024)+step(abs(f.y-.38),.018)+step(abs(f.y-.66),.018)):(step(abs(f.x-.5),.022)+step(abs(f.y-mix(k.z,k.w,.68)),.018)*(1.-dukkanBay));
      float cubukSil=1.-smoothstep(.02,.08,mw);
      if(vPen.z>=0.&&fab>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.23),hamPenc*uzak*min(orta,1.)*cubukSil*.92);
      pc*=1.-(fab>.5?.82:.85)*min(orta,1.)*uzak*cubukSil;
      vec2 penIc=clamp((f-k.xz)/max(k.yw-k.xz,vec2(.01)),0.,1.);
      vec3 camGun=stil>3.5?vec3(.25,.34,.44):stil>2.5?vec3(.20,.26,.33):stil>1.5?vec3(.36,.50,.60):vec3(.30,.40,.50);
      vec3 camGok=mix(camGun*.76,mix(camGun,gokRenk,.55),smoothstep(.15,.95,penIc.y));
      vec3 camR=mix(camGok,vec3(.07,.10,.17),gece);
      float perdeR=hs(floor(pUv)+vec2(19.7,41.3)+tohum*23.1);
      if(stil<1.5&&dukkanBay<.5&&perdeR>.52){
        float yanPerde=step(penIc.x,.23+(.06*(1.-penIc.y)))+step(.77-(.06*(1.-penIc.y)),penIc.x);
        float stor=step(.58,penIc.y)*step(.76,perdeR);
        float perdeM=min(max(yanPerde,stor),1.)*yakin;
        vec3 perdeRenk=mix(vec3(.82,.80,.75),vec3(.24,.23,.26),gece)*(1.-.15*sin(penIc.x*24.));
        camR=mix(camR,perdeRenk,perdeM*.72);
      }
      float derinG=max(smoothstep(.84,.98,penIc.y),max(1.-smoothstep(.02,.13,penIc.x),smoothstep(.87,.98,penIc.x))*.75)*yakin;
      camR*=1.-derinG*.48;
      diffuseColor.rgb=mix(diffuseColor.rgb,camR,pc);`)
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
    const u = Math.max(L < 2 ? 0 : 1, Math.round(L / uAdim)), v = Math.max(1, Math.round(h / vAdim)), s = basit || !u ? -1 : Math.floor(tohum * 253) / 256 + stilNo, o = i * 17;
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

const ozelId = new Map(), secilebilir = [], sokaklar = [], bolgeGruplari = [];
const veri = [];
function bolgeKur(z, kutu) {
  veri.push(z);
  const g = new THREE.Group(), D = yeni(), C = yeni();
  for (const b of z.binalar) {
    if (yapilar.has(b.id)) { b.stil = 'ozel'; tarihiKur(b, g); continue; }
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
  T.castShadow = true; T.frustumCulled = G.frustumCulled = false; g.add(T, G); lambalar.bolgeEkle(z, g); sahne.add(g);
  if (kutu) bolgeGruplari.push({ id: z.id, kutu, g });
  golgeZorla = kirli = true;
}
let geceMi = true, golgeZorla = true;
const ortam = { bulut: 0, kar: 0, icerde: false };   // hava.js ve oyuncu.js değiştirir, sonra isik() çağırır
const kamera = kameraKur({ YON, ortam, tuval, lambalar, ciz: () => { kirli = true; } });
const ZEMIN0 = M.zemin.color.clone(), YESIL0 = M.yesil.color.clone(), BEYAZ = new THREE.Color(0xe4e9f1);
const _arkaA = new THREE.Color(), _arkaB = new THREE.Color();
function isik() {
  kamera.icerdeAyarla(ortam.icerde);
  const n = geceMi && !ortam.icerde, b = ortam.icerde ? 0 : ortam.bulut; gece.value = +n; karU.value = ortam.kar; lambalar.geceAyarla(n);
  M.zemin.color.copy(ZEMIN0).lerp(BEYAZ, ortam.kar * .8); M.yesil.color.copy(YESIL0).lerp(BEYAZ, ortam.kar * .7);
  _arkaA.setHex(ortam.icerde ? 0x1b2036 : n ? 0x141a2e : 0xbcd3e0).lerp(_arkaB.setHex(n ? 0x1d2230 : 0x9aa5ae), b);
  if (!sahne.background) sahne.background = _arkaA.clone(); else sahne.background.copy(_arkaA);
  gokRenkU.value.setHex(n ? 0x1c2540 : 0x8fbce0).lerp(_arkaB.setHex(n ? 0x222838 : 0x9aa6b0), b);
  gok.color.set(n ? 0xa9b2d0 : 0xe6f0ff); gok.groundColor.set(n ? 0x2a2f4a : 0x9a9078); gok.intensity = n ? 1.15 : 1.7 + b * .2;
  gunes.color.set(n ? 0x9fb4ff : 0xfff0d6); gunes.intensity = (n ? .9 : 2.4) * (1 - b * .65); $('#isik').textContent = geceMi ? 'Gündüz yap' : 'Gece yap';
  oyun?.goz?.isikGuncelle(geceMi, ortam);
  golgeZorla = kirli = true;
}
$('#isik').onclick = () => { geceMi = !geceMi; isik(); };
const golgeYer = new THREE.Vector3(1e9, 0, 0), GUNES_OFSET = new THREE.Vector3(-900, 1500, 500); let golgeOlcek = 0;
function golgeGuncelle(cx, cz, s, durdu) {
  const dx = golgeYer.x - cx, dz = golgeYer.z - cz;
  if (dx * dx + dz * dz < (s * .22) ** 2 && s < golgeOlcek * 1.05 && !(durdu && s < golgeOlcek * .8) && !golgeZorla) return;
  golgeZorla = false; golgeYer.set(cx, 0, cz); golgeOlcek = s; const c = gunes.shadow.camera; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 5000 }); c.updateProjectionMatrix();
  gunes.target.position.set(cx, 0, cz); gunes.position.set(cx + GUNES_OFSET.x, GUNES_OFSET.y, cz + GUNES_OFSET.z); renderer.shadowMap.needsUpdate = true;
}
function yerlestir(durdu) {
  if (oyun.goz?.etkin) { oyun.goz.yerlestir(durdu); return; }
  const w = innerWidth, h = innerHeight, o = w / h; kam.left = -olcek * o; kam.right = olcek * o; kam.top = olcek; kam.bottom = -olcek;
  kam.position.copy(hedef).addScaledVector(YON, 4000); kam.lookAt(hedef); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
  const s = Math.min(olcek * Math.max(1.9, o * 1.5), 1600);
  golgeGuncelle(hedef.x, hedef.z, s, durdu);
}
let dizin, bolgeId = null;
let _baslikK = [0, 0, 0, 0], _baslikKirli = true;
const boyut = () => { renderer.setSize(innerWidth, innerHeight); _baslikKirli = true; if (dizin) for (const y of dizin.ozel) y.etW = 0; kirli = true; }; addEventListener('resize', boyut); boyut();
// Kontrol: sürükle kaydır, tekerlek ya da iki parmak yakınlaştır
const isin = new THREE.Raycaster(), duzlem = new THREE.Plane(new THREE.Vector3(0, 1, 0)), nk = new THREE.Vector2(), _yerV = new THREE.Vector3();
const isinla = (x, y) => (isin.setFromCamera(nk.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), aktifKam), isin);
const yer = (x, y) => isinla(x, y).ray.intersectPlane(duzlem, _yerV.set(0, 0, 0));
const par = new Map(); let ustunde = null, kaydi = 0;
const kisit = () => { git.x = THREE.MathUtils.clamp(git.x, -2800, 1800); git.z = THREE.MathUtils.clamp(git.z, -1850, 2100); };
function yakin(k) { gitOlcek = THREE.MathUtils.clamp(gitOlcek * k, 20, 1500); }
tuval.onpointerdown = e => { if (oyun.goz?.etkin || kamera.sagBas(e)) return; tuval.setPointerCapture(e.pointerId); par.set(e.pointerId, [e.clientX, e.clientY]); kaydi = 0; };
const oyun = window.oyun = {
  renderer, sahne,
  get kam() { return aktifKam; },
  set kam(k) { aktifKam = k || kam; },
  kamOrto: kam, lambalar, bolgeGruplari,
  get geceMi() { return geceMi; },
  hedef, git, veri, secilebilir, ortam, isik, yereGit, bolgeyeGit, golgeGuncelle,
  golgeYenile() { golgeZorla = true; },
  kare: null, takip: false, ciz() { kirli = true; }, zum(k) { gitOlcek = k; }, geceYap(g) { geceMi = g; isik(); }, don: kamera.don, get bakis() { return kamera.bakis; }, get olcek() { return olcek; },
};
const _yerA = new THREE.Vector3();
tuval.onpointermove = e => {
  if (oyun.goz?.etkin || kamera.sagSurukle(e)) return;
  const o = par.get(e.pointerId);
  if (!o) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; const y = v?.object.userData.yerler[0] || null; if (y !== ustunde) { ustunde = y; vurgula(y); } tuval.classList.toggle('sec', !!y); return; }
  if (par.size === 2) { const [a, b] = [...par.values()], once = Math.hypot(a[0] - b[0], a[1] - b[1]); par.set(e.pointerId, [e.clientX, e.clientY]); const [c, d] = [...par.values()]; yakin(once / (Math.hypot(c[0] - d[0], c[1] - d[1]) || 1)); kaydi = 9; return; }
  if (ortam.icerde) return;   // oda haritanın çok dışında: kaydırma kamerayı şehre fırlatır
  const a = yer(...o); if (!a) return; _yerA.copy(a); const b = yer(e.clientX, e.clientY); if (!b) return;
  git.add(_yerA.sub(b)); kisit(); hedef.copy(git); oyun.takip = false; kaydi += Math.hypot(e.clientX - o[0], e.clientY - o[1]); par.set(e.pointerId, [e.clientX, e.clientY]); tuval.classList.add('tut'); kirli = true;
};
tuval.onpointerup = tuval.onpointercancel = e => { if (oyun.goz?.etkin) { par.clear(); return; } if (kamera.sagBirak(e)) return; const vardi = par.delete(e.pointerId); tuval.classList.remove('tut'); if (vardi && kaydi < 5 && e.type === 'pointerup' && !ortam.icerde) { const v = isinla(e.clientX, e.clientY).intersectObjects(secilebilir, false)[0]; if (v) { oyun.takip = false; yereGit(v.object.userData.yerler[0]); } } };
tuval.addEventListener('wheel', e => { if (oyun.goz?.etkin) return; e.preventDefault(); yakin(Math.exp(e.deltaY * .0012)); }, { passive: false });
tuval.oncontextmenu = e => e.preventDefault();
let kontur = null;
function vurgula(y) {
  if (kontur) { sahne.remove(kontur); kontur.geometry.dispose(); kontur = null; }
  if (y?.mesh) { kontur = new THREE.LineSegments(new THREE.EdgesGeometry(y.mesh[1].geometry, 30), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })); kontur.position.y = .3; sahne.add(kontur); }
  kirli = true;
}
function yereGit(y) { if (ortam.icerde) return; git.set(y.p[0], 0, -y.p[1]); gitOlcek = 110; ustunde = y; vurgula(y); }
function bolgeyeGit(b) { if (ortam.icerde) return; const k = b.kutu; git.set((k[0] + k[2]) / 2, 0, -(k[1] + k[3]) / 2); gitOlcek = Math.min((k[2] - k[0]) / 2.6, (k[3] - k[1]) / 1.7); }
function baslikKutu() {
  if (_baslikKirli) { const k = $('#baslik').getBoundingClientRect(); _baslikK[0] = k.left; _baslikK[1] = k.top; _baslikK[2] = k.right; _baslikK[3] = k.bottom; _baslikKirli = false; }
  return _baslikK;
}
const sokakEt = Array.from({ length: 16 }, () => { const e = Object.assign(document.createElement('div'), { className: 'sokak' }); document.body.append(e); return e; });
const _v = new THREE.Vector3(), _yazilan = new Set(), _dolu = [], _ozelSira = [];
function sokakAdlari(dolu, v, gozEtkin) {
  let n = 0; _yazilan.clear();   // sokak başına ekranda tek ad
  const cx = aktifKam.position.x, cz = aktifKam.position.z;
  if (olcek < 300 || gozEtkin) for (let i = 0; i < sokaklar.length; i++) {
    const k = sokaklar[i];
    if (_yazilan.has(k.ad)) continue;
    if (gozEtkin && (k.p[0] - cx) ** 2 + (-k.p[1] - cz) ** 2 > 150 * 150) continue;
    v.set(k.p[0], gozEtkin ? 2 : 0, -k.p[1]).project(aktifKam);
    if (v.z > 1 || v.z < -1 || Math.abs(v.x) > .95 || Math.abs(v.y) > .85) continue;
    const x = (v.x + 1) / 2 * innerWidth, t = (1 - v.y) / 2 * innerHeight, w = k.ad.length * 3.6 + 6;
    const r0 = x - w, r1 = t - 9, r2 = x + w, r3 = t + 9;
    let cakisti = false;
    for (let j = 0; j < dolu.length; j++) { const d = dolu[j]; if (r0 < d[2] && r2 > d[0] && r1 < d[3] && r3 > d[1]) { cakisti = true; break; } }
    if (cakisti) continue;
    dolu.push([r0, r1, r2, r3]); _yazilan.add(k.ad); const e = sokakEt[n++];
    if (e.textContent !== k.ad) e.textContent = k.ad;
    e.style.transform = `translate(${x | 0}px,${t | 0}px) translate(-50%,-50%)`;
    if (n === sokakEt.length) break;
  }
  for (let i = 0; i < sokakEt.length; i++) { const h = i >= n; if (sokakEt[i].hidden !== h) sokakEt[i].hidden = h; }
}
let _sonUstunde = undefined;
function etiketler() {
  if (ortam.icerde) {
    for (let i = 0; i < dizin.ozel.length; i++) { const e = dizin.ozel[i].et; if (e.style.visibility !== 'hidden') e.style.visibility = 'hidden'; }
    for (let i = 0; i < sokakEt.length; i++) if (!sokakEt[i].hidden) sokakEt[i].hidden = true;
    return;
  }
  const gozEtkin = !!oyun.goz?.etkin;
  const cx = aktifKam.position.x, cz = aktifKam.position.z;
  _dolu.length = 0; _dolu.push(baslikKutu());
  if (_ozelSira.length !== dizin.ozel.length) { _ozelSira.length = 0; for (const y of dizin.ozel) _ozelSira.push(y); _sonUstunde = undefined; }
  if (gozEtkin) {
    for (let i = 0; i < _ozelSira.length; i++) { const y = _ozelSira[i]; y._d2 = (y.p[0] - cx) ** 2 + (-y.p[1] - cz) ** 2; }
    _ozelSira.sort((a, b) => a._d2 - b._d2);
    _sonUstunde = undefined;
  } else if (ustunde !== _sonUstunde) {
    _sonUstunde = ustunde;
    _ozelSira.sort((a, b) => (b === ustunde) - (a === ustunde));
  }
  for (let i = 0; i < _ozelSira.length; i++) {
    const y = _ozelSira[i];
    if (gozEtkin && y._d2 > 380 * 380) { if (y.et.style.visibility !== 'hidden') y.et.style.visibility = 'hidden'; continue; }
    _v.set(y.p[0], y.h + 3, -y.p[1]).project(aktifKam);
    let ok = _v.z <= 1 && _v.z >= -1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05;
    let r0 = 0, r1 = 0, r2 = 0, r3 = 0;
    if (ok) {
      const x = (_v.x + 1) / 2 * innerWidth, t = (1 - _v.y) / 2 * innerHeight;
      const w = y.etW || (y.etW = y.et.offsetWidth || y.ad.length * 8 + 18);
      r0 = x - w / 2; r1 = t - 28; r2 = x + w / 2; r3 = t;
      for (let j = 0; j < _dolu.length; j++) { const d = _dolu[j]; if (r0 < d[2] && r2 > d[0] && r1 < d[3] && r3 > d[1]) { ok = false; break; } }
    }
    const vis = ok ? 'visible' : 'hidden';
    if (y.et.style.visibility !== vis) y.et.style.visibility = vis;
    if (ok) { _dolu.push([r0, r1, r2, r3]); y.et.style.transform = `translate(${r0 | 0}px,${r1 | 0}px)`; }
    y.et.classList.toggle('uzerinde', y === ustunde);
  }
  sokakAdlari(_dolu, _v, gozEtkin);
  const bx = gozEtkin ? (oyun.ben?.x ?? hedef.x) : hedef.x;
  const by = gozEtkin ? (oyun.ben?.y ?? -hedef.z) : -hedef.z;
  const b = dizin.bolgeler.find(b => bx >= b.kutu[0] && bx <= b.kutu[2] && by >= b.kutu[1] && by <= b.kutu[3]);
  if (b && b.id !== bolgeId) { bolgeId = b.id; $('#bolgeAd').textContent = b.ad; _baslikKirli = true; for (const d of $('#alt').children) { d.classList.toggle('acik', d.dataset.id === b.id); if (d.dataset.id === b.id) $('#alt').scrollTo({ left: d.offsetLeft - innerWidth / 2 + d.offsetWidth / 2, behavior: 'smooth' }); } }
}
let onceki = 0, hareketli = false;
renderer.setAnimationLoop(an => {
  if (!dizin) return; const k = 1 - Math.exp(-Math.min(an - onceki, 200) / 110); const dt = Math.min(an - onceki, 60) / 1000; if (kamera.kare(dt)) kirli = true; oyun.kare?.(dt); onceki = an;
  if (!oyun.goz?.etkin) {
    const d = hedef.distanceTo(git), f = Math.abs(gitOlcek - olcek);
    if (d > .3 || f > .1) { hedef.lerp(git, k); olcek += (gitOlcek - olcek) * k; hareketli = kirli = true; } else if (hareketli) { hareketli = false; kirli = true; }
  }
  if (kirli) { kirli = false; yerlestir(!hareketli); renderer.render(sahne, aktifKam); etiketler(); }
});
$('#yerBtn').onclick = e => { const p = $('#yerler'); p.hidden = !p.hidden; e.currentTarget.setAttribute('aria-expanded', !p.hidden); };
isik(); dizin = await al('index.json');
for (const y of dizin.ozel) { y.et = Object.assign(document.createElement('div'), { className: 'et ' + y.tur, textContent: y.ad }); document.body.append(y.et); ozelId.has(y.bina) ? ozelId.get(y.bina).push(y) : ozelId.set(y.bina, [y]); }
for (const b of dizin.bolgeler) { const d = Object.assign(document.createElement('button'), { textContent: b.ad.split(':')[0], onclick: () => bolgeyeGit(b) }); d.dataset.id = b.id; $('#alt').append(d); }
for (const t in TUR) { $('#yerler').append(Object.assign(document.createElement('h3'), { textContent: TUR[t][0] })); for (const y of dizin.ozel.filter(y => y.tur === t)) $('#yerler').append(Object.assign(document.createElement('button'), { textContent: y.ad, onclick: () => yereGit(y) })); }
bolgeyeGit(dizin.bolgeler[0]); hedef.copy(git); olcek = gitOlcek; let n = 0;
await Promise.all(dizin.bolgeler.map(async b => { bolgeKur({ id: b.id, ...await al(b.id + '.json') }, b.kutu); sokaklar.sort((a, b) => b.L - a.L); $('#durum').textContent = ++n < dizin.bolgeler.length ? `Yükleniyor ${n}/${dizin.bolgeler.length}` : `${dizin.bolgeler.reduce((t, b) => t + b.bina, 0).toLocaleString('tr')} gerçek bina`; _baslikKirli = true; }));
oyun.dizin = dizin;
simgelerKur(oyun); kiliseKur(oyun); basecampKur(oyun); mimariKur(oyun);
await import('./oyuncu.js'); import('./hava.js'); import('./ses.js');
