// Seviye, parça, günlük görev, silah eklentilerinin kilidi ve zorluk
import { W } from './dunya.js';
import { kayit, kaydet, uz } from './cekirdek.js';
import { EK, coz, etkin, kodla, uygun } from './ekler.js';

// --- zorluk: hasar oyuncunun aldığı, can düşmanın, hiz tepkisi, atesci aynı anda ateş eden, xp kazanç çarpanı
export const ZORLUK = [
  { ad: 'Kolay', hasar: .6, can: .85, hiz: .8, atesci: 2, bomba: 16, xp: .8, yazi: 'Az hasar alırsın, düşman yavaş tepki verir. Deneyim %20 az.' },
  { ad: 'Normal', hasar: 1, can: 1, hiz: 1, atesci: 3, bomba: 11, xp: 1, yazi: 'Dengeli çatışma.' },
  { ad: 'Zor', hasar: 1.45, can: 1.15, hiz: 1.3, atesci: 4, bomba: 8, xp: 1.5, yazi: 'Çok hasar alırsın, düşman hızlı ve kalabalık ateş eder. Deneyim %50 fazla.' }
];
export const zorluk = () => ZORLUK[kayit.ayar.zorluk] || ZORLUK[1];

// --- seviye
const RUTBE = ['Acemi', 'Er', 'Onbaşı', 'Çavuş', 'Üstçavuş', 'Teğmen', 'Üsteğmen', 'Yüzbaşı', 'Binbaşı', 'Yarbay', 'Albay'], PARCA = 2;
const gerek = s => 800 + s * 200; // s. seviyeden sonrakine
export const seviye = () => { let s = 1, x = kayit.xp; while (x >= gerek(s)) { x -= gerek(s); s++; } return { s, x, g: gerek(s), rutbe: RUTBE[Math.min(RUTBE.length - 1, s >> 1)] }; };
if (kayit.xp === undefined || kayit.xp === null) { // eski kayıt: önceki emek sayılır
  const y = Object.values(kayit.gorev).reduce((a, b) => a + (b || 0), 0); kayit.xp = Math.min(40000, kayit.toplam.oldurme * 60 + y * 300); kayit.parca = (seviye().s - 1) * PARCA;
}
/** deneyim ekler, atlanan seviye sayısını verir */
function xpEkle(n) { const e = seviye().s; kayit.xp += Math.max(0, Math.round(n)); const y = seviye().s - e; kayit.parca += y * PARCA; return y; }

// --- günlük görevler: tarih aynıysa herkese aynı üç görev
const GUN = [
  { k: 'oldur', n: 25, ad: '25 düşman etkisiz hale getir' }, { k: 'kafa', n: 8, ad: '8 kafadan vuruş yap' }, { k: 'kay', n: 4, ad: 'Kayarken 4 düşman indir' },
  { k: 'patlama', n: 4, ad: 'Patlamayla 4 düşman etkisiz hale getir' }, { k: 'gorev', n: 2, ad: '2 görev bitir' }, { k: 'yan', n: 6, ad: 'Yan silahla 6 düşman etkisiz hale getir' },
  { k: 'fpp', n: 10, ad: 'Birinci şahısta 10 düşman etkisiz hale getir' }, { k: 'yakin', n: 6, ad: '6 düşmanı 5 metreden yakından indir' }, { k: 'saglam', n: 1, ad: 'Bir görevi 120 hasardan az alarak bitir' }
];
const GUN_XP = 300, bugun = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function gunluk() {
  const g = bugun(); if (kayit.gunluk?.g !== g || !Array.isArray(kayit.gunluk.i)) { let h = 7; for (const c of g) h = (h * 31 + c.charCodeAt(0)) >>> 0; const L = GUN.map((_, i) => i), i = []; while (i.length < 3) { h = (h * 1103515245 + 12345) >>> 0; i.push(L.splice((h >>> 8) % L.length, 1)[0]); } kayit.gunluk = { g, i, n: [0, 0, 0] }; }
  const k = kayit.gunluk; return k.i.map((x, j) => ({ ...GUN[x], say: Math.min(GUN[x].n, k.n[j] || 0), tamam: (k.n[j] || 0) >= GUN[x].n }));
}
let kazanc = null; // bu oyunda biten günlük görevler
export const oyunBasi = () => { kazanc = { gun: [], xp: 0, s: seviye().s }; };
export function olay(k, n = 1) { const L = gunluk(); L.forEach((q, j) => { if (q.k !== k || q.tamam) return; kayit.gunluk.n[j] = q.say + n; if (kayit.gunluk.n[j] >= q.n) { kayit.parca++; kazanc?.gun.push(q.ad); if (kazanc) kazanc.xp += GUN_XP; else xpEkle(GUN_XP); W.hud?.bilgi('Günlük görev tamam', true); } }); }
/** oyuncunun etkisiz hale getirdiği düşman */
export function vurdum(d, o, u) { olay('oldur'); if (o.kafa) olay('kafa'); if (u.kay > 0) olay('kay'); if (o.patlama) olay('patlama'); else { if ((u.sl.yuva || 1) === 2) olay('yan'); if (uz(d.x, d.z, u.x, u.z) < 5) olay('yakin'); } if (W.fp.gozde) olay('fpp'); }
/** oyun bitti: puanı deneyime çevirir, sonuç ekranına özet verir */
export function oyunSonu({ puan, kazandi, gorev, hasar, carpan = 1 }) {
  if (kazandi && gorev) { olay('gorev'); if (hasar < 120) olay('saglam'); } const k = kazanc || { gun: [], xp: 0 }, xp = Math.round(puan * .5 * carpan) + k.xp, atla = xpEkle(xp); kazanc = null; return { xp, atla, parca: atla * PARCA + k.gun.length, gun: k.gun, ...seviye() };
}

// --- eklentiler: kayit.ek[silah] = { ac: açık olanların kodu, tak: takılı olanların kodu }
const ekk = ad => kayit.ek[ad] ||= { ac: 0, tak: 0 };
/** oyunda geçerli eklenti kodu; düelloda ve silah yarışında herkes eşit */
export const takili = ad => W.ekYok ? 0 : (kayit.ek[ad]?.tak | 0) & (kayit.ek[ad]?.ac | 0);
export const ekAcik = (ad, a) => !!(kayit.ek[ad]?.ac & kodla([a]));
export const ekTakili = (ad, a) => coz(ad, kayit.ek[ad]?.tak & kayit.ek[ad]?.ac).includes(a);
/** kapalıysa parçayla açar ve takar; açıksa takar ya da çıkarır. Yapılamazsa false */
export function ekSec(ad, a) {
  if (!uygun(ad).includes(a)) return false; const k = ekk(ad), b = kodla([a]); if (!(k.ac & b)) { if (kayit.parca < EK[a].b) return false; kayit.parca -= EK[a].b; k.ac |= b; } else if (k.tak & b) { k.tak &= ~b; kaydet(); return true; }
  for (const x of uygun(ad)) if (EK[x].y === EK[a].y) k.tak &= ~kodla([x]); k.tak |= b; kaydet(); return true;
}
/** oyuncunun elindeki silah: değerler eklentiyle birlikte */
export function silahKur(ad) { const ek = takili(ad), S = etkin(ad, ek); return { ad, ek, S, mermi: S.s, yedek: S.y }; }
