// Ek modlar: silah yarışı, bölge ve arkadaşla oynanan düello ile omuz omuza
import { W } from './dunya.js';
import { clamp, lerp, rnd, sec, uz, PI, kayit } from './cekirdek.js';
import { Temel, Savun, GOREV, takim, koy, dus, Esya } from './gorev.js';
import { Oyuncu } from './oyuncu.js';
import { Kukla, bayrak, SILAD, TURAD } from './kukla.js';
import { SILAH } from './silah.js';
import { ses } from './ses.js';
import { ag } from './ag.js';
import { silahKur, olay } from './ilerleme.js';

const T_ = 'tufekli', K_ = 'kosucu', N_ = 'nisanci', A_ = 'agir', S_ = 'kalkanli', B_ = 'kundakci', y2 = n => Math.round(n * 100) / 100;
const TASIMA = Object.keys(SILAH).filter(a => SILAH[a].acik);
/** oyuncuyu yeni yerde, dolu canla yeniden başlatır; istatistik sürer */
export function dogur(x, z, S = takim()) { const e = W.oyuncu, n = new Oyuncu(x, z, S); n.stat = e.stat; e.sil(); W.oyuncu = n; n.yerT = W.t; W.fp.kur(); W.fp.yaw = n.nisan = Math.atan2(-x, -z); W.kesme?.(); return n; }
/** kimsenin görmediği ve uzak bir doğuş yeri */
function uzakYer(L, kac, en = 13) { const u = p => Math.min(99, ...kac.map(k => uz(p[0], p[1], k.x, k.z))), A = L.filter(p => u(p) > en); return A.length ? sec(A) : [...L].sort((a, b) => u(b) - u(a))[0]; }
const YER = () => { const n = W.harita.nokta; return [...(n.dusman || []), ...(n.dogus || []), n.bas].map(p => W.harita.f.it(p[0], p[1], .5)); };
const akin = (en, ara, turler) => ({ t: 1, guncel(dt, m) { this.t -= dt; if (this.t > 0 || m.kalan() >= Math.min(en(), W.kal.en || 9)) return; this.t = rnd(...ara); const p = uzakYer(YER(), [W.oyuncu], 14); koy([[p[0], p[1]]], [sec(turler())], { hucum: 1 }); } });

