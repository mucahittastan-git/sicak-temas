// Sıkıştırılmış modelleri açar; doku ve malzemeler
import * as T from 'three';
import { MODEL } from './veri/esyalar.js';
import { DOKU } from './veri/dokular.js';
import { b64 } from './cekirdek.js';
import { PLAZA, plazaGeo } from './plazaesya.js';
/** fark sıkıştırması: bileşenler ayrı dizili, her değer öncekinden farkıyla. k bileşen sayısı, s bit kaydırma */
const acik = (y, A, k, s = 0) => { const a = new A(b64(y).buffer), n = a.length / k, o = new A(a.length); for (let j = 0, t = 0; j < k; j++) for (let i = 0, e = 0; i < n; i++) { e += a[t++]; o[i * k + j] = e << s; e = o[i * k + j] >> s; } return o; };
const oku = (m, ad, A, k, s) => m.d ? acik(m[ad], A, k, s) : new A(b64(m[ad]).buffer);
export function geoAc(m) {
  const g = new T.BufferGeometry(), u = oku(m, 'p', Uint16Array, 3, 2), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = u[i] / 65535 * m.ex + m.mn[i % 3];
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(oku(m, 'nr', Int8Array, 3, 1), 3, true)); g.setAttribute('color', new T.BufferAttribute(oku(m, 'c', Uint8Array, 4), 4, true));
  if (m.u) g.setAttribute('uv', new T.BufferAttribute(oku(m, 'u', Uint16Array, 2, 4), 2, true));
  g.setIndex(new T.BufferAttribute(oku(m, 'i', Uint16Array, 1), 1));
  if (m.j) { g.setAttribute('skinIndex', new T.BufferAttribute(oku(m, 'j', Uint8Array, 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(oku(m, 'w', Uint8Array, 4), 4, true)); }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const tl = new T.TextureLoader(), bekle = []; const dk = {};
function yukle(u, srgb) { let ok; bekle.push(new Promise(r => ok = r)); const t = tl.load(u, ok, undefined, ok); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
export const dokuAc = (u, srgb) => yukle(u, srgb);
export const doku = ad => dk[ad] ??= { map: yukle(DOKU[ad].d, ad !== 'detay'), ...DOKU[ad].n && { normalMap: yukle(DOKU[ad].n) }, ...DOKU[ad].r && { roughnessMap: yukle(DOKU[ad].r) } };
const gc = {}; /** sonradan inen modelleri (zombi modu) tanıtır */ export const esyaEkle = L => { for (const ad in L) gc[ad] ??= L[ad].l ? katli(geoAc(L[ad]), L[ad]) : geoAc(L[ad]); };
export const esyaGeo = ad => gc[ad] ??= PLAZA[ad] ? plazaGeo(ad) : geoAc(MODEL.esya[ad]);
/** köşe renkleri karekök kodlu saklanır; gölgelendirici doğrusala çevirir */
export function kareRenk(m, ek = '') { const e = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb*=vColor.rgb*vColor.rgb;\n#elif defined(USE_COLOR)\ndiffuseColor.rgb*=vColor*vColor;\n#endif' + ek); }; m.customProgramCacheKey = () => 'kare' + ek; return m; }
/** eşya yüzeyi: ince doku, dipte toz, dökülen boya. Köşe alfası 0 düz, .5 betondan, 1 metalden dökülen boya */
export const kirOran = { value: 1 };
/** kar örtüsü: uKar 0 ise kapalı. uIc: üstü kapalı yerler [x, z, yarı en, yarı boy], oralara kar düşmez */
export const KAR = { uKar: { value: 0 }, uIc: { value: Array.from({ length: 8 }, () => new T.Vector4(1e5, 1e5, 0, 0)) } };
export const KARG = `uniform float uKar;uniform vec4 uIc[8];
float karIc(vec3 w){if(w.y<2.85)for(int i=0;i<8;i++){vec2 d=abs(w.xz-uIc[i].xy)-uIc[i].zw;if(max(d.x,d.y)<0.)return 0.;}return 1.;}
float karK(float ny,vec3 w,float g){return uKar<.01?0.:smoothstep(.62,.86,ny+(g-.5)*.42)*uKar*karIc(w);}`;
/** kar: 0 ise kar tutmaz (hareketli araç) */
export function kirli(m, kar = 1) {
  const e = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => {
    e.call(m, s, r); s.uniforms.uDk = { value: doku('detay').map }; s.uniforms.uKi = kirOran; if (kar) Object.assign(s.uniforms, KAR); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo,vKw;varying float vYy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo=position;vNo=normal;{vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;vPo+=instanceMatrix[3].xzx*.37;\n#endif\nvKw=(modelMatrix*q).xyz;vYy=vKw.y;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo,vNo,vKw;varying float vYy;uniform sampler2D uDk;uniform float uKi;' + (kar ? KARG : '')).replace('#include <roughnessmap_fragment>', `{vec3 an=abs(vNo);vec2 q=an.y>.6?vPo.xz:an.x>.6?vPo.zy:vPo.xy;vec3 k1=texture2D(uDk,q*.43).rgb,k2=texture2D(uDk,q*1.7+.3).rgb;
#ifdef USE_COLOR_ALPHA
if(vColor.a>.3&&uKi>.5){float t=k1.r*.58+k2.r*.34+k2.g*.1,al=(1.-smoothstep(0.,.35,vYy))*.10,s=smoothstep(.70,.725,t+al);diffuseColor.rgb*=1.-.4*smoothstep(.62,.70,t+al)*(1.-s);diffuseColor.rgb=mix(diffuseColor.rgb,vColor.a<.75?vec3(.33,.31,.28)*(.6+.7*k2.g):vec3(.17,.072,.036)*(.5+k2.g),s);}
#endif
diffuseColor.rgb*=mix(1.,(.70+.44*k1.r)*(.84+.32*k2.g),uKi);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.085,.070,.052),uKi*.8*(1.-smoothstep(-.02,.38,vYy+k1.r*.3-.14)));${kar ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.87)*(.86+.24*k2.r),karK(vNo.y,vKw,k1.r*.6+k2.g*.4)*.94);' : ''}}
#include <roughnessmap_fragment>`); }; m.customProgramCacheKey = () => k + 'kir' + (kar ? '' : 'K'); return m;
}
export const esyaMal = kirli(kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 })));
// silah metali: aşınmış kenar, ince çizik ve mat tane. vS modelin kendi ölçüsünde, hareketle kaymaz
export const metalMal = kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }), `
float sp=length(fwidth(vS))+1e-6,yk=1.-smoothstep(.0008,.003,sp);vec3 fn=normalize(cross(dFdx(vS),dFdy(vS)));
float eg=1.-smoothstep(.93,.985,max(abs(fn.x),max(abs(fn.y),abs(fn.z))));float g1=sn(vS*90.),g2=sn(vS*vec3(420.,900.,120.)),g3=sn(vS*1400.);
diffuseColor.rgb*=1.+yk*((g3-.5)*.22+(g1-.5)*.3);diffuseColor.rgb+=yk*(eg*smoothstep(.35,.8,g1)*.085+smoothstep(.8,.9,g2)*smoothstep(.5,.75,g1)*.05);asin_=yk*eg*.5;`);
{ const e = metalMal.onBeforeCompile; metalMal.onBeforeCompile = (s, r) => { e.call(metalMal, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vS;float asin_;float sh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float sn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,asin_);'); }; metalMal.customProgramCacheKey = () => 'silahmetal'; }
/** aynı köşeleri paylaşan üçgen listelerini tek dizide birleştirir; userData.bol her katmanın yerini tutar */
export function katli(g, m) {
  const L = [g.index.array, ...m.l.map(s => m.d ? acik(s, Uint16Array, 1) : new Uint16Array(b64(s).buffer))], bol = []; let n = 0; for (const a of L) { bol.push([n, a.length]); n += a.length; }
  const J = new Uint16Array(n); L.forEach((a, i) => J.set(a, bol[i][0])); g.setIndex(new T.BufferAttribute(J, 1)); g.userData.bol = bol; return g;
}
/** uzak: hep az üçgen; en: bu boydan küçük görünen asker telefonda en sade hâliyle çizilir */
export const LOD = { uzak: false, en: 1e9 };
/** ekranda kapladığı boya göre katman: görüş yüksekliği yaklaşık 5 metreyi aşınca az üçgenli olan çizilir (onBeforeRender) */
export function cizAc(r, s, c, g) { const B = g.userData.bol; if (!B) return; if (this.material.colorWrite === false) { g.setDrawRange(0, 0); return; } /* birinci şahısta kendi gövden: yalnız gölgesi çizilir */ const e = this.matrixWorld.elements, p = c.matrixWorld.elements, u = Math.hypot(e[12] - p[12], e[13] - p[13], e[14] - p[14]) / c.projectionMatrix.elements[5], b = B[u > LOD.en ? B.length - 1 : LOD.uzak || u > 2.6 ? 1 : 0]; g.setDrawRange(b[0], b[1]); }
/** iki ya da üç katmanlı büyük eşya: gölgede ve uzakta en sade katman; üç katmanlıda telefon yakında da orta katmanı çizer. Yakınlık, sınır küresinin kenarından ölçülür */
const buKure = new T.Sphere(), esyaCiz = function (r, s, c, g) { const B = g.userData.bol; buKure.copy(this.isInstancedMesh ? this.boundingSphere : g.boundingSphere).applyMatrix4(this.matrixWorld); const e = c.matrixWorld.elements, u = (Math.hypot(e[12] - buKure.center.x, e[13] - buKure.center.y, e[14] - buKure.center.z) - buKure.radius) / c.projectionMatrix.elements[5], b = B[u > (LOD.uzak ? 3 : LOD.en < 1e9 ? 6 : 14) ? B.length - 1 : B.length > 2 && LOD.en < 1e9 ? 1 : 0]; g.setDrawRange(b[0], b[1]); };
export function esyaKat(m) { if (!m.geometry.userData.bol) return m; if (m.isInstancedMesh && !m.boundingSphere) m.computeBoundingSphere(); m.onBeforeRender = esyaCiz; m.onBeforeShadow = esyaGolge; return m; }
const esyaGolge = (r, o, c, s, g) => { const b = g.userData.bol[g.userData.bol.length - 1]; g.setDrawRange(b[0], b[1]); };
const silGolge = (r, o, c, s, g) => { const b = g.userData.bol[1]; g.setDrawRange(b[0], b[1]); };
const sc = {}; export function silahMesh(ad) { const d = MODEL.silah[ad], mesh = new T.Mesh(sc[ad] ??= katli(geoAc(d), d), metalMal); mesh.castShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.onBeforeRender = cizAc; mesh.onBeforeShadow = silGolge; return { mesh, d }; }
export const dokularHazir = () => Promise.all(bekle);
