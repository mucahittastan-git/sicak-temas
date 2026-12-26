// Harita kurucu: zemin, duvar, bina, konteyner, boya, eşya, ışık. Sonunda aynı malzemeler tek çizime birleştirilir.
import * as T from 'three';
import { PI, TAU, clamp, rnd } from './cekirdek.js';
import { Fizik } from './fizik.js';
import { esyaGeo, esyaMal, doku, kareRenk } from './modeller.js';

export const KES = { uOyE: { value: new T.Vector3(0, 0, 1) }, uOyZ: { value: 0 } };
const BAY = `float bay(vec2 p){vec2 q=mod(floor(p),4.);float a=mod(q.x+q.y*2.,4.);return fract(dot(floor(p),vec2(.754877,.569840)));}`;
/** oyuncuyla kamera arasına giren yüzeyleri noktalı saydamlaştırır (gölgesi kalır) */
function kesik(m, y = 1, u = null, kir = 0) {
  const e = m.onBeforeCompile, k = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); Object.assign(s.uniforms, KES); if (u) s.uniforms.uSol = u;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform vec3 uOyE;uniform float uOyZ;${u ? 'uniform float uSol;' : ''}\n${BAY}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{float by=bay(gl_FragCoord.xy);if(vW.y>${y.toFixed(2)}&&vW.z>uOyZ+.15){float d=length((gl_FragCoord.xy-uOyE.xy)/uOyE.z);if(1.-smoothstep(.55,1.,d)>by*.98+.01)discard;}${u ? 'if(uSol>by*.98+.01)discard;' : ''}}`); };
  if (kir) { const e2 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e2.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
float hk(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nk(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hk(i),hk(i+vec2(1,0)),f.x),mix(hk(i+vec2(0,1)),hk(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>', `#include <color_fragment>
{float yu=vW.x+vW.z,le=nk(vec2(yu*.7,vW.y*.5))*.6+nk(vec2(yu*2.6,vW.y*1.7))*.4;float ak=nk(vec2(yu*5.,vW.y*.35+3.));diffuseColor.rgb*=mix(.5,1.,smoothstep(-.1,.75,vW.y+le*.45-.15));diffuseColor.rgb*=.80+.34*le;diffuseColor.rgb*=1.-.26*smoothstep(.62,.9,ak)*smoothstep(3.2,1.,vW.y);}`); }; }
  m.customProgramCacheKey = () => k + 'kes' + y + (u ? 'u' : '') + (kir ? 'k' : ''); return m;
}
const esyaKes = kesik(kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 })), 1.15);

class Yigin { // birleştirilmiş kutular
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  dort(a, b, c, d, n, uv, r) { const k = this.p.length / 3; for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(...n); this.c.push(r.r, r.g, r.b); } this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** döndürülmüş kutu; m: doku ölçeği (metre), yerden yüksekse alt yüzü de var */
  kutu(x, y, z, w, h, d, a, r, m = 2.4, ust = r, oran) {
    const c = Math.cos(a), s = Math.sin(a), N = (X, Y, Z) => [X * c + Z * s, Y, -X * s + Z * c], P = (X, Y, Z) => { const q = N(X, 0, Z); return [x + q[0], y + Y, z + q[2]]; }, W = w / 2, D = d / 2, o = x * .37 + z * .71;
    const yan = (A, B, n, g) => { const u0 = oran ? 0 : o, u1 = oran ? Math.round(g / m) || 1 : o + g / m, v1 = oran ? 1 : (y + h) / m, v0 = oran ? 0 : y / m; this.dort(P(A[0], 0, A[1]), P(B[0], 0, B[1]), P(B[0], h, B[1]), P(A[0], h, A[1]), n, [u0, v0, u1, v0, u1, v1, u0, v1], r); };
    yan([-W, D], [W, D], N(0, 0, 1), w); yan([W, -D], [-W, -D], N(0, 0, -1), w); yan([W, D], [W, -D], N(1, 0, 0), d); yan([-W, -D], [-W, D], N(-1, 0, 0), d);
    this.dort(P(-W, h, D), P(W, h, D), P(W, h, -D), P(-W, h, -D), [0, 1, 0], [o, 0, o + w / m, 0, o + w / m, d / m, o, d / m], ust);
    if (y > .05) this.dort(P(-W, 0, -D), P(W, 0, -D), P(W, 0, D), P(-W, 0, D), [0, -1, 0], [o, 0, o + w / m, 0, o + w / m, d / m, o, d / m], y > 2.5 && w > 3 && d > 3 ? r.clone().multiplyScalar(3.4) : r); // tavan: ışık almadığı için açık renk
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const R = h => new T.Color(h);
export const ISIK = {
  aksam: { gun: 0xffb27a, g: 4.6, yon: [-1, .72, .5], gok: 0xb9b6c9, yer: 0x86705f, o: 2.5, su: .35, sis: 0x2a2436, zemin: 0xaca7a8, dis: 0x574d50, poz: 1.25 },
  gunduz: { gun: 0xfff0d6, g: 4.0, yon: [-.8, 1.15, .55], gok: 0xb2c4e2, yer: 0x7a6a55, o: 2.2, su: 0, sis: 0x8d8f94, zemin: 0xb0a08a, dis: 0x8a7454, poz: .95 },
  safak: { gun: 0xffc48a, g: 3.5, yon: [-1, .7, .6], gok: 0xa9b6cc, yer: 0x736a62, o: 2.7, su: .8, sis: 0x4a5262, zemin: 0x8f9299, dis: 0x3b4046, poz: 1.2 },
  gece: { gun: 0xc4cfe8, g: 1.9, yon: [-.7, 1, .5], gok: 0x7f8aa6, yer: 0x45454e, o: 2.6, su: .55, sis: 0x10131e, zemin: 0x9a9db0, dis: 0x2c303c, poz: 1.35 }
};
const OLCU = { kasa: { tip: 'tahta' }, sandik: { tip: 'metal' }, palet: { tip: 'tahta', gecilir: 1 }, masa: { tip: 'tahta' }, raf: { tip: 'metal' }, jenerator: { tip: 'metal' }, cuval: { tip: 'cuval' }, varil: { tip: 'metal' }, lastik: { tip: 'cuval' }, bariyer: { tip: 'beton' }, telsizKule: { tip: 'metal' }, kutuElektrik: { tip: 'metal' }, koni: { yok: 1 }, lamba: { ince: .12, tip: 'metal' }, kapi: { yok: 1 }, manken: { yok: 1 }, kagitHedef: { yok: 1 }, siluet: { yok: 1 } };

export class Harita {
  constructor(w, d, isik, kal) {
    this.w = w; this.d = d; this.I = ISIK[isik]; this.isikAd = isik; this.g = new T.Group(); this.f = new Fizik(w, d); this.duv = new Yigin; this.kon = new Yigin; this.ser = new Yigin; this.kep = new Yigin; this.boya = []; this.es = {}; this.binalar = []; this.lambalar = []; this.patlar = []; this.cop = []; this.kal = kal; this.ao = []; this.nokta = {};
  }
  duvarKutu(x, z, w, d, h, o = {}) { const { a = 0, y = 0, renk = 0xa79c98, ust = 0xc3b8b2, tip = 'beton', siperYok } = o; this.duv.kutu(x, y, z, w, h, d, a, R(renk), 2.6, R(ust)); const e = this.f.ekle(x, z, w / 2, d / 2, y + h, { a, y0: y, tip, siperYok: siperYok || y > 0 }); if (!y) this.ao.push([x, z, w / 2, d / 2, a, .6]); return e; }
  /** eksene paralel duvar; bosluk: [[merkez, genişlik, pencere?]] baştan uzaklık */
  duvar(x1, z1, x2, z2, { h = 2.9, k = .3, bosluk = [], renk, ust } = {}) {
    const L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L, a = Math.atan2(-dz, dx), koy = (s, e, y0, y1) => { if (e - s < .02) return; const m = (s + e) / 2; this.duvarKutu(x1 + dx * m, z1 + dz * m, e - s, k, y1 - y0, { a, y: y0, renk, ust }); }; let s = 0;
    for (const [m, g, p] of [...bosluk].sort((a, b) => a[0] - b[0])) { koy(s, m - g / 2, 0, h); if (p) { koy(m - g / 2, m + g / 2, 0, 1); koy(m - g / 2, m + g / 2, 2.15, h); } else koy(m - g / 2, m + g / 2, 2.25, h); s = m + g / 2; } koy(s, L, 0, h);
  }
  /** bina: kapı/pencere [kenar g|k|d|b, merkezden uzaklık, genişlik] */
  bina(x, z, w, d, { kapi = [], pen = [], h = 3, renk = 0x9a8f90, cati = 0x5d5759, zemin = 0x6d6668, ad } = {}) {
    const W = w / 2, D = d / 2, al = (s, L) => [...kapi.filter(k => k[0] === s).map(k => [L + k[1], k[2] || 1.5]), ...pen.filter(k => k[0] === s).map(k => [L + k[1], k[2] || 1.6, 1])];
    const o = { h, renk }; this.duvar(x - W, z + D, x + W, z + D, { ...o, bosluk: al('g', W) }); this.duvar(x - W, z - D, x + W, z - D, { ...o, bosluk: al('k', W) }); this.duvar(x - W, z - D + .15, x - W, z + D - .15, { ...o, bosluk: al('b', D - .15) }); this.duvar(x + W, z - D + .15, x + W, z + D - .15, { ...o, bosluk: al('d', D - .15) });
    const u = { value: 0 }, Y = new Yigin; Y.kutu(x, h, z, w + .5, .22, d + .5, 0, R(cati), 3, R(cati)); Y.kutu(x, h + .22, z + D + .12, w + .5, .28, .2, 0, R(0x8b8080), 3, R(0xb0a6a2)); Y.kutu(x, h + .22, z - D - .12, w + .5, .28, .2, 0, R(0x8b8080), 3, R(0xb0a6a2)); for (const s of [-1, 1]) Y.kutu(x + s * (W + .15), h + .22, z, .2, .28, d + .1, 0, R(0x8b8080), 3, R(0xb0a6a2)); if (w > 6) { Y.kutu(x - W * .4, h + .22, z - D * .3, 1.5, .8, 1.1, 0, R(0x8f8b88), 3, R(0x9d9a97)); Y.kutu(x + W * .45, h + .22, z + D * .25, .8, .5, .8, 0, R(0x77736f), 3); }
    const m = kesik(new T.MeshStandardMaterial({ ...doku('duvar'), vertexColors: true, roughness: 1 }), .5, u), c = new T.Mesh(Y.geo(), m); c.castShadow = c.receiveShadow = true; this.g.add(c); this.cop.push(c.geometry, m);
    this.boyaKutu(x, z, w, d, zemin, .92, 0, 0); const B = { x, z, W, D, u, h, ad }; this.binalar.push(B); return B;
  }
  icinde(x, z, p = 0) { return this.binalar.find(b => Math.abs(x - b.x) < b.W + p && Math.abs(z - b.z) < b.D + p); }
  konteyner(x, z, a = 0, renk = 0x8a4436, kat = 1) { for (let i = 0; i < kat; i++) this.kon.kutu(x, i * 2.6, z, 6.06, 2.6, 2.44, a + (i ? rnd(-.03, .03) : 0), R(renk), 2.6, R(renk).multiplyScalar(.8), 1); this.f.ekle(x, z, 3.03, 1.22, 2.6 * kat, { a, tip: 'metal' }); this.ao.push([x, z, 3.03, 1.22, a, .7]); }
  esya(ad, x, z, a = 0, { renk, y = 0, s = 1, carp = true, patlar } = {}) {
    const g = esyaGeo(ad), b = g.boundingBox, L = this.es[ad] ??= [], ol = OLCU[ad] || {}; const k = { x, y: y - b.min.y * s, z, a, s, renk: renk ?? 0xffffff, ad, i: L.length }; L.push(k);
    const hw = ol.ince || (b.max.x - b.min.x) / 2 * s, hd = ol.ince || (b.max.z - b.min.z) / 2 * s, h = y + (b.max.y - b.min.y) * s, cx = ol.ince ? 0 : (b.max.x + b.min.x) / 2 * s, cz = ol.ince ? 0 : (b.max.z + b.min.z) / 2 * s, c = Math.cos(a), S = Math.sin(a);
    if (!ol.yok && carp) { k.e = this.f.ekle(x + cx * c + cz * S, z - cx * S + cz * c, hw, hd, h, { a, y0: y, tip: patlar ? 'patlar' : ol.tip || 'beton', gecilir: ol.gecilir, siperYok: ol.ince || hw + hd < .75 }); if (patlar) { k.e.varil = k; k.can = 60; this.patlar.push(k); } } if (!y) this.ao.push([x + cx * c + cz * S, z - cx * S + cz * c, hw * .95, hd * .95, a, .5]); return k;
  }
  varil(x, z, renk = 0x3f6ea8, patlar = false) { return this.esya('varil', x, z, rnd(TAU), { renk: patlar ? 0xc0392b : renk, patlar }); }
  lastikler(x, z, n = 3) { const h = esyaGeo('lastik').boundingBox, H = h.max.y - h.min.y; for (let i = 0; i < n; i++) this.esya('lastik', x + rnd(-.04, .04), z + rnd(-.04, .04), rnd(TAU), { y: i * H * .97, carp: false }); const r = (h.max.x - h.min.x) / 2; this.f.ekle(x, z, r * .9, r * .9, H * n, { tip: 'cuval', siperYok: n < 3 }); }
  /** boya: tür 0 düz, 1 aşınmış çizgi */
  boyaKutu(x, z, w, d, renk, al = 1, a = 0, asin = 1) { this.boya.push([x, z, w / 2, d / 2, a, R(renk), al, asin]); }
  cizgi(x1, z1, x2, z2, k = .12, renk = 0xe8dccb, al = .85) { const l = Math.hypot(x2 - x1, z2 - z1); this.boyaKutu((x1 + x2) / 2, (z1 + z2) / 2, l + k, k, renk, al, Math.atan2(-(z2 - z1), x2 - x1)); }
  kare(x, z, w, d, k, renk, al) { const W = w / 2, D = d / 2; this.cizgi(x - W, z - D, x + W, z - D, k, renk, al); this.cizgi(x - W, z + D, x + W, z + D, k, renk, al); this.cizgi(x - W, z - D, x - W, z + D, k, renk, al); this.cizgi(x + W, z - D, x + W, z + D, k, renk, al); }
  yazi(t, x, z, boy = 2, { a = 0, renk = '#eadfce', duvar, al = .82 } = {}) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '700 200px "Barlow Condensed"'; const w = Math.ceil(g.measureText(t).width) + 20; c.width = Math.min(2048, w); c.height = 200; g.font = '700 200px "Barlow Condensed"'; g.fillStyle = renk; g.textBaseline = 'middle'; g.fillText(t, 10, 108); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * 1.1; i++) { g.globalAlpha = Math.random() * .7; g.beginPath(); g.arc(rnd(w), rnd(200), rnd(.6, 4), 0, TAU); g.fill(); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.MeshStandardMaterial({ map: tx, transparent: true, opacity: al, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), G = new T.PlaneGeometry(boy * w / 200, boy), o = new T.Mesh(G, m); if (duvar) { o.position.set(x, duvar, z); o.rotation.y = a; } else { G.rotateX(-PI / 2); o.position.set(x, .01, z); o.rotation.y = a; } o.receiveShadow = true; o.renderOrder = 1; this.g.add(o); this.cop.push(G, m, tx);
  }
  lamba(x, z, a = 0, renk = 0xffc27a, g = 60, h) { if (h === undefined) this.esya('lamba', x, z, a); const b = esyaGeo('lamba').boundingBox; this.lambalar.push({ x: x + (h === undefined ? Math.sin(a) * .5 : 0), y: h ?? b.max.y - .15, z: z + (h === undefined ? Math.cos(a) * .5 : 0), renk, g }); }
  cevre(renk = 0x8f8587, serit = true, bosluk = {}) { const { w, d } = this, W = w / 2 + .25, D = d / 2 + .25; for (const [x, z, L, a] of [[0, -D, w + 1, 0], [0, D, w + 1, 0], [-W, 0, d, PI / 2], [W, 0, d, PI / 2]]) { this.duv.kutu(x, 0, z, L, 3, .5, a, R(renk), 2.6, R(0xb9aea9)); this.f.ekle(x, z, L / 2, .25, 3, { a, siperYok: 1 }); this.ao.push([x, z, L / 2, .25, a, .9]); if (serit) this.ser.kutu(x, 0, z, L + .04, .34, .56, a, R(0xffffff), .7, R(0x999999)); } }
  bitir() {
    const G = this.g, ek = (y, m, golge = true) => { if (!y.p.length) return; const o = new T.Mesh(y.geo(), m); o.castShadow = golge; o.receiveShadow = true; G.add(o); this.cop.push(o.geometry, m); return o; };
    ek(this.duv, kesik(new T.MeshStandardMaterial({ ...doku('duvar'), vertexColors: true, roughness: 1 }), 1.05, null, 1)); ek(this.kon, kesik(new T.MeshStandardMaterial({ ...doku('konteyner'), vertexColors: true, roughness: .8, metalness: .25 }), 1.05, null, 1));
    if (this.ser.p.length) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d8a02c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1d1b1c'; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 64, 64); g.lineTo(k * 64 + 32, 64); g.lineTo(k * 64 + 96, 0); g.lineTo(k * 64 + 64, 0); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.y = 2; t.anisotropy = 4; ek(this.ser, kesik(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .85 }), .05), false); this.cop.push(t); }
    this.zeminYap(); this.boyaYap(); this.aoYap(); this.dokuntu(); const O = new T.Object3D(), C = new T.Color();
    for (const [ad, L] of Object.entries(this.es)) { const m = new T.InstancedMesh(esyaGeo(ad), esyaKes, L.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (const k of L) { O.position.set(k.x, k.y, k.z); O.rotation.set(0, k.a, 0); O.scale.setScalar(k.s); O.updateMatrix(); m.setMatrixAt(k.i, O.matrix); m.setColorAt(k.i, C.set(k.renk)); k.m = m; } G.add(m); this.cop.push(m); }
    const I = this.I; this.gun = new T.DirectionalLight(I.gun, I.g); this.gun.castShadow = true; const s = this.kal.golge; this.gun.shadow.mapSize.set(s, s); this.gun.shadow.bias = -.0006; this.gun.shadow.normalBias = .035; this.gun.shadow.radius = 3; Object.assign(this.gun.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 1, far: 90 }); this.gun.shadow.camera.updateProjectionMatrix(); this.yon = new T.Vector3(...I.yon).normalize(); G.add(this.gun, this.gun.target, this.gok = new T.HemisphereLight(I.gok, I.yer, I.o));
    this.lam = Array.from({ length: Math.min(this.lambalar.length, this.kal.lamba) }, () => { const l = new T.PointLight(0xffc27a, 0, 15, 1.6); G.add(l); return l; });
    for (const l of this.lambalar) { const s = new T.Sprite(Harita.pir ??= new T.SpriteMaterial({ map: hale(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffc98a })); s.position.set(l.x, l.y + .32, l.z + .1); s.scale.setScalar(this.isikAd === 'gece' ? 1.7 : 1); G.add(s); }
    this.f.tara(); this.siper = this.f.siperler().filter(s => Math.abs(s.x) < this.w / 2 - .7 && Math.abs(s.z) < this.d / 2 - .7); return this;
  }
  zeminYap() {
    const I = this.I, m = new T.MeshStandardMaterial({ ...doku('zemin'), color: I.zemin, roughness: 1 }), uB = { value: new T.Vector4(this.w / 2, this.d / 2, 0, 0) }, uD = { value: R(I.dis) }, uSu = { value: I.su || 0 }; for (const k of ['map', 'normalMap', 'roughnessMap']) m[k].repeat.set(1, 1);
    m.onBeforeCompile = s => { s.uniforms.uB = uB; s.uniforms.uD = uD; s.uniforms.uSu = uSu; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vZ;uniform vec4 uB;uniform vec3 uD;uniform float uSu;float hz(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nz(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}float disM,suM;`).replace('#include <map_fragment>', `#include <map_fragment>
vec2 kr=vZ/3.,ki=floor(kr),kf=abs(fract(kr)-.5);float w1=fwidth(kr.x)+.002,sm=max(smoothstep(.5-.006-w1,.5-.004,kf.x),smoothstep(.5-.006-w1,.5-.004,kf.y));
float bz=nz(vZ*.23)*.6+nz(vZ*.9)*.28+nz(vZ*4.)*.12;disM=smoothstep(0.,.02,max(abs(vZ.x)-uB.x-.3,abs(vZ.y)-uB.y-.3));
vec3 ic=diffuseColor.rgb*(.82+.26*hz(ki))*(.72+.5*bz)*(1.-.62*sm);float yag=smoothstep(.72,.9,nz(vZ*.55+7.)*.72+nz(vZ*2.3)*.28);ic*=1.-.4*yag;float ca=nz(vZ*.7+21.)*.62+nz(vZ*2.6+4.)*.28+nz(vZ*9.)*.10,cat=(1.-smoothstep(.0,.0045+w1*.02,abs(ca-.5)))*smoothstep(.42,.62,nz(vZ*.33+11.));ic*=1.-.5*cat;
float sh=nz(vZ*.34+31.)*.62+nz(vZ*1.4+2.)*.28+nz(vZ*5.)*.10;suM=uSu*smoothstep(.645,.69,sh)*(1.-disM);float nem=uSu*smoothstep(.52,.68,sh);ic*=mix(1.,.8,nem);ic*=mix(1.,.72,suM);
vec3 ds=uD*(.6+.8*bz)*(.55+.7*nz(vZ*9.));diffuseColor.rgb=mix(ic,ds,disM);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(clamp(roughnessFactor*1.08-yag*.35,.25,1.),.05,suM),1.,disM);').replace('#include <normal_fragment_maps>', 'vec3 duzN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,duzN,suM*.96));'); }; { const e = m.onBeforeCompile; m.onBeforeCompile = s => { e(s); s.uniforms.uGk = { value: R(I.gok) }; s.fragmentShader = s.fragmentShader.replace('uniform float uSu;', 'uniform float uSu;uniform vec3 uGk;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGk*suM*(.05+.06*nz(vZ*.6+5.));'); }; } m.customProgramCacheKey = () => 'zemin';
    const W = this.w + 70, D = this.d + 70, g = new T.PlaneGeometry(W, D).rotateX(-PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W / 3.4, u.getY(i) * D / 3.4); const z = new T.Mesh(g, m); z.receiveShadow = true; this.g.add(z); this.cop.push(g, m);
  }
  serbest(L, vs, fs, ek) { }
  boyaYap() {
    const p = [], n = [], c = [], u = [], ix = []; this.boya.forEach(([x, z, W, D, a, r, al, as], k) => { const C = Math.cos(a), S = Math.sin(a), y = .004 + (as ? .003 : 0) + (k % 9) * .0004; for (const [X, Z] of [[-W, D], [W, D], [W, -D], [-W, -D]]) { p.push(x + X * C + Z * S, y, z - X * S + Z * C); n.push(0, 1, 0); c.push(r.r, r.g, r.b, al); u.push(as, 0); } const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }); if (!p.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('aA', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;attribute vec2 aA;varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=position.xz;vA=aA.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;varying float vA;float hz(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nz(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\nfloat s1=nz(vZ*1.3)*.5+nz(vZ*7.)*.3+nz(vZ*26.)*.2;diffuseColor.a*=mix(1.,smoothstep(.26,.5,s1),vA);diffuseColor.rgb*=.75+.5*s1;'); }; m.customProgramCacheKey = () => 'boya';
    const o = new T.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 0; this.g.add(o); this.cop.push(g, m);
  }
  aoYap() { // eşya diplerine yumuşak temas gölgesi
    const p = [], l = [], h = [], ix = []; this.ao.forEach(([x, z, W, D, a, g], k) => { const C = Math.cos(a), S = Math.sin(a), e = g; for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const X = i * (W + e), Z = j * (D + e); p.push(x + X * C + Z * S, .009, z - X * S + Z * C); l.push(X, Z, g); h.push(W, D); } const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(l, 3)); g.setAttribute('aH', new T.Float32BufferAttribute(h, 2)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec3 aL;attribute vec2 aH;varying vec3 l;varying vec2 h;void main(){l=aL;h=aH;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 l;varying vec2 h;void main(){float d=length(max(abs(l.xy)-h,0.));float a=1.-smoothstep(0.,l.z,d);gl_FragColor=vec4(.02,.015,.04,a*a*.62);}' }), o = new T.Mesh(g, m); o.renderOrder = 1; o.frustumCulled = false; this.g.add(o); this.cop.push(g, m);
  }
  /** duvar ve eşya diplerine küçük taş, kâğıt ve yaprak döküntüsü */
  dokuntu() {
    const n = this.kal.dusuk ? 70 : 240, L = this.ao.filter(a => a[2] + a[3] > .8); if (!L.length) return; const O = new T.Object3D(), C = new T.Color(), tas = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({ roughness: 1 }), n), kag = new T.InstancedMesh(new T.PlaneGeometry(1, 1.35, 1, 1).rotateX(-PI / 2), new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide }), n >> 2);
    const yer = () => { const [x, z, W, D, a] = L[Math.random() * L.length | 0], c = Math.cos(a), s = Math.sin(a), yan = Math.random() < W / (W + D), u = (Math.random() < .5 ? -1 : 1), o = .04 + Math.random() ** 2 * .9, X = yan ? rnd(-W, W) : u * (W + o), Z = yan ? u * (D + o) : rnd(-D, D); return [x + X * c + Z * s, z - X * s + Z * c]; };
    for (let i = 0; i < n; i++) { const [x, z] = yer(), b = .012 + Math.random() ** 3 * .05; O.position.set(x, b * .45, z); O.rotation.set(rnd(3), rnd(6), 0); O.scale.set(b * rnd(.8, 1.6), b * .7, b); O.updateMatrix(); tas.setMatrixAt(i, O.matrix); tas.setColorAt(i, C.set(Math.random() < .25 ? 0x6b4a34 : 0x8a8079).multiplyScalar(rnd(.6, 1.1))); }
    for (let i = 0; i < n >> 2; i++) { const [x, z] = yer(), y = Math.random() < .45; O.position.set(x, .016 + i * .0002, z); O.rotation.set(rnd(-.08, .08), rnd(6), rnd(-.08, .08)); O.scale.setScalar(y ? rnd(.04, .07) : rnd(.13, .19)); O.updateMatrix(); kag.setMatrixAt(i, O.matrix); kag.setColorAt(i, C.set(y ? 0x7a5a2c : 0xb9b0a0).multiplyScalar(rnd(.6, 1))); }
    for (const m of [tas, kag]) { m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); this.cop.push(m, m.geometry, m.material); }
  }
  gizle(k) { const O = new T.Object3D(); O.position.set(k.x, -50, k.z); O.updateMatrix(); k.m.setMatrixAt(k.i, O.matrix); k.m.instanceMatrix.needsUpdate = true; if (k.e) this.f.cikar(k.e); k.gitti = true; }
  guncel(dt, x, z, fp = false, gx = x, gz = z) {
    const g = this.gun, s = 38 / this.kal.golge, X = Math.round(gx / s) * s, Z = Math.round(gz / s) * s; g.target.position.set(X, 0, Z); g.position.copy(this.yon).multiplyScalar(42).add(g.target.position);
    for (const b of this.binalar) { const ic = Math.abs(x - b.x) < b.W + .1 && Math.abs(z - b.z) < b.D + .1; b.ac = Math.max(0, (b.ac || 0) - dt); b.u.value = fp ? 0 : clamp(b.u.value + (ic || b.ac > 0 ? dt : -dt) * 4, 0, 1); }
    if (this.lam.length) { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .25; this.lambalar.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); } this.lam.forEach((l, i) => { const k = this.lambalar[i]; if (l.userData.k !== k) { l.intensity -= dt * 200; if (l.intensity <= 0) { l.userData.k = k; l.position.set(k.x, k.y - .1, k.z); l.color.set(k.renk); l.intensity = 0; } } else l.intensity = Math.min(k.g, l.intensity + dt * 200); }); }
  }
  sil() { this.g.removeFromParent(); for (const c of this.cop) c.dispose?.(); this.gun.dispose(); }
}
function hale() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(.2, 'rgba(255,240,210,.6)'); G.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
