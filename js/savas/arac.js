// "Kar Körlüğü" araçları: sürülen cip, kasası makineli kamyon, düşman kamyoneti, zırhlı, makineli yuvası, barikat, uçak.
// Tek kişide ve oda sahibinde her şey burada yürür; misafirde aynı nesneler SV.yolla ile gelen duruma uyar.
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, TAU, clamp, lerp, yumusa, aciFark, aciYak, uz, rnd, kayit, titret } from '../cekirdek.js';
import { girdi as g } from '../girdi.js';
import { ses } from '../ses.js';
import { esyaGeo, esyaKat, kareRenk, kirli } from '../modeller.js';
import { Asker } from '../karakter.js';
import { SILAH, atisYap, mermi, patlat } from '../silah.js';
import { olumKlip, oluGuncel } from '../oyuncu.js';
import { kalkanSes } from '../dusman.js';
import { donguBasla } from '../zombi/hayat.js';
import { SV } from './sv.js';
import { AracCam } from '../araccam.js';

const mal = (renk = 0xffffff) => kirli(kareRenk(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .12, color: renk })), 0);
let MAL, YANIK; const malzeme = () => MAL ??= mal(), yanik = () => YANIK ??= mal(0x2a2624);
const y2 = n => Math.round(n * 100) / 100, sayi = (v, y) => Number.isFinite(v) ? v : y;
export const parca = ad => { const m = new T.Mesh(esyaGeo(ad), malzeme()); m.name = ad; m.castShadow = m.receiveShadow = true; return esyaKat(m); };

/** yumuşatılmış yol: uzunluk boyunca yer ve yön verir */
export class Rota {
  constructor(L) {
    const C = new T.CatmullRomCurve3(L.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), n = L.length * 14; this.P = C.getPoints(n); this.S = [0];
    for (let i = 1; i <= n; i++) this.S.push(this.S[i - 1] + this.P[i].distanceTo(this.P[i - 1])); this.boy = this.S[n];
  }
  /** s metre sonrası, yan: yolun soluna kayma */
  yer(s, yan = 0) { const S = this.S, P = this.P; s = clamp(s, 0, this.boy); let i = 1; while (i < S.length - 1 && S[i] < s) i++; const f = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = P[i - 1], b = P[i], y = Math.atan2(b.x - a.x, b.z - a.z); return [a.x + (b.x - a.x) * f + Math.cos(y) * yan, a.z + (b.z - a.z) * f - Math.sin(y) * yan, y]; }
  /** verilen noktaya en yakın uzaklık */
  bul(x, z) { let e = 0, eu = 1e9; this.P.forEach((p, i) => { const u = uz(p.x, p.z, x, z); if (u < eu) { eu = u; e = i; } }); return this.S[e]; }
}

const TIP = {
  cip: { govde: ['sCip'], cam: 'cip', tek: 'sTeker', yer: [[-.74, 1.32], [.74, 1.32], [-.74, -1.3], [.74, -1.3]], ty: .43, en: 1.0, boy: 2.2 },
  pikap: { govde: ['sPikap'], tek: 'sTeker', yer: [[-.8, 1.6], [.8, 1.6], [-.8, -1.55], [.8, -1.55]], ty: .42, en: 1.1, boy: 2.6 },
  kamyon: { govde: ['sKamyon'], tek: 'sTekerB', yer: [[-.95, 2.5], [.95, 2.5], [-.95, -1], [.95, -1], [-.95, -2.35], [.95, -2.35]], ty: .52, en: 1.3, boy: 3.5 },
  zirhli: { govde: ['sZirhli'], tek: 'sTekerB', yer: [[-1.05, 2.25], [1.05, 2.25], [-1.05, .85], [1.05, .85], [-1.05, -.75], [1.05, -.75], [-1.05, -2.2], [1.05, -2.2]], ty: .52, en: 1.35, boy: 3.7 }
};
/** tekerlekli her aracın ortak yanı: görüntü, engel, ses, hasar dumanı, uzaktan gelen durum */
class Tekerli {
  constructor(tur, no, x, z, a, can) {
    const D = this.D = TIP[tur]; Object.assign(this, { tur, no, x, z, a, v: 0, d: 0, can, canTam: can, batik: 0, tk: 0, uzak: !!W.ag && !SV.h?.yonet, taraf: 'dusman' });
    const G = this.m = new T.Group(); this.govde = new T.Group(); G.add(this.govde); for (const ad of D.govde) this.govde.add(parca(ad)); if (D.cam) this.cam = new AracCam(D.cam, this.govde); this.teker = D.yer.map(([X, Z]) => { const p = new T.Group(), t = parca(D.tek); p.position.set(X, D.ty, Z); if (X < 0) t.rotation.y = PI; p.add(t); G.add(p); return { p, t, on: Z > 1.4 || tur === 'cip' && Z > 0, s: X < 0 ? -1 : 1 }; });
    W.sahne.add(G); W.gec.push(G); this.koy();
  }
  koy() { this.m.position.set(this.x, 0, this.z); this.m.rotation.y = this.a; }
  yerel(X, Z) { const s = Math.sin(this.a), c = Math.cos(this.a); return [this.x + X * c + Z * s, this.z - X * s + Z * c]; }
  engel(v) { const F = W.harita.f; if (v && !this.e) { this.e = F.ekle(this.x, this.z, this.D.en, this.D.boy, 1.6, { a: this.a, tip: 'metal', siperYok: 1 }); F.tara?.(this.x, this.z, 4); } else if (!v && this.e) { F.cikar(this.e); F.tara?.(this.x, this.z, 4); this.e = null; } }
  /** karede bir kez çalışır; yolcular aracı kendilerinden önce ilerletir ki görüntü bir kare geride kalmasın */
  kare(dt) { if (this.kT === W.t) return; this.kT = W.t; if (this.uzak) this.uzakKare(dt); else this.adim(dt); this.koy(); this.don(dt); this.duman(dt); this.sesle(); }
  don(dt) { this.tk += this.v / this.D.ty * dt; for (const t of this.teker) { t.t.rotation.set(0, t.s < 0 ? PI : 0, 0); t.t.rotateX(this.tk * t.s); if (t.on) t.p.rotation.y = this.d * .5; } const h = Math.abs(this.v), k = yumusa(6, dt), iv = dt ? clamp((this.v - (this.ov ?? this.v)) / dt, -14, 14) : 0; this.ov = this.v; if (!this.batik) { this.govde.rotation.z = lerp(this.govde.rotation.z, this.d * this.v / 13 * .05, k); this.govde.rotation.x = lerp(this.govde.rotation.x, -iv * .0035, k); this.govde.position.y = Math.sin(this.tk * .9) * .008 * Math.min(1, h / 4) + Math.sin(this.tk * .31) * .012 * Math.min(1, h / 4); } if (h > 4 && Math.random() < dt * 22) { const [x, z] = this.yerel(rnd(-1, 1), -this.D.boy + .3); W.efekt.adimTozu(x, z, -Math.sin(this.a) * 2, -Math.cos(this.a) * 2); } }
  duman(dt) { if (this.can > this.canTam * .4 && !this.batik || Math.random() > dt * (this.batik ? 9 : 5)) return; const [x, z] = this.yerel(rnd(-.4, .4), this.batik ? rnd(-1, 1.4) : this.D.boy - .7); W.efekt.N.at(x, 1.2, z, rnd(-.3, .3), 1.3, rnd(-.3, .3), { o: 1.9, s0: .3, s1: 1.4, k: Math.random() * 3 | 0, c: [.17, .17, .17], a: .5, d: 1 }); }
  sesle() { const o = W.oyuncu; if (this.batik || this.sessiz) { this.motor?.duzey(0); return; } const h = Math.abs(this.v), ic = o.arabada === this, u = ic ? 0 : uz(this.x, this.z, o.x, o.z); this.motor ??= donguBasla('motor', 0); this.motor?.duzey((.26 + h / 14 * .26) * (ic ? 1 : clamp(1 - u / 46, 0, 1)), (this.ton || 1) * (.78 + h / 14 * .8)); }
  /** [no, x, z, yön, hız, direksiyon, can, durum] */
  durumVer() { return [this.no, y2(this.x), y2(this.z), y2(this.a % TAU), y2(this.v), y2(this.d), Math.round(this.can), this.batik, ...this.ekVer?.() || []]; }
  durumAl(L) { const F = W.harita.f; this.h_ = [clamp(sayi(L[1], this.x), -F.w / 2, F.w / 2), clamp(sayi(L[2], this.z), -F.d / 2, F.d / 2), sayi(L[3], this.a), clamp(sayi(L[4], 0), -8, 20), clamp(sayi(L[5], 0), -1, 1)]; { const c = clamp(sayi(L[6], this.can), 0, this.canTam); if (this.can - c > 7 && this.gorduk) this.cam?.darbe((this.can - c) / 11); this.can = c; } if (!this.gorduk) { this.gorduk = 1; [this.x, this.z, this.a] = this.h_; } if (L[7] && !this.batik) this.patla(); this.ekAl?.(L.slice(8)); }
  uzakKare(dt) { const d = this.h_; if (!d) return; const k = yumusa(12, dt); if ((d.y_ = (d.y_ || 0) + dt) < .6) { d[0] += Math.sin(d[2]) * d[3] * dt; d[1] += Math.cos(d[2]) * d[3] * dt; } /* haber kesilirse araç kendi başına gitmesin */ if (uz(this.x, this.z, d[0], d[1]) > 7) { this.x = d[0]; this.z = d[1]; } this.x = lerp(this.x, d[0], k); this.z = lerp(this.z, d[1], k); this.a += aciFark(this.a, d[2]) * k; this.v = d[3]; this.d = lerp(this.d, d[4], k); }
  /** aynı patlama birden çok hedef dairesine değer: yalnız en güçlüsü sayılır */
  tekPatlama(h) { if (this.pT !== W.t) { this.pT = W.t; this.pH = 0; } const k = Math.max(0, h - this.pH); this.pH = Math.max(this.pH, h); return k; }
  patla() { this.cam?.hepsi(); this.batik = 1; this.can = 0; this.motor?.duzey(0); W.efekt.patlama(this.x, this.z, 1.25, .8); ses.yer('patlama' + (Math.random() * 2 | 0), this.x, this.z, 1, { yakin: 12, uzak: 90 }); W.sars(clamp(1.6 - uz(this.x, this.z, W.oyuncu.x, W.oyuncu.z) / 22, 0, 1.2)); W.efekt.yan(this.x, 1, this.z, 9, 1.2); this.m.traverse(o => { if (o.isMesh && o.material === MAL) o.material = yanik(); }); this.govde.rotation.z = rnd(-.09, .09); this.govde.position.y = -.1; this.battim?.(); }
  sil() { this.engel(0); this.cam?.sil(); this.motor?.duzey(0); this.m.removeFromParent(); this.kapat?.(); }
}

