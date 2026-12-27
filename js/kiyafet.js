// Karakterler ve kıyafet: seçilen parçalar tek ağda, tek çizimde birleştirilir. Veri (yaklaşık 2 MB) yalnız gerektiğinde iner
import * as T from 'three';
import { W } from './dunya.js';
import { b64, clamp, kayit, kaydet, lerp } from './cekirdek.js';
import { dokuAc, dokularHazir, LOD } from './modeller.js';
import { NOISE } from './karakter.js';

/** her yuvanın seçenekleri: [parça, ad]. Sıra kayda ve ağa yazılır, araya ekleme yapılmaz, sona eklenir */
export const YUVA = {
  yuz: ['Yüz', [['kar', 'Poyraz'], ['yelek', 'Tekin'], ['yagmur', 'Boran'], ['demir', 'Demir'], ['saha', 'Alp']]],
  sac: ['Saç', [['sac_kar', 'Dağınık diken'], ['sac_yelek', 'Geriye taralı'], ['sac_yagmur', 'Dalgalı'], ['sac_demir', 'Kısa'], ['sac_saha', 'Kırpık']]],
  sakal: ['Sakal', [['', 'Yok'], ['sakal_yelek', 'Bıyık ve keçi sakalı'], ['sakal_demir', 'Gür sakal']]],
  ust: ['Üst', [['', 'Üstsüz'], ['ust_balikci', 'Balıkçı kazak'], ['ust_gomlek', 'Gömlek, kravat'], ['ust_atlet', 'Kolsuz taktik']]],
  dis: ['Dış', [['', 'Yok'], ['dis_kar', 'Deri palto'], ['dis_yagmur', 'Uzun kaban'], ['dis_yelek', 'Yelek']]],
  alt: ['Pantolon', [['alt_siyah', 'Siyah'], ['alt_takim', 'Takım'], ['alt_haki', 'Kargo'], ['alt_kamu', 'Kamuflaj']]],
  ayak: ['Ayakkabı', [['ayak_klasik', 'Klasik'], ['ayak_kisa', 'Kısa bot'], ['ayak_haki', 'Arazi botu'], ['ayak_uzun', 'Uzun bot']]],
  el: ['El', [['', 'Üstsüz'], ['el_eldiven', 'Eldiven']]],
  kusam: ['Teçhizat', [['', 'Yok'], ['kusam_saha', 'Kemer ve cepler'], ['kusam_demir', 'Kılıf ve dizlik']]],
  taki: ['Takı', [['', 'Yok'], ['taki_kolye', 'Zincir ve saat']]],
  goz: ['Gözlük', [['', 'Yok'], ['goz_gozluk', 'İnce çerçeve']]]
};
/** 0 özgün renk; ötekiler [ad, doğrusal renk] */
const RK = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
export const RENK_KUMAS = [['Özgün'], ['Siyah', '#26262a'], ['Lacivert', '#27324f'], ['Haki', '#5b5c3e'], ['Gri', '#6d7074'], ['Bordo', '#5e2329'], ['Kum', '#a08c6c'], ['Beyaz', '#d2d0c8']], RENK_SAC = [['Özgün'], ['Siyah', '#1d1a19'], ['Kahve', '#4a3122'], ['Kumral', '#8a6a45'], ['Sarı', '#c4a56c'], ['Beyaz', '#d9dce2'], ['Kızıl', '#7e3a20']];
/** renk yuvası: hangi parçayı boyar */
export const RENK = { rSac: ['sac', RENK_SAC], rUst: ['ust', RENK_KUMAS], rDis: ['dis', RENK_KUMAS], rAlt: ['alt', RENK_KUMAS] };
const SIRA = [...Object.keys(YUVA), ...Object.keys(RENK)], say = a => (YUVA[a] ? YUVA[a][1] : RENK[a][1]).length;
const K = (yuz, sac, sakal, ust, dis, alt, ayak, el = 0, kusam = 0, taki = 0, goz = 0) => ({ yuz, sac, sakal, ust, dis, alt, ayak, el, kusam, taki, goz, rSac: 0, rUst: 0, rDis: 0, rAlt: 0 });
/** hazır karakterler; '' oyunun kendi askeri */
export const KARAKTER = [
  { id: '', ad: 'Operatör', yazi: 'Oyunun kendi askeri. Zırhı ve miğferi sabittir.' },
  { id: 'poyraz', ad: 'Poyraz', yazi: 'Beyaz saç, deri palto, siyah balıkçı kazak.', k: K(0, 0, 0, 1, 1, 0, 0) },
  { id: 'tekin', ad: 'Tekin', yazi: 'Gömlek, kravat, yelek ve ince çerçeveli gözlük.', k: K(1, 1, 1, 2, 3, 1, 0, 0, 0, 0, 1) },
  { id: 'boran', ad: 'Boran', yazi: 'Ayak bileğine inen kaban, dağınık koyu saç.', k: K(2, 2, 0, 1, 2, 0, 1) },
  { id: 'demir', ad: 'Demir', yazi: 'Gür sakal, zincir, kargo pantolon ve dizlik.', k: K(3, 3, 2, 0, 0, 2, 2, 0, 2, 1) },
  { id: 'alp', ad: 'Alp', yazi: 'Kolsuz taktik üst, kamuflaj, uzun botlar.', k: K(4, 4, 0, 3, 0, 3, 3, 1, 1) }
];
/** paltonun altında teçhizat kemeri kumaştan taşar, o yüzden takılmaz */
export const uyumlu = k => ({ ...k, kusam: k.dis === 1 || k.dis === 2 ? 0 : k.kusam });
export const kodla = k => k ? SIRA.map(a => k[a].toString(36)).join('') : '';
/** ağdan ya da kayıttan gelen kod; bozuksa null */
export function coz(s) { if (typeof s !== 'string' || s.length !== SIRA.length) return null; const k = {}; for (let i = 0; i < SIRA.length; i++) { const n = parseInt(s[i], 36); if (!(n >= 0 && n < say(SIRA[i]))) return null; k[SIRA[i]] = n; } return k; }
export const kodTemizle = s => coz(s) ? s : '';

