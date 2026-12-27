// Zombiler: duyar, görür, araştırır, kovalar, yakından vurur. Silahları yoktur.
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, TAU, clamp, lerp, yumusa, aciFark, aciYak, uz, rnd, sec, kayit } from '../cekirdek.js';
import { Asker, klipSure, klipEkle, geoEkle, askerGeo, askerPar } from '../karakter.js';
import { olumKlip, oluGuncel } from '../oyuncu.js';
import { TUR } from '../dusman.js';
import { TURAD } from '../kukla.js';
import { ses } from '../ses.js';
import { alevKac } from '../alev.js';
import { ZKLIP } from '../veri/zombiler.js';

/** g: görüş, yur: gezinme, kos: kovalama hızı, vur: hasar, bul: bulaşma, duyma: kulak çarpanı */
const TIP = {
  zAksak: { ad: 'Aksak', can: 95, g: 8.5, yur: .62, kos: 2.4, vur: 12, bul: 6, menzil: 1.25, p: 60, klip: ['zYuru2', 'zYuru3'] },
  zKosar: { ad: 'Koşan', can: 70, g: 10, yur: .95, kos: 4.8, vur: 10, bul: 5, menzil: 1.25, p: 90, klip: ['zYuru'], ipucu: 'Koşan: hızlıdır ama çabuk düşer. Dar yerde karşıla' },
  zCigirtkan: { ad: 'Çığırtkan', can: 60, g: 11, yur: .6, kos: 2.2, vur: 10, bul: 5, menzil: 1.2, p: 130, klip: ['zYuru3'], cig: 1, ipucu: 'Çığırtkan: seni görürse bütün bölgeyi çağırır. Önce onu sustur' },
  zDev: { ad: 'Dev', can: 420, g: 8, yur: .55, kos: 3.1, vur: 30, bul: 12, menzil: 1.6, p: 260, klip: ['zYuru2'], dev: 1, ipucu: 'Dev: sırtından bile tek bıçakta düşmez. Sessizce çevresinden dolaş' }
};
export const zombiMi = d => !!d.T?.zombi;

