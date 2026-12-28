// Robotlar ve yarı robotlar: insan düşmanın aklı, çelik gövde. Kan yerine kıvılcım, konuşma yerine mekanik ses, gerçek ayak basışında metal adım
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, clamp, lerp, yumusa, aciYak, uz, rnd, kayit } from '../cekirdek.js';
import { TUR, Dusman } from '../dusman.js';
import { Kukla, TURAD } from '../kukla.js';
import { klipSure } from '../karakter.js';
import { olumKlip, oluGuncel } from '../oyuncu.js';
import { zombiHazirla } from '../zombi/zombi.js';
import { ses } from '../ses.js';
import { ag } from '../ag.js';
import { govdeHazirla } from './govde.js';
import { cizgi } from './isin.js';

/** kan: insan yanı var. cek: sırtındaki çekirdeğe gelen merminin çarpanı. boyR, r, ol: gövde ölçüsü. ayak: 0 hafif, 1 ağır, 2 Bekçi */
export const ROBOTLAR = {
  rNobet: { ad: 'Nöbetçi Robot', can: 230, silah: 'ark', h: 7, g: 20, kos: 3.5, seri: [4, 7], ara: [.8, 1.4], tepki: .5, mes: [6, 13], zirh: .8, p: 170, robot: 1, r: .32, boyR: 1.9, ol: 1.12, ayak: 0, ipucu: 'Robot: gövdesi zırhlı. Başındaki göze ateş et' },
  rGozcu: { ad: 'Gözcü Robot', can: 170, silah: 'ray', h: 44, g: 28, kos: 3.2, seri: [1, 1], ara: [2.4, 3.4], tepki: .8, mes: [13, 22], lazer: 1.35, zirh: .85, p: 220, robot: 1, r: .32, boyR: 1.9, ol: 1.12, ayak: 0, ipucu: 'Gözcü: kırmızı çizgi seni bulunca siperin arkasına geç' },
  rAgir: { ad: 'Ağır Robot', can: 680, silah: 'percin', h: 7, g: 20, kos: 2.3, seri: [10, 16], ara: [1.3, 2.1], tepki: .8, mes: [5, 12], zirh: .6, cek: 2.6, p: 320, robot: 1, agir: 1, r: .42, boyR: 2.05, ol: 1.2, ayak: 1, ipucu: 'Ağır Robot: önden zor delinir. Sırtındaki parlayan çekirdeği vur' },
  rYari: { ad: 'Yarı Robot', can: 155, silah: 'ak', cesit: [['ak'], ['ak'], ['ark', 6]], g: 19, kos: 4.6, seri: [3, 6], ara: [.8, 1.5], tepki: .5, mes: [5, 12], p: 130, robot: 1, kan: 1, r: .3, boyR: 1.8, ol: 1.08, ayak: 0 },
  rBicak: { ad: 'Biçici', can: 145, silah: 'tabanca', h: 1, g: 19, kos: 6, seri: [1, 1], ara: [1, 1.5], tepki: .3, mes: [0, 1.5], yakin: 24, p: 170, robot: 1, kan: 1, r: .3, boyR: 1.82, ol: 1.08, ayak: 0, ipucu: 'Biçici: ateş etmez, üstüne koşar. Yaklaşmadan indir ya da kayarak çarp' },
  rBekci: { ad: 'Kasaba Katili', can: 5000, silah: 'percin', h: 8, g: 40, kos: 3.1, seri: [9, 15], ara: [1.2, 1.9], tepki: .5, mes: [5, 12], zirh: .55, cek: 2.4, patron: 1, p: 2500, robot: 1, agir: 1, r: .5, boyR: 2.5, ol: 1.36, ayak: 2 }
};
let hazir; export function robotHazirla() { zombiHazirla(); govdeHazirla(); if (hazir) return; hazir = 1; for (const ad in ROBOTLAR) { TUR[ad] = ROBOTLAR[ad]; TURAD.push(ad); } }
const v = new T.Vector3(), v2 = new T.Vector3(), AY = ['foot_l', 'foot_r'];
const adimG = [.42, .62, 1], ADIM = ['rAdim', 'rAgirAdim', 'rAgirAdim'];
let adT = 0;

