// "Kar Körlüğü" yükleyicisi: haritaları, araçları ve bölüm sınıflarını tanıtır. İlk girişte iner.
import { takim as kilikTakim } from './kilik.js';
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, uz, rnd, kayit } from '../cekirdek.js';
import { ses } from '../ses.js';
import { ag } from '../ag.js';
import { SAVAS as MODEL_S } from '../veri/savasesya.js';
import { MODEL } from '../veri/esyalar.js';
import { esyaEkle } from '../modeller.js';
import { Hikaye, OrtakHikaye } from '../hikaye.js';
import { Yoldas } from '../yoldas.js';
import { telsiz } from '../sinema.js';
import { patlat } from '../silah.js';
import { donguSus } from '../zombi/hayat.js';
import { zombiHazirla } from '../zombi/zombi.js';
import { SAVAS } from './bolum.js';
import { HARITALAR } from './harita.js';
import { SV } from './sv.js';
import { Cip, Kasa, Pikap, Zirhli, Makineli, Barikat, Ucak, Rota, parca } from './arac.js';
import './brifing.js';

// --- sahnedeki araçların defteri; adları iki tarafta aynıdır, ev sahibinin durumu bu adlarla gider
const L = new Map(), yol = { s1: [[-60, -5], [-40, -4.2], [-20, -2.2], [-8, 0], [1.5, .4]] };
const bul = id => L.get(id), kaldir = id => { L.get(id)?.sil(); L.delete(id); };
Object.assign(SV, {
  L, sur: 0, bul, koy(o) { L.set(o.no, o); return o; },
  /** adıyla araç kurar; misafirde ev sahibinin andığı ama henüz kurulmamış olan da böyle gelir */
  yap(id) { if (L.has(id)) return L.get(id); const y = YAP[SV.h?.B.id]?.[id]; if (!y) return null; const o = y(SV.h); return o && SV.koy(o); },
  temizle() { const c = SV.binek; if (c) c.indir(0); SV.binek = null; SV.sur = 0; SV.dusen = null; for (const id of [...L.keys()]) kaldir(id); for (const m of SV.ek || []) m.removeFromParent(); SV.ek = []; donguSus(); const K = W.harita?.kopru?.[1]; if (K) { K.position.set(128, 0, 0); K.rotation.set(0, 0, 0); } },
  atisYolla(o, m) { if (W.ag && !o.uzak) ag.yolla({ t: 'svA', id: o.no, ...m }); },
  vurYolla(o, h, v) { ag.yolla({ t: 'svv', he: 0, id: o.no, h: Math.round(h), p: v.patlama ? 1 : 0, kafa: v.kafa ? 1 : 0, dx: v.dx, dz: v.dz, y: v.y }); },
  /** binek yok oldu: kontrol noktasına dönülür */
  aracGitti(c) { const h = W.gorev; if (c !== SV.binek || !h?.yonet || h.bt) return; h.hazir = 0; h.olum++; telsiz.sus(); W.hud.soldur(1); h.sonra(1.9, () => h.geri(c.ad === 'CİP' ? 'Cip patladı' : 'Kamyon patladı')); }
});
const V = id => ({ can: 95, uz: 40, h: 10, ...id });
/** araçların kuruluş yerleri, bölüm bölüm */
const YAP = {
  s1: { c: h => new Cip('c', ...W.harita.nokta.cip), p1: () => new Pikap('p1', new Rota(yol.s1), { hiz: 10 }) },
  s2: { c: h => new Cip('c', ...W.harita.nokta.cip), ...Object.fromEntries([0, 1, 2, 3].map(i => ['b' + i, () => new Barikat('b' + i, ...W.harita.nokta.engel[i])])), p2: h => arkadan('p2', -1.7, 12, 26), p3: h => arkadan('p3', 1.9, 17, 34) },
  s3: { y1: () => mevzi('y1', 27, 3, -PI / 2 + .1, { koni: 1.05, uz: 50, h: 9 }), z1: () => new Zirhli('z1', [[-26, 6.5], [-14, 7.2], [-8, 9.4], [2, 7.4], [10, 5.6], [20, 6.6], [27, 7], [36, 6], [44, 5.2]], { s: 1, dur: [31, 47, 36, 58, 42] }) },
  s5: { k: () => new Kasa('k', W.harita.nokta.kamyon), m1: () => mevzi('m1', -104, 35, PI), m2: () => mevzi('m2', -30, 32, PI), m3: () => mevzi('m3', 28, 13.4, 0, { can: 80 }), p4: () => arkadan('p4', 3.1, 13, 30), p5: () => arkadan('p5', -2.6, 19, 40), u: () => new Ucak('u', ...W.harita.nokta.ucak), z2: () => new Zirhli('z2', [[144, -16], [130, -13], [118, -11.5], [108, -12.5], [97, -12.5], [84, -12.4], [70, -12]], { s: 2, dur: [30, 45, 22, 56] }) }
};
/** baktığı yöne göre üç ayağın arkasında durur */
const mevzi = (no, x, z, a, o = {}) => new Makineli(no, V({ x: x - Math.sin(a) * .62, z: z - Math.cos(a) * .62, a, koni: 1.35, ...o }));
/** önümüzdeki aracı kovalayan kamyonet; araçla aynı yolu izler */
function arkadan(no, yan, ara, geri) { const c = SV.binek || bul('c') || bul('k'), R = c?.R || (SV.yolR ??= {})[SV.h.B.id] || (SV.yolR[SV.h.B.id] = new Rota(W.harita.B.yol)); return new Pikap(no, R, { s: Math.max(1, R.bul(c.x, c.z) - geri), yan, ara, kov: c, hiz: 14 }); }