// --- görünüş: asker gövdesinden teçhizatsız, yırtık giysili, çıplak elli zombi
const PAR = askerPar('kosucu'), kalir = i => i < PAR.agiz || i >= PAR.bot_l[0] && i < PAR.bot_l[1] || i >= PAR.bot_r[0] && i < PAR.bot_r[1];
const RENK = { zAksak: [[.30, .27, .22], [.16, .17, .20]], zKosar: [[.36, .13, .11], [.14, .15, .19]], zCigirtkan: [[.42, .40, .36], [.20, .17, .14]], zDev: [[.20, .24, .17], [.13, .12, .11]] };
function gurultu(x, y, z) { const h = (a, b, c) => { const s = Math.sin(a * 41.3 + b * 289.1 + c * 97.7) * 4375.5; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, u = t => t * t * (3 - 2 * t), F = u(f), G = u(g), E = u(e); let s = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += h(i + a, j + b, k + c) * (a ? F : 1 - F) * (b ? G : 1 - G) * (c ? E : 1 - E); return s; }
function geolar() {
  const K = askerGeo('kosucu'), B = K.userData.bol, I = K.index.array, L = [], bol = []; for (const [b, n] of B) { const o = L.length; for (let i = b; i < b + n; i += 3) if (kalir(I[i]) && kalir(I[i + 1]) && kalir(I[i + 2])) L.push(I[i], I[i + 1], I[i + 2]); bol.push([o, L.length - o]); }
  const ix = new T.BufferAttribute(new Uint16Array(L), 1), P = K.attributes.position, C0 = K.attributes.color.array, n = P.count, uv = K.attributes.uv.clone(); let yu = [.12, .12]; { const U = K.attributes.uv; let s = 0, a = 0, b = 0; for (let i = PAR.giysi; i < PAR.yuz; i++) { const y = P.getY(i), z = P.getZ(i), x = Math.abs(P.getX(i)); if (x > .035 && x < .06 && y > 1.56 && y < 1.62 && z > .02) { a += U.getX(i); b += U.getY(i); s++; } } if (s) yu = [a / s, b / s]; }
  const ten = (i, x, y, z) => i < PAR.boyun; for (let i = 0; i < PAR.boyun; i++) uv.setXY(i, yu[0] + (P.getX(i) * 9 % 1) * .004, yu[1] + (P.getY(i) * 9 % 1) * .004); uv.needsUpdate = true;
  for (const ad in RENK) {
    const [ust, alt] = RENK[ad], c = new Uint8Array(n * 4), sq = v => Math.round(255 * Math.sqrt(clamp(v, 0, 1))), koy = (i, r, g, b, a) => { c[i * 4] = sq(r); c[i * 4 + 1] = sq(g); c[i * 4 + 2] = sq(b); c[i * 4 + 3] = a; }, t = ad.length * 3.7;
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), g = gurultu(x * 9 + t, y * 9, z * 9), g2 = gurultu(x * 31, y * 31 + t, z * 31), a0 = c[i * 4 + 3] = C0[i * 4 + 3];
      if (ten(i, x, y, z)) { const k = .34 + .30 * g2, p = g > .62 ? .45 : 1; koy(i, k * .36 * p + .05 * (p < 1), k * p * .60, k * .52 * p, a0); }
      else if (i < PAR.giysi) { const T_ = y < .98 ? alt : ust, yir = g > .69, kan = !yir && gurultu(x * 5 + 7, y * 5 + t, z * 5) > .66, k = .75 + .5 * g2; if (yir) koy(i, .066 * k, .070 * k, .046 * k, 13); else if (kan) koy(i, .062 * k, .009, .007, 13); else koy(i, T_[0] * k * .15, T_[1] * k * .15, T_[2] * k * .13, 13); }
      else if (i < PAR.yuz) { const k = .30 + .24 * g2, kan = y < 1.60 && z > 0 && g > .5; koy(i, kan ? .16 : k * .44, kan ? .02 : k * .62, kan ? .018 : k * .54, a0); }
      else if (i < PAR.sac) koy(i, .012 + .012 * g2, .010 + .010 * g2, .008 + .008 * g2, a0); else if (i < PAR.goz) koy(i, .75, .72, .55, a0); else if (i < PAR.agiz) koy(i, .12, .01, .01, a0); else { const k = .5 + .5 * g2; koy(i, .035 * k, .029 * k, .024 * k, a0); } }
    const G = new T.BufferGeometry(); for (const k in K.attributes) G.setAttribute(k, K.attributes[k]); G.setAttribute('color', new T.BufferAttribute(c, 4, true)); G.setAttribute('uv', uv); G.setIndex(ix); G.boundingBox = K.boundingBox; G.boundingSphere = K.boundingSphere; G.userData.bol = bol; geoEkle(ad, G);
  }
}
let hazir; export function zombiHazirla() { if (hazir) return; hazir = 1; klipEkle(ZKLIP); geolar(); for (const k in TIP) { TUR[k] = { zombi: 1, silah: null, ...TIP[k] }; if (!TURAD.includes(k)) TURAD.push(k); } }

const v = new T.Vector3(), DOGAL = { zYuru: .95, zYuru2: .52, zYuru3: .57, zKos: 4.62 };
/** zombi sesi: aynı anda çok ses çıkmaz */
let sonSes = 0; export const inle = (d, tur, g, o = {}) => { if (tur === 'zin' && W.t - sonSes < .5 && W.t >= sonSes) return; sonSes = W.t; const n = { zin: 5, zfark: 3, zvur: 3, zol: 3, zcig: 2, zye: 3 }[tur]; ses.yer(tur + (1 + Math.random() * n | 0), d.x, d.z, g, { yakin: 4, uzak: 26, yan: .22, hiz: (d.T.dev ? .72 : d.T.cig ? 1.12 : 1) * d.ton, ...o }); };
/** en yakın sağ oyuncu */
export const hedef = d => { let e = null, eu = 1e9; for (const o of [W.oyuncu, ...W.dost]) { if (!o || o.oldu || o.yerde) continue; const u = uz(d.x, d.z, o.x, o.z) - (d.H === o ? 2 : 0); if (u < eu) { eu = u; e = o; } } return e; };
let no = 0; export const noSifirla = () => { no = 0; };