// --- kayıt: seçili karakter ve her karakterin üstündekiler
const kar = () => kayit.kar && typeof kayit.kar === 'object' ? kayit.kar : kayit.kar = { id: '', g: {} };
export const secili = () => KARAKTER.find(c => c.id === kar().id) || KARAKTER[0];
export const giysi = (id = kar().id) => { const c = KARAKTER.find(c => c.id === id); return c?.k ? coz(kar().g?.[id]) || { ...c.k } : null; };
export const benimKod = () => kodla(giysi());
export function sec(id) { kar().id = id; kaydet(); }
export function giy(id, k) { (kar().g ??= {})[id] = kodla(k); kaydet(); }
export function sifirla(id) { delete kar().g?.[id]; kaydet(); }

// --- veri
let V = null, D = null, bekleyen = null;
export const hazir = () => !!V;
export const yukle = () => bekleyen ??= Promise.all([import('./veri/kiyafet.js'), import('./veri/kiyafetdoku.js')]).then(async ([a, b]) => {
  const tel = matchMedia('(pointer:coarse)').matches, d = b.KIYAFETDOKU; D = { r: dokuAc(tel ? d.k : d.r, true), n: LOD.uzak ? null : dokuAc(d.n) }; for (const t of [D.r, D.n]) if (t) { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = tel ? 4 : 8; }
  await dokularHazir(); V = a.KIYAFET; V.ibm = V.iskelet.ibm.map(m => new T.Matrix4().fromArray(m)); return true;
}).catch(e => { bekleyen = null; throw e; });
const acik = (y, A, k, s = 0) => { const a = new A(b64(y).buffer), n = a.length / k, o = new A(a.length); for (let j = 0, t = 0; j < k; j++) for (let i = 0, e = 0; i < n; i++) { e += a[t++]; o[i * k + j] = e << s; e = o[i * k + j] >> s; } return o; };
const pc = {}, parca = ad => pc[ad] ??= (() => { const m = V.parca[ad], u = acik(m.p, Uint16Array, 3, 2), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = u[i] / 65535 * m.ex + m.mn[i % 3]; return { n: m.n, P, N: acik(m.nr, Int8Array, 3, 1), C: acik(m.c, Uint8Array, 4), U: acik(m.u, Uint16Array, 2, 2), J: acik(m.j, Uint8Array, 4), W: acik(m.w, Uint8Array, 4), L: [m.i, ...m.l].map(s => acik(s, Uint16Array, 1)), bag: m.bag && acik(m.bag, Uint16Array, 1), m }; })();
const mask = {}, maske = (ic, dis) => { const s = V.maske[ic]?.[dis]; return s && (mask[ic + dis] ??= b64(s)); };

