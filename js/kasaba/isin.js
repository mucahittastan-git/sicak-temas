// Robot silahlarının görüntüsü: çatallanan ark, ray izi, Bekçi'nin göz ışını. Tek çizim, 120 parça
import * as T from 'three';
import { W } from '../dunya.js';
import { uz, rnd } from '../cekirdek.js';
import { SILAH } from '../silah.js';
import { ses } from '../ses.js';

const N = 120; let M = null, P = [], i0 = 0; const O = new T.Object3D(), C = new T.Color(), a_ = new T.Vector3(), b_ = new T.Vector3(), c_ = new T.Vector3(), d_ = new T.Vector3();
export function isinKur(H) {
  const g = new T.BoxGeometry(1, 1, 1).translate(0, 0, .5), m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }); M = new T.InstancedMesh(g, m, N); M.frustumCulled = false; M.renderOrder = 7; for (let i = 0; i < N; i++) { M.setColorAt(i, C.set(0)); O.scale.setScalar(0); O.updateMatrix(); M.setMatrixAt(i, O.matrix); } P = Array.from({ length: N }, () => ({ t: 0 })); H.g.add(M); H.cop.push(M, g, m);
}
/** tek parça ışık çizgisi. k: kalınlık, sn: sönme süresi */
export function cizgi(a, b, renk, k, sn, g = 1) { if (!M) return; const i = i0 = (i0 + 1) % N, l = a.distanceTo(b); O.position.copy(a); O.lookAt(b); O.scale.set(k, k, l); O.updateMatrix(); M.setMatrixAt(i, O.matrix); const p = P[i]; p.t = p.s = sn; p.c = (p.c || new T.Color).set(renk).multiplyScalar(g); M.instanceMatrix.needsUpdate = true; }
/** kırık çizgi: gerçek kıvılcım atlaması gibi titrek, yanlara dallanır */
export function simsek(a, b, renk = 0x7fcaff, k = .022, dal = 1) {
  const l = a.distanceTo(b), n = Math.min(9, Math.max(3, Math.round(l / 1.4))), s = Math.min(.3, l * .045); a_.copy(a); for (let i = 1; i <= n; i++) { b_.copy(a).lerp(b, i / n); if (i < n) b_.add(c_.set(rnd(-s, s), rnd(-s, s), rnd(-s, s))); cizgi(a_, b_, renk, k, .09, 1.2); cizgi(a_, b_, 0xffffff, k * .4, .07, 1); if (dal && i < n && Math.random() < .22) cizgi(b_, d_.copy(b_).add(c_.set(rnd(-.5, .5), rnd(-.4, .4), rnd(-.5, .5))), renk, k * .5, .07, .9); a_.copy(b_); }
}
export function isinGuncel(dt) { if (!M) return; let k = 0; for (let i = 0; i < N; i++) { const p = P[i]; if (p.t <= 0) continue; p.t -= dt; k = 1; if (p.t <= 0) { O.scale.setScalar(0); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.instanceMatrix.needsUpdate = true; } M.setColorAt(i, C.copy(p.c).multiplyScalar(Math.max(0, p.t / p.s))); } if (k) M.instanceColor.needsUpdate = true; }
const s0 = new T.Vector3(), s1 = new T.Vector3(), s2 = new T.Vector3();
/** mermi() çağırır: ark ve ray kendi izini çizer. Oyuncunun arkı vurduğundan yakındaki ikinci düşmana atlar */
W.isinCiz = (o, x, y, z, vurdu) => {
  if (!M || o.silah !== 'ark' && o.silah !== 'ray') return false; s0.copy(o.cik); s1.set(x, y, z);
  if (o.silah === 'ray') { cizgi(s0, s1, 0xff6a30, .085, .34, .8); cizgi(s0, s1, 0xffe2c8, .03, .2, 1.4); W.efekt.parla(x, y + .2, z, 40, 0xff7a40, .12, 8); return true; }
  simsek(s0, s1); if (vurdu && o.kim.taraf === 'oyuncu') { let e = null, eu = 4.6; for (const d of W.dusman) { if (d === vurdu || d.oldu) continue; const u = uz(d.x, d.z, vurdu.x, vurdu.z); if (u < eu && W.harita.f.gorur(vurdu.x, 1.2, vurdu.z, d.x, 1.2, d.z, false)) { eu = u; e = d; } } if (e) { s2.set(e.x, 1.25, e.z); simsek(s1, s2, 0x7fcaff, .018, 0); const l = uz(e.x, e.z, x, z) || 1; e.vur(o.h * .45, { dx: (e.x - x) / l, dz: (e.z - z) / l, x: e.x, y: 1.2, z: e.z, kim: o.kim, silah: 'ark' }); } }
  return true;
};
export const sondur = () => { M = null; };
