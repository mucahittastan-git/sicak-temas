// Ev sahibindeki zombinin misafirdeki görüntüsü. Hasarı ev sahibine bildirir, kendisi karar vermez.
import { W } from '../dunya.js';
import { clamp, lerp, yumusa, aciYak, uz, rnd } from '../cekirdek.js';
import { klipSure } from '../karakter.js';
import { Kukla } from '../kukla.js';
import { ag } from '../ag.js';
import { ses } from '../ses.js';
import { giydir, hareketKlip, inle } from './zombi.js';

export class ZKukla extends Kukla {
  constructor(o) { super(o); this.zombi = 1; this.silah = null; this.boy = this.T.dev ? 2.05 : 1.74; this.r = this.T.dev ? .42 : .31; this.durum = 'devriye'; this.ton = rnd(.86, 1.12); this.inT = rnd(2, 12); this.sars = 0; this.hal = 'gez'; giydir(this); this.oyna(this.durK, 1, 0); }
  oyna(k, hiz = 1, gecis = .28) { const o = { hiz, gecis }; this.asker.alt.oyna(k, o); this.asker.ust.oyna(k, o); }
  tak() { } ates() { } bombaAt() { }
  /** [x, z, nişan, bayrak, -, can]; bayrak: 1 yiyor, 2 vuruyor, 4 kovalıyor, 8 sarsıldı, 16 bağırıyor, 32 arıyor */
  durumAl(d) {
    const F = W.harita.f, S = ag.say, A = this.asker, b = d[3] | 0, y = k => b & k && !(this.b & k); this.gx = S(d[0], -F.w / 2, F.w / 2, this.gx); this.gz = S(d[1], -F.d / 2, F.d / 2, this.gz); this.gn = S(d[2], -1e4, 1e4, this.gn); this.can = S(d[5], 0, 1, 1) * this.canTam;
    if (y(2)) { A.tumOyna('zVur', { gir: 10, yeniden: true, hiz: klipSure('zVur') / ((this.T.dev ? 1.15 : .95) + .25) }); inle(this, 'zvur', .9); } else if (y(16)) { A.tumOyna('zBagir', { gir: 6, hiz: 1.5 }); W.sonra(.35, () => { if (this.oldu) return; ses.yer('zcig1', this.x, this.z, 1.3, { yakin: 12, uzak: 60, yan: .5 }); W.gorev.halka?.(this.x, this.z, 28, 0xff5a3a); }); } else if (y(8)) A.tumOyna('vurGogus', { gir: 14, hiz: 1.5 }); else if (this.b & 26 && !(b & 26)) A.tumBirak(6);
    if (y(4)) { this.isaret = 1.2; this.isaretT = '!'; if (!(b & 16)) inle(this, 'zfark', 1); } else if (y(32) && !(this.b & 4)) { this.isaret = 1.5; this.isaretT = '?'; } this.b = b; this.at = b & 2 ? 1 : 0; this.hal = b & 1 ? 'ye' : 'gez'; this.durum = b & 4 ? 'savas' : b & 32 ? 'ara' : 'devriye'; if (uz(this.x, this.z, this.gx, this.gz) > 4) { this.x = this.gx; this.z = this.gz; }
  }
  ol(o) { if (this.oldu) return; super.ol({ ...o, sessizce: 1 }); if (o.sessiz) ses.yer('bicakSap', this.x, this.z, .6); else inle(this, 'zol', .9); }
  guncel(dt) {
    if (this.oldu) return super.guncel(dt); const A = this.asker, ex = this.x, ez = this.z, k = yumusa(9, dt), sv = this.durum === 'savas'; this.isaret -= dt; this.sars -= dt; this.x = lerp(this.x, this.gx, k); this.z = lerp(this.z, this.gz, k); this.nisan = aciYak(this.nisan, this.gn, yumusa(10, dt)); const iv = yumusa(9, dt); if (dt) { this.vx = lerp(this.vx, (this.x - ex) / dt, iv); this.vz = lerp(this.vz, (this.z - ez) / dt, iv); } const h = this.hizG = Math.hypot(this.vx, this.vz);
    if ((this.inT -= dt) <= 0) { this.inT = sv ? rnd(1.6, 4) : rnd(5, 15); if (this.hal === 'ye' && !sv) ses.yer('zye' + (1 + Math.random() * 3 | 0), this.x, this.z, .5, { uzak: 14 }); else inle(this, 'zin', sv ? .85 : .55); }
    A.kalca = A.nisan = this.nisan; A.kok.position.set(this.x, 0, this.z); if (this.gorun !== false) { hareketKlip(this, h > .22 ? h : 0, dt, this.b & 1 ? 'tamir' : this.durK); A.guncel(dt); } this.adim += h * dt; if (this.adim > (h > 3 ? 1.5 : .8)) { this.adim = 0; ses.yer('ot' + (Math.random() * 5 | 0), this.x, this.z, h > 3 ? .5 : .28, { yakin: 3, uzak: 15 }); }
  }
}
