// Ana döngü: açılış, kamera, kalite, görev akışı
import * as T from 'three';
import { W } from './dunya.js';
import { ekran, $, PI, clamp, lerp, yumusa, uz, rnd, kayit, kaydet, titret, aciYak } from './cekirdek.js';
import { ses } from './ses.js';
import { esyaGeo, dokularHazir } from './modeller.js';
import { HARITA } from './haritalar.js';
import { KES } from './harita.js';
import { Efekt } from './efekt.js';
import { Asker } from './karakter.js';
import { Oyuncu } from './oyuncu.js';
import { SILAH, bombaGuncel, ATIM } from './silah.js';
import { girdi, kur, oku, sifirla } from './girdi.js';
import { GOREV, acikMi, takim } from './gorev.js';
import './dusman.js';
import { hud, menu } from './arayuz.js';
import { tonKur, cevreKur, Parlama } from './isik.js';
import { LOD } from './karakter.js';

const KAL = { dusuk: { dpr: 1, golge: 1024, lamba: 1, en: 7, dusuk: 1 }, orta: { dpr: 1.6, golge: 2048, lamba: 2, en: 9, cevre: 1 }, yuksek: { dpr: 2, golge: 3072, lamba: 3, en: 11, cevre: 1, parla: 1 } };
const mobil = matchMedia('(pointer:coarse)').matches; const kalSec = () => KAL[kayit.ayar.q] ? kayit.ayar.q : mobil && (navigator.hardwareConcurrency || 4) < 6 ? 'dusuk' : mobil ? 'orta' : 'yuksek';
let kalAd = kalSec(), kal = W.kal = KAL[kalAd], ren, kam, sahne, durum = 'yukle', w, h, dpr, menuA, sonG = 0, par = null; const yuk = (f, t) => { $('#yukle u').style.width = f * 100 + '%'; if (t) $('#yukle span').textContent = t; };
const ciz = () => { if (kal.parla && par) par.ciz(sahne, kam); else ren.render(sahne, kam); };
const cevre = () => { LOD.uzak = !!kal.dusuk; const H = W.harita; if (!H) return; sahne.environment = kal.cevre ? cevreKur(ren, H.isikAd, H.I) : null; sahne.environmentIntensity = .62; H.gok.intensity = H.I.o * (kal.cevre ? .85 : 1.25); };
function boyut() { ekran.olc(); w = ekran.w; h = ekran.h; const enC = Math.min(devicePixelRatio || 1, kal.dpr) * (W.olc ?? 1); dpr = enC; ren.setPixelRatio(dpr); ren.setSize(w, h, false); if (kal.parla) { (par ??= new Parlama(ren)).boyut(w * dpr, h * dpr); } kam.aspect = w / h; kam.updateProjectionMatrix(); document.documentElement.style.setProperty('--k', kayit.ayar.olcek * clamp(h / 390, .82, 1.32)); }
const halG = new T.RingGeometry(.94, 1, 56).rotateX(-PI / 2);
W.halkaKoy = (x, z, r, renk, op) => { const m = new T.Mesh(halG, new T.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, depthWrite: false })); m.position.set(x, .035, z); m.scale.set(r, 1, r); m.renderOrder = 4; sahne.add(m); W.gec.push(m); return m; };
W.gec = []; W.esya = []; W.bomba = [];
// bomba önizleme: iniş halkası ve yay
let onz, uyariH = [], lazer, lazerN; function yardimcilar() {
  const g = new T.Group(), hm = new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .9, depthWrite: false }), a = new T.Mesh(halG, hm), i = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .14, depthWrite: false })), n = new T.InstancedMesh(new T.SphereGeometry(.055, 6, 5), new T.MeshBasicMaterial({ color: 0xfff0dc }), 18); n.frustumCulled = false; a.position.y = .04; i.position.y = .03; g.add(a, i); sahne.add(g, n); onz = { g, a, i, n, O: new T.Object3D() }; g.visible = n.visible = false;
  for (let k = 0; k < 5; k++) { const m = new T.Mesh(halG, new T.MeshBasicMaterial({ color: 0xff5a22, transparent: true, depthWrite: false })); m.visible = false; m.position.y = .04; sahne.add(m); uyariH.push(m); }
  lazer = new T.Mesh(new T.BoxGeometry(.016, .016, 1).translate(0, 0, .5), new T.MeshBasicMaterial({ color: 0xff3526, transparent: true, opacity: .62, blending: T.AdditiveBlending, depthWrite: false })); lazer.frustumCulled = false; lazerN = new T.Mesh(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: 0xff5040 })); sahne.add(lazer, lazerN); lazer.visible = lazerN.visible = false;
}
function yardimGuncel() {
  const o = W.oyuncu, p = girdi.onizle; onz.g.visible = onz.n.visible = !!p && !o.oldu; if (p && !o.oldu) { const c = p.iptal ? 0x888888 : p.sis ? 0xdfe6ee : 0xff8a2a, r = p.sis ? 3.4 : 4.2; onz.g.position.set(p.x, 0, p.z); onz.g.scale.set(r, 1, r); onz.a.material.color.set(c); onz.i.material.color.set(c); const d = uz(o.x, o.z, p.x, p.z), t = clamp(.45 + d * .05, .5, 1.2), vy = (7 * t * t - 1.7) / t; for (let i = 0; i < 18; i++) { const f = (i + .5) / 18, s = f * t; onz.O.position.set(lerp(o.x, p.x, f), Math.max(.05, 1.7 + vy * s - 7 * s * s), lerp(o.z, p.z, f)); onz.O.updateMatrix(); onz.n.setMatrixAt(i, onz.O.matrix); } onz.n.instanceMatrix.needsUpdate = true; }
  let k = 0; for (const b of W.bomba) { if (b.sis || k >= 5) continue; const m = uyariH[k++], kal = b.fit - b.t; m.visible = true; m.position.set(b.y > .3 ? b.tx : b.x, .04, b.y > .3 ? b.tz : b.z); m.scale.set(4.4, 1, 4.4); m.material.opacity = .35 + .5 * Math.abs(Math.sin(kal * 9)); } for (; k < 5; k++) uyariH[k].visible = false;
  const ac = kayit.ayar.lazer && !o.oldu && o.dol <= 0 && o.at <= 0 && !o.kos && (girdi.nisanVar || W.t - o.sonAtes < .5); lazer.visible = ac; const y = o.asker.lazer.getWorldPosition(lv); let l = 24; { const dx = Math.sin(o.nisan), dz = Math.cos(o.nisan), R = W.harita.f.isin(o.x, o.kay > 0 ? .75 : o.egik ? .82 : 1.32, o.z, dx, 0, dz, 24); if (R) l = R.t; let v = 0; for (const L of [W.dusman, W.hedef]) for (const d of L) { if (d.oldu || d.kapali) continue; const rx = d.x - o.x, rz = d.z - o.z, t = rx * dx + rz * dz; if (t > .3 && t < l && Math.abs(rx * dz - rz * dx) < .34) { l = t - .1; v = 1; } } W.nisanU = v ? l : Math.min(l, SILAH[o.silah].sac ? 6 : SILAH[o.silah].roket ? 10 : 9); const ex = o.x + dx * l, ez = o.z + dz * l; lazerN.visible = ac && l < 23.9; if (ac) { const L = uz(y.x, y.z, ex, ez); lazer.position.copy(y); lazer.rotation.y = Math.atan2(ex - y.x, ez - y.z); lazer.scale.z = Math.max(.1, L); lazerN.position.set(ex, y.y, ez); } }
} const lv = new T.Vector3();
// --- kamera
const K = { x: 0, z: 0, ox: 0, oz: 0, u: 17 }, ray = new T.Raycaster(), duz = new T.Plane(new T.Vector3(0, 1, 0), -1), nv = new T.Vector3(), n2 = new T.Vector2();
girdi.yerBul = (x, y) => { n2.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(n2, kam); return ray.ray.intersectPlane(duz, nv) ? { x: nv.x, z: nv.z } : null; };
function kamera(dt) {
  const o = W.oyuncu, as = w / h; let ox = 0, oz = 0; if (!o.oldu) { if (!girdi.dokun) { ox = (girdi.fare.x / w - .5) * 5.4; oz = (girdi.fare.y / h - .5) * 5; } else if (girdi.nisanVar) { ox = Math.sin(o.nisan) * 3.4; oz = Math.cos(o.nisan) * 2.7; } else { ox = o.vx * .24; oz = o.vz * .2; } } if (girdi.onizle) { ox = (girdi.onizle.x - o.x) * .4; oz = (girdi.onizle.z - o.z) * .4; }
  const s = yumusa(3.6, dt); K.ox = lerp(K.ox, ox, s); K.oz = lerp(K.oz, oz, s); const tk = yumusa(11, dt); K.x = lerp(K.x, o.x, tk); K.z = lerp(K.z, o.z, tk); const u = as < 1 ? clamp(10.6 / as, 16, 23) : (girdi.dokun ? 15.4 : 14.8); K.u = lerp(K.u, o.oldu ? u * .72 : u + (o.kos || o.kay > 0 ? .9 : 0) - o.sabit * 1.1, yumusa(2.6, dt)); W.sarsinti *= Math.exp(-dt * 7.5); const q = W.sarsinti * .38, sx = rnd(-q, q), sz = rnd(-q, q), pi = 58 * PI / 180, X = K.x + K.ox + sx, Z = K.z + K.oz + sz; kam.position.set(X, Math.sin(pi) * K.u, Z + Math.cos(pi) * K.u); kam.lookAt(X, .6, Z); kam.updateMatrixWorld(); const f = 1 / (2 * Math.tan(kam.fov * PI / 360));
  nv.set(o.x, 1, o.z).project(kam); KES.uOyE.value.set((nv.x * .5 + .5) * w * dpr, (nv.y * .5 + .5) * h * dpr, 2.5 / K.u * h * f * dpr); KES.uOyZ.value = o.z; ses.D.x = o.x; ses.D.z = o.z;
}
// --- görev akışı
function sahneKur(ad, isik) {
  for (const d of W.dusman) d.sil(); for (const m of W.gec) { m.removeFromParent(); } for (const b of W.bomba) b.m.removeFromParent(); W.oyuncu?.sil(); W.oyuncu = null; W.dusman = []; W.hedef = []; W.gec = []; W.esya = []; W.bomba = []; W.bekle = []; W.efekt?.temizle(); W.harita?.sil(); menuA?.sil(); menuA = null; W.t = 0; W.sarsinti = 0; W.bitti = false; W.olumsuz = false; W.kusatma = 0; W.yavas = 0; W.patronVur = null; W.puan = 0; W.oyuncuOldu = () => W.sonra(2.4, () => son(false, 'Vuruldun')); W.kaybet = t => { if (!W.bitti) son(false, t); }; W.kazan = () => { if (!W.bitti) { W.bitti = true; hud.duyuru('GÖREV TAMAM'); W.sonra(1.4, () => son(true)); } };
  const H = W.harita = HARITA[ad](kal, isik); sahne.add(H.g); sahne.background = new T.Color(H.I.dis).multiplyScalar(.35); ren.toneMappingExposure = H.I.poz; cevre(); W.efekt.N.m.uniforms.isik.value.set(H.isikAd === 'gece' ? 0x8f98bd : H.isikAd === 'aksam' ? 0xffe9da : 0xffffff).multiplyScalar(H.isikAd === 'gece' ? .75 : .95); lazer.visible = lazerN.visible = onz.g.visible = onz.n.visible = false; for (const m of uyariH) m.visible = false;
}
async function anaMenu() {
  durum = 'menu'; document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); $('#kirmizi').style.opacity = $('#karart').style.opacity = 0; hud.sifirla(); sahneKur('poligon'); W.harita.guncel(1, -14, 4); menuA = new Asker('operator', sahne); menuA.silahTak(takim()[0]); menuA.ust.oyna(menuA.kisa ? 'tabDur' : 'tasi'); menuA.kok.position.set(-9.5, 0, 6.4); menuA.kalca = -.35; menuA.nisan = -.25; menu.ana(E); KES.uOyE.value.z = .001;
}
async function basla(i) {
  if (!acikMi(i)) return; menu.sec(i); ses.ac(); const g = GOREV[i]; tamEkran(); durum = 'gecis'; menu.kapat(); $('#yukle').classList.remove('git'); yuk(.5, g.ad); await new Promise(r => setTimeout(r, 60)); hud.sifirla(); sahneKur(g.harita, g.isik); const n = W.harita.nokta.bas; W.zor = g.zor ?? .8; W.canK = 1; W.gorusK = W.harita.isikAd === 'gece' ? .74 : 1; W.oyuncu = new Oyuncu(n[0], n[1], takim()); K.x = n[0]; K.z = n[1]; K.ox = K.oz = 0; K.u = 22; W.yolHak = 9; sifirla(); W.gorev = {}; W.gorev = new g.S(g.sonsuz); W.gorevAd = g; W.oldu = (d, o) => { const u = W.oyuncu; if (o.kim !== u && o.kim) { } u.stat.oldurme++; kayit.toplam.oldurme++; const p = d.T.p + (o.kafa ? 50 : 0) + (u.kay > 0 ? 40 : 0); W.puan += p; hud.bilgi(`${o.kafa ? 'KAFADAN' : o.patlama ? 'PATLAMA' : u.kay > 0 ? 'KAYARKEN' : 'ETKİSİZ'}  +${p}`, o.kafa || u.kay > 0); W.gorev.olen?.(d); W.don = o.kafa ? .07 : .045; sonrakiOlu(); };
  boyut(); kamera(.02); for (let k = 0; k < 3; k++) W.oyuncu.guncel(.02); await ren.compileAsync(sahne, kam).catch(() => { }); ciz(); yuk(1); $('#yukle').classList.add('git'); $('#ui').classList.add('play'); document.body.classList.add('oynuyor'); durum = 'oyun'; son0 = performance.now(); hud.duyuru(g.ad, g.yer); uyanik();
}
const sonrakiOlu = () => { const L = W.dusman.filter(d => d.oldu); if (L.length > (kal.dusuk ? 8 : 14)) { const e = L.sort((a, b) => (a.gorun === true) - (b.gorun === true) || a.oldu - b.oldu)[0]; e.sil(); W.dusman.splice(W.dusman.indexOf(e), 1); } };
function son(kazandi, neden) {
  if (durum !== 'oyun') return; durum = 'son'; W.bitti = true; sifirla(); document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); const g = W.gorevAd, s = W.oyuncu.stat, sn = W.gorev.t, is = s.atis ? Math.min(100, Math.round(s.isabet / s.atis * 100)) : 0, dk = `${sn / 60 | 0}:${String(sn % 60 | 0).padStart(2, '0')}`; let y = 0, not = neden || ''; if (kazandi) { y = 1 + (sn <= g.z) + (s.hasar < 160); const e = kayit.gorev[g.id] || 0; kayit.gorev[g.id] = Math.max(e, y); not = `İkinci yıldız: ${g.z / 60 | 0}:${String(g.z % 60).padStart(2, '0')} altında bitir. Üçüncü yıldız: 160 hasardan az al.`; } if (g.sonsuz) { const d = W.gorev.dalga, r = kayit.rekor.dalga || 0; if (d > r) { kayit.rekor.dalga = d; not = 'Yeni rekor'; } } W.puan += kazandi ? 500 * y : 0; const rk = kayit.rekor[g.id] || 0; if (W.puan > rk) kayit.rekor[g.id] = W.puan; kaydet(); menu.son(E, { kazandi, yildiz: y, baslik: kazandi ? 'Görev tamam' : g.sonsuz ? `Dalga ${W.gorev.dalga}` : 'Görev başarısız', not, satir: [['Süre', dk], ['Etkisiz hale getirilen', s.oldurme], ['İsabet', '%' + is], ['Kafadan vuruş', s.kafa], ['Puan', W.puan + (W.puan > rk && rk ? ' (rekor)' : '')]] });
}
function dur() { if (durum === 'oyun') { durum = 'dur'; sifirla(); document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); menu.dur(E); ses.uyu(true); } else if (durum === 'dur') E.devam(); }
const E = W.E = { basla, silah: ad => { if (menuA) { menuA.silahTak(ad); menuA.ust.oyna(menuA.kisa ? 'tabDur' : 'tasi'); } }, yeni: () => { ses.uyu(false); basla(menu.secili); }, devam: () => { ses.uyu(false); menu.kapat(); durum = 'oyun'; son0 = performance.now(); document.body.classList.add('oynuyor'); $('#ui').classList.add('play'); }, cik: () => { ses.uyu(false); anaMenu(); }, kur: null, menude: () => durum === 'menu' };
girdi.dur = dur; girdi.acik = () => durum === 'oyun'; 
let kilit; const uyanik = async () => { try { if (!kilit || kilit.released) kilit = await navigator.wakeLock?.request('screen'); } catch { } };
const tamEkran = () => { if (girdi.dokun && !document.fullscreenElement && !matchMedia('(display-mode:fullscreen)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); };
W.ayarla = k => { if (k === 'q') { kalAd = kalSec(); kal = W.kal = KAL[kalAd]; W.olc = 1; W.efekt.dusuk = kal.dusuk; if (W.harita) { const s = W.harita.gun.shadow; s.mapSize.set(kal.golge, kal.golge); s.map?.dispose(); s.map = null; W.harita.kal = kal; } cevre(); } boyut(); $('#olcum').hidden = !kayit.ayar.olc; };
$('#dusac').addEventListener('click', () => W.gorev?.ac?.()); addEventListener('geri', () => { if (durum === 'oyun') dur(); else if (durum === 'dur') E.devam(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (durum === 'oyun') dur(); ses.uyu(true); } else { boyut(); if (durum !== 'dur') ses.uyu(false); if (durum === 'oyun') uyanik(); } });
// --- döngü
const fr = new T.Frustum(), pm = new T.Matrix4(), kure = new T.Sphere(new T.Vector3(), 1.6); let son0 = 0, ort = 16, olT = 0, kareS = 0;
export function adim(dt) {
  oku(); W.zaman(dt); W.yolHak = 2; const o = W.oyuncu; o.guncel(dt); if (uz(o.x, o.z, o.yx ?? 99, o.yz ?? 99) > 1.6) { o.yx = o.x; o.yz = o.z; o.yerT = W.t; }
  kamera(dt); pm.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert()); fr.setFromProjectionMatrix(pm); for (const d of [...W.dusman]) { kure.center.set(d.x, .9, d.z); d.gorun = fr.intersectsSphere(kure); d.asker.kok.visible = d.gorun; d.guncel(dt); } for (const t of W.hedef) t.guncel(dt); for (let i = W.esya.length; i--;) if (W.esya[i].guncel(dt)) W.esya.splice(i, 1); bombaGuncel(dt); if (durum !== 'oyun') return; if (!W.bitti) W.gorev.guncel(dt); W.harita.guncel(dt, o.x, o.z); yardimGuncel(); W.efekt.dipGolge([o, ...W.dusman]); W.efekt.guncel(dt, kam); hud.guncel(dt, kam, w, h);
}
function olcek(ms) { ort = lerp(ort, ms, .06); if (kayit.ayar.q !== 'oto' || durum !== 'oyun') return; kareS++; const hedef = kayit.ayar.fps === 30 ? 33.4 : 16.7; if (kareS < 70) return; const s = W.olc ?? 1; if (ort > hedef * 1.25 && s > .6) { W.olc = Math.max(.6, s - .12); kareS = 0; boyut(); } else if (ort < hedef * 1.06 && s < 1 && kareS > 600) { W.olc = Math.min(1, s + .06); kareS = 0; boyut(); } if (ort > 30 && s <= .62 && kal.golge > 1024 && kayit.ayar.fps !== 30) { kal = W.kal = { ...kal, golge: 1024 }; const g = W.harita.gun.shadow; g.mapSize.set(1024, 1024); g.map?.dispose(); g.map = null; W.harita.kal = kal; } }
function kare(t) {
  requestAnimationFrame(kare); if (W.elle) return; const ms = t - son0; if (kayit.ayar.fps === 30 && ms < 31) return; if (ms < 5) return; son0 = t; const dt0 = Math.min(.05, ms / 1000);
  if (durum === 'oyun') { olcek(ms); let dt = dt0; if (W.don > 0) { W.don -= dt0; dt *= .12; } if (W.yavas > 0) { W.yavas -= dt0; dt *= .3; } try { adim(dt); } catch (e) { console.error(e); } ciz(); if (kayit.ayar.olc && t - olT > 400) { olT = t; $('#olcum').textContent = `${(1000 / ort).toFixed(0)} kare/sn  ${ren.info.render.calls} çizim  ${(ren.info.render.triangles / 1000).toFixed(0)}k üçgen  ×${dpr.toFixed(2)}`; } }
  else if (durum === 'menu') { menuKare(dt0, t); }
}
function menuKare(dt, t) { const d = w / h < 1; menuA.hareket(0, 0, -.25 + Math.sin(t * .0004) * .18, { dt }); menuA.guncel(dt); W.efekt.guncel(dt, kam); W.harita.guncel(dt, -9.5, 6.4); const s = Math.sin(t * .00016) * .25, x = -9.5; if (d) { kam.position.set(x + s, 2.5, 6.4 + 7.4); kam.lookAt(x + s * .4, -.35, 6.4); } else { kam.position.set(x - 1.2 + s, 2.1, 6.4 + 4.4); kam.lookAt(x - 1.25 + s * .4, 1.0, 6.4); } kam.updateMatrixWorld(); W.efekt.dipGolge([{ x: -9.5, z: 6.4 }]); ciz(); }
(async () => {
  try {
    yuk(.1); ren = new T.WebGLRenderer({ canvas: $('#tuval'), antialias: kalAd !== 'dusuk', powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; tonKur(ren); sahne = W.sahne = new T.Scene(); kam = new T.PerspectiveCamera(36, 1, .5, 160); boyut(); addEventListener('resize', boyut); window.visualViewport?.addEventListener('resize', boyut); addEventListener('orientationchange', () => { boyut(); setTimeout(boyut, 250); setTimeout(boyut, 700); }); $('#tuval').addEventListener('webglcontextlost', e => { e.preventDefault(); if (durum === 'oyun') dur(); });
    await Promise.all(['700 20px "Barlow Condensed"', '500 20px "Barlow Condensed"'].map(f => document.fonts.load(f, 'AŞıİ'))); yuk(.4, 'Modeller'); await new Promise(r => setTimeout(r, 20)); W.efekt = new Efekt(sahne, kal.dusuk); yardimcilar(); kur(); $('#olcum').hidden = !kayit.ayar.olc; const i = GOREV.findIndex((g, i) => acikMi(i) && !kayit.gorev[g.id]); menu.sec(i < 0 ? 0 : i); await anaMenu(); yuk(.7, 'Dokular'); await dokularHazir(); await ren.compileAsync(sahne, kam).catch(() => { }); yuk(1); requestAnimationFrame(kare); setTimeout(() => { $('#yukle').classList.add('git'); W.hazir = true; }, 120);
    if (/[?&]test/.test(location.search)) window.__o = { W, girdi, adim, ren, kam, K, kayit, son, basla, get durum() { return durum; }, ciz, menuKare };
  } catch (e) { console.error(e); $('#yukle span').textContent = 'Açılamadı: ' + e.message; }
})();
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => { });
