// "Kasaba Katili" yükleyicisi: haritayı, robotları, silahları ve bölüm sınıflarını tanıtır. İlk girişte iner.
import { W } from '../dunya.js';
import { PI, uz, rnd, clamp, lerp, kayit, aciYak, yumusa } from '../cekirdek.js';
import { ses } from '../ses.js';
import { ag } from '../ag.js';
import { TUR } from '../dusman.js';
import { MODEL } from '../veri/esyalar.js';
import { KASABA } from '../veri/kasabaesya.js';
import { Asker } from '../karakter.js';
import { Hikaye, OrtakHikaye } from '../hikaye.js';
import { KASABA_BOLUM, KB } from './bolum.js';
import { HARITALAR } from './harita.js';
import { robotHazirla, robotYap, robotKukla, robotAdim, robotGoz, kurGovde, ROBOTLAR } from './robot.js';
import { isinKur, isinGuncel, sondur } from './isin.js';

const JEN = [[[-31, 24], [-9, 22.6], [-27, 31]], [[-26, -14.6], [-47, -18], [-30, -28]], [[33, -18], [12, -25], [27, -14]]];
const jenDalga = [['rBicak', 'rYari', 'rYari'], ['rNobet', 'rYari', 'rBicak'], ['rAgir', 'rBicak', 'rNobet']];

// --- ortam sesi: alçak rüzgâr ve zeminde sürünen kum. İki kayıt da düz çalar, dalga gibi kabarmaz
let ort = null; const ortam = v => {
  if (!v) { ort?.forEach(o => o?.birak()); ort = null; return; } const k = kayit.ayar.ortam ?? 1, B = W.harita.icinde?.(W.oyuncu?.x ?? 0, W.oyuncu?.z ?? 0), g = k * (B ? .35 : 1); if (!ort || !ort[0]) { ort = [ses.dongu('kkRuzgar', .001), ses.dongu('kkKum', .001)]; if (!ort[0]) { ort = null; return; } } ort[0].duzey(.3 * g); ort[1]?.duzey(.26 * g);
};

