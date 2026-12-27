// Bakışla yönetilen görünüşler: birinci şahıs (eldeki silah ve kollar) ve omuz kamerası
import * as T from 'three';
import { W } from './dunya.js';
import { PI, clamp, lerp, yumusa, aciFark, kayit, rnd } from './cekirdek.js';
import { Asker, askerGeo } from './karakter.js';
import { girdi as g } from './girdi.js';

const OLCEK = .4, kay = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), m = new T.Matrix4(), m2 = new T.Matrix4(), bir = new T.Vector3(1, 1, 1), eu = new T.Euler(0, 0, 0, 'YXZ');
let kolG, gorunmez; const R0 = {};
/** bol kumaş kol yakından eldiveni ve kabzayı örtüyor: birinci şahısta bileğe kadar kısaltılıp daraltılır (duruş uzayında kol x ekseni boyunca uzanır) */
function kolDaralt(g) {
  const DIR = .47, UC = .89, BIL = .715, P = g.attributes.position.clone(), SI = g.attributes.skinIndex.clone(), SW = g.attributes.skinWeight.clone(), R = g.attributes.color, KUTU = 12, O = {}, kumas = i => R.getW(i) > .5, bol = x => Math.min(KUTU - 1, Math.max(0, (Math.abs(x) - .3) / (UC - .3) * KUTU | 0)), on = ['l', 'r'].map(y => Asker.kemikAd.indexOf('lowerarm_' + y));
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (Math.abs(x) < .3 || !kumas(i)) continue; const o = O[Math.sign(x) * (bol(x) + 1)] ??= { y: 0, z: 0, r: 0, n: 0 }; o.y += P.getY(i); o.z += P.getZ(i); o.n++; }
  for (const k in O) { O[k].y /= O[k].n; O[k].z /= O[k].n; }
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), o = O[Math.sign(x) * (bol(x) + 1)]; if (o && Math.abs(x) >= .3 && kumas(i)) o.r += Math.hypot(P.getY(i) - o.y, P.getZ(i) - o.z) / o.n; }
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), ax = Math.abs(x), s = Math.sign(x), o = O[s * (bol(x) + 1)]; if (ax < .3 || !o) continue; const k = clamp((ax - DIR) / (UC - DIR), 0, 1), my = 1.443, mz = -.069;
    if (!kumas(i)) { if (ax > .42 && ax < .62) P.setXYZ(i, x, my + (P.getY(i) - my) * .84, mz + (P.getZ(i) - mz) * .84); continue; }
    const dy = P.getY(i) - o.y, dz = P.getZ(i) - o.z, r = Math.hypot(dy, dz) || 1, h = lerp(.066, .043, Math.sqrt(k)) + clamp(r - o.r, -.012, .012) * .45; P.setXYZ(i, ax > DIR ? s * lerp(DIR, BIL, k) : x, my + dy / r * h, mz + dz / r * h);
    if (ax > .52) { SI.setXYZW(i, on[s > 0 ? 0 : 1], 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0); }
  }
  g.setAttribute('position', P); g.setAttribute('skinIndex', SI); g.setAttribute('skinWeight', SW);
}
/** operatörün yalnızca kolları: üst kolun dirseğe yakın yarısından parmak uçlarına */
function kolGeo() {
  if (kolG) return kolG; const G = askerGeo('operator'), I = G.index.array, b = G.userData.bol[0], J = G.attributes.skinIndex.array, A = G.attributes.skinWeight.array, L = [], ok = new Uint8Array(G.attributes.position.count), kol = Asker.kemikAd.map(n => /^(lowerarm|hand|thumb|index|middle|ring|pinky)/.test(n) ? 1 : /^upperarm/.test(n) ? .55 : 0);
  for (let i = 0; i < ok.length; i++) { let s = 0, t = 0; for (let k = 0; k < 4; k++) { const w = A[i * 4 + k]; t += w; s += w * kol[J[i * 4 + k]]; } ok[i] = s / t > .5 ? 1 : 0; }
  for (let i = b[0]; i < b[0] + b[1]; i += 3) if (ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) L.push(I[i], I[i + 1], I[i + 2]);
  kolG = new T.BufferGeometry(); for (const a in G.attributes) kolG.setAttribute(a, G.attributes[a]); kolDaralt(kolG); kolG.setIndex(L); kolG.boundingSphere = G.boundingSphere; kolG.boundingBox = G.boundingBox; kolG.userData.bol = [[0, L.length], [0, L.length], [0, L.length]]; return kolG;
}
const on = new T.Vector3(), OMUZ = { u: 2.5, yan: .52, uAds: 1.6, yanAds: .55, fov: 55, fovAds: 38 };
export const FP = {
  /** ac: bakışla yönetilen görünüş açık. omuz: kamera gözde değil omuz arkasında. gozde: şu an gözden bakılıyor (birinci şahıs) */
  ac: false, omuz: false, get gozde() { return this.ac && !this.omuz; }, uk: 0, yk: 0, yakin: false, engel: false, yaw: 0, pit: 0, y: 1.6, ads: 0, tY: 0, tZ: 0, sal: 0, sx: 0, sy: 0, roll: 0, geri: 0,
  kx: 0, ky: 1.6, kz: 0,
  kur() { // yeni oyuncu için kolları hazırla
    this.sil(); const A = this.A = new Asker('operator', null, kolGeo(), true); A.mesh.castShadow = false; this.G = new T.Group(); this.G.matrixAutoUpdate = false; this.G.add(A.kok); W.sahne.add(this.G); this.G.visible = false; this.ad = null; this.pit = 0; this.ads = 0; this.tY = this.tZ = this.roll = 0;
    for (const k of ['atesDur', 'tabDur']) if (!R0[k]) { A.silahTak(k === 'tabDur' ? 'tabanca' : 'karabina'); A.ust.oyna(k, { gecis: 0, yeniden: true }); A.ust.g = 1; A.ust.guncel(0); A.guncel(0); R0[k] = A.silahKok.matrixWorld.clone().invert(); }
  },
  sil() { this.G?.removeFromParent(); this.A?.sil(); this.A = null; },
  sec(a, omuz = this.omuz) { const ilk = !this.ac; this.ac = a; this.omuz = omuz; this.uk = this.yk = 0; this.yakin = this.engel = false; const o = W.oyuncu; document.body.classList.toggle('fp', a); if (o && ilk) { this.yaw = o.nisan; this.pit = 0; } if (!a) document.exitPointerLock?.(); W.gorunumDegisti?.(); },
  /** ekran pikseli kadar bakış */
  bak(dx, dy, k = .0022) { const s = k * kayit.ayar.duy * lerp(1, this.dur ? this.dur / 55 : .62, this.ads); this.yaw -= dx * s; this.pit = clamp(this.pit - dy * s, -1.25, 1.2); this.sx += dx * s; this.sy += dy * s; },
  /** oyuncunun gövdesi görünmez ama gölgesi düşer */
  govde(o) {
    const A = o.asker, gz = !o.oldu && (this.gozde || this.ac && this.yakin); gorunmez ??= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); if (A.mesh.userData.gz !== gz) { A.mesh.userData.gz = gz; A.mesh.material = gz ? gorunmez : A.mal; } if (A.silah) { A.silah.userData.mal ??= A.silah.material; A.silah.material = gz ? gorunmez : A.silah.userData.mal; }
  },
  kamera(kam, dt) {
    if (this.omuz) { this.omuzKamera(kam, dt); return; } const o = W.oyuncu, S = o.sl, hed = o.oldu ? .22 : o.boy * .905; this.y = lerp(this.y, hed, yumusa(o.oldu ? 5 : 14, dt)); this.dur = S.durbun || 0; const ads = !o.oldu && o.dol <= 0 && o.at <= 0 && o.degis <= 0 && g.sabit ? 1 : 0; this.ads = lerp(this.ads, ads, yumusa(13, dt));
    const h = o.hizG || 0; this.sal += Math.min(h, 7) * dt * 1.75; const yz = o.kay > 0 ? 0 : Math.min(1, h / 5) * (1 - this.ads * .7), by = Math.abs(Math.sin(this.sal)) * .035 * yz, bx = Math.cos(this.sal) * .022 * yz; const sa = W.sarsinti * .022; W.sarsinti *= Math.exp(-dt * 7.5);
    // tepme bakışı kaldırır, sonra bir kısmı geri iner
    const dn = this.tY * (1 - Math.exp(-dt * 9)); this.tY -= dn; this.pit -= dn * .55; this.roll = lerp(this.roll, o.oldu ? .9 : o.kay > 0 ? .06 : 0, yumusa(6, dt)); this.sx *= Math.exp(-dt * 10); this.sy *= Math.exp(-dt * 10);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.kx = -c * bx; this.ky = this.y - by + .02; this.kz = s * bx; kam.position.set(o.x + this.kx, this.ky, o.z + this.kz); eu.set(this.pit + rnd(-sa, sa), this.yaw + PI + rnd(-sa, sa), this.roll + rnd(-sa, sa)); kam.quaternion.setFromEuler(eu); const f = lerp(kayit.ayar.fov ?? 62, this.dur || 44, this.ads) + (o.kos ? 5 : 0); this.fov = lerp(this.fov ?? 62, f, yumusa(16, dt)); if (Math.abs(kam.fov - this.fov) > .02) { kam.fov = this.fov; kam.updateProjectionMatrix(); } kam.updateMatrixWorld();
    this.gorunum(kam, dt, o, S); this.govde(o);
  },
  /** omuz arkası: duvara girmez, dürbünlü silahla nişan alınca göze yaklaşır */
  omuzKamera(kam, dt) {
    const o = W.oyuncu, S = o.sl, F = W.harita.f; let k = o; if (o.oldu && W.dost.length && W.t - o.oldu > 1.8) k = W.dost.find(d => !d.oldu && d.kimlik !== undefined) || W.dost.find(d => !d.oldu) || o;
    this.dur = S.durbun || 0; const ads = !o.oldu && o.dol <= 0 && o.at <= 0 && o.degis <= 0 && g.sabit ? 1 : 0; this.ads = lerp(this.ads, ads, yumusa(13, dt)); const gor = this.dur ? clamp(this.ads * 1.25 - .1, 0, 1) : 0, durbun = this.dur && this.ads > .86;
    const by = k.oldu ? 1.05 : lerp(Math.max((k.boy || 1.78) * .905, k.kay > 0 ? .9 : 1.24) + .12, this.goz(o), gor); this.y = lerp(this.y, by, yumusa(k.oldu ? 4 : 12, dt)); const dn = this.tY * (1 - Math.exp(-dt * 9)); this.tY -= dn; this.pit -= dn * .55; this.roll = this.sx = this.sy = 0; const sa = W.sarsinti * .02; W.sarsinti *= Math.exp(-dt * 7.5);
    const cp = Math.cos(this.pit), sp = Math.sin(this.pit), s = Math.sin(this.yaw), c = Math.cos(this.yaw), uz = (kayit.ayar.kam ?? 1) * (k.oldu ? 3.3 : lerp(OMUZ.u + (o.kos ? .25 : 0), OMUZ.uAds, this.ads)) * (1 - gor), yan = k.oldu ? 0 : lerp(OMUZ.yan, OMUZ.yanAds, this.ads) * (1 - gor);
    // önce yana, sonra geriye: engel varsa kamera hemen öne gelir, engel kalkınca yavaşça geri çekilir
    const R = yan > .01 && F.isin(k.x, this.y, k.z, -c, 0, s, yan + .2), y1 = R ? Math.max(0, R.t - .2) : yan; this.yk = y1 < this.yk ? y1 : lerp(this.yk, y1, yumusa(7, dt)); const px = k.x - c * this.yk, pz = k.z + s * this.yk, B = F.isin(px, this.y, pz, -s * cp, -sp, -c * cp, uz + .22), u1 = B ? Math.max(0, B.t - .22) : uz; this.uk = u1 < this.uk ? u1 : lerp(this.uk, u1, yumusa(7, dt));
    let x = px - s * cp * this.uk, y = this.y - sp * this.uk, z = pz - c * cp * this.uk; if (this.uk > .3) [x, z] = F.it(x, z, .14, y); const b = W.harita.icinde(x, z), tv = Math.min(W.harita.tavan?.position.y ?? 99, b?.h ?? 99); y = clamp(y, .22, Math.max(.3, tv - .16));
    kam.position.set(x, y, z); eu.set(this.pit + rnd(-sa, sa), this.yaw + PI + rnd(-sa, sa), 0); kam.quaternion.setFromEuler(eu); const f = lerp(OMUZ.fov, this.dur ? lerp(OMUZ.fovAds, this.dur, gor) : OMUZ.fovAds, this.ads) + (o.kos ? 4 : 0); this.fov = lerp(this.fov ?? f, f, yumusa(16, dt)); if (Math.abs(kam.fov - this.fov) > .02) { kam.fov = this.fov; kam.updateProjectionMatrix(); } kam.updateMatrixWorld();
    this.yakin = !o.oldu && Math.hypot(x - o.x, (y - o.boy * .8) * .6, z - o.z) < .52; if (this.G) this.G.visible = false; document.body.classList.toggle('durbun', !!durbun && !o.oldu); this.govde(o); this.engel = !o.oldu && !durbun && this.nisanAl(o).engel;
  },
  /** merminin çıktığı yükseklik: siperde ateş ederken doğrulacağı için ayakta sayılır */
  goz(o) { return o.kay > 0 ? .75 : o.sip ? 1.46 : o.boy * .86; },
  /** omuz kamerasında artının gösterdiği noktayı bulur, mermiyi oyuncudan o noktaya yöneltir. Oyuncunun arkasında kalanlar sayılmaz */
  nisanAl(o) {
    const K = W.kam.position, F = W.harita.f, X = o.x, Z = o.z, Y = this.goz(o); on.set(0, 0, -1).applyQuaternion(W.kam.quaternion); const n = Math.hypot(on.x, on.z) || 1e-4, t0 = Math.max(0, (X - K.x) * on.x + (Y - K.y) * on.y + (Z - K.z) * on.z) + .35, bx = K.x + on.x * t0, by = K.y + on.y * t0, bz = K.z + on.z * t0; let t = 60;
    if (on.y < -1e-4) t = Math.min(t, -by / on.y); const R = by > 0 && F.isin(bx, by, bz, on.x, on.y, on.z, t, undefined, 1); if (R) t = R.t;
    for (const L of [W.dusman, W.hedef]) for (const d of L) { if (d.oldu || d.kapali) continue; const rx = d.x - bx, rz = d.z - bz, q = (rx * on.x + rz * on.z) / (n * n), y = by + on.y * q; if (q > .1 && q < t && Math.abs(rx * on.z - rz * on.x) / n < (d.r || .3) && y > 0 && y < d.boy + .04) t = q; }
    t = Math.max(t, 1.6); const dx = bx + on.x * t - X, dy = by + on.y * t - Y, dz = bz + on.z * t - Z, h = Math.hypot(dx, dz) || .01, u = Math.hypot(h, dy); this.kx = this.kz = 0; this.ky = Y; const E = F.isin(X, Y, Z, dx / u, dy / u, dz / u, u, undefined, 1); return { a: Math.atan2(dx, dz), dy: dy / h, u: h, engel: !!E && E.e !== R?.e && E.t < u - .5 };
  },
  /** ateş edildi: silah geri teper, bakış kalkar */
  tepti(S) { const k = 1 - this.ads * .35; this.tZ = Math.min(1.6, this.tZ + S.tep * .75); const d = S.tep * .0125 * k * (S.sac || S.surgu ? 2 : 1); this.pit = Math.min(1.2, this.pit + d); this.tY += d * .8; this.yaw += rnd(-1, 1) * S.tep * .0035 * k; if (this.A) this.A.tepme = 0; },
  gorunum(kam, dt, o, S) {
    const A = this.A; if (!A) return; const dur = this.dur && this.ads > .86; document.body.classList.toggle('durbun', dur); this.G.visible = !o.oldu && !dur; if (!this.G.visible) return;
    if (this.ad !== o.s) { this.ad = o.s; A.silahTak(o.silah, o.s.ek); A.silah.castShadow = false; this.cek = 1; const b = A.silah.geometry.boundingBox; this.ust = b.max.y; A.silah.receiveShadow = false; }
    this.cek = lerp(this.cek, 0, yumusa(9, dt)); this.tZ *= Math.exp(-dt * 15); const B = o.asker.ust, k = A.kisa ? 'tabDur' : 'atesDur', oz = o.dol > 0 || o.at > 0; if (oz && B.ad !== 'kos') { if (A.ust.ad !== B.ad || Math.abs(A.ust.t - B.t) > .25) A.ust.oyna(B.ad, { dongu: false, yeniden: true, gecis: .1, hiz: B.hiz, bas: B.t }); } else A.ust.oyna(k, { gecis: .16 });
    A.ik = o.asker.ik; A.kalca = A.nisan = 0; this.G.matrix.identity(); this.G.matrixWorld.identity(); A.guncel(dt);
    const kos = this.kosK = lerp(this.kosK || 0, o.kos && !oz ? 1 : 0, yumusa(9, dt)), a = this.ads * (1 - kos), y = Math.sin(this.sal * 2) * .006, x = Math.cos(this.sal) * .009, yz = Math.min(1, (o.hizG || 0) / 4) * (1 - a * .85), ne = Math.sin(W.t * 1.5) * .0016 * (1 - a * .6), kis = A.kisa ? 1 : 0;
    v.set(lerp(kis ? .075 : .105, 0, a) + x * yz - this.sx * .05 * (1 - a * .7), lerp(kis ? -.13 : -.15, A.goz ? -A.goz : -this.ust - .02, a) + y * yz + ne + this.sy * .05 - this.cek * .22 - (o.kay > 0 ? .02 : 0) - kos * .05, lerp(kis ? -.42 : -.3, kis ? -.42 : -.34, a) + this.tZ * .035); eu.set(-this.tZ * .035 * (1 - a * .4) + this.cek * .7 + kos * .32 + this.sy * .3, PI + kos * .75 * (kis ? .3 : 1) - this.sx * .4, (o.kay > 0 ? -.3 : 0) + this.sx * .5 + kos * .2); m2.compose(v, q.setFromEuler(eu), bir);
    { // doldururken klip silahı çok aşağı indirir; yarısı kadar oynasın ki eller görünsün
      m.copy(R0[k]).multiply(A.silahKok.matrixWorld); const c = oz ? .72 : 0; this.oy = lerp(this.oy || 0, c, yumusa(14, dt)); kay.setFromMatrixPosition(m).multiplyScalar(-this.oy); m2.multiply(m.makeTranslation(kay.x, kay.y, kay.z)); }
    this.G.matrix.copy(kam.matrixWorld).multiply(m.makeScale(OLCEK, OLCEK, OLCEK)).multiply(m2).multiply(R0[k]); this.G.updateMatrixWorld(true);
  },
  /** eldeki silahın namlu ya da kovan ağzı: küçültülmüş modelden gerçek uzaklığa taşınır */
  nokta(ad, p) { const A = this.A; A[ad].getWorldPosition(p); return p.sub(W.kam.position).multiplyScalar(1 / OLCEK * .85).add(W.kam.position); },
  /** dokunmatikte nişan yardımı: hedefe yakınken bakışı hafifçe çeker */
  yardim(o, dt) { const K = this.omuz ? W.kam.position : { x: o.x, y: this.y, z: o.z }; let en = null, ef = .11; for (const L of [W.dusman, W.hedef]) for (const d of L) { if (d.oldu || d.kapali) continue; const dx = d.x - K.x, dz = d.z - K.z, u = Math.hypot(dx, dz); if (u > 32) continue; const f = Math.abs(aciFark(this.yaw, Math.atan2(dx, dz))); if (f < ef && W.harita.f.gorur(o.x, this.y, o.z, d.x, d.boy * .8, d.z)) { ef = f; en = { d, u, a: Math.atan2(dx, dz) }; } } if (!en) return; const p = Math.atan2(en.d.boy * .72 - K.y, en.u), dp = p - this.pit; if (Math.abs(dp) > .2) return; const k = yumusa(g.ates ? 5 : 1.6, dt); this.yaw += aciFark(this.yaw, en.a) * k; this.pit += dp * k; }
};
W.fp = FP;
