// Issız orman: çamlar, kuru ağaçlar, çalı, eğrelti, patika, sis. Yerleşim tohumdan üretilir, bütün oyuncularda aynıdır.
import * as T from 'three';
import { PI, TAU, clamp, uz } from '../cekirdek.js';
import { W } from '../dunya.js';
import { Harita, ISIK, OLCU, KES, Yigin, kesik } from '../harita.js';
import { GOK } from '../gok.js';
import { otGeo, mal as otMal, ruzgar } from '../bitki.js';
import { dokuAc, doku, esyaEkle, esyaGeo, KAR, KARG } from '../modeller.js';
import { ORMANDOKU } from '../veri/ormandoku.js';
import { ORMAN } from '../veri/ormanesya.js';

esyaEkle(ORMAN);
Object.assign(OLCU, { zKutuk: { tip: 'tahta', kes: [2.1, .34, .72] }, zKesik: { tip: 'tahta', kes: [.42, .42, .6] }, zKaya: { kes: [.85, .65, 1.1] }, zKayaB: { kes: [1.45, 1.05, 2.4] }, zOdun: { tip: 'tahta' }, zCadir: { tip: 'cuval', kes: [1.25, 1.25, 1.35] }, zAtes: { yok: 1 }, zTabela: { ince: .1, tip: 'tahta' }, zCanta: { yok: 1 }, zKopru: { yok: 1 }, zBarikat: { tip: 'tahta', kes: [1.15, .4, 1.3] }, mDuvar: { tip: 'tahta', kes: [1, .1, 2.5] }, mPencere: { tip: 'tahta', kes: [1, .1, 2.5] }, mKapi: { yok: 1 }, mKanat: { yok: 1 }, mZemin: { yok: 1 }, mCati: { yok: 1 }, mCit: { tip: 'tahta', kes: [1, .08, 1.5] }, mYatak: { tip: 'tahta' }, mTezgah: { tip: 'tahta' }, mBahce: { tip: 'tahta', kes: [.92, .92, .4] }, mKule: { tip: 'tahta', kes: [1.1, 1.1, 5] }, mGaraj: { yok: 1 }, mFici: { tip: 'metal' }, aEnkaz: { tip: 'metal', kes: [.84, 2.1, 1.25] } });
Object.assign(ISIK, {
  orman: { gun: 0xbcd2ee, g: 2.7, yon: [-.62, 1, .5], gok: 0x7e93a6, yer: 0x3b4438, o: 2.55, su: 0, sis: 0x16202a, zemin: 0x8b9388, dis: 0x8f9682, poz: 1.32, gece: 1 },
  ormansafak: { gun: 0xffcf9c, g: 3.9, yon: [-.85, .8, .5], gok: 0x9fb2c2, yer: 0x5b5c48, o: 2.3, su: 0, sis: 0x6b7478, zemin: 0x8b8a7c, dis: 0x969479, poz: 1.34 },
  ormangun: { gun: 0xffe6c0, g: 4.4, yon: [-.6, 1, .55], gok: 0xb4c6d6, yer: 0x6d6a55, o: 2.9, su: 0, sis: 0x8a9698, zemin: 0x9c9a86, dis: 0x8f9276, poz: 1.22 }
});
Object.assign(GOK, {
  orman: { ust: 0x060b16, orta: 0x101c2c, ufuk: 0x2b3f50, sil: 0x070c0e, bulut: 0x34485a, golge: 0x0d1620, y: 1, ort: .5, orman: 1 },
  ormansafak: { ust: 0x55708f, orta: 0xaab0ae, ufuk: 0xffd2a2, sil: 0x2e3a35, bulut: 0xf2d8bc, golge: 0x74808a, y: 0, ort: .46, orman: 1 },
  ormangun: { ust: 0x4f7fb0, orta: 0x9fc0d8, ufuk: 0xe6e6d6, sil: 0x34463a, bulut: 0xffffff, golge: 0x98a6b2, y: 0, ort: .5, orman: 1 }
});
export const zar = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
let dk; const dokular = () => dk ??= { yaprak: Object.assign(dokuAc(ORMANDOKU.yaprak, true), { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }), zemin: { map: dokuAc(ORMANDOKU.zemin, true), normalMap: dokuAc(ORMANDOKU.zeminN) }, kabuk: dokuAc(ORMANDOKU.kabuk, true), kabukN: dokuAc(ORMANDOKU.kabukN) };