// --- içinde insan taşıyan araçlar
class Binek extends Tekerli {
  constructor(...a) { super(...a); this.taraf = 'arac'; this.L = new Set(); }
  /** r: koltuk; -1 görünmeden gelir */
  bindir(k, r) {
    if (this.L.has(k) && k.koltuk === r) return; this.L.add(k); k.koltuk = r; const A = k.asker, ben = k === W.oyuncu; if (k.yoldas) { k.arac = this; k.emir = null; k.yol = null; k.oldu = 0; k.can = 100; } else k.arabada = this;
    if (ben) { k.dolIptal(); k.egik = k.kos = false; k.kay = 0; k.vx = k.vz = 0; g.egil = false; this.gor(1, r); } this.oturt(k, r); this.tut(k);
  }
  gor(v, r) { const F = W.fp, n = kayit.ayar.fpp; if (v) { this.kendiGor = 1; document.body.classList.toggle('arabada', !this.vurucu(r)); document.body.classList.toggle('kasada', !!this.vurucu(r)); if (!W.sin) { F.sec(true, this.tamGor && n === 1 ? false : true); F.yaw = this.a; F.uk = 2.3; F.yk = .5; F.y = (this.vurucu(r) ? 2.85 : 1.8); g.kilitle(); } else W.sin.fp = 1, F.omuz = !(this.tamGor && n === 1); } else { this.kendiGor = 0; document.body.classList.remove('arabada', 'kasada'); if (W.sin) { W.sin.fp = n > 0; F.omuz = n === 2; } else { F.sec(n > 0, n === 2); F.yaw = this.a; } } }
  /** herkesi indirir; yer: araç kalıyorsa yanına koyar */
  indir(yer = 1) { let i = 0; for (const k of [...this.L]) { this.L.delete(k); const A = k.asker; k.yoldas ? k.arac = null : k.arabada = null; k.yuk = k.ust = 0; A.kok.visible = true; A.tumBirak(9); A.ayakYer = A.elYer = null; if (A.silah) A.silah.visible = !k.sivil; if (k.kucak) { k.kucak = null; A.silahTak(k.s.ad, k.s.ek); } if (yer) { const s = i % 2 ? -1 : 1, [x, z] = W.harita.f.it(...this.yerel(s * (this.D.en + (k === W.oyuncu ? 1.7 : .7)), 1 - (i >> 1) * 1.3), .35); k.x = x; k.z = z; i++; } k.gx = k.x; k.gz = k.z; A.kok.position.set(k.x, 0, k.z); if (k === W.oyuncu) this.gor(0); } }
  yolcuKukla(k, dt) { this.kare(dt); this.tut(k); k.gx = k.x; k.gz = k.z; const A = k.asker; if (this.vurucu(k.koltuk)) { k.nisan = aciYak(k.nisan, k.gn, yumusa(16, dt)); A.ust.oyna('atesDur'); A.ik = 1; this.ayak(k, dt); } else k.nisan = A.nisan = this.a; A.guncel(dt); }
  /** nişancı olmayan ya da ara sahnedeki oyuncu */
  binili(o, dt) { this.kare(dt); if (o.arabada !== this) return; this.tut(o); o.hizG = Math.abs(this.v); o.nisan = o.asker.nisan = this.a; o.boy = 1.5; o.egik = o.kos = false; g.kay = g.egil = false; if (this.vurucu(o.koltuk)) { o.asker.ust.oyna('tasi'); this.ayak(o, dt); } o.asker.guncel(dt); }
  atesli(o) { return !W.sin && this.vurucu(o.koltuk); }
  ayak() { }
  /** Oyuncu.guncel yer değiştirdikten sonra: koltuğa sabitler */
  sabitle(o) { this.tut(o); o.boy = this.oturBoy; o.kos = false; }
  sonra_() { }
  /** araçta oyuncu ölmez, darbenin çoğunu araç yer */
  yolcuVur(o, h) { if (!this.uzak) this.hasar(h); return Math.min(h * .25, Math.max(0, o.can - 15)); }
  hasar(h) { if (this.batik || this.uzak || W.sin || this.dokunma) return; this.can -= h; if (this.can < this.canTam * .4 && !this.uy) { this.uy = 1; W.hud.duyuru(this.ad + ' HASAR ALDI', 'Dayanmaz, acele et'); } if (this.can <= 0) this.patla(); }
  battim() { this.v = 0; SV.aracGitti?.(this); }
  /** arkadaş araçtan ateş eder */
  yoldasGuncel(k, dt) {
    this.kare(dt); const A = k.asker; this.tut(k); k.can = 100; k.vx = k.vz = 0; A.kok.visible = k.koltuk >= 0; if (k.koltuk < 0) return; if (!this.vurucu(k.koltuk) || k.sivil) { k.nisan = A.nisan = this.a; A.ik = 0; A.guncel(dt); return; }
    if (k.uzak) k.nisan = aciYak(k.nisan, k.gn ?? this.a, yumusa(16, dt)); else if (!W.sin) this.yoldasAtes(k, dt); else k.nisan = this.a; A.nisan = k.nisan; A.ust.oyna('atesDur', { gecis: .18 }); A.ik = Math.min(1, A.ik + dt * 8); this.ayak(k, dt); A.guncel(dt);
  }
  yoldasAtes(k, dt) {
    if ((k.goz -= dt) <= 0) { k.goz = .25; let e = null, eu = 34; const F = W.harita.f; for (const L of [W.hedef, W.dusman]) for (const d of L) { if (d.oldu || d.kapali || d.zirhli) continue; const u = uz(k.x, k.z, d.x, d.z) * (d.oncelik ? .5 : 1), a = Math.abs(aciFark(this.a, Math.atan2(d.x - k.x, d.z - k.z))); if (u < eu && a < (k.koltuk === 1 && this.tur === 'cip' ? 1.7 : 3.2) && F.gorur(k.x, 1.7 + (k.yuk || 0), k.z, d.x, d.hedY ?? d.boy * .8, d.z)) { eu = u; e = d; } } k.H = W.sessiz ? null : e; }
    const H = k.H?.oldu ? k.H = null : k.H, hed = H ? Math.atan2(H.x - k.x, H.z - k.z) : this.a; k.nisan = aciYak(k.nisan, hed, yumusa(9, dt)); k.ara -= dt; if (!H) { k.seri = 0; return; }
    if (k.seri > 0) { k.atT -= dt; if (k.atT <= 0) { const S = SILAH[k.silah], y = 1.4 + (k.yuk || 0), d = uz(k.x, k.z, H.x, H.z); atisYap(k, k.nisan, ((H.hedY ?? H.boy * .66) - y) / Math.max(1, d - .5), y, .05, .42); k.seri--; k.atT = S.ar * 1.2; if (!k.seri) k.ara = rnd(.35, .9); } } else if (k.ara <= 0 && Math.abs(aciFark(k.nisan, hed)) < .2) { k.seri = 4 + (Math.random() * 4 | 0); k.atT = 0; }
  }
}

