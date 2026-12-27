// Yanında savaşan arkadaş: oyuncuyu izler, siperden değil açıktan destek ateşi açar, düşerse toparlanır
import { bagir } from './seslendir.js';
import { W } from './dunya.js';
import { PI, TAU, clamp, lerp, yumusa, aciFark, aciYak, uz, rnd, kayit } from './cekirdek.js';
import { Asker, klipSure } from './karakter.js';
import { SILAH, atisYap } from './silah.js';
import { ses } from './ses.js';

export class Yoldas {
  /** durus: 'esir' bağlı bekler, boş ise takip eder */
  constructor(ad, x, z, { silah = 'kompakt', renk = 0xb9c4cf, durus = '', a = 0 } = {}) {
    Object.assign(this, { ad, yoldas: 1, taraf: 'dost', x, z, vx: 0, vz: 0, can: 100, boy: 1.78, r: .3, nisan: a, silah, mermi: SILAH[silah].s, seri: 0, ara: 1, ates: 0, kay: 0, dol: 0, hizG: 0, adim: 0, goz: 0, durus, emir: null, oldu: 0 });
    const A = this.asker = new Asker('operator', W.sahne); A.kok.scale.setScalar(1.08); A.mal.color.set(renk); A.silahTak(silah); A.kalca = A.nisan = a; A.kok.position.set(x, 0, z); if (durus === 'esir') this.esir(1);
  }
  esir(v) { const A = this.asker; if (v) { this.durus = 'esir'; A.silah.visible = false; A.tumOyna('diz', { ust: 1, gir: 99, dongu: true }); } else { this.durus = ''; A.silah.visible = true; A.tumBirak(3); } }
  git(x, z) { this.emir = x === undefined ? null : [x, z]; this.yol = null; }
  vur(h, o) { if (this.oldu || this.durus) return; this.can -= h * .4 * (W.zor ?? 1); const A = this.asker; A.titre = Math.min(1, A.titre + .4); W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, .6, W.harita.f); this.sonVur = W.t; if (this.can <= 0) { this.oldu = W.t || .01; this.dusT = 7; this.seri = 0; A.tumOyna('diz', { ust: 1, gir: 8, dongu: true }); ses.yer('aci' + (Math.random() * 4 | 0), this.x, this.z, .8); W.hud.bilgi(`${this.ad} yaralandı, toparlanıyor`); bagir(this.ad, 'dus', this); } else if (this.can < 60) bagir(this.ad, 'vur', this, .5); }
  yuru(x, z, hiz, dt, tol) {
    if (uz(this.x, this.z, x, z) < tol) { this.yol = null; return true; }
    if (!this.yol || uz(x, z, this.yx, this.yz) > 1.6 || this.takil > .7) { this.takil = 0; this.yx = x; this.yz = z; this.yol = W.harita.f.yol(this.x, this.z, x, z); this.yi = 1; if (!this.yol) return true; }
    const Y = this.yol; while (this.yi < Y.length - 1 && uz(this.x, this.z, ...Y[this.yi]) < .45) this.yi++; const p = Y[Math.min(this.yi, Y.length - 1)], dx = p[0] - this.x, dz = p[1] - this.z, l = Math.hypot(dx, dz) || 1; if (this.yi >= Y.length - 1 && l < .3) { this.yol = null; return true; }
    this.ix = dx / l * hiz; this.iz = dz / l * hiz; this.takil = Math.max(0, (this.takil || 0) + (Math.hypot(this.vx, this.vz) < hiz * .3 ? dt : -dt)); return false;
  }
  hedefBul() { if (W.sessiz) return null; const F = W.harita.f; let e = null, eu = 17; for (const d of W.dusman) { if (d.oldu || this.gizli && d.durum !== 'savas') continue; const u = uz(this.x, this.z, d.x, d.z); if (u < eu && F.gorur(this.x, 1.5, this.z, d.x, d.boy * .8, d.z)) { eu = u; e = d; } } return e; }
  guncel(dt) {
    const A = this.asker, F = W.harita.f, o = W.oyuncu; this.ix = this.iz = 0;
    if (this.durus === 'esir') { A.kok.position.set(this.x, 0, this.z); A.guncel(dt); return; }
    if (this.oldu) { this.dusT -= dt; A.kok.position.set(this.x, 0, this.z); A.guncel(dt); if (this.dusT <= 0) { this.oldu = 0; this.can = 100; A.tumBirak(4); bagir(this.ad, 'kalk', this); } return; }
    if (W.t - (this.sonVur ?? -9) > 4) this.can = Math.min(100, this.can + dt * 14); if (uz(this.x, this.z, this.kx ?? 99, this.kz ?? 99) > 1.6) { this.kx = this.x; this.kz = this.z; this.yerT = W.t; }
    if ((this.goz -= dt) <= 0) { this.goz = .2; this.H = this.hedefBul(); } if (this.H?.oldu) { if (this.sonAtis > W.t - 1) bagir(this.ad, 'olu', this, .6); this.H = null; } const H = this.H;
    const u = uz(this.x, this.z, o.x, o.z); let kos = false;
    if (this.emir) { this.vardi = this.yuru(this.emir[0], this.emir[1], H ? 2.8 : 4.4, dt, .5); }
    else { // oyuncunun arkasında bir yer: nişan hattına girmesin
      if (u > (H ? 7.5 : 4.2)) this.izle = 1; if (u < 2.8) this.izle = 0; if (this.izle) { kos = u > 7; this.yuru(o.x, o.z, kos ? 6 : 4, dt, 2.6); }
      if (u > 24 && !this.gorun) { const [x, z] = F.it(o.x - Math.sin(o.nisan) * 3, o.z - Math.cos(o.nisan) * 3, .4); if (F.yol(x, z, o.x, o.z)) { this.x = x; this.z = z; this.yol = null; } }
    }
    for (const q of W.dost) if (q !== this && !q.oldu) { const a = uz(this.x, this.z, q.x, q.z); if (a < 1.3 && a > .01) { this.ix += (this.x - q.x) / a * 1.6; this.iz += (this.z - q.z) / a * 1.6; } }
    if (u < 1 && u > .01) { this.ix += (this.x - o.x) / u * 3; this.iz += (this.z - o.z) / u * 3; } if (o.kay <= 0 && H && u < 5) { const s = Math.sin(o.nisan), c = Math.cos(o.nisan), rx = this.x - o.x, rz = this.z - o.z, il = rx * s + rz * c, ya = rx * c - rz * s; if (il > .3 && Math.abs(ya) < .8) { const y = ya < 0 ? -1 : 1; this.ix += c * y * 2.6; this.iz -= s * y * 2.6; } } // atış hattından yana çekil
    const k = yumusa(9, dt); this.vx = lerp(this.vx, this.ix, k); this.vz = lerp(this.vz, this.iz, k); const ex = this.x, ez = this.z;[this.x, this.z] = F.it(this.x + this.vx * dt, this.z + this.vz * dt, .32); const gx = dt ? (this.x - ex) / dt : 0, gz = dt ? (this.z - ez) / dt : 0, h = this.hizG = Math.hypot(gx, gz);
    const hed = H ? Math.atan2(H.x - this.x, H.z - this.z) : h > .5 ? Math.atan2(gx, gz) : this.bak ?? this.nisan; this.nisan = aciYak(this.nisan, hed, yumusa(H ? 11 : 6, dt)); kos &&= !H && h > 4.4;
    // ateş
    this.ara -= dt; if (this.dol > 0) { this.dol -= dt; if (this.dol <= 0) { this.dol = 0; this.mermi = SILAH[this.silah].s; A.ik = 1; } } else if (this.mermi <= 0) { const S = SILAH[this.silah]; this.dol = S.d + .3; A.ust.oyna('doldur', { dongu: false, yeniden: true, hiz: klipSure('doldur') / S.d }); A.ik = 0; ses.yer('sarjorCik', this.x, this.z, .5); bagir(this.ad, 'dol', this, .5); }
    else if (this.seri > 0) { this.ates -= dt; if (!H) { this.seri = 0; } else if (this.ates <= 0) { const S = SILAH[this.silah], d = uz(this.x, this.z, H.x, H.z), y = 1.35; atisYap(this, this.nisan, (H.boy * .66 - y) / Math.max(1, d - .5), y, .045, .4); this.mermi--; this.seri--; this.sonAtis = W.t; this.ates = S.ar * 1.15; if (this.seri <= 0) this.ara = rnd(.5, 1.2); } }
    else if (H && this.ara <= 0 && !this.sus && Math.abs(aciFark(this.nisan, hed)) < .2) { this.seri = 3 + (Math.random() * 3 | 0); this.ates = 0; }
    if (this.calis && !H && h < .3) { if (!this.cal_) { this.cal_ = 1; A.tumOyna('diz', { ust: 1, gir: 5, dongu: true }); } } else if (this.cal_) { this.cal_ = 0; A.tumBirak(6); }
    if (this.dol <= 0) A.ust.oyna(kos ? 'kos' : !W.sin && (H || h > .4) ? 'atesDur' : 'tasi', { gecis: .18 }); A.hareket(gx, gz, this.nisan, { kos, egik: false, dt }); A.kok.position.set(this.x, 0, this.z); A.guncel(dt);
    this.adim += h * dt; if (this.adim > (h > 3 ? 1.5 : .85)) { this.adim = 0; ses.yer('adim' + (Math.random() * 5 | 0), this.x, this.z, h > 3 ? .3 : .16, { yakin: 3, uzak: 14 }); }
  }
  sil() { this.asker.sil(); }
}
