// Kaçış bölümleri: adım adım orman, sonunda temiz bölge
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, clamp, uz, rnd, kayit } from '../cekirdek.js';
import { girdi } from '../girdi.js';
import { ses } from '../ses.js';
import { esyaGeo, esyaMal } from '../modeller.js';
import { telsiz } from '../sinema.js';
import { Hayat, donguBasla } from './hayat.js';
import { Zombi } from './zombi.js';
import { ADIM } from './bolum.js';
import { Araba } from './araba.js';
import { kamp, kampKaydet, MALZEME } from '../zkayit.js';

const SOZ = {
  z1: [['Telsiz', 'Beni duyan varsa: temiz bölge doğuda. Işıklı kapıyı ara.'], ['Telsiz', 'Koşma. Sesi duyan peşine düşer.']],
  z2: [['Telsiz', 'Kapının elektriği kesik. Kampta bir jeneratör var.']],
  z3: [['Telsiz', 'Köprü çöktü. Bataklığa girme, dibi yok.']],
  z4: [['Telsiz', 'Tepedeki telsizi açarsan konvoyu çağırabiliriz.']],
  z5: [['Telsiz', 'Yol açık değil. Durma, ezip geç.']]
};
const TURLER = n => ['zAksak', 'zAksak', 'zKosar', 'zAksak', n > 8 ? 'zKosar' : 'zAksak', n > 14 && n % 9 === 0 ? 'zDev' : 'zAksak'][n % 6];

