// Ana döngü: açılış, kamera, kalite, görev akışı
import * as T from 'three';
import { W } from './dunya.js';
import { ekran, $, PI, clamp, lerp, yumusa, uz, rnd, kayit, kaydet, titret, aciYak, GORUNUS } from './cekirdek.js';
import { ses } from './ses.js';
import { esyaGeo, esyaMal, metalMal, dokularHazir } from './modeller.js';
import { HARITA } from './haritalar.js';
import { KES } from './harita.js';
import { Efekt } from './efekt.js';
import { Asker } from './karakter.js';
import { Oyuncu } from './oyuncu.js';
import { bombaGuncel, atisYolu, ATIM } from './silah.js';
import { alevGuncel, alevKur, ALEV_R } from './alev.js';
import { girdi, kur, oku, sifirla } from './girdi.js';
import { GOREV, acikMi, takim } from './gorev.js';
import './dusman.js';
import './modlar.js';
import './hikaye.js';
import { yerSilahGuncel, yerTemizle } from './yersilah.js';
import { sinemaKare, telsiz } from './sinema.js';
import { FP } from './fpp.js';
import { gokKur } from './gok.js';
import { ZORLUK, zorluk, takili, oyunBasi, oyunSonu, vurdum } from './ilerleme.js';
import { ag, agOlur, kodTemiz } from './ag.js';
import { Giris, girisHazirla, SAHNE, menuKam } from './giris.js';
import { hud, menu } from './arayuz.js';
import { tonKur, cevreKur, Parlama } from './isik.js';
import { LOD } from './karakter.js';
import { TUR } from './dusman.js';
import { parcaMesh } from './ekler.js';
import './zkayit.js';
import './savaskayit.js';
import './kasabakayit.js';
import { jiroKur, jiroTanit } from './jiroskop.js';
import { benim, benimKod, yukle as kiyafetYukle, hazir as kiyafetHazir, takim as kiyafetTakim } from './kiyafet.js';