const SIRA = ['tabanca', 'mikro', 'makineli', 'kompakt', 'karabina', 'pompali', 'uclu', 'agirmak', 'altipatlar', 'otopompa', 'yari', 'bombaatar', 'keskin'];
class Yaris extends Temel { // her iki leşte yeni silah
  constructor() { super(); W.ekYok = 1; this.i = 0; this.say = 0; this.A = akin(() => 4 + (this.i > 4) + (this.i > 8), [.5, 1.4], () => this.i < 3 ? [T_, T_, K_] : this.i < 8 ? [T_, T_, K_, N_, S_] : [T_, K_, N_, A_, S_, B_]); W.oyuncuOldu = () => W.sonra(2, () => { if (W.bitti) return; if (this.i) { this.i--; W.hud.bilgi('Bir silah geri düştün'); } this.say = 0; const p = uzakYer(YER(), W.dusman.filter(d => !d.oldu), 12); dogur(p[0], p[1], [SIRA[this.i]]); }); this.ver(); W.hud.gorev('Silah yarışı', 'Her iki düşmanda bir sonraki silaha geçersin. Ölürsen bir silah geri düşersin.'); }
  ver() { const o = W.oyuncu, ad = SIRA[this.i]; o.dolIptal(); o.S = [{ ...silahKur(ad), yedek: 999 }]; o.i = 0; o.degis = .3; o.seriK = 0; o.asker.silahTak(ad); ses.cal(SILAH[ad].grup === 'tab' ? 'tabKur' : 'kurma', .8); }
  olen(d) { if (this.bt) return; if (rnd() < .18) dus(d); if (++this.say < 2) return; this.say = 0; if (++this.i >= SIRA.length) { this.bt = 1; this.i = SIRA.length - 1; W.kazan(); return; } W.sonra(.25, () => { if (W.oyuncu.oldu) return; this.ver(); W.hud.duyuru(SILAH[SIRA[this.i]].ad, `Silah ${this.i + 1} / ${SIRA.length}`); }); }
  guncel(dt) { super.guncel(dt); W.oyuncu.bomba = 0; this.A.guncel(dt, this); this.sonIz(); } skor() { return `SİLAH ${this.i + 1}/${SIRA.length}   |   ${this.say}/2`; }
}
class Bolge extends Temel { // yer değiştiren bölgeyi elinde tut
  constructor() { super(); W.kusatma = 1; this.p = 0; this.tasi(); this.A = akin(() => 4 + (this.p / 25 | 0), [.8, 2], () => this.p < 30 ? [T_, T_, K_] : [T_, T_, K_, N_, A_, S_, B_]); W.hud.gorev('Bölgeyi tut', 'Sarı çemberin içinde kal. Çemberde düşman varken sayaç durur. Çember dört kez yer değiştirir.'); }
  tasi() { const o = W.oyuncu, L = YER().filter(p => Math.abs(p[0]) < W.harita.w / 2 - 5 && Math.abs(p[1]) < W.harita.d / 2 - 5 && !W.harita.icinde(p[0], p[1], 1)); const A = L.filter(p => uz(p[0], p[1], o.x, o.z) > 12 && uz(p[0], p[1], o.x, o.z) < 30), p = sec(A.length ? A : L); if (this.b) this.bolgeSil(this.b); this.b = this.bolge(p[0], p[1], 3.4); W.alan = [p[0], p[1] - 3]; }
  guncel(dt) { super.guncel(dt); this.A.guncel(dt, this); if (this.bt) return; const b = this.b, ben = this.icinde(b), d = W.dusman.some(d => !d.oldu && uz(d.x, d.z, b.x, b.z) < b.r); this.dur = ben && d ? 'ÇEKİŞMELİ' : ben ? 'TUTUYORSUN' : 'ÇEMBERE GİT'; b.h.material.color.set(ben && d ? 0xe5523b : ben ? 0x6fe39a : 0xffb347); if (ben && !d) { const e = this.p; this.p += dt * 1.5; if ((e / 25 | 0) !== (this.p / 25 | 0)) { if (this.p >= 100) { this.bt = 1; W.kazan(); return; } ses.cal('al', .8); W.hud.duyuru('BÖLGE DEĞİŞTİ', `%${this.p | 0} tamam`); W.oyuncu.can = Math.min(100, W.oyuncu.can + 30); W.oyuncu.zirh = 50; W.oyuncu.bomba = Math.max(2, W.oyuncu.bomba); W.oyuncu.S.forEach(s => s.yedek = s.S.y); this.tasi(); } } }
  skor() { return `BÖLGE %${Math.min(100, this.p | 0)}   |   ${this.dur || ''}`; }
}

