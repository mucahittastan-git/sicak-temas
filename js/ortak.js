// Arkadaşla oynanan bütün modların ortak katmanı: oyuncuların, düşmanların ve eşyaların eşitlenmesi, düşeni kaldırma.
// AgKat: yalnız oyuncular (düello). OrtakKat: ev sahibi düşmanları yönetir, misafirler kuklalarını görür (omuz omuza, hikâye).
import { W } from './dunya.js';
import { uz, PI } from './cekirdek.js';
import { takim, Esya } from './gorev.js';
import { Oyuncu } from './oyuncu.js';
import { Kukla, bayrak, SILAD, TURAD } from './kukla.js';
import { girdi } from './girdi.js';
import { ses } from './ses.js';
import { ag } from './ag.js';

/** oda modlarının tek listesi; her mod kendini ekler.
 * { ad, sira, yazi: metin ya da (harita) => metin, harita: [[id, ad], ...], acik?(id), zor: 1 ise zorluk seçilir, devam?(id): kayıtlı adım,
 *   ek?(id): başlatma iletisine eklenecek alanlar, basla(m): [GOREV sırası, seçenek] } */
export const AG_MOD = {};
export const y2 = n => Math.round(n * 100) / 100;
/** oyuncu numarasına göre giysi tonu: arkadaşlar birbirinden ayrılsın */
export const RENK = [0xffffff, 0x8fbcff, 0xffbf7a, 0x9be39a];
/** oyuncuyu yeni yerde, dolu canla yeniden başlatır; istatistik sürer */
export function dogur(x, z, S = takim()) { const e = W.oyuncu, n = new Oyuncu(x, z, S); n.stat = e.stat; e.sil(); W.oyuncu = n; n.yerT = W.t; W.fp.kur(); W.fp.yaw = n.nisan = Math.atan2(-x, -z); W.kesme?.(); return n; }

export const AgKat = Taban => class extends Taban {
  // get: üst sınıfın kurucusu da bunları okuyabilsin
  get K() { return this.K_ ??= new Map(); } get ev() { return this.ev_ ??= ag.rol === 'ev'; }
  /** ileti dinleyicileri; biten oyununki yenisine karışmasın */
  bag(L) { for (const ad in L) ag.dinle[ad] = m => { if (W.gorev === this) L[ad](m); }; }
  /** bağlantı iletilerini bu göreve bağlar */
  bagla() {
    ag.oyunda = true; const P = m => this.K.get(m.k), dg = no => typeof no === 'string' ? this.yoldasBul?.(no) : W.dusman.find(d => d.no === no && d.kimlik === undefined), f = ag.say;
    this.bag({
      P: m => { if (!Array.isArray(m.d)) return; let k = this.K.get(m.k); if (!k) { if (!ag.oy.some(o => o.id === m.k)) return; k = this.ekle(m.k, m.d); } if (k.oldu) { if (m.d[6] !== 1 && W.t - k.oldu > 1) k = this.ekle(m.k, m.d); else return; } else if (m.d[6] === 1) return; k.durumAl(m.d); },
      ates: m => (m.no === undefined ? P(m) : dg(m.no))?.ates?.(m), at: m => (m.no === undefined ? P(m) : dg(m.no))?.bombaAt?.(m),
      vur: m => { const o = W.oyuncu; if (o.oldu) return; const kim = m.dn === undefined ? P(m) : dg(m.dn); o.vur(f(m.h, 0, 400), { dx: f(m.dx, -1, 1), dz: f(m.dz, -1, 1), x: o.x, y: f(m.y, .2, 1.9), z: o.z, kafa: !!m.kafa, kim, silah: SILAD[m.s] }); },
      ol: m => { const k = P(m); if (k && !k.oldu) k.ol(this.oAl(m)); this.oldu_(m.k, m.kim); }, dog: m => { const F = W.harita.f; this.ekle(m.k, [f(m.x, -F.w / 2, F.w / 2), f(m.z, -F.d / 2, F.d / 2), 0, 0, m.s | 0, 1]); },
      cik: m => { const k = this.K.get(m.id); if (k) { this.at_(k); this.K.delete(m.id); W.hud.bilgi(`${k.ad} ayrıldı`); } this.ayrildi?.(m.id); }, koptu: () => { W.ag = null; if (!W.bitti) W.agBitti('Odayla bağlantı koptu. Aynı kodla yeniden katılabilirsin.'); },
      sk: m => this.skAl?.(m), bit: m => this.bitAl?.(m)
    });
    ag.dinle.gecGelen = id => ag.yolla({ ...ag.basM, t: 'basla', he: id, mod: ag.mod, harita: ag.harita });
    const no = k => k === W.oyuncu ? undefined : k.no;
    W.ag = { atis: (k, a, dy, y) => ag.yolla({ t: 'ates', no: no(k), a: y2(a % (PI * 2)), dy: Math.round(dy * 1e3) / 1e3, y: y2(y), u: k.atisU && y2(k.atisU) }), bomba: (k, x, z, sis) => ag.yolla({ t: 'at', no: no(k), x: y2(x), z: y2(z), sis: +sis || 0 }), esyaAl: id => ag.yolla({ t: 'esal', id }) };
    W.oyuncuOldu = o => { const m = { t: 'ol', kim: this.kimNo(o.kim), dx: y2(o.dx), dz: y2(o.dz), kafa: o.kafa ? 1 : 0, p: o.patlama ? 1 : 0, g: y2(o.guc || 0), s: SILAD.indexOf(o.silah) }; ag.yolla(m); this.oldu_(ag.ben, m.kim); this.oldum(); };
  }
  kimNo(k) { return k === W.oyuncu ? ag.ben : k?.kimlik ?? -1; }
  oAl(m) { const a = ag.say(m.dx, -1, 1), b = ag.say(m.dz, -1, 1, 1); return { dx: a, dz: b, kafa: !!m.kafa, patlama: !!m.p, guc: ag.say(m.g, 0, 1), silah: SILAD[m.s] }; }
  ekle(id, d) { const e = this.K.get(id); if (e) this.at_(e); const f = W.harita.f, dost = this.taraf === 'dost', k = new Kukla({ kim: id, ad: ag.ad(id), tur: dost ? 'operator' : ['tufekli', 'kosucu', 'nisanci', 'tufekli'][id % 4], taraf: this.taraf, kar: ag.kar(id), x: ag.say(d[0], -f.w / 2, f.w / 2), z: ag.say(d[1], -f.d / 2, f.d / 2), silah: SILAD[d[4]] }); if (dost && !ag.kar(id)) k.asker.mal.color.set(RENK[id] ?? RENK[0]); this.K.set(id, k); (dost ? W.dost : W.dusman).push(k); return k; }
  at_(k) { k.sil(); for (const L of [W.dost, W.dusman]) { const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); } }
  durumYolla(dt) { this.agT = (this.agT || 0) - dt; if (this.agT > 0) return; this.agT = .05; const o = W.oyuncu; ag.hizli({ t: 'P', d: [y2(o.x), y2(o.z), y2(o.nisan % (PI * 2)), bayrak(o), SILAD.indexOf(o.silah), y2(o.can / 100), o.oldu ? 1 : 0, o.s.ek] }); }
  /** yeni yerimi herkese bildirir */
  dogYolla() { const o = W.oyuncu; ag.yolla({ t: 'dog', x: y2(o.x), z: y2(o.z), s: SILAD.indexOf(o.silah) }); }
  boya() { if (!W.oyuncu.asker.takim) W.oyuncu.asker.mal.color.set(RENK[ag.ben] ?? RENK[0]); }
  oldu_() { } oldum() { }
};

