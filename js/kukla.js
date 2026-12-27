// Ağdan gelen oyuncu ya da düşman: konumu yumuşatır, atışını ve ölümünü gösterir. Hasarı sahibine bildirir.
import { W } from './dunya.js';
import { clamp, lerp, yumusa, aciYak, uz, rnd, kayit, PI } from './cekirdek.js';
import { Asker, klipSure } from './karakter.js';
import { SILAH, atisYap, firlat } from './silah.js';
import { olumKlip, oluGuncel } from './oyuncu.js';
import { TUR, kalkanKorur, kalkanSes, gorunum, kisilik } from './dusman.js';
import { alevKoy } from './alev.js';
import { ses } from './ses.js';
import { ag } from './ag.js';
import { coz } from './ekler.js';
import { takim, hazir, yukle } from './kiyafet.js';
import * as T from 'three';
const v = new T.Vector3(), S_ = ag.say;
export const TURAD = Object.keys(TUR), SILAD = Object.keys(SILAH);
/** bayraklar: 1 eğik, 2 kayıyor, 4 koşuyor, 8 nişanda, 16 dolduruyor, 32 kalkanı açık, 64 pala savuruyor, 128 iyileştiriyor, 256 yuvarlanıyor, 512 sersem */
export const bayrak = o => o.bay ? o.bay() : (o.egik ? 1 : 0) | (o.kay > 0 ? 2 : 0) | (o.kos ? 4 : 0) | (o.seri > 0 || W.t - (o.sonAtes ?? -9) < .5 || o.durum === 'savas' ? 8 : 0) | (o.dol > 0 ? 16 : 0) | (o.T?.kalkan && (o.kalAcik || o.sars > 0) ? 32 : 0) | (o.vurT > 0 ? 64 : 0) | (o.iyiS > 0 ? 128 : 0) | (o.yuv > 0 ? 256 : o.sars > .5 ? 512 : 0);
export class Kukla {
  constructor(o) { // {kim: oyuncu no | no: düşman no, tur, taraf, x, z, silah}
    Object.assign(this, { kukla: 1, tur: o.tur, T: TUR[o.tur] || { ad: 'Oyuncu', p: 150 }, taraf: o.taraf, kimlik: o.kim, no: o.no, ad: o.ad, x: o.x, z: o.z, gx: o.x, gz: o.z, vx: 0, vz: 0, nisan: 0, gn: 0, can: 100, canTam: 100, boy: 1.78, boyT: 1.78, r: o.tur === 'agir' || o.tur === 'patron' ? .36 : .3, seri: 0, isaret: 0, b: 0, adim: 0, sonAtes: -9, kay: 0, dol: 0, at: 0, durum: 'savas', gorT: 0, hizG: 0 });
    this.asker = new Asker(o.kar && takim(o.kar) || (TUR[o.tur] ? gorunum(o.tur, o.no ?? 0) : 'operator'), W.sahne); if (o.kar && !hazir()) yukle().then(() => { const t = !this.silindi && takim(o.kar); if (t) this.asker.giy(t); }).catch(() => { }); if (o.no !== undefined && !this.T.zombi) kisilik(this, o.no); else this.asker.kok.scale.setScalar(this.r > .31 ? 1.15 : 1.08); this.asker.kok.position.set(this.x, 0, this.z); this.tak(o.silah || 'karabina', 0); if (this.T.kalkan) this.asker.kalkanTak(); if (this.T.yakin) this.asker.palaTak();
  }
  tak(ad, ek = 0) { if (this.silah === ad && this.ek === ek || !SILAH[ad]) return; this.silah = ad; this.ek = ek; this.sus = coz(ad, ek).includes('susturucu'); this.asker.silahTak(ad, ek); }
  /** [x, z, nişan, bayrak, silah, can, eğim] */
  durumAl(d) { const F = W.harita.f; this.gx = S_(d[0], -F.w / 2, F.w / 2, this.gx); this.gz = S_(d[1], -F.d / 2, F.d / 2, this.gz); this.gn = S_(d[2], -1e4, 1e4, this.gn); const b = d[3] | 0; if ((b & 2) && !(this.b & 2)) { this.asker.tumOyna('kay', { ust: 0, gir: 9, dongu: true }); ses.yer('kayma', this.x, this.z, .8); this.duyur(6); } if (!(b & 2) && this.b & 2) this.asker.tumBirak(6); if ((b & 16) && !(this.b & 16)) { const S = SILAH[this.silah]; this.asker.ust.oyna(this.asker.kisa ? 'tabDoldur' : 'doldur', { dongu: false, yeniden: true, hiz: klipSure('doldur') / (S.tek ? 1.6 : S.d) }); ses.yer('sarjorCik', this.x, this.z, .5); W.sonra(1, () => ses.yer('sarjorTak', this.x, this.z, .5)); } const ye = f => (b & f) && !(this.b & f), bi = f => !(b & f) && this.b & f, A = this.asker; if (ye(64)) A.ust.oyna('bicakVur', { dongu: false, yeniden: true, gecis: .08, hiz: klipSure('bicakVur') / .85 }); if (ye(128)) { A.tumOyna('onar', { ust: 1, gir: 7, bas: .6, dongu: true }); ses.yer('kumas0', this.x, this.z, .7); } if (ye(256)) A.tumOyna('yuvarlan', { ust: 1, gir: 14, hiz: klipSure('yuvarlan') }); if (ye(512)) A.tumOyna('sersem', { ust: 1, gir: 12, hiz: 1.2 }); if (bi(128) || bi(256) || bi(512)) A.tumBirak(8);
    this.b = b; this.kay = b & 2 ? 1 : 0; this.egik = !!(b & 1); this.kos = !!(b & 4); if (this.T.kalkan) { this.kalAcik = !!(b & 32); this.asker.kalkanAcik = this.kalAcik ? 1 : 0; } this.dol = b & 16 ? 1 : 0; this.can = S_(d[5], 0, 1, 1) * this.canTam; this.tak(SILAD[d[4]], this.kimlik === undefined ? 0 : S_(d[7], 0, 255, 0) | 0); this.sonDurum = W.t; if (uz(this.x, this.z, this.gx, this.gz) > 4) { this.x = this.gx; this.z = this.gz; } }
  /** arkadaşın sesi: ev sahibindeki düşmanlar duyar */
  duyur(r) { if (this.taraf === 'dost' && ag.rol === 'ev') W.gurultu(this.x, this.z, r, this); }
  duy() { } gordu() { }
  ates(m) { if (this.oldu) return; this.nisan = this.gn = S_(m.a, -1e4, 1e4); this.sonAtes = W.t; this.atisU = S_(m.u, 4, 16, 10); atisYap(this, this.nisan, S_(m.dy, -3, 3), S_(m.y, .3, 1.9, 1.3), SILAH[this.silah].sac ? .02 : .004); }
  bombaAt(m) { if (this.oldu) return; const F = W.harita.f, tx = S_(m.x, -F.w / 2, F.w / 2, this.x), tz = S_(m.z, -F.d / 2, F.d / 2, this.z); this.at = .5; this.nisan = this.gn = Math.atan2(tx - this.x, tz - this.z); this.asker.ust.oyna('bomba', { dongu: false, yeniden: true, gecis: .06, hiz: klipSure('bomba') / .6, bas: klipSure('bomba') * .4 }); this.asker.ik = 0; firlat(this, tx, tz, S_(m.sis, 0, 3, 0) | 0); }
  /** benim mermim ona değdi: görüntü burada, hasar sahibinde */
  vur(h, o) {
    if (this.oldu || o.kim?.kukla) return; if (o.patlama && this.taraf !== 'dusman') return; if (o.patlama && this.kimlik !== undefined) return; const A = this.asker, kal = kalkanKorur(this, o); if (kal) kalkanSes(o); else { A.darbe(o.dx, o.dz, clamp(h / 40, .35, 1.2)); A.flas = .5; A.titre = Math.min(1, A.titre + .55); W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, o.kafa ? 1.35 : 1, W.harita.f); if (kayit.ayar.kan) { v.set(o.x - o.dx * .12, clamp(o.y, .3, 1.75), o.z - o.dz * .12); A.kok.worldToLocal(v); A.kanEkle(v, rnd(.1, .17)); } ses.yer('et' + (Math.random() * 3 | 0), this.x, this.z, .85); } if (o.kim === W.oyuncu && !kal) W.hud.isabet(o.kafa, false);
    const y = n => Math.round(n * 100) / 100, m = { h: Math.round(h), dx: y(o.dx), dz: y(o.dz), x: y(o.x), y: y(o.y), z: y(o.z), kafa: o.kafa ? 1 : 0, p: o.patlama ? 1 : 0, g: y(o.guc || 0), s: SILAD.indexOf(o.silah), b: (o.bicak ? 1 : 0) | (o.sessiz ? 2 : 0) | (o.araba ? 4 : 0) }; if (this.kimlik !== undefined) ag.yolla({ t: 'vur', he: this.kimlik, dn: o.kim?.no, ...m }); else ag.yolla({ t: 'dvur', he: 0, no: this.no, ...m });
  }
  ol(o) { if (this.oldu) return; this.oldu = W.t || .01; this.kay = 0; olumKlip(this, o); if ((this.T.alev || this.T.fis) && o.patlama) { W.efekt.patlama(this.x, this.z, .8); if (this.T.alev) alevKoy(this.x, this.z, this); } if (!o.sessizce) ses.yer('olum' + (Math.random() * 4 | 0), this.x, this.z, .95); }
  guncel(dt) {
    if (this.oldu) return oluGuncel(this, dt); if (this.arabada) return this.arabada.yolcuKukla(this, dt); if (uz(this.x, this.z, this.yx ?? 99, this.yz ?? 99) > 1.6) { this.yx = this.x; this.yz = this.z; this.yerT = W.t; } const A = this.asker, ex = this.x, ez = this.z, k = yumusa(this.kay ? 16 : 11, dt); this.x = lerp(this.x, this.gx, k); this.z = lerp(this.z, this.gz, k); this.nisan = aciYak(this.nisan, this.gn, yumusa(16, dt)); const ix = dt ? (this.x - ex) / dt : 0, iz = dt ? (this.z - ez) / dt : 0; this.vx = lerp(this.vx, ix, yumusa(14, dt)); this.vz = lerp(this.vz, iz, yumusa(14, dt)); const h = this.hizG = Math.hypot(this.vx, this.vz); this.boyT = this.kay ? .85 : this.egik ? 1.12 : this.r > .31 ? 1.86 : 1.78; this.boy = lerp(this.boy, this.boyT, yumusa(12, dt)); this.at -= dt; A.yarali = this.can < 38 && !this.T.patron; if (this.T.yakin) { if (!(this.b & 64)) A.ust.oyna(h > 2.6 ? 'bicakKos' : 'bicakDur', { gecis: .16 }); } else if (!this.dol && this.at <= 0) { A.ik = Math.min(1, A.ik + dt * 8); A.ust.oyna(this.kos && h > 4 ? 'kos' : A.kisa ? 'tabDur' : this.b & 8 || h > .4 ? 'atesDur' : 'tasi', { gecis: .16 }); } else A.ik = 0;
    if (this.kay || A.tumG > .3 && !(this.b & 128)) { A.nisan = this.nisan; if (this.kay && h > 1) { A.kalca = aciYak(A.kalca, Math.atan2(this.vx, this.vz), yumusa(18, dt)); if (Math.random() < .5) W.efekt.kayma(this.x, this.z, this.vx / h, this.vz / h, h / 9); } } else A.hareket(this.vx, this.vz, this.nisan, { kos: this.kos, egik: this.egik, dt }); A.kok.position.set(this.x, 0, this.z); A.guncel(dt); this.adim += h * dt; if (!this.kay && this.adim > (h > 3 ? 1.5 : .85)) { this.adim = 0; if (!this.egik) this.duyur(this.kos ? 8 : 3.6); ses.yer('adim' + (Math.random() * 5 | 0), this.x, this.z, h > 3 ? .5 : this.egik ? .1 : .26, { yakin: 3, uzak: 16 }); }
  }
  sil() { this.silindi = 1; this.asker.sil(); this.dusen?.m.removeFromParent(); this.dusen2?.m.removeFromParent(); }
}
