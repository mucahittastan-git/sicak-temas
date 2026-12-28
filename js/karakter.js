// İskeletli asker: alt gövde (yürüyüş), üst gövde (silah) ve tüm gövde (kayma, ölüm) katmanları
import * as T from 'three';
import { ASKERLER } from './veri/askerler.js';
import { KLIPLER } from './veri/klipler.js';
import { b64, clamp, lerp, yumusa, aciFark, PI } from './cekirdek.js';
import { geoAc, dokuAc, katli, cizAc, LOD } from './modeller.js';
import { ASKERDOKU } from './veri/askerdoku.js';
import { ekliMesh, parcaMesh } from './ekler.js';

const ISK = ASKERLER.iskelet, KEM = KLIPLER.kemik, NK = KEM.length, FPS = KLIPLER.fps;
const ix = Object.fromEntries(ISK.map((b, i) => [b.ad, i])), ki = Object.fromEntries(KEM.map((n, i) => [n, i]));
const HAR = KEM.map(n => ix[n]), ALT = KEM.map(n => /^(root|pelvis|thigh|calf|foot|ball)/.test(n));
const IBM = ISK.map(b => new T.Matrix4().fromArray(b.ibm));
const KLIP = {};
/** yeni hareketler ekler; kemik sırası ana klip dosyasıyla aynı olmalı */
export function klipEkle(V) { if (V.kemik.join() !== KEM.join()) throw new Error('klip kemikleri uymuyor'); klipAc(V.klip); }
function klipAc(L) { for (const [ad, k] of Object.entries(L)) KLIP[ad] = { n: k.n, hiz: k.hiz, sure: (k.n - 1) / FPS, q: new Int16Array(b64(k.q).buffer), p: new Int16Array(b64(k.p).buffer) }; }
klipAc(KLIPLER.klip);
{ // nişan duruşunun kaynağı ateş klibi: içindeki tepmeler silahı sürekli sarsıyordu. Yalnız ilk karesi kullanılır, tepme atışta ayrıca verilir
  const k = KLIP.atesDur; for (let i = 1; i < k.n; i++) { k.q.copyWithin(i * NK * 4, 0, NK * 4); k.p.copyWithin(i * 6, 0, 6); }
}
// döngünün son kareleri ilk kareye yumuşakça bağlanır ki başa dönerken sıçramasın
for (const ad of ['tasi', 'tabDur', 'cokDur', 'nobet']) {
  const { n, q, p } = KLIP[ad], m = Math.min(n - 1, 30), w = NK * 4;
  for (let i = n - 1 - m; i < n; i++) { const x = (i - (n - 1 - m)) / m, a = x * x * (3 - 2 * x); for (let o = 0; o < w; o += 4) { let s = 0; for (let j = 0; j < 4; j++) s += q[o + j] * q[i * w + o + j]; s = s < 0 ? -1 : 1; let l = 0; const v = [0, 1, 2, 3].map(j => { const c = q[i * w + o + j] * s * (1 - a) + q[o + j] * a; l += c * c; return c; }); l = 32767 / Math.sqrt(l); for (let j = 0; j < 4; j++) q[i * w + o + j] = v[j] * l; } for (let j = 0; j < 6; j++) p[i * 6 + j] = lerp(p[i * 6 + j], p[j], a); }
}
export const klipSure = ad => KLIP[ad].sure;

const geo = {}; export const geoEkle = (ad, g) => { geo[ad] = g; };
export const askerGeo = ad => geo[ad] ??= katli(geoAc(ASKERLER[ad]), ASKERLER[ad]);
/** parçaların köşe sınırları (uretim/asker.py yazar): el, boyun, giysi, yuz, sac, goz, agiz birbirinin ardından; bot_l ve bot_r [ilk, son] */
export const askerPar = ad => ASKERLER[ad].par;
export { LOD }; export const SIL = new T.MeshBasicMaterial({ color: 0x9c1f14, depthFunc: T.GreaterDepth, depthWrite: false });
const golgeAc = (r, o, c, s, g) => { const b = g.userData.bol[2]; g.setDrawRange(b[0], b[1]); }, golgeKapa = (r, o, c, s, g) => { const b = g.userData.bol[0]; g.setDrawRange(b[0], b[1]); };

