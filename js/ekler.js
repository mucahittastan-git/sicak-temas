// Silah eklentileri: katalog, silaha göre takılma yerleri, etkili değerler ve birleşik model
import * as T from 'three';
import { MODEL } from './veri/esyalar.js';
import { EKM } from './veri/ekler.js';
import { geoAc, metalMal, silahMesh } from './modeller.js';
import { SILAH, ALINAN } from './silah.js';

export const YUVA = ['goz', 'uc', 'alt', 'sar'], YUVA_AD = { goz: 'Nişangâh', uc: 'Namlu', alt: 'Kabza', sar: 'Şarjör' };
/** b: parça bedeli, f: silah değerlerini değiştirir */
export const EK = {
  nokta: { y: 'goz', ad: 'Kırmızı nokta', acik: 'Nişan daha açık, dağılma %15 az', b: 1, f: S => { S.sp *= .85; } },
  durbun: { y: 'goz', ad: '3x dürbün', acik: 'Yakınlaştırır, menzil %25 uzar', b: 2, f: S => { S.uz *= 1.25; S.durbun = 26; } },
  susturucu: { y: 'uc', ad: 'Susturucu', acik: 'Ses çok az yayılır, hasar %8 düşer', b: 2, f: S => { S.ses = Math.max(6, S.ses * .24); S.h *= .92; S.sus = 1; } },
  fren: { y: 'uc', ad: 'Alev gizleyen', acik: 'Tepme %30 azalır', b: 1, f: S => { S.tep *= .7; } },
  dikey: { y: 'alt', ad: 'Dikey kabza', acik: 'Tepme %20 azalır', b: 1, f: S => { S.tep *= .8; } },
  acili: { y: 'alt', ad: 'Açılı kabza', acik: 'Dağılma %20 azalır', b: 1, f: S => { S.sp *= .8; } },
  genis: { y: 'sar', ad: 'Geniş şarjör', acik: 'Üçte bir fazla mermi, doldurma %10 uzar', b: 2, f: S => { S.s = Math.round(S.s * 4 / 3); if (!S.tek) S.d *= 1.1; } },
  cekme: { y: 'sar', ad: 'Hızlı şarjör', acik: 'Doldurma %25 kısalır', b: 1, f: S => { S.d *= .75; } }
};
/** takılma yerleri. goz ve alt [y, z]; uc namlu ekseni y; sar [y, z, açı, en, derinlik] (şarjörün alt ucu); ek: takılabilenler */
const YER = {
  karabina: { goz: [.095, .04], uc: .052, alt: [.026, .3], sar: [-.108, .121, -14, .026, .056], ek: ['durbun', 'susturucu', 'fren', 'dikey', 'acili', 'genis', 'cekme'] },
  susturuculu: { goz: [.095, .04], alt: [.026, .3], sar: [-.108, .121, -14, .026, .056], ek: ['durbun', 'dikey', 'acili', 'genis', 'cekme'] },
  makineli: { goz: [.098, .04], uc: .052, alt: [.034, .225], sar: [-.16, .139, -6, .024, .034], ek: ['durbun', 'susturucu', 'fren', 'dikey', 'genis', 'cekme'] },
  kompakt: { uc: .055, alt: [.026, .24], sar: [-.109, -.111, -8, .026, .058], ek: ['susturucu', 'fren', 'dikey', 'acili', 'genis', 'cekme'] },
  uclu: { uc: .052, alt: [.027, .36], sar: [-.129, .118, -10, .026, .056], ek: ['susturucu', 'fren', 'dikey', 'acili', 'genis', 'cekme'] },
  yari: { uc: .053, sar: [-.09, .111, -6, .028, .07], ek: ['susturucu', 'fren', 'genis', 'cekme'] },
  keskin: { uc: .055, sar: [-.055, .09, 0, .026, .07], ek: ['susturucu', 'genis', 'cekme'] },
  pompali: { goz: [.077, .03], sar: 'tup', ek: ['nokta', 'genis'] },
  otopompa: { alt: [.018, .3], sar: [-.114, .115, 0, .03, .05], ek: ['acili', 'cekme'] },
  agirmak: { goz: [.109, .06], uc: .062, sar: [-.11, .09, 0, .1, .1, .05], ek: ['nokta', 'durbun', 'fren', 'cekme'] },
  altipatlar: { goz: [.07, .03], ek: ['nokta'] },
  mikro: { goz: [.09, .045], uc: .052, sar: [-.155, .0225, 4, .022, .032], ek: ['nokta', 'susturucu', 'genis', 'cekme'] },
  tabanca: { goz: [.067, .01], uc: .052, sar: [-.074, -.0155, 12, .028, .044], ek: ['nokta', 'susturucu', 'genis', 'cekme'] }
};
export const uygun = ad => YER[ad]?.ek || [];
/** takılı eklenti listesinin tek sayı karşılığı: ağdan gönderilir, önbellek anahtarıdır */
const SIRA = Object.keys(EK); export const kodla = L => L.reduce((s, a) => s | 1 << SIRA.indexOf(a), 0);
/** kodu listeye çevirir; silaha uymayanı ve aynı yuvaya ikinciyi atar */
export const coz = (ad, kod) => { const dolu = {}; return uygun(ad).filter(a => (kod >> SIRA.indexOf(a) & 1) && !dolu[EK[a].y] && (dolu[EK[a].y] = 1)); };
/** eklentili değerler; asıl tablo değişmez, düşmanlar da onu kullanıyor */
export const etkin = (ad, kod = 0) => { const S = { ...SILAH[ad], ...ALINAN[ad] }; for (const a of coz(ad, kod)) EK[a].f(S); return S; };

