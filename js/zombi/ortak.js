// Zombi modu arkadaşlarla: ortak kaçış, ortak merkez, aynı arabada yolculuk. Zombileri ev sahibi yönetir.
import { W } from '../dunya.js';
import { uz } from '../cekirdek.js';
import { GOREV } from '../gorev.js';
import { OrtakKat, y2, AG_MOD } from '../ortak.js';
import { ag } from '../ag.js';
import { Kacis } from './kacis.js';
import { Merkez } from './merkez.js';
import { ZKukla } from './kukla.js';
import { YAPI, MALZEME, RENKLER, kamp, kampKaydet } from '../zkayit.js';

const f = ag.say;
/** ev sahibinin merkezi: odadan gelen veri olduğu için her alan denetlenir */
function kampTemiz(k) {
  const m = {}; for (const a in MALZEME) m[a] = f(k?.m?.[a], 0, 1e6) | 0; const A = k?.araba || {};
  return { m, yapi: (Array.isArray(k?.yapi) ? k.yapi : []).filter(y => Array.isArray(y) && Object.hasOwn(YAPI, y[0]) && y.slice(1, 4).every(Number.isFinite)).slice(0, 600).map(y => [y[0], f(y[1], -30, 30), f(y[2], -30, 30), y[3] & 3]), araba: { n: f(A.n, 0, 5) | 0, renk: f(A.renk, 0, RENKLER.length - 1) | 0 } };
}

/** iki modun ortak kısmı: olay iletileri, zombi kuklası, koltuklar */
const OdaKat = Taban => class extends OrtakKat(Taban) {
  constructor(s, g) {
    super(s, g); this.kolt = {}; this.bagla();
    { const isir = ag.dinle.vur; ag.dinle.vur = m => { const o = W.oyuncu, c = o.can; isir(m); if (W.gorev === this && o === W.oyuncu && o.can < c) this.isirdi(o, W.dusman.find(d => d.no === m.dn)?.T.bul || 6); }; }
    this.bag({ zo: m => { if (m.o && typeof m.o === 'object') this.olay(m.o, m.k | 0); }, geldim: m => { if (this.ev) ag.yolla({ t: 'sk', he: m.k, ...this.durumTam() }); }, zA: m => { const c = this.araba; if (c?.sofor?.kimlik === m.k && Array.isArray(m.d)) c.uzakAl(m.d.map(v => f(v, -1e4, 1e4))); } });
    const o = W.oyuncu; [o.x, o.z] = W.harita.f.it(o.x + [0, -.9, .9, 0][ag.ben % 4], o.z + [0, 1.1, 1.1, 2][ag.ben % 4], .4); this.boya(); this.dogYolla();
  }
  get kisi() { return ag.oy.length; }
  yay(o) { ag.yolla({ t: 'zo', o }); }
  kuklaYap(o) { return new ZKukla(o); }
  olay(o, k) {
    const q = this.K.get(k); if (o.k === 'bin') { if (this.ev) this.koltukVer(k); } else if (o.k === 'otur') { if (k === 0) this.oturt_(o.id, o.r); } else if (o.k === 'in') { if (q) this.indi_(q); } else if (o.k === 'ahas') { if (this.araba?.sofor === W.oyuncu) this.araba.hasar(f(o.h, 0, 40)); }
    else if (o.k === 'el' && q && !q.oldu) { const b = o.a === 'bicak'; q.asker.tumOyna(b ? 'bicak' : 'tamir', { gir: 14, yeniden: true, dongu: !b, hiz: b ? 1.5 : 1.3 }); if (b) this.elBicak(q); W.sonra(b ? .8 : 1.8, () => { if (q.silindi || q.oldu) return; q.asker.tumBirak(8); if (b) this.elBicak(q, 1); }); }
  }
  // --- araba: koltuğu ev sahibi dağıtır, sürücünün cihazı arabayı yürütür
  arabaBin() { if (this.ev) this.koltukVer(ag.ben); else this.yay({ k: 'bin' }); }
  kim_(id) { return id === ag.ben ? W.oyuncu : this.K.get(id); }
  koltukVer(id) { const c = this.araba, o = this.kim_(id); if (!c?.surulur || c.batik || !o || o.oldu || o.arabada) return; let r = 0; while (Object.values(this.kolt).includes(r)) r++; if (r > 3 || r && !c.sofor) return; this.kolt[id] = r; this.yay({ k: 'otur', id, r }); this.oturt_(id, r); }
  oturt_(id, r) { const c = this.araba, o = this.kim_(id); if (!c || !o || o.oldu || o.arabada) return; r = f(r, 0, 3) | 0; if (o === W.oyuncu) { this.ac?.(''); c.bin(o, r); } else { o.arabada = c; o.koltuk = r; if (!r) { c.sofor = o; c.kalk(); } o.asker.tumOyna('sur', { gir: 12, dongu: true, yeniden: true }); if (o.asker.silah) o.asker.silah.visible = false; } }
  /** ben indim */
  indim() { delete this.kolt[ag.ben]; this.yay({ k: 'in' }); }
  /** arkadaş indi ya da ayrıldı */
  indi_(k) { delete this.kolt[k.kimlik]; const c = k.arabada; if (!c) return; k.arabada = null; if (c.sofor === k) { c.sofor = null; c.v = 0; c.dur(); } k.asker.tumBirak(9); k.asker.kok.rotation.set(0, 0, 0); if (k.asker.silah) k.asker.silah.visible = true; }
  at_(k) { if (k.arabada) this.indi_(k); super.at_(k); }
  arabaYolla(dt) { const c = this.araba; if (c?.sofor !== W.oyuncu || (this.zaT = (this.zaT || 0) - dt) > 0) return; this.zaT = .05; ag.hizli({ t: 'zA', d: [y2(c.x), y2(c.z), y2(c.a), y2(c.v), y2(c.d), Math.round(c.can), c.batik ? 1 : 0] }); }
  arabaTam() { const c = this.araba; return c && { d: [c.x, c.z, c.a, 0, 0, c.can, c.batik ? 1 : 0], k: this.kolt }; }
  arabaKur_(a) { const c = this.araba; if (!c || !Array.isArray(a?.d)) return; c.uzakAl(a.d.map(v => f(v, -1e4, 1e4)), 1); if (a.k && typeof a.k === 'object') for (const id in a.k) this.oturt_(+id, a.k[id]); }
  don_(x, z, can) { const e = W.oyuncu, o = super.don_(x, z, can); Object.assign(o, { canTam: e.canTam, nefes: 60, sargi: e.sargi, bul: Math.min(40, e.bul || 0) }); return o; }
  agVur(o, h, H) { ag.yolla({ t: 'vur', he: o.kimlik, dn: H.kim.no, h, dx: y2(H.dx), dz: y2(H.dz), x: y2(H.x), y: 1.25, z: y2(H.z), kafa: 0, p: 0, g: 0, s: -1 }); }
  selamla() { if (this.selam) return; this.selam = 1; if (!this.ev) ag.yolla({ t: 'geldim', he: 0 }); }
};