/** gövdenin ölçüsü ve göz ışığı; ev sahibindeki ve misafirdeki robotta aynı */
export function kurGovde(k) { const D = k.T; k.r = D.r; k.boyK = D.ol * (.985 + (k.no ?? 0) % 4 * .01); k.asker.kok.scale.setScalar(k.boyK); if (k.tur === 'rGozcu') k.asker.mal.color.setRGB(.6, .68, .8); k.ay = [0, 0]; k.isikU = k.asker.mal.userData.u.uIsik; k.gozT = 0; k.adG = 0; }
/** metal adım: ayak kemiği yere indiği karede. Ekranda çizilmeyen robotta yürünen yola göre */
export function robotAdim(k, dt) {
  const D = k.T, h = Math.hypot(k.vx, k.vz), A = k.asker; let bas = 0; if (k.sars > 0 || k.kay) return; if (k.gorun === false) { k.adG += h * dt; if (k.adG > (h > 2.6 ? 1.6 : .85)) { k.adG = 0; bas = 1; } } else for (let i = 0; i < 2; i++) { A.kemikYer(AY[i], v); const y = v.y / k.boyK; if (y > .165) k.ay[i] = 1; else if (y < .125 && k.ay[i]) { k.ay[i] = 0; if (h > .35) { bas = 1; v2.copy(v); } } }
  if (!bas) return; const g = adimG[D.ayak] * (h > 2.6 ? 1 : .72) * (kayit.ayar.adim ?? 1) * (D.kan ? .62 : 1); if (g && W.t > adT) { adT = W.t + (D.ayak ? .02 : .085); ses.yer(ADIM[D.ayak] + (Math.random() * (D.ayak ? 4 : 5) | 0), k.x, k.z, g, { yakin: D.ayak > 1 ? 8 : 4, uzak: D.ayak > 1 ? 60 : 26, hiz: (D.ayak > 1 ? .84 : 1) * rnd(.95, 1.05), yan: .16 }); }
  if (k.gorun !== false && (h > 2.4 || D.ayak)) for (let i = 0; i < (D.ayak ? 3 : 1); i++) W.efekt.adimTozu(v2.x + rnd(-.15, .15), v2.z + rnd(-.15, .15), rnd(-1, 1), rnd(-1, 1)); if (D.ayak) { const u = uz(k.x, k.z, W.oyuncu.x, W.oyuncu.z); if (u < 13) W.sars((D.ayak > 1 ? .16 : .06) * (1 - u / 13)); }
}
/** göz ışığı: normalde sabit, yaralıyken titrer, ölünce söner */
export function robotGoz(k, dt) {
  const u = k.isikU, D = k.T; if (k.oldu) { const t = W.t - k.oldu; u.value = t > 1.5 ? 0 : t > .5 ? (Math.random() < .25 ? .8 : .05) : Math.random() * 1.4; if (t < 2.2 && Math.random() < dt * (t < 1 ? 9 : 3) && k.gorun !== false) { k.asker.kemikYer('spine_03', v); kivil(v.x + rnd(-.2, .2), v.y + .1, v.z + rnd(-.2, .2), 3); if (Math.random() < .5) ses.yer('rKivil' + (Math.random() * 3 | 0), k.x, k.z, .35); } if (t < 5 && Math.random() < dt * 5 && k.gorun !== false) { k.asker.kemikYer('spine_02', v); W.efekt.N.at(v.x, v.y + .1, v.z, rnd(-.1, .4), rnd(.5, 1), rnd(-.2, .2), { o: rnd(1, 2), s0: .15, s1: .8, k: Math.random() * 3 | 0, c: [.12, .11, .11], a: .55, d: .6, gir: .1 }); } return; }
  const f = k.can / k.canTam; k.gozT -= dt; if (k.parT > 0) { k.parT -= dt; u.value = lerp(u.value, 3.4, yumusa(9, dt)); return; } if (f < .4 && k.gozT < 0) { k.gozT = rnd(.05, .5); u.value = Math.random() < .35 ? .25 : 1; if (k.gorun !== false && Math.random() < .5) { k.asker.kemikYer(Math.random() < .5 ? 'spine_03' : 'upperarm_l', v); kivil(v.x, v.y, v.z, 2); } } else if (f >= .4) u.value = lerp(u.value, 1, yumusa(6, dt));
}
function kivil(x, y, z, n) { for (let i = 0; i < n; i++) W.efekt.I.at(x, y, z, rnd(-3, 3), rnd(.5, 4), rnd(-3, 3), { o: rnd(.15, .4), s0: .035, k: 6, en: 4, yon: 1, c: [1, .82, .5], g: 11 }); W.efekt.I.at(x, y, z, 0, 0, 0, { o: .07, s0: .5, k: 3, c: [.4, .6, 1], a: .7 }); }
const sirttan = (k, o) => o.dx * Math.sin(k.nisan) + o.dz * Math.cos(k.nisan) > .35 && o.y > .85 && o.y < k.boy * .86;
/** isabetin görüntüsü ve sesi; hasarı değiştirmez */
function robotIsabet(k, h, o) {
  const D = k.T, A = k.asker; A.darbe(o.dx, o.dz, clamp(h / (D.agir ? 160 : 60), .15, .8)); A.flas = D.agir ? .3 : .5; A.titre = Math.min(D.agir ? .3 : .8, A.titre + (D.agir ? .1 : .4)); if (o.patlama || o.ates) return; const insan = D.kan && Math.random() < .5; if (D.cek && sirttan(k, o)) { kivil(o.x, o.y, o.z, 6); ses.yer('rKivil' + (Math.random() * 3 | 0), o.x, o.z, .6); k.isikU.value = 2.4; }
  if (insan) { W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, .75, W.harita.f); ses.yer('et' + (Math.random() * 3 | 0), k.x, k.z, .7); } else W.efekt.vurus(o.x - o.dx * .1, o.y, o.z - o.dz * .1, { nx: -o.dx, ny: .25, nz: -o.dz }, 'metal', clamp(Math.sqrt(h / 36), .72, 1.7)); if (!insan || kayit.ayar.kan) { v.set(o.x - o.dx * .12, clamp(o.y, .3, k.boy - .06), o.z - o.dz * .12); A.kok.worldToLocal(v); A.kanEkle(v, rnd(.08, .14)); }
}
function robotOlum(k, o) { ses.yer('rOl' + (Math.random() * 2 | 0), k.x, k.z, k.T.agir ? 1.2 : .9, { yakin: 6, hiz: k.T.agir ? .8 : 1 }); if (k.T.kan) ses.yer('olum' + (Math.random() * 4 | 0), k.x, k.z, .6, { hiz: .86 }); k.asker.kemikYer('spine_03', v); kivil(v.x, v.y, v.z, 12); if (k.T.agir) W.efekt.patlama(k.x, k.z, .55, 1.2); W.efekt.parla(k.x, 1.5, k.z, 60, 0x8fc4ff, .18, 9); }
/** yerde yatan robotun altında kan gölü olmaz */
function robotOluGuncel(k, dt) { const a = kayit.ayar, kan = a.kan; if (!k.T.kan) a.kan = 0; try { oluGuncel(k, dt); } finally { a.kan = kan; } if (k.yere === 1) { k.yere = 2; ses.yer('metal' + (Math.random() * 3 | 0), k.x, k.z, .8, { hiz: .6 }); ses.yer('rAgirAdim' + (Math.random() * 4 | 0), k.x, k.z, .5); if (!k.T.kan) W.efekt.L.koy(5, k.x, 0, k.z, 1.1, .5); } }
const robotSes = k => (tur, sans = 1) => { if (Math.random() > sans || W.sin || W.bitti || W.t < (k.otT || 0)) return; k.otT = W.t + 5; if (tur === 'temas' || tur === 'suphe') ses.yer('rTara' + (Math.random() * 2 | 0), k.x, k.z, .5, { hiz: k.T.agir ? .75 : 1 }); };

