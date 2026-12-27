// Zombi modunun kaydı ve listesi: malzeme, merkez, araba, bölümler. Orman ve zombi dosyaları ancak oynanınca iner.
import { W } from './dunya.js';
import { kayit, kaydet } from './cekirdek.js';
import { GOREV } from './gorev.js';
import { HARITA } from './haritalar.js';
import { AG_MOD } from './ortak.js';

export const MALZEME = { odun: 'Odun', hurda: 'Hurda', kumas: 'Kumaş', yakit: 'Yakıt' };
/** merkezde kurulabilenler. b: bedel, en: en çok kaç tane (0 sınırsız), olcu: metre, kat: sekme, acik: ne işe yaradığı, gerek: önce kurulması gereken */
export const YAPI = {
  duvar: { ad: 'Duvar', m: 'mDuvar', kat: 'ev', b: { odun: 3 }, kenar: 1, acik: 'Evinin duvarı.' },
  pencere: { ad: 'Pencereli duvar', m: 'mPencere', kat: 'ev', b: { odun: 3, kumas: 1 }, kenar: 1, acik: 'Dışarıyı gösteren duvar.' },
  kapi: { ad: 'Kapı', m: 'mKapi', kat: 'ev', b: { odun: 3, hurda: 1 }, kenar: 1, acik: 'Evine girip çıkacağın geçit.' },
  zemin: { ad: 'Döşeme', m: 'mZemin', kat: 'ev', b: { odun: 2 }, olcu: [2, 2], yer: 1, acik: 'Ahşap yer döşemesi.' },
  cati: { ad: 'Çatı', m: 'mCati', kat: 'ev', b: { odun: 2 }, olcu: [2, 2], ust: 1, acik: 'İçeri girince saydamlaşır.' },
  yatak: { ad: 'Yatak', m: 'mYatak', kat: 'ev', b: { odun: 4, kumas: 5 }, en: 4, olcu: [1.2, 2.2], acik: 'Dinlenmiş çıkarsın: her yatak bölüme 10 fazla canla başlatır.' },
  sandik: { ad: 'Depo sandığı', m: 'sandik', kat: 'ev', b: { odun: 6, hurda: 4 }, en: 1, olcu: [1.4, 1], acik: 'Ölürsen topladıklarının yüzde 70’i kalır. Sandıksız yüzde 40’ı kalır.' },
  cit: { ad: 'Çit', m: 'mCit', kat: 'bolge', b: { odun: 2 }, kenar: 1, acik: 'Bölgenin sınırı.' },
  ates: { ad: 'Kamp ateşi', m: 'zAtes', kat: 'bolge', b: { odun: 5 }, en: 3, olcu: [1.4, 1.4], acik: 'Isıtır, aydınlatır. İlk ateş bölüme bir sargı kazandırır.' },
  bahce: { ad: 'Bahçe', m: 'mBahce', kat: 'bolge', b: { odun: 6, kumas: 2 }, en: 3, olcu: [2, 2], acik: 'Şifalı ot yetişir: her bahçe bölüme bir sargı verir.' },
  tezgah: { ad: 'Tezgâh', m: 'mTezgah', kat: 'bolge', b: { odun: 8, hurda: 6 }, en: 1, olcu: [2, 1], acik: 'Bölüme iki molotof ve fazladan mermiyle çıkarsın.' },
  jenerator: { ad: 'Jeneratör', m: 'jenerator', kat: 'bolge', b: { hurda: 14, yakit: 3 }, en: 1, olcu: [2, 1.4], acik: 'Lambaları çalıştırır. Araba montajı için gerekir.' },
  lamba: { ad: 'Lamba', m: 'lamba', kat: 'bolge', b: { hurda: 4 }, en: 6, olcu: [.8, .8], gerek: 'jenerator', acik: 'Jeneratör varken yanar.' },
  kule: { ad: 'Gözcü kulesi', m: 'mKule', kat: 'bolge', b: { odun: 18, hurda: 6 }, en: 1, olcu: [3.4, 2.6], acik: 'Bölümlerde yakındaki zombileri kenarda gösterir.' },
  garaj: { ad: 'Garaj', m: 'mGaraj', kat: 'bolge', b: { odun: 20, hurda: 12 }, en: 1, olcu: [4.6, 6.4], gerek: 'jenerator', acik: 'Kendi arabanı burada parça parça yaparsın.' }
};
/** arabanın aşamaları sırayla takılır */
export const ARABA = [
  { id: 'sasi', ad: 'Şasi', b: { hurda: 18 }, acik: 'Arabanın iskeleti.' },
  { id: 'motor', ad: 'Motor', b: { hurda: 16, yakit: 2 }, acik: 'Çalışır ama tekersiz yürümez.' },
  { id: 'teker', ad: 'Tekerler', b: { hurda: 10, kumas: 6 }, acik: 'Artık sürebilirsin.' },
  { id: 'kaporta', ad: 'Kaporta', b: { hurda: 22, kumas: 4 }, acik: 'Son Yol bölümünü açar. Rengini seçebilirsin.' },
  { id: 'zirh', ad: 'Zırh ve koç başı', b: { hurda: 26, odun: 6 }, acik: 'Daha dayanıklı olur, zombileri ezip geçer.' }
];
export const RENKLER = [['Kızıl', 0xa8332a], ['Orman', 0x4e6b45], ['Kum', 0xb39a6b], ['Gece', 0x2c3a4c], ['Kemik', 0xcfc8b6], ['Amber', 0xc98a2b]];
const ILK = { m: { odun: 12, hurda: 4, kumas: 3, yakit: 0 }, yapi: [], araba: { n: 0, renk: 0 }, top: 0 };
/** kayıttaki merkez; bozuk ya da eski kayıt eksik alanları varsayılanla tamamlar */
export function kamp() { const k = kayit.kamp ??= structuredClone(ILK); k.m = { ...ILK.m, ...k.m }; for (const a in MALZEME) k.m[a] = Math.max(0, Math.round(+k.m[a] || 0)); if (!Array.isArray(k.yapi)) k.yapi = []; k.araba = { ...ILK.araba, ...k.araba }; return k; }
export const yeter = b => { const m = kamp().m; return Object.entries(b).every(([k, n]) => m[k] >= n); };
export const harca = (b, yon = -1) => { const m = kamp().m; for (const k in b) m[k] = Math.max(0, m[k] + yon * b[k]); };
export const bedel = b => Object.entries(b).map(([k, n]) => `${n} ${MALZEME[k].toLocaleLowerCase('tr')}`).join(', ');
export const yapiSay = t => kamp().yapi.filter(y => y[0] === t).length;
export const arabaVar = ad => kamp().araba.n > ARABA.findIndex(a => a.id === ad);
export const kampKaydet = kaydet;
/** merkezdeki yapıların bölüme katkısı */
export const katki = () => ({ can: Math.min(4, yapiSay('yatak')) * 10, sargi: 2 + (yapiSay('ates') > 0) + Math.min(3, yapiSay('bahce')), molotof: yapiSay('tezgah') ? 2 : 0, mermi: yapiSay('tezgah') ? 1 : 0, kalan: yapiSay('sandik') ? .7 : .4, kule: yapiSay('kule') > 0 });