const v0 = new T.Vector3(), e0 = new T.Euler(0, 0, 0, 'YXZ');
/** sürülen cip: çubuk ya da WASD doğrudan gaz ve direksiyondur, kamera arkadan izler */
export class Cip extends Binek {
  constructor(no, x, z, a) { super('cip', no, x, z, a, 320); this.ad = 'CİP'; this.oturBoy = 1.5; this.ka = a; this.ofs = this.pitO = 0; this.camA = a; this.KOL = [[-.36, -.12], [.36, -.12], [-.38, -1.45], [.38, -1.45]]; }
  vurucu(r) { return r > 0; }
  oturt(k, r) { const A = k.asker; if (r < 0) return; A.tumOyna('sur', { ust: r && !k.sivil ? 0 : 1, gir: 14, dongu: true }); if (A.silah) A.silah.visible = r > 0 && !k.sivil; }
  tut(k) { const [X, Z] = this.KOL[Math.max(0, k.koltuk)] || this.KOL[3], [x, z] = this.yerel(X, Z); k.x = x; k.z = z; k.yuk = .12 + this.govde.position.y; k.ust = k.yuk; k.asker.kalca = this.a; k.asker.kok.position.set(x, k.yuk, z); k.asker.ayakYer = [.76 + this.govde.position.y, k.koltuk < 2 ? .56 : .62, k.koltuk < 2 ? .13 : .1]; if (!k.koltuk || k.sivil) k.asker.ik = 0; if (!k.koltuk) { const E = k.asker.elYer ??= [new T.Vector3(), new T.Vector3()], d = -this.d * .7; [1, -1].forEach((s, i) => { const u = s * .185 * Math.cos(d), v = s * .185 * Math.sin(d), [x, z] = this.yerel(-.36 + u * (this.yonS ?? 1), .4 - .06); E[i].set(x, 1.17 + v + this.govde.position.y, z); }); } }
  get sofor() { for (const k of this.L) if (k.koltuk === 0) return k; }
  adim(dt) {
    const o = this.sofor; if (this.batik || !o || W.sin || !SV.sur) { this.v *= Math.exp(-dt * 5); if (Math.abs(this.v) < .05) this.v = 0; this.x += Math.sin(this.a) * this.v * dt; this.z += Math.cos(this.a) * this.v * dt; this.d = lerp(this.d, 0, yumusa(6, dt)); return; }
    const mh = Math.hypot(g.hx, g.hz), gaz = mh > .15 ? clamp(-g.hz * 1.3, -1, 1) : 0, yon = mh > .15 ? clamp(-g.hx * 1.15, -1, 1) : 0, el = g.kay ? .45 : 0; if (el) { this.fren = el; g.kay = false; } this.fren = Math.max(0, (this.fren || 0) - dt); const h0 = Math.abs(this.v);
    const hed = this.fren > 0 ? 0 : gaz >= 0 ? 14 * gaz : this.v > 1 ? 0 : -5 * -gaz, iv = this.fren > 0 ? 16 : hed === 0 ? gaz < 0 ? 15 : 3.2 : hed > this.v ? 6.8 : 9; this.v += clamp(hed - this.v, -iv * dt, iv * dt); if (this.fren > 0 && h0 > 6 && (this.ptT ?? -9) < W.t - .8) { this.ptT = W.t; ses.cal('patinaj', .4); }
    this.d = lerp(this.d, yon, yumusa(8, dt)); const ac = this.d * lerp(.55, .2, clamp(h0 / 14, 0, 1)); this.a += this.v * Math.tan(ac) / 2.6 * dt; this.ka += aciFark(this.ka, this.a) * yumusa(this.fren > 0 ? 2.2 : 7, dt); // karda az kayar
    const F = W.harita.f, sa = Math.sin(this.a), ca = Math.cos(this.a); let nx = this.x + Math.sin(this.ka) * this.v * dt, nz = this.z + Math.cos(this.ka) * this.v * dt, carpti = 0; SV.once?.(this, nx, nz);
    for (const k of [1.25, -1.25]) { const px = nx + sa * k, pz = nz + ca * k, [qx, qz, v] = F.it(px, pz, .92); if (!v && Math.hypot(qx - px, qz - pz) < 1e-4) continue; const dx = qx - px, dz = qz - pz; nx += dx; nz += dz; const yan = dx * ca - dz * sa; this.a += clamp(yan * k * .35, -.12, .12); const on = (dx * sa + dz * ca) * Math.sign(this.v || 1); if (on < -.004) carpti = Math.max(carpti, Math.min(1, -on / (Math.abs(this.v) * dt + .001))); }
    if (carpti > .3) { if (h0 > 5 && (this.crT ?? -9) < W.t - .5) { this.crT = W.t; ses.cal('carp', .9); W.sars(.5); titret(60); this.cam.darbe(h0 / 7); this.hasar(h0 * 1.6); } this.v *= 1 - .75 * carpti; } this.x = nx; this.z = nz; this.ez(sa, ca); if ((this.grT ?? -9) < W.t - .5) { this.grT = W.t; W.gurultu(this.x, this.z, 13 + h0, o); }
  }
  ez(s, c) { const h = Math.abs(this.v); for (const d of W.dusman) { if (d.oldu || d.kukla) continue; const rx = d.x - this.x, rz = d.z - this.z, lz = rx * s + rz * c, lx = rx * c - rz * s; if (Math.abs(lx) > 1.05 + d.r || Math.abs(lz) > 2.2 + d.r) continue; if (h > 3.2 && !(d.ezT > W.t)) { d.ezT = W.t + .5; const k = Math.sign(this.v); d.vur(60 + h * h * 1.9, { dx: s * k, dz: c * k, x: d.x, y: 1, z: d.z, kim: this.sofor, araba: 1, patlama: h > 8 ? 1 : 0, guc: .75 }); ses.yer('ezme', d.x, d.z, .9); W.sars(.22); this.v *= .92; } else { const y = Math.sign(lx) || 1; d.x += c * y * .06; d.z -= s * y * .06; } } }
  /** arkadan izleyen kamera; fare ya da parmakla çevreye bakılır, bırakınca öne döner */
  kamera(kam, dt) {
    const o = W.oyuncu, F = W.fp; if (o.koltuk !== 0) return false; if (this.sonYaw !== undefined) { const f = aciFark(this.sonYaw, F.yaw), p = F.pit - this.sonPit; if (Math.abs(f) + Math.abs(p) > .0005) { this.bakT = W.t; this.ofs = clamp(this.ofs + f, -PI, PI); this.pitO = clamp(this.pitO + p, -.35, .3); } } if (W.t - (this.bakT ?? -9) > 1.1) { const k = yumusa(2.6, dt); this.ofs = lerp(this.ofs, 0, k); this.pitO = lerp(this.pitO, 0, k); }
    this.camA += aciFark(this.camA, this.v < -1 ? this.a : this.ka) * yumusa(5.5, dt); const yaw = F.yaw = this.sonYaw = this.camA + this.ofs, pit = -.17 + this.pitO; F.pit = this.sonPit = pit; const s = Math.sin(yaw), c = Math.cos(yaw), cp = Math.cos(pit), y0 = 1.95, u = 6 + Math.abs(this.v) * .09, R = W.harita.f.isin(this.x, y0 + .4, this.z, -s * cp, -Math.sin(pit), -c * cp, u + .3), l = R ? Math.max(1.6, R.t - .3) : u; this.cu = l < (this.cu ?? l) ? l : lerp(this.cu ?? l, l, yumusa(5, dt));
    const sa = W.sarsinti * .02 + Math.abs(this.v) * .00022; W.sarsinti *= Math.exp(-dt * 7.5); kam.position.set(this.x - s * cp * this.cu, y0 - Math.sin(pit) * this.cu, this.z - c * cp * this.cu); e0.set(pit + .02 + rnd(-sa, sa), yaw + PI + rnd(-sa, sa), 0); kam.quaternion.setFromEuler(e0); const f = 60 + Math.abs(this.v) * .75; F.fov = lerp(F.fov ?? f, f, yumusa(5, dt)); if (Math.abs(kam.fov - F.fov) > .02) { kam.fov = F.fov; kam.updateProjectionMatrix(); } kam.updateMatrixWorld(); F.yakin = false; F.engel = false; F.govde({ asker: o.asker, oldu: 1 }); return true;
  }
}

