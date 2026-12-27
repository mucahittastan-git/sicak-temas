// Harita kurucu: zemin, duvar, bina, konteyner, boya, eşya, ışık. Sonunda aynı malzemeler tek çizime birleştirilir.
import * as T from 'three';
import { PI, TAU, clamp, rnd } from './cekirdek.js';
import { Fizik } from './fizik.js';
import { donat } from './donat.js';
import { PLAZA_OLCU } from './plazaesya.js';
import { cam, cephe, camKur, camGuncel, sehir } from './plaza.js';
import { zeminKur } from './zemin.js';
import { ayrinti, ayrintiGuncel } from './ayrinti.js';
import { bitkiKur, disKur, ruzgar } from './bitki.js';
import { esyaGeo, doku, kareRenk, kirli, kirOran } from './modeller.js';

export const KES = { uOyE: { value: new T.Vector3(0, 0, 1) }, uOyZ: { value: 0 } };
const BAY = `float bay(vec2 p){vec2 q=mod(floor(p),4.);float a=mod(q.x+q.y*2.,4.);return fract(dot(floor(p),vec2(.754877,.569840)));}`;
/** oyuncuyla kamera arasına giren yüzeyleri noktalı saydamlaştırır (gölgesi kalır) */
export function kesik(m, y = 1, u = null, kir = 0) {
  const e = m.onBeforeCompile, k = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { e?.call(m, s, r); Object.assign(s.uniforms, KES); if (u) s.uniforms.uSol = u;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNk;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;vNk=normal;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vNk;uniform vec3 uOyE;uniform float uOyZ;${u ? 'uniform float uSol;' : ''}\n${BAY}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{float by=bay(gl_FragCoord.xy);if(vW.y>${y.toFixed(2)}&&vW.z>uOyZ+.15){float d=length((gl_FragCoord.xy-uOyE.xy)/uOyE.z);if(1.-smoothstep(.55,1.,d)>by*.98+.01)discard;}${u ? 'if(uSol>by*.98+.01)discard;' : ''}}`); };
  if (kir) { const e2 = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e2.call(m, s, r); s.uniforms.uK = { value: doku('detay').map }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uK;').replace('#include <color_fragment>', `#include <color_fragment>
{float us=step(.6,abs(vNk.y));vec2 qk=mix(vec2(vW.x+vW.z,vW.y),vW.xz,us);vec3 k1=texture2D(uK,qk*.17).rgb,k2=texture2D(uK,qk*.83+.3).rgb,k3=texture2D(uK,vec2(qk.x*.55,qk.y*.21)).rgb;k3.b*=1.-us;
${kir > 1 ? `float al=(1.-smoothstep(.0,.7,mod(vW.y,2.6)))*.13+smoothstep(2.2,2.6,mod(vW.y,2.6))*.10,t=k1.r*.52+k2.r*.34+k3.b*.16+al,ps=smoothstep(.74,.79,t);diffuseColor.rgb*=(.74+.36*k1.r)*(.88+.24*k2.g);diffuseColor.rgb*=1.-.45*smoothstep(.62,.74,t)*(1.-ps);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.058,.032)*(.45+1.1*k2.g),ps);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.055,.032),.45*smoothstep(.72,.98,k3.b));`
    : kir < 1 ? 'diffuseColor.rgb*=(.70+.42*k1.r)*(.84+.32*k2.g);' : `float so=smoothstep(.785,.80,k1.r*.80+k2.g*.10+k2.r*.13);diffuseColor.rgb*=(.80+.30*k1.r)*(.90+.20*k2.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.255,.235)*(.6+.8*k2.g),so*.8);diffuseColor.rgb*=1.-.35*smoothstep(.755,.785,k1.r*.80+k2.g*.10+k2.r*.13)*(1.-so);diffuseColor.rgb*=1.-.42*smoothstep(.55,.97,k3.b)*smoothstep(-.4,2.6,vW.y);`}
float kd=smoothstep(-.05,.85,vW.y+k1.r*.55-.18);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.50,.46,.40),diffuseColor.rgb,kd);}`); }; }
  m.customProgramCacheKey = () => k + 'kes' + y + (u ? 'u' : '') + (kir ? 'k' + kir : ''); return m;
}
export const esyaKes = kesik(kirli(kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }))), 1.15);

export class Yigin { // birleştirilmiş kutular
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
  aksam: { gun: 0xffc792, g: 4.7, yon: [-1, .72, .5], gok: 0xa3b1c9, yer: 0x7c7060, o: 2.75, su: .4, sis: 0x4a4650, zemin: 0xb0aca3, dis: 0x9a9480, poz: 1.18 },
  gunduz: { gun: 0xfff0d6, g: 4.4, yon: [-.8, 1.15, .55], gok: 0xaec3e0, yer: 0x7a6d58, o: 2.0, su: 0, sis: 0x8d8f94, zemin: 0xb4aa98, dis: 0xa89c80, poz: .98 },
  safak: { gun: 0xffc48a, g: 3.7, yon: [-1, .7, .6], gok: 0xa9b8cc, yer: 0x6e695f, o: 2.6, su: .8, sis: 0x4a5262, zemin: 0x9a9c9c, dis: 0x8b8c84, poz: 1.2 },
  gece: { gun: 0xc4d2ea, g: 2.0, yon: [-.7, 1, .5], gok: 0x7f8ea6, yer: 0x45474c, o: 2.6, su: .6, sis: 0x10131e, zemin: 0x9ca1ac, dis: 0x7a808a, poz: 1.35 },
  plaza: { gun: 0xc9d8ee, g: 1.1, yon: [-.5, 1, .45], gok: 0xa9b7cc, yer: 0x6a645e, o: 2.9, su: 0, sis: 0x10131e, zemin: 0xa8abb0, dis: 0x5c6470, poz: 1.25 },
  siginak: { gun: 0xb9cbe0, g: .9, yon: [-.35, 1, .3], gok: 0x8d9cae, yer: 0x4d4a48, o: 2.7, su: .5, sis: 0x0a0c10, zemin: 0x8f959b, dis: 0x07080a, poz: 1.35 }
};
export const OLCU = { kasa: { tip: 'tahta' }, sandik: { tip: 'metal' }, palet: { tip: 'tahta', gecilir: 1 }, masa: { tip: 'tahta' }, raf: { tip: 'metal' }, jenerator: { tip: 'metal' }, cuval: { tip: 'cuval' }, varil: { tip: 'metal' }, lastik: { tip: 'cuval' }, bariyer: { tip: 'beton' }, telsizKule: { tip: 'metal' }, kutuElektrik: { tip: 'metal' }, koni: { yok: 1 }, lamba: { ince: .12, tip: 'metal' }, kapi: { yok: 1 }, manken: { yok: 1 }, kagitHedef: { yok: 1 }, siluet: { yok: 1 }, ...PLAZA_OLCU };

export class Harita {
  constructor(w, d, isik, kal) {
    this.w = w; this.d = d; this.I = ISIK[isik]; this.isikAd = isik; this.g = new T.Group(); this.f = new Fizik(w, d); this.duv = new Yigin; this.kon = new Yigin; this.ser = new Yigin; this.kep = new Yigin; this.boya = []; this.es = {}; this.binalar = []; this.lambalar = []; this.patlar = []; this.cop = []; this.kal = kal; this.ao = []; this.nokta = {}; this.duvL = []; this.konL = [];
  }
  duvarKutu(x, z, w, d, h, o = {}) { const { a = 0, y = 0, renk = 0xa79c98, ust = 0xc3b8b2, tip = 'beton', siperYok } = o; this.duv.kutu(x, y, z, w, h, d, a, R(renk), 2.6, R(ust)); const e = this.f.ekle(x, z, w / 2, d / 2, y + h, { a, y0: y, tip, siperYok: siperYok || y > 0 }); if (!y) this.ao.push([x, z, w / 2, d / 2, a, .6]); return e; }
  /** eksene paralel duvar; bosluk: [[merkez, genişlik, pencere?]] baştan uzaklık */
  duvar(x1, z1, x2, z2, { h = 2.9, k = .3, bosluk = [], renk, ust, ic } = {}) {
    const L = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / L, dz = (z2 - z1) / L; this.duvL.push({ x: x1, z: z1, dx, dz, L, h, k, bosluk, renk: renk ?? 0xa79c98, ic, kusak: this.kusak }); const a = Math.atan2(-dz, dx), koy = (s, e, y0, y1) => { if (e - s < .02) return; const m = (s + e) / 2; this.duvarKutu(x1 + dx * m, z1 + dz * m, e - s, k, y1 - y0, { a, y: y0, renk, ust }); }; let s = 0;
    for (const [m, g, p] of [...bosluk].sort((a, b) => a[0] - b[0])) { koy(s, m - g / 2, 0, h); if (p) { koy(m - g / 2, m + g / 2, 0, 1); koy(m - g / 2, m + g / 2, 2.15, h); } else koy(m - g / 2, m + g / 2, 2.25, h); s = m + g / 2; } koy(s, L, 0, h);
  }
  /** bina: kapı/pencere [kenar g|k|d|b, merkezden uzaklık, genişlik] */
  bina(x, z, w, d, { kapi = [], pen = [], h = 3, renk = 0x9a8f90, cati = 0x5d5759, zemin = 0x6d6668, ad } = {}) {
    const W = w / 2, D = d / 2, al = (s, L) => [...kapi.filter(k => k[0] === s).map(k => [L + k[1], k[2] || 1.5]), ...pen.filter(k => k[0] === s).map(k => [L + k[1], k[2] || 1.6, 1])];
    const o = { h, renk }; this.duvar(x - W, z + D, x + W, z + D, { ...o, ic: -1, bosluk: al('g', W) }); this.duvar(x - W, z - D, x + W, z - D, { ...o, ic: 1, bosluk: al('k', W) }); this.duvar(x - W, z - D + .15, x - W, z + D - .15, { ...o, ic: -1, bosluk: al('b', D - .15) }); this.duvar(x + W, z - D + .15, x + W, z + D - .15, { ...o, ic: 1, bosluk: al('d', D - .15) });
    const u = { value: 0 }, Y = new Yigin; Y.kutu(x, h, z, w + .5, .22, d + .5, 0, R(cati), 3, R(cati)); Y.kutu(x, h + .22, z + D + .12, w + .5, .28, .2, 0, R(0x8b8080), 3, R(0xb0a6a2)); Y.kutu(x, h + .22, z - D - .12, w + .5, .28, .2, 0, R(0x8b8080), 3, R(0xb0a6a2)); for (const s of [-1, 1]) Y.kutu(x + s * (W + .15), h + .22, z, .2, .28, d + .1, 0, R(0x8b8080), 3, R(0xb0a6a2)); if (w > 6) { Y.kutu(x - W * .4, h + .22, z - D * .3, 1.5, .8, 1.1, 0, R(0x8f8b88), 3, R(0x9d9a97)); Y.kutu(x + W * .45, h + .22, z + D * .25, .8, .5, .8, 0, R(0x77736f), 3); }
    { const uzun = w > d, L = uzun ? w : d, n = Math.max(1, Math.round(L / 3)), kir = R(cati).multiplyScalar(1.7), isik = R(0xfff0d8).multiplyScalar(2.6); for (let i = 0; i < n; i++) { const s = -L / 2 + (i + .5) * L / n, X = x + (uzun ? s : 0), Z = z + (uzun ? 0 : s); Y.kutu(X, h - .2, Z, uzun ? .16 : w - .2, .2, uzun ? d - .2 : .16, 0, kir, 3, kir); if (i % 2 === 0 && i + 1 < n + (n < 2)) { const q = L / n / 2; for (const v of (uzun ? d : w) > 9 ? [-.25, .25] : [0]) { const t = v * (uzun ? d : w); Y.kutu(X + (uzun ? q : t), h - .07, Z + (uzun ? t : q), uzun ? .2 : 1.3, .07, uzun ? 1.3 : .2, 0, isik, 3, isik); } } } }
    const m = kesik(new T.MeshStandardMaterial({ ...doku('duvar'), vertexColors: true, roughness: 1 }), .5, u), c = new T.Mesh(Y.geo(), m); c.castShadow = c.receiveShadow = true; this.g.add(c); this.cop.push(c.geometry, m);
    this.boyaKutu(x, z, w, d, zemin, .92, 0, 0); const B = { x, z, W, D, u, h, ad }; this.binalar.push(B); return B;
  }
  icinde(x, z, p = 0) { return this.binalar.find(b => Math.abs(x - b.x) < b.W + p && Math.abs(z - b.z) < b.D + p); }
  konteyner(x, z, a = 0, renk = 0x8a4436, kat = 1) { for (let i = 0; i < kat; i++) this.kon.kutu(x, i * 2.6, z, 6.06, 2.6, 2.44, a, R(renk), 2.6, R(renk).multiplyScalar(.8), 1); this.konL.push([x, z, a, kat, renk]); this.f.ekle(x, z, 3.03, 1.22, 2.6 * kat, { a, tip: 'metal' }); this.ao.push([x, z, 3.03, 1.22, a, .7]); }
  esya(ad, x, z, a = 0, { renk, y = 0, s = 1, carp = true, patlar } = {}) {
    if (ad === 'asansor') (this.asansor ??= []).push([x, z]);
    const g = esyaGeo(ad), b = g.boundingBox, L = this.es[ad] ??= [], ol = OLCU[ad] || {}; const k = { x, y: y - b.min.y * s, z, a, s, renk: renk ?? 0xffffff, ad, i: L.length }; L.push(k);
    const hw = ol.kes?.[0] || ol.ince || (b.max.x - b.min.x) / 2 * s, hd = ol.kes?.[1] || ol.ince || (b.max.z - b.min.z) / 2 * s, h = y + (ol.kes?.[2] || (b.max.y - b.min.y) * s), cx = ol.ince ? 0 : (b.max.x + b.min.x) / 2 * s, cz = ol.ince ? 0 : (b.max.z + b.min.z) / 2 * s, c = Math.cos(a), S = Math.sin(a);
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
  /** yeraltı haritası için tavan: yalnız göz hizasında çizilir */
  tavanKoy(y, renk = 0x6f757b, panel = 0) { const m = new T.MeshStandardMaterial({ ...doku('duvar'), color: renk, roughness: 1 }), g = new T.PlaneGeometry(this.w + 2, this.d + 2).rotateX(PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * this.w / 3, u.getY(i) * this.d / 3); this.tavan = new T.Mesh(g, m); this.tavan.position.y = y; this.g.add(this.tavan); this.cop.push(g, m); if (panel) { const L = []; for (let x = -this.w / 2 + 2.2; x < this.w / 2 - 1; x += panel) for (let z = -this.d / 2 + 2.2; z < this.d / 2 - 1; z += panel * .8) L.push([x, z]); const pg = new T.PlaneGeometry(1.25, .32).rotateX(PI / 2), pm = new T.MeshBasicMaterial({ color: new T.Color(0xf2f6ff).multiplyScalar(1.6) }), I = new T.InstancedMesh(pg, pm, L.length), M = new T.Matrix4(); L.forEach(([x, z], i) => I.setMatrixAt(i, M.makeTranslation(x, -.02, z))); I.frustumCulled = false; this.tavan.add(I); this.cop.push(I, pg, pm); } }
  /** kırılan cam bölme */ cam(...a) { cam(this, ...a); }
  /** kule katının dış camı */ cephe(o) { cephe(this, o); }
  cevre(renk = 0x8f8587, serit = true, bosluk = {}) { for (const [x1, z1, x2, z2, y] of [[-1, -1, 1, -1, 1], [-1, 1, 1, 1, -1], [-1, -1, -1, 1, -1], [1, -1, 1, 1, 1]]) { const X = this.w / 2 + .25, Z = this.d / 2 + .25; this.duvL.push({ x: x1 * X, z: z1 * Z, dx: (x2 - x1) / 2, dz: (z2 - z1) / 2, L: x1 === x2 ? this.d : this.w, h: 3, k: .5, bosluk: [], renk, cevre: y, kusak: 0 }); } const { w, d } = this, W = w / 2 + .25, D = d / 2 + .25; for (const [x, z, L, a] of [[0, -D, w + 1, 0], [0, D, w + 1, 0], [-W, 0, d, PI / 2], [W, 0, d, PI / 2]]) { this.duv.kutu(x, 0, z, L, 3, .5, a, R(renk), 2.6, R(0xb9aea9)); this.f.ekle(x, z, L / 2, .25, 3, { a, siperYok: 1 }); this.ao.push([x, z, L / 2, .25, a, .9]); if (serit) this.ser.kutu(x, 0, z, L + .04, .34, .56, a, R(0xffffff), .7, R(0x999999)); } }
  /** çelik sürgülü kapı: açılana kadar yolu, mermiyi ve görüşü keser; ac() yere indirir */
  kapiKoy(ad, x, z, w, a = 0, h = 2.7) {
    const y = new Yigin, k = R(0x5a6470), s = R(0xc9962b); y.kutu(0, 0, 0, w, h, .2, 0, k, 2.6, k); for (const t of [.55, 1.35, 2.15]) y.kutu(0, t, 0, w, .07, .26, 0, R(0x3a4149), 2.6); y.kutu(0, .95, 0, w, .16, .23, 0, s, 2.6); y.kutu(w * .32, 1.2, 0, .12, .34, .32, 0, R(0xa8291d), 2.6);
    const m = kesik(new T.MeshStandardMaterial({ ...doku('konteyner'), vertexColors: true, roughness: .6, metalness: .35 }), 1.05), o = new T.Mesh(y.geo(), m), e = this.f.ekle(x, z, w / 2, .16, h, { a, tip: 'metal', siperYok: 1 }); o.position.set(x, 0, z); o.rotation.y = a; o.castShadow = o.receiveShadow = true; this.g.add(o); this.cop.push(o.geometry, m); const K = { o, h, t: 0, acik: false, ac: ses => { if (K.acik) return; K.acik = true; this.f.cikar(e); if (!ses) K.t = 1; ses?.(x, z); } }; (this.kapilar ??= {})[ad] = K; return K;
  }
  bitir() {
    const G = this.g, ek = (y, m, golge = true) => { if (!y.p.length) return; const o = new T.Mesh(y.geo(), m); o.castShadow = golge; o.receiveShadow = true; G.add(o); this.cop.push(o.geometry, m); return o; };
    kirOran.value = this.plaza ? .3 : 1; disKur(this); donat(this, Yigin, kesik); camKur(this, Yigin, kesik); if (this.kat !== undefined) sehir(this, this.kat); ek(this.duv, this.plaza ? kesik(new T.MeshStandardMaterial({ normalMap: doku('duvar').normalMap, normalScale: new T.Vector2(.25, .25), vertexColors: true, roughness: .8 }), 1.05) : kesik(new T.MeshStandardMaterial({ ...doku('duvar'), vertexColors: true, roughness: 1 }), 1.05, null, 1)); ek(this.kon, kesik(new T.MeshStandardMaterial({ ...doku('konteyner'), vertexColors: true, roughness: .8, metalness: .25 }), 1.05, null, 2));
    if (this.ser.p.length) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d8a02c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1d1b1c'; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(k * 64, 64); g.lineTo(k * 64 + 32, 64); g.lineTo(k * 64 + 96, 0); g.lineTo(k * 64 + 64, 0); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.y = 2; t.anisotropy = 4; ek(this.ser, kesik(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .85 }), .05), false); this.cop.push(t); }
    this.f.tara(); this.zeminYap(); if (this.orman) this.orman(this); else bitkiKur(this, kesik); ayrinti(this, Yigin, kesik); this.boyaYap(); this.aoYap(); this.dokuntu(); const O = new T.Object3D(), C = new T.Color();
    for (const [ad, L] of Object.entries(this.es)) { const m = new T.InstancedMesh(esyaGeo(ad), esyaKes, L.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (const k of L) { O.position.set(k.x, k.y, k.z); O.rotation.set(0, k.a, 0); O.scale.setScalar(k.s); O.updateMatrix(); m.setMatrixAt(k.i, O.matrix); m.setColorAt(k.i, C.set(k.renk)); k.m = m; } G.add(m); this.cop.push(m); }
    const I = this.I; this.gun = new T.DirectionalLight(I.gun, I.g); this.gun.castShadow = true; const s = this.kal.golge; this.gun.shadow.mapSize.set(s, s); this.gun.shadow.bias = -.0006; this.gun.shadow.normalBias = .035; this.gun.shadow.radius = 3; Object.assign(this.gun.shadow.camera, { left: -21, right: 21, top: 19, bottom: -19, near: 1, far: 90 }); this.gun.shadow.camera.updateProjectionMatrix(); this.yon = new T.Vector3(...I.yon).normalize(); G.add(this.gun, this.gun.target, this.gok = new T.HemisphereLight(I.gok, I.yer, I.o));
    this.lam = Array.from({ length: Math.min(this.lambalar.length, this.kal.lamba) }, () => { const l = new T.PointLight(0xffc27a, 0, 15, 1.6); G.add(l); return l; });
    for (const l of this.lambalar) { const s = new T.Sprite(Harita.pir ??= new T.SpriteMaterial({ map: hale(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffc98a })); s.position.set(l.x, l.y + .32, l.z + .1); s.scale.setScalar(this.isikAd === 'gece' ? 1.7 : 1); G.add(s); }
    this.f.tara(); this.siper = this.f.siperler().filter(s => Math.abs(s.x) < this.w / 2 - .7 && Math.abs(s.z) < this.d / 2 - .7); return this;
  }
  zeminYap() { zeminKur(this); }
  boyaYap() {
    const p = [], n = [], c = [], u = [], ix = []; this.boya.forEach(([x, z, W, D, a, r, al, as], k) => { const C = Math.cos(a), S = Math.sin(a), y = .004 + (as ? .003 : 0) + (k % 9) * .0004; for (const [X, Z] of [[-W, D], [W, D], [W, -D], [-W, -D]]) { p.push(x + X * C + Z * S, y, z - X * S + Z * C); n.push(0, 1, 0); c.push(r.r, r.g, r.b, al); u.push(as, 0); } const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }); if (!p.length) return;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('aA', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;attribute vec2 aA;varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=position.xz;vA=aA.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;varying float vA;float hz(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nz(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\nfloat s1=nz(vZ*1.3)*.5+nz(vZ*7.)*.3+nz(vZ*26.)*.2;diffuseColor.a*=mix(1.,smoothstep(.26,.5,s1),vA);diffuseColor.rgb*=.75+.5*s1;'); }; m.customProgramCacheKey = () => 'boya';
    const o = new T.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 0; this.g.add(o); this.cop.push(g, m);
  }
  aoYap() { // eşya diplerine yumuşak temas gölgesi
    const p = [], l = [], h = [], ix = []; this.ao.forEach(([x, z, W, D, a, g], k) => { const C = Math.cos(a), S = Math.sin(a), e = g; for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const X = i * (W + e), Z = j * (D + e); p.push(x + X * C + Z * S, .009, z - X * S + Z * C); l.push(X, Z, g); h.push(W, D); } const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(l, 3)); g.setAttribute('aH', new T.Float32BufferAttribute(h, 2)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec3 aL;attribute vec2 aH;varying vec3 l;varying vec2 h;void main(){l=aL;h=aH;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 l;varying vec2 h;void main(){float d=length(max(abs(l.xy)-h,0.));float a=1.-smoothstep(0.,l.z,d);gl_FragColor=vec4(.02,.02,.025,a*a*.5);}' }), o = new T.Mesh(g, m); o.renderOrder = 1; o.frustumCulled = false; this.g.add(o); this.cop.push(g, m);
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
    ruzgar.value += dt; ayrintiGuncel(x, z); if (this.kapilar) for (const k in this.kapilar) { const K = this.kapilar[k]; if (!K.acik || K.bit) continue; K.t = Math.min(1, K.t + dt * .8); K.o.position.y = -K.h * K.t * K.t; if (K.t >= 1) { K.bit = 1; K.o.visible = false; } } if (this.tavan) this.tavan.visible = fp; camGuncel(this, dt);
    const g = this.gun, s = 38 / this.kal.golge, X = Math.round(gx / s) * s, Z = Math.round(gz / s) * s; g.target.position.set(X, 0, Z); g.position.copy(this.yon).multiplyScalar(42).add(g.target.position);
    for (const b of this.binalar) { const ic = Math.abs(x - b.x) < b.W + .1 && Math.abs(z - b.z) < b.D + .1; b.ac = Math.max(0, (b.ac || 0) - dt); b.u.value = fp ? 0 : clamp(b.u.value + (ic || b.ac > 0 ? dt : -dt) * 4, 0, 1); }
    if (this.lam.length) { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .25; this.lambalar.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); } this.lam.forEach((l, i) => { const k = this.lambalar[i]; if (!k) { l.intensity = 0; return; } if (l.userData.k !== k) { l.intensity -= dt * 200; if (l.intensity <= 0) { l.userData.k = k; l.position.set(k.x, k.y - .1, k.z); l.color.set(k.renk); l.intensity = 0; } } else l.intensity = Math.min(k.g, l.intensity + dt * 200); }); }
  }
  sil() { this.g.removeFromParent(); for (const c of this.cop) c.dispose?.(); this.gun.dispose(); }
}
function hale() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(.2, 'rgba(255,240,210,.6)'); G.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
