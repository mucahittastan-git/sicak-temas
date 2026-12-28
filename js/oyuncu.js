// Oyuncu: hareket, siper, yerde kayma, ateş, doldurma, bomba, hasar
import * as T from 'three';
import { bagir } from './seslendir.js';
import { camAlan } from './plaza.js';
import { W } from './dunya.js';
import { PI, clamp, lerp, yumusa, aciFark, aciYak, uz, rnd, titret, kayit } from './cekirdek.js';
import { Asker, klipSure } from './karakter.js';
import { atisYap, firlat, silahDusur, dusenGuncel, ATIM } from './silah.js';
import { ses, adimBoy } from './ses.js';
import { benim } from './kiyafet.js';
import { silahKur } from './ilerleme.js';
import { girdi as g } from './girdi.js';
const v = new T.Vector3();
export class Oyuncu {
  constructor(x, z, silahlar) {
    this.taraf = 'oyuncu'; this.x = x; this.z = z; this.vx = this.vz = 0; this.can = 100; this.zirh = 50; this.boy = 1.78; this.r = .3; this.nisan = 0; this.asker = new Asker(benim() || 'operator', W.sahne); this.asker.kok.scale.setScalar(1.08);
    this.S = silahlar.map(silahKur); this.i = 0; this.asker.silahTak(this.S[0].ad, this.S[0].ek); this.asker.kalca = this.nisan = PI * .75; this.bomba = 3; this.sis = 2; this.ates = 0; this.sac = 0; this.kay = 0; this.kayBek = 0; this.adim = 0; this.sonVur = -9; this.nisanli = 0; this.sabit = 0; this.dol = 0; this.sonAtes = -9; this.degis = 0; this.at = 0; this.stat = { atis: 0, isabet: 0, kafa: 0, oldurme: 0, hasar: 0 };
  }
  /** kucak: araca bağlı silah varken eldekinin yerine geçer */ get s() { return this.kucak || this.S[this.i]; } get silah() { return this.s.ad; }
  /** eldeki silahın eklentili değerleri */ get sl() { return this.s.S; }
  siperde() { const F = W.harita.f, dx = Math.sin(this.nisan), dz = Math.cos(this.nisan); for (const a of [0, -.6, .6]) { const c = Math.cos(a), s = Math.sin(a), R = F.isin(this.x, .6, this.z, dx * c - dz * s, 0, dx * s + dz * c, 1.35); if (R && R.e.h < 1.35) return true; } return false; }
  silahSec(i) { if (this.oldu || this.kucak || i === this.i || !this.S[i] || this.at > 0) return; this.dolIptal(); this.i = i; this.degis = .42; this.asker.silahTak(this.silah, this.s.ek); ses.cal('kumas0', .6); this.seriK = 0; ses.cal(this.sl.grup === 'tab' ? 'tabKur' : 'surgu', .5, { gecik: .12 }); }
  dolIptal() { if (this.dol > 0) { this.dol = 0; this.asker.ik = 1; this.dolUst = null; } }
  doldur() { const S = this.sl, s = this.s; if (this.dol > 0 || s.mermi >= S.s || this.degis > 0 || this.at > 0 || this.oldu) return; if (!s.yedek) { ses.cal('bos', .6); return; } this.dol = this.dolSure = S.d; if (W.gorevAd?.hik && this === W.oyuncu && W.dusman.some(d => !d.oldu && d.durum === 'savas')) bagir('Mehmet', this.can < 35 ? 'can' : 'dol', this, .55); this.dolAdim = 0; this.dolUst = 'doldur'; this.ustOyna(this.asker.kisa ? 'tabDoldur' : 'doldur', S.tek ? 1.6 : S.d); }
  ustOyna(ad, sure) { this.asker.ust.oyna(ad, { dongu: false, yeniden: true, gecis: .1, hiz: klipSure(ad) / sure }); }
  kayBasla() {
    if (this.kay > 0 || this.kayBek > 0 || this.oldu || W.hayatta && !W.hayatta.kayar(this)) return; let dx = this.vx, dz = this.vz, h = Math.hypot(dx, dz); if (g.mx || g.mz) { dx = g.mx; dz = g.mz; h = Math.hypot(dx, dz); } if (h < .1) { dx = Math.sin(this.nisan); dz = Math.cos(this.nisan); h = 1; } this.kdx = dx / h; this.kdz = dz / h; this.kay = this.kaySure = .82; this.kayHiz = 9.2; this.kayIz = 0; this.kayT = 0; this.egik = false; this.asker.tumOyna('kay', { ust: 0, gir: 9, dongu: true }); this.sonKay = W.t; ses.cal('kayma', .95, { hiz: 1.05 }); ses.cal('kumas0', .5); W.gurultu(this.x, this.z, 6, this); this.stat.kay = (this.stat.kay || 0) + 1;
  }
  bombaAt(tx, tz, sis) { if (this.at > 0 || this.oldu || (sis ? this.sis : this.bomba) <= 0) return; this.dolIptal(); if (sis) this.sis--; else this.bomba--; const d = uz(this.x, this.z, tx, tz); if (d > ATIM) { tx = this.x + (tx - this.x) / d * ATIM; tz = this.z + (tz - this.z) / d * ATIM; } this.at = .75; this.atB = { tx, tz, sis }; this.nisan = Math.atan2(tx - this.x, tz - this.z); this.asker.ust.oyna('bomba', { dongu: false, yeniden: true, gecis: .08, hiz: klipSure('bomba') / .85 }); this.asker.ik = 0; ses.cal('pim', .7); }
  vur(h, o) {
    if (this.oldu || W.bitti || W.sessiz || W.t < this.koru) return; if (this.kay > 0 && !o.patlama && !o.ates) h *= .55; h *= W.zor ?? 1; if (this.arabada?.yolcuVur) h = this.arabada.yolcuVur(this, h, o); this.sonVur = W.t; this.stat.hasar += h; const z = Math.min(this.zirh, h * .55); this.zirh -= z; this.can -= h - z; const A = this.asker; A.titre = Math.min(1, A.titre + .5); A.darbe(o.dx || 0, o.dz || 0, clamp(h / 45, .2, .8)); W.sars(.12 + h * .006); titret(o.patlama ? 90 : 35); if (!o.ates) ses.cal('et' + (Math.random() * 3 | 0), .7); if (rnd() < (o.ates ? .25 : .5)) ses.cal('aci' + (Math.random() * 4 | 0), .5); if (!o.ates) { W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, .7, W.harita.f); if (kayit.ayar.kan) this.kanla(o); } W.hud.hasar(o.kim && o.kim !== this ? Math.atan2(o.kim.x - this.x, o.kim.z - this.z) : Math.atan2(-o.dx, -o.dz), h);
    if (this.can <= 0) { if (W.olumsuz) { this.can = 60; return; } this.ol(o); }
  }
  kanla(o) { const A = this.asker; v.set(o.x - o.dx * .12, clamp(o.y, .3, 1.7), o.z - o.dz * .12); A.kok.worldToLocal(v); A.kanEkle(v, rnd(.09, .15)); }
  ol(o) { this.can = 0; this.oldu = W.t || .01; this.dolIptal(); this.sonO = o; const A = this.asker; if (this.kay > 0) this.kay = 0; olumKlip(this, o); ses.cal('olum' + (Math.random() * 4 | 0), .9); W.oyuncuOldu?.(o); }
  guncel(dt) {
    const A = this.asker, S = this.sl, F = W.harita.f, fp = W.fp.ac, dk = g.dokun && !fp; if (this.oldu) return oluGuncel(this, dt); const ar = this.arabada; if (ar) { if (!ar.atesli?.(this)) return ar.binili(this, dt); ar.kare(dt); if (!this.arabada) return; Object.assign(g, { mx: 0, mz: 0, kos: false, egil: false, kay: false, bomba: null, onizle: null }); this.vx = this.vz = 0; } if (W.baris) { g.ates = g.yeniAtes = g.sabit = g.doldur = g.degis = false; g.bomba = g.onizle = null; g.sec = undefined; } if (this.tutuk > 0) { this.tutuk -= dt; g.mx = g.mz = 0; g.kay = g.ates = g.doldur = g.degis = false; g.sec = undefined; g.bomba = null; if (this.tutuk <= 0) { A.tumBirak(8); this.tutukBit?.(); this.tutukBit = null; } }
    this.kayBek -= dt; this.degis -= dt; this.sac *= Math.exp(-dt * 6); if (g.kay) { g.kay = false; this.kayBasla(); }
    // nişan
    const nisanVar = g.nisanVar; let hed = this.nisan, kilit = null; if (nisanVar) hed = g.nisan; else if (Math.hypot(g.mx, g.mz) > .2 && W.t - this.sonAtes > .5) hed = Math.atan2(g.mx, g.mz);
    if (fp) { if (g.dokun && kayit.ayar.nisan) W.fp.yardim(this, dt); hed = W.fp.yaw; } else if (nisanVar && (g.dokun ? kayit.ayar.nisan : 1)) { let en = g.dokun ? .24 : .05; for (const L of [W.dusman, W.hedef]) for (const d of L) { if (d.oldu || d.kapali) continue; const u = uz(this.x, this.z, d.x, d.z); if (u > S.uz + 4) continue; const f = Math.abs(aciFark(hed, Math.atan2(d.x - this.x, d.z - this.z))), p = g.dokun ? Math.max(en, 0) : Math.atan2(.45, u); if (f < Math.max(p, Math.atan2(.45, u)) && f < (kilit ? kilit.f : 9) && F.gorur(this.x, 1.35, this.z, d.x, d.boy * .85, d.z)) kilit = { d, u, f }; } if (kilit && g.dokun) hed = aciYak(hed, Math.atan2(kilit.d.x - this.x, kilit.d.z - this.z), .86); }
    this.kilit = kilit; if (!this.at || this.at <= 0) this.nisan = fp ? hed : aciYak(this.nisan, hed, yumusa(nisanVar ? 24 : 11, dt)); this.sabit = lerp(this.sabit, g.sabit || (dk && kilit && g.ates && W.t - this.sonHar > .35) ? 1 : 0, yumusa(6, dt));
    // hareket
    const mh = Math.min(1, Math.hypot(g.mx, g.mz)), atesli = W.t - this.sonAtes < .4, nis = nisanVar && (dk || g.sabit || g.ates || atesli); let kos = (g.kos || (dk && mh > .93 && !nisanVar && (!W.hayatta || g.guc > 1.15)) || (fp && g.dokun && g.ileri > .8)) && (!fp || g.ileri > .3) && mh > .5 && !g.ates && !g.sabit && !g.egil && this.dol <= 0 && this.at <= 0 && !this.yorgun; if (g.kos && g.egil && mh > .5) g.egil = false;
    const egik = g.egil && this.kay <= 0; let hiz = (egik ? 2 : kos ? 6.4 : g.sabit ? 2.3 : nis ? 3.3 : 4.3) * (S.hizli || 1) * (this.dol > 0 ? .85 : 1); const ux = mh ? g.mx / Math.hypot(g.mx, g.mz) : 0, uz2 = mh ? g.mz / Math.hypot(g.mx, g.mz) : 0;
    if (this.kay > 0) { this.kay -= dt; this.kayT += dt; const f = 1 - this.kay / this.kaySure, h = this.kayHiz * (1 - .68 * f * f); this.kdx += (ux * .9 - this.kdx) * dt * .8 * (mh > .1); this.kdz += (uz2 * .9 - this.kdz) * dt * .8 * (mh > .1); const l = Math.hypot(this.kdx, this.kdz) || 1; this.vx = this.kdx / l * h; this.vz = this.kdz / l * h; if ((this.kayTz = (this.kayTz || 0) - dt) <= 0) { this.kayTz = W.efekt.dusuk ? .035 : .02; W.efekt.kayma(this.x, this.z, this.kdx, this.kdz, h / 9); } this.kayIz += h * dt; if (this.kayIz > .55) { this.kayIz = 0; W.efekt.kayIzi(this.x - this.kdx * .3, this.z - this.kdz * .3, this.kdx, this.kdz); } if (this.kay <= 0) { this.kayBek = .35; A.tumBirak(6); } }
    else { const iv = yumusa(mh ? 11 : 15, dt); this.vx = lerp(this.vx, ux * hiz * (kos ? 1 : mh), iv); this.vz = lerp(this.vz, uz2 * hiz * (kos ? 1 : mh), iv); }
    const n = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / .12)); const ex = this.x, ez = this.z; for (let i = 0; i < n; i++) { let c;[this.x, this.z, c] = F.it(this.x + this.vx * dt / n, this.z + this.vz * dt / n, .32); if (c && this.kay > .1 && W.harita.camL) camAlan(W.harita, this.x + this.kdx * .4, this.z + this.kdz * .4, 1, this.kdx * 2, this.kdz * 2); if (c && this.kay > .2 && uz(this.x, this.z, ex, ez) < Math.hypot(this.vx, this.vz) * dt * .25) { this.kay = .001; ses.cal('dusus0', .5); W.sars(.15); } } const gv = uz(this.x, this.z, ex, ez) / dt, vx = dt ? (this.x - ex) / dt : 0, vz = dt ? (this.z - ez) / dt : 0; if (gv > .6) this.sonHar = W.t; this.hizG = gv; if (ar) { ar.sabitle(this); this.hizG = 0; }
    this.kos = kos && gv > 4.6; this.sip = egik && this.siperde(); this.kalk = this.sip && (g.ates || g.sabit || W.t - this.sonAtes < .3); this.egik = egik && !this.kalk; this.boy = lerp(this.boy, this.kay > 0 ? .85 : this.egik ? 1.12 : this.kalk ? 1.6 : 1.78, yumusa(12, dt));
    // ateş
    this.ates -= dt; const y = (this.kay > 0 ? .75 : this.egik ? .82 : 1.32) + (this.yuk || 0); let bas = g.ates && (S.oto || g.dokun || g.yeniAtes) && this.degis <= 0 && this.at <= 0; if (this.seriK > 0 && this.s.mermi > 0 && this.degis <= 0 && this.at <= 0 && this.dol <= 0) bas = true;
    if (bas && this.dol > 0 && S.tek && this.s.mermi > 0) this.dolIptal(); if (bas && this.dol <= 0) { if (this.s.mermi <= 0) { if (g.yeniAtes || this.ates <= 0) { ses.cal('bos', .6); this.ates = .3; g.yeniAtes = false; if (this.s.yedek) this.doldur(); else if (this.S[1 - this.i]?.mermi) this.silahSec(1 - this.i); } } else if (this.ates <= 0 && Math.abs(aciFark(this.nisan, hed)) < .35) this.atesle(S, y, kilit); }
    if (!this.s.mermi && this.s.yedek && this.dol <= 0 && !g.ates && this.ates <= -.15) this.doldur(); if (g.doldur) { g.doldur = false; this.doldur(); } if (g.degis) { g.degis = false; this.silahSec(1 - this.i); } if (g.sec !== undefined) { this.silahSec(g.sec); g.sec = undefined; }
    if (g.bomba) { this.bombaAt(g.bomba[0], g.bomba[1], g.bomba[2]); g.bomba = null; } if (this.at > 0) { this.at -= dt; if (this.atB && this.at < .42) { firlat(this, this.atB.tx, this.atB.tz, W.atTur ? W.atTur[+!!this.atB.sis] : this.atB.sis); this.atB = null; W.efekt; } if (this.at <= 0) A.ik = 1; }
    this.doldurGuncel(dt, S);
    // duruş
    let ust = this.kos ? 'kos' : nisanVar && (dk || g.sabit || g.ates) || atesli || this.kay > 0 || this.kalk ? A.kisa ? 'tabDur' : 'atesDur' : A.kisa ? 'tabDur' : gv > .5 ? 'atesDur' : 'tasi'; if (!g.dokun && nisanVar && !this.kos) ust = A.kisa ? 'tabDur' : 'atesDur'; if (W.sin) ust = A.kisa ? 'nobet' : 'tasi'; if (this.dol <= 0 && this.at <= 0) A.ust.oyna(ust, { gecis: .14 }); A.ik = this.dol > 0 || this.at > 0 || (W.sin && A.kisa) ? 0 : Math.min(1, A.ik + dt * 8);
    if (this.kay > 0 || A.tumG > .3) { A.nisan = this.nisan; A.kalca = aciYak(A.kalca, this.kay > 0 ? Math.atan2(this.kdx, this.kdz) : A.kalca, yumusa(18, dt)); } else A.hareket(vx, vz, this.nisan, { kos: this.kos, egik: this.egik, dt });
    A.egil = lerp(A.egil, fp && W.fp.omuz && ust !== 'kos' && ust !== 'tasi' && this.dol <= 0 && this.at <= 0 ? clamp(-W.fp.pit, -.7, .7) : 0, yumusa(14, dt)); // omuz kamerasında gövde bakılan yüksekliğe eğilir
    A.kok.position.set(this.x, this.yuk || 0, this.z); A.guncel(dt); if (ar) { ar.sonra_?.(this); return; } this.adimSes(gv, dt);
    if (W.t - this.sonVur > 6 && this.can < 55 && !W.hayatta) this.can = Math.min(55, this.can + dt * 6);
  }
  atesle(S, y, kilit) {
    const fp = W.fp.ac ? W.fp : null;
    const u = kilit ? kilit.u : 14, hy = kilit ? (kilit.d.hedefMi ? kilit.d.boy * .6 : this.sabit > .6 && kilit.d.boy > 1.3 ? kilit.d.boy - .15 : kilit.d.boy * .7) : y, dy = (hy - y) / Math.max(1, u - .55), sp = S.sp * (this.kay > 0 ? 1.6 : 1) * (1 + this.hizG * .16) * (this.egik || this.kalk ? .7 : 1) * lerp(1, .35, this.sabit) + this.sac * (S.sac ? .2 : .5); let a = this.nisan; const om = fp?.omuz && fp.nisanAl(this); if (om) a = om.a; if (fp) y = fp.ky; else if (kilit) a = aciYak(a, Math.atan2(kilit.d.x - this.x, kilit.d.z - this.z), g.dokun ? .9 : 0);
    this.stat.atis++; this.atisU = om ? clamp(om.u, 4, 16) : fp ? (fp.pit < -.02 ? clamp(fp.ky / Math.tan(-fp.pit), 4, 16) : 16) : kilit ? kilit.u : g.dokun ? 10 : uz(this.x, this.z, g.nokta.x, g.nokta.z); const r = atisYap(this, a, om ? om.dy : fp ? Math.tan(fp.pit) : dy, y, fp ? sp * lerp(1.15, .5, fp.ads) : sp); fp?.tepti(S); if (r) { this.stat.isabet++; if (r.kafa) this.stat.kafa++; } this.s.mermi--; this.ates = S.ar; if (S.seri) { this.seriK = this.seriK > 0 ? this.seriK - 1 : S.seri - 1; if (this.seriK <= 0) this.ates = S.seriAra; } this.sac = Math.min(.09, this.sac + S.tep * .02); this.sonAtes = W.t; g.yeniAtes = false; W.sars(S.tep * (fp ? .012 : .035)); if (S.sac && !S.oto) ses.cal('pompa', .7, { gecik: .3 }); if (S.surgu) ses.cal('surguKol', .7, { gecik: .35 }); if (S.sac || S.surgu || S.roket) titret(22);
  }
  doldurGuncel(dt, S) {
    if (this.dol <= 0) return; const e = 1 - this.dol / this.dolSure; this.dol -= dt; const f = 1 - this.dol / this.dolSure, gec = k => e < k && f >= k, s = this.s; if (S.tek) { if (gec(.45)) { ses.cal('fisek' + (Math.random() * 2 | 0), .8); s.mermi++; s.yedek--; } if (this.dol <= 0) { if (s.mermi < S.s && s.yedek) { this.dol = this.dolSure; this.ustOyna('doldur', 1.6); } else ses.cal(S.roket ? 'kurma' : 'pompa', .7); } return; }
    const n = S.grup === 'tab' ? ['tabCik', 'tabTak', 'tabKur'] : S.grup === 'smg' ? ['smgCik', 'smgTak', 'smgKur'] : ['sarjorCik', 'sarjorTak', 'kurma']; if (gec(.2)) { ses.cal(n[0], .8); this.asker.solEl.getWorldPosition(v); W.efekt.sarjor.at(v.x, v.y, v.z, rnd(-.5, .5), -.5, rnd(-.5, .5)); } if (gec(.6)) ses.cal(n[1], .9); if (gec(.85)) ses.cal(n[2], .8); if (this.dol <= 0) { const k = Math.min(S.s - s.mermi, s.yedek); s.mermi += k; s.yedek -= k; }
  }
  adimSes(h, dt) {
    if (h < .6 || this.kay > 0) return; this.adim += h * dt; this.adS = (this.adS || 0) + h * dt; if (this.adS > adimBoy(h, this.egik)) { this.adS = 0; ses.adim(W.hayatta && !W.harita.icinde(this.x, this.z) ? 'ot' : 'adim', this.egik ? .06 : this.kos ? .24 : .16); if (this.kos) W.efekt.adimTozu(this.x, this.z, this.vx / h, this.vz / h); }
    if (this.adim > (h > 5 ? 1.55 : h > 2.6 ? 1.15 : .8)) { this.adim = 0; if (this.kos) W.gurultu(this.x, this.z, 8, this); else if (!this.egik) W.gurultu(this.x, this.z, 3.6, this); } // düşmanın duyduğu gürültü
  }
  sil() { this.asker.sil(); this.dusen?.m.removeFromParent(); }
}
/** vuruş yönüne göre gerçek ölüm hareketi seçer; duvara doğru düşmeyi önler */
export function olumKlip(k, o) {
  const A = k.asker, on = Math.atan2(-o.dx, -o.dz), f = aciFark(A.kalca, on), a = Math.abs(f), F = W.harita.f, bos = (d, l = 1.7) => !F.isin(k.x, .5, k.z, Math.sin(d), 0, Math.cos(d), l); let ad, kalca;
  if (o.patlama && o.guc > .3) { kalca = on; ad = bos(on + PI) ? 'olumC' : 'olumA'; } else if (o.silah === 'pompali' || o.silah === 'keskin' || o.silah === 'otopompa' || o.silah === 'altipatlar') { if (a < 1.7) { kalca = on; ad = bos(on + PI) ? 'olumC' : 'olumD'; } else { kalca = on + PI; ad = bos(on + PI) ? 'olumB' : 'olumA'; } }
  else if (a < 1) { kalca = on; ad = !bos(on + PI) ? 'olumA' : rnd() < .5 ? 'olumD' : 'olumC'; } else if (a > 2.1) { kalca = on + PI; ad = rnd() < .5 && bos(on + PI) ? 'olumB' : 'olumA'; } else { kalca = A.kalca; ad = 'olumE'; } if (o.kafa && a < 1.6 && rnd() < .5) { ad = 'olumA'; kalca = on; }
  k.olumAd = ad; A.nisan = kalca; k.olKalca = kalca; A.ik = 0; A.tumOyna(ad, { ust: 1, gir: 11, hiz: ad === 'olumA' || ad === 'olumE' ? 1.45 : 1.15 }); k.olSure = klipSure(ad) / (ad === 'olumA' || ad === 'olumE' ? 1.45 : 1.15) + .3; const g = o.patlama ? 5.5 * (o.guc ?? .5) : ad === 'olumC' || ad === 'olumB' ? 1.8 : .7; k.vx = o.dx * g; k.vz = o.dz * g; W.sonra(rnd(.12, .3), () => silahDusur(k, k.vx * .6, k.vz * .6));
}
const g0 = new T.Vector3();
export function oluGuncel(k, dt) {
  const A = k.asker, t = W.t - k.oldu; dusenGuncel(k.dusen, dt); dusenGuncel(k.dusen2, dt); if (t > k.olSure) { if (!k.golYok) { k.golYok = 1; if (kayit.ayar.kan) { A.kemikYer('spine_02', g0); W.efekt.L.gol(g0.x, g0.z, rnd(1.1, 1.7), 9); } } return; }
  const s = Math.exp(-dt * 3.2); k.vx *= s; k.vz *= s;[k.x, k.z] = W.harita.f.it(k.x + k.vx * dt, k.z + k.vz * dt, .3); A.kalca = aciYak(A.kalca, k.olKalca, yumusa(12, dt)); A.nisan = A.kalca; A.kok.position.set(k.x, 0, k.z); A.guncel(dt); A.kemikYer('spine_02', g0); if (!k.yere && g0.y < .42) { k.yere = 1; ses.yer('dusus' + (Math.random() * 3 | 0), k.x, k.z, .9); for (let i = 0; i < 5; i++) W.efekt.adimTozu(g0.x + rnd(-.4, .4), g0.z + rnd(-.4, .4), rnd(-2, 2), rnd(-2, 2)); if (kayit.ayar.kan) W.efekt.L.koy(2, g0.x, 0, g0.z, rnd(.9, 1.3), .9); }
  if (kayit.ayar.kan && !k.yere && rnd() < dt * 14) W.efekt.L.koy(7, g0.x + rnd(-.2, .2), 0, g0.z + rnd(-.2, .2), rnd(.06, .16), .95);
}
