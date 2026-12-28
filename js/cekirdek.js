// Ortak küçük araçlar, ayarlar ve kayıt
import './ekran.js';
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const yumusa = (h, dt) => 1 - Math.exp(-h * dt);
export const aciFark = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export const aciYak = (a, b, t) => a + aciFark(a, b) * t;
export const uz = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const sec = d => d[Math.random() * d.length | 0];
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
/** oyun alanı: telefon dik tutulsa da yatay çizilir. k(e): ekrandaki dokunuşu oyun alanına çevirir */
export const ekran = globalThis.EKRAN;
export const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

const AD = 'gb-temas';
/** görünüşler: [kayıt numarası, ad], V tuşunun geçiş sırasıyla */
export const GORUNUS = [[0, 'Üstten görünüş'], [2, 'Omuz kamerası'], [1, 'Birinci şahıs']];
const ilk = { v: 1, ayar: { ses: .9, adim: 1, ortam: 1, soz: 1, titre: 1, kan: 1, sars: 1, nisan: 1, q: 'oto', fps: 60, duy: 1, jiro: 0, jduy: 1, jters: 0, olcek: 1, sol: 0, lazer: 1, fpp: 0, kam: 1, fov: 66, giris: 1, zorluk: 1 }, ad: '', gorev: {}, rekor: {}, silah: 'karabina', silah2: 'tabanca', ogren: 0, parca: 0, ek: {}, gunluk: null, toplam: { oldurme: 0, kafa: 0, sure: 0 } };
let k; try { k = JSON.parse(localStorage[AD]); } catch { }
export const kayit = { ...ilk, ...k, ayar: { ...ilk.ayar, ...k?.ayar }, gorev: { ...k?.gorev }, rekor: { ...k?.rekor }, ek: { ...k?.ek }, tanit: { ...k?.tanit }, toplam: { ...ilk.toplam, ...k?.toplam } };
export const kaydet = () => { try { localStorage[AD] = JSON.stringify(kayit); } catch { } };
export const titret = d => { if (kayit.ayar.titre) try { navigator.vibrate?.(d); } catch { } };