export const OrtakKat = Taban => class extends AgKat(Taban) {
  get taraf() { return 'dost'; }
  bagla() { super.bagla(); this.bag({ D: m => this.dAl(m), dvur: m => this.dvurAl(m), eol: m => this.eolAl(m), esya: m => this.esyaAl_(m), esal: m => this.esal(m), kalk: m => this.kalkAl(m) }); }
  oldu_(olen) { if (olen !== ag.ben) W.hud.bilgi(`${ag.ad(olen)} düştü`); }
  /** ayakta kalan oyuncu var mı */
  ayakta() { return !W.oyuncu.oldu || [...this.K.values()].some(k => !k.oldu); }
  /** ayaktaki bütün oyuncular, ben dahil */
  oyuncular() { return [W.oyuncu, ...this.K.values()].filter(k => !k.oldu); }
  /** yanındaki düşmüş arkadaşı kaldırır; düğme bu işteyse true */
  kurtar(dt) {
    const o = W.oyuncu; let k = null, eu = 1.8; if (!o.oldu && !W.bitti) for (const q of this.K.values()) { const u = uz(q.x, q.z, o.x, o.z); if (q.oldu && W.t - q.oldu > 1 && u < eu && !(W.t - q.istek < 2)) { k = q; eu = u; } } if (!k) { this.kurF = 0; return false; }
    if (girdi.etkilesim && Math.hypot(o.vx, o.vz) < 1.5) { this.kurF = (this.kurF || 0) + dt / 2.4; if ((this.kurS = (this.kurS || 0) - dt) < 0) { this.kurS = .5; ses.cal('kumas0', .5); } if (this.kurF >= 1) { this.kurF = 0; k.istek = W.t; ag.yolla({ t: 'kalk', he: k.kimlik }); ses.cal('al', .8); } } else this.kurF = Math.max(0, (this.kurF || 0) - dt); W.hud.kullan(`${k.ad.toLocaleUpperCase('tr')} KALDIR`, this.kurF); return true;
  }
  kalkAl(m) { const o = W.oyuncu; if (!o.oldu || W.bitti || !this.K.has(m.k)) return; this.don_(o.x, o.z, 60); W.hud.bilgi(`${ag.ad(m.k)} seni kaldırdı`, true); ses.cal('al', .8); }
  /** düşen oyuncu silahlarıyla geri döner */
  don_(x, z, can) { const e = W.oyuncu, F = W.harita.f, [X, Z] = F.it(x, z, .4), o = dogur(X, Z); o.S = e.S; o.i = e.i; o.asker.silahTak(o.silah, o.s.ek); o.bomba = e.bomba; o.sis = e.sis; o.can = can; o.zirh = 0; W.fp.yaw = o.nisan = o.asker.kalca = e.nisan; o.koru = W.t + 2; this.boya(); this.dogYolla(); W.hud.soldur(0); return o; }
  /** ana döngü çağırır: ev sahibinde ölen düşman herkese bildirilir */
  oldu(d, o) { if (this.ev) ag.yolla({ t: 'eol', no: d.no, kim: this.kimNo(o.kim), dx: y2(o.dx), dz: y2(o.dz), kafa: o.kafa ? 1 : 0, p: o.patlama ? 1 : 0, g: y2(o.guc || 0), s: SILAD.indexOf(o.silah), b: (o.sessiz ? 2 : 0) | (o.araba ? 4 : 0) }); }
  dvurAl(m) { if (!this.ev) return; const d = W.dusman.find(d => d.no === m.no && !d.kukla), kim = this.K.get(m.k); if (!d || d.oldu || !kim) return; const f = ag.say; d.vur(f(m.h, 0, 400), { dx: f(m.dx, -1, 1), dz: f(m.dz, -1, 1), x: d.x, y: f(m.y, .2, 1.9, 1), z: d.z, kafa: !!m.kafa, patlama: m.p ? 1 : 0, guc: f(m.g, 0, 1), kim, silah: SILAD[m.s], bicak: m.b & 1, sessiz: m.b & 2, araba: m.b & 4 }); }
  eolAl(m) { const d = W.dusman.find(d => d.no === m.no); if (!d || d.oldu) return; const o = this.oAl(m); if (m.b) { o.sessiz = m.b & 2; o.araba = m.b & 4; } d.ol(o); if (m.kim === ag.ben) { W.hud.isabet(o.kafa, true); W.oldu(d, { ...o, kim: W.oyuncu }); } else W.oluTemizle?.(); }
  /** ev sahibi: düşmanların ve yol arkadaşlarının durumu. cag: adım sayacı, geç gelen eski paket yeni adıma karışmasın */
  dusmanYolla(dt) { this.agE = (this.agE || 0) - dt; if (this.agE > 0) return; this.agE = .09; ag.hizli({ t: 'D', e: this.cag, Y: this.yoldaslar?.(), L: W.dusman.filter(d => !d.oldu).map(d => [d.no, TURAD.indexOf(d.tur), y2(d.x), y2(d.z), y2(d.nisan % (PI * 2)), bayrak(d) | (d.dol !== undefined ? 16 : 0), SILAD.indexOf(d.silah), y2(d.can / d.canTam)]) }); }
  kuklaYap(o) { return new Kukla(o); }
  dAl(m) {
    if (this.ev || !Array.isArray(m.L) || m.e !== this.cag) return; for (const a of m.L.slice(0, 40)) { if (!Array.isArray(a)) continue; const no = a[0] | 0; let d = W.dusman.find(d => d.no === no); if (d?.oldu) continue; const f = W.harita.f; if (!d) { const tur = TURAD[a[1]]; if (!tur) continue; W.dusman.push(d = this.kuklaYap({ no, tur, taraf: 'dusman', x: ag.say(a[2], -f.w / 2, f.w / 2), z: ag.say(a[3], -f.d / 2, f.d / 2), silah: SILAD[a[6]] })); } d.durumAl(a.slice(2)); d.son = W.t; }
    for (const d of [...W.dusman]) if (!d.oldu && W.t - (d.son || 0) > 1.5) this.at_(d); if (Array.isArray(m.Y)) this.yoldasAl?.(m.Y);
  }
  esyaAl_(m) { if (this.ev || !['saglik', 'cephane'].includes(m.tur)) return; const f = W.harita.f, e = new Esya(m.tur, ag.say(m.x, -f.w / 2, f.w / 2), ag.say(m.z, -f.d / 2, f.d / 2)); e.id = m.id; W.esya.push(e); }
  esal(m) { const i = W.esya.findIndex(e => e.id !== undefined && e.id === m.id); if (i >= 0) { const [e] = W.esya.splice(i, 1); e.m.removeFromParent(); e.h.removeFromParent(); } }
};