export class Robot extends Dusman {
  constructor(tur, x, z, o = {}) { super(tur, x, z, o); this.ses_ = robotSes(this); kurGovde(this); }
  vur(h, o) {
    if (this.oldu) return; const D = this.T, A = this.asker; if (o.ates) { this.can -= h * (D.kan ? .8 : .35); A.flas = .3; if (this.can <= 0) this.ol({ ...o, dx: Math.sin(this.nisan), dz: Math.cos(this.nisan) }); return; }
    const cek = D.cek && !o.patlama && sirttan(this, o); if (cek) h *= D.cek; else if (D.zirh && !o.kafa && !o.patlama) h *= D.zirh; if (D.patron && o.kafa) h *= .55; /* şapkanın altı zırhlı */ if (o.patlama && !D.kan) h *= 1.15; if (o.silah === 'ark' && !D.kan) h *= 1.2; if (this.hal?.ad === 'sersem') h *= 1.5; if (this.durum !== 'savas') h *= 1.25; this.can -= h; const ol = this.can <= 0; robotIsabet(this, h, o); if (o.kim?.taraf === 'oyuncu') W.hud.isabet(o.kafa || cek, ol); if (ol) return this.ol(o);
    { const k = o.kim?.x !== undefined && o.kim.taraf !== 'dusman' ? o.kim : W.oyuncu; if (!k.oldu) this.H = k; this.bil = [k.x, k.z]; } this.gordu(); this.hata = Math.min(.3, this.hata + .06);
    if (!D.agir && h > 30 && rnd() < .3 && !this.sars) { this.sars = .4; A.tumOyna(o.kafa ? 'vurBas' : 'vurGogus', { ust: 1, gir: 14, hiz: 1.4 }); this.seri = 0; this.kilitT = 0; } if (o.patlama && !D.patron) { this.sars = D.agir ? .7 : 1.4; this.iyiS = 0; A.tumOyna(D.agir ? 'vurGogus' : 'savrul', { ust: 1, gir: 14, hiz: 1.3 }); if (!D.agir) W.sonra(.55, () => { if (!this.oldu && this.sars > .3) A.tumOyna('sersem', { gir: 9, hiz: 1.2, gecis: .2 }); }); this.vx += o.dx * (D.agir ? 1.5 : 4.5); this.vz += o.dz * (D.agir ? 1.5 : 4.5); } if (this.varis) { this.cik = false; this.dal = rnd(.6, 1.4); }
  }
  ol(o) { this.can = 0; this.oldu = W.t || .01; this.seri = 0; if (this.cizgi) this.cizgi.visible = false; olumKlip(this, o); this.asker.siluet(false); robotOlum(this, o); W.oldu?.(this, o); this.duyur(o); }
  guncel(dt) { if (this.oldu) { robotGoz(this, dt); return robotOluGuncel(this, dt); } this.adim = -1e9; super.guncel(dt); if (this.oldu) return; this.boy = this.egik ? this.boy : this.T.boyR; robotAdim(this, dt); robotGoz(this, dt); }
}
export class RobotKukla extends Kukla {
  constructor(o) { super(o); this.ses_ = robotSes(this); kurGovde(this); }
  /** benim mermim ona değdi: kan yerine kıvılcım, hasar yine sahibinde */
  vur(h, o) { const E = W.efekt, kan = E.kan, k = kayit.ayar, e = k.kan, y = ses.yer; if (this.oldu || o.kim?.kukla) return; robotIsabet(this, h, o); E.kan = () => { }; k.kan = 0; ses.yer = () => { }; const f = this.asker.flas, t = this.asker.titre; try { super.vur(h, o); } finally { E.kan = kan; k.kan = e; ses.yer = y; } this.asker.flas = f; this.asker.titre = t; }
  ol(o) { if (this.oldu) return; this.oldu = W.t || .01; this.kay = 0; this.hal = null; olumKlip(this, o); if (!o.sessizce) robotOlum(this, o); }
  guncel(dt) { if (this.oldu) { robotGoz(this, dt); return robotOluGuncel(this, dt); } this.adS = -1e9; super.guncel(dt); this.boy = this.egik ? this.boy : this.T.boyR; robotAdim(this, dt); robotGoz(this, dt); this.halGoster?.(dt); }
}