/** parmaklar, boy ve yürüyüş türü */
export function giydir(d) { const A = d.asker, D = d.T; for (const [n, q] of Object.entries(ZKLIP.parmak || {})) A.kemik[Asker.kemikAd.indexOf(n)]?.quaternion.fromArray(q); A.kok.scale.setScalar(D.dev ? 1.28 : rnd(1.0, 1.08)); A.ik = 0; d.yurK = sec(D.klip); d.durK = Math.random() < .5 ? 'zDur' : 'zDur2'; A.adimB = 1; }
/** hıza uyan yürüyüş ya da koşu klibi, adım boyu ayarlı */
export function hareketKlip(d, h, dt, klip) { const A = d.asker; let hiz = 1; if (h > .22) { klip = h > 1.9 ? 'zKos' : d.yurK; const r = h / (DOGAL[klip] * A.kok.scale.x); hiz = clamp(Math.pow(r, .7), .55, 2.1); A.adimB = lerp(A.adimB ?? 1, clamp(r / hiz, .6, 1.5), yumusa(8, dt)); } else A.adimB = 1; if (klip === 'zKos' && d.gorun !== false) hiz = clamp(hiz, .62, 1.35); d.oyna(klip, hiz); }

export class Zombi {
  /** o: {a, dur: 'gez'|'ye'|'dur', hucum, x0} */
  constructor(tur, x, z, o = {}) {
    const D = this.T = TUR[tur]; Object.assign(this, { tur, taraf: 'dusman', x, z, vx: 0, vz: 0, ivx: 0, ivz: 0, can: D.can * (W.canK ?? 1), boy: D.dev ? 2.05 : 1.74, boyT: 1.74, r: D.dev ? .42 : .31, silah: null, seri: 0, durum: 'devriye', hal: o.dur || 'gez', ev: [x, z], dikkat: 0, isaret: 0, isaretT: '?', no: o.no ?? no++, sars: 0, adim: 0, goz: rnd(.15), bek: rnd(1, 5), at: 0, vurB: 0, ton: rnd(.86, 1.12), inT: rnd(2, 12), gorT: -99, zombi: 1 }); no = Math.max(no, this.no + 1); this.canTam = this.can;
    const A = this.asker = new Asker(tur, W.sahne); giydir(this); this.nisan = A.kalca = A.nisan = o.a ?? rnd(TAU); this.oyna(this.durK, 1, 0); A.alt.t = A.ust.t = rnd(1.2); A.kok.position.set(x, 0, z); this.H = hedef(this); if (o.hucum) { this.kovala(this.H, 1); }
  }
  /** ağ bayrakları, ZKukla okur */
  bay() { return (this.hal === 'ye' && this.durum === 'devriye' ? 1 : 0) | (this.at > 0 ? 2 : 0) | (this.durum === 'savas' ? 4 : 0) | (this.sars > 1 ? 16 : this.sars > 0 ? 8 : 0) | (this.durum === 'ara' ? 32 : 0); }
  oyna(k, hiz = 1, gecis = .28) { const o = { hiz, gecis }; this.asker.alt.oyna(k, o); this.asker.ust.oyna(k, o); }
  /** ses duydu: hafifse döner bakar, güçlüyse gider */
  duy(x, z, kim) { if (this.oldu || this.can <= 0) return; if (this.durum === 'savas') { if (W.t - this.gorT > 1) this.bil = [x, z]; return; } const u = uz(this.x, this.z, x, z), s = Math.min(2.5, u * .16); this.bil = [x + rnd(-s, s), z + rnd(-s, s)]; if (this.durum === 'devriye') { this.isaret = 1.5; this.isaretT = '?'; if (Math.random() < .6) inle(this, 'zin', .8); } this.durum = 'ara'; this.yol = null; this.aramaT = 9; this.bek = rnd(.35, 1); this.hal = 'gez'; }
  gordu() { this.kovala(hedef(this)); }
  kovala(o, sessiz) {
    if (!o || this.oldu) return; const yeni = this.durum !== 'savas'; this.durum = 'savas'; this.H = o; this.bil = [o.x, o.z]; this.gorT = W.t; if (!yeni) return; this.hal = 'gez'; this.yol = null; if (sessiz) return; this.isaret = 1.2; this.isaretT = '!'; inle(this, 'zfark', 1); if (this.T.ipucu && !kayit.tanit[this.tur] && this.ekranda) { kayit.tanit[this.tur] = 1; W.hud.duyuru(this.T.ad.toLocaleUpperCase('tr'), this.T.ipucu.split(': ')[1]); }
    if (this.T.cig && !this.cigB) { this.cigB = 1; this.sars = 2.0; this.vx = this.vz = 0; this.asker.tumOyna('zBagir', { gir: 6, hiz: 1.5 }); W.sonra(.35, () => { if (this.oldu) return; ses.yer('zcig' + (1 + Math.random() * 2 | 0), this.x, this.z, 1.3, { yakin: 12, uzak: 60, yan: .5 }); W.halka?.(this.x, this.z, 28, 0xff5a3a); for (const d of W.dusman) if (d !== this && !d.oldu && uz(d.x, d.z, this.x, this.z) < 28) d.duy(o.x, o.z, this); W.gorev.ciglik?.(this); }); }
    else W.sonra(rnd(.3, .7), () => { if (!this.oldu) for (const d of W.dusman) if (d !== this && !d.oldu && d.durum !== 'savas' && uz(d.x, d.z, this.x, this.z) < 6.5) d.duy(this.x, this.z, this); });
  }
  gor(dt) {
    this.goz -= dt; if (this.goz > 0) return; const ge = .15 - this.goz; this.goz = .15; this.gorur = false; if (W.sessiz) return; const sv = this.durum === 'savas'; let en = 0, K = null; const F = W.harita.f;
    for (const o of [W.oyuncu, ...W.dost]) { if (!o || o.oldu || o.yerde) continue; const u = uz(this.x, this.z, o.x, o.z), gizli = o.egik && W.harita.calida?.(o.x, o.z), R = this.T.g * (W.gorusK ?? 1) * (gizli ? sv && W.t - this.gorT < 1 ? .5 : .16 : sv ? 1.55 : o.egik ? .58 : o.kos ? 1.3 : 1) * (this.hal === 'ye' ? .6 : 1) * (o.arabada ? 1.8 : 1); if (u > R) continue; const f = Math.abs(aciFark(this.nisan, Math.atan2(o.x - this.x, o.z - this.z))); if (f > (sv ? 2.2 : 1.0) && u > (o.egik ? .5 : o.kos ? 2 : .9)) continue; if (!F.gorur(this.x, 1.55, this.z, o.x, o.boy * .9, o.z)) continue; const k = (sv ? 9 : lerp(4.2, .7, clamp((u - 1.5) / (R - 1.5 || 1), 0, 1))) * (o.egik ? .7 : 1); if (k > en) { en = k; K = o; } }
    if (!K) { this.dikkat = Math.max(0, this.dikkat - ge * .3); return; } this.dikkat = Math.min(1, this.dikkat + ge * en * (W.fark ?? 1)); if (this.dikkat > .3 && this.durum === 'devriye') { this.duy(K.x, K.z); this.bek = .8; } if (this.dikkat >= 1) { this.gorur = true; this.gorT = W.t; this.kovala(K); }
  }
  git(x, z, hiz, dt, tol = .5) {
    const u = uz(this.x, this.z, x, z); if (u < tol) { this.yol = null; return true; } const F = W.harita.f; this.dogT = (this.dogT || 0) - dt; if (this.dogT <= 0) { this.dogT = .35; this.dog = u < 14 && F.duzYol([this.x, this.z], [x, z]); }
    let hx = x, hz = z; if (!this.dog) { if (!this.yol || uz(this.yx, this.yz, x, z) > 1.6 || this.takil > .9) { if (W.yolHak <= 0) { if (!this.yol) return false; } else { W.yolHak--; this.takil = 0; this.yx = x; this.yz = z; this.yol = F.yol(this.x, this.z, x, z); this.yi = 1; if (!this.yol) return true; } } while (this.yi < this.yol.length - 1 && uz(this.x, this.z, ...this.yol[this.yi]) < .55) this.yi++; const p = this.yol[Math.min(this.yi, this.yol.length - 1)]; if (this.yi >= this.yol.length - 1 && uz(this.x, this.z, p[0], p[1]) < tol) { this.yol = null; return true; } hx = p[0]; hz = p[1]; } else this.yol = null;
    const a = Math.atan2(hx - this.x, hz - this.z); this.ivx = Math.sin(a) * hiz; this.ivz = Math.cos(a) * hiz; const g = Math.hypot(this.vx, this.vz); this.takil = g < hiz * .25 ? (this.takil || 0) + dt : 0; return false;
  }
  vur(h, o) {
    if (this.oldu) return; const D = this.T, A = this.asker; h *= o.kafa ? 1.5 : o.bicak ? 1 : o.patlama || o.araba ? 1.25 : .62; this.can -= h; this.sonV = W.t; A.flas = .5; A.titre = Math.min(1, A.titre + .5); if (!o.ates) { W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, o.kafa ? 1.3 : .8, W.harita.f); if (kayit.ayar.kan) { v.set(o.x - o.dx * .12, clamp(o.y, .3, 1.7), o.z - o.dz * .12); A.kok.worldToLocal(v); A.kanEkle(v, rnd(.1, .17)); } ses.yer('et' + (Math.random() * 3 | 0), this.x, this.z, .8); } if (o.kim === W.oyuncu) W.hud.isabet(o.kafa, this.can <= 0);
    if (this.can <= 0) { this.ol(o); return; } const s = o.kim?.x !== undefined ? o.kim : this.H; if (s && this.durum !== 'savas') { this.duy(s.x, s.z); this.bek = 0; } if (h > (D.dev ? 90 : 26) && !(this.sars > 0)) { this.sars = .42; this.at = 0; A.tumOyna(o.kafa ? 'vurBas' : 'vurGogus', { gir: 14, hiz: 1.5 }); this.vx += o.dx * 1.6; this.vz += o.dz * 1.6; }
  }
  tutus(h, o) { if (this.oldu) return; this.can -= h * 1.6; this.asker.flas = .35; if (this.can <= 0) this.ol({ ...o, dx: Math.sin(this.nisan), dz: Math.cos(this.nisan) }); }
  ol(o) { this.can = 0; this.oldu = W.t || .01; this.at = 0; olumKlip(this, o); this.asker.siluet(false); if (!o.sessiz) inle(this, 'zol', .9); else ses.yer('bicakSap', this.x, this.z, .6); W.oldu?.(this, o); }
  guncel(dt) {
    if (this.oldu) return oluGuncel(this, dt); const uzak = this.gorun === false, F = W.harita.f, D = this.T, A = this.asker; if (uzak) { this.bir = (this.bir || 0) + dt; if (this.bir < .1) return; dt = Math.min(.25, this.bir); this.bir = 0; } this.isaret -= dt; this.vurB -= dt; this.ivx = this.ivz = 0;
    if ((this.hedT = (this.hedT || 0) - dt) <= 0) { this.hedT = .6; if (!this.H || this.H.oldu || this.H.yerde || W.dost.length) this.H = hedef(this) || this.H; } const o = this.H, od = o ? uz(this.x, this.z, o.x, o.z) : 99, sv = this.durum === 'savas';
    if ((this.inT -= dt) <= 0) { this.inT = sv ? rnd(1.6, 4) : rnd(5, 15); if (this.hal === 'ye' && !sv) ses.yer('zye' + (1 + Math.random() * 3 | 0), this.x, this.z, .5, { uzak: 14 }); else inle(this, 'zin', sv ? .85 : .55); }
    let klip = this.durK; if (this.sars > 0) { this.sars -= dt; if (this.sars <= 0) { this.sars = 0; A.tumBirak(7); } }
    else if (this.at > 0) { this.at -= dt; if (this.hedA !== undefined) this.hedA = Math.atan2(o.x - this.x, o.z - this.z); if (!this.degdi && this.at < this.atS - .46) { this.degdi = 1; if (od < D.menzil + .45 && Math.abs(aciFark(this.nisan, Math.atan2(o.x - this.x, o.z - this.z))) < 1.0 && !(o.kay > 0) && F.gorur(this.x, 1, this.z, o.x, .9, o.z, false)) this.carp(o); } if (this.at <= 0) { A.tumBirak(6); this.vurB = rnd(.35, .8) / (W.hizK ?? 1); } }
    else {
      this.gor(dt); if (sv) { // kovala
        if (!o || o.oldu || o.yerde || W.t - this.gorT > 6 && !W.kusatma) { this.durum = 'ara'; this.aramaT = 8; this.dikkat = .5; this.bek = 0; this.bil ??= [this.x, this.z]; } else { if (this.gorur || W.kusatma || W.t - this.gorT < .8) this.bil = [o.x, o.z]; const h = D.kos * (W.hizK ?? 1) * (W.t - (this.sonV ?? -9) < .5 ? .6 : 1); if (od < D.menzil && this.vurB <= 0 && (this.gorur || od < 1.6)) { this.at = this.atS = D.dev ? 1.15 : .95; this.degdi = 0; this.hedA = 0; A.tumOyna('zVur', { gir: 10, hiz: klipSure('zVur') / (this.atS + .25) }); inle(this, 'zvur', .9); } else if (od > D.menzil * .75) { if (this.git(this.bil[0], this.bil[1], h, dt, .7) && !this.gorur && !W.kusatma) { this.durum = 'ara'; this.aramaT = 7; this.bek = .6; } } }
      } else if (this.durum === 'ara') { this.aramaT -= dt; this.bek -= dt; if (this.bek > 0) this.hedA = Math.atan2(this.bil[0] - this.x, this.bil[1] - this.z); else if (this.git(this.bil[0], this.bil[1], D.yur * 1.7, dt, .9)) { this.bek = rnd(1.2, 2.6); this.bil = [clamp(this.x + rnd(-4, 4), -F.w / 2 + 1, F.w / 2 - 1), clamp(this.z + rnd(-4, 4), -F.d / 2 + 1, F.d / 2 - 1)]; } if (this.aramaT < 0) { this.durum = 'devriye'; this.dikkat = 0; this.yol = null; this.gez = null; this.bek = 0; } }
      else if (this.hal === 'ye') klip = 'tamir'; else if (this.hal === 'dur') { this.bek -= dt; if (this.bek <= 0) { this.bek = rnd(3, 8); this.hedA = this.nisan + rnd(-1.4, 1.4); } }
      else { this.bek -= dt; if (this.bek <= 0) { this.gez ??= [clamp(this.ev[0] + rnd(-6, 6), -F.w / 2 + 1, F.w / 2 - 1), clamp(this.ev[1] + rnd(-6, 6), -F.d / 2 + 1, F.d / 2 - 1)]; if (this.git(this.gez[0], this.gez[1], D.yur, dt, .7)) { this.gez = null; this.bek = rnd(2, 6); this.hedA = this.nisan + rnd(-1.6, 1.6); } } }
    }
    const ih = Math.hypot(this.ivx, this.ivz); for (const d of W.dusman) { if (d === this || d.oldu) continue; const dx = this.x - d.x, dz = this.z - d.z, l = Math.hypot(dx, dz), R = this.r + d.r + .12; if (l < R && l > .01) { this.ivx += dx / l * (R - l) * 5; this.ivz += dz / l * (R - l) * 5; } } if (W.alev.length) alevKac(this); if (o && od < .7 && od > .01 && !o.arabada) { this.ivx += (this.x - o.x) / od * 3; this.ivz += (this.z - o.z) / od * 3; }
    const iv = yumusa(this.sars > 0 || this.at > 0 ? 5 : 7, dt); this.vx = lerp(this.vx, this.ivx, iv); this.vz = lerp(this.vz, this.ivz, iv); const ex = this.x, ez = this.z;[this.x, this.z] = F.it(this.x + this.vx * dt, this.z + this.vz * dt, this.r); const h = Math.hypot(this.x - ex, this.z - ez) / (dt || 1);
    const hed = this.at > 0 || sv && od < 2.2 ? Math.atan2(o.x - this.x, o.z - this.z) : ih > .25 ? Math.atan2(this.ivx, this.ivz) : this.hedA ?? this.nisan; this.nisan = aciYak(this.nisan, hed, yumusa(sv ? 7 : 2.6, dt)); 
    hareketKlip(this, h, dt, klip); A.kalca = A.nisan = this.nisan; A.kok.position.set(this.x, 0, this.z); if (!uzak) A.guncel(dt); this.adim += h * dt; if (this.adim > (h > 3 ? 1.5 : .8)) { this.adim = 0; ses.yer('ot' + (Math.random() * 5 | 0), this.x, this.z, h > 3 ? .5 : .28, { yakin: 3, uzak: 15 }); }
  }
  carp(o) { const a = Math.atan2(o.x - this.x, o.z - this.z), H = { dx: Math.sin(a), dz: Math.cos(a), x: o.x, y: 1.25, z: o.z, kim: this, isir: this.T.bul }; if (o.arabada) { o.arabada.hasar(this.T.dev ? 14 : 5); ses.yer('carp', this.x, this.z, .4); } else if (o.kukla) W.gorev.agVur?.(o, this.T.vur, H); else { o.vur(this.T.vur, H); W.gorev.isirdi?.(o, this.T.bul); } }
  sil() { this.silindi = 1; this.asker.sil(); }
}
/** bu zombinin arkasında mı (sessiz bıçak) */
export const arkasinda = (o, d) => { const u = uz(o.x, o.z, d.x, d.z); return u < 1.55 && d.durum !== 'savas' && !(d.at > 0) && (d.hal === 'ye' && d.durum === 'devriye' ? 1 : Math.abs(aciFark(d.nisan, Math.atan2(d.x - o.x, d.z - o.z))) < 1.25); };