// --- binme düzeni: oyuncular oda sırasına göre, sonra yol arkadaşları
const oyuncular = h => W.ag ? ag.oy.map(o => o.id === ag.ben ? W.oyuncu : h.K?.get(o.id)).filter(Boolean) : [W.oyuncu];
function bindir(h, c) {
  const P = oyuncular(h).filter(k => !k.oldu), Y = [h.D, h.V, h.Y].filter(Boolean); SV.binek = c; let sira;
  if (c.tur === 'kamyon') { const bos = [3, 4, 5]; sira = P.map((k, i) => [k, i ? bos[i - 1] : 0]); if (h.D) sira.push([h.D, 1]); if (h.Y) sira.push([h.Y, 2]); }
  else { sira = P.map((k, i) => [k, i]); let n = P.length; if (h.V && n < 4) { /* doktor hep arkada oturur */ const y = n > 2 ? n : 2; sira.push([h.V, y]); for (const k of [h.D, h.Y]) if (k) { while (n === y) n++; sira.push([k, n < 4 ? n++ : -1]); } } else for (const k of Y) sira.push([k, n < 4 ? n++ : -1]); }
  for (const k of [...c.L]) if (!sira.some(s => s[0] === k)) c.L.delete(k); for (const [k, r] of sira) c.bindir(k, r);
}
const yerlestir = (c, [x, z, a]) => { c.engel(0); c.x = x; c.z = z; c.a = c.ka = c.camA = a; c.v = 0; c.h_ = null; c.koy(); };
/** araçtan inilir, araç olduğu yerde engel olarak kalır */
const in_ = () => { const c = SV.binek; if (!c) return; SV.sur = 0; c.v = 0; c.sessiz = 1; c.motor?.duzey(0); c.indir(); if (!c.batik) c.engel(1); SV.binek = null; for (const k of [W.oyuncu, ...W.dost]) [k.x, k.z] = W.harita.f.it(k.x, k.z, .35); };
const surus = { kur(h) { SV.sur = 1; }, guncel(h) { if (SV.binek) bindir(h, SV.binek); }, son() { } };