// --- çevrim içi ortak kısım
class Ag extends Temel {
  /** bağlantı iletilerini bu göreve bağlar */
  bagla() {
    this.K = new Map(); this.sT = 0; ag.oyunda = true; W.dost = this.taraf === 'dost' ? [] : W.dost; const D = ag.dinle, P = m => this.K.get(m.k), dg = no => W.dusman.find(d => d.no === no && d.kimlik === undefined);
    D.P = m => { if (!Array.isArray(m.d)) return; let k = this.K.get(m.k); if (!k) { if (!ag.oy.some(o => o.id === m.k)) return; k = this.ekle(m.k, m.d); } if (k.oldu) { if (m.d[6] !== 1 && W.t - k.oldu > 1) k = this.ekle(m.k, m.d); else return; } else if (m.d[6] === 1) return; k.durumAl(m.d); };
    D.ates = m => (m.no === undefined ? P(m) : dg(m.no))?.ates(m); D.at = m => (m.no === undefined ? P(m) : dg(m.no))?.bombaAt(m);
    D.vur = m => { const o = W.oyuncu; if (o.oldu) return; const kim = m.dn === undefined ? P(m) : dg(m.dn), f = (v, a, b) => ag.say(v, a, b); o.vur(f(m.h, 0, 400), { dx: f(m.dx, -1, 1), dz: f(m.dz, -1, 1), x: o.x, y: f(m.y, .2, 1.9), z: o.z, kafa: !!m.kafa, kim, silah: SILAD[m.s] }); };
    D.ol = m => { const k = P(m); if (k && !k.oldu) k.ol(this.oAl(m)); this.oldu_(m.k, m.kim); }; D.dog = m => { const f = W.harita.f; this.ekle(m.k, [ag.say(m.x, -f.w / 2, f.w / 2), ag.say(m.z, -f.d / 2, f.d / 2), 0, 0, m.s | 0, 1]); };
    D.cik = m => { const k = this.K.get(m.id); if (k) { this.at_(k); this.K.delete(m.id); W.hud.bilgi(`${k.ad} ayrıldı`); } this.ayrildi?.(m.id); }; D.gecGelen = id => ag.yolla({ t: 'basla', he: id, mod: ag.mod, harita: ag.harita }); D.koptu = () => { W.ag = null; if (!W.bitti) W.agBitti('Odayla bağlantı koptu'); };
    D.sk = m => this.skAl?.(m); D.bit = m => this.bitAl?.(m); D.eol = m => this.eolAl?.(m); D.D = m => this.dAl?.(m); D.dvur = m => this.dvurAl?.(m); D.esya = m => this.esyaAl_?.(m); D.esal = m => this.esal?.(m);
    W.ag = { atis: (k, a, dy, y) => ag.yolla({ t: 'ates', no: k === W.oyuncu ? undefined : k.no, a: y2(a % (PI * 2)), dy: Math.round(dy * 1e3) / 1e3, y: y2(y), u: k.atisU && y2(k.atisU) }), bomba: (k, x, z, sis) => ag.yolla({ t: 'at', no: k === W.oyuncu ? undefined : k.no, x: y2(x), z: y2(z), sis: +sis || 0 }), esyaAl: id => ag.yolla({ t: 'esal', id }) };
    W.oyuncuOldu = o => { const m = { t: 'ol', kim: this.kimNo(o.kim), dx: y2(o.dx), dz: y2(o.dz), kafa: o.kafa ? 1 : 0, p: o.patlama ? 1 : 0, g: y2(o.guc || 0), s: SILAD.indexOf(o.silah) }; ag.yolla(m); this.oldu_(ag.ben, m.kim); this.oldum(); };
    for (const ad of ['P', 'ates', 'at', 'vur', 'ol', 'dog', 'cik', 'koptu', 'sk', 'bit', 'eol', 'D', 'dvur', 'esya', 'esal']) { const f = D[ad]; D[ad] = m => { if (W.gorev === this) f(m); }; } // biten oyunun dinleyicisi yenisine karışmasın
  }
  kimNo(k) { return k === W.oyuncu ? ag.ben : k?.kimlik ?? -1; }
  oAl(m) { const a = ag.say(m.dx, -1, 1), b = ag.say(m.dz, -1, 1, 1); return { dx: a, dz: b, kafa: !!m.kafa, patlama: !!m.p, guc: ag.say(m.g, 0, 1), silah: SILAD[m.s] }; }
  ekle(id, d) { const e = this.K.get(id); if (e) this.at_(e); const f = W.harita.f, k = new Kukla({ kim: id, ad: ag.ad(id), tur: this.taraf === 'dost' ? 'operator' : [T_, K_, N_, T_][id % 4], taraf: this.taraf, x: ag.say(d[0], -f.w / 2, f.w / 2), z: ag.say(d[1], -f.d / 2, f.d / 2), silah: SILAD[d[4]] }); this.K.set(id, k); (this.taraf === 'dost' ? W.dost : W.dusman).push(k); return k; }
  at_(k) { k.sil(); for (const L of [W.dost, W.dusman]) { const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); } }
  durumYolla(dt) { this.sT -= dt; if (this.sT > 0) return; this.sT = .05; const o = W.oyuncu; ag.hizli({ t: 'P', d: [y2(o.x), y2(o.z), y2(o.nisan % (PI * 2)), bayrak(o), SILAD.indexOf(o.silah), y2(o.can / 100), o.oldu ? 1 : 0, o.s.ek] }); }
  oldu_() { } oldum() { }
}
const HEDEF = 15;
class Duello extends Ag {
  constructor() { super(); this.taraf = 'dusman'; W.ekYok = 1; this.bagla(); this.S = {}; this.sure = 300; W.zor = 1; W.hud.gorev('Düello', `İlk ${HEDEF} öldürmeye ulaşan kazanır. Ölürsen 3 saniye sonra başka yerde doğarsın.`); const L = YER(), p = L[(ag.ben * 7 + 3) % L.length]; dogur(p[0], p[1]); ag.yolla({ t: 'dog', x: y2(p[0]), z: y2(p[1]), s: SILAD.indexOf(W.oyuncu.silah) }); }
  oldu_(olen, kim) { if (kim >= 0 && kim !== olen) this.S[kim] = (this.S[kim] || 0) + 1; const a = i => i === ag.ben ? 'Sen' : ag.ad(i); W.hud.bilgi(kim >= 0 && kim !== olen ? `${a(kim)} ▸ ${a(olen)}` : `${a(olen)} kendini vurdu`, kim === ag.ben); if (kim === ag.ben && olen !== ag.ben) { W.oyuncu.stat.oldurme++; olay('oldur'); ses.bip(520, .05, .035); } if (ag.rol === 'ev' && !W.bitti && this.S[kim] >= HEDEF) this.bitir(); }
  oldum() { W.sonra(3, () => { if (W.bitti) return; const p = uzakYer(YER(), W.dusman.filter(d => !d.oldu), 15); dogur(p[0], p[1]); W.oyuncu.koru = W.t + 1.5; ag.yolla({ t: 'dog', x: y2(p[0]), z: y2(p[1]), s: SILAD.indexOf(W.oyuncu.silah) }); }); }
  guncel(dt) { super.guncel(dt); this.sure = Math.max(0, this.sure - dt); this.durumYolla(dt); if (ag.rol === 'ev') { this.yT = (this.yT || 0) - dt; if (this.yT <= 0) { this.yT = 1; ag.yolla({ t: 'sk', S: this.S, sure: Math.ceil(this.sure) }); } if (this.sure <= 0 && !W.bitti) this.bitir(); } if (!W.dusman.length && this.t > 1) this.bos = 1; else this.bos = 0; }
  skAl(m) { this.sure = ag.say(m.sure, 0, 600); if (m.S && typeof m.S === 'object') for (const o of ag.oy) this.S[o.id] = ag.say(m.S[o.id], 0, 999); }
  bitir() { ag.yolla({ t: 'bit', S: this.S }); this.bitAl({ S: this.S }); } bitAl(m) { if (W.bitti) return; this.skAl({ S: m.S, sure: 0 }); W.bitti = true; W.sonra(1, () => W.agBitti()); }
  sonuc() { const L = ag.oy.map(o => [o.id === ag.ben ? 'Sen' : o.ad, this.S[o.id] || 0, o.id]).sort((a, b) => b[1] - a[1]), k = L[0]?.[2] === ag.ben && L[0][1] > (L[1]?.[1] ?? -1); return { kazandi: k, baslik: k ? 'Kazandın' : L[0] && L[1] && L[0][1] === L[1][1] ? 'Berabere' : `${L[0]?.[0] ?? 'Rakip'} kazandı`, satir: L.map(l => [l[0], l[1] + ' öldürme']) }; }
  skor() { const s = Math.ceil(this.sure), L = ag.oy.map(o => `${o.id === ag.ben ? 'SEN' : o.ad} ${this.S[o.id] || 0}`); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}   |   ${this.bos ? 'RAKİP BEKLENİYOR' : L.join('   ')}`; }
}
/** ev sahibi düşmanları yönetir, misafirler onların kuklasını görür */
class Omuz extends Savun {
  constructor() { super(true); for (const n of Object.getOwnPropertyNames(Ag.prototype)) if (n !== 'constructor' && !(n in this)) this[n] = Ag.prototype[n]; this.taraf = 'dost'; this.ev = ag.rol === 'ev'; this.eT = 0; this.metin = ''; this.bagla(); const b = W.harita.nokta.bas, p = W.harita.f.it(b[0] + [0, -2, 2, 0][ag.ben % 4], b[1] + [0, 0, 0, 2][ag.ben % 4], .5); dogur(p[0], p[1]); W.hud.gorev('Omuz omuza', 'Dalgalara birlikte dayanın. Düşen arkadaş dalga temizlenince geri döner. Herkes düşerse biter.'); }
  oldu_(olen) { if (olen !== ag.ben) W.hud.bilgi(`${ag.ad(olen)} düştü`); } oldum() { W.hud.duyuru('DÜŞTÜN', W.dost.some(d => !d.oldu) ? 'Dalga bitince geri döneceksin' : ''); }
  liste(n) { const k = 1 + .55 * (ag.oy.length - 1), L = super.liste(n), e = []; for (let i = 0; i < Math.round(L.length * (k - 1)); i++) e.push(L[i % L.length] === 'patron' ? T_ : L[i % L.length]); return [...L, ...e]; }
  kaldir() { const o = W.oyuncu; if (o.oldu) { const b = W.harita.nokta.bas; dogur(b[0], b[1]); ag.yolla({ t: 'dog', x: b[0], z: b[1], s: SILAD.indexOf(W.oyuncu.silah) }); } else o.can = Math.min(100, o.can + 25); W.oyuncu.S.forEach(s => s.yedek = Math.max(s.yedek, s.S.s * 2)); }
  oldu(d, o) { if (this.ev) ag.yolla({ t: 'eol', no: d.no, kim: this.kimNo(o.kim), dx: y2(o.dx), dz: y2(o.dz), kafa: o.kafa ? 1 : 0, p: o.patlama ? 1 : 0, g: y2(o.guc || 0), s: SILAD.indexOf(o.silah) }); }
  olen(d) { if (this.ev) super.olen(d); }
  dvurAl(m) { if (!this.ev) return; const d = W.dusman.find(d => d.no === m.no && !d.kukla), kim = this.K.get(m.k); if (!d || d.oldu || !kim) return; const f = ag.say; d.vur(f(m.h, 0, 400), { dx: f(m.dx, -1, 1), dz: f(m.dz, -1, 1), x: d.x, y: f(m.y, .2, 1.9, 1), z: d.z, kafa: !!m.kafa, patlama: m.p ? 1 : 0, guc: f(m.g, 0, 1), kim, silah: SILAD[m.s] }); }
  eolAl(m) { const d = W.dusman.find(d => d.no === m.no); if (!d || d.oldu) return; const o = this.oAl(m); d.ol(o); if (m.kim === ag.ben) { W.hud.isabet(o.kafa, true); W.oldu(d, { ...o, kim: W.oyuncu }); } }
  dAl(m) { if (this.ev || !Array.isArray(m.L)) return; const g = new Set(); for (const a of m.L.slice(0, 40)) { if (!Array.isArray(a)) continue; const no = a[0] | 0; g.add(no); let d = W.dusman.find(d => d.no === no); if (d?.oldu) continue; const f = W.harita.f; if (!d) { const tur = TURAD[a[1]]; if (!tur) continue; W.dusman.push(d = new Kukla({ no, tur, taraf: 'dusman', x: ag.say(a[2], -f.w / 2, f.w / 2), z: ag.say(a[3], -f.d / 2, f.d / 2), silah: SILAD[a[6]] })); } d.durumAl(a.slice(2)); d.son = W.t; } for (const d of [...W.dusman]) if (!d.oldu && W.t - (d.son || 0) > 1.5) this.at_(d); }
  esyaAl_(m) { if (this.ev || !['saglik', 'cephane'].includes(m.tur)) return; const f = W.harita.f, e = new Esya(m.tur, ag.say(m.x, -f.w / 2, f.w / 2), ag.say(m.z, -f.d / 2, f.d / 2)); e.id = m.id; W.esya.push(e); } esal(m) { const i = W.esya.findIndex(e => e.id === m.id); if (i >= 0) { const [e] = W.esya.splice(i, 1); e.m.removeFromParent(); e.h.removeFromParent(); } }
  skAl(m) { if (this.ev) return; this.metin = String(m.s ?? '').slice(0, 60); const d = m.d | 0; if (d > this.dalga) W.hud.duyuru('DALGA ' + d); this.dalga = d; if (m.temiz) { this.kaldir(); W.hud.duyuru('DALGA TEMİZ', 'Düşenler geri döndü'); } }
  bitAl() { if (W.bitti) return; W.bitti = true; W.sonra(1.6, () => W.agBitti()); } ayrildi() { }
  guncel(dt) { this.durumYolla(dt); if (!this.ev) { this.t += dt; this.sonIz(); return; } const a = this.ara; super.guncel(dt); const temiz = this.ara > a + 3; if (temiz) this.kaldir(); this.eT -= dt; if (this.eT <= 0) { this.eT = .09; ag.hizli({ t: 'D', L: W.dusman.filter(d => !d.oldu).map(d => [d.no, TURAD.indexOf(d.tur), y2(d.x), y2(d.z), y2(d.nisan % (PI * 2)), bayrak(d) | (d.dol !== undefined ? 16 : 0), SILAD.indexOf(d.silah), y2(d.can / d.canTam)]) }); } this.yT = (this.yT || 0) - dt; if (temiz || this.yT <= 0) { this.yT = 1; ag.yolla({ t: 'sk', s: this.skor(), d: this.dalga, temiz: temiz ? 1 : 0 }); } if (W.oyuncu.oldu && W.dost.every(d => d.oldu) && !W.bitti) { ag.yolla({ t: 'bit' }); this.bitAl(); } }
  skor() { return this.ev || !this.metin ? `DALGA ${this.dalga}   |   EKİP ${1 + W.dost.length}${this.ara > 0 ? '   |   HAZIRLAN ' + Math.ceil(this.ara) : ''}` : this.metin; }
  sonuc() { return { kazandi: false, baslik: `Dalga ${this.dalga}`, satir: [] }; }
}
GOREV.push(
  { id: 'yaris', mod: 1, ad: 'Silah Yarışı', yer: 'Tek başına', harita: 'depo', isik: 'gunduz', S: Yaris, zor: .5, z: 240, yazi: 'On üç silah, on üç basamak. Her iki düşmanda silahın değişir, son silaha ilk ulaşan sen ol.' },
  { id: 'bolge', mod: 1, ad: 'Bölge', yer: 'Tek başına', harita: 'liman', isik: 'aksam', S: Bolge, zor: .52, z: 200, yazi: 'Sarı çemberi elinde tut. Çember dört kez yer değiştirir, düşman her seferinde kalabalıklaşır.' },
  { id: 'duello', mod: 2, ag: 1, ad: 'Düello', yer: '2-4 kişi', harita: 'poligon', S: Duello, zor: 1, yazi: 'Arkadaşlarına karşı. İlk 15 öldürmeye ulaşan kazanır.' },
  { id: 'omuz', mod: 2, ag: 1, sonsuz: 1, ad: 'Omuz Omuza', yer: '2-4 kişi', harita: 'karakol', isik: 'aksam', S: Omuz, zor: .62, yazi: 'Arkadaşlarınla dalgalara dayan. Düşen, dalga temizlenince geri döner.' });
export const AG_HARITA = { duello: [['poligon', 'Atış Alanı'], ['depo', 'Depo'], ['liman', 'Liman'], ['konak', 'Konak']], omuz: [['karakol', 'Karakol'], ['poligon', 'Atış Alanı'], ['sabotaj', 'Santral']] };
