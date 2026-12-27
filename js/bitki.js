// Bitki örtüsü ve duvar dışı: ot öbekleri, çalı, ağaç, dışarıdaki konteynerler. Hepsi örneklenmiş, çarpışmaya girmez.
import * as T from 'three';
import { PI, TAU } from './cekirdek.js';
const O = new T.Object3D(), C = new T.Color(), YESIL = { aksam: [0x66703a, 0x8a8248], gunduz: [0x5f7a34, 0x8f9250], safak: [0x55683c, 0x747a4e], gece: [0x4c5c3c, 0x606848], siginak: [0x4c5c3c, 0x606848], plaza: [0x4c5c3c, 0x606848] };
const zar = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
export const ruzgar = { value: 0 };

function geo(P, N, K, X) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(X); return g; }
/** ot öbeği: kıvrılan yapraklar; doku yok, yarı saydamlık yok */
export function otGeo(n) {
  const r = zar(5), P = [], N = [], K = [], X = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), d = r() * .10, h = .45 + r() * .55, e = .016 + r() * .012, x = Math.cos(a) * d, z = Math.sin(a) * d, ux = Math.cos(a), uz = Math.sin(a), yx = -uz * e, yz = ux * e, k = P.length / 3, b = .18 + r() * .4;
    for (const [t, w] of [[0, 1], [.55, .8]]) for (const s of [-1, 1]) { P.push(x + ux * b * t * t + yx * w * s, h * t, z + uz * b * t * t + yz * w * s); N.push(ux * .25, 1, uz * .25); K.push(...Array(3).fill(.35 + .6 * t)); }
    P.push(x + ux * b, h * (1 - b * .35), z + uz * b); N.push(ux * .25, 1, uz * .25); K.push(1.15, 1.12, .95); X.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); } return geo(P, N, K, X);
}
/** yaprak kümeleri; govde varsa ağaç */
function dalGeo(n, govde) {
  const r = zar(govde ? 11 : 23), P = [], N = [], K = [], X = [], kume = []; const boru = (a, b, ra, rb) => { const k = P.length / 3, v = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(), u = new T.Vector3(1, 0, .01).cross(v).normalize(), w = v.clone().cross(u); for (const [p, R] of [[a, ra], [b, rb]]) for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, q = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); P.push(p[0] + q.x * R, p[1] + q.y * R, p[2] + q.z * R); N.push(q.x, q.y, q.z); K.push(.62, .5, .42); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; X.push(k + i, k + j, k + 6 + i, k + j, k + 6 + j, k + 6 + i); } };
  if (govde) { boru([0, 0, 0], [.08, 1.7, .05], .16, .11); boru([.08, 1.7, .05], [.02, 3.2, 0], .11, .05); for (let i = 0; i < 6; i++) { const a = i * 2.4, y = 1.7 + i * .28, R = 1.25 - i * .12; boru([.06, y - .3, .03], [Math.cos(a) * R * .8, y + .5, Math.sin(a) * R * .8], .055, .02); kume.push([Math.cos(a) * R, y + .75, Math.sin(a) * R, .85 - i * .04]); } kume.push([0, 3.7, 0, .85], [.1, 2.9, .1, .95]); }
  else for (let i = 0; i < 5; i++) { const a = i * 1.9; kume.push([Math.cos(a) * .36, .32 + r() * .2, Math.sin(a) * .36, .42]); }
  const b = govde ? .30 : .15; for (let i = 0; i < n; i++) { const [cx, cy, cz, R] = kume[i % kume.length], a = r() * TAU, y = r() * 1.7 - .7, s = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))), d = R * (.62 + r() * .42), nx = Math.cos(a) * s, nz = Math.sin(a) * s, x = cx + nx * d, Y = cy + y * d * .8, z = cz + nz * d; if (Y < .03) continue;
    const t = r() * TAU, e = b * (.6 + r() * .7), ux = Math.cos(t), uz = Math.sin(t), eg = (r() - .3) * .9, k = P.length / 3, pr = .5 + .5 * Math.max(0, y) + r() * .22; for (const [f, g] of [[-1, 0], [0, .42], [1, 0], [0, -.42]]) { P.push(x + ux * f * e - uz * g * e, Y + f * eg * e - Math.abs(f) * .1 * e, z + uz * f * e + ux * g * e); N.push(nx * .7, .55 + y * .6, nz * .7); K.push(pr, pr, pr * .92); } X.push(k, k + 1, k + 2, k, k + 2, k + 3); } return geo(P, N, K, X);
}
const G = {}; const al = (ad, f) => G[ad] ??= f();
export function mal(esnek) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uRz = ruzgar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRz;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec3 q=instanceMatrix[3].xyz;float f=position.y*position.y*${esnek.toFixed(3)};transformed.x+=sin(uRz*1.7+q.x*.6+q.z*.4+position.y)*f;transformed.z+=cos(uRz*1.3+q.z*.7)*f*.6;}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'bitki' + esnek; return m;
}
/** duvarın dışına, çarpışmasız: birkaç konteyner. Duvarlar kurulmadan önce çağrılır */
export function disKur(h) {
  if (h.plaza || h.isikAd === 'siginak' || h.konL.length < 3) return; const r = zar(h.w * 13 + h.d), L = h.dis = [], ren = [0x7a3a2a, 0x2f4a68, 0x46583f, 0x5f656c, 0x7d5a34], n = h.kal.dusuk ? 5 : 10; for (let i = 0; i < n; i++) { const yan = i % 3, u = r() * 2 - 1, d = 4 + r() * 6, x = yan === 2 ? u * h.w * .45 : (yan ? 1 : -1) * (h.w / 2 + d), z = yan === 2 ? -h.d / 2 - d : u * h.d * .42; if (L.some(q => Math.hypot(q[0] - x, q[1] - z) < 7)) continue; const a = (r() < .5 ? 0 : PI / 2) + (r() - .5) * .12, kat = r() < .35 ? 2 : 1, c = ren[r() * 5 | 0]; L.push([x, z]); for (let k = 0; k < kat; k++) h.kon.kutu(x, k * 2.6, z, 6.06, 2.6, 2.44, a, new T.Color(c), 2.6, new T.Color(c).multiplyScalar(.8), 1); h.konL.push([x, z, a, kat, c]); }
}
export function bitkiKur(h, kesik) {
  if (h.plaza || h.isikAd === 'siginak') return; const q = h.kal, sv = q.dusuk ? 0 : q.parla ? 2 : 1, r = zar(h.w * 7 + h.d * 3), W = h.w / 2, D = h.d / 2, [y1, y2] = (YESIL[h.isikAd] || YESIL.gunduz).map(c => new T.Color(c));
  const koy = (g, m, L, golge) => { const I = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, b, s], i) => { O.position.set(x, 0, z); O.rotation.set(0, r() * TAU, 0); O.scale.set(b, b * s, b); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, C.copy(y1).lerp(y2, r()).multiplyScalar(.75 + r() * .5)); }); I.receiveShadow = true; I.castShadow = !!golge; I.frustumCulled = false; h.g.add(I); h.cop.push(I, m); return I; };
  const dis = p => { for (; ;) { const a = r() * 4 | 0, d = p[0] + r() ** 1.5 * p[1], x = a < 2 ? (a ? 1 : -1) * (W + d) : (r() * 2 - 1) * (W + 9), z = a < 2 ? (r() * 2 - 1) * (D + 6) : (a === 2 ? -1 : 1) * (D + d); if (!h.dis?.some(k => Math.hypot(k[0] - x, k[1] - z) < 4)) return [x, z]; } };
  // ot: duvar ve eşya diplerinde, derzlerde ve dışarıda
  const L = [], ic = [60, 150, 260][sv], ds = [110, 300, 620][sv], A = h.ao.filter(a => a[2] + a[3] > .8); for (let i = 0; i < ic; i++) { let x, z; if (r() < .62 && A.length) { const [X, Z, w, d, a] = A[r() * A.length | 0], c = Math.cos(a), s = Math.sin(a), yan = r() < w / (w + d), u = r() < .5 ? -1 : 1, o = .03 + r() ** 3 * .35, p = yan ? (r() * 2 - 1) * w : u * (w + o), t = yan ? u * (d + o) : (r() * 2 - 1) * d; x = X + p * c + t * s; z = Z - p * s + t * c; } else { x = (r() * 2 - 1) * W; z = (r() * 2 - 1) * D; if (r() < .5) x = Math.round(x / 3) * 3 + 1.5 + (r() - .5) * .08; else z = Math.round(z / 3) * 3 + 1.5 + (r() - .5) * .08; } if (Math.abs(x) > W - .05 || Math.abs(z) > D - .05 || h.icinde(x, z, .1)) continue; const n = 1 + r() * 3 | 0; for (let k = 0; k < n; k++) L.push([x + (r() - .5) * .3 * k, z + (r() - .5) * .3 * k, .12 + r() * .2, .8 + r() * .5]); }
  for (let i = 0; i < ds; i++) { const [x, z] = dis([.8, 13]); L.push([x, z, .3 + r() * .45, .7 + r() * .6]); }
  koy(al('ot' + sv, () => otGeo([7, 9, 13][sv])), mal(.10), L);
  const cal = [], ag = []; for (let i = 0; i < [8, 18, 34][sv]; i++) { const [x, z] = dis([1.4, 10]); cal.push([x, z, .7 + r() * 1.1, .8 + r() * .4]); } for (let i = 0; i < [5, 12, 24][sv]; i++) { const [x, z] = dis([2.6, 13]); if (z > D) { cal.push([x, z, 1 + r(), .8]); continue; } ag.push([x, z, .9 + r() * .7, .9 + r() * .3]); }
  koy(al('cali' + sv, () => dalGeo([90, 150, 240][sv])), kesik(mal(.02), 1.15), cal); if (ag.length) koy(al('agac' + sv, () => dalGeo([170, 300, 520][sv], 1)), kesik(mal(.006), 1.15), ag, sv);
}
