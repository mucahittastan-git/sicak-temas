// Hikâye görevi motoru: adım adım hedefler, telsiz, ara sahne, kontrol noktası. Bölümler bolumler.js içinde
import { W } from './dunya.js';
import { uz, clamp, kayit, kaydet, $ } from './cekirdek.js';
import { Temel, Esya, GOREV, takim } from './gorev.js';
import { dogur } from './modlar.js';
import { Dusman } from './dusman.js';
import { Yoldas } from './yoldas.js';
import { etkin, kodla } from './ekler.js';
import { silahKoy, yerTemizle } from './yersilah.js';
import { telsiz, sinema } from './sinema.js';
import { girdi } from './girdi.js';
import { ses } from './ses.js';
import { paketAc } from './seslendir.js';
import { atisYap } from './silah.js';
import { BOLUM } from './bolumler.js';

const YES = 0x6fe39a, silahYap = ([ad, ek = 0, mermi, yedek]) => { const k = Array.isArray(ek) ? kodla(ek) : ek, S = etkin(ad, k); return { ad, ek: k, S, mermi: mermi ?? S.s, yedek: yedek ?? S.y }; };
export class Hikaye extends Temel {
  constructor(B, devam) {
    super(); this.B = B; const k = devam && kayit.hikaye?.[B.id], K = k && B.adim[k.i] ? k : null; this.i = -1; this.olum = K?.olum || 0; this.t = K?.t || 0; this.dosya = new Set(K?.dosya || []); this.no = 0; this.alt = {}; this.dedi = new Set(); this.sesT = 0; this.paket = 0; Promise.all([paketAc('genel'), paketAc(B.id)]).then(() => { this.paket = 1; });
    this.S = K?.S || B.silah || null; this.el = K?.el || 0; this.bs = [K?.bomba ?? B.bomba ?? 2, K?.sis ?? 1]; W.oyuncuOldu = () => { this.olum++; W.hud.soldur(1); this.sonra(2.3, () => this.geri()); }; telsiz.sus();
    B.dosya.forEach((d, i) => { if (this.dosya.has(i)) return; const e = new Esya('dosya', d[0], d[1]); e.no = i; W.esya.push(e); }); const i = K?.i || 0; for (let j = 0; j < i; j++) this.kapiAc(B.adim[j].ac); this.oyuncuKoy(B.adim[i]); this.bekleyen = i; W.hud.gorev(B.ad, '');
  }
  get A() { return this.B.adim[this.i]; }
  sonra(s, f) { const n = this.no; W.sonra(s, () => { if (this.no === n && !W.bitti) f(); }); }
  kapiAc(ad, sesli) { if (ad) for (const a of [].concat(ad)) W.harita.kapilar?.[a]?.ac(sesli && ((x, z) => { ses.yer('kapi', x, z, 1, { yakin: 8 }); ses.yer('kayma', x, z, .5, { yakin: 8, hiz: .6 }); })); }
  oyuncuKoy(A, can = 100) {
    const o = dogur(A.bas[0], A.bas[1], takim()); if (this.S) { o.S = this.S.map(silahYap); o.i = Math.min(this.el || 0, o.S.length - 1); o.asker.silahTak(o.s.ad, o.s.ek); } o.bomba = this.bs[0]; o.sis = this.bs[1]; o.can = can; if (A.bas[2] !== undefined) W.fp.yaw = o.nisan = o.asker.kalca = A.bas[2]; o.koru = W.t + 1.5;
    this.arkadas(A.demir, A.bas, A.poyraz); return o;
  }
  /** v: 1 yanında, [x, z] orada bağlı bekler, boş ise yok. D Demir, Y Poyraz */
  yanina(k, ad, v, p, ek) { const esir = Array.isArray(v); if (v && !this[k]) { const [x, z] = esir ? v : W.harita.f.it(p[0] + (k === 'Y' ? 1.4 : -1.5), p[1] + 1, .4); this[k] = new Yoldas(ad, x, z, { ...ek, durus: esir ? 'esir' : '' }); W.dost.push(this[k]); } else if (v && !esir && this[k].durus) this[k].esir(0); else if (!v && this[k]) { this[k].sil(); W.dost.splice(W.dost.indexOf(this[k]), 1); this[k] = null; } if (this[k]) { this[k].gizli = false; this[k].sus = 0; } }
  arkadas(v, p, Y) { this.yanina('D', 'Demir', v, p); this.yanina('Y', 'Poyraz', Y, p, { silah: 'ak', renk: 0x8f8a78 }); }
  /** ışıkları kısar: 1 normal, 0 karanlık */
  karart(k) { const H = W.harita, h = H.karK ??= { g: H.gun.intensity, L: H.lambalar.map(l => l.g) }; if (h.k === k) return; h.k = k; this.kar = [h.son ?? 1, k, 0]; }
  karGuncel(dt) { const c = this.kar; if (!c) return; c[2] = Math.min(1, c[2] + dt * 2.5); const H = W.harita, h = H.karK, t = c[2], tit = t < 1 && c[1] < c[0] ? Math.random() < .5 ? 1 : .3 : 1, k = h.son = (c[0] + (c[1] - c[0]) * t) * tit; H.gun.intensity = h.g * k; W.sahne.environmentIntensity = .62 * (.35 + .65 * k); H.gok.intensity = H.I.o * (W.kal.cevre ? .85 : 1.25) * (.3 + .7 * k); H.lambalar.forEach((l, i) => { l.g = h.L[i] * Math.max(.12, k); }); if (t === 1) { h.son = c[1]; this.kar = null; } }
  /** konuşma tetikleri: sayı saniye, [x, z, r] yer, 'k3' en çok 3 düşman, 'd2' ikinci dalga, 's.6' sinyal gücü */
  sozBak(A, o) { for (const [i, [t, L]] of (A.soz || []).entries()) { const n = this.i + '.' + i; if (this.dedi.has(n)) continue; const s = typeof t === 'string' ? t[0] : ''; if (s ? s === 'k' ? this.adimKalan() <= +t.slice(1) && this.at > 1 && (!A.dalga || this.dal >= A.dalga.length) && this.adimKalan() > 0 : s === 'd' ? this.dal >= +t.slice(1) : (this.sinG || 0) >= +t.slice(1) : Array.isArray(t) ? uz(o.x, o.z, t[0], t[1]) < t[2] : this.at >= t) { this.dedi.add(n); if (telsiz.sira < 2) telsiz.de(L); return; } } }
  /** adıma girer; tekrar: ölüm sonrası, ara sahne ve kayıt yok */
  gir(i, tekrar) {
    this.i = i; this.no++; const A = this.A; this.at = 0; this.il = 0; this.dal = 0; this.sayac = A.sure; this.aldi = null; this.kul = null; this.yap = (A.kullan || []).map(k => ({ ...k })); for (const b of [...this.iz]) { b.h?.removeFromParent(); } this.iz = [];
    W.kusatma = A.kusatma ? 1 : 0; W.alan = A.alan || null; this.arkadas(A.demir, [W.oyuncu.x, W.oyuncu.z], A.poyraz); this.karart(Array.isArray(A.karart) ? 1 : A.karart ?? this.B.karart ?? 1); this.sinG = 0; this.ik = 0; if (this.D && !A.git_) { this.D.git(); this.D.calis = 0; } W.kor = A.kor;
    if (!tekrar) this.kayitYap(); const bas = () => {
      for (const d of A.dusman || []) this.dogDus(d); for (const s of A.silah || []) if (!W.yerde.some(y => y.sabit && y.ad === s[0])) silahKoy(...s); A.kur?.(this, tekrar); W.hud.gorev(A.ad, A.yazi); if (!tekrar) { W.hud.duyuru(A.ad); if (i) W.hud.bilgi('Kontrol noktası'); } if (A.telsiz && !tekrar) telsiz.de(A.telsiz);
      if (A.git) this.g = this.bolge(A.git[0], A.git[1], A.git[2] || 1.8, YES); else this.g = null; for (const k of this.yap) k.b = this.bolge(k.x, k.z, k.r || 1.5); this.hazir = 1;
    }; this.hazir = 0; if (A.sinema && !tekrar) sinema(typeof A.sinema === 'function' ? A.sinema(this) : A.sinema, bas); else bas();
  }
  dogDus([tur, x, z, o]) { const F = W.harita.f, [X, Z] = F.it(x, z, .4), d = new Dusman(tur, X, Z, o); if (o?.dur) d.sabitDur = 1; if (o?.cift) d.cift = 1; d.adimNo = this.i; W.dusman.push(d); return d; }
  kayitYap() {
    const o = W.oyuncu, S = o.S.map(s => { const m = Math.max(s.yedek, Math.min(s.S.y, Math.round(s.S.s * (this.B.kit ? 0 : 1.5)))); return [s.ad, s.ek, s.mermi || Math.min(s.S.s, m), m]; }); this.S = S; this.el = o.i; this.bs = [Math.max(1, o.bomba), o.sis]; this.sag = W.dusman.filter(d => !d.oldu).map(d => [d.tur, d.ev[0], d.ev[1], { dur: d.sabitDur }]);
    (kayit.hikaye ??= {})[this.B.id] = { i: this.i, S, el: this.el, bomba: this.bs[0], sis: this.bs[1], olum: this.olum, t: Math.round(this.t), dosya: [...this.dosya] }; kaydet();
  }
  /** son kontrol noktasına döner */
  geri(neden) {
    if (W.bitti) return; this.no++; telsiz.sus(); const kk = kayit.hikaye?.[this.B.id]; if (kk) { kk.olum = this.olum; kaydet(); } for (const d of W.dusman) d.sil(); W.dusman = []; for (const b of W.bomba) b.m.removeFromParent(); W.bomba = []; W.alev = []; W.hud.sifirla(); W.hud.kullan(null); W.patronVur = null; yerTemizle(false); this.arkadas(0); const A = this.A; this.oyuncuKoy(A);
    this.gir(this.i, 1); const o = W.oyuncu; for (const s of this.sag || []) if (uz(s[1], s[2], o.x, o.z) > 12) this.dogDus(s); W.hud.soldur(0); W.hud.duyuru(neden || A.ad, neden ? '' : 'Kontrol noktasından devam'); W.sarsinti = 0;
  }
  belge(e) { this.dosya.add(e.no); const n = this.dosya.size; W.hud.bilgi(`Gizli dosya ${n}/${this.B.dosya.length}`, true); telsiz.de([['', this.B.dosya[e.no][2]]]); const k = kayit.hikaye?.[this.B.id]; if (k) { k.dosya = [...this.dosya]; kaydet(); } }
  /** duraklat menüsünden: ölüm gibi sayılır */
  don() { if (W.sin || this.bt || W.oyuncu.oldu || this.i < 0) return; this.olum++; this.geri(); }
  silahAldi(ad) { this.aldi = ad; }
  adimKalan() { return W.dusman.filter(d => !d.oldu).length; }
  guncel(dt) {
    super.guncel(dt); this.karGuncel(dt); if (this.bekleyen !== undefined) { if (!this.paket && (this.sesT += dt) < 3) return; /* sesler insin */ const i = this.bekleyen; this.bekleyen = undefined; this.gir(i); return; } const A = this.A, o = W.oyuncu; if (!this.hazir || this.bt || o.oldu) { W.hud.kullan(null); return; } this.at += dt;
    while (A.dalga && this.dal < A.dalga.length && this.at >= A.dalga[this.dal][0]) for (const d of A.dalga[this.dal++][1]) this.dogDus([d[0], d[1], d[2], { hucum: 1, ...d[3] }]);
    const dalgaBit = !A.dalga || this.dal >= A.dalga.length; if (A.temizle) { this.iz = this.iz.filter(i => !i.d); const L = W.dusman.filter(d => !d.oldu); if (dalgaBit && L.length <= 4) for (const d of L) this.iz.push({ d, get x() { return d.x; }, get z() { return d.z; }, r: 0, dus: 1 }); }
    // mermi tamamen biterse bölüm kilitlenmesin: yakına bir tüfek düşer
    if (o.S.some(s => s.mermi + s.yedek > 0) || W.yerde.some(y => uz(y.d.m.position.x, y.d.m.position.z, o.x, o.z) < 14)) this.bosT = 0; else if ((this.bosT = (this.bosT || 0) + dt) > 2.5) { this.bosT = -8; const F = W.harita.f; for (const a of [2.6, -2.6, Math.PI, 1.6, -1.6, 0]) { const [x, z] = F.it(o.x + Math.sin(o.nisan + a) * 2.4, o.z + Math.cos(o.nisan + a) * 2.4, .4); if (a && !F.gorur(o.x, 1, o.z, x, 1, z, false)) continue; silahKoy('ak', x, z, 60); W.hud.bilgi('Cephane bitti: yanında bir tüfek var', true); break; } }
    if (A.karart?.[0] <= this.at && W.harita.karK.k !== A.karart[1]) { this.karart(A.karart[1]); ses.cal('kapi', .7); }
    this.sozBak(A, o); if (A.ikili && !this.ik) { const L = W.dusman.filter(d => d.cift), k = L.filter(d => !d.oldu); if (this.D) this.D.sus = k.length === 2 && !k.some(d => d.durum === 'savas') ? 1 : 0; if (k.length < L.length && this.D && !this.D.oldu) { this.ik = 1; if (k[0]) { const D = this.D, d = k[0]; D.nisan = D.asker.kalca = Math.atan2(d.x - D.x, d.z - D.z); W.sonra(.12, () => { if (d.oldu) return; atisYap(D, D.nisan, 0, 1.4, 0, 1); d.vur(999, { x: d.x, y: 1.5, z: d.z, dx: Math.sin(D.nisan), dz: Math.cos(D.nisan), kim: D }); telsiz.de(A.ikili); }); } } }
    if (A.sinyal) { const u = uz(o.x, o.z, ...A.sinyal); this.sinG = clamp(1 - (u - 1.5) / 34, 0, 1) ** 1.6; if ((this.sinT = (this.sinT || 0) - dt) <= 0) { this.sinT = .12 + (1 - this.sinG) * 1.5; ses.bip(620 + this.sinG * 700, .05, .035); } }
    // elle yapılan işler
    const b = this.yap.find(k => !k.ok && this.icinde(k.b)); W.hud.kullan(b ? b.ad : null, b ? this.il : 0); if (b && girdi.etkilesim && Math.hypot(o.vx, o.vz) < 1.5) { this.il += dt / (b.sn || 1.6); if ((this.sT = (this.sT || 0) - dt) < 0) { this.sT = .42; ses.cal('tik', .5); } if (this.il >= 1) { this.il = 0; b.ok = 1; this.bolgeSil(b.b); ses.cal('kapi', .6); b.ol?.(this); if (b.telsiz) telsiz.de(b.telsiz); } } else this.il = Math.max(0, this.il - dt);
    if (this.sayac !== undefined) { const e = Math.ceil(this.sayac); this.sayac -= dt; if (Math.ceil(this.sayac) !== e && this.sayac < 10) ses.bip(980, .07, .06); if (this.sayac <= 0) { this.hazir = 0; A.bitince?.(this); W.hud.soldur(1); this.sonra(1.6, () => this.geri(A.gec || 'Süre doldu')); return; } }
    A.guncel?.(this, dt); if ((!A.temizle || dalgaBit && !this.adimKalan()) && (!A.dayan || this.at >= A.dayan) && (!A.git || this.icinde(this.g)) && this.yap.every(k => k.ok) && (!A.kosul || A.kosul(this))) this.gec();
  }
  gec() {
    const A = this.A; W.hud.kullan(null); this.kapiAc(A.ac, 1); A.son?.(this); if (A.bitis) telsiz.de(A.bitis); W.oyuncu.can = Math.min(100, W.oyuncu.can + 30); ses.cal('al', .6); if (this.i + 1 < this.B.adim.length) { this.gir(this.i + 1); return; }
    this.bt = 1; this.hazir = 0; W.sessiz = 1; for (const b of this.iz) b.h?.removeFromParent(); this.iz = []; const bit = () => { if (kayit.hikaye) delete kayit.hikaye[this.B.id]; W.kazan(); }; if (this.B.son) this.sonra(A.bekle ?? .8, () => { telsiz.sus(); sinema(typeof this.B.son === 'function' ? this.B.son(this) : this.B.son, bit); }); else bit();
  }
  yildiz() { return 1 + (this.dosya.size >= this.B.dosya.length) + (this.olum === 0); }
  yildizYazi() { return `Gizli dosya ${this.dosya.size}/${this.B.dosya.length}. İkinci yıldız: bütün dosyaları bul. Üçüncü yıldız: hiç ölmeden bitir.`; }
  isaretler() { return W.kor ? [] : this.iz; }
  skor() { const A = this.A; if (!A) return ''; if (A.sinyal) return `SİNYAL %${Math.round((this.sinG || 0) * 100)}`; if (this.sayac !== undefined) return `SÜRE ${Math.max(0, this.sayac).toFixed(1)}`; if (A.dayan && this.at < A.dayan) return `${A.dayanAd || 'DAYAN'} ${Math.ceil(A.dayan - this.at)}`; if (this.yap.length > 1) return `${A.sayAd || 'TAMAM'} ${this.yap.filter(k => k.ok).length}/${this.yap.length}`; return A.temizle ? `DÜŞMAN ${this.adimKalan()}` : `HEDEF ${this.i + 1}/${this.B.adim.length}`; }
}
for (const [n, B] of BOLUM.entries()) GOREV.push({ id: B.id, hik: 1, no: n + 1, ad: B.ad, yer: B.yer, harita: B.harita, isik: B.isik, zor: B.zor ?? .46, z: 0, yazi: B.yazi, S: class extends Hikaye { constructor(s, g) { super(B, g?.devam); } } });