// --- ara sahnede görünen Bekçi: düşman listesinde değildir, yalnız yürür, durur, bakar
let gol = null; const golSil = () => { gol?.asker.sil(); gol = null; };
function golYap(x, z, a) { golSil(); gol = { T: TUR.rBekci, tur: 'rBekci', no: 0, x, z, vx: 0, vz: 0, kay: 0, sars: 0, can: 1, canTam: 1, nisan: a, hedA: a, hedV: 0, yol: [], asker: new Asker('rBekci', W.sahne) }; gol.asker.silahTak('percin'); gol.asker.kalca = a; kurGovde(gol); return gol; }
function golGuncel(dt) {
  const g = gol; if (!g) return; const p = g.yol[0], u = p ? uz(g.x, g.z, ...p) : 0; if (p && u < .25) g.yol.shift(); const y = g.yol[0]; if (y) g.hedA = Math.atan2(y[0] - g.x, y[1] - g.z); g.nisan = aciYak(g.nisan, g.hedA, yumusa(3, dt)); const h = y ? 1.5 : 0, k = yumusa(5, dt); g.vx = lerp(g.vx, Math.sin(g.nisan) * h, k); g.vz = lerp(g.vz, Math.cos(g.nisan) * h, k); g.x += g.vx * dt; g.z += g.vz * dt; const A = g.asker; A.ust.oyna(g.ates ? 'atesDur' : 'tasi', { gecis: .25 }); A.bak(g.bakA); A.hareket(g.vx, g.vz, g.nisan, { dt }); A.kok.position.set(g.x, 0, g.z); A.guncel(dt); robotAdim(g, dt); robotGoz(g, dt);
}
// --- kurtulanlar: bağlantısı kopan yarı robotlar silahsız yürüyerek atölyeden çıkar
let cik = []; const cikSil = () => { for (const c of cik) c.asker.sil(); cik = []; };
function cikGuncel(dt) { for (const c of cik) { c.t -= dt; const A = c.asker, h = c.t < 0 && c.x > c.son ? c.h : 0; c.v = lerp(c.v, h, yumusa(4, dt)); c.x -= c.v * dt; c.z += c.v * dt * c.yan; const a = Math.atan2(-1, c.yan); A.ust.oyna(['yarali','nobet','dinle','jog','sersem'][cik.indexOf(c)], { gecis: .2 }); A.yarali = c.yar; A.ik = 0; A.hareket(-c.v, c.v * c.yan, a, { dt }); A.kok.position.set(c.x, 0, c.z); A.guncel(dt); } }
Object.assign(KB, {
  golge(h, k) { const o = W.oyuncu; if (k === 0) { golYap(12.4, -7.4, -PI / 2).yol = [[8.2, -7]]; return; } gol ??= golYap(7.4, -7, -PI / 2); if (k === 1) { gol.yol = []; gol.hedA = Math.atan2(1.6 - gol.x, -1.4 - gol.z); gol.bakA = Math.atan2(1.6 - gol.x, -1.4 - gol.z); gol.parT = 2.4; W.sonra(.3, () => gol && ses.yer('rTara0', gol.x, gol.z, .8, { hiz: .7, yakin: 9 })); } else { gol.bakA = undefined; gol.yol = [[12.6, -8], [14, -16]]; } },
  uyan() { golYap(11.6, -7.6, -PI / 2).yol = [[7.2, -7]]; W.sonra(3, () => { if (!gol) return; gol.hedA = gol.bakA = Math.atan2(3.6 - gol.x, -2.2 - gol.z); gol.ates = 1; gol.parT = 3; ses.yer('rBoru', gol.x, gol.z, .9, { yakin: 12, uzak: 80 }); }); },
  uretec(h, i) { const [x, z] = W.harita.nokta.jen[i]; ses.yer('rOl1', x, z, 1.1, { yakin: 9, uzak: 70, hiz: .7 }); W.efekt.vurus(x, 1.2, z, { nx: 0, ny: 1, nz: .3 }, 'metal', 1.5); W.sonra(.35, () => ses.yer('rKivil0', x, z, .9)); W.hud.bilgi(`Üreteç kapandı ${h.yap.filter(k => k.ok).length}/3`, true); if (h.yonet) h.sonra(1.6, () => { if (h.A?.sayAd !== 'ÜRETEÇ') return; h.duyur('ROBOTLAR GELİYOR', ''); for (const s of h.cogalt(jenDalga[i].map((t, n) => [t, ...JEN[i][n], { hucum: 1 }]))) h.dogDus(s); }); },
  cikanlar() { cikSil(); for (const d of W.dusman) if (uz(d.x, d.z, 36, -3) < 7) d.asker.kok.visible = false; [[41, -4.4, .2, -.02, 35], [42.2, -3.4, .9, .1, 36.2], [43.4, -4.6, 1.7, .22, 34.4], [44.4, -3.6, 2.4, -.05, 37.6], [45.6, -4.4, 3, .12, 38.4]].forEach(([x, z, t, yan, son], i) => { const A = new Asker('rYari', W.sahne); A.kok.scale.setScalar(1.05 + i % 3 * .02); A.silahTak('tabanca'); A.silah.visible = false; const yar = i % 2 === 0; A.mal.userData.u.uIsik.value = 0; A.mal.color.setScalar(.9 + i * .05); A.kalca = A.nisan = -PI / 2; A.kok.position.set(x, 0, z); cik.push({ asker: A, x, z, t, yan, son, yar, v: 0, h: yar ? .8 : 1.15 }); }); },
  bittiMi: h => !!h.bek && !!h.bek.oldu && W.t - h.bek.oldu > 1.4,
  sahne() { },
  sonCekim(h) { const p = h.P || { x: 7, z: -7 }, F = W.harita.f, o = W.oyuncu, [x, z] = F.it(p.x + 1.5, p.z + 1.3, .4); o.x = x; o.z = z; o.nisan = o.asker.kalca = Math.atan2(p.x - x, p.z - z); o.asker.kok.position.set(x, 0, z); o.asker.tumOyna('diz', { ust: 1, gir: 9, dongu: true }); let a = [p.x + 3.4, 2, p.z - 1.6]; for (const [i, j] of [[3.4, -1.6], [-1.4, 3.6], [3.6, 2.6], [-3.2, -2]]) if (!F.dolu(p.x + i, p.z + j, .4) && F.gorur(p.x, 1, p.z, p.x + i, 1.8, p.z + j, false)) { a = [p.x + i, 1.9, p.z + j]; break; } return { a, a2: [a[0] - .5, 1.6, a[2]], b: [p.x + .5, .7, p.z + .4] }; }
});

