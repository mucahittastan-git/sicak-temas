// Zombi bölümlerinin haritaları ve adımları
import { PI, TAU, uz } from '../cekirdek.js';
import { Orman, zar } from './orman.js';
const A = 'zAksak', K = 'zKosar', C = 'zCigirtkan', D = 'zDev';

/** temiz bölgenin çit hattı: x'te, z0 yüksekliğinde açıklık */
function kapi(h, x, z0, acik = 3) { const Dz = h.d / 2; for (const s of [-1, 1]) for (let z = z0 + s * (acik / 2 + 1); Math.abs(z) < Dz + 1; z += s * 2) h.esya('mCit', x, z, PI / 2); for (const s of [-1, 1]) { h.lamba(x + .9, z0 + s * (acik / 2 + .7), -PI / 2, 0xffd9a0, 46); h.esya('cuval', x + 1.2, z0 + s * (acik / 2 + 2.6), PI / 2); } h.esya('zBarikat', x - 2.4, z0 - acik / 2 - 1.4, .5); h.esya('mKule', x + 4.4, z0 - 5.4, PI / 2); h.esya('zCadir', x + 5, z0 + 6, .7); }
const enkaz = (h, x, z, a) => h.arama('enkaz', 'aEnkaz', x, z, a, { renk: 0xffffff });
const canta = (h, x, z) => h.arama('canta', 'zCanta', x, z, (x * 7 + z * 3) % 6);
const yigin = (h, x, z, a = 0) => h.arama('odun', 'zOdun', x, z, a);
const cadir = (h, x, z, a = 0) => h.arama('cadir', 'zCadir', x, z, a);
const fici = (h, x, z) => { h.arama('fici', 'mFici', x, z, x); h.esya('mFici', x + .8, z + .3, z); };
const kasa = (h, x, z, a = 0) => h.arama('kasa', 'sandik', x, z, a);
/** ormana dağılmış kaya, kütük, kesik: patikadan uzak, tohumlu */
function dagit(h, n) { const r = zar(h.B.tohum * 11 + 3), W = h.w / 2 - 2, Dz = h.d / 2 - 2; for (let i = 0, k = 0; i < n * 6 && k < n; i++) { const x = (r() * 2 - 1) * W, z = (r() * 2 - 1) * Dz, t = r(), a = r() * TAU; if (h.yolUz(x, z) < 2.6 || h.acikta(x, z, .5) || h.suda(x, z, 2) || h.f.e.some(b => uz(x, z, b.x, b.z) < b.r + 1.6)) continue; k++; const ad = t < .3 ? 'zKutuk' : t < .55 ? 'zKaya' : t < .75 ? 'zKayaB' : 'zKesik'; h.esya(ad, x, z, a, { s: .85 + r() * .35, renk: ad.startsWith('zKaya') ? 0xc9cdc6 : 0xffffff }); } }

