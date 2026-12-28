// Seslendirme: repliklerin sesi bölüm paketlerinden okunur, yalnızca sırası gelen söz çözülür. Kaydı olmayan söz altyazı olarak kalır.
import { W } from './dunya.js';
import { SOZ } from './veri/sozler.js';
import { b64, kayit, uz } from './cekirdek.js';
import { ses } from './ses.js';
/** sözün anahtarı: konuşan ve metin (uretim/seslendir.py aynısını hesaplar) */
export const anahtar = (kim, soz) => { let h = 5381; for (const c of new TextEncoder().encode(kim + '|' + soz)) h = (h * 33 ^ c) >>> 0; return h.toString(36); };
const yer = new Map(), paket = {}, cozuk = new Map(); for (const [p, L] of Object.entries(SOZ)) for (const [k, b, e, s] of L) if (!yer.has(k)) yer.set(k, { p, b, e, s });
/** oyunda konuşma kaydı var mı */
export const sesli = Object.keys(SOZ).length > 0;
/** paketi indirir; paket yoksa hemen döner */
export const paketAc = p => !SOZ[p]?.length ? Promise.resolve() : paket[p]?.is ?? (paket[p] = { is: import(`./veri/soz-${p}.js`).then(m => { paket[p].v = b64(m.V); }).catch(() => { delete paket[p]; }) }).is;
export const paketBirak = tut => { for (const p in paket) if (p !== 'genel' && p !== tut) delete paket[p]; cozuk.clear(); };
/** sözü çalmaya hazırlar */
export function hazirla(k) { const y = yer.get(k), v = y && paket[y.p]?.v; if (!v || cozuk.has(k) || kayit.ayar.soz === 0) return; const c = { s: y.s }; cozuk.set(k, c); ses.coz(v.slice(y.b, y.e).buffer).then(b => { c.b = b; }).catch(() => { c.yok = 1; }); if (cozuk.size > 24) cozuk.delete(cozuk.keys().next().value); }
/** 0: ses yok, -1: henüz çözülüyor, >0: süresi */
export const hazir = k => { const c = cozuk.get(k); return !c || c.yok || !ses.hazir ? 0 : c.b ? c.b.duration : -1; };
export const cal = (k, o) => { const c = cozuk.get(k); if (c?.b) return ses.konus(c.b, o); };

/** savaş bağırışları: metinler yalnızca üretimde ve sesin seçiminde kullanılır */
export const BAGIR = {
  dusman: { temas: ['Temas! Orada!', 'Gördüm onu!', 'Ateş edin, ateş edin!'], bomba: ['Bomba atıyorum!', 'Al sana!'], kac: ['El bombası! Kaçın!', 'Bomba! Dağılın!'], olu: ['Adamımızı vurdular!', 'Bir kişi kaybettik!'], dol: ['Şarjör değiştiriyorum!', 'Beni koruyun!'], kayip: ['Nereye gitti?', 'Etrafa bakın, buralarda!'], suphe: ['O ses neydi?', 'Orada kim var?'], bas: ['İlerleyin, sıkıştırın!', 'Yandan dolanın!'] },
  Mücahit: { dol: ['Mermi değiştiriyorum!', 'Şarjör, koru beni!'], olu: ['Bir tane indi!', 'Tamamdır, yattı!', 'Sıradaki!'], vur: ['Vuruldum! Bir şeyim yok, devam!', 'Ah! Sıyırdı geçti!'], dus: ['Mehmet! Yerdeyim!', 'Kötü vurdular... bir dakika ver.'], kalk: ['Kalktım, kalktım. Buradayım.', 'Beni öyle kolay indiremezler.'] },
  Mehmet: { dol: ['Mermi değiştiriyorum!', 'Şarjör bitti!'], can: ['Çok ateş altındayım!', 'Dayan... dayan.'], coklu: ['Yolu açıyorum!', 'Üçü de gitti.'] }
};
const son = {}, SES = { dusman: 3 }; let genelT = -9;
/** k: konuşan kişi (yeri için). Aynı anda tek bağırış, aynı tür arka arkaya gelmez */
export function bagir(kim, tur, k, sans = 1) {
  if (kim === 'dusman' && k.T?.robot && !k.T.kan) return k.ses_?.(tur, sans); // robot konuşmaz, öter
  if (!SOZ.genel?.length || W.sin || W.bitti || W.sessiz || Math.random() > sans || W.t < genelT || W.t - (son[kim + tur] ?? -99) < (kim === 'dusman' ? 9 : 14)) return; if (kim !== 'dusman' && W.konusma) return; const o = W.oyuncu; if (!o || o.oldu && kim !== 'dusman') return; if (uz(k.x, k.z, o.x, o.z) > 26) return;
  const L = BAGIR[kim]?.[tur]; if (!L) return; const a = anahtar(SES[kim] ? kim + (1 + (k.no || 0) % SES[kim]) : kim, L[Math.random() * L.length | 0]); if (!yer.has(a)) return; hazirla(a); son[kim + tur] = W.t; genelT = W.t + 2.1; const c = cozuk.get(a); let n = 0;
  const dene = () => { if (c?.b) { if (!W.sin && !W.bitti) ses.konus(c.b, k === o ? { g: .8 } : { x: k.x, z: k.z, g: W.konusma ? .5 : .95, engel: W.duyum(k) }); } else if (c && !c.yok && n++ < 8) setTimeout(dene, 25); }; dene();
}
