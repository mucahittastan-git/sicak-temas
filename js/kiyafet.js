// Karakterler: her biri kendi kıyafetiyle tek ağ, tek çizim. Veri yalnız gerektiğinde iner
import * as T from 'three';
import { W } from './dunya.js';
import { b64, clamp, kayit, kaydet, lerp } from './cekirdek.js';
import { dokuAc, dokularHazir, LOD } from './modeller.js';
import { NOISE } from './karakter.js';

/** kod: online odada gönderilen değişmez karakter kodu (7.2 ile aynı); etek: palto eteği sallanır; '' oyunun kendi askeri */
export const KARAKTER = [
  { id: '', ad: 'Operatör', yazi: 'Oyunun kendi askeri. Zırhı ve miğferi sabittir.', kod: '' },
  { id: 'poyraz', ad: 'Poyraz', yazi: 'Beyaz saç, yakası kalkık siyah palto, balıkçı kazak.', kod: '000110000000000', etek: 1 },
  { id: 'tekin', ad: 'Tekin', yazi: 'Beyaz gömlek, kravat, yelek ve ince çerçeveli gözlük.', kod: '111231000010000' },
  { id: 'boran', ad: 'Boran', yazi: 'Yeşil yakalı uzun kaban, dalgalı koyu saç, kısa sakal.', kod: '220120100000000', etek: 1 },
  { id: 'demir', ad: 'Demir', yazi: 'Yaralı yüz, dövmeler, kargo pantolon, kılıf ve dizlik.', kod: '332002202100000' },
  { id: 'alp', ad: 'Alp', yazi: 'Kolsuz taktik üst, teçhizat kemeri, kamuflaj ve uzun botlar.', kod: '440303311000000' }
];
/** kodun ilk hanesi karakteri söyler: 7.2 ve öncesinden gelen karışık takım da kendi karakterine çevrilir */
const coz = s => typeof s === 'string' && /^[0-4][0-9a-z]{14}$/.test(s) ? KARAKTER[+s[0] + 1] : null;
export const kodTemizle = s => coz(s)?.kod || '';

// --- kayıt: yalnız seçili karakter. 7.2 ve öncesinin kıyafet seçimleri (g) okunmaz, bir sonraki kayıtta silinir
const kar = () => { if (!kayit.kar || typeof kayit.kar !== 'object') kayit.kar = { id: '' }; delete kayit.kar.g; return kayit.kar; };
export const secili = () => KARAKTER.find(c => c.id === kar().id) || KARAKTER[0];
export const benimKod = () => secili().kod;
export function sec(id) { kar().id = id; kaydet(); }

// --- veri
let V = null, D = null, bekleyen = null;
export const hazir = () => !!V;
export const yukle = () => bekleyen ??= Promise.all([import('./veri/kiyafet.js'), import('./veri/kiyafetdoku.js')]).then(async ([a, b]) => {
  const tel = matchMedia('(pointer:coarse)').matches, d = b.KIYAFETDOKU; D = { r: dokuAc(tel ? d.k : d.r, true), n: LOD.uzak ? null : dokuAc(d.n) }; for (const t of [D.r, D.n]) if (t) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = tel ? 4 : 8; }
  await dokularHazir(); V = a.KIYAFET; V.ibm = V.iskelet.ibm.map(m => new T.Matrix4().fromArray(m)); return true;
}).catch(e => { bekleyen = null; throw e; });
export const acik = (y, A, k, s = 0) => { const a = new A(b64(y).buffer), n = a.length / k, o = new A(a.length); for (let j = 0, t = 0; j < k; j++) for (let i = 0, e = 0; i < n; i++) { e += a[t++]; o[i * k + j] = e << s; e = o[i * k + j] >> s; } return o; };
const pc = {}, parca = ad => pc[ad] ??= (() => { const m = V.parca[ad], u = acik(m.p, Uint16Array, 3, 2), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = u[i] / 65535 * m.ex + m.mn[i % 3]; return { n: m.n, P, N: acik(m.nr, Int8Array, 3, 1), C: acik(m.c, Uint8Array, 4), U: acik(m.u, Uint16Array, 2, 2), J: acik(m.j, Uint8Array, 4), W: acik(m.w, Uint8Array, 4), L: [m.i, ...m.l].map(s => acik(s, Uint16Array, 1)), m }; })();
function ag(id) {
  const p = parca(id), g = new T.BufferGeometry(), C = p.C, bol = []; let n = 0;
  for (let i = 0; i < p.n * 4; i += 4) for (let j = 0; j < 3; j++) C[i + j] = clamp(Math.sqrt(C[i + j] / 64) * 63.75, 0, 255); // gölgelendirici karesini alır
  g.setAttribute('position', new T.BufferAttribute(p.P, 3)); g.setAttribute('normal', new T.BufferAttribute(p.N, 3, true)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setAttribute('uv', new T.BufferAttribute(p.U, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(p.J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(p.W, 4, true));
  for (const l of p.L) { bol.push([n, l.length]); n += l.length; } const I = new Uint16Array(n); p.L.forEach((l, i) => I.set(l, bol[i][0])); g.setIndex(new T.BufferAttribute(I, 1)); g.userData.bol = bol; g.computeBoundingSphere(); g.computeBoundingBox(); delete pc[id]; return g;
}

// --- malzeme: köşe renginin saydamlığı yüzeyin türü (0 kumaş, .12 saç, .15-.5 deri ve metal, .66 ten, 1 göz)
const VARY = 'varying vec3 vB; varying float vK;';
export function malzeme(D) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, map: D.r, side: T.DoubleSide }); if (D.n) m.normalMap = D.n;
  m.userData.u = { uKan: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -9, 0, 0)) }, uFlas: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VARY).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;vK=color.a;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uKan[6];uniform float uFlas;float kumas,ten,sac,goz,kan;\n' + VARY + NOISE)
      .replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb*vColor.rgb*16.;goz=step(.9,vK);ten=smoothstep(.55,.62,vK)*(1.-goz);sac=smoothstep(.1,.115,vK)*(1.-smoothstep(.125,.14,vK));kumas=1.-smoothstep(.0,.09,vK);