// --- adımların araçlı işleri
const BINEK = { cipKac: 'c', gecit: 'c', takip: 'c', kamyon: 'k' };
Object.assign(SV, {
  pikapGel: { guncel(h) { if (h.yonet && !bul('p1') && h.at >= 13) SV.yap('p1'); }, kosul: () => bul('p1')?.N.oldu || bul('p1')?.batik },
  cipDur: {},
  cipKac: { ...surus, kur() { SV.sur = 1; ses.cal('mars', .8); } },
  gecit: { ...surus, kur() { SV.sur = 1; ses.cal('mars', .8); } },
  takip: { ...surus, guncel(h) { surus.guncel(h); if (!h.yonet) return; if (h.at > .6) SV.yap('p2'); if (h.at > 4.5) SV.yap('p3'); } },
  kopruTut: { kur(h) { const Y = h.Y; if (!Y) return; this.i = 0; Y.git(115.4, 2); Y.calis = 1; }, guncel(h) { const Y = h.Y, n = h.at / 13 | 0; if (Y && h.yonet && n !== this.i) { this.i = n; Y.git(115.4 + n * 5.2, n % 2 ? -2 : 2); } }, son(h) { if (h.Y) { h.Y.git(); h.Y.calis = 0; } } },
  kopruKos: { kur() { } },
  yuva: { kur() { const y = SV.yap('y1'); y.bekle = 0; }, acik: () => { const y = bul('y1'); return !!y && !y.oldu; } },
  zirhli: { hazirla() { const z = SV.yap('z1'); if (z) z.sahne = 1; }, kur() { const z = SV.yap('z1'); z.sahne = 0; }, bitti: () => !!bul('z1')?.batik },
  su: { guncel(h, dt) { h.yap.forEach((k, i) => { if (!k.ok) return; for (let j = 0; j < 2; j++) W.efekt.N.at(k.x + rnd(-1.6, 1.6), rnd(-1.4, -.4), -7.4, rnd(-.6, .6), rnd(-1, .4), rnd(2.5, 5), { o: rnd(.9, 1.5), s0: .5, s1: 2.2, k: Math.random() * 3 | 0, c: [.78, .86, .94], a: .5, g: 7, d: .4 }); }); if ((this.t = (this.t || 0) - dt) < 0) { this.t = rnd(2.5, 5); W.sars(.35 + h.at / 160); } } },
  kamyon: { ...surus, kur() { SV.sur = 1; ses.cal('mars', .8); }, guncel(h) { surus.guncel(h); if (!h.yonet) return; if (h.at > 14.5) SV.yap('p4'); if (h.at > 17) SV.yap('p5'); }, vardi: () => bul('k')?.vardi },
  ucakDur: { kur() { const u = SV.yap('u'); u.calis = 1; } },
  rezan: { kur(h) { const u = SV.yap('u'); u.calis = 1; SV.yap('z2'); }, bitti: () => !!bul('z2')?.batik, yeri() { const z = bul('z2'); return z ? W.harita.f.it(...z.yerel(2.7, .6), .4).slice(0, 2) : [104, -8]; } },
  ucakKalk: { cek1: { a: [66, 2.6, -13], a2: [44, 3.6, -12.4], b: [88, 3, -23], fov: 46, sars: 1.2, izle: () => { const u = bul('u'); return u ? [u.x, u.y + 3.2, u.z] : [60, 4, -24]; } }, hazirla() { const u = SV.yap('u'); u.calis = 1; if (u.e) { W.harita.f.cikar(u.e); u.e = null; } Object.assign(u, { x: 112, z: -24, y: 0, a: -PI / 2, v: 0, kalk: 0, bur: 0, devir: 18 }); }, basla() { const u = bul('u'); u.basla(); } },
  /** son görüntü: on üçüncü sandık, üstünde ilk hikâyedeki aygıtın adı */
  sagir() {
    const G = new T.Group(), s = parca('sSandik'), k = document.createElement('canvas'); k.width = 256; k.height = 112; const c = k.getContext('2d'); c.fillStyle = '#c4baa0'; c.fillRect(0, 0, 256, 112); c.strokeStyle = '#3a352c'; c.lineWidth = 5; c.strokeRect(8, 8, 240, 96); c.fillStyle = '#2b2721'; c.textAlign = 'center'; c.font = '900 62px "Big Shoulders Stencil", sans-serif'; c.fillText('SAĞIR', 128, 70); c.font = '700 19px "Barlow Condensed", sans-serif'; c.fillText('MERİDYEN PLAZA, KAT 14', 128, 94);
    const d = new T.CanvasTexture(k); d.colorSpace = T.SRGBColorSpace; d.anisotropy = 4; const e = new T.Mesh(new T.PlaneGeometry(.5, .22), new T.MeshStandardMaterial({ map: d, roughness: .9 })); e.position.set(0, .36, .368); G.add(s, e); G.scale.setScalar(1.6); G.position.set(102, 0, 24.9); G.rotation.y = PI; W.sahne.add(G); W.gec.push(G); SV.ek.push(G);
  },
  can() { for (let i = 0; i < 4; i++) W.sonra(i * 1.5, () => ses.yer('can', -2, -14, 1.1, { yakin: 26, uzak: 140 })); },
  cip: () => bul('c'),
  /** bölüm sonu sahnesi için cipi ve içindekileri yerleştirir */
  cipYerlestir(h, x, z, a) { const c = SV.yap('c'); SV.sur = 0; if (uz(c.x, c.z, x, z) > 6) yerlestir(c, [x, z, a]); c.sessiz = 0; bindir(h, c); },
  /** ayaklar sırayla patlar, orta parça uçuruma düşer */
  kopruPatlat(h) {
    const K = W.harita.kopru?.[1]; if (!K || SV.dusen) return; for (const [i, x] of [124, 132, 121, 135, 128].entries()) W.sonra(.9 + i * .28, () => { W.efekt.patlama(x, i % 2 ? 2 : -2, 1.5, -.6); ses.yer('patlama' + (i % 2), x, 0, 1.1, { yakin: 22, uzak: 140 }); W.sars(.7); if (i === 2) SV.dusen = { K, vy: 0, w: 0 }; if (!W.sin && uz(W.oyuncu.x, W.oyuncu.z, x, 0) < 7) patlat(x, 0, 1.2, 160, null); });
    for (const d of W.dusman) if (!d.oldu && d.x > 111 && d.x < 145) W.sonra(1.4, () => d.oldu || d.vur(999, { dx: rnd(-1, 1), dz: rnd(-1, 1), x: d.x, y: 1, z: d.z, patlama: 1, guc: 1 }));
  },
  once(c, x, z) { for (const o of L.values()) if (o instanceof Barikat) o.bak(c); },
  /** haritayla birlikte, ara sahne sürerken de çalışır */
  kare(dt) {
    for (const o of L.values()) o.kare(dt); const d = SV.dusen; if (d) { d.vy -= 11 * dt; d.w += dt * .3; d.K.position.y += d.vy * dt; d.K.rotation.z += d.w * dt; d.K.rotation.x += d.w * dt * .4; if (d.K.position.y < -34) d.vy = 0; if (Math.random() < dt * 30 && d.K.position.y > -14) W.efekt.N.at(128 + rnd(-6, 6), d.K.position.y, rnd(-4, 4), 0, 1, 0, { o: 2, s0: .8, s1: 3, k: Math.random() * 3 | 0, c: [.6, .6, .62], a: .5, d: 1 }); }
  }
});
/** adım i'nin sahnesinde hazır duranlar */
function sahneKur(h, i) {
  const s = h.B.id, sv = h.B.adim[i]?.sv; if (s === 's1') { const c = SV.yap('c'); c.sessiz = 1; c.engel(1); } if (s === 's2') { const c = SV.yap('c'); c.sessiz = 1; const bas = h.B.adim[i].bas; for (let k = 0; k < 4; k++) if (W.harita.nokta.engel[k][0] > (i ? bas[0] : -200)) SV.yap('b' + k); if (i > 1) { yerlestir(c, [92, -6.4, 1.9]); c.engel(1); } } if (s === 's3' && i < 2) SV.yap('y1').bekle = 1;
  if (s === 's5') { SV.yap('u').calis = i ? 1 : 0; const k = SV.yap('k'); k.sessiz = 1; if (!i) for (const m of ['m1', 'm2', 'm3']) SV.yap(m); else { yerlestir(k, k.R.yer(k.s = k.R.boy)); k.engel(1); } }
}