/** kasası makineli kamyon: yolu kendi gider, oyuncu makinelinin başındadır */
export class Kasa extends Binek {
  constructor(no, L) { const R = new Rota(L), [x, z, a] = R.yer(0); super('kamyon', no, x, z, a, 620); this.R = R; this.s = 0; this.ad = 'KAMYON'; this.ton = .72; this.tamGor = 1; this.oturBoy = 1.72; this.isi = 0; const y = this.ayakM = parca('sAyak'); y.position.set(0, 1.18, -1.3); this.govde.add(y); this.namlu = parca('sAgir'); this.namlu.position.set(0, 2.23, -1.3); this.govde.add(this.namlu); }
  /** 0 makineli, 1 şoför, 2-5 kasada ayakta */
  vurucu(r) { return r !== 1; }
  oturt(k, r) { const A = k.asker; if (r > 1) A.tumOyna('sur', { ust: 0, gir: 14, dongu: true }); if (r === 1) { A.tumOyna('sur', { ust: 1, gir: 14, dongu: true }); if (A.silah) A.silah.visible = false; } else if (r === 0 && !k.kukla) { k.kucak = { ad: 'agirmak', ek: 0, S: { ...SILAH.agirmak, ad: 'Kasa makinelisi', h: 48, ar: .085, sp: .016, tep: .5, uz: 60, hizli: 1 }, mermi: 200, yedek: 999 }; A.silahTak('agirmak'); } this.namlu.visible = ![...this.L].some(k => k.koltuk === 0); }
  tut(k) { const r = k.koltuk; let X, Z, y = 1.18; if (r === 1) { X = -.45; Z = 1.6; y = .62; } else if (r === 0) { const f = (k.nisan ?? this.a) - this.a; X = -Math.sin(f) * .5; Z = -1.3 - Math.cos(f) * .5; } else { [X, Z] = [[.84, -.1], [-.84, -2.7], [.84, -2.7], [-.84, -.1]][Math.max(0, r - 2)] || [0, -3]; y = .81; } const [x, z] = this.yerel(X, Z); k.x = x; k.z = z; k.yuk = k.ust = y + this.govde.position.y; if (r === 1) { k.asker.kalca = this.a; k.asker.ik = 0; } k.asker.kok.position.set(x, k.yuk, z); if (r > 1) { k.asker.kalca = this.a - Math.sign(X) * PI / 2; k.asker.ayakYer = [1.18 + this.govde.position.y, .5, .13]; } }
  /** sıradakiler yüzü içe dönük oturur, yalnız gövdesi nişana döner */
  ayak(k, dt) { if (k.koltuk < 2) k.asker.hareket(0, 0, k.nisan, { dt }); }
  adim(dt) { const son = this.R.boy, hed = this.batik || !SV.sur || W.sin ? 0 : this.s > son - 5 ? 2.2 : 6.6; this.v = lerp(this.v, hed, yumusa(1.3, dt)); this.s = Math.min(son, this.s + this.v * dt); const [x, z, a] = this.R.yer(this.s), f = aciFark(this.a, a); this.d = lerp(this.d, clamp(f * 6, -1, 1), yumusa(4, dt)); this.a += f * yumusa(5, dt); this.x = x; this.z = z; if (this.s >= son - .3) this.vardi = 1; }
  sabitle(o) {
    super.sabitle(o); if (o.koltuk !== 0) return; o.s.mermi = 200; const at = W.t - o.sonAtes < .15; this.isi = clamp(this.isi + (at ? .16 : -.42) * W.dt_, 0, 1); if (this.isi >= 1 && !this.kizgin) { this.kizgin = 1; W.hud.bilgi('Makineli ısındı, biraz bekle'); ses.cal('sis', .35); } if (this.isi < .35) this.kizgin = 0; if (this.kizgin) { g.ates = g.yeniAtes = false; if (Math.random() < .3) { o.asker.namlu.getWorldPosition(v0); W.efekt.N.at(v0.x, v0.y, v0.z, 0, .8, 0, { o: .8, s0: .06, s1: .35, k: 0, c: [.85, .85, .85], a: .3, d: 1 }); } }
  }
}

