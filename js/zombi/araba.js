// Kendi yaptığın araba: aşamalarıyla görünür, sürülür, zombileri ezer
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, clamp, lerp, yumusa, aciFark, uz, rnd, kayit } from '../cekirdek.js';
import { girdi as g } from '../girdi.js';
import { ses } from '../ses.js';
import { esyaGeo, esyaMal, metalMal } from '../modeller.js';
import { donguBasla } from './hayat.js';
import { RENKLER } from '../zkayit.js';
import { AracCam } from '../araccam.js';

const TEKER = [[-.74, 1.32], [.74, 1.32], [-.74, -1.3], [.74, -1.3]], EN = 10.5, KOLTUK = [[-.36, -.12], [.36, -.12], [-.38, -1.45], [.38, -1.45]], GOZ = [[-.36, -.12], [.36, -.12], [-.38, -1.3], [.38, -1.3]], e0 = new T.Euler(0, 0, 0, 'YXZ');
/** arabanın görüntüsü. n: takılan aşama sayısı */
export function arabaKur(n, renk = 0) {
  const G = new T.Group(), ek = (ad, m = esyaMal) => { const o = new T.Mesh(esyaGeo(ad), m); o.castShadow = o.receiveShadow = true; G.add(o); return o; }; G.teker = []; if (n > 0) ek('aSasi'); if (n > 1) ek('aMotor'); if (n > 2) for (const [x, z] of TEKER) { const p = new T.Group(), t = ek('aTeker'); p.position.set(x, .43, z); if (x < 0) t.rotation.y = PI; p.add(t); G.add(p); G.teker.push({ p, t, on: z > 0, s: x < 0 ? -1 : 1 }); }
  if (n > 3) { const m = esyaMal.clone(); m.onBeforeCompile = esyaMal.onBeforeCompile; m.customProgramCacheKey = esyaMal.customProgramCacheKey; m.color.set(RENKLER[renk]?.[1] ?? 0xffffff); m.roughness = .55; m.metalness = .25; G.boya = m; ek('aKaporta', m); G.cam = new AracCam('araba', G); } if (n > 4) ek('aZirh', metalMal); return G;
}
export class Araba {
  constructor(x, z, a, { n, renk }) { Object.assign(this, { x, z, a, v: 0, n, d: 0, rol: 0, can: n > 4 ? 220 : 130 }); this.canTam = this.can; this.zirhli = n > 4; this.m = arabaKur(n, renk); W.sahne.add(this.m); W.gec.push(this.m); this.koy(); this.dur(); }
  get surulur() { return this.n > 2; }
  koy() { this.m.position.set(this.x, 0, this.z); this.m.rotation.y = this.a; }
  /** dururken engeldir */
  dur() { if (!this.e) { this.e = W.harita.f.ekle(this.x, this.z, 1.0, 2.15, 1.5, { a: this.a, tip: 'metal', siperYok: 1 }); W.harita.f.tara?.(this.x, this.z, 3); } }
  kalk() { if (this.e) { W.harita.f.cikar(this.e); this.e = null; } }
  bin(o, r = 0) { if (o.arabada || this.batik || !this.surulur) return; o.koltuk = r; o.dolIptal(); o.arabada = this; o.egik = false; g.egil = false; o.kos = false; if (!r) { this.sofor = o; this.kalk(); } document.body.classList.add('arabada'); if (W.fp.omuz && W.fp.ac) { this.fpD = 1; W.fp.sec(false); } this.sonYaw = undefined; ses.cal('mars', .8); this.motor ??= donguBasla('motor', 0); this.binT = W.t; this.inB = 1; o.asker.tumOyna('sur', { gir: 12, dongu: true, yeniden: true }); if (o.asker.silah) o.asker.silah.visible = false; this.otur(o); }
  in(o, firla) { if (o.arabada !== this) return; o.arabada = null; const surdu = this.sofor === o; if (surdu) { this.sofor = null; this.v = 0; } document.body.classList.remove('arabada'); this.motor?.duzey(0); o.asker.tumBirak(9); o.asker.kok.rotation.set(0, 0, 0); if (o.asker.silah) o.asker.silah.visible = true; const F = W.harita.f; let p; for (const s of o.koltuk % 2 ? [1, -1] : [-1, 1]) { const g = this.a, y = o.koltuk > 1 ? -1.4 : 0, x = this.x + Math.cos(g) * s * 1.75 + Math.sin(g) * y, z = this.z - Math.sin(g) * s * 1.75 + Math.cos(g) * y; if (!F.dolu(x, z, .35)) { p = [x, z]; break; } } if (surdu) this.dur(); [o.x, o.z] = F.it(...(p || [this.x - Math.sin(this.a) * 3, this.z - Math.cos(this.a) * 3]), .32); o.vx = o.vz = 0; if (this.fpD) { this.fpD = 0; W.fp.sec(true); } if (firla) o.vur(18, { dx: Math.sin(this.a), dz: Math.cos(this.a), x: o.x, y: 1, z: o.z }); W.gorev.birak = true; W.gorev.indim?.(); }
  otur(o) { const s = Math.sin(this.a), c = Math.cos(this.a), A = o.asker, [X, Z] = KOLTUK[o.koltuk || 0]; A.kok.position.set(this.x + X * c + Z * s, (this.m.position.y || 0) + .12, this.z - X * s + Z * c); A.kalca = A.nisan = this.a; A.ik = 0; }
  /** birinci şahıs: sürücünün ya da yolcunun gözünden. Bakış arabayla döner; fare ya da parmakla çevreye bakılır, bırakınca öne gelir */
  kamera(kam, dt) {
    const F = W.fp, o = W.oyuncu; if (!F.gozde || o.oldu) return false; if (this.sonYaw === undefined) { this.ofs = this.pitO = 0; this.camA = this.a; this.bakT = -9; } else { const f = aciFark(this.sonYaw, F.yaw), p = F.pit - this.sonPit; if (Math.abs(f) + Math.abs(p) > .0005) { this.bakT = W.t; this.ofs = clamp(this.ofs + f, -2.4, 2.4); this.pitO = clamp(this.pitO + p, -.7, .6); } }
    if (W.t - this.bakT > 1.1 && Math.abs(this.v) > 1) { const k = yumusa(2.6, dt); this.ofs = lerp(this.ofs, 0, k); this.pitO = lerp(this.pitO, 0, k); } this.camA += aciFark(this.camA, this.a) * yumusa(14, dt); const yaw = F.yaw = this.sonYaw = this.camA + this.ofs, pit = F.pit = this.sonPit = this.pitO - .06, sa = W.sarsinti * .02 + Math.abs(this.v) * .00025; W.sarsinti *= Math.exp(-dt * 7.5);
    const [X, Z] = GOZ[o.koltuk || 0]; this.m.updateMatrixWorld(); kam.position.set(X, 1.52, Z).applyMatrix4(this.m.matrixWorld); e0.set(pit + rnd(-sa, sa), yaw + PI + rnd(-sa, sa), this.m.rotation.z * .6); kam.quaternion.setFromEuler(e0); F.fov = kayit.ayar.fov ?? 66; if (Math.abs(kam.fov - F.fov) > .02) { kam.fov = F.fov; kam.updateProjectionMatrix(); } kam.updateMatrixWorld(); F.y = kam.position.y; F.kx = kam.position.x - o.x; F.kz = kam.position.z - o.z; F.yakin = F.engel = false; F.govde(o); return true;
  }
  /** gözden bakarken çubuk gaz ve direksiyondur, yoksa çubuk nereye araba oraya */
  sur() {
    if (W.fp.gozde) { const h = Math.hypot(g.hx, g.hz) > .15, gaz = h ? clamp(-g.hz * 1.3, -1, 1) : 0, yon = h ? clamp(-g.hx * 1.15, -1, 1) : 0; return [gaz > 0 ? EN * gaz : this.v > 1 ? 0 : 4.5 * gaz, yon, gaz < 0 && this.v > 1]; }
    const mh = Math.min(1, Math.hypot(g.mx, g.mz)); if (mh <= .15) return [0, 0]; const f = aciFark(this.a, Math.atan2(g.mx, g.mz)), geri = Math.abs(f) > 2.35 && this.v < 2.5; return [geri ? -4.5 * mh : EN * mh * (1 - .5 * Math.abs(f) / PI), geri ? -Math.sign(f) * clamp(PI - Math.abs(f), 0, 1) : clamp(f * 1.6, -1, 1)];
  }
  /** sürücünün kare güncellemesi */
  binili(o, dt) {
    if (o !== this.sofor) return this.yolcu(o, dt);
    let [hed, don, frenle] = this.sur(); if (g.kay) { this.fren = .5; g.kay = false; } if (this.fren > 0) { this.fren -= dt; hed = 0; if (Math.abs(this.v) > 6 && (this.ptT ?? -9) < W.t - .8) { this.ptT = W.t; ses.cal('patinaj', .4); } }
    if (this.batik) { this.in(o, 1); return; } const iv = (hed > this.v ? 6.5 : hed === 0 ? this.fren > 0 ? 18 : frenle ? 14 : 5 : 11) * dt; this.v += clamp(hed - this.v, -iv, iv); this.d = lerp(this.d, don, yumusa(9, dt)); this.a += this.d * 2.1 * clamp(this.v / 5, -1, 1) * dt; const F = W.harita.f, s = Math.sin(this.a), c = Math.cos(this.a); let nx = this.x + s * this.v * dt, nz = this.z + c * this.v * dt, carpti = 0;
    for (const k of [1.25, -1.25]) { const px = nx + s * k, pz = nz + c * k, [qx, qz, v] = F.it(px, pz, .92); if (!v && Math.hypot(qx - px, qz - pz) < 1e-4) continue; const dx = qx - px, dz = qz - pz; nx += dx; nz += dz; const yan = dx * c - dz * s; this.a += clamp(yan * k * .35, -.12, .12); const on = (dx * s + dz * c) * Math.sign(this.v || 1); if (on < -.004) carpti = Math.max(carpti, Math.min(1, -on / (Math.abs(this.v) * dt + .001))); }
    if (carpti > .3) { if (Math.abs(this.v) > 5 && (this.crT ?? -9) < W.t - .5) { this.crT = W.t; ses.cal('carp', .9); W.sars(.45); this.m.cam?.darbe(Math.abs(this.v) / 6); this.hasar(Math.abs(this.v) * 1.1); W.gurultu(this.x, this.z, 24, o); } this.v *= 1 - .75 * carpti; } this.x = nx; this.z = nz; this.ez(o, dt); o.x = this.x; o.z = this.z; o.vx = s * this.v; o.vz = c * this.v; o.hizG = Math.abs(this.v); o.nisan = this.a; o.boy = 1.5; o.kos = false; o.egik = false; this.koy(); this.teker(dt); this.otur(o); o.asker.guncel(dt);
    const h = Math.abs(this.v); this.motor ??= donguBasla('motor', 0); this.motor?.duzey(W.t - this.binT > .7 ? .3 + h / EN * .28 : 0, .8 + h / EN * .75); if ((this.grT ?? -9) < W.t - .5) { this.grT = W.t; W.gurultu(this.x, this.z, 13 + h, o); } if (h > 5 && Math.random() < dt * 16) W.efekt.adimTozu(this.x - s * 2, this.z - c * 2, -s * 2, -c * 2);
    if (g.etkilesim && !this.inB && W.t - this.binT > .8) { this.inB = 1; if (h < 5) this.in(o); else W.hud.bilgi('İnmek için yavaşla'); } if (!g.etkilesim) this.inB = 0;
  }
  teker(dt) { this.tk = (this.tk || 0) + this.v / .43 * dt; for (const t of this.m.teker) { t.t.rotation.set(0, t.s < 0 ? PI : 0, 0); t.t.rotateX(this.tk * t.s); if (t.on) t.p.rotation.y = this.d * .5; } const k = this.v > 0 ? 1 : 0; this.m.rotation.z = lerp(this.m.rotation.z, this.d * this.v / EN * .05, yumusa(6, dt)); this.m.position.y = k * Math.abs(Math.sin(this.tk * .7)) * .012; }
  /** önüne çıkanı ezer, yanındakini iter */
  ez(o, dt) { const s = Math.sin(this.a), c = Math.cos(this.a), h = Math.abs(this.v); for (const d of W.dusman) { if (d.oldu) continue; const rx = d.x - this.x, rz = d.z - this.z, lz = rx * s + rz * c, lx = rx * c - rz * s; if (Math.abs(lx) > 1.05 + d.r || Math.abs(lz) > 2.2 + d.r) continue; if (h > 3.2 && !(d.ezT > W.t)) { d.ezT = W.t + .5; const k = Math.sign(this.v); d.vur((40 + h * h * 1.6) * (this.zirhli ? 1.35 : 1), { dx: s * k, dz: c * k, x: d.x, y: 1, z: d.z, kim: o, araba: 1, patlama: h > 8 ? 1 : 0, guc: .75 }); ses.yer('ezme', d.x, d.z, .9); W.sars(.22); this.v *= d.T.dev ? .5 : this.zirhli ? .95 : .88; if (!this.zirhli || d.T.dev) this.hasar(d.T.dev ? 14 : 2.5); } else { const y = Math.sign(lx) || 1; d.x += c * y * dt * 3; d.z -= s * y * dt * 3; } } }
  /** yan koltukta ya da kasada giden oyuncu; sürücü inince o da iner */
  yolcu(o, dt) { o.x = this.x; o.z = this.z; o.vx = Math.sin(this.a) * this.v; o.vz = Math.cos(this.a) * this.v; o.hizG = Math.abs(this.v); o.nisan = this.a; o.boy = 1.5; o.kos = o.egik = false; g.egil = g.kay = false; this.otur(o); o.asker.guncel(dt); if (this.batik || !this.sofor) { this.in(o, this.batik); return; } if (g.etkilesim && !this.inB && W.t - this.binT > .8) { this.inB = 1; if (Math.abs(this.v) < 5) this.in(o); else W.hud.bilgi('İnmek için yavaşlayın'); } if (!g.etkilesim) this.inB = 0; }
  /** arabadaki arkadaşın görüntüsü */
  yolcuKukla(k, dt) { k.x = k.gx = this.x; k.z = k.gz = this.z; k.nisan = this.a; k.hizG = Math.abs(this.v); k.vx = k.vz = 0; this.otur(k); k.asker.guncel(dt); }
  /** sürücünün cihazından gelen durum: [x, z, a, hız, direksiyon, can, batık] */
  uzakAl(d, hemen) { this.h_ = d; if (hemen) { this.x = d[0]; this.z = d[1]; this.a = d[2]; this.v = 0; this.koy(); if (this.e) { this.kalk(); this.dur(); } } if (this.can - d[5] > 4 && !hemen) this.m.cam?.darbe((this.can - d[5]) / 8); this.can = d[5]; if (d[6] && !this.batik) this.bozul(); }
  uzakKare(dt) { const d = this.h_; if (d) { const k = yumusa(12, dt); if (uz(this.x, this.z, d[0], d[1]) > 7) { this.x = d[0]; this.z = d[1]; } d[0] += Math.sin(d[2]) * d[3] * dt; d[1] += Math.cos(d[2]) * d[3] * dt; this.x = lerp(this.x, d[0], k); this.z = lerp(this.z, d[1], k); this.a += aciFark(this.a, d[2]) * k; this.v = d[3]; this.d = lerp(this.d, d[4], k); } this.koy(); this.teker(dt); const u = uz(this.x, this.z, W.oyuncu.x, W.oyuncu.z), h = Math.abs(this.v); this.motor ??= donguBasla('motor', 0); this.motor?.duzey((.3 + h / EN * .28) * clamp(1 - u / 34, 0, 1), .8 + h / EN * .75); if (W.gorev.ev && (this.grT ?? -9) < W.t - .5) { this.grT = W.t; W.gurultu(this.x, this.z, 13 + h, this.sofor); } }
  bozul() { this.m.cam?.hepsi(); this.can = 0; this.batik = 1; ses.yer('patlama0', this.x, this.z, .8); W.efekt.patlama(this.x, this.z, .6); W.hud.duyuru('ARABA BOZULDU', 'Yolun kalanı yürüyerek'); }
  hasar(h) { if (this.batik) return; if (this.sofor?.kukla) { W.gorev.yay?.({ k: 'ahas', h }); return; } this.can -= h * (this.zirhli ? .6 : 1); if (this.can < this.canTam * .35 && !this.uy) { this.uy = 1; W.hud.duyuru('ARABA HASAR ALDI', 'Çarpmadan sür'); } if (this.can <= 0) this.bozul(); }
  guncel(dt) { if (this.sofor?.kukla) this.uzakKare(dt); else if (!this.sofor) { this.teker(0); this.motor?.duzey(0); } if (this.can < this.canTam * .35 && Math.random() < dt * (this.batik ? 9 : 5)) { const s = Math.sin(this.a), c = Math.cos(this.a); W.efekt.N.at(this.x + s * 1.5, 1.1, this.z + c * 1.5, rnd(-.3, .3), 1.2, rnd(-.3, .3), { o: 1.6, s0: .3, s1: 1.1, k: Math.random() * 3 | 0, c: [.2, .2, .2], a: .5, d: 1 }); } }
}