export class OrtakKacis extends OdaKat(Kacis) {
  /** çemberde ekipten biri var mı */
  varan(b) { return this.oyuncular().some(o => uz(o.x, o.z, b.x, b.z) < b.r); }
  /** sürücü oturdu; geride kalan 12 saniyeden çok bekletmez */
  bindiler() { if (!this.araba.sofor) { this.binS = 0; return false; } this.binS ||= W.t; return this.oyuncular().every(o => o.arabada) || W.t - this.binS > 12; }
  adimla(i) { if (this.ev) super.adimla(i); }
  olay(o, k) {
    super.olay(o, k); if (o.k === 'ara') { const a = W.harita.ara.find(a => a.no === o.no); if (a) this.yagmala(a, true); } else if (o.k === 'top') this.topla(o.j | 0); else if (o.k === 'kir') { const b = this.barikat?.[o.n]; if (b) this.barKir(b); } else if (o.k === 'adim') { if (k === 0) this.yetis(o.i | 0); }
    else if (o.k === 'cal' && o.i === this.i && this.a.kullan) { this.calisti(this.a, this.n[this.a.kullan.yer]); this.adimla(this.i + 1); }
  }
  yetis(i) { if (this.ev || W.bitti) return; while (this.i < i && this.i < this.A.length - 1) this.ilerle(this.i + 1); }
  ilerle(i) { const e = this.i; super.ilerle(i); if (e >= 0 && this.i !== e && W.oyuncu.oldu) { const L = this.oyuncular(), o = W.oyuncu; if (L.length) { const y = L.reduce((a, b) => uz(a.x, a.z, o.x, o.z) < uz(b.x, b.z, o.x, o.z) ? a : b); this.don_(y.x + .7, y.z + .5, 60); W.hud.bilgi('Ekibin seni ayağa kaldırdı', true); } } }
  oldum() { W.hud.duyuru('DÜŞTÜN', this.ayakta() ? 'Arkadaşın yanına gelip seni kaldırabilir' : ''); }
  durumTam() { return { i: this.i, dy: this.dy, ara: W.harita.ara.filter(a => a.bos).map(a => a.no), par: (this.par || []).filter(p => p.al).map(p => p.j), kir: (this.barikat || []).map((b, n) => b.kir ? n : -1).filter(n => n >= 0), ar: this.arabaTam() }; }
  skAl(m) {
    if (this.ev) return; if (Array.isArray(m.ara)) for (const a of W.harita.ara) if (m.ara.includes(a.no) && !a.bos) this.yagmala(a, true); if (Array.isArray(m.par)) for (const j of m.par) this.topla(j | 0); if (Array.isArray(m.kir)) for (const n of m.kir) if (this.barikat?.[n]) this.barKir(this.barikat[n]);
    this.yetis(m.i | 0); if (Number.isFinite(m.dy) && this.a.dayan && Math.abs(m.dy - this.dy) > .7) this.dy = m.dy; if (m.ar) this.arabaKur_(m.ar); if (m.ara && this.i > 0) { const L = this.oyuncular().filter(o => o !== W.oyuncu); if (L.length) { const o = W.oyuncu;[o.x, o.z] = W.harita.f.it(L[0].x + .8, L[0].z + .6, .4); this.dogYolla(); W.kesme(); } }
  }
  kazandi() { ag.yolla({ t: 'bit', y: 1 }); this.bitAl({ y: 1 }); }
  bitAl(m) { if (W.bitti) return; W.bitti = true; this.yen = !!m.y; if (this.yen) { W.hud.duyuru('BAŞARDINIZ'); const s = GOREV[GOREV.findIndex(g => g.id === this.g.id) + 1]; if (this.ev && s?.zom) W.sonra(1.3, () => ag.odaYaz(ag.mod, AG_MOD.zombi.acik(s.id) || s.no === this.g.no + 1 && !s.araba ? s.id : 'zm')); } W.sonra(1.4, () => W.agBitti()); }
  sonuc() { return { kazandi: !!this.yen, baslik: this.yen ? 'Bölüm tamam' : 'Ekip düştü', satir: [['Ekip', ag.oy.map(o => o.ad).join(', ') || '-']] }; }
  olen(d) { if (this.ev) super.olen(d); }
  guncel(dt) {
    this.durumYolla(dt); this.selamla(); this.arabaYolla(dt); super.guncel(dt); if (!this.ev || W.bitti) return; this.dusmanYolla(dt); if ((this.skT = (this.skT || 0) - dt) <= 0) { this.skT = 2; ag.yolla({ t: 'sk', i: this.i, dy: this.dy }); }
    if (this.ayakta()) this.dusT = 0; else if ((this.dusT = (this.dusT || 0) + dt) > 2.5) { ag.yolla({ t: 'bit', y: 0 }); this.bitAl({ y: 0 }); }
  }
}