// --- geometri
class Ag { // köşe biriktirici: konum, normal, doku yeri, renk
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  nok(x, y, z, nx, ny, nz, u, v, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  /** kökten uca uzanan, ortası kırık dal kartı. a: yatay yön, e: kökteki eğim, sark: uçtaki düşüş */
  kart(x, y, z, a, e, L, G, [u0, u1], sark, k0, k1, ince) {
    const dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, S = ince ? [-1, 1] : [-1, 0, 1], I = []; for (const t of [0, 1]) for (const s of S) { const r = L * t * Math.cos(e), h = L * t * Math.sin(e) - sark * t * t - Math.abs(s) * G * .16, g = s * G / 2, nx = dx * .55 + sx * s * .35, nz = dz * .55 + sz * s * .35; I.push(this.nok(x + dx * r + sx * g, y + h, z + dz * r + sz * g, nx, .75, nz, u0 + (u1 - u0) * (s + 1) / 2, t * .985 + .005, t ? k1 : k0)); }
    const n = S.length; for (let j = 0; j < n - 1; j++) this.i.push(I[j], I[j + 1], I[n + j], I[j + 1], I[n + j + 1], I[n + j]);
  }
  boru(a, b, ra, rb, n, k, v0 = 0, v1 = 1) { const d = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(), u = new T.Vector3(1, 0, .02).cross(d).normalize(), w = d.clone().cross(u), K = this.p.length / 3; for (const [q, R, v] of [[a, ra, v0], [b, rb, v1]]) for (let i = 0; i <= n; i++) { const t = i / n * TAU, m = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); this.nok(q[0] + m.x * R, q[1] + m.y * R, q[2] + m.z * R, m.x, m.y, m.z, i / n, v, k); } for (let i = 0; i < n; i++) { const o = K + i, y = o + n + 1; this.i.push(o, o + 1, y, o + 1, y + 1, y); } }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const LADIN = [.004, .371], EGRELTI = [.379, .621], CALI = [.63, .996], G = {}, al = (k, f) => G[k] ??= f(), BOY = 9.2;
const camGovde = () => { const A = new Ag; A.boru([0, -.1, 0], [.03, .5, 0], .36, .23, 8, .8, 0, .25); A.boru([.03, .5, 0], [.05, 4.4, .03], .23, .15, 8, .95, .25, 2.2); A.boru([.05, 4.4, .03], [0, BOY, 0], .15, .02, 5, .9, 2.2, 4.6); const r = zar(9); for (let i = 0; i < 7; i++) { const a = r() * TAU, y = 1.1 + i * .32, l = .35 + r() * .5; A.boru([Math.sin(a) * .12, y, Math.cos(a) * .12], [Math.sin(a) * l, y + .02 - r() * .15, Math.cos(a) * l], .026, .006, 3, .6, 0, .4); } return A.geo(); };
const camTac = az => { const A = new Ag, r = zar(3), K = az ? 7 : 10; for (let k = 0; k < K; k++) { const f = k / (K - 1), y = 2.5 + (BOY - 3) * Math.pow(f, .92), L = (2.35 * (1 - f) ** .85 + .5) * (.9 + r() * .2), n = Math.round((az ? 5 : 7) - f * 3), o = r() * TAU; for (let i = 0; i < n; i++) A.kart(0, y + r() * .25, 0, o + i / n * TAU + (r() - .5) * .35, -.10 + f * .55 + (r() - .5) * .12, L * (.86 + r() * .28), L * .74, LADIN, L * .20, .42 + f * .2, .86 + f * .2, az || f > .3); } for (let i = 0; i < 3; i++) A.kart(0, BOY - .9, 0, i * 2.1, 1.25, 1.2, .6, LADIN, 0, .8, 1.05, 1); return A.geo(); };
const kuruAgac = () => { const A = new Ag, r = zar(21); A.boru([0, -.1, 0], [.12, 2.2, .05], .3, .19, 8, .85, 0, 1); A.boru([.12, 2.2, .05], [-.05, 4.6, .1], .19, .11, 6, .85, 1, 2.1); A.boru([-.05, 4.6, .1], [.25, 6.6, -.1], .11, .02, 5, .8, 2.1, 3); for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), y = 1.9 + i * .48, l = 1.7 - i * .1 + r() * .4, x = Math.sin(a), z = Math.cos(a), e = [x * l * .6, y + l * .35, z * l * .6], u = [x * l + (r() - .5) * .5, y + l * .75, z * l + (r() - .5) * .5]; A.boru([x * .08, y, z * .08], e, .07, .045, 4, .8, 0, .5); A.boru(e, u, .045, .008, 3, .8, .5, 1); const b = a + .9; A.boru(e, [e[0] + Math.sin(b) * .6, e[1] + .35, e[2] + Math.cos(b) * .6], .03, .006, 3, .75, 0, .4); } return A.geo(); };
const caliGeo = az => { const A = new Ag, r = zar(5), n = az ? 6 : 10; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .5; A.kart(Math.sin(a) * .08, 0, Math.cos(a) * .08, a, .62 + r() * .55, 1.05 + r() * .25, 1.15, CALI, .12, .5, 1, 1); } for (let i = 0; i < 3; i++) A.kart(0, .1, 0, i * 2.1, 1.35, 1.05, 1.1, CALI, 0, .55, 1.1, 1); return A.geo(); };
const egreltiGeo = az => { const A = new Ag, r = zar(8), n = az ? 6 : 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .5; A.kart(0, .02, 0, a, .75 + r() * .35, .95 + r() * .3, .42, EGRELTI, .5, .55, 1, az); } return A.geo(); };