// --- Bekçi: ateş, göz ışını, hücum, yere yumruk. Hamlenin görüntüsü iki sınıfta ortak, hasar yalnız sahibinde
const SURE = { isin: 1.35, hucum: .95, yumruk: .85, sersem: 2.8 };
const BekciKat = Taban => class extends Taban {
  /** hamleye başlar; ad, açı */
  halBasla(ad, a = this.nisan) { this.hal = { ad, t: 0, a, ex: this.x, ez: this.z }; const A = this.asker; if (ad === 'isin') { this.parT = 1.5; ses.yer('rDolum', this.x, this.z, 1, { yakin: 10, uzak: 70 }); } if (ad === 'hucum') { this.parT = .9; ses.yer('rBoru', this.x, this.z, 1.1, { yakin: 12, uzak: 80 }); A.tumOyna('sersem', { ust: 1, gir: 9, hiz: .9 }); } if (ad === 'yumruk') { A.ust.oyna('bicakVur', { dongu: false, yeniden: true, gecis: .12, hiz: klipSure('bicakVur') / 1.25 }); A.ik = 0; ses.yer('rHidrolik0', this.x, this.z, .9, { yakin: 9, hiz: .8 }); } if (ad === 'sersem') { A.tumOyna('sersem', { ust: 1, gir: 12, hiz: .8 }); ses.yer('rOl0', this.x, this.z, .7, { hiz: 1.3 }); kivil(this.x, 1.8, this.z, 14); } if (ad === 'son') { this.hal = null; A.tumBirak(6); A.ik = 1; } }
  gozYer(o) { this.asker.kemikYer('head', o); o.x += Math.sin(this.nisan) * .2; o.z += Math.cos(this.nisan) * .2; o.y += .1; return o; }
  /** ışının yolu: gözden, hedef yüksekliğine, ilk engele kadar */
  isinUc(a, o) { this.gozYer(v); const F = W.harita.f, l = 34, dy = (1.1 - v.y) / 9, n = Math.hypot(1, dy), R = F.isin(v.x, v.y, v.z, Math.sin(a) / n, dy / n, Math.cos(a) / n, l), t = Math.min(R ? R.t : l, v.y / -dy * n); return o.set(v.x + Math.sin(a) / n * t, Math.max(.02, v.y + dy / n * t), v.z + Math.cos(a) / n * t); }
  halCiz(dt) {
    const H = this.hal; if (!H) return; const e = H.t; H.t += dt; if (H.ad === 'isin') { this.isinUc(H.a, v2); if (H.t < SURE.isin) { if (H.t > .25 && (H.t < 1 || (H.t * 24 | 0) % 2)) cizgi(v, v2, 0xff2a14, .018 + H.t * .012, .05, .9); } else if (e < SURE.isin) { for (const [k, c, s] of [[.26, 0xff3a14, .42], [.13, 0xff9a5a, .36], [.05, 0xffffff, .3]]) cizgi(v, v2, c, k, s, 1.1); W.efekt.parla(v2.x, v2.y + .4, v2.z, 160, 0xff5a2a, .3, 14); W.efekt.vurus(v2.x, v2.y, v2.z, { nx: -Math.sin(H.a), ny: .6, nz: -Math.cos(H.a) }, v2.y < .1 ? 'kum' : 'beton', 1.7); ses.yer('ray0', this.x, this.z, 1.3, { yakin: 12, uzak: 90, hiz: .8 }); W.sars(.35); } }
    if (H.ad === 'hucum' && H.t > SURE.hucum && Math.random() < dt * 40) { W.efekt.adimTozu(this.x + rnd(-.6, .6), this.z + rnd(-.6, .6), Math.sin(H.a) * 3, Math.cos(H.a) * 3); }
    if (H.ad === 'yumruk' && e < SURE.yumruk && H.t >= SURE.yumruk) { const x = this.x + Math.sin(this.nisan) * 1.1, z = this.z + Math.cos(this.nisan) * 1.1; ses.yer('rAgirAdim0', x, z, 1.5, { yakin: 12, uzak: 70, hiz: .62 }); ses.yer('dusus0', x, z, 1.2, { yakin: 9, hiz: .6 }); W.efekt.vurus(x, .05, z, { nx: 0, ny: 1, nz: 0 }, 'kum', 1.7); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; W.efekt.N.at(x, .2, z, Math.cos(a) * rnd(6, 9), rnd(.4, 1.4), Math.sin(a) * rnd(6, 9), { o: rnd(.6, 1.1), s0: .5, s1: rnd(1.3, 2.2), k: 7, c: [.78, .62, .43], a: .7, d: 3 }); } const h = W.efekt.halka?.find(h => h.t > .4); if (h) { h.t = 0; h.g = .75; h.m.position.set(x, .12, z); h.m.visible = true; } W.sars(.8 * clamp(1.2 - uz(x, z, W.oyuncu.x, W.oyuncu.z) / 16, 0, 1)); }
  }
};
export class Bekci extends BekciKat(Robot) {
  constructor(tur, x, z, o) { super(tur, x, z, o); this.ozT = 2.5; this.faz = 1; }
  yolla(ad, a) { if (W.ag) ag.yolla({ t: 'kkB', no: this.no, h: ad, a: Math.round(a * 100) / 100 }); }
  hal_(ad, a) { this.halBasla(ad, a); this.yolla(ad, a ?? this.nisan); }
  hedefler() { return [W.oyuncu, ...W.dost].filter(k => k && !k.oldu && !k.durus); }
  can_(k, h, dx, dz) { const l = Math.hypot(dx, dz) || 1; k.vur(h, { dx: dx / l, dz: dz / l, x: k.x, y: 1.2, z: k.z, kim: this, silah: 'percin' }); if (k === W.oyuncu) W.sars(.7); }
  savas(dt) {
    const o = this.H, d = uz(this.x, this.z, o.x, o.z), f = this.can / this.canTam, faz = f < .34 ? 3 : f < .68 ? 2 : 1; if (this.hal) return this.halYurut(dt, o, d); if (faz !== this.faz) { this.faz = faz; this.ozT = 1.6; this.seri = 0; this.hal_('sersem'); this.fazGec?.(faz); return; }
    this.ozT -= dt; if (this.ozT <= 0 && !o.oldu && this.dol === undefined && W.t - this.gorT < 1.2) { const a = Math.atan2(o.x - this.x, o.z - this.z); let ad = 'isin'; if (d < 4.4) ad = 'yumruk'; else if (faz > 1 && d < 15 && d > 4.5 && rnd() < .55 && W.harita.f.gorur(this.x, .6, this.z, o.x, .6, o.z, false)) ad = 'hucum'; if (d < 26) { this.seri = 0; this.egik = false; this.hal_(ad, a); return; } }
    if (this.hedefler().some(k => uz(k.x, k.z, this.x, this.z) < 2.4) && this.ozT > .5) this.ozT = .5; super.savas(dt); this.egik = false;
  }
  halYurut(dt, o, d) {
    const H = this.hal, a = Math.atan2(o.x - this.x, o.z - this.z); this.ivx = this.ivz = 0;
    if (H.ad === 'isin') { if (H.t < 1.02) H.a = aciYak(H.a, a, yumusa(this.faz > 2 ? 5 : 3.6, dt)); this.hedA = H.a; if (H.t >= SURE.isin && !H.at) { H.at = 1; this.isinUc(H.a, v2); this.gozYer(v); const l = uz(v.x, v.z, v2.x, v2.z); for (const k of this.hedefler()) { const rx = k.x - v.x, rz = k.z - v.z, t = rx * Math.sin(H.a) + rz * Math.cos(H.a); if (t > 0 && t < l + .6 && Math.abs(rx * Math.cos(H.a) - rz * Math.sin(H.a)) < .55 && v.y + (v2.y - v.y) * t / l < k.boy + .35) this.can_(k, 30, Math.sin(H.a), Math.cos(H.a)); } } if (H.t > SURE.isin + .5) this.bitir_(rnd(4.5, 7)); }
    if (H.ad === 'hucum') { if (H.t < SURE.hucum - .25) H.a = aciYak(H.a, a, yumusa(6, dt)); this.hedA = H.a; if (H.t > SURE.hucum) { if (!H.kos) { H.kos = 1; this.asker.tumBirak(9); } this.ivx = Math.sin(H.a) * 9.5; this.ivz = Math.cos(H.a) * 9.5; for (const k of this.hedefler()) if (!H['v' + (k.no ?? k.kimlik ?? 'b')] && uz(k.x, k.z, this.x, this.z) < 1.35) { H['v' + (k.no ?? k.kimlik ?? 'b')] = 1; this.can_(k, 27, Math.sin(H.a), Math.cos(H.a)); if (k === W.oyuncu) { k.vx += Math.sin(H.a) * 7; k.vz += Math.cos(H.a) * 7; } } const g = uz(this.x, this.z, H.ex, H.ez); H.ex = this.x; H.ez = this.z; H.dur = H.t > SURE.hucum + .35 && g < 9.5 * dt * .35 ? (H.dur || 0) + dt : 0; if (H.dur > .1) { W.sars(.8); ses.yer('rAgirAdim1', this.x, this.z, 1.4, { yakin: 12, hiz: .6 }); W.efekt.vurus(this.x + Math.sin(H.a) * .6, 1.2, this.z + Math.cos(H.a) * .6, { nx: -Math.sin(H.a), ny: .2, nz: -Math.cos(H.a) }, 'beton', 1.7); this.hal_('sersem'); return; } if (H.t > SURE.hucum + 1.5) this.bitir_(rnd(3, 5)); } }
    if (H.ad === 'yumruk') { this.hedA = a; if (H.t >= SURE.yumruk && !H.at) { H.at = 1; const x = this.x + Math.sin(this.nisan) * 1.1, z = this.z + Math.cos(this.nisan) * 1.1; for (const k of this.hedefler()) { const u = uz(k.x, k.z, x, z); if (u < 4.8 && !(k.kay > 0)) { this.can_(k, 27 * (1 - u / 7), k.x - x, k.z - z); if (k === W.oyuncu) { k.vx += (k.x - x) / (u || 1) * 6; k.vz += (k.z - z) / (u || 1) * 6; } } } } if (H.t > SURE.yumruk + .55) this.bitir_(rnd(2.6, 4.4)); }
    if (H.ad === 'sersem' && H.t > SURE.sersem) this.bitir_(1.6);
  }
  bitir_(ara) { this.hal_('son'); this.ozT = ara / (this.faz > 2 ? 1.35 : 1) / (W.hizK ?? 1); this.ara = rnd(.3, .8); }
  guncel(dt) { super.guncel(dt); if (this.oldu) { this.hal = null; return; } this.halCiz(dt); if (this.hal && this.durum !== 'savas') this.bitir_(1); }
}
export class BekciKukla extends BekciKat(RobotKukla) {
  halAl(m) { if (this.oldu || !['isin', 'hucum', 'yumruk', 'sersem', 'son'].includes(m.h)) return; this.halBasla(m.h, ag.say(m.a, -10, 10, this.nisan)); }
  halGoster(dt) { const H = this.hal; if (H?.ad === 'isin' && H.t < 1.02) H.a = this.nisan; if (H?.ad === 'hucum' && H.t > SURE.hucum && !H.kos) { H.kos = 1; this.asker.tumBirak(9); } this.halCiz(dt); if (H && H.t > 4) this.halBasla('son'); }
}
export const robotYap = (tur, x, z, o) => TUR[tur].patron ? new Bekci(tur, x, z, o) : new Robot(tur, x, z, o);
export const robotKukla = o => TUR[o.tur]?.patron ? new BekciKukla(o) : new RobotKukla(o);
