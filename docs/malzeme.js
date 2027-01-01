// Görünüm malzemeleri: kalite ayarı, zemin dokuları, cepheler, çatılar. Dokuların tamamı kodla üretilir.
import * as THREE from 'three';

/* ---------- Kalite: hafif (telefon), normal, yuksek. Değişince sayfa yenilenir ---------- */
const KALITELER = ['hafif', 'normal', 'yuksek'];
const tarayici = typeof document !== 'undefined' && typeof matchMedia === 'function';   // testler Node'da da yükler
const secili = () => { if (!tarayici) return 'hafif'; const s = new URLSearchParams(location.search).get('kalite'); if (KALITELER.includes(s)) return s; try { return localStorage.erasmusKalite; } catch { return null; } };
export const dokunmatik = tarayici && matchMedia('(pointer:coarse)').matches;
export const kalite = KALITELER.includes(secili()) ? secili() : dokunmatik ? 'hafif' : 'normal';
export const HAFIF = kalite === 'hafif', YUKSEK = kalite === 'yuksek';
export function kaliteSec(k) { try { localStorage.erasmusKalite = k; } catch { } const u = new URL(location.href); u.searchParams.delete('kalite'); location.href === u.href ? location.reload() : location.replace(u); }

/* ---------- Gürültü dokusu: R değer gürültüsü (64 hücre), G fbm (16 birim). Her pikselde hesaplamaktan çok daha ucuz ---------- */
function gurultuDoku(N) {
  let th = 11; const rnd = () => (th = th * 16807 % 2147483647) / 2147483647, T = Array.from({ length: 256 * 256 }, rnd), d = new Uint8Array(N * N * 4);
  const gr = (x, y, per, kay) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = i % per + kay, b = (i + 1) % per + kay, c = (j % per + kay) * 256, e = ((j + 1) % per + kay) * 256; return (T[a + c] * (1 - f) + T[b + c] * f) * (1 - g) + (T[a + e] * (1 - f) + T[b + e] * f) * g; };
  const okt = N >= 1024 ? 5 : 4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4; let s = 0, a = .5, per = 16; for (let k = 0; k < okt; k++) { s += a * gr(x / N * per, y / N * per, per, per === 256 ? 0 : k * 3); a *= .5; per *= 2; if (per > 250) break; }
    d[o] = gr(x / N * 64, y / N * 64, 64, 100) * 255; d[o + 1] = Math.max(0, Math.min(1, (s - .455) * 1.4 + .49)) * 255; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = HAFIF ? 1 : 4; t.needsUpdate = true; return t;
}
// Ortak değişkenler. maske: R taş/çim, G sokak lambası ışığı (kuşbakışı, bütün şehir)
const bosDoku = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); bosDoku.needsUpdate = true;
export const U = {
  gurT: { value: gurultuDoku(HAFIF ? 512 : 1024) }, maske: { value: bosDoku }, maskeK: { value: new THREE.Vector3(0, 0, 1e9) },
  gece: { value: 1 }, kar: { value: 0 }, islak: { value: 0 }, lambaG: { value: 0 }, gokRenk: { value: new THREE.Color(0x88b4dc) }, yansi: { value: bosDoku }, coz: { value: new THREE.Vector2(1, 1) },
};
const GURULTU = `varying vec3 vWp; uniform sampler2D gurT, maske; uniform vec3 maskeK; uniform float lambaG; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 float gr(vec2 p){return texture2D(gurT,p/64.).r;} float fbm(vec2 p){return texture2D(gurT,p/16.).g;}
 float sil(vec2 p){vec2 w=fwidth(p);return 1.-smoothstep(.25,.8,max(w.x,w.y));}
 vec4 maskeOku(vec2 q){vec2 m=(q-maskeK.xy)/maskeK.z+.5; return m.x<0.||m.y<0.||m.x>1.||m.y>1.?vec4(1.,0.,0.,1.):texture2D(maske,vec2(m.x,1.-m.y));}
 vec3 lambaIsik(vec3 n){ return vec3(1.,.60,.27)*maskeOku(vWp.xz+n.xz*1.3).g*exp(-max(0.,vWp.y-5.)*.20)*(.5+.5*abs(n.y))*lambaG; }`;
