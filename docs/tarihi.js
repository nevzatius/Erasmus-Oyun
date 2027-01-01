import * as THREE from 'three';
import { mat as malz } from './malzeme.js';
import { birlestir } from './simgeler.js';

// OSM tabanları ve girişin karşısındaki ziyaret noktaları. Yükseklikler temsili.
export const yapilar = new Map([
  ['w174955733', { ad: 'Aleksander Newski', p: [-786, 484], renk: 0xe9b85e, h: 10 }],
  ['w107422365', { ad: 'Święta Olga', p: [-711, 630], renk: 0xb75c48, h: 11 }],
  ['w104252448', { ad: 'Zesłania Ducha Świętego', p: [-1388, 1134], renk: 0xe6c89e, h: 18 }],
  ['w175856966', { ad: 'Podwyższenia Krzyża', p: [-932, -79], renk: 0xeee0bd, h: 16 }]
]);

const krem = 0xffefd1, altin = 0xe2aa3e, bakir = 0x477872, mavi = 0x235288, cam = 0x294055;
export function tarihiKur(b, grup) {
  const { ad, h, renk } = yapilar.get(b.id);
  const parcalar = new Map();
  function ekle(c, g) {
    if (!parcalar.has(c)) parcalar.set(c, []);
    parcalar.get(c).push(g);
  }
  const kutu = (c,x,y,z,w,d,boy,a=0) => ekle(c,new THREE.BoxGeometry(w,boy,d).rotateY(a).translate(x,z+boy/2,-y));
  const halka = (c,x,y,z,r,boy,ust=r,n=24) => ekle(c,new THREE.CylinderGeometry(ust,r,boy,n).translate(x,z+boy/2,-y));
  function hac(x,y,z,k) {
    kutu(altin,x,y,z,.17*k,.17*k,2.5*k);
    for (const a of [0,Math.PI/2]) kutu(altin,x,y,z+1.5*k,1.45*k,.15*k,.15*k,a);
  }
  // Kemer, taş çerçeve, koyu cam ve orta kayıt.
  function pencere(x,y,z,a,w,boy) {
    const ileri = (d,c,en,uz,alt) => kutu(c,x+Math.sin(a)*d,y-Math.cos(a)*d,alt,en,.12,uz,a);
    for (const [c,d,k] of [[krem,.08,1.24],[cam,.17,1]]) {
      ileri(d,c,w*k,boy,z);
      ekle(c,new THREE.CylinderGeometry(w*k/2,w*k/2,.12,16).rotateX(Math.PI/2).rotateY(a)
        .translate(x+Math.sin(a)*d,z+boy,-y+Math.cos(a)*d));
    }
    ileri(.25,krem,.11,boy+w/2,z);
    ileri(.25,krem,w,.13,z+boy);
    ileri(.22,krem,w*1.4,.26,z-.16);
  }
  const sekil = new THREE.Shape(b.p.map(([x,y])=>new THREE.Vector2(x,y)));
  function kat(c,z,d) {
    ekle(c,new THREE.ExtrudeGeometry(sekil,{depth:d,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,z,0));
  }
  kat(renk,0,h); kat(bakir,h,.24);
  const cevre = b.p.reduce((s,[x,y],i)=>{const q=b.p[(i+1)%b.p.length];return s+x*q[1]-y*q[0];},0);
  b.p.forEach(([x,y],i)=>{
    const [u,v]=b.p[(i+1)%b.p.length], L=Math.hypot(u-x,v-y);
    if (!L) return;
    const a=Math.atan2(v-y,u-x)+(cevre<0?Math.PI:0);
    for (const z of [1,h*.36,h-1.1,h-.4]) kutu(krem,(x+u)/2,(y+v)/2,z,L+.1,.36,.28,a);
    const n=Math.floor(L/3.2);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n, X=x+(u-x)*f,Y=y+(v-y)*f;
      pencere(X,Y,h*.44,a,1.45,h*.29);
      if(h>=15) pencere(X,Y,1.6,a,1.2,2);
    }
  });
  function tambur(x,y,z,r,boy,c,n=12) {
    halka(c,x,y,z,r,boy,r,n);
    for (let i=0;i<n;i++) {
      const a=(i+.5)*2*Math.PI/n, d=r*Math.cos(Math.PI/n);
      pencere(x+Math.sin(a)*d,y-Math.cos(a)*d,z+boy*.17,a,r*3/n,boy*.52);
    }
    for(const t of [0,boy-.32]) halka(krem,x,y,z+t,r*1.06,.34,r*1.06,n);
  }
  function kubbe(x,y,z,r,c,sogan=false) {
    const profil=sogan ? [.68,.91,1,.94,.73,.42,.16,.03] : [1,.99,.96,.9,.82,.7,.54,.32,.03];
    const d=r*(sogan?1.68:1.05)/(profil.length-1);
    for(let i=1;i<profil.length;i++) halka(c,x,y,z+(i-1)*d,profil[i-1]*r,d,profil[i]*r);
    halka(altin,x,y,z,r*1.02,.22);
    hac(x,y,z+d*(profil.length-1)-.1,Math.max(.76,r*.18));
  }
  if(b.id==='w174955733'){
    tambur(-758,491,h,6,5,renk);
    kubbe(-758,491,h+5,6.25,mavi);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      halka(altin,-758+5.46*Math.sin(a),491+5.46*Math.cos(a),h+8.1,.23,.41,.18,6);
    }
    tambur(-769,487.7,h,3.05,9,renk,8);
    kubbe(-769,487.7,h+9,3.12,altin,true);
  } else if(b.id==='w107422365'){
    kutu(renk,-696,632,h,6.6,6.6,4,.13);
    tambur(-696,632,h+4,3.25,5,renk,8);
    kubbe(-696,632,h+9,3.55,bakir,true);
    kutu(bakir,-685,634,h+.25,16,7.4,4,.13);
    tambur(-679,635,h+4,1.75,2.8,krem,8);
    kubbe(-679,635,h+6.8,1.75,altin,true);
  } else if(b.id==='w104252448'){
    tambur(-1378,1099,h,10.3,7,renk,8);
    kubbe(-1378,1099,h+7,10.5,bakir);
    for(const [x,y,r] of [[-1390,1102,2.6],[-1365,1100,2.6],[-1386,1087,2.4],[-1373,1088,2.4],[-1389,1112,2],[-1376,1114,2]]){
      tambur(x,y,h,r,5,renk,8);
      halka(bakir,x,y,h+5,r*1.15,7,0,8); hac(x,y,h+12,.64);
    }
  } else {
    // Uzun nef ve çapraz kolun iki eğimli çatıları.
    for(const [x,y,w,d,a] of [[-886,-73,49,20,.14],[-884,-73,32,10,1.71]]){
      for(const s of [-1,1]) ekle(bakir,new THREE.BoxGeometry(w,.45,d*.58)
        .rotateX(s*.5).translate(0,0,s*d/4).rotateY(a).translate(x,h+2.8,-y));
    }
    kutu(renk,-909,-76,h,8,8,8,.14);
    tambur(-909,-76,h+8,4.2,8,renk,8);
    halka(bakir,-909,-76,h+16,4.8,12,.22,8); hac(-909,-76,h+28,1.25);
  }
  for(const [color,geo] of parcalar){
    const m=new THREE.Mesh(birlestir(geo),malz({color}));
    m.name=ad; m.castShadow=m.receiveShadow=true; grup.add(m);
  }
}