// --- malzeme: rüzgâr ve oyuncunun çevresini açan noktalı saydamlık
const BAY = 'float bay2(vec2 p){return fract(dot(floor(p),vec2(.754877,.569840)));}';
/** r0..r1 metre: ekranda oyuncuya bu kadar yakın parçalar (y metreden yüksekse) silinir. Gölgesi kalır. */
function acik(m, y, r0, r1, esnek, ad) {
  m.onBeforeCompile = s => {
    s.uniforms.uOyE = KES.uOyE; s.uniforms.uRz = ruzgar; Object.assign(s.uniforms, KAR, { uDk: { value: doku('detay').map } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uRz;varying float vYk;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec3 q=instanceMatrix[3].xyz;float f=position.y*position.y*${esnek.toFixed(4)};transformed.x+=sin(uRz*1.1+q.x*.5+q.z*.4+position.y*.35)*f;transformed.z+=cos(uRz*.9+q.z*.6)*f*.6;vYk=(instanceMatrix*vec4(transformed,1.)).y;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vYk;uniform vec3 uOyE;uniform sampler2D uDk;${KARG}${BAY}`).replace('#include <roughnessmap_fragment>', `if(uKar>.01){float g=texture2D(uDk,vMapUv*vec2(${ad === 'govde' ? '1.3,.7' : '2.1,1.3'})+vYk*.21).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.76,.85),uKar*${ad === 'govde' ? 'smoothstep(.52,.62,g)*.7' : 'smoothstep(.34,.56,g)*.86'});}\n#include <roughnessmap_fragment>`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{float d=length((gl_FragCoord.xy-uOyE.xy)/uOyE.z)*2.5;if(vYk>${y.toFixed(2)}&&smoothstep(${r0.toFixed(1)},${r1.toFixed(1)},d)<=bay2(gl_FragCoord.xy)*.98+.005)discard;}`);
    if (m.side === T.DoubleSide) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;');
  }; m.customProgramCacheKey = () => 'orman' + ad; return m;
}
const yaprakMal = (y, r0, r1, e, ad) => acik(new T.MeshStandardMaterial({ map: dokular().yaprak, alphaTest: .42, side: T.DoubleSide, vertexColors: true, roughness: .9 }), y, r0, r1, e, ad);

