// Hikâye görevi motoru: adım adım hedefler, telsiz, ara sahne, kontrol noktası. Bölümler bolumler.js içinde
import { W } from './dunya.js';
import { uz, clamp, rnd, sec, kayit, kaydet, PI } from './cekirdek.js';
import { Temel, Esya, GOREV, takim, acikMi } from './gorev.js';
import { dogur, OrtakKat, AG_MOD } from './ortak.js';
import { Dusman } from './dusman.js';
import { Yoldas } from './yoldas.js';
import { etkin, kodla } from './ekler.js';
import { silahKoy, yerTemizle } from './yersilah.js';
import { telsiz, sinema, sinemaBit } from './sinema.js';
import { girdi } from './girdi.js';
import { ses } from './ses.js';
import { paketAc } from './seslendir.js';
import { atisYap, SILAH } from './silah.js';
import { Kukla } from './kukla.js';
import { ag } from './ag.js';
import { BOLUM } from './bolumler.js';

const YES = 0x6fe39a, silahYap = ([ad, ek = 0, mermi, yedek]) => { const k = Array.isArray(ek) ? kodla(ek) : ek, S = etkin(ad, k); return { ad, ek: k, S, mermi: mermi ?? S.s, yedek: yedek ?? S.y }; };
export class Hikaye extends Temel {
  /** K: kontrol noktası kaydı ya da boş */
  constructor(B, K) {
    super(); this.B = B; if (!K || !B.adim[K.i]) K = null; this.i = -1; this.olum = K?.olum || 0; this.t = K?.t || 0; this.dosya = new Set(K?.dosya || []); this.no = 0; this.alt = {}; this.dedi = new Set(); this.sesT = 0; this.paket = 0; Promise.all([paketAc('genel'), paketAc(B.id)]).then(() => { this.paket = 1; });
    this.S = K?.S || B.silah || null; this.el = K?.el || 0; this.bs = [K?.bomba ?? B.bomba ?? 2, K?.sis ?? 1]; W.oyuncuOldu = () => { this.olum++; W.hud.soldur(1); this.sonra(2.3, () => this.geri()); }; telsiz.sus();
    B.dosya.forEach((d, i) => { if (this.dosya.has(i)) return; const e = new Esya('dosya', d[0], d[1]); e.no = i; W.esya.push(e); }); const i = K?.i || 0; for (let j = 0; j < i; j++) this.kapiAc(B.adim[j].ac); this.oyuncuKoy(B.adim[i]); this.bekleyen = i; W.hud.gorev(B.ad, '');
  }
  get A() { return this.B.adim[this.i]; }
  // --- ortak oyunun değiştirdiği yerler (OrtakHikaye); tek başına oynarken ev sahibi benim
  /** adımları ben mi yürütüyorum */ get yonet() { return true; }
  defter() { return kayit.hikaye ??= {}; } oyuncular() { return [W.oyuncu]; } durdu() { return !!W.oyuncu.oldu; } yer(A) { return A.bas; } cogalt(L) { return L; }
  tel(L) { telsiz.de(L); } duyur(a, b) { W.hud.duyuru(a, b); } sisle(x, z) { W.efekt.sisBas(x, z, W.harita.f); }
  sahne(L, bitti) { sinema(L, bitti); } gitti() { return this.icinde(this.g); } yapti(b) { this.yapildi(b); }
  sinGuc(x, z) { return clamp(1 - (uz(x, z, ...this.A.sinyal) - 1.5) / 34, 0, 1) ** 1.6; }
  sonra(s, f) { const n = this.no; W.sonra(s, () => { if (this.no === n && !W.bitti) f(); }); }
  kapiAc(ad, sesli) { if (ad) for (const a of [].concat(ad)) W.harita.kapilar?.[a]?.ac(sesli && ((x, z) => { ses.yer('kapi', x, z, 1, { yakin: 8 }); ses.yer('kayma', x, z, .5, { yakin: 8, hiz: .6 }); })); }
  oyuncuKoy(A, can = 100) {
    const p = this.yer(A), o = dogur(p[0], p[1], takim()); if (this.S) { o.S = this.S.map(silahYap); o.i = Math.min(this.el || 0, o.S.length - 1); o.asker.silahTak(o.s.ad, o.s.ek); } o.bomba = this.bs[0]; o.sis = this.bs[1]; o.can = can; if (A.bas[2] !== undefined) W.fp.yaw = o.nisan = o.asker.kalca = A.bas[2]; o.koru = W.t + 1.5;
    this.arkadas(A.demir, A.bas, A.poyraz); return o;
  }
  /** v: 1 yanında, [x, z] orada bağlı bekler, boş ise yok. D Mücahit, Y Nurullah */
  yanina(k, ad, v, p, ek) { const esir = Array.isArray(v); if (v && !this[k]) { const [x, z] = esir ? v : W.harita.f.it(p[0] + (k === 'Y' ? 1.4 : -1.5), p[1] + 1, .4); this[k] = new Yoldas(ad, x, z, { ...ek, durus: esir ? 'esir' : '' }); W.dost.push(this[k]); } else if (v && !esir && this[k].durus) this[k].esir(0); else if (!v && this[k]) { this[k].sil(); W.dost.splice(W.dost.indexOf(this[k]), 1); this[k] = null; } if (this[k]) { this[k].gizli = false; this[k].sus = 0; } }
  arkadas(v, p, Y) { this.yanina('D', 'Mücahit', v, p); this.yanina('Y', 'Nurullah', Y, p, { silah: 'ak', renk: 0x8f8a78 }); }
  /** ışıkları kısar: 1 normal, 0 karanlık */
  karart(k) { const H = W.harita, h = H.karK ??= { g: H.gun.intensity, L: H.lambalar.map(l => l.g) }; if (h.k === k) return; h.k = k; this.kar = [h.son ?? 1, k, 0]; }
  karGuncel(dt) { const c = this.kar; if (!c) return; c[2] = Math.min(1, c[2] + dt * 2.5); const H = W.harita, h = H.karK, t = c[2], tit = t < 1 && c[1] < c[0] ? Math.random() < .5 ? 1 : .3 : 1, k = h.son = (c[0] + (c[1] - c[0]) * t) * tit; H.gun.intensity = h.g * k; W.sahne.environmentIntensity = .62 * (.35 + .65 * k); H.gok.intensity = H.I.o * (W.kal.cevre ? .85 : 1.25) * (.3 + .7 * k); H.lambalar.forEach((l, i) => { l.g = h.L[i] * Math.max(.12, k); }); if (t === 1) { h.son = c[1]; this.kar = null; } }
  /** konuşma tetikleri: sayı saniye, [x, z, r] yer, 'k3' en çok 3 düşman, 'd2' ikinci dalga, 's.6' sinyal gücü */
  sozBak(A) { for (const [i, [t, L]] of (A.soz || []).entries()) { const n = this.i + '.' + i; if (this.dedi.has(n)) continue; const s = typeof t === 'string' ? t[0] : ''; if (s ? s === 'k' ? this.adimKalan() <= +t.slice(1) && this.at > 1 && (!A.dalga || this.dal >= A.dalga.length) && this.adimKalan() > 0 : s === 'd' ? this.dal >= +t.slice(1) : this.oyuncular().some(p => this.sinGuc(p.x, p.z) >= +t.slice(1)) : Array.isArray(t) ? this.oyuncular().some(p => uz(p.x, p.z, t[0], t[1]) < t[2]) : this.at >= t) { this.dedi.add(n); if (telsiz.sira < 2) this.tel(L); return; } } }
  /** adıma girer; tekrar: ölüm sonrası, ara sahne ve kayıt yok */
  gir(i, tekrar) {
    this.i = i; this.no++; const A = this.A; this.at = 0; this.il = 0; this.dal = 0; this.sayac = A.sure; this.aldi = null; this.kul = null; this.yap = (A.kullan || []).map(k => ({ ...k })); for (const b of [...this.iz]) { b.h?.removeFromParent(); } this.iz = [];
    W.kusatma = A.kusatma ? 1 : 0; W.alan = A.alan || null; this.arkadas(A.demir, [W.oyuncu.x, W.oyuncu.z], A.poyraz); this.karart(Array.isArray(A.karart) ? 1 : A.karart ?? this.B.karart ?? 1); this.sinG = 0; this.ik = 0; if (this.D && !A.git_) { this.D.git(); this.D.calis = 0; } W.kor = A.kor;
    if (!tekrar) this.kayitYap(); const bas = () => {
      for (const d of this.cogalt(A.dusman || [])) this.dogDus(d); for (const s of A.silah || []) if (!W.yerde.some(y => y.sabit && y.ad === s[0])) silahKoy(...s); A.kur?.(this, tekrar); W.hud.gorev(A.ad, A.yazi); if (!tekrar) { W.hud.duyuru(A.ad); if (i) W.hud.bilgi('Kontrol noktası'); } if (A.telsiz && !tekrar) telsiz.de(A.telsiz);
      if (A.git) this.g = this.bolge(A.git[0], A.git[1], A.git[2] || 1.8, YES); else this.g = null; for (const k of this.yap) k.b = this.bolge(k.x, k.z, k.r || 1.5); this.hazir = 1;
    }; this.hazir = 0; const L = !A.sinema || tekrar ? null : typeof A.sinema === 'function' ? A.sinema(this) : A.sinema; if (L?.length) this.sahne(L, bas); else bas();
  }
  dogDus([tur, x, z, o]) { const F = W.harita.f, [X, Z] = F.it(x, z, .4), d = new Dusman(tur, X, Z, o); if (o?.dur) d.sabitDur = 1; if (o?.cift) d.cift = 1; d.adimNo = this.i; W.dusman.push(d); return d; }
  kayitYap() {
    const o = W.oyuncu, S = o.S.map(s => { const m = Math.max(s.yedek, Math.min(s.S.y, Math.round(s.S.s * (this.B.kit ? 0 : 1.5)))); return [s.ad, s.ek, s.mermi || Math.min(s.S.s, m), m]; }); this.S = S; this.el = o.i; this.bs = [Math.max(1, o.bomba), o.sis]; this.sag = W.dusman.filter(d => !d.oldu && d.ev).map(d => [d.tur, d.ev[0], d.ev[1], { dur: d.sabitDur }]);
    this.defter()[this.B.id] = { i: this.i, S, el: this.el, bomba: this.bs[0], sis: this.bs[1], olum: this.olum, t: Math.round(this.t), dosya: [...this.dosya] }; kaydet();
  }
  /** son kontrol noktasına döner */
  geri(neden) {
    if (W.bitti) return; this.no++; telsiz.sus(); const kk = this.defter()[this.B.id]; if (kk) { kk.olum = this.olum; kaydet(); } for (const d of W.dusman) d.sil(); W.dusman = []; for (const b of W.bomba) b.m.removeFromParent(); W.bomba = []; W.alev = []; W.hud.sifirla(); W.hud.kullan(null); W.patronVur = null; yerTemizle(false); this.arkadas(0); const A = this.A; this.oyuncuKoy(A);
    this.gir(this.i, 1); const o = W.oyuncu; for (const s of this.sag || []) if (uz(s[1], s[2], o.x, o.z) > 12) this.dogDus(s); W.hud.soldur(0); W.hud.duyuru(neden || A.ad, neden ? '' : 'Kontrol noktasından devam'); W.sarsinti = 0;
  }
  belge(e) { this.dosya.add(e.no); const n = this.dosya.size; W.hud.bilgi(`Gizli dosya ${n}/${this.B.dosya.length}`, true); telsiz.de([['', this.B.dosya[e.no][2]]]); const k = this.defter()[this.B.id]; if (k) { k.dosya = [...this.dosya]; kaydet(); } }
  /** duraklat menüsünden: ölüm gibi sayılır */
  don() { if (W.sin || this.bt || W.oyuncu.oldu || this.i < 0) return; this.olum++; this.geri(); }
  silahAldi(ad) { this.aldi = ad; }
  adimKalan() { return W.dusman.filter(d => !d.oldu).length; }
  guncel(dt) {
    super.guncel(dt); this.karGuncel(dt); if (this.bekleyen !== undefined) { if (!this.paket && (this.sesT += dt) < 3) return; /* sesler insin */ const i = this.bekleyen; this.bekleyen = undefined; this.gir(i); return; } const A = this.A, o = W.oyuncu, ev = this.yonet; if (!this.hazir || this.bt || this.durdu()) { W.hud.kullan(null); return; } this.at += dt;
    while (A.dalga && this.dal < A.dalga.length && this.at >= A.dalga[this.dal][0]) { const L = A.dalga[this.dal++][1]; if (ev) for (const d of this.cogalt(L)) this.dogDus([d[0], d[1], d[2], { hucum: 1, ...d[3] }]); }
    const dalgaBit = !A.dalga || this.dal >= A.dalga.length; if (A.temizle) { this.iz = this.iz.filter(i => !i.d); const L = W.dusman.filter(d => !d.oldu); if (dalgaBit && L.length <= 4) for (const d of L) this.iz.push({ d, get x() { return d.x; }, get z() { return d.z; }, r: 0, dus: 1 }); }
    // mermi tamamen biterse bölüm kilitlenmesin: yakına bir tüfek düşer
    if (o.oldu || o.S.some(s => s.mermi + s.yedek > 0) || W.yerde.some(y => uz(y.d.m.position.x, y.d.m.position.z, o.x, o.z) < 14)) this.bosT = 0; else if ((this.bosT = (this.bosT || 0) + dt) > 2.5) { this.bosT = -8; const F = W.harita.f; for (const a of [2.6, -2.6, PI, 1.6, -1.6, 0]) { const [x, z] = F.it(o.x + Math.sin(o.nisan + a) * 2.4, o.z + Math.cos(o.nisan + a) * 2.4, .4); if (a && !F.gorur(o.x, 1, o.z, x, 1, z, false)) continue; silahKoy('ak', x, z, 60); W.hud.bilgi('Cephane bitti: yanında bir tüfek var', true); break; } }
    if (A.karart?.[0] <= this.at && W.harita.karK.k !== A.karart[1]) { this.karart(A.karart[1]); ses.cal('kapi', .7); }
    if (ev) this.sozBak(A); if (ev && A.ikili && !this.ik) { const L = W.dusman.filter(d => d.cift), k = L.filter(d => !d.oldu); if (this.D) this.D.sus = k.length === 2 && !k.some(d => d.durum === 'savas') ? 1 : 0; if (k.length < L.length && this.D && !this.D.oldu) { this.ik = 1; if (k[0]) { const D = this.D, d = k[0]; D.nisan = D.asker.kalca = Math.atan2(d.x - D.x, d.z - D.z); W.sonra(.12, () => { if (d.oldu) return; atisYap(D, D.nisan, 0, 1.4, 0, 1); d.vur(999, { x: d.x, y: 1.5, z: d.z, dx: Math.sin(D.nisan), dz: Math.cos(D.nisan), kim: D }); this.tel(A.ikili); }); } } }
    if (A.sinyal) { this.sinG = this.sinGuc(o.x, o.z); if ((this.sinT = (this.sinT || 0) - dt) <= 0) { this.sinT = .12 + (1 - this.sinG) * 1.5; ses.bip(620 + this.sinG * 700, .05, .035); } }
    // elle yapılan işler; arkadaşı kaldırmak öne geçer
    if (!this.kurtar?.(dt)) { const b = this.yap.find(k => !k.ok && !(W.t - k.istek < 2) && this.icinde(k.b)); W.hud.kullan(b ? b.ad : null, b ? this.il : 0); if (b && girdi.etkilesim && Math.hypot(o.vx, o.vz) < 1.5) { this.il += dt / (b.sn || 1.6); if ((this.sT = (this.sT || 0) - dt) < 0) { this.sT = .42; ses.cal('tik', .5); } if (this.il >= 1) { this.il = 0; this.yapti(b); } } else this.il = Math.max(0, this.il - dt); }
    if (this.sayac !== undefined) { const e = Math.ceil(this.sayac); this.sayac -= dt; if (Math.ceil(this.sayac) !== e && this.sayac < 10 && this.sayac > 0) ses.bip(980, .07, .06); if (this.sayac <= 0) { this.sayac = 0; if (ev && !(A.git && this.gitti(1))) { this.hazir = 0; A.bitince?.(this); W.hud.soldur(1); this.sonra(1.6, () => this.geri(A.gec || 'Süre doldu')); return; } } }
    A.guncel?.(this, dt); if (ev && (!A.temizle || dalgaBit && !this.adimKalan()) && (!A.dayan || this.at >= A.dayan) && this.yap.every(k => k.ok) && (!A.kosul || A.kosul(this)) && (!A.git || this.gitti())) this.gec();
  }
  /** elle yapılan iş tamam */
  yapildi(b) { if (b.ok) return; b.ok = 1; this.bolgeSil(b.b); ses.cal('kapi', .6); b.ol?.(this); if (b.telsiz) telsiz.de(b.telsiz); }
  gec() { const A = this.A; this.adimBit(A); if (A.bitis) this.tel(A.bitis); if (this.i + 1 < this.B.adim.length) this.gir(this.i + 1); else this.finale(A); }
  adimBit(A) { W.hud.kullan(null); this.kapiAc(A.ac, 1); A.son?.(this); W.oyuncu.can = Math.min(100, W.oyuncu.can + 30); ses.cal('al', .6); }
  finale(A) {
    this.bt = 1; this.hazir = 0; W.sessiz = 1; for (const b of this.iz) b.h?.removeFromParent(); this.iz = []; const bit = () => this.bitti_(); if (this.B.son) this.sonra(A.bekle ?? .8, () => { telsiz.sus(); this.sahne(typeof this.B.son === 'function' ? this.B.son(this) : this.B.son, bit); }); else bit();
  }
  bitti_() { delete this.defter()[this.B.id]; W.kazan(); }
  yildiz() { return 1 + (this.dosya.size >= this.B.dosya.length) + (this.olum === 0); }
  yildizYazi() { return `Gizli dosya ${this.dosya.size}/${this.B.dosya.length}. İkinci yıldız: bütün dosyaları bul. Üçüncü yıldız: hiç ölmeden bitir.`; }
  isaretler() { return W.kor ? [] : this.iz; }
  skor() { const A = this.A; if (!A) return ''; if (A.sinyal) return `SİNYAL %${Math.round((this.sinG || 0) * 100)}`; if (this.sayac !== undefined) return `SÜRE ${Math.max(0, this.sayac).toFixed(1)}`; if (A.dayan && this.at < A.dayan) return `${A.dayanAd || 'DAYAN'} ${Math.ceil(A.dayan - this.at)}`; if (this.yap.length > 1) return `${A.sayAd || 'TAMAM'} ${this.yap.filter(k => k.ok).length}/${this.yap.length}`; return A.temizle ? `DÜŞMAN ${this.adimKalan()}` : `HEDEF ${this.i + 1}/${this.B.adim.length}`; }
}

