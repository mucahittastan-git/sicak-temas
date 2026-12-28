// Çevre ayrıntıları: duvar dibindeki eşyalar, lamba kabloları, bayrak, liman vinci, su kulesi, çatı buharı,
// rüzgârda uçuşan yaprak, kuşlar, havada toz, ormanda ateş böceği ve mantar. Hiçbiri çarpışmaya girmez;
// hareketlerin hepsi gölgelendiricide hesaplanır, kare başına iş yapılmaz.
import * as T from 'three';
import { PI, TAU, uz } from './cekirdek.js';
import { ruzgar } from './bitki.js';
const R = h => new T.Color(h), zar = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const oy = { value: new T.Vector3() }, ekranY = { value: 720 };

// --- küçük eşya kalıpları: sırtı duvara (z=0), önü +z'ye bakar
function silindir(Y, x, y, z, r, h, r2, c, ust = c, n = 9) {
  const N = i => { const a = i / n * TAU; return [Math.sin(a), Math.cos(a)]; };
  for (let i = 0; i < n; i++) { const [a, b] = N(i), [e, f] = N(i + 1), m = N(i + .5); Y.dort([x + a * r, y, z + b * r], [x + e * r, y, z + f * r], [x + e * r2, y + h, z + f * r2], [x + a * r2, y + h, z + b * r2], [m[0], 0, m[1]], [0, 0, 1, 0, 1, 1, 0, 1], c); Y.dort([x, y + h, z], [x + a * r2, y + h, z + b * r2], [x + e * r2, y + h, z + f * r2], [x, y + h, z], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], ust); }
}
/** kalıbı eğip (öne yatırıp) başka kalıba katar */
function yatir(Y, K, egim, x = 0, y = 0, z = 0, a = 0) {
  const M = new T.Matrix4().makeRotationFromEuler(new T.Euler(egim, a, 0, 'YXZ')).setPosition(x, y, z), v = new T.Vector3, k = Y.p.length / 3;
  for (let i = 0; i < K.p.length; i += 3) { v.set(K.p[i], K.p[i + 1], K.p[i + 2]).applyMatrix4(M); Y.p.push(v.x, v.y, v.z); v.set(K.n[i], K.n[i + 1], K.n[i + 2]).transformDirection(M); Y.n.push(v.x, v.y, v.z); }
  for (const s of K.u) Y.u.push(s); for (const s of K.c) Y.c.push(s); for (const i of K.i) Y.i.push(i + k);
}
const KALIP = {
  kova(Y, S) { silindir(Y, 0, 0, .2, .11, .26, .145, R(0x8d9296), R(0x3a3d40)); Y.kutu(.32, 0, .16, .3, .05, .2, .3, R(0xb7a27a)); },
  tup(Y, S) { for (const [x, c] of [[-.14, 0x3c6b52], [.14, 0x9a7a2c]]) { silindir(Y, x, 0, .17, .115, 1.12, .115, R(c), R(c), 10); silindir(Y, x, 1.12, .17, .115, .12, .045, R(c), R(c), 10); silindir(Y, x, 1.24, .17, .035, .09, .035, R(0xb0a27a)); } Y.kutu(0, .74, .06, .62, .05, .04, 0, R(0x4a4d50)); },
  karton(Y, S) { const c = R(0xa98458), k = R(0x8c6c46), b = R(0xc7b48c), kut = (x, y, z, w, h, d, a) => { Y.kutu(x, y, z, w, h, d, a, c, 2.4, k); Y.kutu(x, y + h, z, w * .16, .004, d, a, b); }; kut(-.2, 0, .24, .46, .34, .38, .06); kut(.28, 0, .22, .36, .26, .34, -.12); kut(-.16, .344, .22, .34, .24, .3, -.1); },
  kalas(Y, S) { for (let i = 0; i < 4; i++) { const K = new S; K.kutu(0, 0, 0, .15, 1.75 + i * .13, .035, 0, R([0xa07c50, 0x8b6a44, 0xb08a5a, 0x7d6140][i])); yatir(Y, K, -.17, -.34 + i * .2, 0, .40 + (i % 2) * .03); } },
  merdiven(Y, S) { const K = new S, m = R(0xa9aeb2); for (const s of [-1, 1]) K.kutu(s * .2, 0, 0, .05, 2.3, .06, 0, m); for (let i = 0; i < 8; i++) K.kutu(0, .22 + i * .27, 0, .36, .03, .045, 0, m); yatir(Y, K, -.19, 0, 0, .50); },
  makara(Y, S) { for (const y of [0, .42]) silindir(Y, 0, y, .36, .34, .045, .34, R(0x94714a), R(0xa8845a), 12); silindir(Y, 0, .045, .36, .24, .375, .24, R(0x26292c), R(0x26292c), 12); silindir(Y, 0, .465, .36, .05, .004, .05, R(0x1a1511)); },
  alet(Y, S) { Y.kutu(-.1, 0, .18, .46, .2, .22, .05, R(0xa3281c), 2.4, R(0x86201a)); Y.kutu(-.1, .2, .18, .4, .05, .06, .05, R(0x2b2e31)); const K = new S; K.kutu(0, 0, 0, .045, 1.25, .045, 0, R(0x8d6a42)); K.kutu(0, -.02, .0, .22, .28, .03, 0, R(0x5c6166)); yatir(Y, K, -.2, .34, .02, .34); },
  palet(Y, S) { const K = new S, c = R(0x9a7a50); for (let i = 0; i < 6; i++) K.kutu(0, .04 + i * .19, .04, 1.1, .1, .022, 0, c); for (const s of [-.5, 0, .5]) K.kutu(s, 0, 0, .09, 1.12, .075, 0, R(0x7f6340)); yatir(Y, K, -.16, 0, 0, .26); },
  cuval(Y, S) { for (const [x, y, z, a, c] of [[-.24, 0, .26, .1, 0xa3916a], [.26, 0, .24, -.12, 0x968560], [0, .17, .25, .04, 0xac9a72]]) { Y.kutu(x, y, z, .5, .13, .32, a, R(c)); Y.kutu(x, y + .13, z, .42, .035, .25, a, R(c)); } },
  cop(Y, S) { silindir(Y, 0, 0, .2, .13, .5, .16, R(0x3c4248), R(0x15171a), 12); silindir(Y, 0, .49, .2, .168, .03, .168, R(0x9da2a6), R(0x1b1d20), 12); },
  damacana(Y, S) { for (const [x, z] of [[-.17, .18], [.17, .19]]) { silindir(Y, x, 0, z, .13, .34, .13, R(0x5d93b8), R(0x5d93b8), 12); silindir(Y, x, .34, z, .13, .08, .035, R(0x76a9c9), R(0x2f5f8f), 12); } },
  dosya(Y, S) { for (const [x, y, z, a, h] of [[-.16, 0, .19, .08, .16], [.22, 0, .2, -.2, .1], [-.15, .16, .19, -.1, .12]]) { Y.kutu(x, y, z, .32, h, .23, a, R(0xc9c4b6), 2.4, R(0xe0dccf)); Y.kutu(x, y + h * .4, z, .325, .02, .235, a, R(0x7d3a2a)); } },
  temizlik(Y, S) { Y.kutu(0, .06, .2, .5, .06, .32, 0, R(0xc99a2c)); silindir(Y, -.1, .12, .2, .12, .26, .14, R(0xc99a2c), R(0x4a5a66)); const K = new S; K.kutu(0, 0, 0, .03, 1.3, .03, 0, R(0xb9bec2)); K.kutu(0, -.02, 0, .26, .06, .1, 0, R(0xcfd6da)); yatir(Y, K, -.13, .24, .05, .24); }
};
const DIS = ['kova', 'tup', 'karton', 'kalas', 'merdiven', 'makara', 'alet', 'palet', 'cuval', 'karton', 'kalas'], OFIS = ['cop', 'karton', 'dosya', 'damacana', 'temizlik', 'dosya', 'cop'], BODRUM = ['tup', 'karton', 'kova', 'alet', 'cop', 'makara', 'temizlik', 'dosya', 'merdiven'];