// --- konuşmayan, dövüşmeyen yol arkadaşı
/** hikâye kişilerinin kıyafeti: [yuz, sac, sakal, ust, dis, alt, ayak, el, kusam, taki, goz, rSac, rUst, rDis, rAlt] */
const KILIK = { Voskan: '111131100015400', Rezan: '332112300000000', Ahmet: '440221000005040' };
W.isitKod = Object.values(KILIK).map(k => () => kilikTakim(k));
class Sivil extends Yoldas {
  constructor(ad, x, z, o = {}) { super(ad, x, z, { renk: 0x9a9182, ...o }); this.sivil = 1; const t = kilikTakim(KILIK[ad]); if (t) { this.asker.giy(t); this.asker.mal.color.set(0xffffff); } const A = this.asker; A.silah.visible = false; const oyna = A.ust.oyna.bind(A.ust); A.ust.oyna = (p, s) => oyna({ atesDur: 'yuru', tasi: 'nobet', kos: 'jog' }[p] || p, s); }
  hedefBul() { return null; }
  guncel(dt) { super.guncel(dt); this.asker.ik = 0; }
}

// --- bölüm sınıfları
const SavasKat = Taban => class extends Taban {
  constructor(B, g) { super(B, g); SV.h = this; W.harita.kareF = [dt => SV.kare(dt)]; SV.temizle(); sahneKur(this, this.bekleyen ?? 0); }
  get oyku() { return SAVAS; }
  oyuncuKoy(A, can) { this.sA = A; return super.oyuncuKoy(A, can); }
  arkadas(v, p, Y) { super.arkadas(v, p, Y); const s = v !== 0 && this.sA?.sivil; if (s && this.V?.durus) { this.V.sil(); W.dost.splice(W.dost.indexOf(this.V), 1); this.V = null; } if (s && !this.V) { const [x, z] = W.harita.f.it(p[0] - .4, p[1] + 1.7, .4); this.V = new Sivil('Voskan', x, z, { a: PI }); this.V.no = 'V'; if (this.yonet === false) this.V.uzak = this.V.kukla = 1; W.dost.push(this.V); } else if (!s && this.V) { this.V.sil(); W.dost.splice(W.dost.indexOf(this.V), 1); this.V = null; } if (!s) for (const k of ['R', 'C']) if (this[k]) { this[k].sil(); W.dost.splice(W.dost.indexOf(this[k]), 1); this[k] = null; } }
  /** ara sahne oyuncusu: yerinde durur, savaşmaz */
  kisi(kod, ad, x, z, a, poz) { if (this[kod]) { this[kod].sil(); W.dost.splice(W.dost.indexOf(this[kod]), 1); } const k = this[kod] = new Sivil(ad, x, z, { a, renk: { V: 0x9a9182, R: 0x6d6660, C: 0x7f8a72 }[kod] }), A = k.asker; k.durus = 'esir'; k.no = kod; k.kukla = 1; A.tumOyna(poz || 'nobet', { ust: 1, gir: 99, dongu: true }); W.dost.push(k); return k; }
  gir(i, tekrar) {
    const A = this.B.adim[i], once = SV.binek; this.sA = A; const id = BINEK[A.sv]; if (once && !id) in_(); this.arkadas(A.demir, [W.oyuncu.x, W.oyuncu.z], A.poyraz);
    if (id) { const c = SV.yap(id); if (!once && uz(c.x, c.z, A.bas[0], A.bas[1]) > 5) { if (c.R) c.s = c.R.bul(A.bas[0], A.bas[1]); yerlestir(c, [A.bas[0], A.bas[1], A.bas[2]]); } c.engel(0); c.sessiz = 0; bindir(this, c); }
    super.gir(i, tekrar); if (id) bindir(this, bul(id));
  }
  geri(neden) { SV.temizle(); sahneKur(this, this.i); super.geri(neden); }
  finale(A) { if (SV.binek && !BINEK[A?.sv]) in_(); SV.sur = 0; super.finale(A); }
  kapat() { super.kapat?.(); SV.temizle(); L.clear(); document.body.classList.remove('kasada'); }
  guncel(dt) { super.guncel(dt); if (!W.ag) for (const A of [W.oyuncu.asker, W.fp.A]) if (A && !A.takim) A.mal.userData.u.uKis.value = 1; if (SV.binek && this.hazir && !W.sin) SV.sur = 1; }
  isaretler() { const Z = super.isaretler(); if (W.kor) return Z; const E = []; for (const o of L.values()) if (o instanceof Zirhli && !o.batik || o instanceof Makineli && !o.oldu && !o.bekle && uz(o.x, o.z, W.oyuncu.x, W.oyuncu.z) < 60) E.push({ x: o.x, z: o.z, dus: 1 }); return E.length ? [...Z, ...E] : Z; }
  skor() { const c = SV.binek; if (c && this.hazir) return `${c.ad} %${Math.max(0, Math.round(c.can / c.canTam * 100))}`; const z = bul('z1') || bul('z2'); if (z && !z.batik && this.hazir) return `ZIRHLI %${Math.max(0, Math.round(z.can / z.canTam * 100))}`; return super.skor(); }
};
class Savas extends SavasKat(Hikaye) { }
class OrtakSavas extends SavasKat(OrtakHikaye) {
  constructor(B, g) {
    super(B, g); const f = ag.say; this.bag({
      sv: m => { if (this.ev || m.e !== this.cag || !Array.isArray(m.L)) return; for (const a of m.L.slice(0, 16)) if (Array.isArray(a) && typeof a[0] === 'string') SV.yap(a[0])?.durumAl(a); },
      svA: m => { if (!this.ev) bul(m.id)?.atisAl?.(m); },
      svv: m => { const k = this.K.get(m.k), o = this.ev && bul(m.id); if (!o || !k || o.taraf !== 'dusman') return; o.vur(f(m.h, 0, 400), { dx: f(m.dx, -1, 1), dz: f(m.dz, -1, 1, 1), x: o.x, y: f(m.y, .2, 3, 1), z: o.z, kafa: !!m.kafa, patlama: m.p ? 1 : 0, guc: .6, kim: k }); }
    });
  }
  yoldasBul(no) { return no === 'V' ? this.V : super.yoldasBul(no) || (L.get(no) instanceof Makineli ? L.get(no) : null); }
  yoldaslar() { return [this.D, this.Y, this.V?.durus ? null : this.V].filter(Boolean).map(q => q.durumVer()); }
  yoldasAl(Y) { for (const a of Y.slice(0, 3)) if (Array.isArray(a)) { const q = this.yoldasBul(a[0]); if (q && !(q instanceof Makineli)) q.durumAl(a); } }
  guncel(dt) { super.guncel(dt); if (!this.ev || W.bitti) return; if ((this.svT = (this.svT || 0) - dt) <= 0) { this.svT = .08; const D = [...L.values()].filter(o => o.durumVer).map(o => o.durumVer()); if (D.length) ag.hizli({ t: 'sv', e: this.cag, L: D }); } }
}
for (const t of ['sv', 'svA']) ag.EV_ILETI.add(t);

