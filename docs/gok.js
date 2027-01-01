// Gökyüzü: güneş ışıması, rüzgârla yayılmış bulutlar, şehir ışığıyla aydınlanan gece. Hem göz hizasındaki kubbe hem ortam ışığı bunu kullanır.
import * as THREE from 'three';
import { U } from './malzeme.js';
export const GUNES_OFSET = new THREE.Vector3(-1000, 1050, 900);   // güneşin yönü (gölge kamerasıyla aynı)
export const gokU = { gurT: U.gurT, gunYon: { value: GUNES_OFSET.clone().normalize() }, geceU: U.gece, bulutU: { value: .3 } };
export const gokMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: gokU,
  vertexShader: 'varying vec3 vYon; void main(){ vYon=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D gurT; uniform vec3 gunYon; uniform float geceU, bulutU; varying vec3 vYon;
    float fbm(vec2 p){ return texture2D(gurT,p/16.).g; }
    void main(){ vec3 d=normalize(vYon); float y=max(d.y,0.), mu=max(dot(d,gunYon),0.);
      vec3 gun=mix(vec3(.62,.72,.82),vec3(.10,.235,.52),pow(y,.48)); gun=mix(gun,vec3(.50,.55,.61),bulutU*.75); float acik=1.-bulutU*.85;
      gun+=vec3(1.,.72,.42)*(.22*pow(mu,6.)+.5*pow(mu,60.))*(1.-.5*y)*acik; gun+=vec3(1.,.9,.7)*40.*smoothstep(.9996,.9999,mu)*acik;
      vec2 p=d.xz/(y+.16)*1.15; float c=fbm(p+fbm(p*1.7)*.55)*.72+fbm(p*4.3+5.)*.28, yo=smoothstep(.56-.34*bulutU,.80-.28*bulutU,c)*smoothstep(0.,.12,y), ust=fbm(p+gunYon.xz*.18);
      vec3 bc=mix(vec3(.55,.60,.68),vec3(1.25,1.18,1.08)*mix(1.,.62,bulutU),clamp(.5+(c-ust)*3.2,0.,1.)); gun=mix(gun,bc,yo*.92);
      vec3 gc=mix(vec3(.062,.047,.042),vec3(.012,.012,.017),pow(y,.35)); gc=mix(gc,vec3(.046,.036,.035),yo*.7);
      gl_FragColor=vec4(mix(gun,gc,geceU),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
export function gokKubbeYap() { const m = new THREE.Mesh(new THREE.SphereGeometry(1350, 32, 18), gokMat); m.frustumCulled = false; m.renderOrder = -1; m.visible = false; return m; }