/** ağır makineli başındaki düşman: yuvada durur ya da kamyonet kasasındadır */
export class Makineli {
  constructor(no, o) {
    Object.assign(this, { no, x: 0, z: 0, yuk: 0, a: 0, koni: PI, uz: 40, h: 8, yer: [0, 0], oncelik: 1 }, o); this.uzak = !!W.ag && !SV.h?.yonet; this.taraf = 'dusman'; this.T = { ad: 'Makineli', p: 200 }; this.r = .32; this.can = this.canTam = (o.can || 95) * (W.canK ?? 1); this.vx = this.vz = 0; this.silah = 'agirmak'; this.sl = { ...SILAH.agirmak, h: this.h, sp: .03 }; this.nisan = this.gn = this.a; this.mermi = 100; this.ara = 1.2; this.seri = 0; this.at = 0; this.goz = rnd(.3);
    const A = this.asker = new Asker('militan', W.sahne); A.kok.scale.setScalar(1.08); A.silahTak('agirmak'); A.kalca = A.nisan = this.a; this.koy(); W.hedef.push(this);
  }
  get boy() { return this.yuk + 1.8; } get hedY() { return this.yuk + 1.25; }
  koy() { if (this.arac) { [this.x, this.z] = this.arac.yerel(...this.yer); this.a = this.arac.a + (this.ters || 0); } this.asker.kok.position.set(this.x, this.yuk, this.z); }
  guncel(dt) { this.kare(dt); }
  kare(dt) {
    if (this.kT === W.t) return; this.kT = W.t; const A = this.asker; if (this.oldu) { oluGuncel(this, dt); return; } this.arac?.kare(dt); this.koy(); if (this.uzak) this.nisan = aciYak(this.nisan, this.gn, yumusa(14, dt)); else this.dovus(dt); A.ust.oyna('atesDur'); A.hareket(0, 0, this.nisan, { dt }); A.guncel(dt);
  }
  hedefSec() { let e = null, eu = this.uz; const F = W.harita.f; for (const p of [W.oyuncu, ...W.dost]) { if (p.oldu || p.durus || p.sivil || p.koltuk < 0 && p.arac) continue; const u = uz(p.x, p.z, this.x, this.z) + (p === this.H ? -3 : 0); if (u < eu && Math.abs(aciFark(this.a, Math.atan2(p.x - this.x, p.z - this.z))) < this.koni && F.gorur(this.x, this.yuk + 1.45, this.z, p.x, (p.yuk || 0) + p.boy * .8, p.z)) { eu = u; e = p; } } return e; }
  dovus(dt) {
    if (W.sessiz || this.bekle) { this.seri = 0; return; } if ((this.goz -= dt) <= 0) { this.goz = .28; const e = this.H; this.H = this.hedefSec(); if (this.H && !e) this.ara = Math.max(this.ara, .7); } if (this.dol > 0) { this.dol -= dt; if (this.dol <= 0) { this.mermi = 100; ses.yer('kurma', this.x, this.z, .9, { yakin: 10 }); } return; } if (this.mermi <= 0) { this.dol = 7; ses.yer('akCik', this.x, this.z, .9, { yakin: 10 }); W.hud.bilgi('Makineli dolduruyor, şimdi!'); return; }
    const o = this.H, hed = o ? Math.atan2(o.x - this.x, o.z - this.z) : this.a + Math.sin(W.t * .5 + this.x) * Math.min(this.koni, .8) * .6; this.nisan = aciYak(this.nisan, hed, yumusa(this.seri > 0 ? 2.6 : 4.5, dt)); this.ara -= dt;
    if (this.seri > 0) { this.at -= dt; if (this.at <= 0) { this.at = .1; this.seri--; this.mermi--; const y = this.yuk + 1.35, u = o ? uz(o.x, o.z, this.x, this.z) : 20, hy = o ? (o.yuk || 0) + o.boy * .6 : 1, kac = o ? Math.hypot(o.vx || 0, o.vz || 0) + (o.arabada || o.arac ? 5 : 0) : 0; atisYap(this, this.nisan, (hy - y) / Math.max(1, u - .5), y, .03 + kac * .007); if (!this.seri) this.ara = rnd(.7, 1.3); } }
    else if (o && this.ara <= 0 && Math.abs(aciFark(this.nisan, hed)) < .16) { this.seri = 10 + (Math.random() * 12 | 0); this.at = 0; }
  }
  ates(m) { if (this.oldu) return; this.nisan = this.gn = sayi(m.a, this.nisan); atisYap(this, this.nisan, clamp(+m.dy || 0, -3, 3), clamp(+m.y || 1.35, .3, 4), .01); }
  vur(h, o) {
    if (this.oldu) return; if (this.arac && o.y < this.yuk + .25 && !o.patlama) { this.arac.vur(h, o); return; } const A = this.asker; A.darbe(o.dx, o.dz, .6); A.flas = .5; W.efekt.kan(o.x, o.y, o.z, o.dx, o.dz, o.kafa ? 1.3 : 1, W.harita.f); ses.yer('et' + (Math.random() * 3 | 0), this.x, this.z, .85); if (this.uzak) { SV.vurYolla(this, h, o); if (o.kim === W.oyuncu) W.hud.isabet(o.kafa, false); return; }
    this.can -= h; const ol = this.can <= 0; if (o.kim === W.oyuncu) W.hud.isabet(o.kafa, ol); if (ol) this.ol(o); else if (this.seri > 3) this.seri = 3;
  }
  ol(o = {}) { if (this.oldu) return; this.oldu = W.t || .01; o = { dx: 0, dz: 1, y: 1, ...o }; if (this.arac) { [this.x, this.z] = W.harita.f.it(...this.arac.yerel(1.9, this.yer[1] - .4), .35); } this.yuk = 0; olumKlip(this, o); ses.yer('olum' + (Math.random() * 4 | 0), this.x, this.z, .95); if (o.kim?.taraf === 'oyuncu') W.oldu?.(this, o); this.dustu?.(); }
  durumVer() { return [this.no, y2(this.nisan % TAU), this.oldu ? 1 : 0]; }
  durumAl(L) { this.gn = sayi(L[1], this.gn); if (L[2]) this.ol({ dx: Math.sin(this.nisan), dz: Math.cos(this.nisan) }); }
  sil() { this.asker.sil(); this.dusen?.m.removeFromParent(); const i = W.hedef.indexOf(this); if (i >= 0) W.hedef.splice(i, 1); }
}