const L = [
  { id: 'z1', no: 1, ad: 'Uyanış', yer: 'Ormanın dibi', z: 300, yazi: 'Kampın basıldı, geriye sen kaldın. Eğilerek ilerle, çalılarda saklan, temiz bölgenin kapısına ulaş.' },
  { id: 'z2', no: 2, ad: 'Karanlık Kamp', yer: 'Terk edilmiş kulübeler', z: 420, yazi: 'Kapı elektriksiz açılmıyor. Kulübelerde iki sigorta bul, jeneratörü çalıştır. Gürültüsünü herkes duyar.' },
  { id: 'z3', no: 3, ad: 'Bataklık', yer: 'Yıkık köprü', z: 480, yazi: 'Köprü çökmüş. Üç kalas bul, köprüyü onar, öbür yakaya geç.' },
  { id: 'z4', no: 4, ad: 'Telsiz Kulesi', yer: 'Tepe', z: 480, yazi: 'Kuledeki telsizi çalıştır, yardım gelene kadar sürüye dayan, sonra konvoya yetiş.' },
  { id: 'z5', no: 5, ad: 'Son Yol', yer: 'Orman yolu', z: 260, araba: 1, yazi: 'Kendi arabanla sürünün içinden geç. Kaportası takılı bir araba gerekir.' }
];
export const ZBOLUM = L;
export const zAcik = g => g.id === 'zm' || (g.no === 1 || !!kayit.gorev['z' + (g.no - 1)]) && (!g.araba || arabaVar('kaporta'));
export const zNeden = g => g.no > 1 && !kayit.gorev['z' + (g.no - 1)] ? 'Önceki bölümü bitir' : g.araba && !arabaVar('kaporta') ? 'Önce arabanı yap' : g.yer;
let yuk; const yukle = () => yuk ??= import('./zombi/kur.js').then(m => { m.kur(HARITA, GOREV); return m; }).catch(e => { yuk = null; throw e; });
for (const g of [{ id: 'zm', ad: 'Merkez', yer: 'Temiz bölge', yazi: 'Evini kur, bölgeni büyüt, arabanı yap.', merkez: 1 }, ...L]) GOREV.push({ zor: 1, z: 300, ...g, zom: 1, harita: g.id, acik() { return zAcik(this); }, yukle });
export const zSira = id => GOREV.findIndex(g => g.id === id);
W.zkamp = kamp;
/** arkadaşla: bölümler ev sahibinin kaydına göre açılır, merkez ve araba ev sahibinindir, toplanan malzeme herkese gider */
AG_MOD.zombi = {
  ad: 'Zombi', sira: 1, zor: 1, harita: [...L.map(b => [b.id, `${b.no}. ${b.ad}`]), ['zm', 'Merkez']], acik: id => { const g = GOREV[zSira(id)]; return !!g && zAcik(g); },
  yazi: id => id === 'zm' ? 'Oda sahibinin merkezi. Birlikte kurarsınız, arkadaşların da malzeme verebilir.' : L.find(b => b.id === id)?.yazi || '',
  ek: id => id === 'zm' ? { kmp: kamp() } : id === 'z5' ? { ab: kamp().araba } : {},
  basla: m => { const i = zSira(m.harita); if (i < 0) return null; const A = m.ab, n = (v, u) => Number.isFinite(v) ? Math.max(0, Math.min(u, v | 0)) : 0; return [i, { ag: 1, kmp: m.kmp, ab: A && { n: Math.max(4, n(A.n, 5)), renk: n(A.renk, RENKLER.length - 1) } }]; }
};