/** adımların sv işlerini kur, guncel, son ve kosul'a bağlar */
function bagla() {
  for (const B of SAVAS) for (const A of B.adim) { const s = A.sv && SV[A.sv]; if (!s || A.bagli) continue; A.bagli = 1; const k = A.kur, gu = A.guncel, so = A.son, ko = A.kosul; A.kur = (h, t) => { k?.(h, t); s.kur?.(h, t); }; A.guncel = (h, dt) => { gu?.(h, dt); s.guncel?.(h, dt); }; A.son = h => { so?.(h); s.son?.(h); }; if (s.kosul) A.kosul = h => (!ko || ko(h)) && s.kosul(h); if (A.sv === 'kopruKos') A.bitince = h => SV.kopruPatlat(h); }
}
export function kur(HARITA, GOREV) {
  zombiHazirla(); esyaEkle(MODEL_S); MODEL.silah.roketatar ??= { ...MODEL_S.sRoketatar, namlu: .7, lazer: [0, .12, .2], kovan: [-.05, .05, .1], sol: [0, 0, .2], l: [MODEL_S.sRoketatar.i] }; for (const ad in HARITALAR) HARITA[ad] = HARITALAR[ad]; bagla();
  for (const G of GOREV) { const B = G.oyku === 'savas' && SAVAS.find(b => b.id === G.id); if (B) { G.S = class extends Savas { constructor(s, g) { super(B, g?.devam && kayit.hikaye?.[B.id]); } }; G.O = class extends OrtakSavas { constructor(s, g) { super(B, g); } }; } }
}
export const sesler = async () => { const [a, b] = await Promise.all([import('../veri/zsesler.js'), import('../veri/cansesi.js')]); await ses.ekle({ ...a.ZSES, ...b.CAN }); };