const KasabaKat = Taban => class extends Taban {
  constructor(B, g) { super(B, g); isinKur(W.harita); W.harita.kareF = [isinGuncel, golGuncel, cikGuncel, () => { if ((this.orT = (this.orT || 0) - 1) < 0) { this.orT = 20; ortam(1); } }]; const s = document.querySelector('#patron span'); this.patAd = s.textContent; s.textContent = 'Kasaba Katili'; }
  get oyku() { return KASABA_BOLUM; }
  dogDus(s) {
    const [tur, x, z, o = {}] = s; if (!TUR[tur]?.robot) return super.dogDus(s); if (!this.yonet) return null; const [X, Z] = W.harita.f.it(x, z, TUR[tur].r + .08), d = robotYap(tur, X, Z, { ...o, silah: undefined }); if (o.dur) d.sabitDur = 1; d.adimNo = this.i; W.dusman.push(d);
    if (TUR[tur].patron) { d.can = d.canTam *= 1 + .6 * ((W.ag ? ag.oy.length : 1) - 1); d.gordu(true); d.gorT = W.t; this.bek = d; d.fazGec = f => this.faz(f); } return d;
  }
  /** Bekçi gövdesinin üçte birini kaybedince sersemler, kasabada kalan robotları çağırır */
  faz(f) { this.duyur('BEKÇİ ROBOTLARI ÇAĞIRDI', 'Sersemlemişken sırtındaki çekirdeği vur'); this.tel(f === 2 ? [['Bekçi', 'Kapılar kilitli kalacak. Bu bekçinin görevi.'], ['Nurullah', 'Sırtı açıkta, şimdi vurun!']] : [['Bekçi', 'Işıklar... neden bütün ışıklar söndü?'], ['Mehmet', 'Bir parçası hâlâ orada. Bitirin şunu!']]); for (const s of this.cogalt(f === 2 ? [['rYari', -8, 12], ['rBicak', 20, 10], ['rNobet', 22, -4]] : [['rBicak', -8, -6], ['rAgir', 24, 2], ['rYari', 4, 20]])) this.sonra(1.2, () => this.dogDus([s[0], s[1], s[2], { hucum: 1 }])); }
  cogalt(L) { const n = L.length; return super.cogalt(L).map((d, i) => i < n ? d : [['rYari', 'rNobet', 'rBicak'][i % 3], d[1], d[2], d[3]]); }
  gir(i, tekrar) { this.bek = null; W.hud.patron(null); super.gir(i, tekrar); if (this.hazir) golSil(); }
  geri(n) { golSil(); super.geri(n); }
  guncel(dt) {
    super.guncel(dt); if (this.hazir && gol && !W.sin) golSil(); this.P = W.dusman.find(d => d.tur === 'rBekci'); const p = this.P; W.hud.patron(p && !p.oldu && !W.sin ? p.can / p.canTam : null);
    if (p?.oldu && !this.pat) { this.pat = 1; W.yavas = 1.4; if (this.yonet) for (const d of W.dusman) if (!d.oldu) W.sonra(rnd(.4, 1.6), () => d.oldu || d.ol({ dx: rnd(-1, 1), dz: rnd(-1, 1), x: d.x, y: 1.2, z: d.z, guc: .3, kim: p })); for (let i = 0; i < 3; i++) W.sonra(.5 + i * .5, () => W.efekt.patlama(p.x + rnd(-.6, .6), p.z + rnd(-.6, .6), .5, 1.4)); } else if (p && !p.oldu) this.pat = 0;
  }
  kapat() { super.kapat?.(); golSil(); cikSil(); ortam(0); sondur(); W.hud.patron(null); document.querySelector('#patron span').textContent = this.patAd; }
};
class Kasaba extends KasabaKat(Hikaye) { }
class OrtakKasaba extends KasabaKat(OrtakHikaye) {
  constructor(B, g) { super(B, g); this.bag({ kkB: m => { if (!this.ev) W.dusman.find(d => d.no === m.no)?.halAl?.(m); } }); }
  kuklaYap(o) { return TUR[o.tur]?.robot ? robotKukla(o) : super.kuklaYap(o); }
}
ag.EV_ILETI.add('kkB');

/** gölgelendiriciler yükleme ekranında derlensin diye ana dosyanın çizdirdiği gövdeler */
W.isitRobot = Object.keys(ROBOTLAR);
export function kur(HARITA, GOREV) {
  robotHazirla(); const S = MODEL.silah;
  S.ark ??= { ...KASABA.kArk, namlu: .73, lazer: [0, .1, .2], kovan: [-.03, .06, .05], sol: [0, 0, .27], goz: .146 }; S.ray ??= { ...KASABA.kRay, namlu: .815, lazer: [0, .1, .25], kovan: [-.03, .06, .05], sol: [0, -.02, .25], goz: .188 }; S.percin ??= { ...KASABA.kPercin, namlu: .444, lazer: [0, .09, .15], kovan: [-.05, .05, .05], sol: [0, .01, .2] };
  for (const ad in HARITALAR) HARITA[ad] = HARITALAR[ad];
  for (const G of GOREV) { const B = G.oyku === 'kasaba' && KASABA_BOLUM.find(b => b.id === G.id); if (B) { G.S = class extends Kasaba { constructor(s, g) { super(B, g?.devam && kayit.hikaye?.[B.id]); } }; G.O = class extends OrtakKasaba { constructor(s, g) { super(B, g); } }; } }
}
export const sesler = async () => { const m = await import('../veri/ksesler.js'); await ses.ekle(m.KSES); };