export class Kacis extends Hayat {
  constructor(s, g) {
    super(g); this.n = W.harita.nokta; this.A = ADIM[g.id]; this.i = -1; this.suruL = []; this.gelen = 0; this.sonGel = 40; this.kes = 0; const n = this.n; if (this.ev !== false) { for (const [t, x, z, dur] of n.zombi) W.dusman.push(new Zombi(t, x, z, { dur })); this.gezgin((n.ek || 0) + 3 * ((this.kisi || 1) - 1)); } W.fark = W.Z.hasar > 1 ? 1.25 : W.Z.hasar < .8 ? .75 : 1; W.oyuncuOldu = () => { W.kaybetN = 'Zombilere yenildin'; W.sonra(2.6, () => W.kaybet('Zombilere yenildin')); };
    this.toplaKur(); if (n.araba) { const c = g.ab || kamp().araba; this.araba = W.araba = new Araba(n.araba[0], n.araba[1], n.araba[2], c); this.barikat = n.engel.map(([x, z, a]) => { const k = W.harita.f.ekle(x, z, 1.3, .35, 1.3, { a, tip: 'tahta', siperYok: 1 }), m = [-1, 1].map(s => { const m = new T.Mesh(esyaGeo('zBarikat'), esyaMal); m.position.set(x + Math.cos(a) * s * .0, 0, z); m.rotation.y = a; m.castShadow = true; if (s > 0) W.sahne.add(m); W.gec.push(m); return m; })[1]; return { x, z, k, m }; }); this.suruX = -142; }
    for (const a of W.harita.ara) if (a.e || a.tur) this.parilti(a); telsiz.de(SOZ[g.id] || []); this.ilerle(0);
  }
  /** aranabilir yerin üstünde küçük ışıltı */
  parilti(a) { const s = new T.Sprite(Kacis.pir ??= new T.SpriteMaterial({ map: isikDoku(), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, color: 0xffd890, opacity: .75, fog: false })); s.position.set(a.x, 1.25, a.z); s.scale.setScalar(.42); s.renderOrder = 5; W.sahne.add(s); W.gec.push(s); a.isik = s; }
  /** patika çevresine dağılan zombiler: her oyunda başka yerde */
  gezgin(n) { const h = W.harita, b = this.n.bas; for (let i = 0, k = 0; i < 300 && k < n; i++) { const x = rnd(-h.w / 2 + 2, h.w / 2 - 14), z = rnd(-h.d / 2 + 2, h.d / 2 - 2), u = h.yolUz(x, z); if (u < 1.5 || u > 10 || uz(x, z, b[0], b[1]) < 17 || h.f.dolu(x, z, .5) || h.suda(x, z, 1)) continue; W.dusman.push(new Zombi(k % 5 === 4 ? 'zKosar' : 'zAksak', x, z, { dur: ['gez', 'gez', 'dur', 'ye'][k % 4] })); k++; } }
  toplaKur() { const A = this.A.find(a => a.topla)?.topla; if (!A) return; this.par = this.n[A.yer].map(([x, z], j) => { const g = esyaGeo(A.esya), m = new T.Mesh(g, esyaMal), s = A.s || .8; m.scale.setScalar(s); m.position.set(x, .03 - g.boundingBox.min.y * s, z); m.rotation.y = j; m.castShadow = true; W.sahne.add(m); W.gec.push(m); return { x, z, m, j }; }); this.bul = 0; }
  get a() { return this.A[this.i]; }
  ilerle(i) {
    if (i <= this.i || i >= this.A.length || W.bitti) return; const e = this.a; if (e?.dayan) W.kusatma = 0; if (e?.kopru) this.kopruKur(); if (e?.ac) this.kapiAc(e.ac); if (e?.son) W.hud.duyuru('BAŞARDIN', e.son); this.i = i; const a = this.a, y = a.yazi.split('|'); for (const b of [...this.iz]) if (b.h) this.bolgeSil(b); this.iz = []; W.hud.gorev(a.ad, y[girdi.dokun ? y.length - 1 : 0]); if (i) ses.cal('al', .6);
    if (a.git) this.b = this.bolge(...a.git, 0xffb347); if (a.cikis) { const c = this.n.cikis; this.b = this.bolge(c[0], c[1], c[2], 0x6fe39a); } if (a.topla) for (const p of this.par) this.iz.push({ x: p.x, z: p.z, r: 0, p }); if (a.kullan) { const p = this.n[a.kullan.yer]; this.b = this.bolge(p[0], p[1], 1.3); } if (a.bin) this.iz.push(this.araba); if (a.dayan) { this.dy = a.dayan; this.suruL = Array.from({ length: Math.round(a.suru * (this.kisi || 1) ** .6) }, (_, k) => TURLER(k)); this.suruA = a.dayan * .86 / this.suruL.length; this.suruT = 1.5; W.kusatma = 1; ses.yer('zcig1', this.b?.x ?? W.oyuncu.x, (this.b?.z ?? W.oyuncu.z) - 14, 1, { yakin: 14, uzak: 60 }); }
  }
  adimla(i) { if (i <= this.i) return; this.yay?.({ k: 'adim', i }); this.ilerle(i); }
  kapiAc(ad) { W.harita.kapilar?.[ad]?.ac((x, z) => { ses.yer('zkapi', x, z, 1.1, { yakin: 14, uzak: 60 }); W.hud.duyuru('KAPI AÇILDI', 'Işıklı kapıya koş'); }); }
  kopruKur() { const h = W.harita, F = h.f, [x, z] = h.kopruYeri, s = h.B.su, e = this.n.suE; F.cikar(e); const L = h.d / 2 + 1, w = s[2] / 2 - .3; for (const y of [-1, 1]) { const a = y < 0 ? -L : z + 1.05, b = y < 0 ? z - 1.05 : L; F.ekle(s[0], (a + b) / 2, w, (b - a) / 2, .5, { tip: 'tahta', siperYok: 1 }); F.tara(s[0], (a + b) / 2, (b - a) / 2 + 2); } F.tara(s[0], z, 6); const g = esyaGeo('zKopru'), m = new T.Mesh(g, esyaMal); m.rotation.y = PI / 2; m.scale.set(.9, 1, (s[2] + 1.6) / 6.2); m.position.set(x, .0, z); m.castShadow = m.receiveShadow = true; W.sahne.add(m); W.gec.push(m); this.kopruM = m; }
  gorevIs() {
    const a = this.a, o = W.oyuncu; if (o.arabada) return null; if (a.topla) { const p = this.par.find(p => !p.al && uz(p.x, p.z, o.x, o.z) < 1.7 && this.uzanir(p.x, p.z)); if (p) return { k: 'top' + p.j, ad: a.topla.ad.toLocaleUpperCase('tr') + ' AL', sn: .9, ses: 3, yap: () => { this.yay?.({ k: 'top', j: p.j }); this.topla(p.j); } }; }
    if (a.kullan) { const p = this.n[a.kullan.yer]; if (uz(p[0], p[1], o.x, o.z) < 2) return { k: 'kul' + this.i, ad: a.kullan.ad, sn: a.kullan.sn, ses: a.kullan.cekic ? a.kullan.ses : 4, sur: () => { if (a.kullan.cekic) { if ((this.ckT ?? -9) < W.t - .55) { this.ckT = W.t; ses.cal('cekic' + (1 + Math.random() * 2 | 0), .8, { hiz: rnd(.92, 1.08) }); } } else if ((this.ckT ?? -9) < W.t - .8) { this.ckT = W.t; ses.cal('ara1', .5); } }, yap: () => { this.calistir(a, p); } }; }
    if (this.araba && !this.araba.batik && uz(this.araba.x, this.araba.z, o.x, o.z) < 3) return { k: 'bin', ad: 'BİN', sn: 0, yap: () => this.arabaBin ? this.arabaBin() : this.araba.bin(o) }; return null;
  }
  calistir(a, p) { this.yay?.({ k: 'cal', i: this.i }); this.calisti(a, p); this.adimla(this.i + 1); }
  calisti(a, p) { if (a.kullan.dongu) { ses.yer('mars', p[0], p[1], .9, { yakin: 10, uzak: 40 }); this.jen = donguBasla(a.kullan.dongu, .5); this.jenP = p; } if (a.kullan.ses > 20) W.gurultu(p[0], p[1], a.kullan.ses, W.oyuncu); }
  topla(j) { const p = this.par[j]; if (!p || p.al) return; p.al = 1; p.m.removeFromParent(); this.bul++; ses.cal('al', .8); this.iz = this.iz.filter(b => b.p !== p); const A = this.A.find(a => a.topla), n = A.topla.n; W.hud.bilgi(`${A.topla.ad} ${this.bul}/${n}`, 1); if (this.bul >= n && this.a === A) this.adimla(this.i + 1); }
  /** hayattaki herkes çıkışta mı */
  hepsiCikista() { const b = this.b, L = [W.oyuncu, ...W.dost].filter(o => !o.oldu); return L.length && L.every(o => uz(o.x, o.z, b.x, b.z) < b.r + (o.arabada ? 3 : .6)); }
  guncel(dt) {
    super.guncel(dt); const a = this.a, o = W.oyuncu; if (this.jen) this.jen.duzey(clamp(1 - uz(o.x, o.z, ...this.jenP) / 34, 0, 1) * .55); for (const x of W.harita.ara) if (x.isik && !x.bos) x.isik.visible = uz(x.x, x.z, o.x, o.z) < 13; if (this.araba) this.arabaGuncel(dt, o); if (!this.kurtar?.(dt)) this.etkiles(dt, this.isSec(() => this.gorevIs())); if (this.bt) return;
    if (a.git && this.varan(this.b)) this.adimla(this.i + 1); else if (a.bin && this.bindiler()) this.adimla(this.i + 1); else if (a.dayan) this.dayan(dt); else if (a.cikis && this.ev !== false) { if (this.hepsiCikista()) { this.bt = 1; this.kazandi(); return; } } if (a.cikis && W.dost.length && !o.oldu && uz(o.x, o.z, this.b.x, this.b.z) < this.b.r && !this.hepsiCikista() && W.t - (this.bkT ?? -9) > 5) { this.bkT = W.t; W.hud.bilgi('Arkadaşlarını bekle'); }
    if (this.ev === false || a.dayan || W.bitti) return; // orman boş durmaz: oyalanana ormanın içinden gelen olur
    this.sonGel -= dt; if (this.sonGel <= 0 && this.kalan() < 26 && this.gelen < 12 && !this.araba) { this.sonGel = rnd(30, 46) / (W.fark || 1); this.gelen++; const d = this.surule(this.gelen % 4 === 3 ? 'zKosar' : 'zAksak', null, { hucum: 0, sag: this.n.cikis[0] - 8 }); if (d) { d.durum = 'ara'; d.bil = [o.x + rnd(-6, 6), o.z + rnd(-6, 6)]; d.aramaT = 20; } }
  }
  varan(b) { const o = W.oyuncu; return !o.oldu && uz(o.x, o.z, b.x, b.z) < b.r; } bindiler() { return !!W.oyuncu.arabada; }
  kazandi() { W.kazan(); }
  dayan(dt) { const e = Math.ceil(this.dy); this.dy -= dt; if (Math.ceil(this.dy) !== e && this.dy < 5 && this.dy > 0) ses.bip(620, .07, .05); if (this.dy <= 0) { if (this.ev !== false) this.adimla(this.i + 1); return; } if (this.ev === false) return; this.suruT -= dt; if (this.suruL.length && this.suruT <= 0) { if (this.kalan() >= (W.kal.en || 9) + 5) { this.suruT = 1; return; } this.suruT = this.suruA * rnd(.6, 1.4); this.surule(this.suruL.shift(), this.n.dogus); } }
  /** araba bölümü: ilerideki sürü, kırılan barikatlar */
  arabaGuncel(dt, o) {
    const c = this.araba; c.guncel(dt); for (const b of this.barikat) if (!b.kir && !c.sofor?.kukla && uz(b.x, b.z, c.x, c.z) < 3.1 && Math.abs(c.v) > 4.5) { this.barKir(b); c.v *= .72; W.sars(.5); this.yay?.({ k: 'kir', n: this.barikat.indexOf(b) }); }
    if (this.ev === false || !this.a?.suruYol) return; const on = Math.max(o.x, c.x); if (on > this.suruX && on < 128) { this.suruX = on + rnd(7, 11); const n = 2 + (Math.random() * 3 | 0) + (on > -40) + (on > 50), X = on + 27, Y = W.harita.yollar[0]; let yz = 0, en = 99; for (const q of Y) if (Math.abs(q[0] - X) < en) { en = Math.abs(q[0] - X); yz = q[1]; } for (let i = 0; i < n; i++) if (this.kalan() < 22) { const [x, z] = W.harita.f.it(X + rnd(-4, 6), yz + rnd(-5, 5), .4), d = new Zombi(on > 40 && i === 0 && Math.random() < .3 ? 'zDev' : Math.random() < .3 ? 'zKosar' : 'zAksak', x, z, { hucum: 1 }); W.dusman.push(d); } }
    for (const d of [...W.dusman]) if (d.x < on - 34 || d.oldu && d.x < on - 26) { d.sil(); W.dusman.splice(W.dusman.indexOf(d), 1); }
  }
  barKir(b) { if (b.kir) return; b.kir = 1; W.harita.f.cikar(b.k); b.m.removeFromParent(); ses.yer('carp', b.x, b.z, 1); ses.yer('tahta', b.x, b.z, 1); for (let i = 0; i < 14; i++) W.efekt.I.at(b.x + rnd(-1, 1), rnd(.3, 1.2), b.z + rnd(-1, 1), Math.sin(this.araba.a) * rnd(3, 8), rnd(1, 5), rnd(-4, 4), { o: rnd(.4, .9), s0: .07, k: 6, en: 5, yon: 1, c: [.35, .25, .15], g: 12 }); }
  isaretler() { const L = [...this.iz]; if (this.kat_.kule) { const o = W.oyuncu; for (const d of W.dusman) if (!d.oldu && d.durum !== 'savas' && !d.ekranda && uz(d.x, d.z, o.x, o.z) < 27 && L.length < 6) L.push({ x: d.x, z: d.z, dus: 1 }); } return L; }
  skor() { const a = this.a; if (!a) return ''; const c = Object.values(this.cep).reduce((s, n) => s + n, 0), m = c ? `ÇANTA ${c}` : ''; const k = a.topla ? `${a.topla.ad.toLocaleUpperCase('tr')} ${this.bul}/${a.topla.n}` : a.dayan ? `KALAN ${Math.max(0, Math.ceil(this.dy))}` : this.araba ? `ARABA %${Math.max(0, Math.ceil(this.araba.can / this.araba.canTam * 100))}` : ''; return [k, m].filter(Boolean).join('   |   '); }
  yildiz() { const n = W.harita.ara.length; return 1 + (n ? this.aranan >= Math.ceil(n * .6) : this.araba?.can > this.araba?.canTam * .4) + (W.oyuncu.stat.hasar < 90); }
  yildizYazi() { return W.harita.ara.length ? 'İkinci yıldız: yağma yerlerinin çoğunu ara. Üçüncü yıldız: 90 hasardan az al.' : 'İkinci yıldız: arabayı yarıdan fazla hırpalama. Üçüncü yıldız: 90 hasardan az al.'; }
  /** bölüm bitince çanta merkeze geçer; ölünce bir kısmı ormanda kalır */
  bit(kazandi, y = 0) {
    if (this.bitti_) return []; this.bitti_ = 1; const k = kamp(), c = this.cep, oran = kazandi ? 1 : this.kat_.kalan, L = []; if (kazandi) { c.odun += 5 + y * 3; c.hurda += 6 + y * 3; c.kumas += 2 + y; c.yakit += 1; } for (const m in c) { const n = Math.floor(c[m] * oran); if (n) { k.m[m] += n; k.top = (k.top || 0) + n; L.push(`${n} ${MALZEME[m].toLocaleLowerCase('tr')}`); } } if (kazandi) { kayit.zb ??= {}; kayit.zb[this.g.id] = (kayit.zb[this.g.id] || 0) + 1; } kampKaydet(); return [[kazandi ? 'Merkeze giden' : `Kurtarılan (%${Math.round(oran * 100)})`, L.join(', ') || 'Yok']];
  }
}
let ID; function isikDoku() { if (ID) return ID; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.translate(32, 32); for (let i = 0; i < 2; i++) { g.rotate(PI / 2); const G = g.createLinearGradient(-30, 0, 30, 0); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.5, 'rgba(255,255,255,1)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(0, -2, 0, -5); g.quadraticCurveTo(0, -2, 30, 0); g.quadraticCurveTo(0, 2, 0, 5); g.quadraticCurveTo(0, 2, -30, 0); g.fill(); } return ID = new T.CanvasTexture(c); }