export class OrtakMerkez extends OdaKat(Merkez) {
  get uzak() { return this.uz_ ??= this.ev ? null : kampTemiz(this.g.kmp); } set uzak(v) { this.uz_ = v; }
  degisti() { ag.yolla({ t: 'sk', kmp: kamp() }); }
  durumTam() { return { kmp: kamp(), ar: this.arabaTam() }; }
  iste(m) { if (this.ev) super.iste(m); else this.yay({ ...m, is: m.k, k: 'iste' }); }
  olay(o, k) {
    super.olay(o, k); if (o.k !== 'iste' || !this.ev) return; if (o.is === 'ver') { const m = kamp().m, L = []; for (const a in MALZEME) { const n = f(o.m?.[a], 0, 10) | 0; if (n) { m[a] += n; L.push(`${n} ${MALZEME[a].toLocaleLowerCase('tr')}`); } } if (!L.length) return; W.hud.bilgi(`${ag.ad(k)} verdi: ${L.join(', ')}`, 1); this.kaydet(); this.ciz(); this.degisti(); }
    else this.uygula({ k: o.is, t: String(o.t), x: f(o.x, -30, 30), z: f(o.z, -30, 30), r: o.r | 0 }, false);
  }
  skAl(m) { if (this.ev) return; if (m.kmp) { const e = this.uzak.araba, y = this.uzak = kampTemiz(m.kmp); if (e.n !== y.araba.n || e.renk !== y.araba.renk) this.arabaD = 1; this.dizi(); this.ciz(); } if (m.ar) this.arabaKur_(m.ar); }
  /** misafir kendi çantasından ortak depoya aktarır */
  ver() { const k = kamp().m, m = {}, L = []; for (const a in MALZEME) { const n = Math.min(10, k[a]); if (n) { k[a] -= n; m[a] = n; L.push(`${n} ${MALZEME[a].toLocaleLowerCase('tr')}`); } } if (!L.length) { W.hud.bilgi('Verecek malzemen yok'); return; } kampKaydet(); this.yay({ k: 'iste', is: 'ver', m }); W.hud.bilgi('Verdin: ' + L.join(', '), 1); this.ciz(); }
  ekBar() { return this.ev ? `<button class="btn kucuk" data-m data-oda>Odaya dön${this.tus('M')}</button>` : `<button class="btn kucuk" data-m data-ver>Malzeme ver${this.tus('M')}</button>`; }
  odaya() { ag.yolla({ t: 'bit' }); this.bitAl(); }
  bitAl() { if (W.bitti) return; W.bitti = true; ag.oyunda = false; W.girdiSifir?.(); W.E.oda(); }
  sonuc() { return { kazandi: false, baslik: 'Merkez', satir: [] }; }
  guncel(dt) { this.durumYolla(dt); this.selamla(); this.arabaYolla(dt); super.guncel(dt); }
}
