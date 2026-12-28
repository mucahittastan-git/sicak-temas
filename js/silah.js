// Silah değerleri, mermi, patlama, el bombası, yere düşen silah
import { aracCamMermi, aracCamPatla } from './araccam.js';
import * as T from 'three';
import { bagir } from './seslendir.js';
import { camKir, camAlan } from './plaza.js';
import { W } from './dunya.js';
import { PI, TAU, clamp, lerp, rnd, uz, titret, kayit } from './cekirdek.js';
import { ses } from './ses.js';
import { esyaGeo, esyaMal, metalMal } from './modeller.js';
import { alevKoy } from './alev.js';
import { parcaMesh } from './ekler.js';
import { ag } from './ag.js';

/** grup: doldurma sesi, seri: tek basışta atış, yuva 2: yan silah, tek: fişek fişek dolar
 * ar: atış arası sn, h: hasar, s: şarjör, y: yedek, d: doldurma sn, sp: saçılma (rad), tep: tepme */
export const SILAH = {
  karabina: { ad: 'KR-4 Karabina', ar: .083, h: 34, s: 30, y: 150, d: 2.1, sp: .02, tep: .55, oto: 1, uz: 34, ses: 34, ac: 0, acik: 'Dengeli tam otomatik tüfek.' },
  makineli: { ad: 'SM-9 Makineli', ar: .066, h: 24, s: 32, y: 192, d: 1.75, sp: .034, tep: .36, oto: 1, uz: 22, ses: 28, ac: 2, grup: 'smg', hizli: 1.08, acik: 'Çok hızlı atar, yakında etkili, hareketi yavaşlatmaz.' },
  pompali: { ad: 'P-12 Pompalı', ar: .82, h: 17, s: 7, y: 42, d: .52, sp: .085, tep: 1.5, sac: 9, uz: 15, ses: 36, ac: 4, tek: 1, acik: 'Yakında tek atışta devirir. Fişekler tek tek dolar.' },
  susturuculu: { ad: 'KR-4S Susturuculu', ar: .1, h: 36, s: 20, y: 120, d: 2, sp: .014, tep: .4, oto: 1, uz: 34, ses: 7, ac: 6, acik: 'Sesi yakın çevreden öteye gitmez.' },
  keskin: { ad: 'N-7 Nişancı', ar: 1.25, h: 135, s: 5, y: 35, d: 2.6, sp: .002, tep: 2, uz: 60, ses: 40, ac: 9, del: 1, surgu: 1, durbun: 15, acik: 'Tek mermi, gövdeyi deler geçer.' },
  kompakt: { ad: 'BP-7 Kompakt', ar: .075, h: 29, s: 36, y: 180, d: 2.2, sp: .016, tep: .42, oto: 1, uz: 30, ses: 32, ac: 3, hizli: 1.03, acik: 'Kısa gövdeli, yüksek şarjörlü, isabetli.' },
  uclu: { ad: 'ÜK-3 Üçlü', ar: .058, h: 43, s: 30, y: 150, d: 2.1, sp: .009, tep: .5, seri: 3, seriAra: .27, uz: 38, ses: 34, ac: 5, durbun: 28, acik: 'Her basışta üç mermi. Uzakta çok isabetli.' },
  yari: { ad: 'DR-10 Yarı Otomatik', ar: .24, h: 82, s: 12, y: 72, d: 2.3, sp: .005, tep: 1.05, uz: 48, ses: 38, ac: 7, durbun: 20, acik: 'Her basışta tek ağır mermi. Kafadan tek atar.' },
  otopompa: { ad: 'S-12 Oto Pompalı', ar: .27, h: 13, s: 10, y: 50, d: 2.7, sp: .1, tep: 1.1, sac: 8, oto: 1, uz: 13, ses: 36, ac: 11, sarjorlu: 1, hizli: .95, acik: 'Basılı tutunca saçma yağdırır. Yakın mesafe silahı.' },
  agirmak: { ad: 'MK-60 Ağır Makineli', ar: .096, h: 41, s: 100, y: 300, d: 4.6, sp: .036, tep: .72, oto: 1, uz: 38, ses: 40, ac: 13, hizli: .84, acik: 'Yüz mermilik kayış. Güçlü ama yavaşlatır.' },
  bombaatar: { ad: 'GL-6 Bombaatar', ar: .62, h: 110, s: 6, y: 18, d: .7, sp: .01, tep: 1.7, roket: 1, tek: 1, uz: 15, ses: 26, ac: 15, hizli: .92, acik: 'Çarptığı yerde patlar. Dibine atma, seni de vurur.' },
  altipatlar: { ad: 'R-6 Altıpatlar', ar: .34, h: 88, s: 6, y: 48, d: 2.1, sp: .012, tep: 1.4, uz: 28, ses: 34, ac: 4, yuva: 2, grup: 'tab', kovansiz: 1, acik: 'Altı ağır mermi, tek atışta durdurur.' },
  mikro: { ad: 'MS-2 Mikro', ar: .055, h: 18, s: 28, y: 168, d: 1.5, sp: .05, tep: .34, oto: 1, uz: 17, ses: 27, ac: 8, yuva: 2, grup: 'smg', hizli: 1.05, acik: 'Tek elle tam otomatik, çok yakında işe yarar.' },
  roketatar: { ad: 'RK-2 Roketatar', ar: 1, h: 340, s: 1, y: 8, d: 2.9, sp: .004, tep: 2.6, roket: 1, duz: 1, uz: 70, ses: 45, hizli: .88 },
  tabanca: { yuva: 2, grup: 'tab', ad: 'T-17 Tabanca', ar: .15, h: 30, s: 15, y: 90, d: 1.45, sp: .022, tep: .5, uz: 24, ses: 24, ac: 0, hizli: 1.05, acik: 'Yedek silah, çabuk dolar.' },
  ak: { ad: 'AK', ar: .1, h: 9, s: 30, d: 2.6, sp: .05, tep: .6, oto: 1, uz: 40, ses: 34 },
  lmg: { ad: 'LMG', ar: .085, h: 7, s: 70, d: 4.2, sp: .075, tep: .5, oto: 1, uz: 40, ses: 36 },
  // robot silahları (js/kasaba). iz: mermi izinin rengi
  ark: { ad: 'Ark', ar: .13, h: 7, s: 40, d: 2.5, sp: .045, tep: .35, oto: 1, uz: 30, ses: 32, kovansiz: 1, iz: 0x7fcaff },
  ray: { ad: 'Ray', ar: 1.3, h: 46, s: 6, d: 2.8, sp: .002, tep: 2, uz: 60, ses: 42, del: 1, surgu: 1, kovansiz: 1, iz: 0xff7a48 },
  percin: { ad: 'Perçin', ar: .12, h: 8, s: 45, d: 3.4, sp: .06, tep: .7, oto: 1, uz: 34, ses: 36, kovansiz: 1, iz: 0xffc27a }
};
/** yerden alınan düşman silahları: oyuncunun elinde bu değerler geçer, düşmanınki değişmez */
export const ALINAN = {
  ak: { ad: 'AK-7 Tüfek', h: 38, y: 120, sp: .024, tep: .72, uz: 32, ac: 0 },
  lmg: { ad: 'LM-9 Ağır Makineli', h: 34, y: 140, d: 4, sp: .04, tep: .66, uz: 34, ac: 0, hizli: .87 },
  ark: { ad: 'Ark Tüfeği', h: 36, y: 120, sp: .016, uz: 26, ac: 0 },
  ray: { ad: 'Ray Topu', h: 190, y: 18, sp: .002, uz: 60, ac: 0, hizli: .92 },
  percin: { ad: 'Perçin Makinesi', h: 52, y: 135, d: 3, sp: .03, tep: .8, uz: 32, ac: 0, hizli: .9 }
};
const v0 = new T.Vector3(), v1 = new T.Vector3();
const vurulabilir = k => k.kukla ? [] : k.taraf === 'oyuncu' ? [W.dusman, W.hedef] : k.yoldas ? [W.dusman, W.hedef] : [[W.oyuncu, ...W.dost]];