float a2=n3(vB*vec3(23.,31.,23.)+9.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.14,.105),(1.-ten)*(1.-sac)*(1.-goz)*smoothstep(.34,.0,vB.y)*(.2+.8*a2)*.22);
kan=0.;for(int i=0;i<6;i++){vec4 k=uKan[i];if(k.w<=0.)continue;float d=distance(vB,k.xyz);kan=max(kan,1.-smoothstep(k.w*.55,k.w,d+(a2-.5)*.12));}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.004,.004),kan*.93);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.62,.26,smoothstep(.14,.48,vK)),.92,kumas);roughnessFactor=mix(roughnessFactor,.66,sac);roughnessFactor=mix(mix(roughnessFactor,.52,ten),.1,goz);roughnessFactor=mix(roughnessFactor,.3,kan);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(!gl_FrontFacing&&sac>.5)normal=-normal;') // tutamın altı da üstü gibi ışık alır
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat kn=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=vec3(.9,.35,.25)*uFlas+diffuseColor.rgb*(.08+ten*vec3(.05,.015,.008))+(kumas*diffuseColor.rgb*.5+vec3(.042,.045,.056)*(1.-ten*.6))*kn;');
  }; m.customProgramCacheKey = () => 'kiyafet'; return m;
}

// --- palto eteği: yedi sıra kemik sarkaç gibi sallanır, bacaklara girmez
const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), q = new T.Quaternion(), qw = new T.Quaternion(), ASAGI = new T.Vector3(), MT = new T.Matrix4();
export class Etek {
  constructor(A, V) {
    this.A = A; const pel = A.kemik[1]; this.R = V.iskelet.etek.map(z => { const u = new T.Bone(), v = new T.Bone(); u.position.fromArray(z.p); u.quaternion.setFromRotationMatrix(MT.set(z.q[0], z.q[3], z.q[6], 0, z.q[1], z.q[4], z.q[7], 0, z.q[2], z.q[5], z.q[8], 0, 0, 0, 0, 1)); v.position.fromArray(z.p2); pel.add(u); u.add(v); return { u, v, on: new T.Vector3(), dis: new T.Vector3(Math.sin(z.a ?? Math.atan2(z.p[0], z.p[2])), 0, Math.cos(z.a ?? Math.atan2(z.p[0], z.p[2]))).applyQuaternion(u.quaternion), q: u.quaternion.clone(), l: v.position.length(), y: v.position.clone().normalize(), p1: new T.Vector3(), o1: new T.Vector3(), p2: new T.Vector3(), o2: new T.Vector3() }; });
    this.kemik = this.R.flatMap(r => [r.u, r.v]); const I = n => A.kemik[A.constructor.kemikAd.indexOf(n)]; this.bacak = ['l', 'r'].map(y => ['thigh_', 'calf_', 'foot_'].map(n => I(n + y))); this.ilk = true; this.B = this.bacak.map(() => [new T.Vector3(), new T.Vector3(), new T.Vector3()]);
  }
  sil() { for (const r of this.R) r.u.removeFromParent(); }
  it(p, k, on) { for (const L of this.B) for (let i = 0; i < 2; i++) { const s = L[i]; d.copy(L[i + 1]).sub(s); const t = clamp(e.copy(p).sub(s).dot(d) / Math.max(1e-6, d.lengthSq()), 0, 1); e.copy(s).addScaledVector(d, t); const r = (i ? lerp(.085, .07, t) : lerp(.125, .09, t)) * k, u = p.distanceTo(e); if (u < r && u > 1e-4) p.add(d.copy(p).sub(e).divideScalar(u).addScaledVector(on, 1.2).normalize().multiplyScalar(r - u)); } if (p.y < .05) p.y = .05; }
  guncel(dt) {
    const s = this.A.kok.scale.y, pel = this.A.kemik[1]; this.bacak.forEach((L, i) => L.forEach((k, j) => k.getWorldPosition(this.B[i][j]))); dt = Math.min(dt, .04); const F = Math.exp(-dt * 3.4), yay = 1 - Math.exp(-dt * 7);
    for (const r of this.R) {
      r.on.copy(r.dis).applyQuaternion(pel.getWorldQuaternion(q)); r.u.quaternion.copy(r.q); r.v.quaternion.identity(); r.u.updateWorldMatrix(false, false); r.u.getWorldPosition(a); r.u.getWorldQuaternion(q); const l = r.l * s; b.copy(r.y).applyQuaternion(q); // b: duruştaki yön
      if (this.ilk || r.p1.distanceToSquared(a) > 1) { r.p1.copy(a).addScaledVector(b, l); r.p2.copy(r.p1).addScaledVector(b, l); r.o1.copy(r.p1); r.o2.copy(r.p2); }
      for (const [p, o, n] of [[r.p1, r.o1, 1], [r.p2, r.o2, 2]]) { c.copy(p).sub(o).multiplyScalar(F).clampLength(0, .12); o.copy(p); p.add(c); p.y -= 9.8 * dt * dt * 1.4; p.lerp(c.copy(a).addScaledVector(b, l * n), yay * (n === 1 ? .55 : .25)); }
      for (let k = 0; k < 2; k++) { this.it(r.p1, s * 1.06, r.on); r.p1.sub(a).setLength(l).add(a); this.it(r.p2, s * 1.12, r.on); r.p2.sub(r.p1).setLength(l).add(r.p1); }
      ASAGI.copy(r.p1).sub(a).normalize(); c.setFromMatrixPosition(r.u.matrixWorld); qw.setFromUnitVectors(b, ASAGI).multiply(q); pel.getWorldQuaternion(q); r.u.quaternion.copy(q.invert().multiply(qw)); c.copy(r.y).applyQuaternion(qw); ASAGI.copy(r.p2).sub(r.p1).normalize(); q.setFromUnitVectors(c, ASAGI).multiply(qw); r.v.quaternion.copy(qw.invert().multiply(q)); r.u.updateMatrixWorld(true);
    } this.ilk = false;
  }
}