/** duvar diplerine, kapı ve eşyalardan uzağa yerleşim. Tohumdan gelir, her oyuncuda aynıdır */
function duvarDibi(h, Y, Yigin, r) {
  const L = [], tur = h.isikAd === 'siginak' ? BODRUM : h.plaza ? OFIS : DIS, F = h.f; const son = [];
  for (const w of h.duvL) for (const yuz of w.cevre ? [w.cevre] : [1, -1]) {
    const nx = -w.dz * yuz, nz = w.dx * yuz, ara = h.plaza ? 4.6 : w.cevre ? 5.2 : 3.4;
    for (let s = 1 + r() * 2; s < w.L - 1; s += ara * (.7 + r() * .9)) {
      if (r() < .25 || w.bosluk?.some(([m, g]) => Math.abs(s - m) < g / 2 + .9)) continue; const d = w.k / 2, x = w.x + w.dx * s + nx * d, z = w.z + w.dz * s + nz * d;
      if ([-.55, 0, .55].some(t => F.dolu(x + w.dx * t + nx * .42, z + w.dz * t + nz * .42, .30)) || L.some(q => uz(q[0], q[1], x, z) < 2.2) || h.asansor?.some(q => uz(q[0], q[1], x, z) < 2.4) || Object.values(h.nokta).flat(1).some(q => Array.isArray(q) && uz(q[0], q[1], x, z) < 1.4)) continue;
      let ad; do ad = tur[r() * tur.length | 0]; while (son.includes(ad)); son.push(ad); if (son.length > 4) son.shift(); L.push([x, z]); const K = new Yigin; KALIP[ad](K, Yigin); yatir(Y, K, 0, x, 0, z, Math.atan2(nx, nz)); h.ao.push([x + nx * .22, z + nz * .22, .3, .16, Math.atan2(nx, nz), .35]);
    }
  }
}
/** iki nokta arasında sarkan kablo: birbirine dik iki ince şerit */
function kablo(Y, a, b, sark, kal = .016, c = R(0x17191b)) {
  const n = 9, P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sark * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l * kal, sz = (b[0] - a[0]) / l * kal, U = [0, 0, 1, 0, 1, 1, 0, 1];
  for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n); Y.dort([p[0] - sx, p[1], p[2] - sz], [p[0] + sx, p[1], p[2] + sz], [q[0] + sx, q[1], q[2] + sz], [q[0] - sx, q[1], q[2] - sz], [0, 1, 0], U, c); Y.dort([p[0], p[1] - kal, p[2]], [q[0], q[1] - kal, q[2]], [q[0], q[1] + kal, q[2]], [p[0], p[1] + kal, p[2]], [sx / kal, 0, sz / kal], U, c); }
}
/** eğik kiriş */
function kiris(Y, S, a, b, k, c) { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), K = new S; K.kutu(0, 0, 0, k, l, k, 0, c); const y = Math.atan2(b[0] - a[0], b[2] - a[2]), e = Math.acos((b[1] - a[1]) / l); yatir(Y, K, e, a[0], a[1], a[2], y); }
/** liman vinci: duvarın dışında, bomu duvara koşut */
function vinc(Y, S, x, z, yon, ren) {
  const c = R(ren), k = R(ren).multiplyScalar(.7), g = R(0x3b4046); for (const dx of [-3, 3]) for (const dz of [-2, 2]) { kiris(Y, S, [x + dx, 0, z + dz], [x + dx * .7, 11, z + dz * .7], .42, c); Y.kutu(x + dx, 0, z + dz, 1, .5, 1.3, 0, g); }
  for (const dz of [-1, 1]) { for (const [p, q] of [[[-3, 0], [2.4, 7]], [[3, 0], [-2.4, 7]]]) kiris(Y, S, [x + p[0], p[1] + .4, z + dz * 1.95], [x + q[0], q[1], z + dz * 1.5], .16, k); Y.kutu(x, 7, z + dz * 1.55, 5, .35, .3, 0, c); }
  Y.kutu(x, 11, z, 5.4, .6, 3.6, 0, k); Y.kutu(x - yon * .6, 11.6, z, 3, 2.2, 2.4, 0, R(0xcfcabd), 2.4, g); Y.kutu(x + yon * 1.1, 12.2, z, .1, 1, 2, 0, R(0x2c4a5c)); Y.kutu(x - yon * 4.4, 11.4, z, 3, 1.7, 2.2, 0, g);
  const u = [x + yon * 19, 17.5, z]; for (const dz of [-.5, .5]) for (const dy of [0, .9]) kiris(Y, S, [x + yon * 1.6, 12.4 + dy, z + dz], [u[0], u[1] + dy * .3, z + dz * .4], .15, c); for (let i = 0; i < 9; i++) { const t = i / 9, t2 = (i + 1) / 9, X = q => x + yon * (1.6 + 17.4 * q), H = q => 12.4 + 5.1 * q; for (const dz of [-.5, .5]) kiris(Y, S, [X(t), H(t), z + dz * (1 - .6 * t)], [X(t2), H(t2) + .9 * (1 - .7 * t2), z + dz * (1 - .6 * t2)], .08, k); }
  kiris(Y, S, [x, 13.6, z], [x - yon * .8, 18.5, z], .3, c); kablo(Y, [x - yon * .8, 18.4, z], [u[0] - yon * .5, 18, z], .3, .05); kablo(Y, [x - yon * .8, 18.4, z], [x - yon * 5.4, 13, z], 0, .05); for (const s of [-.12, .12]) kablo(Y, [u[0] - yon * .4 + s, 17.6, z], [u[0] - yon * .4 + s, 7.4, z], 0, .03); Y.kutu(u[0] - yon * .4, 6.8, z, .5, .6, .4, 0, R(0xc9962b));
}
function suKulesi(Y, S, x, z) { const c = R(0x7a6f66), t = R(0x8c5a44); for (const dx of [-1, 1]) for (const dz of [-1, 1]) { kiris(Y, S, [x + dx * 2, 0, z + dz * 2], [x + dx * 1.3, 9, z + dz * 1.3], .2, c); kiris(Y, S, [x + dx * 2, .4, z + dz * 2], [x - dx * 1.6, 4.6, z + dz * 1.65], .08, c); kiris(Y, S, [x + dx * 1.65, 4.6, z + dz * 1.65], [x + dx * 1.3, 9, z - dz * 1.3], .08, c); } Y.kutu(x, 4.5, z, 3.5, .12, 3.5, 0, c); silindir(Y, x, 9, z, 2.2, .2, 2.2, c, c, 16); silindir(Y, x, 9.2, z, 1.95, 3.1, 1.95, t, t, 16); silindir(Y, x, 12.3, z, 2.05, 1, .15, R(0x5e4438), R(0x5e4438), 16); for (const y of [9.9, 11.4]) silindir(Y, x, y, z, 1.99, .09, 1.99, c, c, 16); }