/** gövde daireleri: uzun aracın her yanı vurulabilsin. L: araca göre [z] */
const daireler = (c, L, r, boy, ek) => L.map(Z => { const d = { r, boy, hedefMi: 1, zirhli: c.zirhli, get x() { return c.yerel(0, Z)[0]; }, get z() { return c.yerel(0, Z)[1]; }, get oldu() { return c.batik || c.terk; }, vur: (h, o) => c.vur(h, o), guncel() { }, ...ek }; W.hedef.push(d); return d; });
const cek = L => { for (const d of L) { const i = W.hedef.indexOf(d); if (i >= 0) W.hedef.splice(i, 1); } };

/** kasasında makineli olan düşman kamyoneti. gel: yolun sonunda durur; kov: önündeki aracı izler */
export class Pikap extends Tekerli {
  constructor(no, R, { s = 0, yan = 0, hiz = 9, kov, ara = 11, son }) { const [x, z, a] = R.yer(s, yan); super('pikap', no, x, z, a, 380 * (W.canK ?? 1)); Object.assign(this, { R, s, yan, hiz, kov, ara, son: son ?? R.boy, ton: .92 }); this.L = daireler(this, [1.5, -1.3], 1.05, 1.5); this.N = new Makineli(no + 'n', { arac: this, yer: [0, -1.25], yuk: .82, a, uz: 44, h: 9, can: 85 }); SV.koy(this.N); this.N.dustu = () => { if (!this.uzak) this.nisanciOldu(); }; }
  nisanciOldu() { if (this.batik || this.terk) return; this.terk = 1; if (!this.kov) W.sonra(.8, () => { if (this.batik || !W.gorev?.dogDus) return; const [x, z] = this.yerel(-1.8, .4); W.gorev.dogDus(['tufekli', x, z, { hucum: 1 }]); }); }
  adim(dt) {
    let hed = 0; if (!this.batik && !this.terk && !W.sin) { if (this.kov) { const c = this.kov, cs = this.R.bul(c.x, c.z), f = cs - this.ara - this.s; hed = clamp(c.v + f * .9, 0, 16.5); if (f < -6) hed = 0; } else hed = this.s > this.son - 6 ? Math.max(0, (this.son - this.s) * 1.2) : this.hiz; } this.v += clamp(hed - this.v, -9 * dt, 6 * dt); if (Math.abs(this.v) < .1 && !hed) this.v = 0; this.s = Math.min(this.R.boy, this.s + this.v * dt); if (this.batik && this.v > 0) this.a += dt * 1.1 * Math.min(1, this.v / 5); else { const [x, z, a] = this.R.yer(this.s, this.yan), f = aciFark(this.a, a); this.d = lerp(this.d, clamp(f * 5, -1, 1), yumusa(5, dt)); this.a += f * yumusa(7, dt); this.x = x; this.z = z; }
    if (this.batik) { this.x += Math.sin(this.a) * this.v * dt; this.z += Math.cos(this.a) * this.v * dt; } if (!this.v && !this.e && (this.batik || this.terk || this.s >= this.son - .4)) this.engel(1);
    if (this.v > 3) for (const p of [W.oyuncu]) if (!p.arabada && !p.oldu && uz(p.x, p.z, this.x, this.z) < 1.9) p.vur(45 * dt * this.v * .3, { dx: Math.sin(this.a), dz: Math.cos(this.a), x: p.x, y: 1, z: p.z, kim: this });
  }
  vur(h, o) { if (this.batik) return; if (o.patlama) h = this.tekPatlama(h * 1.7); else { kalkanSes(o); h *= o.silah === 'pompali' ? .6 : .8; } if (h <= 0) return; if (o.kim === W.oyuncu) W.hud.isabet(false, false); if (this.uzak) { SV.vurYolla(this, o.patlama ? h / 1.7 : h / .8, o); return; } this.can -= h; if (this.can <= 0) { this.patla(); if (o.kim?.taraf === 'oyuncu') W.hud.duyuru('KAMYONET İNDİ'); } }
  battim() { if (!this.N.oldu) this.N.ol({ patlama: 1, guc: .8, dx: rnd(-1, 1), dz: rnd(-1, 1), y: 1 }); }
  ekVer() { return [this.terk ? 1 : 0]; } ekAl(L) { if (L[0]) this.terk = 1; }
  kapat() { cek(this.L); }
}