const LAMBA = '#include <emissivemap_fragment>\nif(lambaG>0.) totalEmissiveRadiance+=diffuseColor.rgb*lambaIsik(inverseTransformDirection(normal,viewMatrix));';
const dunya = s => {
  Object.assign(s.uniforms, { gurT: U.gurT, maske: U.maske, maskeK: U.maskeK, lambaG: U.lambaG });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
 wq=instanceMatrix*wq;
#endif
 vWp=(modelMatrix*wq).xyz; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GURULTU).replace('#include <emissivemap_fragment>', LAMBA);
};
const temel = p => { if (!HAFIF) return new THREE.MeshStandardMaterial({ roughness: .86, ...p }); const { roughness, metalness, envMapIntensity, ...k } = p; return new THREE.MeshLambertMaterial(k); };
// Oyundaki bütün sıradan nesnelerin malzemesi: kaliteye göre Lambert ya da fiziksel; sokak lambasından ışık alır
export const mat = (p = {}) => { const m = temel(p); m.onBeforeCompile = dunya; m.customProgramCacheKey = () => 'nesne'; return m; };

/* ---------- Zemin ---------- */
const LEVHA = `vec4 levha(vec2 q){ q=mat2(.9912,-.1325,.1325,.9912)*q; vec2 u=q/vec2(.5,.5); vec2 f=fract(u),id=floor(u); float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float s=sil(u*2.5); float fw=max(fwidth(u.x),fwidth(u.y)); float der=(1.-smoothstep(.012,.04+fw*1.6,d))*s*min(1.,.05/(.02+fw)); float h=hs(id); vec3 k=mix(vec3(.335,.325,.305),vec3(.27,.262,.25),h*s+.5*(1.-s)); k*=.78+.42*fbm(q*.5); k*=.9+.2*gr(q*55.); k*=1.-.62*der; k*=1.-.35*smoothstep(.62,.75,fbm(q*1.7+9.)); return vec4(k,-.012*der+.0016*gr(q*50.)*sil(q*50.)+(h-.5)*.002*d*s); }`;
const CIM = `vec4 cim(vec2 q){ float a=fbm(q*.22),b=gr(q*vec2(38.,21.)),c=fbm(q*5.); vec3 k=mix(vec3(.062,.092,.028),vec3(.13,.155,.055),smoothstep(.25,.7,a)); k=mix(k,vec3(.20,.18,.095),smoothstep(.55,.8,fbm(q*.6+4.))*.55); k*=.45+.65*b+.5*c; return vec4(k,b*.02+c*.03); }`;
const YER = {
  asfalt: `vec4 yer(vec2 q){ float g=mix(.5,hs(floor(q*42.))*.55+gr(q*75.)*.45,sil(q*42.)*.9); float l=fbm(q*.35); float cv=gr(q*.9+fbm(q*2.)*.7)-.5,cf=fwidth(cv); float cat=(1.-smoothstep(.004,.010+cf*1.5,abs(cv)))*min(1.,.012/(.004+cf))*sil(q*3.)*smoothstep(.62,.72,gr(q*.11))*.6;
    vec2 yq=q*.13; float yama=step(.9,hs(floor(yq)))*step(.12,fract(yq.x))*step(.3,fract(yq.y)); vec3 k=vec3(.118,.118,.122)*(.72+.5*l)*(.72+.56*g); k=mix(k,k*.68,yama*.7); k*=1.-.65*cat; k+=.012*smoothstep(.55,.8,fbm(q*.08)); return vec4(k,g*.006); }`,
  tas: `vec4 yer(vec2 q){ q=mat2(.9912,-.1325,.1325,.9912)*q; float bx=abs(fract(q.x/3.2)-.5)*3.2, by=abs(fract(q.y/6.)-.5)*6.; float bant=max(step(1.42,bx),step(2.82,by)); vec2 o=bant>.5?vec2(.36,.36):vec2(.135,.115); vec2 u=q/o; float r=floor(u.y); u.x+=.5*mod(r,2.)*(1.-bant)+.25*(hs(vec2(r,3.))-.5); vec2 id=floor(u),f=fract(u); f+=(vec2(hs(id+3.),hs(id+5.))-.5)*.1; vec2 e=min(f,1.-f)*o; float d=min(e.x,e.y); vec2 fq=fwidth(q); float s=1.-smoothstep(.25,.8,max(fq.x,fq.y)/o.y*2.); float kub=smoothstep(.0,.03,d); float fw=max(fq.x,fq.y); float der=(1.-smoothstep(.003,.012+fw*1.5,d))*s*min(1.,.016/(.008+fw)); float h=hs(id+.7);
    vec3 k=mix(vec3(.25,.235,.225),vec3(.36,.33,.305),mix(.5,h,s)); k=mix(k,vec3(.30,.205,.175),step(.8,hs(id+9.))*.55*s); k=mix(k,vec3(.43,.42,.40),bant*.75); k*=.72+.5*fbm(q*.28); k*=.88+.24*gr(q*90.); k*=1.-.7*der; return vec4(k,(kub*.011+(h-.5)*.004)*s); }`,
  levha: LEVHA + 'vec4 yer(vec2 q){ return levha(q); }',
  cim: CIM + 'vec4 yer(vec2 q){ return cim(q); }',
  su: `vec4 yer(vec2 q){ return vec4(vec3(.02,.035,.04)+.02*gr(q*vec2(.25,.6)),.02*fbm(q*1.3)); }`,
  zemin: LEVHA + CIM + `vec4 yer(vec2 q){ float k=smoothstep(.40,.60,maskeOku(q).r+(fbm(q*3.)-.5)*.16); vec4 a=cim(q), b=levha(q); return mix(a,b,k); }`,
};
const KABARTI = h => `{ vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition); vec3 R1=cross(dpy,normal),R2=cross(normal,dpx); float dt=dot(dpx,R1),kx=min(.016,length(dpx)*.7),ky=min(.016,length(dpy)*.5); vec3 gg=sign(dt)*(clamp(dFdx(${h}),-kx,kx)*R1+clamp(dFdy(${h}),-ky,ky)*R2); normal=normalize(abs(dt)*normal-gg); }`;
export const yerMat = [];
export function zeminMat(k) {
  const m = temel({ side: THREE.DoubleSide, roughness: k === 'su' ? .06 : .92 }); yerMat.push(m);
  m.onBeforeCompile = s => {
    dunya(s); Object.assign(s.uniforms, { islak: U.islak, kar: U.kar, yansi: U.yansi, coz: U.coz });
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp;', 'uniform float islak, kar; uniform sampler2D yansi; uniform vec2 coz; varying vec3 vWp;').replace('void main() {', YER[k] + '\nvoid main() {')
      .replace('#include <color_fragment>', `vec4 Y=yer(vWp.xz); diffuseColor.rgb=Y.rgb; float gol=islak*smoothstep(.50,.62,fbm(vWp.xz*.32+3.)); diffuseColor.rgb*=1.-islak*.42;
      float karK=kar*${k === 'cim' || k === 'zemin' ? '.95' : k === 'su' ? '.5' : 'mix(.35,.9,smoothstep(.35,.6,fbm(vWp.xz*.4)))'}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84)*(.9+.14*fbm(vWp.xz*.8)),karK);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.36,islak); roughnessFactor=mix(roughnessFactor,.07,gol);');
    if (!HAFIF) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'float yh=Y.a*(1.-gol*.95)*(1.-karK);' + KABARTI('yh'));
    if (!HAFIF) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if(islak>.01){ vec3 nw=inverseTransformDirection(normal,viewMatrix); vec2 su=gl_FragCoord.xy/coz; su.y=1.-su.y; float ac=clamp(normalize(cameraPosition-vWp).y,0.,1.); float F=.03+.97*pow(1.-ac,4.); vec3 top=vec3(0.); float yay=mix(.055,.004,gol), j=hs(gl_FragCoord.xy*.37);
      for(int i=0;i<8;i++){ float a=(float(i)+j)/8.-.5; top+=min(texture2D(yansi,clamp(su+nw.xz*.05*(1.-gol*.6)+vec2(a*yay*.22*sin(float(i)*2.4),a*yay*2.2),0.,1.)).rgb,vec3(6.)); }
      outgoingLight+=top/8.*F*mix(.55,.95,gol)*islak; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'yer' + k; return m;
}

/* ---------- Cepheler: pencereler gölgelendiriciyle, her duvarda tam sayıda; camın ardında oda, perde ve eşya ---------- */
export const duvarMat = temel({ vertexColors: true });
duvarMat.onBeforeCompile = s => {
  s.uniforms.gece = U.gece; s.uniforms.gokRenk = U.gokRenk; dunya(s);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pen; attribute vec3 cephe; varying vec3 vPen; varying vec3 vCephe; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPen=pen; vCephe=cephe; vNw=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float gece; uniform vec3 gokRenk; varying vec3 vPen; varying vec3 vCephe; varying vec3 vNw; float yak; vec3 odaIsik; float camM; float duvH;
 float hs(vec2 p); vec3 odaIci(vec2 p, vec3 d, float s, float dk){ vec3 B=vec3(3.3,3.0,dk>.5?6.:4.); vec3 yn=step(0.,d); d=(yn*2.-1.)*max(abs(d),vec3(1e-4)); vec3 t3=(yn*B-vec3(p,0.))/d; float t=min(min(t3.x,t3.y),t3.z); vec3 h=vec3(p,0.)+d*t; vec3 duv=mix(vec3(.55,.47,.37),vec3(.42,.47,.47),step(.5,s)); vec3 c=t3.y<=t+1e-4?(d.y>0.?vec3(.75):vec3(.25,.16,.10)):t3.z<=t+1e-4?duv:duv*.75;
   if(t3.z<=t+1e-4){ vec2 g=vec2(h.x/3.3*(2.+floor(s*3.)),h.y/3.*(dk>.5?4.:2.)); vec2 gf=fract(g); float r=hs(floor(g)+s*71.); float kt=step(.12,gf.x)*step(gf.x,.88)*step(.14,gf.y)*step(gf.y,.84)*step(dk>.5?.1:.55,r); c=mix(c,mix(vec3(.16,.10,.07),vec3(.5*r+.2,.32,.3-.15*r),dk>.5?.8:.35),kt*.85); }
   if(d.y>0.&&t3.y<=t+1e-4) c+=step(abs(fract(h.z*.5)-.5),.16)*step(abs(h.x-1.65),.5)*2.2; return c*exp(-h.z*.16); }`)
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
      vec3 Nw=normalize(vNw), Vd=isOrthographic?-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):normalize(vWp-cameraPosition); vec3 Tw=vec3(Nw.z,0.,-Nw.x);
      float upm=max(1.,floor(vCephe.z/(fab>.5?3.8:sar>.5?3.2:3.4)+.5))/max(vCephe.z,1.); float dn=max(-dot(Vd,Nw),.06); vec2 kay2=vec2(dot(Vd,Tw)*upm,Vd.y*.303)/dn*(dukkanBay>.5?.16:.24); vec2 f0=f, f2=f+kay2;
      vec2 m2=smoothstep(k.xz-w,k.xz+w,f2)*(1.-smoothstep(k.yw-w,k.yw+w,f2)); float kr2=length(vec2((f2.x-.5)/.26,max(0.,f2.y-.60)/.25)); float ic2=mix(m2.x*m2.y,smoothstep(.15-w.y,.15+w.y,f2.y)*(1.-smoothstep(1.-kemW,1.+kemW,kr2)),fab);
      float sove=hamPenc*(1.-ic2)*uzak;
      float dolu=mix((k.y-k.x)*(k.w-k.z),.32,fab)*(1.-sarPil*.5)*(1.-kapiBay*.8), pc=mix(dolu,hamPenc,uzak)*step(0.,vPen.z);
      float r=fract(sin(dot(floor(pUv),vec2(12.99,78.23))+tohum*37.7)*43758.5); yak=mix(.3,step(stil>1.5&&stil<2.5?.62:stil>2.5?.66:.66,r),uzak)*pc*gece; if(dukkanBay>.5) yak=pc*max(gece,.0)*step(.25,r);
      if(vPen.z>=0.){ float bant=stil<.5?zeminKat*.18+(1.-smoothstep(.06,.06+w.y,f.y))*.14*uzak:stil<1.5?(1.-smoothstep(.10,.10+w.y,f.y))*.22*uzak+step(.5,fract(floor(vPen.x)*.5))*.05:0.; diffuseColor.rgb*=1.-bant; }
      vec2 wp2=vec2(vWp.x+vWp.z,vWp.y);
      wp2.x=vCephe.x+tohum*50.; float leke=gr(wp2*.35), renkFark=(gr(wp2*.14)-.5)*sil(wp2*.14);
      float kirmizi=max(step(1.62,diffuseColor.r/max(diffuseColor.g,.01)),fab);
      vec2 wq=vec2(vCephe.x+tohum*50.,vWp.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),.16); float sv=fbm(wq*.55+tohum*40.), sv2=fbm(wq*3.1); diffuseColor.rgb*=.70+.34*sv+.20*sv2; diffuseColor.rgb*=1.-.38*(1.-smoothstep(0.,1.9,vWp.y+sv*1.4)); diffuseColor.rgb*=.93+.14*mix(.5,gr(wq*48.),sil(wq*48.));
      float dok=smoothstep(.64,.70,fbm(wq*.8+tohum*90.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.27,.22),dok*.45*(1.-kirmizi)); duvH=.004*gr(wq*40.)*sil(wq*40.)+.01*sv2-.006*dok;
      diffuseColor.rgb*=.89+.18*leke;
      diffuseColor.rgb+=vec3(.03,.015,-.02)*renkFark*(1.-kirmizi);
      vec2 yagUv=vec2((vWp.x+vWp.z)*1.5,vWp.y*.22);
      float yagIz=smoothstep(.52,.86,gr(yagUv))*sil(yagUv)*yakin*(.35+.65*(1.-smoothstep(0.,.55,ustMes)));
      diffuseColor.rgb*=1.-yagIz*.13;
      float koseW=max(.35,fwidth(koseMes)*2.), koseAO=1.-smoothstep(0.,koseW+.45,koseMes);
      float sacakAO=1.-smoothstep(0.,.34,ustMes);
      diffuseColor.rgb*=1.-koseAO*.14-sacakAO*.16;
      vec2 tg=vec2(vCephe.x*3.9,vWp.y*13.); tg.x+=.5*mod(floor(tg.y),2.); vec2 tf=fract(tg); float derz=1.-step(.1,tf.x)*step(.16,tf.y);
      diffuseColor.rgb*=1.+kirmizi*sil(tg)*(.24*(hs(floor(tg))-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.58+vec3(.17),derz*kirmizi*sil(tg)*(fab>.5?.80:.6)); duvH-=.012*derz*kirmizi*sil(tg);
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
      float pcAc=pc; vec3 sR=mix(diffuseColor.rgb,vec3(.55,.53,.49),.35)*(f2.y>k.w?.35:f2.y<k.z?.95:.62); diffuseColor.rgb=mix(diffuseColor.rgb,sR,sove);
      pc*=mix(1.,ic2,uzak); f=f2; vec2 fk=vec2(f.x-.5,0.); float cw=max(.018,w.x), ch=max(.012,w.y);
      vec2 cer=smoothstep(k.xz+vec2(.030,.022)-w,k.xz+vec2(.030,.022)+w,f)*(1.-smoothstep(k.yw-vec2(.030,.022)-w,k.yw-vec2(.030,.022)+w,f));
      float orta=max((1.-cer.x*cer.y)*(1.-fab),fab>.5?(step(abs(fract((f.x-.24)/.52*3.)-.5),.06)+step(abs(fract((f.y-.15)/.70*5.)-.5),.06)):dukkanBay>.5?step(abs(f.x-.5),.010):(step(abs(f.x-.5),.017)+step(abs(f.y-mix(k.z,k.w,.68)),.014)));
      orta=min(orta,1.)*uzak; float cubukSil=1.-smoothstep(.03,.12,mw); orta*=cubukSil;
      vec3 cerR=fab>.5?vec3(.05,.055,.06):dukkanBay>.5?vec3(.035,.035,.04):mix(vec3(.62,.60,.56),vec3(.13,.075,.045),step(.62,tohum)); diffuseColor.rgb=mix(diffuseColor.rgb,cerR,pc*orta);
      pc*=1.-orta; vec2 penIc=clamp((f-k.xz)/max(k.yw-k.xz,vec2(.01)),0.,1.);
      float pr=hs(floor(pUv)+vec2(19.7,41.3)+tohum*23.1); vec3 dd=normalize(vec3(dot(Vd,Tw),Vd.y,dn)); vec3 oi=${HAFIF ? 'mix(vec3(.46,.40,.32),vec3(.24,.20,.17),penIc.y*.6+.3*pr)' : 'odaIci(vec2(f.x*3.3,f.y*3.),dd,pr,dukkanBay)'};
      float perdeM=0.; if(stil<1.5&&dukkanBay<.5&&pr>.35){ float yan=.16+.14*pr; perdeM=max(1.-smoothstep(yan-.02,yan,penIc.x),smoothstep(1.-yan,1.02-yan,penIc.x)); perdeM=max(perdeM,step(.72,pr)*.55); perdeM=max(perdeM,step(.9,pr)*step(.45,penIc.y)); }
      vec3 perdeR=vec3(.72,.69,.62)*(.72+.28*sin(penIc.x*70.+pr*9.)*(1.-smoothstep(.02,.1,mw)));
      float yanik=step(.01,yak); vec3 isR=dukkanBay>.5?mix(vec3(1.,.82,.58),vec3(1.,.93,.84),step(.5,pr)):mix(vec3(1.,.62,.28),vec3(1.,.80,.52),pr);
      float gunI=mix(dukkanBay>.5?.30:.10,0.,gece); odaIsik=mix(oi,perdeR,perdeM)*(gunI+gece*mix(.006,dukkanBay>.5?.50:.34,yanik)*isR)*pc; if(mw>.4) odaIsik=isR*.12*pc*gece;
      camM=pc; yak=0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.018),pc);${HAFIF ? ' odaIsik+=gokRenk*pc*(.10+.5*pow(1.-min(1.,dn),3.))*(1.-gece*.7);' : ''}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.90,.045,camM);').replace('#include <metalnessmap_fragment>','float metalnessFactor=camM*.22; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.78,.82),camM);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.diffuseColor*=1.-camM*.97; material.diffuseContribution*=1.-camM*.97;')
    .replace('#include <normal_fragment_maps>', HAFIF ? '' : `{ vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition); vec3 R1=cross(dpy,normal),R2=cross(normal,dpx); float dt=dot(dpx,R1); float kx=length(dpx)*.45,ky=length(dpy)*.45; vec3 gg=sign(dt)*(clamp(dFdx(duvH),-kx,kx)*R1+clamp(dFdy(duvH),-ky,ky)*R2); vec3 n2=normalize(abs(dt)*normal-gg*(1.-camM)); normal=mix(n2,normal,camM); vec2 rr=vec2(hs(floor(vPen.xy)+.3),hs(floor(vPen.xy)+.9))-.5; normal=normalize(normal+camM*(viewMatrix*vec4(Tw*rr.x*.05+vec3(0.,rr.y*.05,0.),0.)).xyz); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=odaIsik;');
};
duvarMat.customProgramCacheKey = () => 'duvar';

/* ---------- Çatı: eğimliyse kiremit, düzse bitümlü örtü ---------- */
export const catiMat = temel({ vertexColors: true, roughness: .9 });
catiMat.onBeforeCompile = s => { s.uniforms.kar = U.kar; dunya(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kar;').replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 q=vWp.xz; vec3 cn=normalize(cross(dFdx(vWp),dFdy(vWp))); float kr=step(1.25,diffuseColor.r/max(diffuseColor.b,.01))*step(abs(cn.y),.985); float l=fbm(q*.3),n=fbm(q*2.2); vec2 t=q*vec2(4.2,3.); vec2 tf=fract(t); vec3 kir=vec3(.26,.095,.055)*(.55+.55*l+.35*(hs(floor(t))-.3)*sil(t)); kir*=1.-.55*sil(t)*(1.-smoothstep(0.,.22,tf.y)); vec3 pap=mix(vec3(.10,.10,.105),vec3(.20,.195,.19),l)*(.75+.4*n); float ser=abs(fract(q.x*.5+q.y*.07)-.5); pap*=1.-.3*smoothstep(.47,.49,ser)*sil(q*2.); pap=mix(pap,vec3(.17,.15,.12),smoothstep(.6,.75,fbm(q*.15+5.))*.5); diffuseColor.rgb=mix(pap,kir,kr);}\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84),kar*.85);'); };
catiMat.customProgramCacheKey = () => 'cati';