// --- hareketliler
const ortak = m => { m.toneMapped = true; return m; };
/** gölgelendiricide yaşayan nokta bulutu: toz, ateş böceği, buhar */
function noktalar(h, P, S, renk, al, kod, kar, isikli) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 2));
  const m = ortak(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: isikli ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: ruzgar, uO: oy, uY: ekranY, uC: { value: R(renk) }, uA: { value: al } }, vertexShader: `attribute vec2 aS;uniform float t,uY;uniform vec3 uO;varying float vA;void main(){vec3 p=position;float b=.02,A=1.;${kod}vA=A;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(b*projectionMatrix[1][1]*uY*.5/max(.1,-v.z),0.,${kar ? 420 : 40}.);}`, fragmentShader: `uniform vec3 uC;uniform float uA;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=${kar ? 'exp(-d*d*3.2)*(1.-smoothstep(.7,1.,d))' : 'pow(max(0.,1.-d),1.6)'}*vA*uA;if(a<.004)discard;gl_FragColor=vec4(uC,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.onBeforeRender = ren => { const q = ren.getRenderTarget(); ekranY.value = q ? q.height : ren.domElement.height; }; h.g.add(o); h.cop.push(g, m); return o;
}
const SAR = B => `p=mod(p-uO+vec3(${B[0]},0.,${B[1]})*.5,vec3(${B[0]},99.,${B[1]}))-vec3(${B[0]},0.,${B[1]})*.5+uO;`;
/** rüzgârla sürüklenen yaprak ve kâğıt: oyuncunun çevresindeki kutuda döner durur */
function yaprak(h, n, orman, r) {
  const p = [], a = [], c = [], ix = [], C = new T.Color; for (let i = 0; i < n; i++) { const x = r() * 34, z = r() * 30, f = r(), k = !orman && r() < .22, b = k ? .10 : .045 + r() * .035; C.set(k ? 0xc9c4b4 : [0x8a5f2a, 0x74682f, 0xa0762e, 0x5f4a26][r() * 4 | 0]).multiplyScalar(.7 + r() * .5); for (const [u, v] of k ? [[-1, -.7], [1, -.7], [1, .7], [-1, .7]] : [[-1.2, 0], [.1, -.62], [1.2, 0], [.1, .62]]) { p.push(x, f, z); a.push(u * b * (k ? .8 : 1), v * b, f * 6.28); c.push(C.r, C.g, C.b); } const q = i * 4; ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(a, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uRz = ruzgar; s.uniforms.uO = oy; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;uniform float uRz;uniform vec3 uO;').replace('#include <begin_vertex>', `vec3 transformed;{float T=uRz,f=aK.z,g=max(0.,sin(T*.23+f*.6)+sin(T*.61+f)*.5);vec3 p=position;float yol=T*${orman ? '.35' : '.8'}+sin(T*.23+f*.6)*${orman ? '-.9' : '-2.6'};p.x+=yol*(.7+.3*sin(f*7.));p.z+=yol*.34+sin(T*.8+f*3.)*.35;p.y=0.;vec3 q=p;q=mod(q-uO+vec3(17.,0.,15.),vec3(34.,99.,30.))-vec3(17.,0.,15.)+uO;q.y=${orman ? 'mod(position.y*7.-T*.42,7.)' : '.015+g*g*(.25+.45*abs(sin(f*5.)))*abs(sin(T*1.7+f*4.))'};float w=${orman ? '1.' : 'min(1.,g*1.4)'},e=(T*3.1+f*9.)*w,d=f+T*.9*w;vec3 k=vec3(aK.x,0.,aK.y)*smoothstep(1.2,3.2,distance(cameraPosition,q));k.yz=vec2(-k.z*sin(e),k.z*cos(e));k.xy=vec2(k.x*cos(e*.6)-k.y*sin(e*.6),k.x*sin(e*.6)+k.y*cos(e*.6));k.xz=vec2(k.x*cos(d)-k.z*sin(d),k.x*sin(d)+k.z*cos(d));transformed=q+k;}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'ucan' + (orman ? 1 : 0);
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; h.g.add(o); h.cop.push(g, m);
}
/** alanın üstünde dönen kuş sürüsü */
function kuslar(h, n, r) {
  const p = [], a = [], ix = []; for (let i = 0; i < n; i++) { const f = r() * .9 + (i % 2) * 3.1, R1 = 13 + r() * 8 + (i % 2) * 5, y = 8.5 + r() * 2.5; const V = [[0, .30, 0], [0, -.34, 0], [.05, .05, 0], [-.05, .05, 0], [.55, -.02, 1], [.4, -.16, .8], [-.55, -.02, 1], [-.4, -.16, .8], [.09, -.46, 0], [-.09, -.46, 0], [.05, -.14, 0], [-.05, -.14, 0]], k = p.length / 3; for (const [u, v, w] of V) { p.push(u, v, w); a.push(f, R1, y); } ix.push(...[0, 3, 2, 3, 1, 2, 2, 5, 4, 2, 10, 5, 3, 6, 7, 3, 7, 11, 1, 9, 8].map(q => q + k)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(a, 3)); g.setIndex(ix);
  const m = ortak(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: ruzgar, uC: { value: R(h.I.sis).multiplyScalar(.35) } }, vertexShader: 'attribute vec3 aK;uniform float t;varying float vK;void main(){float a=t*(5.2/aK.y)+aK.x,ka=sin(t*9.+aK.x*7.)*step(.0,sin(t*.7+aK.x*3.)+.35);vec3 q=position;float y=q.z*(ka*.30+.06);vec2 yon=vec2(cos(a),-sin(a)),yan=vec2(sin(a),cos(a));vec2 m=vec2(sin(a)*aK.y,cos(a)*aK.y*.72)+vec2(sin(t*.09)*6.,0.);vec3 w=vec3(m.x+yon.x*q.y+yan.x*q.x,aK.z+sin(t*.5+aK.x)*.6+y+q.x*.18,m.y+yon.y*q.y+yan.y*q.x);vK=.75+.5*q.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'uniform vec3 uC;varying float vK;void main(){gl_FragColor=vec4(uC*vK,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  const o = new T.Mesh(g, m); o.frustumCulled = false; h.g.add(o); h.cop.push(g, m);
}
/** direğinde dalgalanan bayrak */
function bayrak(h, Y, x, z, c1, c2) {
  silindir(Y, x, 0, z, .045, 5.4, .03, R(0xb9bec2), R(0xb9bec2), 7); silindir(Y, x, 0, z, .13, .12, .1, R(0x4a4d50), R(0x4a4d50), 8); const g = new T.PlaneGeometry(1.5, .9, 12, 4).translate(.78, 0, 0), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const k = R(Math.abs(P.getY(i)) < .1 ? c2 : c1); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uRz = ruzgar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRz;').replace('#include <beginnormal_vertex>', 'float dg=position.x*4.6-uRz*5.2,gu=position.x*.13;vec3 objectNormal=normalize(vec3(-cos(dg)*4.6*gu,0.,1.));').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=sin(dg)*gu;transformed.y-=position.x*position.x*.10+sin(dg*.7)*.03*position.x;'); }; m.customProgramCacheKey = () => 'bayrak'; const o = new T.Mesh(g, m); o.position.set(x, 4.85, z); o.rotation.y = -.35; o.castShadow = true; h.g.add(o); h.cop.push(g, m);
}
/** kesik gövdeli mantar öbeği */
let mg; function mantar(h, r) {
  mg ??= S => { const Y = new S; for (const [x, z, s] of [[0, 0, 1], [.09, .05, .7], [-.06, .09, .55]]) { silindir(Y, x, 0, z, .014 * s, .075 * s, .011 * s, R(0xd8cfb8), R(0xd8cfb8), 3); silindir(Y, x, .068 * s, z, .05 * s, .032 * s, .012 * s, R(0x9a4a2c), R(0xb05a34), 6); } return Y; };
  return mg;
}

/** harita kurulurken bir kez çağrılır */
export function ayrinti(h, Yigin, kesik) {
  const q = h.kal, sv = q.dusuk ? 0 : q.parla ? 2 : 1, r = zar(Math.round(h.w * 17 + h.d * 5 + h.duvL.length)), Y = new Yigin, orman = !!h.orman, gunduz = ['aksam', 'gunduz', 'safak', 'ormangun', 'ormansafak'].includes(h.isikAd), ic = h.kat !== undefined || h.isikAd === 'siginak', W = h.w / 2, D = h.d / 2;
  if (!orman) duvarDibi(h, Y, Yigin, r);
  else { const G = mantar(h, r)(Yigin); let say = 0; const ol = 34 / Math.max(1, h.agac?.length || 1); for (const [x, z] of h.agac || []) if (r() < ol && say++ < 40) for (let k = 0; k < 1 + sv; k++) { const a = r() * TAU, d = .42 + r() * .3; yatir(Y, G, 0, x + Math.sin(a) * d, 0, z + Math.cos(a) * d, r() * TAU); } }
  if (!orman && !ic) {
    const L = h.lambalar.filter(l => l.y > 3); const bag = new Set; L.forEach((l, i) => { let e = null, u = 27; L.forEach((k, j) => { const d = uz(k.x, k.z, l.x, l.z); if (j !== i && d > 3 && d < u && !bag.has(j + '-' + i)) { u = d; e = j; } }); if (e !== null) { bag.add(i + '-' + e); kablo(Y, [l.x, l.y + .28, l.z], [L[e].x, L[e].y + .28, L[e].z], u * .045); } });
    const b = [...h.binalar].sort((x, y) => y.W * y.D - x.W * x.D)[0]; if (b && !h.plaza) bayrak(h, Y, b.x + b.W + .55, b.z + b.D + .55, 0x2c5663, 0xd9b45a);
  }
  const DY = new Yigin; if (h.vinc) for (const [x, z, y, c] of h.vinc) vinc(DY, Yigin, x, z, y, c); if (h.suKule) suKulesi(DY, Yigin, ...h.suKule);
  const m = kesik(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), 1.15); h.cop.push(m); for (const [y, golge] of [[Y, sv > 0 && !orman], [DY, false]]) if (y.p.length) { const o = new T.Mesh(y.geo(), m); o.castShadow = golge; o.receiveShadow = true; h.g.add(o); h.cop.push(o.geometry); }
  if (!ic && !h.B?.kis) yaprak(h, [14, 34, 70][sv], orman, r); if (!ic && gunduz) kuslar(h, [5, 8, 11][sv], r);
  { const P = [], S = [], n = [30, 60, 120][sv]; for (let i = 0; i < n; i++) { P.push(r() * 20, .3 + r() * 2.3, r() * 18); S.push(r() * 6.28, r()); } if (orman && h.isikAd === 'orman') noktalar(h, P, S, 0xb8e060, 1.5, SAR([20, 18]) + 'p.x+=sin(t*.5+aS.x)*.8;p.y+=sin(t*.8+aS.x*2.)*.35;p.z+=cos(t*.43+aS.x*3.)*.8;b=.11;A=smoothstep(.25,1.,sin(t*1.3+aS.x*5.))*step(aS.y,.45);', 0, 1); else noktalar(h, P, S, h.I.gun, gunduz ? .55 : .4, 'p.x+=t*.11;p.y+=sin(t*.3+aS.x)*.3;p.z+=sin(t*.21+aS.x*2.)*.4;' + SAR([20, 18]) + 'b=.022+aS.y*.018;A=.35+.65*max(0.,sin(t*.6+aS.x*4.));', 0, 1); }
  // çatı bacalarından ve rögarlardan buhar
  if (!orman && !ic && sv) { const P = [], S = []; for (const b of h.binalar.slice(0, 4)) for (let i = 0; i < 12; i++) { P.push(b.x + b.W * .45, b.h + .8, b.z + b.D * .25); S.push(i / 12, r()); } if (P.length) noktalar(h, P, S, h.isikAd === 'gece' ? 0x55606e : 0xb9b4ae, .15, 'float k=fract(t*.13+aS.x);p.y+=k*3.;p.x+=k*k*1.6+sin(k*5.+aS.y*6.)*.18*k;p.z+=k*k*.5;b=.45+k*1.9;A=smoothstep(0.,.15,k)*(1.-k)*(1.-k)*1.6;', 1); }
  // uzaktaki kulelerin tepesinde yanıp sönen uçak uyarı ışıkları
  if (h.kat && !gunduz && h.kuleler) { const P = [], S = []; for (const [x, y, z] of h.kuleler) { P.push(x, y + 1.2, z); S.push(r() * 6.28, r()); } noktalar(h, P, S, 0xff3a22, 2.2, 'b=2.4;A=smoothstep(.55,1.,sin(t*2.4+aS.x));', 0, 1); }
}
export const ayrintiGuncel = (x, z) => oy.value.set(x, 0, z);