// --- malzeme: kamuflaj deseni gövdenin duruş uzayında, kan lekeleri vuruş yerinde
const GLSL = `varying vec3 vB; varying float vK;`;
export const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
let dR, dN; const dokular = () => { if (!dR) { dR = dokuAc(ASKERDOKU.r); dN = dokuAc(ASKERDOKU.n); for (const t of [dR, dN]) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; } } return [dR, dN]; }; dokular();
/** kumaş kırışığı, dikiş, kolan ve yüz ortak atlastan gelir; kamuflaj ve kan duruş uzayında hesaplanır */
export function malzeme(elde) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, map: dR }); if (!LOD.uzak) { m.normalMap = dN; m.normalScale.setScalar(1); }
  m.userData.u = { uKan: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -9, 0, 0)) }, uFlas: { value: 0 }, uKis: { value: 0 } }; // uKis: kumaş kar kamuflajına döner, ten değişmez
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vK=color.a;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uKan[6];uniform float uFlas,uKis;float kumas,ten,kan,goz;\n' + GLSL + NOISE)
      .replace('#include <map_fragment>', '').replace('#include <color_fragment>', `vec3 dk=texture2D(map,vMapUv).rgb*1.25;
goz=step(.886,vMapUv.x)*step(.2601,vMapUv.y)*step(vMapUv.y,.3333);ten=max(step(vMapUv.x,.3545)*step(vMapUv.y,.3325),max(goz,step(.93,vMapUv.x)*step(.13,vMapUv.y)*step(vMapUv.y,.17)));
kumas=smoothstep(.03,.06,vK);float a2=n3(vB*KAM*vec3(23.,31.,23.)+9.);
vec3 kk=vec3(1.);if(vK>.07){vec3 p=vB*KAM;float b=n3(p*41.);float a1=n3(p*vec3(15.,21.,15.)+3.+b*.35),a3=n3(p*vec3(26.,44.,26.)+17.+b*.4);kk=mix(kk,vec3(.72,.73,.63),smoothstep(.50,.56,a1));kk=mix(kk,vec3(1.22,1.17,1.05),smoothstep(.60,.65,a2+b*.06));kk=mix(kk,vec3(.50,.45,.38),smoothstep(.66,.70,a3));kk=mix(vec3(1.),kk,smoothstep(.06,.5,vK)*vK);}
vec3 kr=vColor.rgb*vColor.rgb*1.45*kk*dk.r*1.5625;kr=mix(kr,vec3(.02,.023,.028)+pow(dot(kr,vec3(.33,.5,.17)),1.1)*vec3(1.12,1.2,1.32),uKis);
float toz=(1.-ten)*smoothstep(.42,.0,vB.y)*(.25+.75*a2)*.42;kr=mix(kr,vec3(.17,.14,.105),toz);
diffuseColor.rgb*=mix(kr,pow(dk,vec3(2.2))*vColor.rgb*vColor.rgb*2.6,ten);
kan=0.;for(int i=0;i<6;i++){vec4 k=uKan[i];if(k.w<=0.)continue;float d=distance(vB,k.xyz);kan=max(kan,1.-smoothstep(k.w*.55,k.w,d+(a2-.5)*.12));}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.004,.004),kan*.93);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.50+.12*(1.-dk.r),.94,kumas),.30,kan);roughnessFactor=mix(roughnessFactor,mix(.56,.12,goz),ten);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.9,.35,.25)*uFlas+diffuseColor.rgb*.10+(kumas*diffuseColor.rgb*.55+vec3(.05,.052,.065))*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);');
  };
  m.defines = { ...m.defines, KAM: elde ? '1.8' : '1.' }; m.customProgramCacheKey = () => 'asker'; return m;
}

const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), m0 = new T.Matrix4(), YU = new T.Vector3(0, 1, 0), XU = new T.Vector3(1, 0, 0), ZU = new T.Vector3(0, 0, 1);

/** bir klibin t anındaki duruşunu yazar */
function ornek(ad, t, Q, P) {
  const k = KLIP[ad], f = clamp(t * FPS, 0, k.n - 1.0001), i = f | 0, a = f - i, A = i * NK * 4, B = A + NK * 4, q = k.q;
  for (let b = 0; b < NK; b++) {
    const o = b * 4, x = q[A + o], y = q[A + o + 1], z = q[A + o + 2], w = q[A + o + 3], X = q[B + o], Y = q[B + o + 1], Z = q[B + o + 2], W = q[B + o + 3], s = x * X + y * Y + z * Z + w * W < 0 ? -a : a, r = 1 - a;
    const c = x * r + X * s, d = y * r + Y * s, e = z * r + Z * s, g = w * r + W * s, l = 1 / Math.hypot(c, d, e, g); Q[o] = c * l; Q[o + 1] = d * l; Q[o + 2] = e * l; Q[o + 3] = g * l;
  }
  for (let j = 0; j < 6; j++) P[j] = lerp(k.p[i * 6 + j], k.p[i * 6 + 6 + j], a) / 8000;
}
const qA = new T.Quaternion(), ae = new T.Vector3(), ew = new T.Vector3(), eks = new T.Vector3();
const dondur = (q, k) => { k.parent.getWorldQuaternion(q3); k.quaternion.premultiply(q3).premultiply(q).premultiply(q3.invert()); k.updateMatrixWorld(true); };
/** iki kemikli ters kinematik: U-L zincirinin ucunu (H) h noktasına getirir, bükülme yönünü korur */
function ikiKemik(U, L, H, h) {
  const a = U.getWorldPosition(v1), e = L.getWorldPosition(v2), w = H.getWorldPosition(v3), l1 = a.distanceTo(e), l2 = e.distanceTo(w), d = clamp(a.distanceTo(h), .08, l1 + l2 - .004);
  ae.copy(e).sub(a).normalize(); ew.copy(w).sub(e).normalize(); eks.copy(ae).cross(ew); if (eks.lengthSq() < 1e-5) eks.set(0, 1, 0); eks.normalize();
  const c0 = Math.acos(clamp(ae.dot(ew), -1, 1)), c1 = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); dondur(q2.setFromAxisAngle(eks, c1 - c0), L);
  H.getWorldPosition(w); q2.setFromUnitVectors(ae.copy(w).sub(a).normalize(), ew.copy(h).sub(a).normalize()); dondur(q2, U);
}
class Katman { // geçişli klip oynatıcı
  constructor(ad) { this.ad = ad; this.t = 0; this.hiz = 1; this.dongu = true; this.Q = new Float32Array(NK * 4); this.P = new Float32Array(6); this.eQ = new Float32Array(NK * 4); this.eP = new Float32Array(6); this.g = 1; this.gs = 0; this.guncel(0); }
  oyna(ad, { gecis = .16, dongu = true, hiz = 1, bas = 0, yeniden = false, faz } = {}) {
    this.hiz = hiz; if (this.ad === ad && !yeniden) { this.dongu = dongu; return; }
    const f = this.t / KLIP[this.ad].sure; this.eQ.set(this.Q); this.eP.set(this.P); this.g = 0; this.gs = gecis; this.ad = ad; this.dongu = dongu; this.t = faz ? (f % 1) * KLIP[ad].sure : bas;
  }
  get bitti() { return !this.dongu && this.t >= KLIP[this.ad].sure - .001; }
  guncel(dt) {
    const s = KLIP[this.ad].sure; this.t += dt * this.hiz; if (this.dongu) { this.t %= s; if (this.t < 0) this.t += s; } else this.t = Math.min(this.t, s);
    ornek(this.ad, this.t, this.Q, this.P);
    if (this.g < 1) { this.g = Math.min(1, this.g + dt / Math.max(.001, this.gs)); const a = this.g * this.g * (3 - 2 * this.g); karis(this.eQ, this.Q, a, this.Q); for (let i = 0; i < 6; i++) this.P[i] = lerp(this.eP[i], this.P[i], a); }
  }
}
function karis(A, B, t, O) { for (let o = 0; o < NK * 4; o += 4) { const s = A[o] * B[o] + A[o + 1] * B[o + 1] + A[o + 2] * B[o + 2] + A[o + 3] * B[o + 3] < 0 ? -1 : 1, r = 1 - t; let a = A[o] * r * s + B[o] * t, b = A[o + 1] * r * s + B[o + 1] * t, c = A[o + 2] * r * s + B[o + 2] * t, d = A[o + 3] * r * s + B[o + 3] * t; const l = 1 / Math.hypot(a, b, c, d); O[o] = a * l; O[o + 1] = b * l; O[o + 2] = c * l; O[o + 3] = d * l; } }

// silahın sağ ele göre yeri: nişan duruşunda namlu tam ileri bakacak biçimde bir kez hesaplanır
function elAyar(ad, kay) {
  const Q = new Float32Array(NK * 4), P = new Float32Array(6); ornek(ad, 0, Q, P);
  const zincir = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r'], M = new T.Matrix4(), L = new T.Matrix4(), bir = new T.Vector3(1, 1, 1);
  for (const n of zincir) { const o = ki[n] * 4, b = ISK[ix[n]]; L.compose(n === 'root' ? v0.fromArray(P, 0) : n === 'pelvis' ? v0.fromArray(P, 3) : v0.fromArray(b.p), q0.fromArray(Q, o), bir); M.multiply(L); }
  const p = new T.Vector3().setFromMatrixPosition(M).add(kay); return M.invert().multiply(new T.Matrix4().makeTranslation(p.x, p.y, p.z));
}
const bagQ = n => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().copy(IBM[ix[n]]).invert());
const AYAK = { l: bagQ('foot_l'), r: bagQ('foot_r') };
export const EL = { donus: -.75, avuc: PI * .94, bilek: new T.Vector3(.045, -.05, -.085), solBag: bagQ('hand_l'), uzun: elAyar('atesDur', new T.Vector3(.02, .015, .075)), kisa: elAyar('tabDur', new T.Vector3(.0, .02, .08)) };

/** klibin ayağı kaymayan hızı (m/sn), en çok oynatma hızı, en çok adım uzatma. Ölçüm: testler/ayak.html */
const DOGAL = { depar: [7, 1.3, 1.1], bicakKos: [7.3, 1.25, 1.1], yarali: [.62, 1.9, 1.5], jog: [4.76, 1.25, 1.1], yuru: [1.08, 1.75, 1.55], cokYuru: [.58, 2.1, 1.75] };
const KISA = new Set(['tabanca', 'altipatlar', 'mikro']);
export class Asker {
  static kemikAd = ISK.map(b => b.ad);
  constructor(ad, sahne, geoOzel, elde) { // ad: hazır model ya da kiyafet.js takımı
    const G = typeof ad === 'object' && ad;
    this.kok = new T.Group(); this.kemik = ISK.map(b => { const k = new T.Bone(); k.position.fromArray(b.p); k.quaternion.fromArray(b.q); return k; });
    ISK.forEach((b, i) => { if (b.ata >= 0) this.kemik[b.ata].add(this.kemik[i]); }); this.kok.add(this.kemik[0]);
    for (const [n, q] of Object.entries(KLIPLER.parmak)) this.kemik[ix[n]].quaternion.fromArray(q);
    this.mal = G ? G.malzeme() : (geo[ad]?.userData.mal || malzeme)(elde); this.mesh = new T.SkinnedMesh(geoOzel || (G ? G.geo : askerGeo(ad)), this.mal); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.frustumCulled = false; this.mesh.onBeforeShadow = golgeAc; this.mesh.onAfterShadow = golgeKapa; this.mesh.onBeforeRender = cizAc; this.kok.add(this.mesh);
    this.kok.updateMatrixWorld(true); this.bagla(G, geoOzel);
    this.alt = new Katman('atesDur'); this.ust = new Katman('atesDur'); this.tum = null; this.tumG = 0;
    this.yon = 0; this.nisan = 0; this.kalca = 0; this.tepme = 0; this.egil = 0; this.ik = 1; this.kanN = 0; this.flas = 0; this.kisa = false; this.titre = 0; this.gizli = false;
    this.silahKok = new T.Group(); this.silahKok.matrixAutoUpdate = false; this.kemik[ix.hand_r].add(this.silahKok); this.namlu = new T.Object3D(); this.lazer = new T.Object3D(); this.solEl = new T.Object3D(); this.kovanCik = new T.Object3D(); this.silahKok.add(this.namlu, this.lazer, this.solEl, this.kovanCik);
    sahne?.add(this.kok);
  }
  /** iskeleti ağa bağlar; paltonun eteği ek kemiklerle gelir */
  bagla(G, kol) { this.etek?.sil(); this.takim = G || null; this.etek = G && G.etek ? G.etek(this) : null; if (kol) this.etek?.sil(); const K = G ? [...this.kemik, ...this.etek?.kemik || Array(G.ibm.length - this.kemik.length).fill(this.kemik[1])] : this.kemik; this.mesh.bind(new T.Skeleton(K, G ? G.ibm : IBM), new T.Matrix4()); if (kol) this.etek = null; }
  /** üstündekileri değiştirir; G yoksa operatör */
  giy(G) {
    if ((G || null) === this.takim) return; const e = this.mal, renk = e.color.clone(); this.mesh.skeleton.dispose(); this.mesh.geometry = G ? G.geo : askerGeo('operator'); this.mal = G ? G.malzeme() : malzeme(); this.mal.color.copy(renk); if (this.mesh.material === e) this.mesh.material = this.mal; e.dispose(); this.bagla(G);
    if (this.sl) { const v = this.sl.visible; this.sl.removeFromParent(); this.sl = null; this.siluet(v); }
  }
  silahTak(ad, ek = 0) {
    if (this.silah) this.silahKok.remove(this.silah); this.silahAd = ad; const { mesh, d } = ekliMesh(ad, ek); this.silah = mesh; this.goz = d.goz; this.silahKok.add(mesh); this.kisa = KISA.has(ad);
    this.silahKok.matrix.copy(this.kisa ? EL.kisa : EL.uzun); this.namlu.position.set(0, .05, d.namlu); this.lazer.position.fromArray(d.lazer); this.solEl.position.fromArray(d.sol); this.kovanCik.position.fromArray(d.kovan);
  }
  /** sol elde kalkan. kalkanAcik 0: önünü kapatır, 1: ateş için yana açık, 2: indirilmiş */
  kalkanTak() { this.kalkan = parcaMesh('kalkan'); this.kalkanAcik = this.kalkanA = 0; this.kok.add(this.kalkan); }
  /** elde pala: tabanca taşır ama göstermez, ölünce yere tabancası düşer */
  palaTak() { this.yakin = 1; this.ik = 0; this.silah.visible = false; const m = this.pala = parcaMesh('pala'); m.position.set(0, -.02, .02); m.rotation.set(-.5, 0, 0); this.silahKok.add(m); }
  kalkanTut(dt) {
    const K = this.kemik, k = this.kalkan, a = this.kalkanA = lerp(this.kalkanA, this.kalkanAcik, yumusa(13, dt)), y = Math.min(a, 1), i = Math.max(0, a - 1), eg = K[ix.spine_03].getWorldPosition(v0).y / this.kok.scale.y - 1.2, f = aciFark(this.kalca, this.nisan);
    v1.set(lerp(.05, .4, y), 1.2 + eg, lerp(.47, .27, y)).applyAxisAngle(YU, f); const H = K[ix.hand_l]; if (i) v1.lerp(this.kok.worldToLocal(H.getWorldPosition(v2)).add(v3.set(.05, -.12, .06).applyAxisAngle(YU, f)), i); k.position.copy(v1); k.rotation.set(i * .35, f + lerp(0, .95, y) + i * .3, i * .25, 'YXZ'); k.updateMatrixWorld(true);
    if (i < .5) ikiKemik(K[ix.upperarm_l], K[ix.lowerarm_l], H, k.localToWorld(v0.set(0, -.03, -.14)));
    if (y < .98) { // tabanca kalkanın kenarından bakar
      const R = K[ix.hand_r]; R.getWorldQuaternion(qA); R.getWorldPosition(v3); const p = this.kok.localToWorld(v0.set(-.27, 1.24 + eg, .3).applyAxisAngle(YU, f)).lerp(v3, y); ikiKemik(K[ix.upperarm_r], K[ix.lowerarm_r], R, p); R.parent.getWorldQuaternion(q3); R.quaternion.copy(q3.invert().multiply(qA)); R.updateMatrixWorld(true);
    }
  }
  /** duvar ya da siper arkasında kalan yerleri düz renk gösterir */
  siluet(v) {
    if (v && !this.sl) { const s = this.sl = new T.SkinnedMesh(this.mesh.geometry, SIL); s.bind(this.mesh.skeleton, new T.Matrix4()); s.frustumCulled = false; s.renderOrder = .5; s.onBeforeRender = (r, S, c, g) => { const b = g.userData.bol[2]; g.setDrawRange(b[0], b[1]); }; this.kok.add(s); } if (this.sl) this.sl.visible = v;
  }
  /** tüm gövdeyi kaplayan klip (kayma, ölüm, savrulma) */
  tumOyna(ad, o = {}) { if (ad === 'diz') o = { ...o, dongu: false, bas: o.gir > 50 ? 2 : 0 }; /* çöker ve öyle kalır */ if (!this.tum) { this.tum = new Katman(ad); this.tum.dongu = false; } this.tum.oyna(ad, { dongu: false, yeniden: true, gecis: this.tumG > .5 ? .12 : 0, ...o }); this.tumHedef = 1; this.tumHizi = o.gir ?? 9; this.tumUst = o.ust ?? 1; }
  tumBirak(h = 7) { this.tumHedef = 0; this.tumHizi = h; }
  /** hareket: vx,vz dünya hızı; nisan dünya açısı */
  hareket(vx, vz, nisan, { kos = false, egik = false, dt }) {
    const h = this.hiz = Math.hypot(vx, vz), on = this.yakin ? 'bicakDur' : this.kisa ? 'tabDur' : 'atesDur'; this.nisan = nisan; let klip, hedef = nisan, oran = 1, adim = 1;
    // hızlanma ve fren yönüne hafif yatış
    const iv = yumusa(7, dt), iD = (a, b) => dt ? clamp((a - (b ?? a)) / dt, -26, 26) : 0; this.ax = lerp(this.ax || 0, iD(vx, this.ovx), iv); this.az = lerp(this.az || 0, iD(vz, this.ovz), iv); // sınır: duvara değince ya da kare atlayınca gövde tek karede savrulmasın
    this.ovx = vx; this.ovz = vz;
    if (h < .25) {
      const f = aciFark(this.kalca, nisan); hedef = Math.abs(f) > .9 || this.donuyor ? nisan : this.kalca; this.donuyor = Math.abs(f) > .12 && (this.donuyor || Math.abs(f) > .9);
      if (this.donuyor) { klip = egik ? 'cokYuru' : 'yuru'; oran = 1.25; adim = .35; } else klip = egik ? 'cokDur' : on;
    } else {
      // kalça gidiş yönünde: önde ileri, arkada geri adım. Sınırda titrememesi için iki eşik
      const yon = Math.atan2(vx, vz), a = Math.abs(aciFark(nisan, yon)); this.donuyor = false; this.geri = !kos && a > (this.geri ? 1.35 : 1.8); const y = this.geri ? yon + PI : yon; hedef = y + (kos ? 0 : clamp(aciFark(y, nisan), -.32, .32));
      klip = egik ? 'cokYuru' : this.yakin && h > 2.6 ? 'bicakKos' : this.yarali && h < 2.3 && !this.geri ? 'yarali' : h > 5.2 ? 'depar' : h > (this.alt.ad === 'jog' ? 2.2 : 2.5) ? 'jog' : 'yuru';
      const [d, en, cok] = DOGAL[klip], r = h / d; oran = clamp(Math.pow(r, .62), .6, en); adim = clamp(r / oran, .45, cok); if (this.geri) oran = -oran;
    }
    this.adimB = lerp(this.adimB ?? 1, adim, yumusa(10, dt)); this.alt.oyna(klip, { gecis: egik !== this.oncekiEgik ? .26 : .17, hiz: oran, faz: h > .25 }); this.oncekiEgik = egik; this.kalca = this.kalca + aciFark(this.kalca, hedef) * yumusa(h > .25 ? 13 : 8, dt);
  }
  /** vurulma: gövde merminin geldiği yönün tersine esner. dx, dz dünya yönü */
  darbe(dx, dz, g = 1) { this.dbX = clamp((this.dbX || 0) + dx * g, -1.4, 1.4); this.dbZ = clamp((this.dbZ || 0) + dz * g, -1.4, 1.4); }
  /** başını dünya açısına çevirir (en çok 63 derece); a yoksa öne bakar */
  bak(a) { this.basH = a === undefined ? 0 : clamp(aciFark(this.nisan, a), -1.1, 1.1); }
  /** duruşun üstüne eklenen canlılık: adımla salınan omuz, dönen baş, darbeyle esneyen gövde */
  canlilik(dt, tg) {
    const K = this.kemik, k = 1 - tg; this.basA = lerp(this.basA || 0, this.basH || 0, yumusa(6, dt)); if (Math.abs(this.basA) > .01 && k > .05) { K[ix.neck_01].quaternion.multiply(q0.setFromAxisAngle(YU, this.basA * .4 * k)); K[ix.head].quaternion.multiply(q0.setFromAxisAngle(YU, this.basA * .6 * k)); }
    const sal = this.salG = lerp(this.salG || 0, (this.hiz || 0) > .4 && this.tepme < .05 ? Math.min(1, this.hiz / 4.5) : 0, yumusa(7, dt)); if (sal > .02 && k > .05) { const f = this.alt.t / klipSure(this.alt.ad) * PI * 2; K[ix.spine_02].quaternion.multiply(q0.setFromAxisAngle(XU, Math.sin(f * 2) * .016 * sal * k)); K[ix.spine_03].quaternion.multiply(q0.setFromAxisAngle(ZU, Math.sin(f) * .03 * sal * k)); }
    if (this.dbX || this.dbZ) { const c = Math.cos(this.nisan), s = Math.sin(this.nisan), on = this.dbX * s + this.dbZ * c, yan = this.dbX * c - this.dbZ * s; K[ix.spine_01].quaternion.multiply(q0.setFromAxisAngle(XU, on * .16)).multiply(q0.setFromAxisAngle(ZU, -yan * .16)); K[ix.spine_03].quaternion.multiply(q0.setFromAxisAngle(YU, yan * .22)); const e = Math.exp(-dt * 7); this.dbX *= e; this.dbZ *= e; if (Math.abs(this.dbX) + Math.abs(this.dbZ) < .01) this.dbX = this.dbZ = 0; }
  }
  kanEkle(yer, r = .12) { const k = this.mal.userData.u.uKan.value[this.kanN++ % 6]; k.set(yer.x, yer.y, yer.z, r); }
  guncel(dt) {
    this.flas = Math.max(0, this.flas - dt * 7); this.mal.userData.u.uFlas.value = this.flas * .5; this.tepme *= Math.exp(-dt * 13); this.titre *= Math.exp(-dt * 9);
    if (this.gizli) return;
    const A = this.alt, U = this.ust; A.guncel(dt); U.guncel(dt); if (this.tum) { this.tum.guncel(dt); this.tumG = clamp(this.tumG + Math.sign(this.tumHedef - this.tumG) * dt * this.tumHizi, 0, 1); if (this.tumHedef === 1 && this.tumG > 1) this.tumG = 1; }
    const K = this.kemik, tg = this.tum ? this.tumG * this.tumG * (3 - 2 * this.tumG) : 0; { const c = Math.cos(this.kalca), s = Math.sin(this.kalca), ax = this.ax || 0, az = this.az || 0, k = 1 - tg; this.kok.rotation.set(clamp((ax * s + az * c) * .0055, -.13, .13) * k, this.kalca, clamp(-(ax * c - az * s) * .0055, -.13, .13) * k, 'YXZ'); }
    // alt gövde
    for (let b = 0; b < NK; b++) { const o = b * 4, k = K[HAR[b]]; k.quaternion.fromArray(ALT[b] ? A.Q : U.Q, o); }
    K[0].position.fromArray(A.P, 0); K[1].position.fromArray(A.P, 3);
    // üst gövde: omurga, üst klibin kendi leğenine göre dünyada nereye bakıyorsa oraya, nişan açısı eklenerek
    const kp = ki.pelvis * 4, ks = ki.spine_01 * 4;
    q0.fromArray(U.Q, 0).multiply(q1.fromArray(U.Q, kp)).multiply(q1.fromArray(U.Q, ks)); // üst klibin omurgası
    let don = aciFark(this.kalca, this.nisan); don = clamp(don, -2.1, 2.1); q2.setFromAxisAngle(YU, don); q0.premultiply(q2);
    if (tg < .5) { this.nefes = ((this.nefes ?? Math.random() * 6) + dt * 1.7) % (PI * 2); q2.setFromAxisAngle(v0.set(Math.cos(don), 0, -Math.sin(don)), Math.sin(this.nefes) * .0045); q0.premultiply(q2); }
    if (this.egil || this.tepme) { q2.setFromAxisAngle(v0.set(Math.cos(don), 0, -Math.sin(don)), this.egil - this.tepme * .09); q0.premultiply(q2); }
    q1.fromArray(A.Q, 0).multiply(q3.fromArray(A.Q, kp)).invert(); K[ix.spine_01].quaternion.copy(q1.multiply(q0));
    if (tg > 0) { const Q = this.tum.Q, P = this.tum.P; for (let b = 0; b < NK; b++) { if (!ALT[b] && !this.tumUst) continue; const k = K[HAR[b]]; k.quaternion.slerp(q0.fromArray(Q, b * 4), tg); } K[0].position.lerp(v0.fromArray(P, 0), tg); K[1].position.lerp(v0.fromArray(P, 3), tg);
      if (!this.tumUst) { q0.fromArray(U.Q, 0).multiply(q1.fromArray(U.Q, kp)).multiply(q1.fromArray(U.Q, ks)); q2.setFromAxisAngle(YU, clamp(aciFark(this.kalca, this.nisan), -2.3, 2.3)); q0.premultiply(q2); q2.setFromAxisAngle(v0.set(1, 0, 0), -.28 * tg); q0.premultiply(q2); q1.copy(K[0].quaternion).multiply(K[1].quaternion).invert(); K[ix.spine_01].quaternion.copy(q1.multiply(q0)); } }
    if (this.titre > .01) { const s = Math.sin(performance.now() * .05) * this.titre; K[ix.spine_02].quaternion.multiply(q0.setFromAxisAngle(XU, -this.titre * .3)); K[ix.head].quaternion.multiply(q0.setFromAxisAngle(YU, s * .25)); }
    this.canlilik(dt, tg);
    this.silahKok.matrix.copy(this.kisa ? EL.kisa : EL.uzun); if (this.tepme > .01) this.silahKok.matrix.multiply(m0.makeTranslation(0, this.tepme * .006, -this.tepme * .045));
    this.kok.updateMatrixWorld(true);
    if (tg < .3 && Math.abs((this.adimB ?? 1) - 1) > .04) this.adimUzat(); if (this.ayakYer && tg > .3) this.ayakBas(); if (this.elYer && tg > .3) this.elBas();
    if (this.kalkan) this.kalkanTut(dt); else if (!this.yakin && this.ik > .01 && tg < .5 | !this.tumUst && !this.kisa && this.silah) this.solKol();
    if (this.etek && this.kok.visible) this.etek.guncel(dt);
  }
  /** araçta oturanın ayakları tabana basar. ayakYer: [tabanın dünya yüksekliği, öne uzaklık, iki ayağın arası] */
  ayakBas() {
    const K = this.kemik, [y, on, ara] = this.ayakYer, c = Math.cos(this.kalca), S = Math.sin(this.kalca), k = this.kok.position;
    for (const [n, yan] of [['l', 1], ['r', -1]]) { const F = K[ix['foot_' + n]], X = ara * yan, Z = on + yan * .03; ikiKemik(K[ix['thigh_' + n]], K[ix['calf_' + n]], F, v0.set(k.x + S * Z + c * X, y + .1, k.z + c * Z - S * X)); q1.setFromAxisAngle(YU, this.kalca + yan * .12).multiply(q0.copy(AYAK[n])); F.parent.getWorldQuaternion(q3); F.quaternion.copy(q3.invert().multiply(q1)); F.updateMatrixWorld(true); }
  }
  /** direksiyonu tutan eller. elYer: sol ve sağ bileğin dünya yeri */
  elBas() { const K = this.kemik; ['l', 'r'].forEach((n, i) => { const H = K[ix['hand_' + n]]; H.getWorldQuaternion(qA); ikiKemik(K[ix['upperarm_' + n]], K[ix['lowerarm_' + n]], H, v0.copy(this.elYer[i])); H.parent.getWorldQuaternion(q3); H.quaternion.copy(q3.invert().multiply(qA)); H.updateMatrixWorld(true); }); }
  /** adım boyunu gerçek hıza uydurur: ayak basarken yerde kaymaz */
  adimUzat() {
    const K = this.kemik, s = this.adimB, c = Math.cos(this.kalca), S = Math.sin(this.kalca), X = this.kok.position.x, Z = this.kok.position.z;
    for (const y of ['l', 'r']) { const F = K[ix['foot_' + y]]; F.getWorldPosition(v0); F.getWorldQuaternion(qA); const d = ((v0.x - X) * S + (v0.z - Z) * c) * (s - 1); v0.x += S * d; v0.z += c * d; ikiKemik(K[ix['thigh_' + y]], K[ix['calf_' + y]], F, v0); F.parent.getWorldQuaternion(q3); F.quaternion.copy(q3.invert().multiply(qA)); F.updateMatrixWorld(true); }
  }
  /** avuç yukarı bakacak, parmaklar kundağı sağdan saracak biçimde el dönüşü */
  solAvuc() {
    const H = this.kemik[ix.hand_l]; this.silahKok.getWorldQuaternion(q0); q1.setFromAxisAngle(YU, EL.donus); q0.multiply(q1).multiply(q1.setFromAxisAngle(v0.set(0, 0, 1), EL.avuc)).multiply(EL.solBag); H.parent.getWorldQuaternion(q1); H.quaternion.slerp(q1.invert().multiply(q0), this.ik); H.updateMatrixWorld(true);
  }
  /** sol eli silahın kundağına oturtur (iki kemikli ters kinematik) */
  solKol() {
    const K = this.kemik, H = K[ix.hand_l], h = this.solEl.localToWorld(v0.copy(EL.bilek)); h.lerp(H.getWorldPosition(v3), 1 - this.ik); ikiKemik(K[ix.upperarm_l], K[ix.lowerarm_l], H, h); this.solAvuc();
  }
  kemikYer(n, o = new T.Vector3()) { return this.kemik[ix[n]].getWorldPosition(o); }
  sil() { this.kok.removeFromParent(); this.mal.dispose(); this.mesh.skeleton.dispose(); }
}