export const HARITALAR = {
  z1(kal) {
    const h = new Orman({ w: 112, d: 42, isik: 'orman', tohum: 41, yol: [[-54, 5], [-46, 4], [-36, -3], [-25, 6], [-12, 8], [0, -4], [14, -9], [26, 0], [37, 5], [46, 1], [58, 1]], dal: [[[-25, 6], [-30, 14]], [[14, -9], [20, -17]]], acik: [[-48, 5, 5], [-12, 8, 5.5], [14, -9, 5.5], [-30, 15, 3], [20, -17, 2.6], [51, 1, 9]] }, kal);
    cadir(h, -50.5, 1.5, .6); h.ates(-47.4, 7.4, 14); canta(h, -45.2, 8.2); h.esya('zKutuk', -49, 9.6, .2); yigin(h, -30.5, 15.5, .7); canta(h, -28.6, 16.8);
    cadir(h, -15, 11, 2.2); cadir(h, -9.4, 11.6, -.9); h.esya('zAtes', -12, 8.6); kasa(h, -8.6, 5.2, .5); h.esya('zKutuk', -12.6, 5.6, .1); enkaz(h, 13.4, -10.6, .7); h.esya('zBarikat', 17.4, -6.8, -.5); fici(h, 10.6, -12.2); canta(h, 20.4, -17.8); yigin(h, 37.5, 9.6, .2); h.esya('zTabela', 27.5, 2.2, .3); kapi(h, 45, 1);
    dagit(h, 26); h.kapiKoy('cik', 45, 1, 3, PI / 2, 2.2); h.nokta = { bas: [-52.5, 5.2], cikis: [50, 1, 2.4], ek: 7, anahtar: [[21.4, -15.6]], zombi: [[A, -34, -4], [A, -25, 9, 'dur'], [A, -13, 7.4, 'ye'], [A, -10.4, 9.4, 'ye'], [A, -5, 1], [K, 3, -3], [A, 12, -7.4, 'ye'], [A, 16, -11, 'dur'], [A, 20, -14], [C, 26, 3], [A, 33, 1], [A, 36, 7], [K, 39, 3, 'dur'], [A, -30, 12.6, 'dur']] }; return h.bitir();
  },
  z2(kal) {
    const h = new Orman({ w: 104, d: 46, isik: 'orman', tohum: 73, yol: [[-52, -8], [-40, -9], [-28, -2], [-14, -4], [0, 2], [12, 0], [26, 4], [38, 2], [54, 2]], dal: [[[-14, -4], [-16, 10]], [[0, 2], [2, -13]], [[12, 0], [15, 13]]], acik: [[-16, 12, 6], [2, -14, 6], [15, 14, 6], [0, 1, 5], [28, 4, 5.5], [48, 2, 9]] }, kal);
    h.kulube(-16, 13, 6, 4, 'k'); h.kulube(2, -15, 6, 4, 'g'); h.kulube(15, 15, 4, 4, 'k'); h.esya('mYatak', -18.2, 13.6, 0); kasa(h, -13.8, 14.2, 0); h.esya('mTezgah', 2, -16.4, 0); canta(h, 4.2, -14.2); h.esya('mYatak', 14, 15.8, 0); canta(h, 16.2, 13.9);
    h.ates(0, 1.4, 30); h.esya('zKutuk', 1.6, 4.2, .2); yigin(h, -9.8, 12.6, PI / 2); fici(h, 7, -12.6); enkaz(h, -30.4, 1.6, 1.1); cadir(h, -39, -13.4, .4); kasa(h, 21, 14, .3); h.esya('jenerator', 28, 7.6, 0); h.esya('mFici', 30.2, 7.4, 1); h.esya('zBarikat', 33.8, -1.2, .4); enkaz(h, 33, 9.8, 2.6); canta(h, -2.6, -11); yigin(h, 24, -6, .5); kapi(h, 41, 2); dagit(h, 22); h.kapiKoy('cik', 41, 2, 3, PI / 2, 2.2);
    h.nokta = { bas: [-49.5, -8.4], ek: 5, cikis: [46, 2, 2.4], sigorta: [[-17, 12.2], [.4, -14], [15, 13.9]], jen: [28, 6], zombi: [[A, -38, -8], [A, -28, -5, 'dur'], [A, -16, 8.2], [A, -12.4, 9, 'ye'], [K, -18.4, 8], [A, -15, 13.6, 'dur'], [A, -4, 0], [A, 1.6, -1.6, 'ye'], [C, 3.4, 3.2, 'dur'], [A, 2, -10.6], [A, 5.4, -9.4, 'ye'], [A, 1.6, -15.2, 'dur'], [K, 12, 9.6], [A, 17.6, 10.8, 'dur'], [D, 25, 1], [A, 30, 3, 'ye'], [A, 34, 5], [K, 36, 0, 'dur']] }; return h.bitir();
  },
  z3(kal) {
    const h = new Orman({ w: 116, d: 44, isik: 'ormansafak', tohum: 97, su: [14, 0, 9, 46], yol: [[-58, 0], [-46, 4], [-34, -4], [-20, -3], [-6, 3], [6, 1], [22, 1], [32, -6], [42, 2], [60, 2]], dal: [[[-34, -4], [-36, -16]], [[-20, -3], [-16, 14]], [[-6, 3], [0, -14]], [[22, 1], [26, 14]]], acik: [[-36, -16, 4], [-16, 15, 4.5], [0, -15, 4.5], [5, 1, 4], [24, 1, 4], [26, 15, 4], [52, 2, 8.5]] }, kal);
    enkaz(h, -37, -17.4, .3); yigin(h, -33.6, -14.4, .4); cadir(h, -18.4, 17, 2); canta(h, -13.8, 16.6); kasa(h, -1.6, -16.8, .4); fici(h, 2.6, -16.4); h.esya('zKesik', 1.4, -12.6, 0); canta(h, 7.2, 6.4); cadir(h, 27.6, 17, -1.2); yigin(h, 23.4, 16.4, 0); enkaz(h, 33, -9.6, 1.9); canta(h, 38.6, 6.4); h.ates(-16, 14.4, 10); kapi(h, 46.5, 2); dagit(h, 26);
    const S = h.B.su, bas = S[0] - S[2] / 2 + .3, son = S[0] + S[2] / 2 - .3; h.nokta.suE = h.f.ekle(S[0], 0, (son - bas) / 2, h.d / 2 + 1, .5, { tip: 'beton', siperYok: 1 }); h.kopruYeri = [14, 1];
    Object.assign(h.nokta, { bas: [-55.5, .4], ek: 6, cikis: [51.5, 2, 2.4], kalas: [[-35, -13.4], [-17.4, 12.8], [-.8, -12.8]], kopru: [8.4, 1], zombi: [[A, -44, 2], [A, -34, -7, 'dur'], [K, -37.6, -12.8], [A, -33, -17, 'ye'], [A, -24, -2], [A, -18, 8], [A, -14.4, 13, 'ye'], [K, -13, 17, 'dur'], [C, -7, 5], [A, -3, -8], [A, .6, -17, 'ye'], [K, 3.6, -13.6, 'dur'], [A, 4, 4, 'dur'], [A, 24, 3], [A, 26, 12.6, 'ye'], [K, 28.4, 14], [D, 32, -4], [A, 36, -4, 'ye'], [A, 40, 0], [K, 42, 5, 'dur']] }); return h.bitir();
  },
  z4(kal) {
    const h = new Orman({ w: 100, d: 48, isik: 'orman', tohum: 131, yol: [[-50, 12], [-38, 10], [-26, 4], [-14, 6], [0, 0], [14, -4], [28, 2], [40, -6], [52, -6]], dal: [[[-26, 4], [-30, -12]], [[0, 0], [4, 18]]], acik: [[0, 0, 10], [-30, -13, 4], [4, 19, 3.5], [28, 2, 4], [46, -6, 8]] }, kal);
    h.esya('telsizKule', 0, -3.6, 0); h.esya('mTezgah', 2.6, -1.4, PI); for (const [x, z, a] of [[-6.6, -3, PI / 2], [-6.4, 3.4, PI / 2], [6.6, 3, PI / 2], [6.8, -3.4, PI / 2], [-2.6, 6.4, 0], [2.8, 6.6, 0], [-2.8, -7.4, 0]]) h.esya('cuval', x, z, a); h.lamba(-4.4, 5.4, 2, 0xffd9a0, 50); h.lamba(5, -6, 5, 0xffd9a0, 50); kasa(h, -4.6, -5, .3); kasa(h, 5, 5, .1); cadir(h, -31.6, -14.6, .5); canta(h, -27.4, -13); yigin(h, 5.6, 20, .3); enkaz(h, 1.6, 20.6, 1); enkaz(h, 29.6, 4.6, .4); fici(h, 25.4, 4.4); canta(h, -13, 9.8); yigin(h, 17, -8, .2); kapi(h, 40.5, -6); dagit(h, 22); h.kapiKoy('cik', 40.5, -6, 3, PI / 2, 2.2);
    h.nokta = { bas: [-47.5, 11.8], ek: 6, cikis: [45.5, -6, 2.4], telsiz: [2.6, .2], dogus: [[-34, 6], [-20, -14], [-14, 20], [18, 16], [30, -14], [34, 8], [4, -21]], zombi: [[A, -36, 8], [A, -28, 6, 'dur'], [K, -29, -10], [A, -32, -12.4, 'ye'], [A, -20, 5], [C, -12, 4, 'dur'], [A, -5, 1, 'ye'], [A, 3, 4], [A, 5.4, 16.4, 'ye'], [K, 10, -4], [A, 1, -7.2, 'dur'], [A, 20, 0], [D, 27, 0], [A, 31, 3, 'ye']] }; return h.bitir();
  },
  z5(kal) {
    const h = new Orman({ w: 330, d: 36, isik: 'ormansafak', tohum: 171, seyrek: 1.14, yolG: 2.5, yol: [[-166, 2], [-146, 4], [-126, -6], [-104, -7], [-84, 6], [-62, 7], [-42, -5], [-20, -8], [2, 5], [24, 7], [46, -6], [68, -7], [90, 6], [112, 6], [132, -3], [168, -2]], acik: [[-156, 3, 6], [-104, -7, 5], [-20, -8, 5], [46, -6, 5], [90, 6, 5], [156, -2, 9]] }, kal);
    for (const [x, z, a] of [[-126, -1.2, 1.3], [-81, 10.4, 1.8], [-41, -.6, 1.4], [4, .9, .2], [27, 11.4, 1.5], [70, -2.4, 1.3], [112, 10.6, 1.7]]) h.esya('aEnkaz', x, z, a); for (const [x, z] of [[-104, -2], [-61, 2.2], [-19, -3.2], [24, 2.2], [91, 1.4], [131, -8]]) h.esya('zKayaB', x, z, x); h.lamba(-154, 7.8, PI, 0xffd9a0, 40); kapi(h, 150, -2, 5); dagit(h, 40);
    h.nokta = { bas: [-159, 5.4], cikis: [157, -2, 4], araba: [-156, 2.6, PI / 2], engel: [[-116, -6.6, 1.5], [-73, 6.6, 1.5], [-31, -6.6, 1.5], [13, 6, 1.5], [57, -6.5, 1.5], [101, 6, 1.5]], zombi: [] }; return h.bitir();
  },
  zm(kal) {
    const h = new Orman({ w: 46, d: 38, isik: 'ormangun', temiz: 1, tohum: 211, yol: [[-24, 14], [-14, 13], [0, 14], [24, 14]], acik: [[-8, -2, 19], [10, -3, 18]] }, kal), W = 21, Dz = 17; h.merkez = 1;
    for (let x = -W + 1; x < W; x += 2) { h.esya('mCit', x, -Dz, 0); if (Math.abs(x) > 2) h.esya('mCit', x, Dz, 0); } for (let z = -Dz + 1; z < Dz; z += 2) for (const s of [-1, 1]) h.esya('mCit', s * W, z, PI / 2); h.lamba(-2.8, Dz - .8, PI, 0xffd9a0, 30); h.esya('zTabela', 3.4, Dz - .8, PI); h.nokta = { bas: [0, 11.5], alan: [W - 1, Dz - 1] }; h.B.cali = []; return h.bitir();
  }
};
/** adımlar. git: [x,z,r], topla: kaç tane neyi nereden, kullan: basılı tutulan iş, dayan: saniye */
export const ADIM = {
  z1: [{ ad: 'Sessizce ilerle', yazi: 'Patikayı izle. C ile eğil, çalıların içinde görünmezsin.|Patikayı izle. EĞİL’e bas, çalıların içinde görünmezsin.', git: [-36, -3, 4] }, { ad: 'Dikkatlerini dağıt', yazi: 'G ile şişe at: sese giderler. Arkalarından E ile bıçakla.|Şişe at: sese giderler. Arkalarına geçince BIÇAKLA çıkar.', git: [2, -5, 4.5] }, { ad: 'Anahtarı bul', yazi: 'Kapı kilitli. Nöbetçinin çantası güneydeki açıklıkta kalmış.', topla: { ad: 'Anahtar', yer: 'anahtar', n: 1, esya: 'zCanta', s: 1 }, ac: 'cik' }, { ad: 'Temiz bölgeye ulaş', yazi: 'Işıklı kapı patikanın sonunda.', cikis: 1 }],
  z2: [{ ad: 'Sigortaları bul', yazi: 'Üç kulübeden ikisi yeter. İçeride zombi olabilir.', topla: { ad: 'Sigorta', yer: 'sigorta', n: 2, esya: 'kutuElektrik' } }, { ad: 'Jeneratörü çalıştır', yazi: 'Gürültü bütün kampı toplar. Kapı 25 saniyede açılır.', kullan: { yer: 'jen', ad: 'ÇALIŞTIR', sn: 3, ses: 34, dongu: 'jenerator' } }, { ad: 'Kapı açılana kadar dayan', yazi: 'Jeneratörün gürültüsüne geliyorlar.', dayan: 25, suru: 7, ac: 'cik' }, { ad: 'Kapıya koş', yazi: 'Kapı açık, temiz bölgeye geç.', cikis: 1 }],
  z3: [{ ad: 'Kalas topla', yazi: 'Köprü için üç kalas gerek. İşaretli yerlere bak.', topla: { ad: 'Kalas', yer: 'kalas', n: 3, esya: 'zOdun', s: .6 } }, { ad: 'Köprüyü onar', yazi: 'Çekiç sesi duyulur, çevreni temizle.', kullan: { yer: 'kopru', ad: 'ONAR', sn: 6, ses: 15, cekic: 1 }, kopru: 1 }, { ad: 'Temiz bölgeye ulaş', yazi: 'Köprüden geç, patikanın sonundaki kapıya git.', cikis: 1 }],
  z4: [{ ad: 'Kuleye ulaş', yazi: 'Telsiz tepedeki kulede.', git: [0, 1, 7] }, { ad: 'Telsizi çalıştır', yazi: 'Önce çevreyi temizle. Telsiz açılınca hepsi duyar.', kullan: { yer: 'telsiz', ad: 'YAYINA BAŞLA', sn: 4, ses: 30 } }, { ad: 'Sürüye dayan', yazi: 'Konvoy yolda. Kum torbalarının arkasında kal.', dayan: 70, suru: 13, ac: 'cik', son: 'Konvoy doğu kapısında bekliyor' }, { ad: 'Konvoya yetiş', yazi: 'Doğu kapısı açıldı.', cikis: 1 }],
  z5: [{ ad: 'Arabana bin', yazi: 'Bin ve doğuya sür.', bin: 1 }, { ad: 'Temiz bölgeye sür', yazi: 'Barikatları kır, durma. Durursan sararlar.', cikis: 1, suruYol: 1 }]
};