/** dilimlere ayrılmış örnekler: kamera görmediği dilimi çizmez */
function ek(h, g, m, L, golge, dilim = 16) {
  const D = new Map, O = new T.Object3D(), C = new T.Color(); const sira = golge ? (h.d + 34) / 3 : 1e3; for (const q of L) { const k = Math.floor(q.x / dilim) * 8 + (golge ? clamp(Math.floor((q.z + h.d / 2 + 17) / sira), 0, 2) : 0); (D.get(k) ?? D.set(k, []).get(k)).push(q); }
  for (const [k, Q] of D) { const I = new T.InstancedMesh(g, m, Q.length); Q.forEach((q, i) => { O.position.set(q.x, q.y || 0, q.z); O.rotation.set(q.e || 0, q.a, q.f || 0); O.scale.set(q.s, q.s * (q.b || 1), q.s); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, C.set(q.c ?? 0xffffff)); }); I.castShadow = golge; I.receiveShadow = true; I.computeBoundingSphere(); h.g.add(I); h.cop.push(I); (h.dilim ??= []).push([(Math.floor(k / 8) + .5) * dilim, I]); } h.cop.push(m);
}
/** noktanın kırık çizgiye uzaklığı */
export const cizgiUz = (L, x, z) => { let en = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); en = Math.min(en, uz(x, z, ax + dx * t, az + dz * t)); } return en; };
/** köşeleri yumuşatılmış patika */
export const yumusat = L => { for (let k = 0; k < 3; k++) { const Y = [L[0]]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; Y.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } Y.push(L[L.length - 1]); L = Y; } return L; };