const oran = (h, ort) => RK(h).map((c, i) => c / Math.max(ort[i], .002));
/** seçilen parçaların tek ağı: görünmeyen (dışındakinin örttüğü) üçgenler atılır */
function birlestir(k) {
  const ad = a => YUVA[a][1][k[a]][0], yz = 'yuz_' + ad('yuz'), Y = parca(yz), P = [[yz], ['beden', Y.m.ten]];
  const giyen = ['ust', 'dis', 'alt', 'ayak', 'el', 'kusam', 'taki', 'goz'].map(ad).filter(Boolean), renk = r => { const h = RENK[r][1][k[r]][1]; return h && oran(h, parca(ad(RENK[r][0])).m.ort); }, sacR = k.rSac ? RK(RENK_SAC[k.rSac][1]) : parca('yuz_' + ad('sac').slice(4)).m.sac;
  P.push([ad('sac'), sacR]); if (k.sakal) P.push([ad('sakal'), k.rSac ? oran(RENK_SAC[k.rSac][1], RK('#5e4a3c')) : null]);
  for (const a of ['ust', 'dis', 'alt']) if (ad(a)) P.push([ad(a), renk('r' + a[0].toUpperCase() + a.slice(1))]); for (const a of ['ayak', 'el', 'kusam', 'taki', 'goz']) if (ad(a)) P.push([ad(a)]);
  const L = [[], [], []], B = []; let top = 0;
  for (const [n, tint] of P) {
    const p = parca(n), M = giyen.map(d => maske(n, d)).filter(Boolean), gizli = new Uint8Array(p.n); for (const m of M) for (let i = 0; i < p.n; i++) gizli[i] |= m[i >> 3] >> (i & 7) & 1;
    const y = new Int32Array(p.n).fill(-1); let s = 0; p.L.forEach((l, q) => { for (let i = 0; i < l.length; i += 3) { const a = l[i], b = l[i + 1], c = l[i + 2]; if (gizli[a] && gizli[b] && gizli[c]) continue; for (const v of [a, b, c]) { if (y[v] < 0) y[v] = s++; L[q].push(top + y[v]); } } }); B.push({ n, p, y, tint, bas: top }); top += s;
  }
  const g = new T.BufferGeometry(), A = { P: new Float32Array(top * 3), N: new Int8Array(top * 3), C: new Uint8Array(top * 4), U: new Uint16Array(top * 2), J: new Uint8Array(top * 4), W: new Uint8Array(top * 4) };
  for (const { n, p, y, tint, bas } of B) {
    const S = p.bag && p.m.yuz !== ad('yuz') ? parca('yuz_' + p.m.yuz) : null; // saç, sakal, gözlük başka yüze takılınca kafasına uyar
    for (let i = 0; i < p.n; i++) { if (y[i] < 0) continue; const o = bas + y[i], b = S && p.bag[i]; for (let j = 0; j < 3; j++) { A.P[o * 3 + j] = p.P[i * 3 + j] + (S ? Y.P[b * 3 + j] - S.P[b * 3 + j] : 0); A.N[o * 3 + j] = p.N[i * 3 + j]; A.C[o * 4 + j] = clamp(Math.sqrt(p.C[i * 4 + j] / 64 * (tint ? tint[j] : 1)) * 63.75, 0, 255); } A.C[o * 4 + 3] = p.C[i * 4 + 3]; A.U[o * 2] = p.U[i * 2]; A.U[o * 2 + 1] = p.U[i * 2 + 1]; for (let j = 0; j < 4; j++) { A.J[o * 4 + j] = p.J[i * 4 + j]; A.W[o * 4 + j] = p.W[i * 4 + j]; } }
  }
  g.setAttribute('position', new T.BufferAttribute(A.P, 3)); g.setAttribute('normal', new T.BufferAttribute(A.N, 3, true)); g.setAttribute('color', new T.BufferAttribute(A.C, 4, true)); g.setAttribute('uv', new T.BufferAttribute(A.U, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(A.J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(A.W, 4, true));
  const bol = []; let n = 0; for (const l of L) { bol.push([n, l.length]); n += l.length; } const I = new Uint16Array(n); L.forEach((l, i) => I.set(l, bol[i][0])); g.setIndex(new T.BufferAttribute(I, 1)); g.userData.bol = bol; g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// --- malzeme: köşe renginin saydamlığı yüzeyin türü (0 kumaş, .12 saç, .15-.5 deri ve metal, .66 ten, 1 göz)
const VARY = 'varying vec3 vB; varying float vK;';
function malzeme() {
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
class Etek {
  constructor(A) {
    this.A = A; const pel = A.kemik[1]; this.R = V.iskelet.etek.map(z => { const u = new T.Bone(), v = new T.Bone(); u.position.fromArray(z.p); u.quaternion.setFromRotationMatrix(MT.set(z.q[0], z.q[3], z.q[6], 0, z.q[1], z.q[4], z.q[7], 0, z.q[2], z.q[5], z.q[8], 0, 0, 0, 0, 1)); v.position.fromArray(z.p2); pel.add(u); u.add(v); return { u, v, q: u.quaternion.clone(), l: v.position.length(), y: v.position.clone().normalize(), p1: new T.Vector3(), o1: new T.Vector3(), p2: new T.Vector3(), o2: new T.Vector3() }; });
    this.kemik = this.R.flatMap(r => [r.u, r.v]); const I = n => A.kemik[A.constructor.kemikAd.indexOf(n)]; this.bacak = ['l', 'r'].map(y => ['thigh_', 'calf_', 'foot_'].map(n => I(n + y))); this.ilk = true; this.B = this.bacak.map(() => [new T.Vector3(), new T.Vector3(), new T.Vector3()]);
  }
  sil() { for (const r of this.R) r.u.removeFromParent(); }
  it(p, k) { for (const L of this.B) for (let i = 0; i < 2; i++) { const s = L[i]; d.copy(L[i + 1]).sub(s); const t = clamp(e.copy(p).sub(s).dot(d) / Math.max(1e-6, d.lengthSq()), 0, 1); e.copy(s).addScaledVector(d, t); const r = (i ? lerp(.085, .07, t) : lerp(.125, .09, t)) * k, u = p.distanceTo(e); if (u < r && u > 1e-4) p.add(d.copy(p).sub(e).multiplyScalar(r / u - 1)); } if (p.y < .05) p.y = .05; }
  guncel(dt) {
    const s = this.A.kok.scale.y, pel = this.A.kemik[1]; this.bacak.forEach((L, i) => L.forEach((k, j) => k.getWorldPosition(this.B[i][j]))); dt = Math.min(dt, .04); const F = Math.exp(-dt * 3.4), yay = 1 - Math.exp(-dt * 7);
    for (const r of this.R) {
      r.u.quaternion.copy(r.q); r.v.quaternion.identity(); r.u.updateWorldMatrix(false, false); r.u.getWorldPosition(a); r.u.getWorldQuaternion(q); const l = r.l * s; b.copy(r.y).applyQuaternion(q); // b: duruştaki yön
      if (this.ilk || r.p1.distanceToSquared(a) > 1) { r.p1.copy(a).addScaledVector(b, l); r.p2.copy(r.p1).addScaledVector(b, l); r.o1.copy(r.p1); r.o2.copy(r.p2); }
      for (const [p, o, n] of [[r.p1, r.o1, 1], [r.p2, r.o2, 2]]) { c.copy(p).sub(o).multiplyScalar(F).clampLength(0, .12); o.copy(p); p.add(c); p.y -= 9.8 * dt * dt * 1.4; p.lerp(c.copy(a).addScaledVector(b, l * n), yay * (n === 1 ? .55 : .25)); }
      for (let k = 0; k < 2; k++) { this.it(r.p1, s * 1.06); r.p1.sub(a).setLength(l).add(a); this.it(r.p2, s * 1.12); r.p2.sub(r.p1).setLength(l).add(r.p1); }
      ASAGI.copy(r.p1).sub(a).normalize(); c.setFromMatrixPosition(r.u.matrixWorld); qw.setFromUnitVectors(b, ASAGI).multiply(q); pel.getWorldQuaternion(q); r.u.quaternion.copy(q.invert().multiply(qw)); c.copy(r.y).applyQuaternion(qw); ASAGI.copy(r.p2).sub(r.p1).normalize(); q.setFromUnitVectors(c, ASAGI).multiply(qw); r.v.quaternion.copy(qw.invert().multiply(q)); r.u.updateMatrixWorld(true);
    } this.ilk = false;
  }
}

const gc = new Map();
/** Asker'e giydirilecek takım; veri inmemişse ya da kod boşsa null (oyunun kendi askeri) */
export function takim(kod) {
  const k = V && coz(kod); if (!k) return null; const u = uyumlu(k), ad = kodla(u); let t = gc.get(ad);
  if (!t) { t = { ad, geo: birlestir(u), ibm: V.ibm, malzeme, etek: u.dis === 1 || u.dis === 2 ? A => new Etek(A) : null }; gc.set(ad, t); if (gc.size > 12) { const [x, y] = gc.entries().next().value; gc.delete(x); y.geo.dispose(); y.kol?.dispose(); } } return t;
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