/** sekiz tekerli zırhlı: yalnız patlayıcı işler, dört roketle durur */
export class Zirhli extends Tekerli {
  constructor(no, L, { s = 0, dur = [] } = {}) { const R = new Rota(L), [x, z, a] = R.yer(s); super('zirhli', no, x, z, a, 1000); Object.assign(this, { R, s, zirhli: 1, ton: .6, dur, di: 0, bek: 0, ka: a, topT: 5, ara: 2, seri: 0, at: 0, goz: 0, T: { ad: 'Zırhlı' } }); this.kule = parca('sKule'); this.kule.position.set(0, 1.95, .3); this.govde.add(this.kule); this.L = daireler(this, [2.2, 0, -2.2], 1.4, 2.6); }
  adim(dt) {
    if (this.batik) { this.v = 0; return; } let hed = 0; if (!W.sin || this.sahne) { const h = this.dur[this.di] ?? this.R.boy, f = h - this.s; if (this.bek > 0) this.bek -= dt; else if (Math.abs(f) < .4) { this.bek = rnd(5, 8); this.di = (this.di + 1) % Math.max(1, this.dur.length); } else hed = clamp(f * .8, -3.2, 3.8); } this.v += clamp(hed - this.v, -3 * dt, 2.4 * dt); this.s = clamp(this.s + this.v * dt, 0, this.R.boy); const [x, z, a] = this.R.yer(this.s), f = aciFark(this.a, a); this.d = lerp(this.d, clamp(f * 5, -1, 1), yumusa(4, dt)); this.a += f * yumusa(2.4, dt); this.x = x; this.z = z; if (!W.sessiz && !W.sin) this.dovus(dt);
  }
  kare(dt) { if (this.kT === W.t) return; super.kare(dt); if (!this.ucK) this.kule.rotation.y = this.ka - this.a; else { const k = this.ucK; k.vy -= 12 * dt; this.kule.position.y += k.vy * dt; this.kule.position.x += k.vx * dt; this.kule.rotation.x += k.d * dt; if (this.kule.position.y < 1.2 && k.vy < 0) { this.kule.position.y = 1.2; k.vy = k.vx = k.d = 0; } } if (!this.batik) this.itele(dt); }
  /** çarptığı oyuncuyu yana iter */
  itele(dt) { const o = W.oyuncu; if (o.oldu || o.arabada) return; const s = Math.sin(this.a), c = Math.cos(this.a), rx = o.x - this.x, rz = o.z - this.z, lz = rx * s + rz * c, lx = rx * c - rz * s; if (Math.abs(lx) > 1.75 || Math.abs(lz) > 4.1) return; const y = Math.sign(lx) || 1, k = (1.76 - Math.abs(lx)); [o.x, o.z] = W.harita.f.it(o.x + c * y * k, o.z - s * y * k, .32); if (Math.abs(this.v) > 1.5) o.vur(26 * dt * Math.abs(this.v), { dx: s, dz: c, x: o.x, y: 1, z: o.z, kim: this }); }
  dovus(dt) {
    const F = W.harita.f; if ((this.goz -= dt) <= 0) { this.goz = .3; let e = null, eu = 60; for (const p of [W.oyuncu, ...W.dost]) { if (p.oldu || p.durus) continue; const u = uz(p.x, p.z, this.x, this.z) * (p.yoldas ? 1.5 : 1); if (u < eu && F.gorur(this.x, 2.4, this.z, p.x, p.boy * .7, p.z)) { eu = u; e = p; } } this.H = e; if (e) this.son_ = [e.x, e.z]; }
    const o = this.H, p = o ? [o.x, o.z] : this.son_; if (p) { const f = aciFark(this.ka, Math.atan2(p[0] - this.x, p[1] - this.z)); this.ka += clamp(f, -1.05 * dt, 1.05 * dt); this.fark = Math.abs(f); } this.ara -= dt; this.topT -= dt;
    if (this.nis) { this.nis.t -= dt; if (this.nis.t <= 0) { const n = this.nis; this.nis = null; this.topAt(n.x, n.z); SV.atisYolla(this, { k: 'top', x: y2(n.x), z: y2(n.z) }); this.topT = rnd(6, 8.5); } return; }
    if (this.topT <= 0 && o && this.fark < .1 && uz(o.x, o.z, this.x, this.z) > 6) { this.nis = { t: 1.35, x: o.x + (o.vx || 0) * .35 + rnd(-.7, .7), z: o.z + (o.vz || 0) * .35 + rnd(-.7, .7) }; this.isaret(this.nis.x, this.nis.z); SV.atisYolla(this, { k: 'nis', x: y2(this.nis.x), z: y2(this.nis.z) }); return; }
    if (this.seri > 0) { this.at -= dt; if (this.at <= 0) { this.at = .11; this.seri--; const hy = o ? o.boy * .6 : 1, u = o ? uz(o.x, o.z, this.x, this.z) : 15, dy = (hy - 2.4) / Math.max(2, u - 1.5); this.makAt(this.ka, dy); SV.atisYolla(this, { k: 'm', a: y2(this.ka), dy: y2(dy) }); if (!this.seri) this.ara = rnd(1.2, 2.2); } } else if (o && this.ara <= 0 && this.fark < .14) { this.seri = 8 + (Math.random() * 8 | 0); this.at = 0; }
  }
  agiz(p) { this.kule.updateWorldMatrix(true, false); return this.kule.localToWorld(p.set(.0, .5, 2.1)); }
  makAt(a, dy) { this.agiz(v0); const s = Math.sin(a), c = Math.cos(a); W.efekt.namlu(v0, s, c, 'agirmak'); ses.atis('agirmak', this.x, this.z, false, 0, .9); if (this.uzak) { W.efekt.iz(v0, v0.x + s * 30, v0.y + dy * 30, v0.z + c * 30, 0xff9a5c); return; } mermi({ kim: this, x: this.x + s * 1.5, y: 2.4, z: this.z + c * 1.5, a: a + rnd(-.035, .035), dy: dy + rnd(-.015, .015), menzil: 60, h: 8, cik: v0, silah: 'agirmak' }); }
  isaret(x, z) { const h = W.halkaKoy(x, z, 3.2, 0xff4a22, .8); W.sonra(1.35, () => h.removeFromParent()); ses.yer('kapi', this.x, this.z, .8, { yakin: 14, hiz: .7 }); }
  topAt(x, z) { this.agiz(v0); W.efekt.namlu(v0, Math.sin(this.ka), Math.cos(this.ka), 'keskin'); ses.atis('bombaatar', this.x, this.z, false, 0, .55); W.efekt.iz(v0, x, .5, z, 0xffc070, 2); const F = W.harita.f, dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz), R = F.isin(this.x, 2.4, this.z, dx / l, -2 / l, dz / l, l); if (R) { x = this.x + dx / l * (R.t - .3); z = this.z + dz / l * (R.t - .3); } patlat(x, z, .85, 78, this); this.govde.position.z = -.12; W.sonra(.12, () => { this.govde.position.z = 0; }); }
  atisAl(m) { const f = W.harita.f, x = clamp(+m.x || 0, -f.w / 2, f.w / 2), z = clamp(+m.z || 0, -f.d / 2, f.d / 2); if (m.k === 'm') this.makAt(+m.a || 0, clamp(+m.dy || 0, -2, 2)); else if (m.k === 'nis') this.isaret(x, z); else if (m.k === 'top') this.topAt(x, z); }
  vur(h, o) {
    if (this.batik) return; if (!o.patlama) { kalkanSes(o); if (o.kim === W.oyuncu && !this.uyar) { this.uyar = 1; W.hud.bilgi('Mermi işlemiyor, roketatar gerek'); } return; } h = this.tekPatlama(h > 120 ? h * 1.05 : h * .5); if (h <= 0) return; if (o.kim === W.oyuncu) W.hud.isabet(false, false); if (this.uzak) { SV.vurYolla(this, h, o); return; }
    this.can -= h; W.efekt.yan(this.x + rnd(-.6, .6), 2.2, this.z + rnd(-.6, .6), 2.5, .6); this.topT = Math.max(this.topT, 2.4); this.nis = null; if (this.can <= 0) this.patla(); else if (h > 100) W.hud.bilgi(`Zırhlıya isabet: %${Math.round(this.can / this.canTam * 100)} kaldı`);
  }
  battim() { this.ucK = { vy: 8.5, vx: rnd(-1.6, 1.6), d: rnd(1.5, 2.6) }; W.sonra(.35, () => W.efekt.patlama(this.x, this.z, 1.1, 2)); this.engel(1); }
  ekVer() { return [y2(this.ka % TAU)]; } ekAl(L) { this.ka = sayi(L[0], this.ka); }
  kapat() { cek(this.L); }
}