const onb = new Map(), v = new T.Vector3(), n = new T.Vector3();
/** eklentiler silahla tek parça olur, çizim sayısı artmaz */
function birlestir(ad, L, d) {
  const G = silahMesh(ad).mesh.geometry, Y = YER[ad], P = [], N = [], C = [], I = [], ek = (g, m, at) => { const b = P.length / 3, p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color, nm = m && new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } P.push(v.x, v.y, v.z); N.push(n.x * 127, n.y * 127, n.z * 127); C.push(c.array[i * 4], c.array[i * 4 + 1], c.array[i * 4 + 2], c.array[i * 4 + 3]); } const x = g.index.array, son = g.userData.bol?.[0][1] ?? x.length; for (let i = 0; i < son; i += 3) if (!at || !(at(x[i]) && at(x[i + 1]) && at(x[i + 2]))) I.push(b + x[i], b + x[i + 1], b + x[i + 2]); };
  const gp = G.attributes.position, eski = L.includes('durbun') && d.goz; ek(G, null, eski ? i => gp.getY(i) > d.goz - .0225 && gp.getZ(i) > Y.goz[1] - .03 && gp.getZ(i) < Y.goz[1] + .03 : null); // dürbün, silahın kendi nişangâhının yerine geçer
  const yeni = { ...d }, M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), bir = new T.Vector3(1, 1, 1);
  for (const a of L) {
    const y = EK[a].y, tup = a === 'genis' && Y.sar === 'tup', D = EKM[tup ? 'tup' : a]; bir.set(1, 1, 1); q.identity();
    if (y === 'goz') { v.set(0, Y.goz[0], Y.goz[1]); yeni.goz = Y.goz[0] + D.goz; } else if (y === 'uc') { v.set(0, Y.uc, d.namlu - .008); const k = ad === 'agirmak' ? 1.5 : ad === 'tabanca' || ad === 'mikro' ? .82 : 1; bir.set(k, k, k); yeni.namlu = d.namlu + D.uc * k; }
    else if (y === 'alt') v.set(0, Y.alt[0], Y.alt[1]); else if (tup) v.set(0, .032, .5); else { const [yy, z, aci, en, de, x = 0] = Y.sar; v.set(x, yy, z); q.setFromEuler(e.set(aci * Math.PI / 180, 0, 0)); bir.set(en / .026, 1, de / .056); }
    ek(geoAc(D), M.compose(v.clone(), q, bir));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return { g, d: yeni };
}
const pg = {};
/** silaha takılmayan parçalar: kalkan, yanan şişe */
export const parcaMesh = ad => { const m = new T.Mesh(pg[ad] ??= geoAc(EKM[ad]), metalMal); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 1; return m; };
/** silahın modeli ve tutma noktaları; kod 0 ise düz silah */
export function ekliMesh(ad, kod = 0) {
  const L = kod ? coz(ad, kod) : []; if (!L.length) return silahMesh(ad); const k = ad + kodla(L); let b = onb.get(k); if (!b) onb.set(k, b = birlestir(ad, L, MODEL.silah[ad]));
  const mesh = new T.Mesh(b.g, metalMal); mesh.castShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; return { mesh, d: b.d };
}
