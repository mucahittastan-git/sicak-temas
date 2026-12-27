// Ek modlar: silah yarışı, bölge ve arkadaşla oynanan düello ile omuz omuza
import { W } from './dunya.js';
import { rnd, sec, uz } from './cekirdek.js';
import { Temel, Savun, GOREV, koy, dus } from './gorev.js';
import { AgKat, OrtakKat, AG_MOD, dogur, y2 } from './ortak.js';
import { SILAD } from './kukla.js';
import { SILAH } from './silah.js';
import { ses } from './ses.js';
import { ag } from './ag.js';
import { silahKur, olay } from './ilerleme.js';

const T_ = 'tufekli', K_ = 'kosucu', N_ = 'nisanci', A_ = 'agir', S_ = 'kalkanli', B_ = 'kundakci', V_ = 'avci', M_ = 'bombaci', I_ = 'sihhiye';
const TASIMA = Object.keys(SILAH).filter(a => SILAH[a].acik);
/** kimsenin görmediği ve uzak bir doğuş yeri */
function uzakYer(L, kac, en = 13) { const u = p => Math.min(99, ...kac.map(k => uz(p[0], p[1], k.x, k.z))), A = L.filter(p => u(p) > en); return A.length ? sec(A) : [...L].sort((a, b) => u(b) - u(a))[0]; }
const YER = () => { const n = W.harita.nokta; return [...(n.dusman || []), ...(n.dogus || []), n.bas].map(p => W.harita.f.it(p[0], p[1], .5)); };
const akin = (en, ara, turler) => ({ t: 1, guncel(dt, m) { this.t -= dt; if (this.t > 0 || m.kalan() >= Math.min(en(), W.kal.en || 9)) return; this.t = rnd(...ara); const p = uzakYer(YER(), [W.oyuncu], 14); koy([[p[0], p[1]]], [sec(turler())], { hucum: 1 }); } });