// mp: çizilecek en çok milyon nokta. Retina ekranda tam çözünürlük (7-8 milyon) ekran kartını boğuyordu
const KAL = { dusuk: { dpr: 1, golge: 1024, lamba: 1, en: 7, dusuk: 1 }, orta: { dpr: 1.6, mp: 2.6, golge: 1536, lamba: 2, en: 9, cevre: 1 }, yuksek: { dpr: 2, mp: 5, golge: 3072, lamba: 3, en: 11, cevre: 1, parla: 1 }, masa: { dpr: 2, mp: 2.8, golge: 2048, lamba: 3, en: 11, cevre: 1, parla: 1 } };
const mobil = matchMedia('(pointer:coarse)').matches; const kalSec = () => KAL[kayit.ayar.q] ? kayit.ayar.q : mobil && (navigator.hardwareConcurrency || 4) < 6 ? 'dusuk' : mobil ? zayif ? 'dusuk' : 'orta' : zayif ? 'orta' : 'masa'; let zayif = false; // en düşük çözünürlükte bile yavaş kalan cihaz: sonraki görev bir alt kalitede açılır
let kalAd = kalSec(), kal = W.kal = KAL[kalAd], ren, kam, sahne, durum = 'yukle', w, h, dpr, menuA, sonG = 0, par = null; const yuk = (f, t) => { $('#yukle u').style.width = f * 100 + '%'; if (t) $('#yukle span').textContent = t; };
/** Gölge haritası sahneyi ikinci kez çizdirir. Telefonda akıcıyken iki karede bir yenilenir; 30 kare seçiliyken ve yavaşken her karede */
let golgeS = 0; const golgeSira = () => { const m = ren.shadowMap; m.autoUpdate = !(mobil && kayit.ayar.fps !== 30 && ort < 26 && W.harita?.gun.shadow.map) || (golgeS ^= 1) === 1; };
const ciz = () => { W.harita?.pisir(ren); if (kal.parla && par) par.ciz(sahne, kam); else ren.render(sahne, kam); };
const isindi = new Set;
/** görünmeyen efektler dahil bütün gölgelendiricileri önceden derler; yoksa ilk atışta, patlamada oyun takılır */
async function isit() {
  const g = new T.Group(); for (const [ad, mal] of [['bomba', metalMal], ['bomba', esyaMal]]) { const m = new T.Mesh(esyaGeo(ad), mal); m.castShadow = m.receiveShadow = true; g.add(m); } for (const p of ['kalkan', 'molotof', 'pala']) g.add(parcaMesh(p));
  const an = [...Object.keys(TUR), 'militan', 'yoldas'].filter(t => !isindi.has(t)).map(t => { isindi.add(t); const a = new Asker(t, g); a.siluet(true); return a; }); // düşman modelleri görev ortasında değil burada açılır
  for (const kod of new Set([benimKod(), ...ag.oy.map(o => o.kar), ...(W.gorevAd?.oyku === 'savas' ? W.isitKod : [])])) { const t = !isindi.has(kod) && (kod.call ? kod() : kiyafetTakim(kod)); if (t) { isindi.add(kod); const a = new Asker(t, g); a.siluet(true); an.push(a); } } if (W.gorevAd?.oyku === 'kasaba') for (const t of W.isitRobot || []) { const a = new Asker(t, g); a.siluet(true); an.push(a); }
  g.position.copy(kam.position); sahne.add(g);
  ren.setRenderTarget(kal.parla && par ? par.A : null); try { await ren.compileAsync(sahne, kam); } catch { } ren.setRenderTarget(null);
  const L = []; sahne.traverse(o => { L.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); ciz(); for (const [o, v, f] of L) { o.visible = v; o.frustumCulled = f; } g.removeFromParent(); for (const a of an) a.sil(); ciz();
}
const cevre = () => { LOD.uzak = !!kal.dusuk; LOD.en = mobil ? kal.dusuk ? 5.5 : 8.5 : 1e9; W.efekt.dusuk = kal.dusuk; const H = W.harita; if (!H) return; sahne.environment = kal.cevre ? cevreKur(ren, H.isikAd, H.I) : null; sahne.environmentIntensity = .62; H.gok.intensity = H.I.o * (kal.cevre ? .85 : 1.25); };
function boyut() { ekran.olc(); w = ekran.w; h = ekran.h; const enC = Math.min(devicePixelRatio || 1, kal.dpr, Math.sqrt((kal.mp ?? 99) * 1e6 / (w * h))) * (W.olc ?? 1); dpr = enC; ren.setPixelRatio(dpr); ren.setSize(w, h, false); if (kal.parla) { (par ??= new Parlama(ren)).boyut(w * dpr, h * dpr); } kam.aspect = w / h; kam.updateProjectionMatrix(); document.documentElement.style.setProperty('--k', kayit.ayar.olcek * clamp(h / 390, .82, 1.32)); }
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
  const o = W.oyuncu, p = girdi.onizle; onz.g.visible = onz.n.visible = !!p && !o.oldu; if (p && !o.oldu) { const c = p.iptal ? 0x888888 : p.sis ? 0xdfe6ee : 0xff8a2a, r = W.atTur ? p.sis ? ALEV_R : 1.1 : p.sis ? 3.4 : 4.2; const Y = atisYolu(o, p.x, p.z, W.atTur ? W.atTur[+!!p.sis] : p.sis), L = Y.L; onz.g.position.set(Y.x, 0, Y.z); onz.g.scale.set(r, 1, r); onz.a.material.color.set(c); onz.i.material.color.set(c); for (let i = 0; i < 18; i++) { const f = (i + .5) / 18 * (L.length - 1), j = f | 0, a = L[j], b = L[j + 1] || a; onz.O.position.set(lerp(a[0], b[0], f - j), Math.max(.05, lerp(a[1], b[1], f - j)), lerp(a[2], b[2], f - j)); onz.O.updateMatrix(); onz.n.setMatrixAt(i, onz.O.matrix); } onz.n.instanceMatrix.needsUpdate = true; }
  let k = 0; for (const b of W.bomba) { if (b.sis === 1 || b.sis === 3 || k >= 5) continue; const sise = b.sis === 2; const m = uyariH[k++], kal = sise ? b.t : b.fit - b.t; m.visible = true; m.position.set(b.y > .3 ? b.tx : b.x, .04, b.y > .3 ? b.tz : b.z); { const r = sise ? ALEV_R : 4.4; m.scale.set(r, 1, r); } m.material.opacity = .35 + .5 * Math.abs(Math.sin(kal * 9)); } for (; k < 5; k++) uyariH[k].visible = false;
  const ac = !FP.ac && kayit.ayar.lazer && !o.oldu && o.dol <= 0 && o.at <= 0 && !o.kos && (girdi.nisanVar || W.t - o.sonAtes < .5); lazer.visible = ac; const y = o.asker.lazer.getWorldPosition(lv); let l = 24; { const dx = Math.sin(o.nisan), dz = Math.cos(o.nisan), R = W.harita.f.isin(o.x, o.kay > 0 ? .75 : o.egik ? .82 : 1.32, o.z, dx, 0, dz, 24); if (R) l = R.t; let v = 0; for (const L of [W.dusman, W.hedef]) for (const d of L) { if (d.oldu || d.kapali) continue; const rx = d.x - o.x, rz = d.z - o.z, t = rx * dx + rz * dz; if (t > .3 && t < l && Math.abs(rx * dz - rz * dx) < .34) { l = t - .1; v = 1; } } W.nisanU = v ? l : Math.min(l, o.sl.sac ? 6 : o.sl.roket ? 10 : 9); const ex = o.x + dx * l, ez = o.z + dz * l; lazerN.visible = ac && l < 23.9; if (ac) { const L = uz(y.x, y.z, ex, ez); lazer.position.copy(y); lazer.rotation.y = Math.atan2(ex - y.x, ez - y.z); lazer.scale.z = Math.max(.1, L); lazerN.position.set(ex, y.y, ez); } }
} const lv = new T.Vector3();
// --- kamera
const K = { x: 0, z: 0, ox: 0, oz: 0, u: 17 }, ray = new T.Raycaster(), duz = new T.Plane(new T.Vector3(0, 1, 0), -1), nv = new T.Vector3(), n2 = new T.Vector2();
girdi.yerBul = (x, y) => { n2.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(n2, kam); return ray.ray.intersectPlane(duz, nv) ? { x: nv.x, z: nv.z } : null; };
/** görünüm değişince merceği uyarlar */
W.gorunumDegisti = () => { kam.near = FP.gozde ? .04 : FP.ac ? .1 : .5; kam.fov = FP.ac ? FP.fov ?? 62 : 36; kam.up.set(0, 1, 0); kam.updateProjectionMatrix(); const o = W.oyuncu; if (o) { K.ox = K.oz = 0; if (Math.hypot(K.x - o.x, K.z - o.z) > 6) { K.x = o.x; K.z = o.z; } if (!FP.ac) { FP.govde(o); if (FP.G) FP.G.visible = false; document.body.classList.remove('durbun'); } } if (W.harita?.gokM) W.harita.gokM.visible = FP.ac || durum !== 'oyun'; ses.D.yaw = undefined; };
W.gorunum = () => { if (durum !== 'oyun' || W.oyuncu?.arabada?.kendiGor) return; W.gorunumSec(GORUNUS[(GORUNUS.findIndex(g => g[0] === W.gorunumNo()) + 1) % GORUNUS.length][0]); };
W.gorunumNo = () => !FP.ac ? 0 : FP.omuz ? 2 : 1;
/** n: kayıttaki görünüş numarası (GORUNUS) */
W.gorunumSec = n => { kayit.ayar.fpp = n; kaydet(); if (W.oyuncu?.arabada?.kendiGor) { hud.bilgi('Araçtan inince geçerli olur'); return; } FP.sec(n > 0, n === 2); sifirla(); girdi.kilitle(); hud.bilgi(GORUNUS.find(g => g[0] === n)[1]); W.sonra(1.8, jiroTanit); };
W.kesme = () => { const o = W.oyuncu; K.x = o.x; K.z = o.z; K.ox = K.oz = 0; };
let poz = 1; // gözün içerideki karanlığa alışması
function kamera(dt) {
  let o = W.oyuncu; const as = w / h; ses.D.x = o.x; ses.D.z = o.z; const gk = W.harita.gokM; if (FP.ac) { FP.kamera(kam, dt); KES.uOyE.value.set(0, 0, .001); KES.uOyZ.value = 1e6; ses.D.yaw = FP.yaw; gk.position.copy(kam.position); const ic = W.harita.icinde(o.x, o.z) ? 1.9 : 1; poz = lerp(poz, ic, yumusa(2.4, dt)); ren.toneMappingExposure = W.harita.I.poz * poz; return; }
  if (poz !== 1) { poz = 1; ren.toneMappingExposure = W.harita.I.poz; }
  if (o.oldu && W.dost.length && W.t - o.oldu > 1.8) { const d = W.dost.find(d => !d.oldu && d.kimlik !== undefined) || W.dost.find(d => !d.oldu); if (d) o = d; } let ox = 0, oz = 0; if (!o.oldu) { if (!girdi.dokun) { ox = (girdi.fare.x / w - .5) * 5.4; oz = (girdi.fare.y / h - .5) * 5; } else if (girdi.nisanVar) { ox = Math.sin(o.nisan) * 3.4; oz = Math.cos(o.nisan) * 2.7; } else { ox = o.vx * .24; oz = o.vz * .2; } } if (girdi.onizle) { ox = (girdi.onizle.x - o.x) * .4; oz = (girdi.onizle.z - o.z) * .4; }
  if (W.kamOz) oz += W.kamOz; const s = yumusa(3.6, dt); K.ox = lerp(K.ox, ox, s); K.oz = lerp(K.oz, oz, s); const tk = yumusa(11, dt); K.x = lerp(K.x, o.x, tk); K.z = lerp(K.z, o.z, tk); const u = (as < 1 ? clamp(14 / as, 20, 28) : (girdi.dokun ? 18.8 : 20.4)) * (kayit.ayar.kam ?? 1); K.u = lerp(K.u, o.oldu ? u * .72 : u + (o.arabada ? 5.5 : o.kos || o.kay > 0 ? .9 : 0) - (o.sabit || 0) * 1.1, yumusa(2.6, dt)); W.sarsinti *= Math.exp(-dt * 7.5); const q = W.sarsinti * .38, sx = rnd(-q, q), sz = rnd(-q, q), pi = 58 * PI / 180, X = K.x + K.ox + sx, Z = K.z + K.oz + sz; kam.position.set(X, Math.sin(pi) * K.u, Z + Math.cos(pi) * K.u); kam.lookAt(X, .6, Z); kam.updateMatrixWorld(); const f = 1 / (2 * Math.tan(kam.fov * PI / 360));
  nv.set(o.x, 1, o.z).project(kam); KES.uOyE.value.set((nv.x * .5 + .5) * w * dpr, (nv.y * .5 + .5) * h * dpr, 2.5 / K.u * h * f * dpr); KES.uOyZ.value = o.z; W.gorR[0] = Math.min(15, K.u * .325 * as * .82); W.gorR[1] = K.u * .325 * 1.02;
}
// --- görev akışı
function sahneKur(ad, isik) {
  W.gorev?.kapat?.(); yerTemizle(); telsiz.sus(); W.sin = null; W.sorgu = 0; W.brifing?.(0); W.sessiz = 0; W.kor = 0; document.body.classList.remove('sinema'); $('#kart').classList.remove('var'); for (const d of [...W.dusman, ...W.dost]) d.sil(); W.dost = []; W.ag = null; W.ekYok = 0; ust = false; for (const m of W.gec) { m.removeFromParent(); } for (const b of W.bomba) b.m.removeFromParent(); W.oyuncu?.sil(); W.oyuncu = null; W.alan = null; W.hayatta = null; W.baris = W.kamOz = 0; W.atTur = W.atAd = W.araba = null; document.body.classList.remove('zom', 'kur', 'arabada', 'merkezde'); W.dusman = []; W.hedef = []; W.gec = []; W.esya = []; W.bomba = []; W.alev = []; W.bekle = []; W.efekt?.temizle(); W.harita?.sil(); menuA?.sil(); menuA = null; W.t = 0; W.sarsinti = 0; W.bitti = false; W.olumsuz = false; W.kusatma = 0; W.yavas = 0; W.patronVur = null; W.puan = 0; W.oyuncuOldu = () => W.sonra(2.4, () => son(false, 'Vuruldun')); W.kaybet = t => { if (!W.bitti) son(false, t); }; W.kazan = () => { if (!W.bitti) { W.bitti = true; hud.duyuru('GÖREV TAMAM'); W.sonra(1.4, () => son(true)); } };
  const H = W.harita = HARITA[ad](kal, isik); sahne.add(H.g); H.gokM = gokKur(H.isikAd, H.I, !kal.parla); H.g.add(H.gokM); H.cop.push({ dispose: H.gokM.sil }); H.cop.push(H.gokM.geometry, H.gokM.material); sahne.background = new T.Color(H.I.dis).multiplyScalar(.35); sahne.fog = H.sisK ? new T.Fog(...H.sisK) : null; ren.toneMappingExposure = H.I.poz; cevre(); W.efekt.N.m.uniforms.isik.value.set(H.isikAd === 'gece' || H.I.gece ? 0x8f98bd : H.isikAd === 'aksam' ? 0xffe9da : 0xffffff).multiplyScalar(H.isikAd === 'gece' || H.I.gece ? .75 : .95); lazer.visible = lazerN.visible = onz.g.visible = onz.n.visible = false; for (const m of uyariH) m.visible = false;
}
async function anaMenu() {
  durum = 'menu'; document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); $('#kirmizi').style.opacity = $('#karart').style.opacity = 0; hud.sifirla(); sahneKur('poligon'); FP.ac = false; document.body.classList.remove('fp', 'durbun'); W.gorunumDegisti(); W.gorev = {}; W.harita.guncel(1, SAHNE.x, SAHNE.z); menuA = new Asker(benim() || 'operator', sahne); menuA.kok.scale.setScalar(1.08); { const a = takim()[0]; menuA.silahTak(a, takili(a)); } menuA.ust.oyna(menuA.kisa ? 'tabDur' : 'tasi'); menuA.kok.position.set(SAHNE.x, 0, SAHNE.z); menuA.kalca = SAHNE.yon - .1; menuA.nisan = SAHNE.yon; menu.ana(E); KES.uOyE.value.z = .001; KES.uOyZ.value = 1e6;
}
let ust = false;
async function basla(i, secenek = {}) {
  const G0 = GOREV[i]; if (!secenek.ag && !acikMi(i)) return; /* arkadaşının odasında kilitli bölüm de oynanır */ if ((G0.ag || secenek.ag) && !ag.bagli) return; if (kalSec() !== kalAd) { kalAd = kalSec(); kal = W.kal = KAL[kalAd]; W.olc = 1; sinav = null; bos = 0; } tavan = 1; iyi = 0; menu.sec(i); ses.ac(); const { z: z_, ...sc } = secenek, g = { ...G0, ...sc, z_ }; tamEkran(); if (G0.yukle) { yuk(.3, G0.yukYazi || 'Orman yükleniyor'); $('#yukle').classList.remove('git'); durum = 'gecis'; menu.kapat(); try { const m = await G0.yukle(); g.S = sc.S || (g.ag ? G0.O : G0.S); await m.sesler(); await dokularHazir(); } catch (e) { console.error(e); $('#yukle').classList.add('git'); ag.kapat(); await anaMenu(); G0.hik ? menu.hikaye(E, 'Bölüm indirilemedi. İnterneti denetleyip yeniden dene.') : menu.zombi(E, 'Zombi bölümü indirilemedi. İnterneti denetleyip yeniden dene.'); return; } } durum = 'gecis'; menu.kapat(); $('#yukle').classList.remove('git'); yuk(.5, g.ad); await new Promise(r => setTimeout(r, 60)); if (benimKod() || ag.oy.some(o => o.kar)) await kiyafetYukle().catch(() => { }); hud.sifirla(); sahneKur(g.harita, g.isik); const n = W.harita.nokta.bas; const Z = W.Z = ZORLUK[g.z_] || zorluk(); W.zor = (g.zor ?? .8) * Z.hasar; W.canK = Z.can; W.hizK = Z.hiz; W.atesciEn = Z.atesci; W.bombaAra = Z.bomba; oyunBasi(); W.gorusK = W.harita.isikAd === 'gece' || W.harita.I.gece ? .74 : 1; W.oyuncu = new Oyuncu(n[0], n[1], takim()); K.x = n[0]; K.z = n[1]; K.ox = K.oz = 0; K.u = 22; W.yolHak = 9; sifirla(); W.gorev = {}; W.gorevAd = g; W.gorev = new g.S(g.sonsuz, g); FP.kur(); FP.ac = false; W.oldu = (d, o) => { const u = W.oyuncu; W.gorev.oldu?.(d, o); if (o.kim?.kukla || o.kim?.yoldas) { W.gorev.olen?.(d); sonrakiOlu(); return; } u.stat.oldurme++; kayit.toplam.oldurme++; const p = d.T.p + (o.kafa ? 50 : 0) + (u.kay > 0 ? 40 : 0); W.puan += p; vurdum(d, o, u); hud.bilgi(`${o.sessiz ? 'SESSİZCE' : o.araba ? 'EZİLDİ' : o.kafa ? 'KAFADAN' : o.patlama ? 'PATLAMA' : u.kay > 0 ? 'KAYARKEN' : 'ETKİSİZ'}  +${p}`, o.kafa || u.kay > 0); W.gorev.olen?.(d); W.don = o.kafa ? .07 : .045; sonrakiOlu(); };
  boyut(); W.kesme(); FP.sec(!!kayit.ayar.fpp, kayit.ayar.fpp === 2); kamera(.02); for (let k = 0; k < 3; k++) W.oyuncu.guncel(.02); await isit(); yuk(1); $('#yukle').classList.add('git'); $('#ui').classList.add('play'); document.body.classList.add('oynuyor'); durum = 'oyun'; W.gorunumDegisti(); son0 = performance.now(); if (!g.hik) hud.duyuru(g.ad, g.mod ? '' : g.yer); uyanik(); girdi.kilitle(); W.sonra(6, jiroTanit);
}
const sonrakiOlu = () => { const L = W.dusman.filter(d => d.oldu); if (L.length > (kal.dusuk ? 8 : 14)) { const e = L.sort((a, b) => (a.gorun === true) - (b.gorun === true) || a.oldu - b.oldu)[0]; e.sil(); W.dusman.splice(W.dusman.indexOf(e), 1); } }; W.oluTemizle = sonrakiOlu;
/** arkadaşla oyun bitti: sıralama ev sahibinden gelir */
W.agBitti = neden => { if (durum !== 'oyun') return; const r = W.gorev.sonuc(); son(r.kazandi, neden, r); };
function son(kazandi, neden, cev) {
  if (durum !== 'oyun') return; durum = 'son'; ust = false; ag.oyunda = false; document.exitPointerLock?.(); document.body.classList.remove('durbun'); W.bitti = true; sifirla(); document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); const g = W.gorevAd, s = W.oyuncu.stat, sn = W.gorev.t || 0, is = s.atis ? Math.min(100, Math.round(s.isabet / s.atis * 100)) : 0, dk = `${sn / 60 | 0}:${String(sn % 60 | 0).padStart(2, '0')}`; let y = 0, not = neden || ''; if (kazandi && (!g.ag || g.hik || g.zom)) { y = W.gorev.yildiz?.() ?? 1 + (sn <= g.z) + (s.hasar < 160); const e = kayit.gorev[g.id] || 0; kayit.gorev[g.id] = Math.max(e, y); not = W.gorev.yildizYazi?.() ?? `İkinci yıldız: ${g.z / 60 | 0}:${String(g.z % 60).padStart(2, '0')} altında bitir. Üçüncü yıldız: 160 hasardan az al.`; } if (g.sonsuz) { const d = W.gorev.dalga, a = g.ag ? 'dalgaAg' : 'dalga', r = kayit.rekor[a] || 0; if (d > r) { kayit.rekor[a] = d; not = 'Yeni rekor'; } } const zs = W.gorev.bit?.(kazandi, y); W.puan += kazandi ? 500 * y : 0; const rk = kayit.rekor[g.id] || 0; if (W.puan > rk) kayit.rekor[g.id] = W.puan; const il = oyunSonu({ puan: g.id === 'duello' ? s.oldurme * 100 + (kazandi ? 400 : 0) : W.puan, kazandi, gorev: !g.ag || !!g.hik || !!g.zom, hasar: s.hasar, carpan: g.id === 'poligon' ? .3 : g.id === 'duello' ? 1 : W.Z.xp }); kaydet(); menu.son(E, { il, kazandi, yildiz: y, ag: !!g.ag, bagli: ag.bagli, baslik: cev ? cev.baslik : kazandi ? 'Görev tamam' : g.sonsuz ? `Dalga ${W.gorev.dalga}` : 'Görev başarısız', not, satir: [...(cev?.satir || []), ...(zs || []), ['Süre', dk], ['Etkisiz hale getirilen', s.oldurme], ['İsabet', '%' + is], ['Kafadan vuruş', s.kafa], ['Puan', W.puan + (W.puan > rk && rk ? ' (rekor)' : '')]] });
}
function dur() { if (durum === 'oyun' && W.ag) { if (ust) { E.devam(); return; } ust = true; sifirla(); document.exitPointerLock?.(); document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); menu.dur(E, 1); } else if (durum === 'oyun') { document.exitPointerLock?.(); durum = 'dur'; sifirla(); document.body.classList.remove('oynuyor'); $('#ui').classList.remove('play'); menu.dur(E); ses.uyu(true); } else if (durum === 'dur') E.devam(); }
const E = W.E = { basla, oda: () => { ses.uyu(false); anaMenu().then(() => menu.online(E)); }, zombi: () => { ses.uyu(false); anaMenu().then(() => menu.zombi(E)); }, silah: ad => { if (menuA) { menuA.silahTak(ad, takili(ad)); menuA.ust.oyna(menuA.kisa ? 'tabDur' : 'tasi'); } }, yeni: () => { ses.uyu(false); basla(menu.secili); }, devam: () => { ses.uyu(false); menu.kapat(); ust = false; durum = 'oyun'; girdi.kilitle(); son0 = performance.now(); document.body.classList.add('oynuyor'); $('#ui').classList.add('play'); }, cik: () => { ses.uyu(false); ag.kapat(); anaMenu(); }, kur: null, menude: () => durum === 'menu', /** menüdeki askeri seçili karaktere çevirir */ giydir: () => menuA?.giy(benim()) };
girdi.dur = dur; girdi.acik = () => durum === 'oyun' && !ust;
let kilit; const uyanik = async () => { try { if (!kilit || kilit.released) kilit = await navigator.wakeLock?.request('screen'); } catch { } };
const tamEkran = () => { if (girdi.dokun && !document.fullscreenElement && !matchMedia('(display-mode:fullscreen)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); };
W.ayarla = k => { if (k === 'q') { kalAd = kalSec(); kal = W.kal = KAL[kalAd]; W.olc = 1; W.efekt.dusuk = kal.dusuk; if (W.harita) { const s = W.harita.gun.shadow; s.mapSize.set(kal.golge, kal.golge); s.map?.dispose(); s.map = null; W.harita.kal = kal; } cevre(); } boyut(); $('#olcum').hidden = !kayit.ayar.olc; };
$('#dusac').addEventListener('click', () => W.gorev?.ac?.()); addEventListener('geri', () => { if (durum === 'oyun') dur(); else if (durum === 'dur') E.devam(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (durum === 'oyun' && !W.ag) dur(); ses.uyu(true); } else { boyut(); if (durum !== 'dur') ses.uyu(false); if (durum === 'oyun') uyanik(); } });
// --- döngü
const fr = new T.Frustum(), pm = new T.Matrix4(), kure = new T.Sphere(new T.Vector3(), 1.6); const ev = new T.Vector3(); let son0 = 0, ort = 16, olT = 0, kareS = 0;
/** ara sahnede oyuncu durur, tuşlar işlemez */
const sinGirdi = () => Object.assign(girdi, { mx: 0, mz: 0, nisan: W.oyuncu.nisan, nisanVar: false, ates: false, yeniAtes: false, sabit: false, kos: false, kay: false, egil: false, doldur: false, degis: false, sec: undefined, bomba: null, onizle: null, etkilesim: false, al: false, sargi: false });
W.girdiSifir = sifirla;
export function adim(dt) {
  oku(); if (W.sin) sinGirdi(); W.zaman(dt); W.yolHak = 2; const o = W.oyuncu; o.guncel(dt); if (uz(o.x, o.z, o.yx ?? 99, o.yz ?? 99) > 1.6) { o.yx = o.x; o.yz = o.z; o.yerT = W.t; }
  if (W.sin) sinemaKare(kam, dt); else kamera(dt); pm.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert()); fr.setFromProjectionMatrix(pm); for (const d of [...W.dusman]) { kure.center.set(d.x, .9, d.z); d.gorun = fr.intersectsSphere(kure); d.asker.kok.visible = d.gorun; if (d.gorun) { const g = W.harita.gun.target.position, a = d.asker; a.mesh.castShadow = Math.abs(d.x - g.x) < 23 && Math.abs(d.z - g.z) < 21; if (a.silah && mobil) a.silah.castShadow = uz(d.x, d.z, o.x, o.z) < 16; } ev.set(d.x, 1, d.z).applyMatrix4(pm); d.ekranda = d.gorun && Math.abs(ev.x) < .94 && Math.abs(ev.y) < .9; d.guncel(dt); } for (const d of [...W.dost]) d.guncel(dt); for (const t of W.hedef) t.guncel(dt); for (let i = W.esya.length; i--;) if (W.esya[i].guncel(dt)) W.esya.splice(i, 1); bombaGuncel(dt); alevGuncel(dt); if (durum !== 'oyun') return; telsiz.guncel(dt); if (!W.bitti && !W.sin) W.gorev.guncel(dt); if (!W.ekYok && !W.sin) yerSilahGuncel(dt); if (!W.sin) { const u = FP.ac ? 9 : 0; W.harita.guncel(dt, o.x, o.z, FP.ac, o.x + Math.sin(FP.yaw) * u, o.z + Math.cos(FP.yaw) * u); } yardimGuncel(); W.efekt.dipGolge([o, ...W.dusman, ...W.dost]); W.efekt.guncel(dt, kam); hud.guncel(dt, kam, w, h);
}
/** Yavaşsa çözünürlüğü tek adımda gereken yere indirir. İndirmek kareyi hızlandırmıyorsa (düşük güç kipi, işlemci sınırı) görüntüyü boşuna bozmaz, geri alır.
 *  sinav: indirmeden önceki süre ve çözünürlük; bos: çözünürlüğün etkilemediği kare süresi (50 ms üstünde ölçüm kırpıldığından karar verilmez); iyi: yükseltmeden önceki sağlam değer */
let tavan = 1, sinav = null, bos = 0, iyi = 0; const olcKoy = s => { W.olc = s; kareS = 0; boyut(); };
function olcek(ms) {
  ort = lerp(ort, Math.min(ms, 60), .06); if (kayit.ayar.q !== 'oto' || durum !== 'oyun') return; if (++kareS < 45) return; const hedef = kayit.ayar.fps === 30 ? 33.4 : 16.7, s = W.olc ?? 1;
  if (ort > hedef * 1.2) {
    if (bos && ort < bos * 1.25) return;
    if (iyi && s > iyi) { tavan = iyi; olcKoy(iyi); iyi = 0; return; }
    if (s > .6) { sinav ??= { ort, s }; tavan = s - .06; olcKoy(clamp(s * Math.sqrt(hedef / ort), .6, s - .1)); return; }
    if (sinav && sinav.ort < 50 && ort > sinav.ort * .92) { bos = ort; olcKoy(sinav.s); tavan = sinav.s; sinav = null; return; }
    if (ort > 30 && kayit.ayar.fps !== 30) { if (!kal.dusuk) zayif = true; if (kal.golge > 1024) { kal = W.kal = { ...kal, golge: 1024 }; const g = W.harita.gun.shadow; g.mapSize.set(1024, 1024); g.map?.dispose(); g.map = null; W.harita.kal = kal; } }
  } else if (ort < hedef * 1.06 && kareS > 600) { bos = 0; sinav = null; if (s + .05 <= tavan) { iyi = s; olcKoy(s + .06); } }
}
/** Telefonda menü kayarken arkadaki sahne çizilmez, parmağı bekletmesin; menü dururken saniyede 30 kare yeter, telefon boşuna ısınmasın.
 *  Karakter ekranında askeri parmakla döndürürken tam hız */
let kayar = 0; const kaydi = sure => { kayar = Math.max(kayar, performance.now() + sure); }; if (mobil) { addEventListener('pointerdown', e => { if (e.target.closest?.('.panel') && !e.target.closest('.kdon')) kaydi(300); }, true); addEventListener('pointerup', () => { kayar = 0; }, true); document.addEventListener('scroll', () => kaydi(160), { capture: true, passive: true }); }
const sakin = () => mobil && durum === 'menu' && !(menu.cizili === 'karakter' && (menu.kd.x !== undefined || Math.abs(menu.kd.hiz) > .05));
function kare(t) {
  requestAnimationFrame(kare); if (W.elle) return; const ms = t - son0; if ((kayit.ayar.fps === 30 || sakin()) && ms < 31) return; if (ms < 10) return; /* 120 Hz ekranda boşuna iki kat çizme; 90 Hz ekranda (11,1 ms) kare atlama */ son0 = t; const dt0 = Math.min(.05, ms / 1000), kaydir = performance.now() < kayar && (durum === 'menu' || ust); if (kaydir && durum === 'menu') return;
  if (durum === 'oyun') { olcek(ms); let dt = dt0; if (W.don > 0) { W.don -= dt0; dt *= .12; } if (W.yavas > 0) { W.yavas -= dt0; dt *= .3; } try { adim(dt); } catch (e) { console.error(e); } if (!kaydir) { golgeSira(); ciz(); ren.shadowMap.autoUpdate = true; } if (kayit.ayar.olc && t - olT > 400) { olT = t; $('#olcum').textContent = `${(1000 / ort).toFixed(0)} kare/sn  ${ren.info.render.calls} çizim  ${(ren.info.render.triangles / 1000).toFixed(0)}k üçgen  ×${dpr.toFixed(2)}`; } }
  else if (durum === 'menu') { if (mobil && W.harita.gun.shadow.map) ren.shadowMap.autoUpdate = (golgeS ^= 1) === 1; menuKare(dt0, t); ren.shadowMap.autoUpdate = true; } else if (durum === 'giris') girisKare(dt0);
}
const mP = new T.Vector3(), mB = new T.Vector3(); let mT = 0, mKol = [];
function menuKare(dt) {
  mT += dt; W.zaman(dt); if (menu.cizili === 'karakter') { karakterKare(dt); return; } if (menuA.silah) menuA.silah.visible = true; menuA.ik = 1; menuA.hareket(0, 0, SAHNE.yon - .35 + Math.sin(mT * .4) * .14, { dt }); menuA.guncel(dt); W.efekt.guncel(dt, kam); W.harita.guncel(dt, SAHNE.x, SAHNE.z); menuKam(mT, w / h < 1.2, mP, mB, kam); kam.position.copy(mP); kam.lookAt(mB); kam.updateMatrixWorld(); W.harita.gokM.position.copy(kam.position); W.efekt.dipGolge([SAHNE]); ciz();
  const k = navigator.getGamepads?.()?.find?.(p => p?.connected); if (k) { const B = k.buttons.map(b => b.pressed), y = i => B[i] && !mKol[i]; if (y(13) || y(15)) menu.odak(1); if (y(12) || y(14)) menu.odak(-1); if (y(0)) menu.odak(0); if (y(1)) menu.ana(E); mKol = B; }
}
/** karakter ekranı: asker sağda, kameraya döner; yüz yuvalarında kamera başa yaklaşır */
const kP = new T.Vector3(), kB = new T.Vector3(), kY = new T.Vector3(); let kyak = 0;
function karakterKare(dt) {
  const { x, z } = SAHNE, V = menu.kd, dar = w / h < 1.2; kyak = lerp(kyak, V.yakin, yumusa(6, dt)); V.don += V.hiz * dt; V.hiz *= Math.exp(-dt * 4);
  if (menuA.silah) menuA.silah.visible = false; menuA.ik = 0; menuA.ust.oyna('nobet', { gecis: .3 }); menuA.nisan = menuA.kalca = V.don; menuA.hareket(0, 0, V.don, { dt }); menuA.kalca = V.don; menuA.guncel(dt); W.efekt.guncel(dt, kam); W.harita.guncel(dt, x, z);
  const u = lerp(dar ? 5.4 : 3.75, 1.25, kyak), y = lerp(dar ? .55 : .98, dar ? 1.6 : 1.7, kyak); kP.set(x + Math.sin(.5) * u, y + .12, z + Math.cos(.5) * u); kY.set(Math.cos(.5), 0, -Math.sin(.5)); const yan = dar ? 0 : u * Math.tan(kam.fov * PI / 360) * w / h * .5; kP.addScaledVector(kY, -yan); kB.set(x, y, z).addScaledVector(kY, -yan);
  kam.position.copy(kP); kam.lookAt(kB); kam.updateMatrixWorld(); W.harita.gokM.position.copy(kam.position); W.efekt.dipGolge([SAHNE]); const { uzak, en } = LOD; LOD.uzak = false; LOD.en = 1e9; ciz(); LOD.uzak = uzak; LOD.en = en; /* yakından bakılıyor: telefonda da tam model */
}
// --- açılış sahnesi
let giris; function girisKare(dt) { W.zaman(dt); menuA.hareket(0, 0, SAHNE.yon, { dt }); menuA.guncel(dt); W.efekt.guncel(dt, kam); W.harita.guncel(dt, SAHNE.x, SAHNE.z); const bit = giris.kare(dt, kam, w / h < 1.2); W.harita.gokM.position.copy(kam.position); W.efekt.dipGolge([SAHNE]); ciz(); if (bit) girisBitir(); }
function girisBitir() { if (durum !== 'giris') return; mT = giris.mT || 0; giris.bitir(); giris = null; durum = 'menu'; document.body.classList.remove('giris'); kam.fov = 36; kam.updateProjectionMatrix(); menuAc(); }
const davet = kodTemiz(/[?&]oda=([^&]+)/.exec(location.search)?.[1]); function menuAc() { swKur(); if (davet) menu.online(E, 'Oda kodu hazır, Katıl’a bas.', davet); else menu.ana(E); }
/** dokunuşun ardından gelen tıklama, o an açılan menünün düğmesine düşmesin */
const tikYut = () => { const f = e => { e.stopPropagation(); e.preventDefault(); bit(); }, bit = () => removeEventListener('click', f, true); addEventListener('click', f, true); setTimeout(bit, 500); };
/** ses için ilk dokunuşu bekler, sonra girişi oynatır. Beklerken arkadaki sahne çizilmez, dokunuş hemen işlensin */
function kapiBekle() {
  const Y = $('#yukle'); Y.classList.add('bekle'); $('#yukle span').textContent = girdi.dokun ? 'Başlamak için dokun' : 'Başlamak için tıkla ya da bir tuşa bas'; menu.kapat(); durum = 'kapi';
  const tus = e => { if (e.type !== 'keydown') tikYut(); else if (e.code === 'Enter' || e.code === 'Space') e.preventDefault(); };
  const git = e => {
    if (e.type === 'keydown' && e.code === 'Tab') return; removeEventListener('pointerup', git); removeEventListener('keydown', git); tus(e); Y.classList.add('git'); Y.classList.remove('bekle'); durum = 'menu'; tamEkran(); ses.ac();
    if (!kayit.ayar.giris || davet || matchMedia('(prefers-reduced-motion:reduce)').matches) { menuAc(); return; }
    menuA.silahTak('karabina'); menuA.ust.oyna('atesDur', { gecis: 0 }); menuA.kalca = menuA.nisan = SAHNE.yon; giris = new Giris(menuA, ren, W.harita.I.poz); durum = 'giris'; document.body.classList.add('giris');
    // ilk 0,7 saniyede yalnızca Geç düğmesi atlar: çift dokunuş girişi kapatmasın
    const t0 = performance.now(), gec = e => { if (durum === 'giris') { if (e.repeat || performance.now() - t0 < 700 && e.target?.id !== 'gatla') return; tus(e); girisBitir(); } removeEventListener('pointerdown', gec); removeEventListener('keydown', gec); }; addEventListener('pointerdown', gec); addEventListener('keydown', gec);
  }; addEventListener('pointerup', git); addEventListener('keydown', git);
}
(async () => {
  try {
    yuk(.1); ren = new T.WebGLRenderer({ canvas: $('#tuval'), antialias: kalAd === 'orta', powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.debug.checkShaderErrors = /[?&]test/.test(location.search); tonKur(ren); sahne = W.sahne = new T.Scene(); kam = W.kam = new T.PerspectiveCamera(36, 1, .5, 160); boyut(); addEventListener('resize', boyut); window.visualViewport?.addEventListener('resize', boyut); addEventListener('orientationchange', () => { boyut(); setTimeout(boyut, 250); setTimeout(boyut, 700); }); $('#tuval').addEventListener('webglcontextlost', e => { e.preventDefault(); if (durum === 'oyun') dur(); });
    await Promise.all(['700 20px "Barlow Condensed"', '500 20px "Barlow Condensed"', '900 40px "Big Shoulders Stencil"'].map(f => document.fonts.load(f, 'AŞıİ'))); yuk(.4, 'Modeller'); const sesH = ses.hazirla(); await new Promise(r => setTimeout(r, 20)); W.efekt = new Efekt(sahne, kal.dusuk); alevKur(sahne); yardimcilar(); girisHazirla(); kur(); jiroKur(); $('#olcum').hidden = !kayit.ayar.olc; const i = GOREV.findIndex((g, i) => !g.hik && acikMi(i) && !kayit.gorev[g.id]); menu.sec(i < 0 ? 0 : i); LOD.uzak = !!kal.dusuk; if (benimKod()) await kiyafetYukle().catch(() => { }); await anaMenu(); yuk(.7, 'Dokular'); await dokularHazir(); await isit(); await Promise.race([sesH, new Promise(r => setTimeout(r, 4000))]); yuk(1); requestAnimationFrame(kare); setTimeout(() => { if (/[?&]test/.test(location.search) && !/[?&]giris/.test(location.search)) $('#yukle').classList.add('git'); else kapiBekle(); W.hazir = true; }, 120);
    if (/[?&]test/.test(location.search)) window.__o = { W, girdi, adim, ren, kam, K, kayit, son, basla, get durum() { return durum; }, ciz, menuKare, FP, ag, menu, E, get giris() { return giris; }, girisKare };
  } catch (e) { console.error(e); $('#yukle span').textContent = 'Açılamadı: ' + e.message; }
})();
/** Çevrimdışı kopya. Menü açılınca başlar, açılışla yarışmasın. Yeni sürüm inince sayfa yenilenmez: sw.js dosyaları zaten önce sunucudan alır, açık sayfa günceldir; yenileme girişi baştan oynatıyordu */
let swOldu; const swKur = () => { if (swOldu || !('serviceWorker' in navigator) || location.protocol !== 'https:' || window.top !== window) return; swOldu = 1; setTimeout(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { }), 1500); };
