// Savaş hikâyesindeki kişilerin (Voskan, Rezan, Ahmet) kıyafeti: parçalar tek ağda birleşir. Oyuncu karakterlerinden ayrıdır, verisi yalnız bu hikâyede iner
import * as T from 'three';
import { b64, clamp } from '../cekirdek.js';
import { dokuAc, dokularHazir } from '../modeller.js';
import { acik, malzeme, Etek } from '../kiyafet.js';

const YUVA = {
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
const RENK_KUMAS = [['Özgün'], ['Siyah', '#26262a'], ['Lacivert', '#27324f'], ['Haki', '#5b5c3e'], ['Gri', '#6d7074'], ['Bordo', '#5e2329'], ['Kum', '#a08c6c'], ['Beyaz', '#d2d0c8']], RENK_SAC = [['Özgün'], ['Siyah', '#1d1a19'], ['Kahve', '#4a3122'], ['Kumral', '#8a6a45'], ['Sarı', '#c4a56c'], ['Beyaz', '#d9dce2'], ['Kızıl', '#7e3a20']];
/** renk yuvası: hangi parçayı boyar */
const RENK = { rSac: ['sac', RENK_SAC], rUst: ['ust', RENK_KUMAS], rDis: ['dis', RENK_KUMAS], rAlt: ['alt', RENK_KUMAS] };
const SIRA = [...Object.keys(YUVA), ...Object.keys(RENK)], coz = s => Object.fromEntries(SIRA.map((a, i) => [a, parseInt(s[i], 36)]));

let V = null, D = null, bekleyen = null;
export const yukle = () => bekleyen ??= import('../veri/savaskilik.js').then(async m => {
  D = { r: dokuAc(m.KILIKDOKU[matchMedia('(pointer:coarse)').matches ? 'k' : 'r'], true) }; D.r.wrapS = D.r.wrapT = T.ClampToEdgeWrapping; D.r.anisotropy = 4;
  await dokularHazir(); V = m.KILIKVERI; V.ibm = V.iskelet.ibm.map(m => new T.Matrix4().fromArray(m)); return true;
}).catch(e => { bekleyen = null; throw e; });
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

const gc = new Map();
/** Asker'e giydirilecek takım; veri inmemişse null */
export function takim(kod) {
  if (!V || !kod) return null; let t = gc.get(kod); if (!t) { const k = coz(kod); gc.set(kod, t = { ad: 'kilik' + kod, geo: birlestir(k), ibm: V.ibm, malzeme: () => malzeme(D), etek: k.dis === 1 || k.dis === 2 ? A => new Etek(A, V) : null }); } return t;
}
