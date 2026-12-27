// Yerdeki silahlar: düşen düşman silahını alma, eldekiyle değiştirme, aynı silahtan mermi toplama
import * as T from 'three';
import { W } from './dunya.js';
import { PI, TAU, rnd, uz } from './cekirdek.js';
import { SILAH, dusenGuncel } from './silah.js';
import { ekliMesh, etkin } from './ekler.js';
import { girdi } from './girdi.js';
import { ses } from './ses.js';

W.yerde = []; W.yerSilah = true;
const AL = 1.5, EN = 16, O = new T.Object3D(), C = new T.Color(); let halka;
const kaldir = y => { y.d.m.removeFromParent(); const i = W.yerde.indexOf(y); if (i >= 0) W.yerde.splice(i, 1); };
const ekle = y => { y.d.m.frustumCulled = true; W.yerde.push(y); const en = W.kal?.dusuk ? 8 : 14, L = W.yerde.filter(e => !e.sabit); if (L.length > en) { const o = W.oyuncu; kaldir(L.slice(0, -1).sort((a, b) => uz(b.d.m.position.x, b.d.m.position.z, o.x, o.z) - uz(a.d.m.position.x, a.d.m.position.z, o.x, o.z))[0]); } return y; };
/** silah.js çağırır: ölenin elinden düşen silah artık yere aittir */
W.yerdeEkle = (k, d) => { const S = etkin(k.silah); ekle({ d, ad: k.silah, ek: 0, mermi: Math.max(1, Math.min(S.s, k.mermi > 0 ? k.mermi : Math.round(S.s * rnd(.4, .9)))), yedek: Math.round(S.s * rnd(.8, 1.6)) }); };
const dusen = (ad, ek, x, y, z, v = 0) => { const { mesh } = ekliMesh(ad, ek); mesh.position.set(x, y, z); mesh.rotation.set(0, rnd(TAU), PI / 2); W.sahne.add(mesh); return { m: mesh, vx: rnd(-v, v), vy: v, vz: rnd(-v, v), w: new T.Vector3(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)).multiplyScalar(v ? 1 : 0), dur: 0, hedef: new T.Quaternion().setFromEuler(new T.Euler(0, rnd(TAU), PI / 2, 'YXZ')) }; };
/** görevin bıraktığı silah; sabit olan temizlikte silinmez */
export const silahKoy = (ad, x, z, yedek, ek = 0) => { const S = etkin(ad, ek); return ekle({ d: dusen(ad, ek, x, .06, z), ad, ek, mermi: S.s, yedek: yedek ?? S.y, sabit: 1 }); };
export function yerTemizle(hepsi = true) { for (const y of [...W.yerde]) if (hepsi || !y.sabit) kaldir(y); if (halka) halka.count = 0; }

function al(y) {
  const o = W.oyuncu; if (o.oldu || o.at > 0) return; const e = o.s; o.dolIptal(); const yeni = { ad: y.ad, ek: y.ek, S: etkin(y.ad, y.ek), mermi: y.mermi, yedek: y.yedek }; kaldir(y);
  if (o.S.length < 2) { o.S.push(yeni); o.i = o.S.length - 1; } else { o.S[o.i] = yeni; const a = o.nisan + 1.2; ekle({ d: dusen(e.ad, e.ek, o.x + Math.sin(a) * .5, .9, o.z + Math.cos(a) * .5, 1), ad: e.ad, ek: e.ek, mermi: e.mermi, yedek: e.yedek, benim: 1 }); }
  o.degis = .42; o.seriK = 0; o.asker.silahTak(yeni.ad, yeni.ek); ses.cal('kumas0', .6); ses.cal(yeni.S.grup === 'tab' ? 'tabKur' : 'kurma', .75, { gecik: .1 }); W.hud.bilgi(yeni.S.ad); W.gorev.silahAldi?.(yeni.ad);
}
export function yerSilahGuncel(dt) {
  if (!halka) { halka = new T.InstancedMesh(new T.RingGeometry(.86, 1, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .55, depthWrite: false }), EN); halka.frustumCulled = false; halka.renderOrder = 4; halka.setColorAt(0, C.set(0xffffff)); } if (halka.parent !== W.sahne) W.sahne.add(halka);
  const o = W.oyuncu, bas = girdi.al; girdi.al = false; let en = null, eu = AL;
  for (const y of [...W.yerde]) {
    dusenGuncel(y.d, dt); const p = y.d.m.position, u = uz(p.x, p.z, o.x, o.z); if (o.oldu || u > AL) continue; const s = o.S.find(s => s.ad === y.ad);
    if (s) { const bos = s.S.y - s.yedek; if (u < 1.1 && bos > 0 && !(y.benim && y.d.dur < 1)) { const n = Math.min(bos, y.mermi + y.yedek); s.yedek += n; W.hud.bilgi(`+${n} mermi, ${s.S.ad}`); ses.cal('al', .6); kaldir(y); } continue; }
    if (u < eu) { eu = u; en = y; }
  }
  if (en && bas && !W.hud.mesgul) { al(en); en = null; } W.hud.al(en && !W.hud.mesgul ? en.ad : null); // görev düğmesi varken silah düğmesi çekilir
  let n = 0; for (const y of W.yerde) { if (n >= EN) break; const p = y.d.m.position; if (y.d.dur <= 1 && p.y > .2) continue; const k = y === en ? .62 + .05 * Math.sin(W.t * 9) : .44; O.position.set(p.x, .03, p.z); O.scale.set(k, 1, k); O.updateMatrix(); halka.setMatrixAt(n, O.matrix); halka.setColorAt(n++, C.set(y === en || y.sabit ? 0xffc23a : 0x9a8f74)); } halka.count = n; halka.instanceMatrix.needsUpdate = true; halka.instanceColor.needsUpdate = true;
}