for (const t of ['adim', 'bas', 'kulok', 'tel', 'duy', 'sis', 'son']) ag.EV_ILETI.add(t);
/** Hikâyenin 2-4 kişilik hâli. Ev sahibi adımları, düşmanları ve telsizi yürütür; misafir aynı adımı kendi ekranında kurar.
 * Ara sahneyi herkes kendi izler, son izleyen bitirince adım başlar. Düşeni arkadaşı kaldırır, herkes düşerse kontrol noktasına dönülür. */
export class OrtakHikaye extends OrtakKat(Hikaye) {
  constructor(B, g) {
    super(B, g.ks); this.hz = new Set(); this.gel = new Set([0]); this.bekT = 0; if (!this.ev) this.bekleyen = undefined; this.bagla();
    const f = ag.say;
    this.bag({
      adim: m => this.adimAl(m), bas: m => { if (this.ev || m.e !== this.cag) return; if (W.sin) sinemaBit(1); this.baslat(); }, son: m => { if (this.ev) return; this.birak(); this.cag = m.e; this.olum = f(m.o, 0, 999); if (this.A) this.adimBit(this.A); super.finale(this.A || {}); },
      tel: m => { if (Array.isArray(m.L)) telsiz.de(m.L.slice(0, 8).filter(Array.isArray).map(s => [String(s[0] ?? '').slice(0, 20), String(s[1] ?? '').slice(0, 260)])); }, duy: m => W.hud.duyuru(String(m.a ?? '').slice(0, 40), String(m.b ?? '').slice(0, 80)), sis: m => { const F = W.harita.f; W.efekt.sisBas(f(m.x, -F.w / 2, F.w / 2), f(m.z, -F.d / 2, F.d / 2), F); },
      geldim: m => this.geldi(m.k), hazir: m => { if (this.ev && m.e === this.cag) this.hz.add(m.k); }, aldi: m => { if (this.ev && SILAH[m.ad]) this.aldi = m.ad; }, kulok: m => { const b = m.i === this.i && this.yap?.[m.n]; if (b && b.b) this.yapildi(b); },
      kul: m => { const b = this.ev && this.hazir && m.i === this.i && this.yap[m.n], k = this.K.get(m.k); if (b && !b.ok && k && !k.oldu && uz(k.x, k.z, b.x, b.z) < (b.r || 1.5) + 2.5) this.yapti(b); },
      dosya: m => { const e = W.esya.find(e => e.tur === 'dosya' && e.no === m.no); if (!e || this.dosya.has(e.no)) return; W.esya.splice(W.esya.indexOf(e), 1); e.m.removeFromParent(); e.h.removeFromParent(); super.belge(e); }
    }); this.boya();
  }
  get yonet() { return this.ev; } /** sıradaki bölüm bu listeden bulunur */ get oyku() { return BOLUM; }
  defter() { return kayit.ortak ??= {}; } durdu() { return false; }
  // --- ev sahibinden herkese
  tel(L) { telsiz.de(L); if (this.ev) ag.yolla({ t: 'tel', L }); }
  duyur(a, b) { W.hud.duyuru(a, b); if (this.ev) ag.yolla({ t: 'duy', a, b }); }
  sisle(x, z) { super.sisle(x, z); if (this.ev) ag.yolla({ t: 'sis', x, z }); }
  // --- yer, düşman sayısı, yol arkadaşları
  /** herkes başlangıç noktasının çevresinde, aynı odada başlar */
  yer(A) { const [x, z] = A.bas, F = W.harita.f, L = [[x, z]]; for (const l of [1.3, 1, 2]) for (let i = 0; i < 8 && L.length < 4; i++) { const a = i * 2.4, X = x + Math.sin(a) * l, Z = z + Math.cos(a) * l; if (!F.dolu(X, Z, .38) && F.gorur(x, 1, z, X, 1, Z, false) && L.every(p => uz(...p, X, Z) > .9)) L.push([X, Z]); } return L[ag.ben % L.length]; }
  oyuncuKoy(A, can) { const o = super.oyuncuKoy(A, can); this.boya(); this.dogYolla(); return o; }
  /** kalabalık ekibe daha çok düşman; telefon boğulmasın diye üst sınırlı */
  cogalt(L) {
    const n = ag.oy.length; if (n < 2 || L.length < 2) return L; const A = L.filter(d => !d[3]?.cift && d[0] !== 'patron'), F = W.harita.f, ek = Math.min(Math.round(L.length * .38 * (n - 1)), (W.kal.en || 9) + 5 - this.adimKalan() - L.length), Y = []; if (!A.length) return L;
    for (let i = 0; i < ek; i++) { const s = A[i % A.length], tur = ['tufekli', 'kosucu'].includes(s[0]) ? s[0] : sec(['tufekli', 'kosucu']), o = tur === s[0] ? s[3] : { ...s[3], silah: undefined }; let x = s[1], z = s[2]; for (let k = 0; k < 6; k++) { const a = rnd(PI * 2), l = rnd(1.1, 2.4), X = s[1] + Math.sin(a) * l, Z = s[2] + Math.cos(a) * l; if (!F.dolu(X, Z, .4) && !F.isin(s[1], 1, s[2], Math.sin(a), 0, Math.cos(a), l)) { x = X; z = Z; break; } } Y.push([tur, x, z, o]); } return [...L, ...Y];
  }
  dogDus(s) {
    if (this.ev) { const d = super.dogDus(s); if (s[0] === 'patron') d.can = d.canTam *= 1 + .6 * (ag.oy.length - 1); return d; }
    if (this.hazir || this.bas_ !== undefined || s[0] !== 'patron' || !this.kurulum) return null; const k = new Kukla({ no: -1, tur: s[0], taraf: 'dusman', x: s[1], z: s[2], silah: 'lmg' }); k.nisan = k.gn = k.asker.kalca = s[3]?.a ?? 0; W.dusman.push(k); return k; // ara sahnede görünecek yer tutucu
  }
  yanina(k, ad, v, p, ek) { super.yanina(k, ad, v, p, ek); const q = this[k]; if (!q) return; q.no = k; if (!this.ev) q.uzak = q.kukla = 1; }
  yoldasBul(no) { return no === 'D' || no === 'Y' ? this[no] : null; }
  yoldaslar() { return [this.D, this.Y].filter(Boolean).map(q => q.durumVer()); }
  yoldasAl(L) { for (const a of L.slice(0, 2)) if (Array.isArray(a)) this.yoldasBul(a[0])?.durumAl(a); }
  /** Mücahit'in peşinden gideceği kişi */
  lider(y) { const L = this.oyuncular(); return !W.oyuncu.oldu || !L.length ? W.oyuncu : L.reduce((a, b) => uz(a.x, a.z, y.x, y.z) < uz(b.x, b.z, y.x, y.z) ? a : b); }
  // --- adımlar
  gir(i, tekrar) {
    if (this.ev) { this.cag = (this.cag || 0) + 1; this.hz.clear(); ag.yolla({ t: 'adim', i, tk: tekrar ? 1 : 0, e: this.cag, o: this.olum, n: tekrar ? this.neden || '' : '' }); } this.bas_ = undefined; this.bekler = 0; this.gitT = 0;
    this.kurulum = !tekrar; super.gir(i, tekrar); this.kurulum = 0;
  }
  /** misafir: ev sahibi yeni adıma geçti, kontrol noktasına döndü ya da oyuna sonradan katıldım */
  adimAl(m) {
    const i = m.i | 0, B = this.B, f = ag.say; if (this.ev || !B.adim[i] || this.bt) return; this.birak(); this.cag = m.e; this.olum = f(m.o, 0, 999); const ac = () => { for (let j = 0; j < i; j++) this.kapiAc(B.adim[j].ac); };
    if (m.gec) { ac(); this.i = i; const F = W.harita.f, A = B.adim[i]; this.S = kayitTemiz({ i, S: m.S }, B).S || this.S; this.oyuncuKoy(A); super.gir(i, 1); if (Number.isFinite(m.x)) { const o = W.oyuncu; [o.x, o.z] = F.it(f(m.x, -F.w / 2, F.w / 2) + .8, f(m.z, -F.d / 2, F.d / 2) + .6, .4); this.dogYolla(); W.kesme(); } for (const n of m.ok || []) { const b = this.yap[n]; if (b) { b.ok = 1; this.bolgeSil(b.b); } } for (const no of m.ds || []) { const e = W.esya.find(e => e.tur === 'dosya' && e.no === no); if (e) { this.dosya.add(no); W.esya.splice(W.esya.indexOf(e), 1); e.m.removeFromParent(); e.h.removeFromParent(); } } this.skAl(m); }
    else if (m.tk) { ac(); this.i = i; this.geri(String(m.n || '').slice(0, 40)); }
    else { if (this.i === i - 1 && this.A) this.adimBit(this.A); else ac(); this.gir(i); }
  }
  /** yarım kalan ara sahneyi ve beklemeyi bırakır */
  birak() { this.bas_ = undefined; if (W.sin) sinemaBit(1); this.bas_ = undefined; this.bekler = 0; W.sessiz = 0; for (const d of W.dusman.filter(d => d.no === -1)) this.at_(d); }
  geldi(id) {
    if (!this.ev) return; this.gel.add(id); if (!this.hepsi || this.i < 0 || this.bt) return; const o = this.oyuncular()[0] || W.oyuncu;
    ag.yolla({ t: 'adim', he: id, i: this.i, tk: 0, gec: this.hazir ? 1 : 0, e: this.cag, o: this.olum, at: this.at, sy: this.sayac, ok: this.yap.map((k, n) => k.ok ? n : -1).filter(n => n >= 0), ds: [...this.dosya], S: this.S, x: o.x, z: o.z });
  }
  // --- ara sahne: bitiren bekler, herkes bitince adım başlar
  sahne(L, bas) { this.bas_ = bas; sinema(L, () => { this.bekler = 1; this.bekT = 0; W.sessiz = 1; if (this.ev) this.hz.add(0); else ag.yolla({ t: 'hazir', he: 0, e: this.cag }); }); }
  baslat() { this.bekler = 0; W.sessiz = 0; for (const d of W.dusman.filter(d => d.no === -1)) this.at_(d); const b = this.bas_; this.bas_ = undefined; b?.(); }
  adimBit(A) { if (W.oyuncu.oldu) { const o = W.oyuncu, L = this.oyuncular(), y = L.length ? L.reduce((a, b) => uz(a.x, a.z, o.x, o.z) < uz(b.x, b.z, o.x, o.z) ? a : b) : o; this.don_(y.x + .7, y.z + .5, 70); } super.adimBit(A); }
  finale(A) { this.cag = (this.cag || 0) + 1; this.hz.clear(); ag.yolla({ t: 'son', e: this.cag, o: this.olum }); super.finale(A); }
  bitti_() { if (!this.ev) return; const y = this.yildiz(); ag.yolla({ t: 'bit', y }); this.bitAl({ y }); }
  bitAl(m) {
    if (W.bitti) return; W.bitti = true; this.yil = ag.say(m.y, 1, 3, 1) | 0; delete this.defter()[this.B.id]; kaydet(); W.hud.duyuru('GÖREV TAMAM'); const L = this.oyku, s = L[L.indexOf(this.B) + 1]; if (this.ev && s) ag.odaYaz(ag.mod, s.id); W.sonra(1.4, () => W.agBitti());
  }
  yildiz() { return this.yil ?? super.yildiz(); }
  yildizYazi() { return `Gizli dosya ${this.dosya.size}/${this.B.dosya.length}. İkinci yıldız: bütün dosyaları bulun. Üçüncü yıldız: hiç kontrol noktasına dönmeden bitirin.`; }
  sonuc() { return { kazandi: !!this.yil, baslik: this.yil ? 'Bölüm tamam' : 'Oyun yarıda kaldı', satir: [['Ekip', [...ag.oy.map(o => o.ad)].join(', ') || '-']] }; }
  // --- oyuncuların yaptıkları
  silahAldi(ad) { super.silahAldi(ad); if (!this.ev) ag.yolla({ t: 'aldi', he: 0, ad }); }
  belge(e) { ag.yolla({ t: 'dosya', no: e.no }); super.belge(e); }
  yapti(b) { const n = this.yap.indexOf(b); if (this.ev) { ag.yolla({ t: 'kulok', i: this.i, n }); this.yapildi(b); } else { b.istek = W.t; ag.yolla({ t: 'kul', he: 0, i: this.i, n }); } }
  /** çembere biri varınca ekip toplanır; geride kalan 12 saniyeden çok bekletmez */
  gitti(son) { const g = this.g, L = this.oyuncular(); if (!g || !L.some(p => uz(p.x, p.z, g.x, g.z) < g.r + .3)) { this.gitT = 0; return false; } this.gitT ||= W.t; return !!son || L.every(p => uz(p.x, p.z, g.x, g.z) < 9) || W.t - this.gitT > 12; }
  oldum() { W.hud.duyuru('DÜŞTÜN', this.ayakta() ? 'Arkadaşın yanına gelip seni kaldırabilir' : ''); }
  olen(d) { if (this.ev) super.olen(d); }
  don() { if (this.ev && !W.sin && !this.bekler && !this.bt && this.i >= 0) { this.olum++; this.geri(); } }
  geri(neden) { this.neden = neden; this.dusT = 0; super.geri(neden); }
  skAl(m) { if (this.ev || !this.hazir) return; const at = ag.say(m.at, 0, 1e5, this.at); if (Math.abs(at - this.at) > .5) this.at = at; if (this.sayac !== undefined && Number.isFinite(m.sy)) this.sayac = m.sy; }
  guncel(dt) {
    this.durumYolla(dt); if (!this.selam) { this.selam = 1; if (!this.ev) ag.yolla({ t: 'geldim', he: 0 }); }
    if (this.ev && !this.hepsi) { this.bekT += dt; if (ag.oy.every(o => this.gel.has(o.id)) || this.bekT > 25) this.hepsi = 1; else return; }
    if (this.bekler) { W.sessiz = 1; W.hud.kullan(null); this.bekT += dt; if (this.ev) { this.dusmanYolla(dt); if (ag.oy.every(o => this.hz.has(o.id) || !this.gel.has(o.id)) || this.bekT > 30) { ag.yolla({ t: 'bas', e: this.cag }); this.baslat(); } } return; }
    if (!this.ev) { const p = W.dusman.find(d => d.tur === 'patron'); if (p) this.P = p; } super.guncel(dt); if (W.bitti || W.sin) return;
    if (this.ev) { this.dusmanYolla(dt); if ((this.skT = (this.skT || 0) - dt) <= 0) { this.skT = 1; ag.yolla({ t: 'sk', at: this.at, sy: this.sayac }); } }
    // herkes düştü: perde iner, ev sahibi kontrol noktasına döndürür
    if (this.hazir && !this.bt) { if (!this.ayakta()) { if (!this.dusT) W.hud.soldur(1); this.dusT = (this.dusT || 0) + dt; if (this.ev && this.dusT > 2.3) { this.olum++; this.geri(); } } else if (this.dusT) { this.dusT = 0; W.hud.soldur(0); } }
  }
  skor() { if (this.bekler || this.i < 0) return 'EKİP BEKLENİYOR'; if (this.g && this.hazir && this.icinde(this.g) && this.oyuncular().length > 1) return 'EKİBİN TOPLANMASI BEKLENİYOR'; return super.skor(); }
}
/** odadan gelen kontrol noktası: bilinmeyen silah ya da bozuk sayı oyunu düşürmesin */
function kayitTemiz(k, B) {
  if (!k || !B.adim[k.i]) return null; const f = ag.say, S = (Array.isArray(k.S) ? k.S : []).filter(s => Array.isArray(s) && SILAH[s[0]]).slice(0, 2).map(s => [s[0], f(s[1], 0, 1e6) | 0, f(s[2], 0, 300) | 0, f(s[3], 0, 999) | 0]);
  return { i: k.i | 0, S: S.length ? S : null, el: f(k.el, 0, 1) | 0, bomba: f(k.bomba, 0, 6, 2) | 0, sis: f(k.sis, 0, 6, 1) | 0, olum: f(k.olum, 0, 999) | 0, t: f(k.t, 0, 1e5) | 0, dosya: (Array.isArray(k.dosya) ? k.dosya : []).filter(n => B.dosya[n]) };
}
const sira = id => GOREV.findIndex(g => g.hik && g.id === id);
/** bir hikâyeyi menüye ve oda modlarına tanıtır. ek: GOREV alanları (S, O sınıfları ya da yukle ile sonradan) */
export function oykuTanit(mod, ad, no, L, ek) {
  for (const [n, B] of L.entries()) GOREV.push({ id: B.id, hik: 1, oyku: mod, no: n + 1, ad: B.ad, yer: B.yer, harita: B.harita, isik: B.isik, zor: B.zor ?? .46, z: 0, yazi: B.yazi, ...ek(B) });
  const kk = id => { const k = kayit.ortak?.[id], B = L.find(b => b.id === id); return k?.i > 0 && B?.adim[k.i] ? [k, B] : null; };
  AG_MOD[mod] = {
    ad, sira: no, zor: 1, harita: L.map((b, n) => [b.id, `${n + 1}. ${b.ad}`]), acik: id => sira(id) >= 0 && acikMi(sira(id)), yazi: id => L.find(b => b.id === id)?.yazi || '',
    devam: id => { const k = kk(id); return k && `Devam et: ${k[1].adim[k[0].i].ad}`; }, ek: (id, devam) => { const k = devam && kk(id); return k ? { ks: k[0] } : {}; },
    basla: m => { const i = sira(m.harita), B = L.find(b => b.id === m.harita); return i < 0 || !B ? null : [i, { ag: 1, S: GOREV[i].O, ks: kayitTemiz(m.ks, B) }]; }
  };
}
oykuTanit('hikaye', 'Kayıp Frekans', 0, BOLUM, B => ({ S: class extends Hikaye { constructor(s, g) { super(B, g?.devam && kayit.hikaye?.[B.id]); } }, O: class extends OrtakHikaye { constructor(s, g) { super(B, g); } } }));
