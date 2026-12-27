// Hayatta kalma ortak kısmı: nefes, bulaşma, sargı, bıçak, yağma, basılı tutma işi, gürültü halkası
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, TAU, clamp, uz, rnd, sec, titret, $ } from '../cekirdek.js';
import { Temel } from '../gorev.js';
import { girdi } from '../girdi.js';
import { ses } from '../ses.js';
import { esyaGeo, metalMal } from '../modeller.js';
import { Zombi, arkasinda } from './zombi.js';
import { katki, MALZEME } from '../zkayit.js';

const EL = { nefes: $('.nefes i'), bulas: $('.bulas i'), sargi: $('#dsargi span'), sargiB: $('#dsargi'), yazi: $('#ssargi') };
const halG = new T.RingGeometry(.965, 1, 64).rotateX(-PI / 2);
/** arama yerleri: ne kadar sürer, ne verir [malzeme, en az, en çok], şans: kişisel eşya */
const YAGMA = {
  odun: { ad: 'ODUN AL', sn: 1.4, m: { odun: [6, 9] }, ses: 'tahta', sans: 0 }, enkaz: { ad: 'ENKAZI SÖK', sn: 2.4, m: { hurda: [6, 9], yakit: [0, 2] }, ses: 'metal', sans: .35 }, canta: { ad: 'ÇANTAYI ARA', sn: 1.3, m: { kumas: [1, 3] }, sans: 1 }, cadir: { ad: 'ÇADIRI ARA', sn: 1.6, m: { kumas: [3, 5], odun: [0, 2] }, sans: .6 }, fici: { ad: 'YAKIT AL', sn: 1.8, m: { yakit: [2, 3], hurda: [1, 3] }, ses: 'metal', sans: 0 }, kasa: { ad: 'SANDIĞI AÇ', sn: 1.6, m: { hurda: [3, 5], odun: [2, 4], kumas: [0, 2] }, sans: 1 }
};
export const donguler = []; /** sürekli sesler: bölüm kapanınca susar */ export const donguBasla = (ad, g, hiz) => { const d = ses.dongu(ad, g, hiz); if (d) donguler.push(d); return d; }; export const donguSus = () => { for (const d of donguler.splice(0)) d.birak(); };