const SIRA = ['tabanca', 'mikro', 'makineli', 'kompakt', 'karabina', 'pompali', 'uclu', 'agirmak', 'altipatlar', 'otopompa', 'yari', 'bombaatar', 'keskin'];
class Yaris extends Temel { // her iki leşte yeni silah
  constructor() { super(); W.ekYok = 1; this.i = 0; this.say = 0; this.A = akin(() => 4 + (this.i > 4) + (this.i > 8), [.5, 1.4], () => this.i < 3 ? [T_, T_, K_] : this.i < 8 ? [T_, T_, K_, N_, S_, V_] : [T_, K_, N_, A_, S_, B_, V_, M_]); W.oyuncuOldu = () => W.sonra(2, () => { if (W.bitti) return; if (this.i) { this.i--; W.hud.bilgi('Bir silah geri düştün'); } this.say = 0; const p = uzakYer(YER(), W.dusman.filter(d => !d.oldu), 12); dogur(p[0], p[1], [SIRA[this.i]]); }); this.ver(); W.hud.gorev('Silah yarışı', 'Her iki düşmanda bir sonraki silaha geçersin. Ölürsen bir silah geri düşersin.'); }
  ver() { const o = W.oyuncu, ad = SIRA[this.i]; o.dolIptal(); o.S = [{ ...silahKur(ad), yedek: 999 }]; o.i = 0; o.degis = .3; o.seriK = 0; o.asker.silahTak(ad); ses.cal(SILAH[ad].grup === 'tab' ? 'tabKur' : 'kurma', .8); }
  olen(d) { if (this.bt) return; if (rnd() < .18) dus(d); if (++this.say < 2) return; this.say = 0; if (++this.i >= SIRA.length) { this.bt = 1; this.i = SIRA.length - 1; W.kazan(); return; } W.sonra(.25, () => { if (W.oyuncu.oldu) return; this.ver(); W.hud.duyuru(SILAH[SIRA[this.i]].ad, `Silah ${this.i + 1} / ${SIRA.length}`); }); }
  guncel(dt) { super.guncel(dt); W.oyuncu.bomba = 0; this.A.guncel(dt, this); this.sonIz(); } skor() { return `SİLAH ${this.i + 1}/${SIRA.length}   |   ${this.say}/2`; }
}
class Bolge extends Temel { // yer değiştiren bölgeyi elinde tut
  constructor() { super(); W.kusatma = 1; this.p = 0; this.tasi(); this.A = akin(() => 4 + (this.p / 25 | 0), [.8, 2], () => this.p < 30 ? [T_, T_, K_] : [T_, T_, K_, N_, A_, S_, B_, V_, M_, I_]); W.hud.gorev('Bölgeyi tut', 'Sarı çemberin içinde kal. Çemberde düşman varken sayaç durur. Çember dört kez yer değiştirir.'); }
  tasi() { const o = W.oyuncu, L = YER().filter(p => Math.abs(p[0]) < W.harita.w / 2 - 5 && Math.abs(p[1]) < W.harita.d / 2 - 5 && !W.harita.icinde(p[0], p[1], 1)); const A = L.filter(p => uz(p[0], p[1], o.x, o.z) > 12 && uz(p[0], p[1], o.x, o.z) < 30), p = sec(A.length ? A : L); if (this.b) this.bolgeSil(this.b); this.b = this.bolge(p[0], p[1], 3.4); W.alan = [p[0], p[1] - 3]; }
  guncel(dt) { super.guncel(dt); this.A.guncel(dt, this); if (this.bt) return; const b = this.b, ben = this.icinde(b), d = W.dusman.some(d => !d.oldu && uz(d.x, d.z, b.x, b.z) < b.r); this.dur = ben && d ? 'ÇEKİŞMELİ' : ben ? 'TUTUYORSUN' : 'ÇEMBERE GİT'; b.h.material.color.set(ben && d ? 0xe5523b : ben ? 0x6fe39a : 0xffb347); if (ben && !d) { const e = this.p; this.p += dt * 1.5; if ((e / 25 | 0) !== (this.p / 25 | 0)) { if (this.p >= 100) { this.bt = 1; W.kazan(); return; } ses.cal('al', .8); W.hud.duyuru('BÖLGE DEĞİŞTİ', `%${this.p | 0} tamam`); W.oyuncu.can = Math.min(100, W.oyuncu.can + 30); W.oyuncu.zirh = 50; W.oyuncu.bomba = Math.max(2, W.oyuncu.bomba); W.oyuncu.S.forEach(s => s.yedek = s.S.y); this.tasi(); } } }
  skor() { return `BÖLGE %${Math.min(100, this.p | 0)}   |   ${this.dur || ''}`; }
}

