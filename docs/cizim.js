// Çizim hattı: ışık, gökyüzünden ortam ışığı, köşe karartması, parlama, film tonlaması. Hafif kalitede yalnız tonlama.
// Makine yetişemezse çözünürlük kendiliğinden düşer.
import * as THREE from 'three';
import { HAFIF, YUKSEK, dokunmatik, U, yerMat } from './malzeme.js';
import { gokMat, gokU } from './gok.js';

export function cizimKur({ renderer: R, sahne, gok, gunes, ortam, kamOrto }) {
  const enCok = Math.min(devicePixelRatio, HAFIF ? 1.5 : YUKSEK ? 2 : 1.25); let oran = enCok, kip = { gece: false, poz: 1 };
  R.setPixelRatio(oran); R.shadowMap.type = THREE.PCFShadowMap;
  gunes.shadow.mapSize.setScalar(dokunmatik ? 1024 : YUKSEK ? 4096 : 2048); gunes.shadow.bias = -.0005; gunes.shadow.normalBias = HAFIF ? .3 : .09; gunes.shadow.radius = 2;

  /* ---------- ortam ışığı: gökyüzü + çevre binaların silueti ---------- */
  let ort = null, ortAnahtar = ''; const pm = HAFIF ? null : new THREE.PMREMGenerator(R), gs = new THREE.Scene(), sil = []; let yer;
  if (!HAFIF) {
    gs.add(new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), gokMat)); yer = new THREE.Mesh(new THREE.CircleGeometry(490, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); yer.position.y = -2; gs.add(yer);
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, h = 22 + (i * 37 % 34), m = new THREE.Mesh(new THREE.BoxGeometry(17, h, 4), new THREE.MeshBasicMaterial()); m.position.set(Math.cos(a) * 115, h / 2 - 2, Math.sin(a) * 115); m.rotation.y = -a + Math.PI / 2; m.userData.c = new THREE.Color([0x6d6252, 0x5f4435, 0x6b6a66, 0x77694f][i % 4]); gs.add(m); sil.push(m); }
  }
  const hamCiz = R.render;
  function ortamIsigi(n, b, kar) {
    const k = [+n, b, kar].join(); if (HAFIF || k === ortAnahtar) return; ortAnahtar = k;
    for (const m of sil) m.material.color.copy(m.userData.c).multiplyScalar(n ? .035 : 1 - b * .3); yer.material.color.setHex(kar ? 0xc4cad2 : 0x8a857c).multiplyScalar(n ? .05 : 1 - b * .35);
    const eski = ort, simdi = R.render; R.render = hamCiz; ort = pm.fromScene(gs, 0, .1, 1000); R.render = simdi; eski?.dispose();   // intro renderer.render'ı değiştirir; ortam haritası hep asıl çizimle yapılır
  }
  // gece, bulut (0-1), kar (0-1); içeride eski düz ışık kullanılır
  function isik(n, b, kar) {
    kip.gece = n; gokU.bulutU.value = .22 + .7 * b; ortamIsigi(n, b, kar);
    if (ortam.icerde) return;
    gunes.color.setHex(n ? 0x8fa6e0 : 0xffdcae); gunes.intensity = n ? .12 : 5.2 * (1 - b * .8);
    if (HAFIF) { gok.color.set(n ? 0x55628c : 0xb9cdea); gok.groundColor.set(n ? 0x3a3230 : 0x8a8272); gok.intensity = n ? .55 : 2.1; }
    else { gok.color.set(n ? 0xa9b2d0 : 0xe6f0ff); gok.groundColor.set(n ? 0x4a3c38 : 0x9a9078); gok.intensity = n ? .12 : .22; sahne.environmentIntensity = n ? 1.15 : .92 + b * .5; }
  }

  /* ---------- son işlem ---------- */
  const V2 = THREE.Vector2, dikS = new THREE.Scene(), dik = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), dikK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); dik.frustumCulled = false; dikS.add(dik);
  const rt = (w, h, ek = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...ek }), u = v => ({ value: v });
  const gec = (f, uniforms) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v;\n' + f, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const AO_N = YUKSEK ? 14 : 9, aoM = gec(`uniform highp sampler2D d; uniform mat4 P,Pi; uniform vec2 px; uniform float yr; vec3 vp(vec2 u){ vec4 q=Pi*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.); return q.xyz/q.w; } float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ float z=texture2D(d,v).r; if(z>=.99999){ gl_FragColor=vec4(1.); return; } vec3 p=vp(v),l=p-vp(v-vec2(px.x,0.)),r=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(0.,px.y)),t=vp(v+vec2(0.,px.y))-p; vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t)); float a=h(gl_FragCoord.xy)*6.283,s=0.,s2=0.; float yk=min(yr,length(p)*.3+(P[3][3]>.5?yr:0.));
      vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), B=cross(n,T);
      for(int i=0;i<${AO_N};i++){ float f=(float(i)+.5)/${AO_N}.,an=a+float(i)*2.39996; vec3 w=T*cos(an)*sqrt(f)+B*sin(an)*sqrt(f)+n*sqrt(1.-f); float R=i%3==0?yk*.28:yk; vec3 q=p+n*R*.03+w*R*mix(.15,1.,fract(f*7.3+a)); vec4 c=P*vec4(q,1.); float vz=vp(c.xy/c.w*.5+.5).z, o=step(R*.02,vz-q.z)*smoothstep(0.,1.,R*1.6/max(abs(p.z-vz),1e-3)); if(i%3==0) s2+=o; else s+=o; }
      gl_FragColor=vec4(pow(clamp(1.-s/${Math.floor(AO_N * 2 / 3)}.*.95,0.,1.),1.5)*clamp(1.-s2/${Math.ceil(AO_N / 3)}.*.6,0.,1.)); }`, { d: u(null), P: u(new THREE.Matrix4()), Pi: u(new THREE.Matrix4()), px: u(new V2()), yr: u(1.5) });
  const blM = gec(`uniform sampler2D t; uniform highp sampler2D d; uniform vec2 px; uniform mat4 Pi; float z(vec2 u){ vec4 q=Pi*vec4(0.,0.,texture2D(d,u).r*2.-1.,1.); return q.z/q.w; } void main(){ float c=z(v),s=0.,w=0.; for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){ vec2 u=v+(vec2(i,j)-.5)*px; float k=exp(-abs(z(u)-c)*(4./max(1.,-c*.05))); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-4)); }`, { t: u(null), d: u(null), px: u(new V2()), Pi: u(new THREE.Matrix4()) });
  const asM = gec(`uniform sampler2D t; uniform vec2 px; uniform float e; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=min(texture2D(t,v+(vec2(i&1,i>>1)*2.-1.)*px).rgb,vec3(30.)); c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*(e>0.?smoothstep(e,e*2.5,l):1.),1.); }`, { t: u(null), px: u(new V2()), e: u(1) });
  const AGX = `vec3 agx(vec3 c){ c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c; c=clamp((log2(max(c,1e-6))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; vec3 l=vec3(dot(c,vec3(.2126,.7152,.0722))); c=pow(max(c,0.),vec3(1.16)); c=l+1.24*(c-l); return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c; }
    vec3 film(vec3 c){ c=agx(c); return mix(c*vec3(.97,.995,1.04),c*vec3(1.035,1.,.955),smoothstep(.15,.75,dot(c,vec3(.33)))); }`;
  const sonM = gec(`uniform sampler2D t,ao,b0,b1,b2,b3; uniform float poz,bl; uniform vec2 px; ${AGX}
    void main(){ vec3 c=texture2D(t,v).rgb, k=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25; c=max(c+clamp(c-k,-.12,.12)*.45,0.); float a=texture2D(ao,v).r, l=dot(c,vec3(.3,.6,.1)); c*=mix(a,1.,smoothstep(1.,3.,l));
      c+=(texture2D(b0,v).rgb*.3+texture2D(b1,v).rgb*.28+texture2D(b2,v).rgb*.24+texture2D(b3,v).rgb*.18)*bl; vec2 q=v-.5; c*=1.-dot(q,q)*.5; c=film(c*poz); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)*.010; gl_FragColor=vec4(clamp(c,0.,1.),1.); }`, { t: u(null), ao: u(null), b0: u(null), b1: u(null), b2: u(null), b3: u(null), poz: u(1), bl: u(.1), px: u(new V2()) });
  // Ara hedefe çizmeden de (hafif kalite, intro) aynı film tonlaması
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `${AGX.replace('vec3 agx', 'vec3 agxF').replace('c=agx(c)', 'c=agxF(c)')}\nvec3 CustomToneMapping( vec3 color ) { vec3 c=clamp(film(color*toneMappingExposure),0.,1.); return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }`);
  let ana, aoR, aoB, yan, mip = []; const B = new V2();
  function boy() {
    R.getDrawingBufferSize(B); if (ana && ana.width === B.x && ana.height === B.y) return;
    for (const t of [ana, aoR, aoB, yan, ...mip]) { t?.depthTexture?.dispose(); t?.dispose(); }
    ana = rt(B.x, B.y, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(B.x, B.y, THREE.FloatType) }); const a = YUKSEK ? 1 : 2; aoR = rt(B.x / a, B.y / a); aoB = rt(B.x / a, B.y / a); mip = [2, 4, 8, 16].map(i => rt(B.x / i, B.y / i)); yan = rt(B.x / (YUKSEK ? 2 : 3), B.y / (YUKSEK ? 2 : 3), { depthBuffer: true }); U.coz.value.copy(B);
  }
  const gecir = (m, h) => { dik.material = m; R.setRenderTarget(h); R.render(dikS, dikK); };
  const yk = new THREE.PerspectiveCamera(), SS = new THREE.Matrix4().makeScale(1, -1, 1), KAY = new THREE.Matrix4().makeTranslation(0, .4, 0); yk.matrixAutoUpdate = yk.matrixWorldAutoUpdate = false;
  function yansima(kam) {   // ıslak zemin: sahne yere göre aynalanıp yarı çözünürlükte çizilir
    kam.updateMatrixWorld(); yk.matrixWorld.copy(KAY).multiply(SS).multiply(kam.matrixWorld).multiply(SS); yk.matrixWorldInverse.copy(yk.matrixWorld).invert(); yk.projectionMatrix.copy(kam.projectionMatrix); yk.projectionMatrixInverse.copy(kam.projectionMatrixInverse);
    const giz = [], eski = U.islak.value, d = U.yansi.value; U.islak.value = 0; sahne.traverse(m => { if (m.isMesh && m.visible && (yerMat.includes(m.material) || m.userData.yer)) { m.visible = false; giz.push(m); } });
    R.setRenderTarget(yan); R.clear(); R.render(sahne, yk); for (const m of giz) m.visible = true; U.islak.value = eski; U.yansi.value = yan.texture; void d;
  }
  function ciz(kam) {
    const gz = !!kam.isPerspectiveCamera, ic = ortam.icerde, intro = document.body.classList.contains('intro'); kip.poz = kip.gece ? 2.3 : gz ? 1.3 : 1.75;
    sahne.environment = ic ? null : ort?.texture || null; R.toneMapping = ic ? THREE.NoToneMapping : THREE.CustomToneMapping; R.toneMappingExposure = kip.poz;
    if (HAFIF || ic || intro) { R.setRenderTarget(null); R.render(sahne, kam); return; }
    boy(); if (gz && U.islak.value > .01) yansima(kam);
    R.setRenderTarget(ana); R.clear(); R.render(sahne, kam);
    let q = aoM.uniforms; q.d.value = ana.depthTexture; q.P.value.copy(kam.projectionMatrix); q.Pi.value.copy(kam.projectionMatrixInverse); q.px.value.set(1 / B.x, 1 / B.y); q.yr.value = gz ? 1.5 : 2.6; gecir(aoM, aoR);
    q = blM.uniforms; q.t.value = aoR.texture; q.d.value = ana.depthTexture; q.px.value.set(1 / aoR.width, 1 / aoR.height); q.Pi.value.copy(kam.projectionMatrixInverse); gecir(blM, aoB);
    let t = ana; mip.forEach((m, i) => { q = asM.uniforms; q.t.value = t.texture; q.px.value.set(.5 / m.width, .5 / m.height); q.e.value = i ? 0 : kip.gece ? .9 : 3.2; gecir(asM, m); t = m; });
    q = sonM.uniforms; q.t.value = ana.texture; q.ao.value = aoB.texture; mip.forEach((m, i) => q['b' + i].value = m.texture); q.px.value.set(1 / B.x, 1 / B.y); q.poz.value = kip.poz; q.bl.value = kip.gece ? .55 : .1; gecir(sonM, null);
  }

  /* ---------- hız bekçisi: son 90 karenin ortası 24 ms'yi aşarsa çözünürlük bir kademe iner ---------- */
  const S = []; let bekle = 240;
  function hizOlc(ms) {
    if (bekle-- > 0 || ms > 250 || document.hidden) return; S.push(ms); if (S.length < 90) return; const orta = S.sort((a, b) => a - b)[45]; S.length = 0;
    if (orta > 24 && oran > enCok * .55) { oran = Math.max(enCok * .55, oran * .85); R.setPixelRatio(oran); bekle = 60; }
  }
  return { ciz, isik, hizOlc, get oran() { return oran; }, get hedef() { return ana; } };
}
