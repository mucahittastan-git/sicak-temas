// Derinliği olan izler: duvardan kopan parçalar ve bomba oyuğu.
// Yüzey düz kalır; gölgelendirici bakış ışınını derinlik dokusunda yürütüp oyuğun içini gösterir. İz türü başına tek çizim.
import * as T from 'three';
import { TAU, PI, clamp, rnd } from './cekirdek.js';

/** atlastaki yer [u, v, boy]: ilk 8 küçük (1/4), son 2 büyük (1/2) */
const YER = [...Array.from({ length: 8 }, (_, i) => [i % 4 / 4, (i >> 2) / 4, .25]), [0, .5, .5], [.5, .5, .5]];
/** hücre: atlas sırası (birden çoksa rastgele), der: derinlik / boy, ic: kopan yerin rengi, dis: kenar ve toz rengi, par: pürüz */
export const YUZEY = {
  beton: { k: [0, 1, 2], der: .15, ic: [.34, .315, .28], dis: [.50, .47, .43] },
  siva: { k: [3], der: .11, ic: [.29, .26, .23], dis: [.46, .43, .39] }, // patlamanın söktüğü geniş parça
  metal: { k: [4], der: .22, ic: [.05, .05, .055], dis: [.62, .62, .64] },
  tahta: { k: [5], der: .18, ic: [.52, .34, .18], dis: [.62, .44, .26] },
  cuval: { k: [6], der: .2, ic: [.16, .12, .08], dis: [.52, .43, .30] },
  buz: { k: [7], der: .12, ic: [.52, .60, .68], dis: [.80, .86, .92] },
  toprak: { k: [8], der: .15, ic: [.105, .078, .055], dis: [.21, .16, .115] },
  kum: { k: [8], der: .15, ic: [.29, .21, .135], dis: [.50, .38, .255] },
  kar: { k: [8], der: .15, ic: [.15, .13, .12], dis: [.66, .70, .77] },
  doseme: { k: [9], der: .12, ic: [.062, .054, .047], dis: [.165, .15, .135] }
};
const hz = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = hz(i, j), b = hz(i + 1, j), c = hz(i, j + 1), d = hz(i + 1, j + 1); return a + (b - a) * f + (c - a + (a - b - c + d) * f) * g; };
export const fb = (x, y) => nz(x, y) * .55 + nz(x * 2.1 + 7, y * 2.1 + 3) * .29 + nz(x * 4.3 + 1, y * 4.3 + 9) * .16;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** kırık yüzeyi: düz parçalar. [parçanın eğimli yüksekliği, kenara uzaklık, parça numarası] */
const V = [0, 0, 0]; function kirik(x, y) { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, X = 0, Y = 0, n = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = i + p + hz(i + p, j + q) * .9, cy = j + q + hz(i + p + 57, j + q + 13) * .9, d = Math.hypot(cx - x, cy - y); if (d < a) { b = a; a = d; X = x - cx; Y = y - cy; n = hz(i + p + 91, j + q + 29); } else if (d < b) b = d; } V[0] = n + X * (n - .5) * 1.4 + Y * (hz(n * 999, 5) - .5) * 1.4; V[1] = b - a; V[2] = n; return V; }
/** çatlaklar: merkezden dışa giden kırık çizgiler; 1 çizginin üstü */
const catlak = (x, y, r, t, n, kal, uc) => { const a = Math.atan2(y, x); let en = 0; for (let k = 0; k < n; k++) { const h = (k + hz(k, t) * .7) / n * TAU, L = uc * (.55 + .45 * hz(k, t + 5)); if (r > L) continue; let d = a - h - (nz(r * 7 + k * 9, t) - .5) * .75 * r; d -= Math.round(d / TAU) * TAU; const g = kal * (1 - r / L) + .002; en = Math.max(en, 1 - sm(g * .5, g + .008, Math.abs(d) * r)); } return en; };
/** her hücre [derinlik (eksi: kabarık), saydamlık, parlaklık, renk 0 dış 1 iç] verir */
const O = [0, 0, 0, 0], ver = (a, b, c, d) => { O[0] = a; O[1] = b; O[2] = c; O[3] = d; return O; };
const yon = (x, y, r, k, t) => fb(x / (r + 1e-5) * k + t, y / (r + 1e-5) * k + t * 1.7);
const beton = t => (x, y) => {
  const r = Math.hypot(x, y), w = r / (.50 * (.52 + .95 * yon(x, y, r, 1.7, t))), f = kirik(x * 5 + t, y * 5 - t), k = 1 - sm(.0, 1, r / .2), c = catlak(x, y, r, t, 6, .018, .95);
  const d = w < 1 ? sm(1, .86, w) * (.26 + .30 * f[0]) + k * .55 : c * .3, toz = Math.max(0, 1 - r) ** 1.5 * (.25 + .4 * fb(x * 6 + t, y * 6));
  return ver(d, Math.max(sm(1.03, .97, w), c * .85, toz * .7), w < 1 ? (.80 + .45 * fb(x * 14, y * 14 + t)) * (1 - .72 * k) * (1 - .25 * sm(.8, 1, w)) : c > .3 ? .28 : 1, w < 1 ? 1 : 0);
};
const siva = (x, y) => {
  const t = 41, r = Math.hypot(x, y), w = r / (.64 * (.50 + 1 * yon(x, y, r, 2.4, t))), w2 = r / (.36 * (.5 + 1 * yon(x, y, r, 2.1, t + 9))), f = kirik(x * 6 + 3, y * 6), c = catlak(x, y, r, t, 11, .014, 1), d = w < 1 ? sm(1, .95, w) * (.22 + .16 * f[0]) + (w2 < 1 ? sm(1, .84, w2) * (.28 + .3 * f[0]) : 0) : c * .3;
  return ver(d, Math.max(sm(1.02, .985, w), c * .9), w < 1 ? (.72 + .5 * fb(x * 16, y * 16)) * (1 - .35 * (1 - sm(0, .5, r))) * (1 - .3 * sm(.88, 1, w)) : .25, w < 1 ? 1 : 0);
};
const metal = (x, y) => { const t = 12, r = Math.hypot(x, y), R = .27 * (.8 + .4 * yon(x, y, r, 1.5, t)), i = sm(R, R * .8, r), k = Math.exp(-(((r - R * 1.35) / .09) ** 2)), s = sm(.72, .5, r + .25 * (fb(x * 6, y * 6) - .5)); return ver(i - k * .35 * (.6 + .8 * yon(x, y, r, 3, t)), Math.max(i, s * .92), i > .4 ? 1 : .55 + .75 * k + .3 * fb(x * 30, y * 5), i > .4 ? 1 : 0); };
const tahta = (x, y) => { const u = x * 9, L = .28 + .55 * nz(Math.floor(u) * 3.7, 2) * (1 - Math.abs(x) * 1.1), w = Math.max(Math.abs(y) / Math.max(.04, L), Math.abs(x) / .5), r = Math.hypot(x, y * .8), k = 1 - sm(0, 1, r / .2), l = nz(x * 26, y * 2.2); return ver(w < 1 ? sm(1, .8, w) * (.2 + .4 * l) + k * .6 : 0, sm(1.04, .95, w), (.65 + .7 * l) * (1 - .8 * k), 1); };
const cuval = (x, y) => { const r = Math.hypot(x, y), R = .26 * (.7 + .6 * yon(x, y, r, 2.6, 4)), i = sm(R * 1.1, R * .8, r), s = sm(.62, .3, r + .3 * (nz(Math.atan2(y, x) * 5 + 20, r * 3) - .5)); return ver(i * .8, Math.max(i, s * .8), i > .4 ? .7 : .8 + .4 * nz(x * 22, y * 22), i > .4 ? 1 : 0); };
const buz = (x, y) => { const t = 23, r = Math.hypot(x, y), k = 1 - sm(0, 1, r / .24), c = catlak(x, y, r, t, 9, .02, 1); return ver(k * .8 + c * .3, Math.max(sm(.3, .2, r), c * .8, .35 * (1 - sm(.2, .8, r))), c > .3 ? 1.25 : .8, k); };
/** toprak ve kar: kürek ağzı gibi oyuk, dışarı savrulmuş kabarık kenar */
const toprak = (x, y) => {
  const t = 71, r = Math.hypot(x, y), R = .46 * (.80 + .4 * yon(x, y, r, 1.6, t)), w = r / R, f = fb(x * 9 + t, y * 9), p = nz(x * 24, y * 24), kab = Math.exp(-(((w - 1.2) / .26) ** 2)) * (.22 + .5 * f), is = nz(Math.atan2(y, x) * 5 + 30, r * 1.5 + 3) * .6 + nz(Math.atan2(y, x) * 14 + 60, r * 4) * .4;
  const d = w < 1.08 ? Math.pow(Math.max(0, 1 - (w / 1.08) ** 2), .78) * (.82 + .16 * f) + .05 * p * w : 0, uc = sm(1, .55, r + (is - .5) * .62);
  return ver(d - kab * .5 - (w > 1 ? .1 * p * uc : 0), w < 1.25 ? 1 : uc * (.55 + .45 * sm(.3, .6, p + uc * .4)), (.62 + .55 * f + .28 * p) * (w < 1 ? .62 + .38 * w * w : 1), sm(1.5, .95, w + (f - .5) * .5));
};
/** beton zemin: kırılıp kalkmış plakalar, dışa giden çatlaklar */
const doseme = (x, y) => {
  const t = 53, r = Math.hypot(x, y), R = .40 * (.72 + .55 * yon(x, y, r, 2, t)), w = r / R, f = [...kirik(x * 5.5 + t, y * 5.5)], dis = r / (.70 * (.66 + .6 * yon(x, y, r, 1.8, t + 4))) + (f[2] - .5) * .42, /* kırık sınırı plakaların kenarını izler */ c = catlak(x, y, r, t, 13, .02, 1), n = fb(x * 12, y * 12);
  const pl = w >= 1 && dis < 1, ara = pl ? sm(.10, .03, f[1]) : 0, h0 = f[0], cuk = w < 1 ? Math.pow(1 - w * w, .7) * .8 + .12 * kirik(x * 13, y * 13)[0] + .1 : 0; const d = w < 1 ? cuk : pl ? ara * .28 - (h0 - .35) * .5 * (1 - sm(.6, 1, dis)) : c * .4;
  return ver(d, w < 1 ? 1 : Math.max(pl ? 1 : 0, c * .9, .55 * sm(1, .5, r) * n), w < 1 ? (.55 + .7 * n) * (.45 + .55 * w) : pl ? (.75 + .4 * n) * (1 - .75 * ara) : c > .3 ? .22 : .7, w < 1 ? 1 : pl ? .25 : 0);
};
const HUCRE = [beton(3), beton(17), beton(29), siva, metal, tahta, cuval, buz, toprak, doseme], DER = [.15, .15, .15, .11, .22, .18, .2, .12, .15, .12];
/** N kenarlı iki doku: A normal xy, derinlik, saydamlık; B parlaklık ve renk karışımı */
function pisir(N) {
  const A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 2);
  HUCRE.forEach((f, k) => {
    const [u, v, s] = YER[k], n = N * s, x0 = N * u, y0 = N * v, H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, o = f(x * 1.03, y * 1.03), e = (y0 + j) * N + x0 + i, k = Math.max(Math.abs(x), Math.abs(y)); H[j * n + i] = o[0]; A[e * 4 + 2] = clamp(o[0], 0, 1) * 255; A[e * 4 + 3] = clamp(o[1], 0, 1) * sm(1, .93, k) * 255; B[e * 2] = clamp(o[2] / 1.6, 0, 1) * 255; B[e * 2 + 1] = clamp(o[3], 0, 1) * 255; }
    const g = DER[k] * n * .5; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (p, q) => H[clamp(q, 0, n - 1) * n + clamp(p, 0, n - 1)], X = (a(i + 1, j) - a(i - 1, j)) * g, Y = (a(i, j + 1) - a(i, j - 1)) * g, l = Math.hypot(X, Y, 1), e = ((y0 + j) * N + x0 + i) * 4; A[e] = (X / l * .5 + .5) * 255; A[e + 1] = (Y / l * .5 + .5) * 255; }
  });
  return [[A, T.RGBAFormat], [B, T.RGFormat]].map(([d, f]) => { const t = new T.DataTexture(d, N, N, f); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; });
}
function malzeme(adim, N) {
  const [a, b] = pisir(N), m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  m.onBeforeCompile = s => {
    s.uniforms.tA = { value: a }; s.uniforms.tB = { value: b };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iY;attribute vec4 iC;attribute vec4 iD;varying vec2 vQ;varying vec4 vY,vC,vD;varying vec3 vB,vEx,vEy,vEz;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{mat3 M=mat3(modelMatrix)*mat3(instanceMatrix);vec3 X=normalize(M[0]),Y=normalize(M[1]),Z=normalize(M[2]),w=cameraPosition-(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vB=vec3(dot(w,X),dot(w,Z),dot(w,Y));mat3 V=mat3(viewMatrix);vEx=V*X;vEy=V*Z;vEz=V*Y;vQ=position.xz+.5;vY=iY;vC=iC;vD=iD;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,tB;varying vec2 vQ;varying vec4 vY,vC,vD;varying vec3 vB,vEx,vEy,vEz;vec4 oA;')
      .replace('#include <map_fragment>', `{vec3 b=normalize(vB);vec2 q=vQ,dx=dFdx(vQ)*vY.z,dy=dFdy(vQ)*vY.z,g=-b.xy/max(b.z,.22)*vY.w/${adim}.;float d=0.,o=0.,h=textureGrad(tA,vY.xy+clamp(q,.004,.996)*vY.z,dx,dy).b,e=h;
for(int i=0;i<${adim};i++){if(d>=h)break;o=d;e=h;d+=1./${adim}.;q+=g;h=textureGrad(tA,vY.xy+clamp(q,.004,.996)*vY.z,dx,dy).b;}
if(d>0.){float u=e-o,v=d-h;q-=g*clamp(v/max(u+v,1e-4),0.,1.);}
vec2 p=vY.xy+clamp(q,.004,.996)*vY.z;oA=textureGrad(tA,p,dx,dy);vec2 r=textureGrad(tB,p,dx,dy).rg;diffuseColor=vec4(mix(vC.rgb,vD.rgb,r.g)*r.r*1.6*(1.-.45*oA.b),oA.a*vC.a);if(diffuseColor.a<.01)discard;}`)
      .replace('#include <normal_fragment_maps>', '{vec2 n=oA.xy*2.-1.;normal=normalize(n.x*vEx+n.y*vEy+sqrt(max(.04,1.-dot(n,n)))*vEz);}');
  }; m.customProgramCacheKey = () => 'oyuk' + adim; return m;
}
class Havuz { // halka biçiminde: dolunca en eskinin yeri kullanılır
  constructor(sahne, geo, mal, n, sira) {
    const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, geo.attributes[a]); this.n = n; this.i = -1; this.say = 0; this.K = [];
    for (const k of ['iY', 'iC', 'iD']) g.setAttribute(k, this[k] = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); this.m = new T.InstancedMesh(g, mal, n); this.m.frustumCulled = false; this.m.receiveShadow = true; this.m.renderOrder = sira; this.m.count = 0; sahne.add(this.m); this.O = new T.Object3D(); this.q = new T.Quaternion(); this.U = new T.Vector3(0, 1, 0); this.N = new T.Vector3();
  }
  koy(Y, x, y, z, boy, R, aci, a = 1, i = this.i = (this.i + 1) % this.n) {
    const O = this.O, k = Y.k[Y.k.length * Math.random() | 0]; if (R) { this.N.set(R.nx, R.ny, R.nz); O.quaternion.setFromUnitVectors(this.U, this.N).multiply(this.q.setFromAxisAngle(this.U, aci)); O.position.set(x + R.nx * .012, y + R.ny * .012, z + R.nz * .012); } else { O.quaternion.setFromAxisAngle(this.U, aci); O.position.set(x, .013 + i % 8 * .0006, z); }
    O.scale.set(boy, boy, boy); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); this.iY.setXYZW(i, ...YER[k], Y.der); this.iC.setXYZW(i, ...Y.dis, a); this.iD.setXYZW(i, ...Y.ic, 0); this.K[i] = { x, y, z, boy, e: R?.e, Y, aci, s: 0 }; this.m.count = this.say = Math.max(this.say, i + 1); this.kir = 1; return i;
  }
  /** izi görünmez yapar, yeri sırası gelince yine kullanılır */
  sil(i) { this.iC.array[i * 4 + 3] = 0; this.m.instanceMatrix.array.fill(0, i * 16, i * 16 + 15); this.K[i] = null; this.kir = 1; }
  guncel() { if (this.kir) { this.kir = 0; for (const a of [this.m.instanceMatrix, this.iY, this.iC, this.iD]) a.needsUpdate = true; } this.m.visible = this.say > 0; }
  temizle() { this.i = -1; this.say = this.m.count = 0; this.K.length = 0; }
}
/** oyuğun ağı: ortası düz (derinliği gölgelendirici verir), kenarı gerçekten kabarık, dışı yere iner */
function oyukGeo() {
  const S = 28, R = [0, .235, .28, .33, .40, .5], Y = [0, 0, .030, .034, .012, 0], p = [0, 0, 0], ix = []; for (let j = 1; j < R.length; j++) for (let i = 0; i < S; i++) { const a = i / S * TAU, d = .55 + .9 * nz(Math.cos(a) * 2.4 + 9, Math.sin(a) * 2.4 + 4); p.push(Math.cos(a) * R[j], Y[j] * d, Math.sin(a) * R[j]); }
  for (let i = 0; i < S; i++) { const k = (i + 1) % S; ix.push(0, 1 + k, 1 + i); for (let j = 1; j < R.length - 1; j++) { const a = 1 + (j - 1) * S, b = a + S; ix.push(a + i, a + k, b + i, a + k, b + k, b + i); } }
  const g = new T.BufferGeometry(), n = p.length / 3; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export class Izler {
  constructor(sahne, dusuk) {
    const m = malzeme(dusuk ? 5 : 10, dusuk ? 512 : 1024); this.D = new Havuz(sahne, new T.PlaneGeometry(1, 1).rotateX(-PI / 2), m, dusuk ? 90 : 200, 2.2); this.Y = new Havuz(sahne, oyukGeo(), m, dusuk ? 7 : 14, 2.1);
  }
  /** izi engelin yüzüne sığdırır; kenardan taşan iz havada durur. Sığmıyorsa küçültür. [x, y, z, boy] */
  sigdir(R, x, y, z, boy) {
    const e = R.e; if (!e) return [x, y, z, boy]; const rx = x - e.x, rz = z - e.z; let u = rx * e.c - rz * e.s, v = rx * e.s + rz * e.c, k; const al = (p, a, b, s) => b - a <= s ? (a + b) / 2 : clamp(p, a + s / 2, b - s / 2);
    if (Math.abs(R.ny) > .5) { k = Math.min(boy, e.hw * 2, e.hd * 2); u = al(u, -e.hw, e.hw, k); v = al(v, -e.hd, e.hd, k); } else { const yan = Math.abs(R.nx * e.c - R.nz * e.s) > .5; /* yüz, engelin x yönüne bakıyor */ k = Math.min(boy, (yan ? e.hd : e.hw) * 2, e.h - (e.y0 || -9)); if (yan) v = al(v, -e.hd, e.hd, k); else u = al(u, -e.hw, e.hw, k); y = al(y, e.y0 || -9, e.h, k); }
    return [e.x + u * e.c + v * e.s, y, e.z - u * e.s + v * e.c, k];
  }
  duvar(tur, x, y, z, boy, R, aci) { const Y = YUZEY[tur]; if (!Y) return; const [X, H, Z, b] = this.sigdir(R, x, y, z, boy); if (b < boy * .4) return; this.D.koy(Y, X, H, Z, b, R, aci ?? (tur === 'tahta' ? 0 : rnd(TAU))); }
  /** yerde oyuk. Aynı yere düşen ikinci bomba yenisini açmaz, eskisini büyütür */
  oyuk(tur, x, z, boy) {
    const H = this.Y, i = H.K.findIndex(k => k && Math.hypot(k.x - x, k.z - z) < (k.boy + boy) * .17); if (i >= 0) { const k = H.K[i], b = Math.min(Math.max(k.boy, boy) * 1.14, 4.4); k.s = 0; H.koy(k.Y, k.x + (x - k.x) * .3, 0, k.z + (z - k.z) * .3, b, null, k.aci, 1, i); return; }
    H.koy(YUZEY[tur], x, 0, z, boy, null, rnd(TAU)); if (H.say === H.n) { const k = H.K[(H.i + 1) % H.n]; if (k) k.s = 1; } // yer doldu: sıradaki en eski oyuk solarak kapanır
  }
  /** kaybolan eşyanın (patlayan varil) üstündeki izler havada kalmasın */
  engelSil(e) { if (e) this.D.K.forEach((k, i) => { if (k?.e === e) this.D.sil(i); }); }
  guncel(dt) { const H = this.Y; H.K.forEach((k, i) => { if (k?.s > 0) { k.s -= dt / 1.5; if (k.s <= 0) H.sil(i); else { H.iC.array[i * 4 + 3] = k.s; H.kir = 1; } } }); this.D.guncel(); H.guncel(); }
  temizle() { this.D.temizle(); this.Y.temizle(); }
}