// --- yolu kapatan tahta barikat: hızla çarpınca dağılır
let tahtaG; const tahta = () => tahtaG ??= [[5.2, .2, .05], [.14, 1.5, .1]].map(([w, h, d], i) => { const G = new T.BoxGeometry(w, h, d, i ? 1 : 12, 1, 1), n = G.attributes.position.count, C = new Float32Array(n * 4), R = i ? [[.42, .32, .22]] : [[.72, .16, .1], [.82, .8, .74]]; for (let k = 0; k < n; k++) { const s = i ? 0 : (Math.floor((G.attributes.position.getX(k) + 2.6) / .87) & 1), c = R[s]; C.set([Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2]), 0], k * 4); } G.setAttribute('color', new T.BufferAttribute(C, 4)); return G; });
export class Barikat {
  constructor(no, x, z, a) { Object.assign(this, { no, x, z, a }); const G = this.m = new T.Group(), [K, D] = tahta(); this.P = []; const ek = (g, X, Y, Z, rx = 0, rz = 0) => { const m = new T.Mesh(g, malzeme()); m.position.set(X, Y, Z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; G.add(m); this.P.push({ m }); }; for (const y of [.45, .8, 1.12]) ek(K, 0, y, 0, 0, rnd(-.012, .012)); for (const X of [-2.1, 0, 2.1]) { ek(D, X, .66, .22, -.3); ek(D, X, .66, -.22, .3); } G.position.set(x, 0, z); G.rotation.y = a; W.sahne.add(G); W.gec.push(G); this.e = W.harita.f.ekle(x, z, 2.7, .35, 1.2, { a, tip: 'tahta', siperYok: 1 }); }
  /** araç hızla yaklaşınca kırılır */
  bak(c) { if (this.kir_ || Math.abs(c.v) < 2.6) return; const s = Math.sin(this.a), k = Math.cos(this.a), rx = c.x - this.x, rz = c.z - this.z; if (Math.abs(rx * k - rz * s) < 3.7 && Math.abs(rx * s + rz * k) < 2.9 + Math.abs(c.v) * .05) this.kir(c.v, c.a); }
  kir(v, a) { this.kir_ = W.t; W.harita.f.cikar(this.e); ses.yer('tahta' + (Math.random() * 3 | 0), this.x, this.z, 1, { yakin: 12 }); ses.yer('carp', this.x, this.z, .8, { yakin: 10 }); W.sars(.5); titret(50); const f = a - this.a, s = Math.sin(f), c = Math.cos(f); for (const p of this.P) Object.assign(p, { vx: s * v * rnd(.5, 1.1) + rnd(-3, 3), vy: rnd(2, 6), vz: c * v * rnd(.5, 1.1) + rnd(-2, 2), rx: rnd(-7, 7), ry: rnd(-5, 5), rz: rnd(-7, 7) }); for (let i = 0; i < 8; i++) W.efekt.adimTozu(this.x + rnd(-2, 2), this.z + rnd(-1, 1), rnd(-3, 3), rnd(-3, 3)); }
  kare(dt) { if (!this.kir_ || W.t - this.kir_ > 3) return; for (const p of this.P) { if (p.yer) continue; p.vy -= 13 * dt; const m = p.m.position; m.x += p.vx * dt; m.y += p.vy * dt; m.z += p.vz * dt; p.m.rotation.x += p.rx * dt; p.m.rotation.y += p.ry * dt; p.m.rotation.z += p.rz * dt; if (m.y < .06 && p.vy < 0) { m.y = .05; p.yer = 1; p.m.rotation.x = PI / 2 * Math.round(p.m.rotation.x / (PI / 2)); p.m.rotation.z = p.m.geometry === tahtaG[1] ? PI / 2 : 0; } } }
  durumVer() { return [this.no, this.kir_ ? 1 : 0]; } durumAl(L) { if (L[1] && !this.kir_) this.kir(9, this.a); }
  sil() { if (!this.kir_) W.harita.f.cikar(this.e); this.m.removeFromParent(); }
}

/** iki pervaneli nakliye uçağı: bekler, sonra pistten kalkar */
export class Ucak {
  constructor(no, x, z, a) { Object.assign(this, { no, x, z, a, b: [x, z, a], y: 0, v: 0, hiz: 0, devir: 0 }); this.m = new T.Group(); this.m.add(parca('sUcak')); this.P = [-3.9, 3.9].map(X => { const p = parca('sPervane'); p.position.set(X, 3.72, 3.8); this.m.add(p); return p; }); W.sahne.add(this.m); W.gec.push(this.m); const F = W.harita.f, s = Math.sin(a), c = Math.cos(a); this.e = F.ekle(x - s * 1, z - c * 1, 1.6, 9.5, 5, { a, tip: 'metal', siperYok: 1 }); this.koy(); }
  koy() { this.m.position.set(this.x, this.y, this.z); this.m.rotation.set(-(this.bur || 0), this.a, 0, 'YXZ'); }
  kare(dt) {
    this.devir = lerp(this.devir, this.calis ? this.kalk ? 34 : 20 : 0, yumusa(.8, dt)); for (const [i, p] of this.P.entries()) p.rotation.z += this.devir * dt * (i ? 1 : -1); const o = W.sin ? { x: ses.D.x, z: ses.D.z } : W.oyuncu; this.motor ??= donguBasla('motor', 0); this.motor?.duzey(this.calis ? (this.kalk ? .75 : .3) * clamp(1 - uz(o.x, o.z, this.x, this.z) / 110, 0, 1) : 0, .6 + this.devir * .032);
    if (this.kalk) { this.t += dt; this.v = Math.min(62, this.v + 9.5 * dt); this.x += Math.sin(this.a) * this.v * dt; this.z += Math.cos(this.a) * this.v * dt; if (this.v > 34) { this.bur = lerp(this.bur || 0, .16, yumusa(1.4, dt)); this.y += (this.v - 34) * .3 * dt * Math.min(1, this.t); } if (this.y < 1 && Math.random() < dt * 40) W.efekt.adimTozu(this.x - Math.sin(this.a) * 8 + rnd(-4, 4), this.z - Math.cos(this.a) * 8 + rnd(-4, 4), -Math.sin(this.a) * 6, -Math.cos(this.a) * 6); } this.koy();
  }
  basla() { this.calis = this.kalk = 1; this.t = 0; if (this.e) { W.harita.f.cikar(this.e); this.e = null; } }
  sil() { if (this.e) W.harita.f.cikar(this.e); this.motor?.duzey(0); this.m.removeFromParent(); }
}
