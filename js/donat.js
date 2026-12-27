// Göz hizası ayrıntıları: süpürgelik, boya kuşağı, kapı ve pencere kasası, boru, pano, tabela, dikenli tel.
// Hepsi iki çizimde toplanır, çarpışmaya girmez, gölge düşürmez.
import * as T from 'three';
import { PI, uz } from './cekirdek.js';
const R = h => new T.Color(h), KOYU = R(0x2f3236), CELIK = R(0x6d7278), ACIK = R(0xb9b6ae), KIR = R(0xa8291d), SARI = R(0xc9962b);
/** 4x4 tabela sayfası: hepsi bu oyun için çizildi */
const YUZ = { gerilim: 0, girilmez: 1, cikis: 2, tup: 3, cizelge: 4, plan: 5, kask: 6, afis: 7, kod1: 8, kod2: 9, sessiz: 10, sigara: 11, manzara: 12, deniz: 13, portre: 14 };
let sayfa; function levha(kucuk) {
  if (sayfa) return sayfa; const B = kucuk ? 128 : 256, c = document.createElement('canvas'); c.width = B * 4; c.height = B * 4; const g = c.getContext('2d'), k = B / 256;
  const yaz = (t, x, y, b, renk, ag = 700, hiza = 'center') => { g.font = `${ag} ${b}px "Barlow Condensed",sans-serif`; g.fillStyle = renk; g.textAlign = hiza; g.textBaseline = 'middle'; g.fillText(t, x, y, 236); }, zem = (r, cer) => { g.fillStyle = r; g.fillRect(0, 0, 256, 256); if (cer) { g.strokeStyle = cer; g.lineWidth = 10; g.strokeRect(11, 11, 234, 234); } };
  const uc = r => { g.fillStyle = r; g.beginPath(); g.moveTo(128, 34); g.lineTo(206, 164); g.lineTo(50, 164); g.fill(); };
  const C = {
    gerilim() { zem('#d9a52c', '#17181a'); uc('#17181a'); g.fillStyle = '#d9a52c'; g.beginPath(); g.moveTo(138, 66); g.lineTo(108, 118); g.lineTo(127, 118); g.lineTo(116, 154); g.lineTo(150, 104); g.lineTo(130, 104); g.fill(); yaz('YÜKSEK GERİLİM', 128, 194, 40, '#17181a'); yaz('Yaklaşma', 128, 226, 26, '#17181a', 500); },
    girilmez() { zem('#d8d4ca', '#a3261b'); g.fillStyle = '#a3261b'; g.beginPath(); g.arc(128, 100, 62, 0, 7); g.fill(); g.fillStyle = '#d8d4ca'; g.fillRect(84, 88, 88, 24); yaz('GİRİLMEZ', 128, 206, 52, '#a3261b'); },
    cikis() { zem('#1f6b45'); yaz('ÇIKIŞ', 128, 90, 92, '#e4eee4'); g.fillStyle = '#e4eee4'; g.fillRect(56, 168, 110, 20); g.beginPath(); g.moveTo(160, 142); g.lineTo(206, 178); g.lineTo(160, 214); g.fill(); },
    tup() { zem('#a3261b', '#d8d4ca'); g.fillStyle = '#d8d4ca'; g.fillRect(104, 66, 48, 104); g.fillRect(116, 46, 24, 24); g.fillRect(84, 52, 40, 10); yaz('YANGIN TÜPÜ', 128, 208, 40, '#d8d4ca'); },
    cizelge() { zem('#cfc9ba'); yaz('NÖBET ÇİZELGESİ', 128, 30, 34, '#26282b'); g.strokeStyle = '#6a675f'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(16, 56 + i * 26); g.lineTo(240, 56 + i * 26); g.stroke(); } for (const x of [16, 92, 142, 192, 240]) { g.beginPath(); g.moveTo(x, 56); g.lineTo(x, 238); g.stroke(); } for (let i = 0; i < 7; i++) { g.fillStyle = '#4a4d52'; g.fillRect(24, 65 + i * 26, 34 + i * 13 % 26, 7); g.fillStyle = i % 3 ? '#3f6a8a' : '#a3261b'; g.fillRect(100 + (i * 50) % 150, 63 + i * 26, 28, 11); } },
    plan() { zem('#2c4257'); g.strokeStyle = '#a9c0d4'; g.lineWidth = 3; g.strokeRect(20, 44, 216, 170); g.strokeRect(44, 66, 76, 58); g.strokeRect(148, 84, 62, 100); g.strokeRect(44, 146, 50, 46); g.setLineDash([8, 6]); g.beginPath(); g.moveTo(20, 136); g.lineTo(140, 136); g.lineTo(140, 214); g.stroke(); g.setLineDash([]); yaz('YERLEŞKE PLANI', 128, 24, 28, '#a9c0d4'); g.fillStyle = '#d65b3c'; g.beginPath(); g.arc(120, 170, 8, 0, 7); g.fill(); },
    kask() { zem('#2f5f8f'); g.fillStyle = '#e6e6de'; g.beginPath(); g.arc(128, 120, 58, PI, 0); g.fill(); g.fillRect(56, 118, 144, 16); g.fillRect(120, 54, 16, 60); yaz('KASKINI TAK', 128, 198, 46, '#e6e6de'); },
    afis() { zem('#b7552e'); g.fillStyle = '#e8c98a'; g.beginPath(); g.arc(128, 116, 74, 0, 7); g.fill(); g.fillStyle = '#26211f'; g.beginPath(); g.arc(128, 92, 26, 0, 7); g.fill(); g.beginPath(); g.moveTo(74, 190); g.quadraticCurveTo(128, 84, 182, 190); g.fill(); g.fillRect(96, 74, 64, 14); g.fillStyle = '#26211f'; g.fillRect(0, 190, 256, 66); yaz('GÖZÜN AÇIK OLSUN', 128, 224, 40, '#e8c98a'); },
    kod1() { g.clearRect(0, 0, 256, 256); yaz('STM 407 118', 128, 60, 54, '#e6e2d8'); yaz('22G1', 128, 118, 54, '#e6e2d8'); yaz('AZAMİ 30.480 KG', 128, 176, 30, '#e6e2d8', 500); yaz('DARA 2.230 KG', 128, 212, 30, '#e6e2d8', 500); },
    kod2() { g.clearRect(0, 0, 256, 256); yaz('KRN 926 340', 128, 60, 54, '#e6e2d8'); yaz('45R1', 128, 118, 54, '#e6e2d8'); g.fillStyle = '#d9a52c'; g.fillRect(28, 158, 200, 60); yaz('YÜKSEKLİK 2,6 M', 128, 189, 32, '#17181a'); },
    sessiz() { zem('#cfc9ba', '#2f5f8f'); yaz('GECE', 128, 74, 74, '#2f5f8f'); yaz('SESSİZ', 128, 140, 74, '#2f5f8f'); yaz('KONUŞ', 128, 206, 74, '#2f5f8f'); },
    sigara() { zem('#d8d4ca'); g.fillStyle = '#26282b'; g.fillRect(66, 96, 100, 18); g.fillStyle = '#b7552e'; g.fillRect(170, 96, 22, 18); g.strokeStyle = '#a3261b'; g.lineWidth = 16; g.beginPath(); g.arc(128, 104, 70, 0, 7); g.moveTo(80, 56); g.lineTo(176, 152); g.stroke(); yaz('SİGARA İÇİLMEZ', 128, 216, 40, '#26282b'); },
    manzara() { zem('#d9a56a'); g.fillStyle = '#f0d9a0'; g.beginPath(); g.arc(176, 92, 26, 0, 7); g.fill(); for (const [r, y, d] of [['#8a6a6e', 120, 40], ['#5d5560', 158, 30], ['#39403c', 196, 22]]) { g.fillStyle = r; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y - Math.sin(x * .021 + y) * d - Math.sin(x * .06 + y * 2) * d * .3); g.lineTo(256, 256); g.fill(); } },
    deniz() { zem('#a9bcc4'); g.fillStyle = '#3e6474'; g.fillRect(0, 136, 256, 120); g.fillStyle = '#6d909c'; for (let i = 0; i < 22; i++) g.fillRect(i * 53 % 240, 142 + i * 5, 26 + i * 2, 2); g.fillStyle = '#e9e2d0'; g.beginPath(); g.moveTo(128, 44); g.lineTo(182, 142); g.lineTo(128, 142); g.fill(); g.beginPath(); g.moveTo(120, 62); g.lineTo(120, 142); g.lineTo(84, 142); g.fill(); g.fillStyle = '#4a2f22'; g.beginPath(); g.moveTo(72, 148); g.lineTo(190, 148); g.lineTo(168, 172); g.lineTo(92, 172); g.fill(); },
    portre() { zem('#3b2f28'); g.fillStyle = '#6b5442'; g.fillRect(30, 30, 196, 196); g.fillStyle = '#1f2226'; g.beginPath(); g.moveTo(44, 226); g.quadraticCurveTo(56, 150, 128, 146); g.quadraticCurveTo(200, 150, 212, 226); g.fill(); g.fillStyle = '#c39a78'; g.beginPath(); g.ellipse(128, 106, 32, 42, 0, 0, 7); g.fill(); g.fillStyle = '#1f2226'; g.fillRect(84, 58, 88, 16); g.fillRect(96, 38, 64, 24); g.fillStyle = '#c9962b'; for (let i = 0; i < 3; i++) g.fillRect(76, 172 + i * 13, 26, 6); }
  };
  for (const [ad, i] of Object.entries(YUZ)) { g.save(); g.scale(k, k); g.translate(i % 4 * 256, (i / 4 | 0) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); C[ad](); if (i < 8 || i > 9) for (let j = 0; j < 26; j++) { g.globalAlpha = .05 + (j * 37 % 10) * .012; g.fillStyle = j % 3 ? '#1b1612' : '#efe6d6'; g.fillRect(j * 71 % 250, j * 113 % 250, 3 + j * 29 % 46, 2 + j * 17 % 9); } g.restore(); }
  sayfa = new T.CanvasTexture(c); sayfa.colorSpace = T.SRGBColorSpace; sayfa.anisotropy = 4; return sayfa;
}
/** h: Harita (kurulumu bitmek üzere). duvar listesi h.duvL, konteynerler h.konL */
export function donat(h, Yigin, kesik) {
  let onc = 9; const D = new Yigin, P = new Yigin, az = h.kal.dusuk; let tohum = Math.round(h.w * 131 + h.d * 17 + h.duvL.length * 7); const rs = () => (tohum = (tohum * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const yakinDuvar = (x, z, w) => h.duvL.some(q => { if (q === w || q.cevre) return false; const u = (x - q.x) * q.dx + (z - q.z) * q.dz, v = Math.abs((x - q.x) * -q.dz + (z - q.z) * q.dx); return u > -.4 && u < q.L + .4 && v < .55; });
  const asn = (x, z) => h.asansor?.some(q => uz(q[0], q[1], x, z) < 1.9);
  for (const w of h.duvL) {
    const a = Math.atan2(-w.dz, w.dx), nx = -w.dz, nz = w.dx, ic = w.ic, koyu = R(w.renk).multiplyScalar(.34), kasa = w.cevre ? CELIK : KOYU;
    /** duvar yüzüne kutu: s baştan uzaklık, y alt, çıkıntı d */
    const kut = (yuz, s, y, en, by, d, r, uz = 0, Y = D) => Y.kutu(w.x + w.dx * s + nx * yuz * (w.k / 2 + d / 2 + uz), y, w.z + w.dz * s + nz * yuz * (w.k / 2 + d / 2 + uz), en, by, d, a, r, 2.6, r);
    const lev = (yuz, s, y, en, by, ad, uz = .014) => { const i = YUZ[ad], u = i % 4 / 4, v = 1 - (i / 4 | 0) / 4, X = nx * yuz, Z = nz * yuz, px = w.x + w.dx * s + X * (w.k / 2 + uz), pz = w.z + w.dz * s + Z * (w.k / 2 + uz), tx = Z * en / 2, tz = -X * en / 2; P.dort([px - tx, y, pz - tz], [px + tx, y, pz + tz], [px + tx, y + by, pz + tz], [px - tx, y + by, pz - tz], [X, 0, Z], [u + .002, v - .248, u + .248, v - .248, u + .248, v - .002, u + .002, v - .002], R(0xffffff)); };
    // boşlukların dışında kalan düz parçalar
    const bos = [...w.bosluk].sort((p, q) => p[0] - q[0]), par = []; let s0 = 0; for (const [m, g, p] of bos) { if (p) continue; par.push([s0, m - g / 2]); s0 = m + g / 2; } par.push([s0, w.L]);
    const dolu = (s, e) => s - e > .15 && s + e < w.L - .15 && !bos.some(([m, g]) => Math.abs(m - s) < g / 2 + e + .12);
    const yuzler = w.cevre ? [w.cevre] : [1, -1];
    for (const y of yuzler) {
      const icte = ic === y; for (const [b, e] of par) { const L = e - b, m = (b + e) / 2; if (L < .2) continue; if (!w.cevre) kut(y, m, 0, L, .13, .028, koyu); if ((icte || ic === 2) && w.kusak) { kut(y, m, .13, L, .8, .012, R(w.kusak), 0, h.duv); kut(y, m, .93, L, .045, .026, koyu); } }
      const oda = icte || ic === 2, N = w.cevre ? Math.floor(w.L / 6) : Math.floor(w.L / (oda ? 2.1 : 3.2));
      if (w.cevre) { for (let i = 0; i <= N; i++) { const s = Math.min(w.L - .2, Math.max(.2, i * w.L / N)); kut(y, s, 0, .42, 3.08, .13, R(w.renk).multiplyScalar(.86)); if (!az) kut(y, s, 3.05, .05, .52, .05, CELIK, -w.k / 2); } if (!az) for (const t of [3.18, 3.34, 3.5]) kut(y, w.L / 2, t, w.L, .016, .016, CELIK, -w.k / 2); kut(y, w.L / 2, 2.42, w.L, .05, .05, CELIK); }
      for (let i = 0; i < N; i++) {
        const s = (i + .5) * w.L / N + (rs() - .5) * .5; let r = rs(); if (Math.abs(r - onc) < .17) r = (r + .37) % 1; onc = r; const X = w.x + w.dx * s + nx * y * .4, Z = w.z + w.dz * s + nz * y * .4; if (!dolu(s, .45) || yakinDuvar(X, Z, w)) continue;
        if (w.cevre) { if (r < .34) lev(y, s, 1.15, .95, .95, ['gerilim', 'girilmez', 'kask', 'afis'][rs() * 4 | 0]); else if (r < .5) { kut(y, s, 1.05, .5, .7, .18, R(0x5d6a62)); kut(y, s, 1.75, .05, .7, .05, CELIK); lev(y, s, 1.3, .24, .24, 'gerilim', .19); } else if (r < .62) for (const q of [-.12, .12]) kut(y, s + q, 0, .07, 2.42, .07, q > 0 ? CELIK : R(0x7a4a34)); }
        else if (h.plaza) { // plaza: tablo, ekran, çizelge, yangın tüpü, havalandırma
          if (!oda || h.sade || asn(X, Z)) continue; if (r < .2) { const e = r < .1; kut(y, s, 1.3, 1.02, .82, .03, KOYU); lev(y, s, 1.34, .94, .74, e ? 'manzara' : 'deniz', .033); }
          else if (r < .4) { kut(y, s, 1.25, 1.3, .78, .05, KOYU); kut(y, s, 1.29, 1.22, .7, .054, R(r < .3 ? 0x5f9fd0 : 0x8fb8a0).multiplyScalar(1.5)); for (let q = 0; q < 4; q++) kut(y, s - .4 + q * .22, 1.36, .13, .16 + q * 37 % 5 * .07, .058, R(0xe8eef2).multiplyScalar(1.4)); }
          else if (r < .55) { kut(y, s, .62, .14, .44, .14, KIR); kut(y, s, 1.06, .06, .07, .08, KOYU); lev(y, s, 1.42, .3, .3, 'tup'); }
          else if (r < .7) { kut(y, s, w.h - .62, .7, .34, .03, ACIK); for (let q = 0; q < 4; q++) kut(y, s, w.h - .57 + q * .07, .62, .03, .04, KOYU); }
          else if (r < .82) { kut(y, s, 1.1, 1.3, .9, .025, ACIK); kut(y, s, 1.13, 1.24, .84, .028, R(0xf2f2ee)); for (let q = 0; q < 4; q++) kut(y, s - .25 + (q % 2) * .1, 1.72 - q * .14, .6 - q * .09, .02, .031, R([0x2f5f8f, 0xa3261b, 0x26282b, 0x2f7a4c][q])); } }
        else if (oda && h.ev) { // konak: çerçeveli resim, aplik
          if (r < .5) { const b = r < .25 ? .9 : .7, c = r < .25 ? .62 : .8; kut(y, s, 1.28, b + .12, c + .12, .035, R(0x6b4424)); lev(y, s, 1.34, b, c, r < .16 ? 'manzara' : r < .25 ? 'deniz' : 'portre', .038); }
          else if (r < .72) { kut(y, s, 1.62, .1, .2, .05, R(0x8a6a34)); kut(y, s, 1.76, .16, .17, .13, R(0xffe2b0).multiplyScalar(2)); }
          else if (r < .8) { kut(y, s, .56, .14, .44, .14, KIR); kut(y, s, 1, .06, .07, .08, KOYU); lev(y, s, 1.42, .3, .3, 'tup'); }
          else if (r < .88) lev(y, s, 1.25, .62, .7, 'cizelge');
        } else if (oda) {
          if (r < .17) { kut(y, s, 1.18, 1.1, .74, .03, R(0x6a4a30)); lev(y, s - .27, 1.24, .46, .6, 'cizelge', .034); lev(y, s + .27, 1.28, .46, .52, 'plan', .034); }
          else if (r < .34) lev(y, s, 1.2, .62, .76, ['afis', 'sessiz', 'kask', 'sigara'][rs() * 4 | 0]);
          else if (r < .48) { kut(y, s, .62, .14, .44, .14, KIR); kut(y, s, 1.06, .06, .07, .08, KOYU); lev(y, s, 1.42, .3, .3, 'tup'); }
          else if (r < .64) { kut(y, s, 1.1, .44, .62, .14, R(0x77807a)); kut(y, s, 1.72, .045, w.h - 1.78, .045, CELIK); kut(y, s + .13, 1.36, .03, .1, .155, KOYU); lev(y, s - .05, 1.42, .2, .2, 'gerilim', .143); }
          else if (r < .8) { for (const q of [-.09, .06, .19]) kut(y, s + q, .13, .06, w.h - .15, .06, q < 0 ? R(0x7a4a34) : CELIK); kut(y, s + .05, 1.6, .4, .05, .075, KOYU); }
          else if (r < .92) { kut(y, s, w.h - .72, .62, .4, .04, CELIK); for (let q = 0; q < 5; q++) kut(y, s, w.h - .68 + q * .07, .54, .03, .055, KOYU); }
        } else {
          if (r < .2 && w.h > 2.8) { kut(y, s, 2.05, .82, .56, .3, ACIK); kut(y, s - .1, 2.13, .42, .4, .315, KOYU); kut(y, s + .5, .1, .04, 2.2, .04, KOYU); }
          else if (r < .36) { kut(y, s, .1, .1, w.h - .1, .1, R(0x6b7075)); for (const q of [.6, 1.9]) kut(y, s, q, .16, .05, .12, KOYU); }
          else if (r < .52) lev(y, s, 1.25, .62, .62, ['girilmez', 'kask', 'gerilim', 'sigara'][rs() * 4 | 0]);
          else if (r < .62) { kut(y, s, .95, .5, .7, .18, R(0x5d6a62)); kut(y, s, .1, .05, .85, .05, CELIK); lev(y, s, 1.2, .24, .24, 'gerilim', .19); }
          else if (r < .74) for (let q = 0; q < 4; q++) kut(y, s, .5 + q * .09, .7, .035, .05, KOYU);
        }
      }
    }
    if (w.cevre) continue;
    for (const [m, g, p] of bos) { const X = w.x + w.dx * m, Z = w.z + w.dz * m, d = w.k + .1, orta = (s, y, en, by, dd = d) => D.kutu(w.x + w.dx * s, y, w.z + w.dz * s, en, by, dd, a, kasa, 2.6, kasa);
      if (p) { orta(m, .97, g + .16, .06, w.k + .2); orta(m, 2.12, g + .1, .07); for (const q of [-1, 1]) orta(m + q * g / 2, 1.03, .07, 1.1); if (g > 1.9) orta(m, 1.03, .05, 1.1, .05); }
      else { orta(m, 2.2, g + .18, .09); for (const q of [-1, 1]) orta(m + q * (g / 2 + .02), 0, .09, 2.2); if (ic && ic !== 2 && g < 3) lev(ic, m, 2.33, .46, .24, 'cikis', .02); if (!az && g > 2.2) for (const q of [-1, 1]) for (let t = 0; t < 4; t++) orta(m + q * (g / 2 + .02), .25 + t * .3, .1, .13, d + .012); } }
  }
  // konteyner: köşe dikmeleri, kapak kolları, yazılar
  for (const [x, z, a, kat, renk] of h.konL) { const c = Math.cos(a), s = Math.sin(a), k = R(renk).multiplyScalar(.42), ku = (X, y, Z, w, by, d, r) => D.kutu(x + X * c + Z * s, y, z - X * s + Z * c, w, by, d, a, r, 2.6, r);
    for (let i = 0; i < kat; i++) { const y = i * 2.6; for (const u of [-1, 1]) { for (const v of [-1, 1]) ku(u * 2.98, y, v * 1.17, .13, 2.6, .13, k); ku(u * 3.03, y, 0, .06, .16, 2.4, k); ku(u * 3.03, y + 2.44, 0, .06, .16, 2.4, k); } for (const v of [-1, 1]) { ku(0, y, v * 1.22, 5.9, .15, .05, k); ku(0, y + 2.47, v * 1.22, 5.9, .13, .05, k); }
      for (const q of [-.85, -.35, .35, .85]) { ku(3.06, y + .16, q, .045, 2.28, .045, R(renk).lerp(CELIK, .55)); if (!az) { ku(3.075, y + 1.05, q + .1, .03, .05, .26, KOYU); for (const t of [.4, 2.1]) ku(3.05, y + t, q, .07, .09, .11, KOYU); } } ku(3.045, y + .16, 0, .02, 2.28, .03, KOYU);
      const yon = [[0, 1], [0, -1]]; for (const [, v] of yon) { const e = YUZ[(x * 7 + z * 3 + i | 0) % 2 ? 'kod1' : 'kod2'], u = e % 4 / 4, V = 1 - (e / 4 | 0) / 4, p = (X, Y) => [x + X * c + v * 1.238 * s, y + Y, z - X * s + v * 1.238 * c], X0 = v * 1.5; P.dort(p(X0 - v * .55, 1.2), p(X0 + v * .55, 1.2), p(X0 + v * .55, 2.3), p(X0 - v * .55, 2.3), [s * v, 0, c * v], [u + .002, V - .248, u + .248, V - .248, u + .248, V - .002, u + .002, V - .002], R(0xffffff)); } } }
  const ek = (y, m) => { if (!y.p.length) return; const o = new T.Mesh(y.geo(), m); o.receiveShadow = true; h.g.add(o); h.cop.push(o.geometry, m); };
  ek(D, kesik(new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .1 }), 1.05, null, h.plaza ? 0 : .5)); ek(P, kesik(new T.MeshStandardMaterial({ map: levha(az), roughness: .8, transparent: false, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 1.05));
}
