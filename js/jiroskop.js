// Telefonu çevirerek nişan alma: jiroskop omuz kamerasında ve birinci şahısta bakışı döndürür
import { PI, clamp, ekran, kayit, kaydet, $ } from './cekirdek.js';
import { W } from './dunya.js';
import { girdi as g } from './girdi.js';

export const JIRO = [[0, 'Kapalı'], [1, 'Nişan alırken'], [2, 'Her zaman']];
const DR = PI / 180, KAT = 2 /* hassasiyet 1 iken telefon 10° dönünce bakış 20° döner */, SAKIN = 1.2 * DR /* bunun altındaki el titremesi yumuşatılır */;
const DM = window.DeviceMotionEvent, DO = window.DeviceOrientationEvent;
/** cihaz hareket olayını tanıyor mu. Sensörün gerçekten olup olmadığı ancak veri gelince anlaşılır */
export const jiroVar = () => !!DM && window.isSecureContext;
/** durum: '' kapalı, 'bekle', 'izin' (dokunuş gerekiyor), 'ret', 'yok' (veri gelmiyor), 'eksik' (telefonda jiroskop yok), 'tamam' */
let durum = '', dinliyor = false, son = 0, yer = null /* cihaz eksenlerinde yukarı yönü */, zaman;
const YAZI = {
  bekle: 'Hareket sensörü bekleniyor.', izin: 'Hareket sensörü izni için ekrana bir kez dokun.',
  ret: 'Hareket sensörüne izin verilmedi. Oyunu tamamen kapatıp yeniden aç, sorulduğunda izin ver.',
  yok: 'Bu tarayıcı ya da sayfa hareket verisi vermiyor. Oyunu kendi adresinde ya da uygulamasında aç.', eksik: 'Bu telefonda jiroskop sensörü yok.'
};
export const jiroYazi = () => !kayit.ayar.jiro ? 'Telefonu çevirerek nişan al. Omuz kamerasında ve birinci şahısta çalışır.' : durum === 'tamam' ? W.fp?.ac || kayit.ayar.fpp ? 'Sensör çalışıyor.' : 'Sensör çalışıyor ama üstten görünüşte kullanılmaz. Görünüşü omuz kamerası ya da birinci şahıs yap.' : YAZI[durum] || '';
const yazdir = d => { durum = d; const e = $('#jdur'); if (e) e.textContent = jiroYazi(); };

function yon(e) { if (e.beta == null || e.gamma == null) return; const b = e.beta * DR, c = e.gamma * DR; yer = [-Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; }
function hareket(e) {
  const r = e.rotationRate; if (!r || r.alpha == null || r.beta == null || r.gamma == null) { if (durum === 'bekle') yazdir('eksik'); return; }
  if (durum !== 'tamam') { clearTimeout(zaman); yazdir('tamam'); }
  const t = e.timeStamp; let dt = (t - son) / 1000; son = t; if (!(dt > 0 && dt < .1)) dt = 1 / 60;
  const o = W.oyuncu, F = W.fp, m = kayit.ayar.jiro; if (!F?.ac || !g.dokun || !g.acik() || W.sin || !o || o.oldu || (m === 1 && !g.sabit)) return;
  if (o.arabada && !o.arabada.atesli?.(o)) return; // sürücünün kamerası kendiliğinden öne döner
  // Chrome ve Safari hızları alpha=x, beta=y, gamma=z sırasıyla verir (MDN'deki sıra farklı)
  const x = r.alpha * DR, y = r.beta * DR, z = r.gamma * DR, a = ((window.orientation ?? screen.orientation?.angle ?? 0) + (ekran.don ? 90 : 0)) * DR, c = Math.cos(a), s = Math.sin(a);
  const dik = x * c - y * s, yat = x * s + y * c; let don = yat;
  // telefon yatık tutulunca sağa sola dönmek ekran ekseniyle değil yerçekimiyle ölçülür
  if (yer) { const d = yat * (yer[0] * s + yer[1] * c) + z * yer[2]; don = Math.sign(d) * Math.min(Math.abs(d) * 1.41, Math.hypot(yat, z)); }
  const k = KAT * kayit.ayar.jduy * dt * clamp(Math.hypot(don, dik) / SAKIN, 0, 1); F.don(don * k, dik * k * (kayit.ayar.jters ? -1 : 1));
}
function ac() {
  if (!dinliyor) { dinliyor = true; son = 0; addEventListener('devicemotion', hareket); addEventListener('deviceorientation', yon); }
  yazdir('bekle'); clearTimeout(zaman); zaman = setTimeout(() => { if (durum === 'bekle') yazdir('yok'); }, 2500);
}
function kapat() { dinliyor = false; yer = null; clearTimeout(zaman); removeEventListener('devicemotion', hareket); removeEventListener('deviceorientation', yon); yazdir(''); }
/** ayar değişince ve açılışta çağrılır. dokunus: iPhone izin penceresini yalnızca dokunuş anında açar */
export function jiroKur(dokunus) {
  if (!kayit.ayar.jiro || !jiroVar()) { if (durum || dinliyor) kapat(); return; }
  if (dinliyor && durum !== 'yok') return; if (!DM.requestPermission) { ac(); return; }
  if (!dokunus) { yazdir('izin'); return; }
  yazdir('bekle'); DO?.requestPermission?.().catch(() => { }); DM.requestPermission().then(c => { if (!kayit.ayar.jiro) return; c === 'granted' ? ac() : yazdir('ret'); }).catch(() => yazdir('izin'));
}
export const jiroSec = v => { kayit.ayar.jiro = +v; kaydet(); jiroKur(true); yazdir(durum); };
// iPhone izni her açılışta yeniden ister: açık bırakıldıysa ilk dokunuşta sorulur
addEventListener('click', () => { if (durum === 'izin') jiroKur(true); }, true);
/** bakışla yönetilen görünüşe ilk geçişte özelliği bir kez duyurur */
export const jiroTanit = () => { if (kayit.ayar.jiro || kayit.tanit.jiro || !g.dokun || !W.fp?.ac || W.sin || !jiroVar()) return; kayit.tanit.jiro = 1; kaydet(); W.hud.bilgi('Jiroskopla nişan: duraklat menüsünden aç'); };
