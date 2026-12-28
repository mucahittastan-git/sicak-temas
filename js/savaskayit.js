// "Kar Körlüğü" savaş hikâyesinin menü kaydı. Haritalar, modeller ve araçlar ancak oynanınca iner (savas/kur.js).
import { W } from './dunya.js';
import './kiyafet.js';
import { GOREV } from './gorev.js';
import { HARITA } from './haritalar.js';
import { oykuTanit } from './hikaye.js';
import { SAVAS } from './savas/bolum.js';
let yuk; const yukle = () => yuk ??= Promise.all([import('./savas/kur.js'), W.kiyafet.yukle().catch(() => 0)]).then(([m]) => { m.kur(HARITA, GOREV); return m; }).catch(e => { yuk = null; throw e; });
oykuTanit('savas', 'Kar Körlüğü', 1, SAVAS, () => ({ yukle, yukYazi: 'Bölüm yükleniyor' }));
