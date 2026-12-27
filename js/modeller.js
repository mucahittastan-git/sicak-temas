// Sıkıştırılmış modelleri açar; doku ve malzemeler
import * as T from 'three';
import { MODEL } from './veri/esyalar.js';
import { DOKU } from './veri/dokular.js';
import { b64 } from './cekirdek.js';
import { PLAZA, plazaGeo } from './plazaesya.js';
export function geoAc(m) {
  const g = new T.BufferGeometry(), u = new Uint16Array(b64(m.p).buffer), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = u[i] / 65535 * m.ex + m.mn[i % 3];
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b64(m.nr).buffer), 3, true)); g.setAttribute('color', new T.BufferAttribute(b64(m.c), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(b64(m.i).buffer), 1));
  if (m.j) { g.setAttribute('skinIndex', new T.BufferAttribute(b64(m.j), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(b64(m.w), 4, true)); }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const gc = {}; export const esyaGeo = ad => gc[ad] ??= PLAZA[ad] ? plazaGeo(ad) : geoAc(MODEL.esya[ad]);
/** köşe renkleri karekök kodlu saklanır; gölgelendirici doğrusala çevirir */
export function kareRenk(m, ek = '') { const e = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb*=vColor.rgb*vColor.rgb;\n#elif defined(USE_COLOR)\ndiffuseColor.rgb*=vColor*vColor;\n#endif' + ek); }; m.customProgramCacheKey = () => 'kare' + ek; return m; }
export const esyaMal = kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }));
// silah metali: aşınmış kenar, ince çizik ve mat tane. vS modelin kendi ölçüsünde, hareketle kaymaz
export const metalMal = kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }), `
float sp=length(fwidth(vS))+1e-6,yk=1.-smoothstep(.0008,.003,sp);vec3 fn=normalize(cross(dFdx(vS),dFdy(vS)));
float eg=1.-smoothstep(.93,.985,max(abs(fn.x),max(abs(fn.y),abs(fn.z))));float g1=sn(vS*90.),g2=sn(vS*vec3(420.,900.,120.)),g3=sn(vS*1400.);
diffuseColor.rgb*=1.+yk*((g3-.5)*.22+(g1-.5)*.3);diffuseColor.rgb+=yk*(eg*smoothstep(.35,.8,g1)*.085+smoothstep(.8,.9,g2)*smoothstep(.5,.75,g1)*.05);asin_=yk*eg*.5;`);
{ const e = metalMal.onBeforeCompile; metalMal.onBeforeCompile = (s, r) => { e.call(metalMal, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vS;float asin_;float sh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float sn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,asin_);'); }; metalMal.customProgramCacheKey = () => 'silahmetal'; }
const sc = {}; export function silahMesh(ad) { const d = MODEL.silah[ad]; const mesh = new T.Mesh(sc[ad] ??= geoAc(d), metalMal); mesh.castShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; return { mesh, d }; }
const tl = new T.TextureLoader(), bekle = []; const dk = {};
function yukle(u, srgb) { let ok; bekle.push(new Promise(r => ok = r)); const t = tl.load(u, ok, undefined, ok); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
export const doku = ad => dk[ad] ??= { map: yukle(DOKU[ad].d, 1), normalMap: yukle(DOKU[ad].n), roughnessMap: yukle(DOKU[ad].r) };
export const dokularHazir = () => Promise.all(bekle);
