// Zombi modunun yükleyicisi: ilk girişte çalışır, haritaları ve bölüm sınıflarını tanıtır.
import { zombiHazirla, noSifirla } from './zombi.js';
import { HARITALAR } from './bolum.js';
import { Kacis } from './kacis.js';
import { Merkez } from './merkez.js';
import { OrtakKacis, OrtakMerkez } from './ortak.js';
import { ses } from '../ses.js';
export function kur(HARITA, GOREV) {
  zombiHazirla(); for (const ad in HARITALAR) HARITA[ad] = kal => { noSifirla(); return HARITALAR[ad](kal); };
  for (const g of GOREV) if (g.zom) { g.S = g.merkez ? Merkez : Kacis; g.O = g.merkez ? OrtakMerkez : OrtakKacis; }
}
/** sesler ayrı pakettedir; ses izni ilk dokunuştan sonra gelir */
export const sesler = async () => ses.ekle((await import('../veri/zsesler.js')).ZSES);