/** B: {w, d, isik, tohum, yol, dal, acik:[[x,z,r]], cali:[[x,z,r]], su:[x,z,w,d], sik} */
export class Orman extends Harita {
  constructor(B, kal) { super(B.w, B.d, B.isik, kal); this.B = B; this.toprak = B.isik === 'orman' ? 0x777d70 : B.temiz ? 0x7f8262 : 0x85806a; this.zemDoku = dokular().zemin; this.r = zar(B.tohum); this.yollar = [B.yol, ...B.dal || []].filter(Boolean).map(yumusat); this.cali = []; this.ara = []; this.agac = []; this.sisK = B.isik === 'orman' ? [0x111a22, 20, 58] : [0x7d8584, 24, 78]; this.evler = []; }
  yolUz(x, z) { return Math.min(...this.yollar.map(L => cizgiUz(L, x, z)), 99); }
  acikta(x, z, p = 0) { return (this.B.acik || []).some(([X, Z, R]) => uz(x, z, X, Z) < R + p); }
  suda(x, z, p = 0) { const s = this.B.su; return s && Math.abs(x - s[0]) < s[2] / 2 + p && Math.abs(z - s[1]) < s[3] / 2 + p; }
  /** aranabilir yer */
  arama(tur, ad, x, z, a = 0, o = {}) { const e = ad ? this.esya(ad, x, z, a, o) : null; this.ara.push({ x, z, tur, e, no: this.ara.length }); return e; }
  /** ahşap kulübe: 2 metrelik parçalar. kapi: kenar harfi */
  kulube(x, z, w, d, kapi = 'g', y = 0) {
    const W2 = w / 2, D2 = d / 2, renk = 0xb9b3a4; for (let i = 0; i < w / 2; i++) for (const [s, k] of [[1, 'g'], [-1, 'k']]) this.parca(k === kapi && i === (w / 4 | 0) ? 'mKapi' : i % 2 ? 'mPencere' : 'mDuvar', x - W2 + 1 + i * 2, z + s * D2, s > 0 ? 0 : PI, renk); for (let i = 0; i < d / 2; i++) for (const [s, k] of [[1, 'd'], [-1, 'b']]) this.parca(k === kapi && i === (d / 4 | 0) ? 'mKapi' : i % 2 ? 'mPencere' : 'mDuvar', x + s * W2, z - D2 + 1 + i * 2, s * PI / 2, renk);
    for (let i = 0; i < w / 2; i++) for (let j = 0; j < d / 2; j++) this.esya('mZemin', x - W2 + 1 + i * 2, z - D2 + 1 + j * 2, 0, { renk, carp: false }); this.cati(x, z, w, d);
  }
  /** duvar parçası; kapı boşluğunun iki yanı çarpışır */
  parca(ad, x, z, a, renk) { const k = this.esya(ad, x, z, a, { renk }); if (ad === 'mKapi') k.y2 = [-1, 1].map(s => this.f.ekle(x + Math.cos(a) * s * .87, z - Math.sin(a) * s * .87, .13, .1, 2.5, { a, tip: 'tahta', siperYok: 1 })); return k; }
  /** içine girilince saydamlaşan çatı */
  cati(x, z, w, d, renk = 0xffffff) {
    const u = { value: 0 }, m = kesik(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), .5, u), g = esyaGeo('mCati'), nx = Math.round(w / 2), nz = Math.round(d / 2), I = new T.InstancedMesh(g, m, nx * nz), O = new T.Object3D(), C = new T.Color(renk); const e = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { e.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb;'); }; const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => ck() + 'cati';
    for (let i = 0, k = 0; i < nx; i++) for (let j = 0; j < nz; j++, k++) { O.position.set(x - w / 2 + 1 + i * 2, 2.5, z - d / 2 + 1 + j * 2); O.updateMatrix(); I.setMatrixAt(k, O.matrix); I.setColorAt(k, C); } I.castShadow = I.receiveShadow = true; this.g.add(I); this.cop.push(I, m); const B = { x, z, W: w / 2, D: d / 2, u, h: 2.5, I }; this.binalar.push(B); return B;
  }
  /** kamp ateşi: ışığı ve sesi vardır */
  ates(x, z, g = 26) { this.esya('zAtes', x, z, this.r() * TAU); this.lambalar.push({ x, y: .75, z, renk: 0xff8a3c, g }); (this.atesler ??= []).push([x, z]); }
  /** orman dokusu: bitir() içinde çağrılır */
  orman() {
    const B = this.B, q = this.kal, r = this.r, Wx = this.w / 2, D = this.d / 2, az = q.dusuk ? 1 : 0, ag = q.parla ? 0 : 1, F = this.f, kis = B.kis, gece = !!this.I.gece, dis = 15, agac = [], dolu = (x, z, p) => F.e.some(b => uz(x, z, b.x, b.z) < b.r + p) || this.ara.some(a => uz(x, z, a.x, a.z) < p + .8);
    const hucre = (az ? 4 : 3.5) * (B.seyrek || 1); // ağaç: titretilmiş ızgara, patika ve açıklık boş kalır. Çarpışan ağaçlar her kalitede aynı
    const Rr = zar(B.tohum * 7 + 1), Hh = 3.5 * (B.seyrek || 1); for (let x = -Wx; x < Wx; x += Hh) for (let z = -D; z < D; z += Hh) { const X = x + Hh * (.12 + Rr() * .76), Z = z + Hh * (.12 + Rr() * .76), s = Rr(), t = Rr(), u = Rr(); if (u < .06 || Math.abs(X) > Wx - .4 || Math.abs(Z) > D - .4 || this.yolUz(X, Z) < (B.yolG || 1.15) + .95 + s * .8 || this.acikta(X, Z, .5) || this.suda(X, Z, 1) || dolu(X, Z, 1)) continue; agac.push([X, Z, .78 + s * .5, t]); }
    for (const [X, Z, s] of agac) { this.f.ekle(X, Z, .25 * s, .25 * s, 7, { tip: 'tahta', siperYok: 1, agac: 1 }); this.ao.push([X, Z, .22 * s, .22 * s, 0, .75]); } this.agac = agac;
    for (let x = -Wx - dis; x < Wx + dis; x += hucre) for (let z = -D - dis; z < D + dis; z += hucre) { const X = x + r() * hucre, Z = z + r() * hucre, s = r(), t = r(); if (Math.abs(X) < Wx + .6 && Math.abs(Z) < D + .6 || this.yolUz(X, Z) < 2.4) continue; agac.push([X, Z, .85 + s * .55, t * .9 + .1]); }
    const cam = [], kuru = [], y1 = new T.Color(gece ? 0x9fb39a : 0xb9bf92), y2 = new T.Color(gece ? 0x7d9688 : 0x8fa677); for (const [x, z, s, t] of agac) { const o = { x, z, s, a: r() * TAU, b: .9 + r() * .25, e: (r() - .5) * .05, f: (r() - .5) * .05 }; if (t < .1) { o.c = 0xb3aaa0; kuru.push(o); } else { o.c = y1.clone().lerp(y2, r()).multiplyScalar(.8 + r() * .4); cam.push(o); } }
    const govM = acik(new T.MeshStandardMaterial({ map: dokular().kabuk, ...!az && { normalMap: dokular().kabukN }, vertexColors: true, roughness: 1 }), 2.1, 6.5, 9.5, .00025, 'govde'); const govC = cam.map(o => ({ ...o, c: 0xb8a898 })); ek(this, al('govde', camGovde), govM, govC, true); if (kuru.length) ek(this, al('kuru', kuruAgac), govM, kuru, true); ek(this, al('tac' + ag, () => camTac(ag)), yaprakMal(.2, 7.5, 12.5, .00035, 'tac'), cam, true);
    // çalı: içine eğilen oyuncu saklanır
    const yerler = [...(B.cali || [])]; { const Y = this.yollar[0], Zr = zar(B.tohum * 3 + 5); let bir = 0, yan = 1; for (let i = 1; Y && i < Y.length; i++) { bir += uz(...Y[i], ...Y[i - 1]); if (bir < 8.5) continue; bir = 0; yan = -yan; const dx = Y[i][0] - Y[i - 1][0], dz = Y[i][1] - Y[i - 1][1], l = Math.hypot(dx, dz) || 1, u = 2.7 + Zr() * 1.3, x = Y[i][0] - dz / l * yan * u, z = Y[i][1] + dx / l * yan * u; if (Math.abs(x) < Wx - 2 && Math.abs(z) < D - 2 && !this.acikta(x, z, -1) && !this.suda(x, z, 1.4)) yerler.push([x, z, 1.25]); } }
    const caliL = [], egL = [], otL = []; for (const [x, z, R = 1.3] of yerler) { this.cali.push({ x, z, r: R }); for (let k = 0, n = Math.round(R * 5); k < n; k++) { const a = k * 2.4, d = R * .82 * Math.sqrt((k + .3) / n), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (F.e.some(b => uz(X, Z, b.x, b.z) < .35)) continue; caliL.push({ x: X, z: Z, s: .95 + r() * .3, b: 1 + r() * .2, a: r() * TAU, c: y1.clone().lerp(y2, r()).multiplyScalar(.75 + r() * .35) }); } }
    for (let k = 0; k < (az ? 60 : 130); k++) { const x = (r() * 2 - 1) * (Wx + 12), z = (r() * 2 - 1) * (D + 12); if (this.yolUz(x, z) < 1.8 || this.acikta(x, z) || this.suda(x, z, .8)) continue; if (Math.abs(x) > Wx || Math.abs(z) > D) caliL.push({ x, z, s: 1 + r() * .7, a: r() * TAU, c: y1.clone().multiplyScalar(.7 + r() * .3) }); }
    for (const [x, z] of agac) { if (!kis && r() < (az ? .25 : .55)) for (let k = 0, n = 1 + r() * 3 | 0; k < n; k++) { const a = r() * TAU, d = .5 + r() * .8, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (this.yolUz(X, Z) > 1.1) egL.push({ x: X, z: Z, s: .5 + r() * .5, a: r() * TAU, c: y1.clone().lerp(y2, r()).multiplyScalar(.75 + r() * .4) }); } }
    ek(this, al('cali' + ag, () => caliGeo(ag)), yaprakMal(.5, .7, 1.7, .012, 'cali'), caliL, !az); ek(this, al('egrelti' + ag, () => egreltiGeo(ag)), yaprakMal(9, 0, .1, .03, 'egrelti'), egL, false);
    for (let k = 0, n = (az ? 340 : ag ? 520 : 900) * this.w * this.d / 4600; k < n * (kis ? .3 : 1); k++) { const x = (r() * 2 - 1) * (Wx + 6), z = (r() * 2 - 1) * (D + 6), u = this.yolUz(x, z); if (u < 1.2 && r() < .85 || this.suda(x, z, .3) || this.icinde(x, z, .2)) continue; const p = 1 + r() * 4 | 0; for (let j = 0; j < p; j++) otL.push({ x: x + (r() - .5) * .9, z: z + (r() - .5) * .9, s: .2 + r() * .32, b: .8 + r() * .5, a: r() * TAU, c: new T.Color(gece ? 0x55624a : 0x77743f).lerp(new T.Color(gece ? 0x6d6f52 : 0xa39a5c), r()) }); }
    if (kis) for (const o of otL) o.c = new T.Color(gece ? 0x8a8a78 : 0xb0a47c); ek(this, al('ot' + az, () => otGeo([9, 6][az])), otMal(.10), otL, false); this.patika(); if (B.su) this.suKur(); if (!B.temiz) this.sisKur(az);
  }
  /** çiğnenmiş toprak: kenarı yumuşak, girintili çıkıntılı şerit */
  patika() {
    const p = [], n = [], c = [], u = [], ix = [], r = zar(77); for (const L of this.yollar) { const G = this.B.yolG || 1.15; let s = 0; L.forEach(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = uz(...a, ...b) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; s += i ? uz(x, z, ...L[i - 1]) : 0; const w1 = G * (.8 + r() * .35), w2 = G * (.8 + r() * .35), k = p.length / 3; for (const [t, al] of [[-w1 * 1.75, 0], [-w1 * .8, .8], [0, .95], [w2 * .8, .8], [w2 * 1.75, 0]]) { p.push(x + nx * t, .012, z + nz * t); n.push(0, 1, 0); c.push(1, 1, 1, al); u.push((x + nx * t) * .34, (z + nz * t) * .34); } if (i) for (let j = 0; j < 4; j++) { const o = k - 5 + j, y = k + j; ix.push(o, o + 1, y, o + 1, y + 1, y); } }); }
    if (!ix.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const cak = doku('cakil'), m = new T.MeshStandardMaterial({ map: cak.map, normalMap: cak.normalMap, color: this.isikAd === 'orman' ? 0x968a78 : 0xb09a7c, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), o = new T.Mesh(g, m); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m);
  }
  /** bataklık suyu: durgun, koyu, gökyüzünü yansıtır */
  suKur() { const [x, z, w, d] = this.B.su, g = new T.PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 1.5)).rotateX(-PI / 2), P = g.attributes.position, c = new Float32Array(P.count * 4), r = zar(5); for (let i = 0; i < P.count; i++) { const X = P.getX(i), k = Math.abs(X) > w / 2 - .1; if (k) P.setX(i, X + Math.sign(X) * (r() * 1.1 - .1)); c.set([1, 1, 1, k ? 0 : 1], i * 4); } g.setAttribute('color', new T.BufferAttribute(c, 4)); const m = new T.MeshStandardMaterial({ color: this.isikAd === 'orman' ? 0x16262a : 0x3a4a44, vertexColors: true, transparent: true, depthWrite: false, roughness: .06, metalness: .35, normalMap: dokular().zemin.normalMap, normalScale: new T.Vector2(.3, .3), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), o = new T.Mesh(g, m); o.position.set(x, .02, z); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m); this.suM = m; }
  sisKur(az) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = zar(12); for (let i = 0; i < 26; i++) { const x = 64 + (r() - .5) * 56, y = 64 + (r() - .5) * 40, R = 18 + r() * 24, G2 = g.createRadialGradient(x, y, 0, x, y, R); G2.addColorStop(0, 'rgba(255,255,255,.10)'); G2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G2; g.fillRect(0, 0, 128, 128); } const t = new T.CanvasTexture(c), m = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: this.isikAd === 'orman' ? .3 : .2, color: this.isikAd === 'orman' ? 0x7f95a4 : 0xb9b4a4, fog: false }); this.duman = Array.from({ length: Math.round((az ? 8 : 18) * this.w / 110) }, () => { const s = new T.Sprite(m); s.position.set((this.r() - .5) * this.w, 1.1, (this.r() - .5) * this.d); s.scale.set(11 + this.r() * 8, 5 + this.r() * 3, 1); s.renderOrder = 3; this.g.add(s); return s; }); this.cop.push(t, m); }
  /** çalının içindeki oyuncu */
  calida(x, z) { return this.cali.some(c => uz(x, z, c.x, c.z) < c.r); }
  guncel(dt, x, z, fp, ...a) { super.guncel(dt, x, z, fp, ...a); for (const [X, I] of this.dilim || []) I.visible = !fp || Math.abs(X - x) < 72; for (const s of this.duman || []) { s.position.x += dt * .22; if (s.position.x > this.w / 2 + 8) s.position.x = -this.w / 2 - 8; } if (this.suM) this.suM.normalMap && (this.suM.normalScale.x = .12 + .03 * Math.sin(W.t * .7)); }
}