const gc = new Map();
/** Asker'e giydirilecek takım; veri inmemişse ya da kod boşsa null (oyunun kendi askeri) */
export function takim(kod) {
  const c = V && coz(kod); if (!c || !V.parca[c.id]) return null; let t = gc.get(c.id);
  if (!t) gc.set(c.id, t = { ad: c.id, geo: ag(c.id), ibm: V.ibm, malzeme: () => malzeme(D), etek: c.etek ? A => new Etek(A, V) : null }); return t;
}
/** birinci şahısta görünen kollar: dirseğin üstünden parmak ucuna, kumaş yakından kabzayı örtmesin diye ön kolda biraz dar */
export function kolGeo(t, kemikAd) {
  if (t.kol) return t.kol; const G = t.geo, I = G.index.array, bo = G.userData.bol[0], J = G.attributes.skinIndex.array, Wg = G.attributes.skinWeight.array, L = [], P = G.attributes.position.clone(), n = P.count, ok = new Uint8Array(n), kol = V.ibm.map((_, i) => /^(lowerarm|hand|thumb|index|middle|ring|pinky)/.test(kemikAd[i]) ? 1 : /^upperarm/.test(kemikAd[i]) ? .55 : 0);
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = 0; k < 4; k++) { w += Wg[i * 4 + k]; s += Wg[i * 4 + k] * kol[J[i * 4 + k]]; } ok[i] = s / w > .5; } for (let i = bo[0]; i < bo[0] + bo[1]; i += 3) if (ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) L.push(I[i], I[i + 1], I[i + 2]);
  const yer = ad => new T.Vector3().setFromMatrixPosition(V.ibm[kemikAd.indexOf(ad)].clone().invert()), R = .036; for (const y of ['l', 'r']) { const s = yer('lowerarm_' + y), h = yer('hand_' + y), v = h.clone().sub(s), u = v.length(); v.divideScalar(u); for (let i = 0; i < n; i++) { if (!ok[i]) continue; a.fromBufferAttribute(P, i).sub(s); const x = a.dot(v), g = x / u; if (Math.abs(a.x) > .6 || g < -.1 || g > 1.02 || P.getX(i) * h.x < 0) continue; b.copy(v).multiplyScalar(x); c.copy(a).sub(b); const r = c.length(); if (r <= R || r > .14) continue; const k = lerp(1, .62, clamp((g + .1) / .6, 0, 1)) * 1; c.multiplyScalar((R + (r - R) * k) / r).add(b).add(s); P.setXYZ(i, c.x, c.y, c.z); } }
  const o = t.kol = new T.BufferGeometry(); for (const x in G.attributes) o.setAttribute(x, G.attributes[x]); o.setAttribute('position', P); o.setIndex(L); o.boundingSphere = G.boundingSphere; o.boundingBox = G.boundingBox; o.userData.bol = [[0, L.length], [0, L.length], [0, L.length]]; return o;
}
/** benim karakterim */
export const benim = () => takim(benimKod());
W.kiyafet = { takim, hazir, yukle };