// --- çevrim içi modlar: ortak kısım ortak.js içinde
export const Ag = AgKat(Temel);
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
class Omuz extends OrtakKat(Savun) {
  constructor() { super(true); this.metin = ''; this.bagla(); const b = W.harita.nokta.bas, p = W.harita.f.it(b[0] + [0, -2, 2, 0][ag.ben % 4], b[1] + [0, 0, 0, 2][ag.ben % 4], .5); dogur(p[0], p[1]); this.boya(); W.hud.gorev('Omuz omuza', 'Dalgalara birlikte dayanın. Düşen arkadaşı yanına gidip kaldır, yoksa dalga temizlenince döner. Herkes düşerse biter.'); }
  oldum() { W.hud.duyuru('DÜŞTÜN', this.ayakta() ? 'Arkadaşın kaldırabilir ya da dalga bitince dönersin' : ''); }
  liste(n) { const k = 1 + .55 * (ag.oy.length - 1), L = super.liste(n), e = []; for (let i = 0; i < Math.round(L.length * (k - 1)); i++) e.push(L[i % L.length] === 'patron' ? T_ : L[i % L.length]); return [...L, ...e]; }
  toparla() { const o = W.oyuncu; if (o.oldu) { const b = W.harita.nokta.bas; this.don_(b[0], b[1], 100); } else o.can = Math.min(100, o.can + 25); W.oyuncu.S.forEach(s => s.yedek = Math.max(s.yedek, s.S.s * 2)); }
  olen(d) { if (this.ev) super.olen(d); }
  skAl(m) { if (this.ev) return; this.metin = String(m.s ?? '').slice(0, 60); const d = m.d | 0; if (d > this.dalga) W.hud.duyuru('DALGA ' + d); this.dalga = d; if (m.temiz) { this.toparla(); W.hud.duyuru('DALGA TEMİZ', 'Düşenler geri döndü'); } }
  bitAl() { if (W.bitti) return; W.bitti = true; W.sonra(1.6, () => W.agBitti()); }
  guncel(dt) { this.durumYolla(dt); W.hud.kullan(null); this.kurtar(dt); if (!this.ev) { this.t += dt; this.sonIz(); return; } const a = this.ara; super.guncel(dt); const temiz = this.ara > a + 3; if (temiz) this.toparla(); this.dusmanYolla(dt); this.skT = (this.skT || 0) - dt; if (temiz || this.skT <= 0) { this.skT = 1; ag.yolla({ t: 'sk', s: this.skor(), d: this.dalga, temiz: temiz ? 1 : 0 }); } if (!this.ayakta() && !W.bitti) { ag.yolla({ t: 'bit' }); this.bitAl(); } }
  skor() { return this.ev || !this.metin ? `DALGA ${this.dalga}   |   EKİP ${1 + this.K.size}${this.ara > 0 ? '   |   HAZIRLAN ' + Math.ceil(this.ara) : ''}` : this.metin; }
  sonuc() { return { kazandi: false, baslik: `Dalga ${this.dalga}`, satir: [] }; }
}
GOREV.push(
  { id: 'yaris', mod: 1, ad: 'Silah Yarışı', yer: 'Tek başına', harita: 'depo', isik: 'gunduz', S: Yaris, zor: .5, z: 240, yazi: 'On üç silah, on üç basamak. Her iki düşmanda silahın değişir, son silaha ilk ulaşan sen ol.' },
  { id: 'bolge', mod: 1, ad: 'Bölge', yer: 'Tek başına', harita: 'liman', isik: 'aksam', S: Bolge, zor: .52, z: 200, yazi: 'Sarı çemberi elinde tut. Çember dört kez yer değiştirir, düşman her seferinde kalabalıklaşır.' },
  { id: 'duello', mod: 2, ag: 1, ad: 'Düello', yer: '2-4 kişi', harita: 'poligon', S: Duello, zor: 1, yazi: 'Arkadaşlarına karşı. İlk 15 öldürmeye ulaşan kazanır.' },
  { id: 'omuz', mod: 2, ag: 1, sonsuz: 1, ad: 'Omuz Omuza', yer: '2-4 kişi', harita: 'karakol', isik: 'aksam', S: Omuz, zor: .62, yazi: 'Arkadaşlarınla dalgalara dayan. Düşen, dalga temizlenince geri döner.' });
const siradan = id => m => { const i = GOREV.findIndex(g => g.id === id), h = AG_MOD[id].harita.find(x => x[0] === m.harita); return i < 0 ? null : [i, h ? { harita: h[0] } : {}]; };
AG_MOD.omuz = { ad: 'Omuz Omuza', yazi: GOREV.find(g => g.id === 'omuz').yazi, harita: [['karakol', 'Karakol'], ['poligon', 'Atış Alanı'], ['sabotaj', 'Santral']], zor: 1, basla: siradan('omuz') };
AG_MOD.duello = { ad: 'Düello', yazi: GOREV.find(g => g.id === 'duello').yazi, harita: [['poligon', 'Atış Alanı'], ['depo', 'Depo'], ['liman', 'Liman'], ['konak', 'Konak']], basla: siradan('duello') };
