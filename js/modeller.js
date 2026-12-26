// Sıkıştırılmış modelleri açar; doku ve malzemeler
import * as T from 'three';
import { MODEL } from './veri/esyalar.js';
import { DOKU } from './veri/dokular.js';
import { b64 } from './cekirdek.js';
export function geoAc(m) {
  const g = new T.BufferGeometry(), u = new Uint16Array(b64(m.p).buffer), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = u[i] / 65535 * m.ex + m.mn[i % 3];
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b64(m.nr).buffer), 3, true)); g.setAttribute('color', new T.BufferAttribute(b64(m.c), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(b64(m.i).buffer), 1));
  if (m.j) { g.setAttribute('skinIndex', new T.BufferAttribute(b64(m.j), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(b64(m.w), 4, true)); }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const gc = {}; export const esyaGeo = ad => gc[ad] ??= geoAc(MODEL.esya[ad]);
/** köşe renkleri karekök kodlu saklanır; gölgelendirici doğrusala çevirir */
export function kareRenk(m, ek = '') { const e = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb*=vColor.rgb*vColor.rgb;\n#elif defined(USE_COLOR)\ndiffuseColor.rgb*=vColor*vColor;\n#endif' + ek); }; m.customProgramCacheKey = () => 'kare' + ek; return m; }
export const esyaMal = kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }));
export const metalMal = kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }));
const sc = {}; export function silahMesh(ad) { const d = MODEL.silah[ad]; const mesh = new T.Mesh(sc[ad] ??= geoAc(d), metalMal); mesh.castShadow = true; mesh.frustumCulled = false; return { mesh, d }; }
const tl = new T.TextureLoader(), bekle = []; const dk = {};
function yukle(u, srgb) { let ok; bekle.push(new Promise(r => ok = r)); const t = tl.load(u, ok, undefined, ok); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }
export const doku = ad => dk[ad] ??= { map: yukle(DOKU[ad].d, 1), normalMap: yukle(DOKU[ad].n), roughnessMap: yukle(DOKU[ad].r) };
export const dokularHazir = () => Promise.all(bekle);
