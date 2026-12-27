// Merkez: temiz bölgedeki yerin. Evini ve bölgeni parça parça kurarsın, arabanı garajda yaparsın.
import * as T from 'three';
import { W } from '../dunya.js';
import { PI, clamp, uz, rnd, $, ekran } from '../cekirdek.js';
import { girdi } from '../girdi.js';
import { ses } from '../ses.js';
import { esyaGeo } from '../modeller.js';
import { Harita, OLCU, esyaKes, kesik } from '../harita.js';
import { Hayat, donguBasla } from './hayat.js';
import { Araba } from './araba.js';
import { YAPI, ARABA, RENKLER, MALZEME, kamp, kampKaydet, yeter, harca, bedel } from '../zkayit.js';

const KAT = { ev: 'Ev', bolge: 'Bölge' }, yari = (y, r) => { const [w, d] = y.olcu || [2, 2]; return r % 2 ? [d / 2, w / 2] : [w / 2, d / 2]; };
/** parçayı ızgaraya oturtur: kenar parçaları 2 metrelik karelerin kenarına, döşeme ve çatı ortasına, eşya yarım metreye */
export function oturt(t, x, z, r) { const Y = YAPI[t], tek = v => Math.floor(v / 2) * 2 + 1, cift = v => Math.round(v / 2) * 2; if (Y.kenar) return r % 2 ? [cift(x), tek(z)] : [tek(x), cift(z)]; if (Y.yer || Y.ust) return [tek(x), tek(z)]; return [Math.round(x * 2) / 2, Math.round(z * 2) / 2]; }
/** burada kurulabilir mi; olmazsa nedeni */
export function kurulur(t, x, z, r, L, alan) {
  const Y = YAPI[t]; if (!Y) return 'Bilinmeyen parça'; const [w, d] = Y.kenar ? r % 2 ? [.1, 1] : [1, .1] : yari(Y, r); if (Math.abs(x) + w > alan[0] || Math.abs(z) + d > alan[1]) return 'Alanın dışında'; if (Y.en && L.filter(y => y[0] === t).length >= Y.en) return Y.en > 1 ? `En çok ${Y.en} tane` : 'Bundan bir tane yeter'; if (Y.gerek && !L.some(y => y[0] === Y.gerek)) return `Önce ${YAPI[Y.gerek].ad.toLocaleLowerCase('tr')} kur`;
  for (const [t2, x2, z2, r2] of L) { const Q = YAPI[t2]; if (!Q) continue; if (Y.kenar && Q.kenar) { if (x === x2 && z === z2) return 'Burada parça var'; continue; } if (Y.yer || Q.yer || Y.ust || Q.ust) { if (t === t2 && x === x2 && z === z2) return 'Burada parça var'; continue; } const [w2, d2] = Q.kenar ? r2 % 2 ? [.1, 1] : [1, .1] : yari(Q, r2), p = Y.kenar || Q.kenar ? .16 : .04; if (Math.abs(x - x2) < w + w2 - p && Math.abs(z - z2) < d + d2 - p) return 'Yer dolu'; } return '';
}
const O = new T.Object3D(), C = new T.Color(), RENK = { mDuvar: 0xb9b3a4, mPencere: 0xb9b3a4, mKapi: 0xb9b3a4, mZemin: 0xb9b3a4 };

