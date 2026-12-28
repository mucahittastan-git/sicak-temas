// "Kasaba Katili" bölümünün menü kaydı. Harita, robotlar ve sesler ancak oynanınca iner (kasaba/kur.js).
import { GOREV } from './gorev.js';
import { HARITA } from './haritalar.js';
import { oykuTanit } from './hikaye.js';
import { KASABA_BOLUM } from './kasaba/bolum.js';
let yuk; const yukle = () => yuk ??= import('./kasaba/kur.js').then(m => { m.kur(HARITA, GOREV); return m; }).catch(e => { yuk = null; throw e; });
oykuTanit('kasaba', 'Kasaba Katili', 2, KASABA_BOLUM, () => ({ yukle, yukYazi: 'Kasaba yükleniyor' }));