/** ışın mermi. o: {kim,x,y,z,a,dy,menzil,h,cik(görsel namlu),del} */
export function mermi(o) {
  const dx = Math.sin(o.a), dz = Math.cos(o.a), n = Math.hypot(1, o.dy), X = dx / n, Y = o.dy / n, Z = dz / n, F = W.harita.f, zemin = Y < -1e-4 ? -o.y / Y : 1e9, R = F.isin(o.x, o.y, o.z, X, Y, Z, Math.min(o.menzil, zemin), undefined, 1); let son = R ? R.t : Math.min(o.menzil, zemin);
  const L = []; for (const g of vurulabilir(o.kim)) for (const k of g) { if (!k || k.oldu || k.kapali) continue; const rx = k.x - o.x, rz = k.z - o.z, t = (rx * dx + rz * dz) * n; if (t < .1 || t > son + .3) continue; const yan = Math.abs(rx * dz - rz * dx), y = o.y + Y * t, b = k.boy + (k.ust || 0) /* araçta yüksekte durur */; if (yan < (k.r || .3) && y > 0 && y < b + .04) L.push({ k, t, y, yan, kafa: !k.hedefMi && y > b - .3 && yan < .19 }); } L.sort((a, b) => a.t - b.t);
  let vurdu = null; for (const v of L) { if (v.t > son + .3) break; vurdu ??= v; const d = o.h * (o.dus ? clamp(1.25 - v.t / o.dus, .3, 1) : 1), px = o.x + X * v.t, pz = o.z + Z * v.t; v.k.vur(d * (v.kafa ? 2.6 : 1), { dx, dz, x: px, y: v.y, z: pz, kafa: v.kafa, kim: o.kim, silah: o.silah }); if (!o.del) { son = v.t; break; } }
  if (W.harita.camL) for (let i = 0; i < 5; i++) { const c = F.isin(o.x, o.y, o.z, X, Y, Z, son); if (!c?.e.cam) break; camKir(W.harita, c.e.cam, dx, dz); } // yol üstündeki camlar
  aracCamMermi(o, X, Y, Z, son); const guc = clamp(Math.sqrt(o.h / 36), .72, 1.7);
  if (R && son === R.t && !(vurdu && !o.del)) { const x = o.x + X * R.t, y = o.y + Y * R.t, z = o.z + Z * R.t; W.efekt.carp(x, y, z, R, R.e.tip, guc); if (R.e.varil) varilVur(R.e.varil, o.h, o.kim); }
  else if (!vurdu && zemin < o.menzil && !R) W.efekt.carp(o.x + X * son, .01, o.z + Z * son, { nx: 0, ny: 1, nz: 0 }, 'beton', guc);
  if (!W.isinCiz?.(o, o.x + X * son, o.y + Y * son, o.z + Z * son, vurdu)) W.efekt.iz(o.cik, o.x + X * son, o.y + Y * son, o.z + Z * son, SILAH[o.silah]?.iz || (o.kim.taraf === 'oyuncu' ? 0xffe6b8 : 0xff9a5c)); return vurdu;
}
/** tek atış: saçma sayısı, kovan, alev, ses */
export function atisYap(k, a, dy, y, spread, boost = 1) {
  const S = k.sl || SILAH[k.silah], A = k.asker, dx = Math.sin(a), dz = Math.cos(a), ben = k.taraf === 'oyuncu'; const fp = k === W.oyuncu && W.fp.ac, goz = fp && W.fp.gozde; if (W.ag && !k.kukla && !k.uzak) W.ag.atis(k, a, dy, fp ? y + dy * .55 : y); if (goz) W.fp.nokta('namlu', v0); else A.namlu.getWorldPosition(v0); const F = W.harita.f, on = F.isin(k.x, y, k.z, dx, 0, dz, .62), b = on ? Math.max(0, on.t - .05) : .55, /* birinci şahısta mermi tam gözden çıkar: ileriden başlatılırsa eğik bakışta artının üstüne düşer */ X = fp ? k.x + W.fp.kx : k.x + dx * b, Z = fp ? k.z + W.fp.kz : k.z + dz * b; let r = null;
  if (S.duz) roketSur(k, a + rnd(-spread, spread), dy, y, X, Z, S.h * boost); else if (S.roket) bombaSur(k, a + rnd(-spread, spread), y, b, S.h * boost); else for (let i = 0; i < (S.sac || 1); i++) { const s = S.sac ? (i - (S.sac - 1) / 2) / S.sac * S.sp * 2.2 + rnd(-.018, .018) + rnd(-spread, spread) : (rnd() + rnd() - 1) * spread; const v = mermi({ kim: k, x: X, y, z: Z, a: a + s, dy: dy + rnd(-spread, spread) * .35, menzil: S.uz * 1.5, dus: S.sac ? S.uz : 0, h: S.h * boost, cik: v0, del: S.del, silah: k.silah }); if (v && (!r || v.kafa)) r = v; }
  const sus = S.sus || k.sus; W.efekt.namlu(v0, dx, dz, sus ? 'susturuculu' : k.silah); ses.atis(sus ? 'susturuculu' : k.silah, k.x, k.z, ben, !ben && W.duyum(k), sus ? S.surgu ? .82 : S.grup ? 1.14 : 1 : 1); A.tepme = Math.min(2.2, A.tepme + S.tep); if (goz) W.fp.nokta('kovanCik', v1); else A.kovanCik.getWorldPosition(v1); if (S.sac) W.sonra(S.oto ? .04 : .3, () => W.efekt.fisek.at(v1.x, v1.y, v1.z, -dz * 2 + rnd(-.4, .4), 2, dx * 2)); else if (!S.surgu && !S.kovansiz && !S.roket) W.efekt.kovan.at(v1.x, v1.y, v1.z, -dz * rnd(1.6, 2.8) + rnd(-.3, .3), rnd(1.6, 2.8), dx * rnd(1.6, 2.8) + rnd(-.3, .3)); W.gurultu(k.x, k.z, S.ses, k); return r;
}
function varilVur(v, h, kim) { if (v.gitti) return; v.can -= h; if (v.can <= 0) { v.can = 0; if (!v.fitil) { v.fitil = 1; W.sonra(rnd(.05, .22), () => { W.harita.gizle(v); W.efekt.K.engelSil(v.e); W.efekt.yan(v.x, .2, v.z, 7); patlat(v.x, v.z, 1.15, 125, kim); }); } } else if (v.can < 45 && !v.yan) { v.yan = 1; W.efekt.yan(v.x, .9, v.z, 2.4, .5); W.sonra(2.2, () => varilVur(v, 99, kim)); } }
export function patlat(x, z, g, h, kim, y = .3) {
  const E = W.efekt, F = W.harita.f, r = 4.6 * g; E.patlama(x, z, g, y, F); W.gurultu(x, z, 45, kim); const o = W.oyuncu, od = uz(x, z, o.x, o.z); W.sars(clamp(1.5 - od / 18, 0, 1.2) * g); if (od < 5 && !o.oldu) { ses.cinla(); titret(120); }
  for (const k of [...W.dusman, ...W.hedef, o]) { if (k.oldu || k.kapali) continue; const d = uz(x, z, k.x, k.z); if (d > r) continue; if (!kim && W.ag && ag.rol !== 'ev' && k !== o) continue; /* sahipsiz patlamada düşmanın hasarını ev sahibi verir */ if (kim?.kukla ? k !== o || kim.taraf !== 'dusman' : k !== o && kim?.taraf === 'dusman') continue; const acik = F.gorur(x, .7, z, k.x, k.boy * .6, k.z, false) || F.gorur(x, 1.3, z, k.x, k.boy * .9, k.z, false); let s = h * Math.pow(1 - d / r, .7) * (acik ? 1 : .12); if (k === o) s *= kim === o ? .45 : .5; if (s < 3) continue; const a = Math.atan2(k.x - x, k.z - z); k.vur(s, { dx: Math.sin(a), dz: Math.cos(a), x: k.x, y: 1, z: k.z, patlama: 1, kim, guc: 1 - d / r }); }
  aracCamPatla(x, z, r); camAlan(W.harita, x, z, r * .95); for (const v of W.harita.patlar) if (!v.gitti && uz(x, z, v.x, v.z) < r * .85) W.sonra(rnd(.08, .3), () => varilVur(v, 999, kim));
}
// --- el bombaları
export const ATIM = 15; const G = 14;
/** atışın ilk konumu ve hızı. a: atanın baktığı yön */
function atisKur(k, a, tx, tz, sis) {
  const x = k.x + Math.sin(a) * .4, z = k.z + Math.cos(a) * .4, y = 1.7, sise = sis >= 2, ben = k.taraf === 'oyuncu', sure = clamp(.45 + uz(x, z, tx, tz) * .05, .5, 1.2) + (sise ? .3 : 0);
  return { x, y, z, vx: (tx - x) / sure, vz: (tz - z) / sure, vy: (G * sure * sure / 2 - y + .08) / sure, t: 0, fit: sise ? 4 : sis ? 1.3 : ben ? sure + .55 : sure + 1.15, sur: ben || k.kimlik !== undefined ? .28 : .55 /* yerde yavaşlama; odadaki oyuncularınki de aynı ki bomba her ekranda aynı yerde patlasın */, sis };
}
/** bombayı bir adım ilerletir: duvardan seker, yerde yavaşlar. ses_(ad, güç) yalnız gerçek bombada verilir */
function bombaAdim(b, dt, F, ses_) {
  const h = Math.hypot(b.vx, b.vz); if (h > .05) { const R = F.isin(b.x, Math.max(.06, b.y), b.z, b.vx / h, 0, b.vz / h, h * dt + .08); if (R && R.nx * b.vx + R.nz * b.vz < 0) { const k = 1.45 * (b.vx * R.nx + b.vz * R.nz); b.vx -= k * R.nx; b.vz -= k * R.nz; b.vx *= .6; b.vz *= .6; ses_?.('bombaSek' + (Math.random() * 2 | 0), .5); } }
  b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= G * dt; b.y += b.vy * dt; if (b.y < .07) { b.y = .07; if (b.vy < -1.2) ses_?.('bombaSek' + ((b.sek = (b.sek || 0) + 1) % 2), .55); b.vy = b.vy < -1.2 ? -b.vy * .32 : 0; b.vx *= b.sur; b.vz *= b.sur; }
}
/** atılmadan önce izleyeceği yol: önizleme halkası bombanın gerçekten patlayacağı yeri gösterir. L: [x, y, z] noktaları, x ve z son yer */
export function atisYolu(k, tx, tz, sis = 0) {
  sis = +sis; const F = W.harita.f, b = atisKur(k, Math.atan2(tx - k.x, tz - k.z), tx, tz, sis), L = [[b.x, b.y, b.z]], dt = 1 / 30;
  while (b.t < b.fit) { b.t += dt; if (sis >= 2) { const h = Math.hypot(b.vx, b.vz); if (h > .05 && F.isin(b.x, Math.max(.06, b.y), b.z, b.vx / h, 0, b.vz / h, h * dt + .1) || b.y + (b.vy - G * dt) * dt < .08) break; b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= G * dt; b.y += b.vy * dt; } else bombaAdim(b, dt, F); L.push([b.x, b.y, b.z]); }
  return { L, x: b.x, z: b.z };
}
/** sis: 0 el bombası, 1 sis, 2 yanan şişe, 3 boş cam şişe */
export function firlat(k, tx, tz, sis = 0) {
  sis = +sis; const sise = sis >= 2;
  if (W.ag && !k.kukla) W.ag.bomba(k, tx, tz, sis);
  const b = atisKur(k, k.nisan, tx, tz, sis), son = k.taraf === 'oyuncu' ? atisYolu(k, tx, tz, sis) : { x: tx, z: tz }, m = sis === 3 ? new T.Mesh(esyaGeo('zSise'), esyaMal) : sise ? parcaMesh('molotof') : new T.Mesh(esyaGeo(sis ? 'sisBomba' : 'bomba'), metalMal); m.castShadow = true; m.scale.setScalar(1.35); W.sahne.add(m);
  W.bomba.push({ ...b, m, kim: k, tx: son.x, tz: son.z, r: rnd(6), sek: 0 }); ses.yer('firlat', b.x, b.z, .7); if (k.taraf === 'oyuncu' && !sis) W.sonra(.45, () => { const d = W.dusman.find(d => !d.oldu && !d.T.patron && Math.hypot(d.x - tx, d.z - tz) < 6); if (d && !d.zombi) bagir('dusman', 'kac', d); });
}
/** bombaatar mermisi: nişan alınan uzaklığa yay çizer, değdiği yerde patlar */
function bombaSur(k, a, y, b, h) {
  const u = clamp(k.atisU ?? 10, 4, 16), sure = u / 21, x = k.x + Math.sin(a) * b, z = k.z + Math.cos(a) * b, m = new T.Mesh(esyaGeo('roket'), metalMal); m.scale.setScalar(1.7); W.sahne.add(m);
  W.bomba.push({ m, x, y, z, vx: Math.sin(a) * 21, vz: Math.cos(a) * 21, vy: (G * sure * sure / 2 - y + .5) / sure, t: 0, fit: 3, temas: h, kim: k, r: 0, sek: 0, yon: a });
}
/** roketatar: dümdüz gider, arkadan alev ve duman çıkar */
function roketSur(k, a, dy, y, x, z, h) {
  const v = 46, n = Math.hypot(1, dy), dx = Math.sin(a), dz = Math.cos(a), m = new T.Mesh(esyaGeo('roket'), metalMal); m.scale.setScalar(2.6); W.sahne.add(m); W.bomba.push({ m, x: x + dx * .5, y, z: z + dz * .5, vx: dx / n * v, vz: dz / n * v, vy: dy / n * v, t: 0, fit: 3, temas: h, duz: 1, kim: k, r: 0, sek: 0, yon: a });
  for (let i = 0; i < 9; i++) W.efekt.N.at(k.x - dx * (.7 + i * .16), y + .05, k.z - dz * (.7 + i * .16), -dx * rnd(3, 7) + rnd(-.6, .6), rnd(-.2, .7), -dz * rnd(3, 7) + rnd(-.6, .6), { o: rnd(.6, 1.3), s0: .2, s1: 1.1, k: i % 3, c: [.8, .78, .75], a: .32, d: 3 }); W.sars(.35);
}
function temasPatla(b, i, x, z) { b.m.removeFromParent(); W.bomba.splice(i, 1); patlat(x, z, b.duz ? 1.05 : .82, b.temas, b.kim, Math.max(.3, b.y)); }
export function bombaGuncel(dt) {
  for (let i = W.bomba.length; i--;) { const b = W.bomba[i]; b.t += dt; const F = W.harita.f, h = Math.hypot(b.vx, b.vz), adim = h * dt;
    if (b.temas) { const R = F.isin(b.x, Math.max(.06, b.y), b.z, b.vx / h, 0, b.vz / h, adim + .1); if (R) { temasPatla(b, i, b.x + b.vx / h * Math.max(0, R.t - .15), b.z + b.vz / h * Math.max(0, R.t - .15)); continue; } b.x += b.vx * dt; b.z += b.vz * dt; if (!b.duz) b.vy -= G * dt; b.y += b.vy * dt; if (b.duz && b.t > 2.2) b.y = 0; b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(-Math.atan2(b.vy, h), b.yon, b.t * 20, 'YXZ'); if (Math.random() < .8) W.efekt.N.at(b.x, b.y, b.z, 0, .2, 0, { o: .5, s0: .08, s1: .3, k: Math.random() * 3 | 0, c: [.8, .78, .75], a: .35, d: 2 }); if (b.y < .08 || W.dusman.some(d => !d.oldu && b.y < d.boy + .1 && uz(d.x, d.z, b.x, b.z) < .55) || b.kim?.taraf === 'dusman' && !W.oyuncu.oldu && b.y < W.oyuncu.boy + .1 && uz(W.oyuncu.x, W.oyuncu.z, b.x, b.z) < .55 || W.hedef.some(d => !d.kapali && !d.oldu && d !== b.kim && b.y < d.boy && uz(d.x, d.z, b.x, b.z) < Math.max(.5, (d.r || 0) + .1))) temasPatla(b, i, b.x, b.z); continue; }
    if (b.sis >= 2) { const R = h > .05 && F.isin(b.x, Math.max(.06, b.y), b.z, b.vx / h, 0, b.vz / h, adim + .1), y = b.y + (b.vy - G * dt) * dt; if (R || y < .08) { b.m.removeFromParent(); W.bomba.splice(i, 1); if (b.sis === 3) { ses.yer('cam' + (1 + Math.random() * 2 | 0), b.x, b.z, 1.1, { yakin: 8, uzak: 40, yan: .4 }); W.gurultu(b.x, b.z, 14, b.kim); for (let j = 0; j < 9; j++) W.efekt.I.at(b.x, .12, b.z, rnd(-2.4, 2.4), rnd(1, 3), rnd(-2.4, 2.4), { o: rnd(.15, .35), s0: .035, k: 6, en: 3, yon: 1, c: [.5, .8, .6], g: 10 }); } else alevKoy(b.x, b.z, b.kim); continue; } b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= G * dt; b.y = y; b.r += dt * 9; b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.r, b.r * .3, 0); if (b.sis === 2) W.efekt.N.at(b.x, b.y + .08, b.z, 0, .5, 0, { o: .3, s0: .26, s1: .05, k: Math.random() * 3 | 0, c: [3, 1.35, .34], c1: [.8, .1, .02], a: .9 }); continue; }
    bombaAdim(b, dt, F, (ad, guc) => ses.yer(ad, b.x, b.z, guc)); b.r += h * dt * 3; b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(b.r, b.r * .7, 0);
    if (b.t > b.fit) { b.m.removeFromParent(); W.bomba.splice(i, 1); if (b.sis) W.efekt.sisBas(b.x, b.z, F); else patlat(b.x, b.z, 1, 130, b.kim); } }
}
// --- ölünün elinden düşen silah
export function silahDusur(k, vx, vz) {
  if (k.silindi) return;
  const A = k.asker, s = A.silah; if (A.kalkan) kalkanDus(k, vx, vz); if (!s) return; s.updateWorldMatrix(true, false); const m = s.matrixWorld.clone(); A.silahKok.remove(s); s.visible = true; A.silah = null; m.decompose(s.position, s.quaternion, s.scale); W.sahne.add(s); k.dusen = { m: s, vx: vx + rnd(-.8, .8), vy: rnd(.6, 1.8), vz: vz + rnd(-.8, .8), w: new T.Vector3(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)), dur: 0, hedef: new T.Quaternion().setFromEuler(new T.Euler(0, rnd(TAU), PI / 2 * (rnd() < .5 ? 1 : -1), 'YXZ')) };
  if (k.taraf === 'dusman' && !W.ekYok) { const d = k.dusen; k.dusen = null; W.yerdeEkle(k, d); }
}
/** ölen kalkanlının kalkanı yere yatar */
function kalkanDus(k, vx, vz) { const A = k.asker, s = A.kalkan; s.updateWorldMatrix(true, false); const m = s.matrixWorld.clone(); s.removeFromParent(); A.kalkan = null; m.decompose(s.position, s.quaternion, s.scale); W.sahne.add(s); k.dusen2 = { m: s, vx: vx + rnd(-.5, .5), vy: .6, vz: vz + rnd(-.5, .5), w: new T.Vector3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)), dur: 0, hedef: new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, rnd(TAU), 0, 'YXZ')) }; }
const qd = new T.Quaternion(), vw = new T.Vector3();
export function dusenGuncel(d, dt) { if (!d || d.dur > 1) return; const p = d.m.position; d.vy -= 11 * dt; p.x += d.vx * dt; p.z += d.vz * dt; p.y += d.vy * dt; const F = W.harita.f, [x, z] = F.it(p.x, p.z, .12); p.x = x; p.z = z; if (p.y <= .05) { p.y = .05; if (d.vy < -1.4) { ses.yer('metal' + (Math.random() * 3 | 0), p.x, p.z, .4); d.vy *= -.25; } else d.vy = 0; d.vx *= .82; d.vz *= .82; d.dur += dt * 2.2; d.m.quaternion.slerp(d.hedef, 1 - Math.exp(-14 * dt)); } else { const h = d.w.length() * dt; d.m.quaternion.premultiply(qd.setFromAxisAngle(vw.copy(d.w).normalize(), h)); } }