export class Merkez extends Hayat {
  constructor(s, g) {
    super(g); W.baris = 1; document.body.classList.add('merkezde'); this.kap = $('#insa') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'insa' })); $('#ui').append(this.kap); this.mesh = []; this.F_ = []; this.kat = 'ev'; this.sec = null; this.r = 0; this.g_ = null; this.say0 = W.harita.lambalar.length;
    const h = W.harita; for (let i = h.lam.length; i < h.kal.lamba; i++) { const l = new T.PointLight(0xffc27a, 0, 15, 1.6); h.g.add(l); h.lam.push(l); } this.catiU = { value: 0 }; this.catiM = kesik(new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), .5, this.catiU); { const e = this.catiM.onBeforeCompile; this.catiM.onBeforeCompile = (s, r) => { e.call(this.catiM, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb*vColor.rgb;'); }; const k = this.catiM.customProgramCacheKey; this.catiM.customProgramCacheKey = () => k() + 'cati'; } h.cop.push(this.catiM);
    this.gm = new T.MeshBasicMaterial({ color: 0x6fe39a, transparent: true, opacity: .55, depthWrite: false, fog: false }); this.don = 0; this.dizi(); W.oyuncuOldu = () => { }; W.hud.gorev('Merkezin', this.k().yapi.length ? '' : 'İnşa’ya bas, ilk duvarını kur. Malzeme bölümlerden gelir.'); this.dinle(); this.ciz();
  }
  /** hangi merkez: kendi kaydım ya da oda sahibinin merkezi */
  k() { return this.uzak || kamp(); }
  kapat() { super.kapat(); this.kap.innerHTML = ''; this.kap.className = ''; this.birakT?.abort(); }
  dinle() {
    this.birakT = new AbortController; const s = { signal: this.birakT.signal }, D = $('#dokunma'); const yer = e => { const p = ekran.k(e); return girdi.yerBul(p.x, p.y); };
    D.addEventListener('pointerdown', e => { if (!this.sec) return; if (e.pointerType === 'mouse') { if (e.button === 0) this.onay(); return; } const p = ekran.k(e); if (p.x < ekran.w * .4) return; const q = yer(e); if (q) { this.el = q; this.surP = e.pointerId; } }, s);
    addEventListener('pointermove', e => { if (e.pointerId !== this.surP || !this.sec) return; const q = yer(e); if (q) this.el = q; }, s); addEventListener('pointerup', e => { if (e.pointerId === this.surP) this.surP = undefined; }, s);
    addEventListener('keydown', e => { if (!girdi.acik() || e.repeat) return; if (e.code === 'KeyB') this.ac(this.panel === 'insa' ? '' : 'insa'); if (e.code === 'KeyR' && this.sec) { this.r = (this.r + 1) % 4; } if (e.code === 'KeyX' && this.panel === 'insa') this.secili(this.sec === 'sok' ? null : 'sok'); }, s);
    this.kap.onpointerdown = e => e.stopPropagation(); this.kap.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; ses.cal('tik', .5); const n = b.dataset; if (n.p !== undefined) this.ac(n.p); else if (n.kat) { this.kat = n.kat; this.secili(null); } else if (n.t) this.secili(this.sec === n.t ? null : n.t); else if (n.is === 'don') this.r = (this.r + 1) % 4; else if (n.is === 'kur') this.onay(); else if (n.is === 'menu') W.E.zombi(); else if (n.ver !== undefined) this.ver?.(); else if (n.oda !== undefined) this.odaya?.(); else if (n.tak !== undefined) this.iste({ k: 'tak' }); else if (n.renk) this.iste({ k: 'renk', r: +n.renk }); };
  }
  // --- değişiklikler tek yerden geçer: odada istek sahibine gider
  iste(m) { this.uygula(m); }
  uygula(m, ben = true) {
    const K = this.k(), L = K.yapi, not = t => { if (ben) W.hud.bilgi(t); return false; }; if (m.k === 'kur') { const Y = YAPI[m.t]; if (!Y) return false; const [x, z] = oturt(m.t, m.x, m.z, m.r), n = kurulur(m.t, x, z, m.r, L, W.harita.nokta.alan); if (n) return not(n); if (!yeter(Y.b)) return not('Malzeme yetmiyor: ' + bedel(Y.b)); harca(Y.b); L.push([m.t, x, z, m.r % 4]); this.sesYer('cekic' + (1 + Math.random() * 2 | 0), x, z); this.toz(x, z); }
    else if (m.k === 'sok') { const i = L.findIndex(y => y[0] === m.t && y[1] === m.x && y[2] === m.z); if (i < 0) return false; const Y = YAPI[m.t], bag = L.find(y => YAPI[y[0]].gerek === m.t); if (bag) return not(`Önce ${YAPI[bag[0]].ad.toLocaleLowerCase('tr')} sökülmeli`); if (m.t === 'garaj' && K.araba.n) return not('İçinde araban var'); L.splice(i, 1); harca(Y.b, 1); this.sesYer('tahta', m.x, m.z); this.toz(m.x, m.z); }
    else if (m.k === 'tak') { const A = ARABA[K.araba.n]; if (!A) return false; if (!L.some(y => y[0] === 'garaj')) return not('Önce garaj kur'); if (!yeter(A.b)) return not('Malzeme yetmiyor: ' + bedel(A.b)); harca(A.b); K.araba.n++; ses.cal('cekicT', .8); W.sonra(.4, () => ses.cal('cekic1', .8)); if (ben) W.hud.duyuru(A.ad.toLocaleUpperCase('tr') + ' TAKILDI', K.araba.n === 3 ? 'Artık sürebilirsin' : K.araba.n === 4 ? 'Son Yol bölümü açıldı' : ''); this.arabaD = 1; }
    else if (m.k === 'renk') { if (K.araba.n < 4 || !RENKLER[m.r]) return false; K.araba.renk = m.r; this.arabaD = 1; } else return false; this.kaydet(); this.dizi(); this.ciz(); this.degisti?.(); return true;
  }
  kaydet() { kampKaydet(); }
  sesYer(ad, x, z) { ses.yer(ad, x, z, .9); } toz(x, z) { for (let i = 0; i < 7; i++) W.efekt.adimTozu(x + rnd(-.8, .8), z + rnd(-.8, .8), rnd(-1.4, 1.4), rnd(-1.4, 1.4)); }
  // --- dünyadaki parçalar: her tür tek çizim
  dizi() {
    const h = W.harita, L = this.k().yapi; for (const m of this.mesh.splice(0)) { m.removeFromParent(); m.dispose(); } for (const b of this.F_.splice(0)) { const i = h.f.e.indexOf(b); if (i >= 0) h.f.e.splice(i, 1); } h.lambalar.length = this.say0; h.atesler = []; const G = {}; for (const y of L) if (YAPI[y[0]]) (G[y[0]] ??= []).push(y);
    for (const t in G) { const Y = YAPI[t], g = esyaGeo(Y.m), b = g.boundingBox, I = new T.InstancedMesh(g, Y.ust ? this.catiM : esyaKes, G[t].length); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; G[t].forEach(([, x, z, r], i) => { O.position.set(x, (Y.ust ? 2.5 : 0) - (Y.ust ? 0 : Math.min(0, b.min.y)), z); O.rotation.set(0, r * PI / 2, 0); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, C.set(RENK[Y.m] ?? 0xffffff)); this.carpan(t, x, z, r); }); h.g.add(I); this.mesh.push(I); } h.f.tara();
    const jen = !!G.jenerator, isik = (x, y, z, renk, g) => { h.lambalar.push({ x, y, z, renk, g }); const s = new T.Sprite(Harita.pir); if (!Harita.pir) return; s.position.set(x, y + .32, z + .1); h.g.add(s); s.dispose = () => { }; this.mesh.push(s); }; if (jen) for (const [, x, z] of G.lamba || []) isik(x, esyaGeo('lamba').boundingBox.max.y - .15, z, 0xffd9a0, 46); for (const [, x, z] of G.ates || []) { isik(x, .75, z, 0xff8a3c, 26); h.atesler.push([x, z]); } this.jenY = G.jenerator?.[0]; this.arabaKoy(G.garaj?.[0]);
  }
  carpan(t, x, z, r) { const Y = YAPI[t], F = W.harita.f, ol = OLCU[Y.m] || {}, a = r * PI / 2, ek = (lx, lz, hw, hd, h, tip = 'tahta') => { const c = Math.cos(a), s = Math.sin(a); this.F_.push(F.ekle(x + lx * c + lz * s, z - lx * s + lz * c, hw, hd, h, { a, tip, siperYok: 1 })); }; if (t === 'kapi') { ek(-.87, 0, .13, .1, 2.5); ek(.87, 0, .13, .1, 2.5); return; } if (t === 'garaj') { for (const s of [-1, 1]) ek(s * 2.1, 0, .1, 3.05, 3); ek(0, -3.05, 2.1, .1, 3); return; } if (ol.yok) return; const b = esyaGeo(Y.m).boundingBox; ek(0, 0, ol.kes?.[0] || ol.ince || (b.max.x - b.min.x) / 2, ol.kes?.[1] || ol.ince || (b.max.z - b.min.z) / 2, ol.kes?.[2] || b.max.y - b.min.y, ol.tip); }
  /** araba garajda durur; sürülmüşse bırakıldığı yerde kalır */
  arabaKoy(gar) { const K = this.k().araba; if (!K.n || !gar) { if (this.araba && !gar) this.arabaSil(); return; } if (this.araba && !this.arabaD) { if (!this.araba.sofor) { this.araba.e = null; this.araba.dur(); } return; } const e = this.araba, [, x, z, r] = gar, yer = e && e.surulmus ? [e.x, e.z, e.a] : [x + Math.sin(r * PI / 2) * .1, z + Math.cos(r * PI / 2) * .1, r * PI / 2]; if (e?.sofor) return; this.arabaSil(); this.arabaD = 0; this.araba = W.araba = new Araba(...yer, K); this.araba.surulmus = e?.surulmus; }
  arabaSil() { const e = this.araba; if (!e) return; e.kalk(); e.m.removeFromParent(); this.araba = W.araba = null; }
  // --- arayüz
  ac(p) { this.panel = p; W.kamOz = p ? 3.4 : 0; this.secili(null); } secili(t) { this.sec = t; this.el = null; this.hayalet(t); document.body.classList.toggle('kur', !!this.panel); W.kurT = t; this.ciz(); }
  hayalet(t) { this.hy?.removeFromParent(); this.hy = null; if (!t || t === 'sok') return; const m = new T.Mesh(esyaGeo(YAPI[t].m), this.gm); m.renderOrder = 6; W.sahne.add(m); W.gec.push(m); this.hy = m; }
  mal() { const m = this.k().m; return `<p class="mal">${Object.keys(MALZEME).map(k => `<span>${MALZEME[k]} <b>${m[k]}</b></span>`).join('')}</p>`; }
  ciz() {
    const K = this.k(), dk = girdi.dokun, tb = (p, ad, t) => `<button class="btn kucuk${this.panel === p ? ' sec' : ''}" data-p="${this.panel === p ? '' : p}">${ad}${dk || !t ? '' : ` (${t})`}</button>`; let h = ''; if (this.panel === 'insa') {
      const Y = YAPI[this.sec]; h = `<div class="ipanel"><div class="isat">${Object.entries(KAT).map(([k, a]) => `<button class="btn kucuk${this.kat === k ? ' sec' : ''}" data-kat="${k}">${a}</button>`).join('')}<button class="btn kucuk${this.sec === 'sok' ? ' sec' : ''}" data-t="sok">Sök</button>${this.sec ? `${this.sec === 'sok' || Y?.yer || Y?.ust ? '' : `<button class="btn kucuk" data-is="don">Döndür${dk ? '' : ' (R)'}</button>`}${dk ? `<button class="btn kucuk bir" data-is="kur">${this.sec === 'sok' ? 'Sök' : 'Kur'}</button>` : ''}` : ''}</div><div class="ilist">${Object.entries(YAPI).filter(([, y]) => y.kat === this.kat).map(([t, y]) => { const n = yapiSayL(K.yapi, t), dolu = y.en && n >= y.en; return `<button class="ik${this.sec === t ? ' sec' : ''}${dolu || !yeterM(K.m, y.b) ? ' az' : ''}" data-t="${t}"><b>${y.ad}</b><small>${dolu ? 'Kuruldu' : bedel(y.b)}</small></button>`; }).join('')}</div><p class="iacik">${this.sec === 'sok' ? (dk ? 'Sökülecek parçaya dokun, sonra Sök’e bas.' : 'Sökülecek parçaya tıkla.') + ' Malzemenin tamamı geri gelir.' : Y ? Y.acik : dk ? 'Parça seç, ekranda yerine dokun, Kur’a bas.' : 'Parça seç, yerine tıkla.'}</p></div>`;
    } else if (this.panel === 'araba') { const n = K.araba.n, A = ARABA[n], gar = K.yapi.some(y => y[0] === 'garaj'); h = `<div class="ipanel"><div class="ilist asama">${ARABA.map((a, i) => `<div class="ik${i < n ? ' tamam' : i === n ? ' sec' : ' az'}"><b>${a.ad}</b><small>${i < n ? 'Takılı' : bedel(a.b)}</small></div>`).join('')}</div><p class="iacik">${!gar ? 'Araba için önce İnşa bölümünden garaj kur. Garaj da jeneratör ister.' : A ? A.acik : 'Araban hazır. Yanına gidip binebilirsin.'}</p><div class="isat">${gar && A ? `<button class="btn kucuk bir" data-tak ${yeterM(K.m, A.b) ? '' : 'disabled'}>${A.ad} tak</button>` : ''}${n > 3 ? RENKLER.map(([ad, c], i) => `<button class="renk${K.araba.renk === i ? ' sec' : ''}" data-renk="${i}" aria-label="${ad}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('') : ''}</div></div>`; }
    this.kap.innerHTML = `${h}<div class="ibar">${this.mal()}<div class="isat">${tb('insa', 'İnşa', 'B')}${tb('araba', 'Araba')}${this.ekBar?.() ?? '<button class="btn kucuk" data-is="menu">Bölümler</button>'}</div></div>`;
  }
  /** seçilen parçayı kurar ya da işaretliyi söker */
  onay() { if (!this.sec || !this.gh) return; if (this.sec === 'sok') { const y = this.gh.y; if (y) this.iste({ k: 'sok', t: y[0], x: y[1], z: y[2] }); return; } this.iste({ k: 'kur', t: this.sec, x: this.gh.x, z: this.gh.z, r: this.r }); }
  guncel(dt) {
    super.guncel(dt); const o = W.oyuncu, K = this.k(); o.can = o.canTam; o.bul = 0; if (this.jenY) { this.jenS ??= donguBasla('jenerator', 0); this.jenS?.duzey(clamp(1 - uz(o.x, o.z, this.jenY[1], this.jenY[2]) / 13, 0, 1) * .3); } const c = this.araba; if (c) { c.guncel(dt); if (c.sofor) c.surulmus = 1; if (Math.abs(c.x) > 19 || Math.abs(c.z) > 15) c.v *= 1 - dt * 2; }
    { const ic = K.yapi.some(([t, x, z]) => t === 'cati' && Math.abs(o.x - x) < 1.1 && Math.abs(o.z - z) < 1.1) || this.panel === 'insa' && this.kat === 'ev' && this.sec !== 'cati'; this.catiU.value = W.fp.ac ? 0 : clamp(this.catiU.value + (ic ? dt : -dt) * 4, 0, 1); }
    if (this.sec) { let p = girdi.dokun ? this.el : girdi.nokta; if (!p) p = this.el = { x: o.x + Math.sin(o.nisan) * 3, z: o.z + Math.cos(o.nisan) * 3 }; if (this.sec === 'sok') { let en = 1.7, y = null; for (const q of K.yapi) { const u = uz(q[1], q[2], p.x, p.z) - (YAPI[q[0]].ust ? -.3 : YAPI[q[0]].yer ? -.35 : 0) - (q[0] === 'garaj' ? 1.5 : 0); if (u < en) { en = u; y = q; } } if (this.gh?.y !== y) { this.hy?.removeFromParent(); this.hy = null; if (y) { this.hayalet(y[0]); this.hy.position.set(y[1], YAPI[y[0]].ust ? 2.5 : .02, y[2]); this.hy.rotation.y = y[3] * PI / 2; this.hy.scale.setScalar(1.02); } } this.gh = { y }; this.gm.color.set(0xff5a3a); } else { const [x, z] = oturt(this.sec, p.x, p.z, this.r), n = kurulur(this.sec, x, z, this.r, K.yapi, W.harita.nokta.alan) || (yeterM(K.m, YAPI[this.sec].b) ? '' : 'Malzeme yetmiyor'); this.gh = { x, z, n }; this.hy.position.set(x, YAPI[this.sec].ust ? 2.5 : .02, z); this.hy.rotation.y = this.r * PI / 2; this.gm.color.set(n ? 0xff5a3a : 0x6fe39a); } }
    this.etkiles(dt, this.isMerkez(o));
  }
  isMerkez(o) { const c = this.araba; if (o.arabada || !c) return null; if (uz(c.x, c.z, o.x, o.z) < 3.2) return c.surulur && (!c.sofor || this.arabaBin) ? { k: 'bin', ad: 'BİN', sn: 0, yap: () => { this.ac(''); if (this.arabaBin) this.arabaBin(); else c.bin(o); } } : c.surulur ? null : { k: 'yap', ad: 'ARABAYI YAP', sn: 0, yap: () => this.ac('araba') }; return null; }
  isaretler() { return []; } skor() { return ''; }
}
const yeterM = (m, b) => Object.entries(b).every(([k, n]) => m[k] >= n), yapiSayL = (L, t) => L.filter(y => y[0] === t).length;