export class Hayat extends Temel {
  constructor(g) {
    super(); this.g = g; const o = W.oyuncu; W.hayatta = this; W.atTur = [3, 2]; W.atAd = ['ŞİŞE', 'MOLOTOF']; document.body.classList.add('zom'); donguSus(); this.cep = Object.fromEntries(Object.keys(MALZEME).map(k => [k, 0])); this.aranan = 0; this.halkalar = []; this.kat_ = katki(); this.donat(o);
    this.ruzgar = donguBasla('ruzgar', .3); this.oy = [];
  }
  olen() { }
  /** sahne değişirken: sürekli sesler susar */
  kapat() { donguSus(); }
  donat(o) { const K = this.kat_; o.can = 100 + K.can; o.canTam = 100 + K.can; o.zirh = 0; o.nefes = 100; o.bul = 0; o.bomba = 2; o.sis = K.molotof; o.sargi = K.sargi; o.S.forEach((s, i) => s.yedek = Math.min(s.S.y, s.S.s * (i + K.mermi))); }
  /** gürültü yarıçapı: ormanda ayak sesi daha uzağa gider; halka duyulan alanı gösterir */
  gurultu(x, z, r, kim) { if (kim && kim.taraf !== 'dusman') { if (r === 8) r = 11; else if (r === 3.6) r = 4.5; if (r < 46 && kim === W.oyuncu && !kim.arabada) this.halka(x, z, r, r > 9 ? 0xffb58a : 0xdfe8ee, r > 9 ? .3 : .15); } return r; }
  halka(x, z, r, renk = 0xffffff, op = .4) { let h = this.halkalar.find(h => h.t <= 0); if (!h) { if (this.halkalar.length > 7) return; const m = new T.Mesh(halG, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })); m.renderOrder = 4; m.position.y = .05; W.sahne.add(m); W.gec.push(m); this.halkalar.push(h = { m }); } h.t = h.s = .55; h.r = r; h.op = op; h.m.material.color.set(renk); h.m.position.x = x; h.m.position.z = z; h.m.visible = true; }
  kayar(o) { if (o.nefes < 20) { if (W.t - (this.nfT ?? -9) > 2) { this.nfT = W.t; W.hud.bilgi('Nefesin yetmiyor'); } return false; } o.nefes -= 20; return true; }
  isirdi(o, b) { if (o !== W.oyuncu) return; o.bul = Math.min(100, o.bul + b); if (!this.isI) { this.isI = 1; W.hud.duyuru('ISIRILDIN', 'Bulaşma dolarsa canın erir. Sargı temizler.'); } }
  sar(o) { if (o.oldu || o.arabada || o.tutuk > 0 || !(o.sargi > 0)) { if (!o.sargi) W.hud.bilgi('Sargın yok'); return; } if (o.can >= o.canTam - 1 && !o.bul) { W.hud.bilgi('Yaran yok'); return; } o.dolIptal(); this.yay?.({ k: 'el', a: 'sargi' }); o.sargi--; o.tutuk = 1.9; o.asker.tumOyna('tamir', { gir: 9, dongu: true, hiz: 1.3 }); ses.cal('kumas0', .8); W.sonra(.8, () => ses.cal('kumas0', .6)); o.tutukBit = () => { if (o.oldu) return; o.can = Math.min(o.canTam, o.can + 45); o.bul = Math.max(0, o.bul - 40); W.hud.bilgi('Yaranı sardın', 1); }; }
  /** sessiz bıçak ya da yakın darbe */
  bicakla(d) {
    const o = W.oyuncu, a = Math.atan2(d.x - o.x, d.z - o.z), sessiz = arkasinda(o, d) && !d.T.dev; if (!sessiz) { if (o.nefes < 12) { this.kayar(o); return; } o.nefes -= 12; } o.dolIptal(); o.tutuk = sessiz ? .95 : .62; o.nisan = o.asker.kalca = o.asker.nisan = a; o.vx = o.vz = 0; const hiz = sessiz ? 1.35 : 1.9; o.asker.tumOyna('bicak', { gir: 16, hiz }); this.elBicak(o); this.yay?.({ k: 'el', a: 'bicak' }); if (sessiz) { d.sars = 2; d.vx = d.vz = 0; } o.tutukBit = () => this.elBicak(o, 1); ses.cal('bicak1', .5, { hiz: rnd(.95, 1.1) });
    W.sonra(sessiz ? .36 : .24, () => { if (o.oldu || d.oldu || uz(o.x, o.z, d.x, d.z) > 2.2) return; const b = Math.atan2(d.x - o.x, d.z - o.z); titret(30); d.vur(sessiz ? 9999 : d.T.dev && arkasinda(o, d) ? 150 : 46, { dx: Math.sin(b), dz: Math.cos(b), x: d.x, y: 1.35, z: d.z, kim: o, bicak: 1, sessiz: sessiz ? 1 : 0 }); W.gurultu(o.x, o.z, sessiz ? 2.4 : 5, o); });
  }
  elBicak(o, sil) { const A = o.asker, kok = A.silahKok; if (sil) { o.bicakM?.removeFromParent(); o.bicakM = null; if (A.silah) A.silah.visible = true; return; } if (A.silah) A.silah.visible = false; if (o.bicakM) return; const m = o.bicakM = new T.Mesh(esyaGeo('zBicak'), metalMal); m.scale.setScalar(1.25); kok.add(m); }
  /** en yakın bıçaklanabilir zombi */
  bicakHedef() { const o = W.oyuncu; let en = 1.75, B = null; for (const d of W.dusman) { if (d.oldu || !d.T?.zombi) continue; const u = uz(o.x, o.z, d.x, d.z); if (u < en && W.harita.f.gorur(o.x, 1, o.z, d.x, 1, d.z, false)) { en = u; B = d; } } return B; }
  /** arada duvar yok */
  uzanir(x, z, atla) { const o = W.oyuncu, u = uz(o.x, o.z, x, z); return u < .4 || !W.harita.f.isin(o.x, 1.7, o.z, (x - o.x) / u, 0, (z - o.z) / u, u - .1, atla); }
  /** yakındaki yağma yeri */
  araBul() { const o = W.oyuncu; let en = 2.3, B = null; for (const a of W.harita.ara || []) { if (a.bos) continue; const u = uz(o.x, o.z, a.x, a.z); if (u < en && this.uzanir(a.x, a.z, a.e?.e)) { en = u; B = a; } } return B && this.araIs(B); }
  araIs(a) { const Y = YAGMA[a.tur]; return { k: 'ara' + a.no, ad: Y.ad, sn: Y.sn, ses: 3.4, sur: t => { if ((this.araS ?? -9) < W.t - .75) { this.araS = W.t; Y.ses ? ses.cal(Y.ses + (Math.random() * 3 | 0), .35) : ses.cal('ara' + (1 + Math.random() * 2 | 0), .6); } }, yap: () => this.yagmala(a) }; }
  /** malzeme herkesindir, mermi ve sargı bulanındır */
  yagmala(a, baskasi) {
    if (a.bos) return; a.bos = 1; this.aranan++; if (a.isik) { a.isik.visible = false; } const Y = YAGMA[a.tur], r = n => { const s = Math.sin((a.no + 1) * 78.23 + n * 37.7 + (this.tohum || 0)) * 43758.5; return s - Math.floor(s); }, L = []; let n = 0; for (const k in Y.m) { const [x, y] = Y.m[k], v = x + Math.floor(r(++n) * (y - x + 1)); if (v) { this.cep[k] += v; L.push(`+${v} ${MALZEME[k].toLocaleLowerCase('tr')}`); } }
    if (L.length) W.hud.bilgi(L.join('  '), 1); if (baskasi) return; ses.cal('al', .8); this.yay?.({ k: 'ara', no: a.no }); const o = W.oyuncu; if (rnd() > Y.sans) return; const t = rnd(), sargiAz = o.sargi < 1; if (sargiAz && t < .55 || t < .28) { o.sargi++; W.hud.bilgi('+1 sargı'); } else if (t < .66) { for (const s of o.S) s.yedek = Math.min(s.S.y, s.yedek + Math.ceil(s.S.s * .7)); W.hud.bilgi('+Mermi'); } else if (t < .88) { o.bomba += 2; W.hud.bilgi('+2 şişe'); } else { o.sis++; W.hud.bilgi('+1 molotof'); }
  }
  /** basılı tutulan iş: {k, ad, sn, sur, yap} */
  etkiles(dt, A) {
    const o = W.oyuncu; if (o.arabada) { this.isK = null; W.hud.kullan(Math.abs(o.arabada.v) < 5 && W.t - o.arabada.binT > .8 ? 'İN' : null); return; } if (!A || o.oldu || o.tutuk > 0) { if (this.isK) { this.isK = null; this.isT = 0; } W.hud.kullan(null); if (!girdi.etkilesim) this.birak = false; return; } if (this.isK !== A.k) { this.isK = A.k; this.isT = 0; }
    if (!girdi.etkilesim) { this.birak = false; this.isT = Math.max(0, this.isT - dt * 3); } else if (!this.birak) { this.isT += dt; if (A.sn) { A.sur?.(this.isT, dt); if (A.ses && (this.isS ?? -9) < W.t - 1) { this.isS = W.t; W.gurultu(o.x, o.z, A.ses, o); } } if (this.isT >= A.sn) { this.isT = 0; this.birak = true; A.yap(); W.hud.kullan(null); return; } } W.hud.kullan(A.ad, A.sn ? clamp(this.isT / A.sn, 0, 1) : 0);
  }
  guncel(dt) {
    super.guncel(dt); const o = W.oyuncu; for (const h of this.halkalar) { if (h.t <= 0) continue; h.t -= dt; const f = 1 - h.t / h.s; h.m.scale.set(h.r * (.35 + .65 * Math.sqrt(f)), 1, h.r * (.35 + .65 * Math.sqrt(f))); h.m.material.opacity = h.op * (1 - f * f); if (h.t <= 0) h.m.visible = false; }
    if (!o.oldu) { if (o.kos) { o.nefes -= dt * 13; this.nfB = W.t; if (o.nefes <= 0) { o.nefes = 0; o.yorgun = 1; } } else if (W.t - (this.nfB ?? -9) > .7) o.nefes = Math.min(100, o.nefes + dt * (o.hizG > .6 && !o.egik ? 13 : 21)); if (o.yorgun && o.nefes > 32) o.yorgun = 0; if (o.bul > 0) { o.bul = Math.min(100, o.bul + dt * .22); if (o.bul >= 100 && !o.arabada) { o.can -= dt * 2.6; if ((this.blT = (this.blT || 0) - dt) <= 0) { this.blT = 3.5; ses.cal('aci' + (Math.random() * 4 | 0), .4); W.hud.bilgi('Bulaşma ilerledi, sargı kullan'); } if (o.can <= 0) o.ol({ dx: Math.sin(o.nisan), dz: Math.cos(o.nisan), x: o.x, y: 1, z: o.z }); } } if (girdi.sargi) { girdi.sargi = false; this.sar(o); } }
    { let u = 99; for (const a of W.harita.atesler || []) { const q = uz(a[0], a[1], o.x, o.z); u = Math.min(u, q); if (q < 19 && Math.random() < dt * (W.efekt.dusuk ? 9 : 18)) W.efekt.N.at(a[0] + rnd(-.2, .2), .22, a[1] + rnd(-.2, .2), rnd(-.12, .12), rnd(.8, 1.5), rnd(-.12, .12), { o: rnd(.4, .75), s0: rnd(.32, .5), s1: .08, k: Math.random() * 3 | 0, c: [3, 1.35, .34], c1: [.8, .1, .02], a: .95 }); } if (u < 14 && !this.atS) this.atS = donguBasla('atesS', 0); this.atS?.duzey(clamp(1 - u / 13, 0, 1) * .6); }
    this.gosterge(o);
  }
  gosterge(o) { const y = (e, k, v) => { if (this[k] !== v) { this[k] = v; e(v); } }; y(v => EL.nefes.style.transform = `scaleX(${v})`, 'g1', (o.nefes / 100).toFixed(2)); y(v => EL.nefes.parentElement.classList.toggle('yok', v), 'g2', o.nefes > 99); y(v => EL.bulas.style.transform = `scaleX(${v})`, 'g3', (o.bul / 100).toFixed(2)); y(v => EL.bulas.parentElement.classList.toggle('yok', v), 'g4', !(o.bul > 0)); y(v => { EL.sargi.textContent = v; EL.sargiB.classList.toggle('yok', !v); EL.yazi.textContent = 'SARGI ' + v; }, 'g5', o.sargi); }
  /** yapılacak iş önceliği: sessiz bıçak, yağma ve görev, yakın darbe */
  isSec(gorevIs) {
    const o = W.oyuncu; if (o.oldu || o.arabada || o.at > 0) return null; const d = this.bicakHedef(), s = d && arkasinda(o, d); if (s) return { k: 'bicak' + d.no, ad: d.T.dev ? 'SIRTINDAN VUR' : 'SESSİZCE BIÇAKLA', sn: 0, yap: () => this.bicakla(d) }; if (d) return { k: 'darbe', ad: 'BIÇAK', sn: 0, yap: () => this.bicakla(d) }; return gorevIs?.() || this.araBul();
  }
  /** kimsenin görmediği yerden zombi getirir */
  surule(tur, L, o = {}) { const F = W.harita.f, E = [W.oyuncu, ...W.dost].filter(k => !k.oldu), K = sec(E.length ? E : [W.oyuncu]), acik = p => E.every(k => uz(p[0], p[1], k.x, k.z) > 15); let p; if (L?.length) { const A = L.filter(acik); p = A.length ? A[Math.random() * A.length | 0] : L[Math.random() * L.length | 0]; } else for (let i = 0; i < 14; i++) { const a = rnd(TAU), r = rnd(19, 25), q = [K.x + Math.sin(a) * r, K.z + Math.cos(a) * r]; if (acik(q) && Math.abs(q[0]) < F.w / 2 - 1.5 && Math.abs(q[1]) < F.d / 2 - 1.5 && !F.dolu(q[0], q[1], .5) && (!o.sag || q[0] < o.sag)) { p = q; break; } } if (!p) return null; const [x, z] = F.it(p[0] + rnd(-1, 1), p[1] + rnd(-1, 1), .4), d = new Zombi(tur, x, z, { hucum: o.hucum ?? 1 }); W.dusman.push(d); return d; }
}
