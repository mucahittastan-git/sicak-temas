// Giriş sahnesi: karanlık atış alanı. Şarjör takılır, kurma kolu çekilir, lazer açılır, üç atış çelik levhayı çınlatır.
// Her vuruş adın bir parçasını yerine çakar, sonuncusunda alan aydınlanır ve kamera menüye oturur.
import * as T from 'three';
import { W } from './dunya.js';
import { $, clamp, lerp, PI, rnd } from './cekirdek.js';
import { klipSure } from './karakter.js';
import { ses } from './ses.js';
import { Hedef } from './gorev.js';
const v = new T.Vector3(), p = new T.Vector3(), b = new T.Vector3(), yum = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, cik = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
/** menü askeri: x, z, baktığı yön */
export const SAHNE = { x: -2.75, z: .42, yon: PI / 2 }, LEVHA = [4.6, .42];
export const SURE = 8.4;
/** Lazer ve noktası açılışta bir kez kurulur: dokunuş anında yeni malzeme ya da ışık eklenirse bütün gölgelendiriciler yeniden derlenir, telefon saniyelerce donar */
let isin; export const girisHazirla = () => { if (isin) return; const M = (g, c, o) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, toneMapped: false, ...o })); m.visible = false; W.sahne.add(m); return m; }; isin = [M(new T.BoxGeometry(.012, .012, 1).translate(0, 0, .5), 0xff2a18, { blending: T.AdditiveBlending, transparent: true, depthWrite: false }), M(new T.SphereGeometry(.028, 10, 8), 0xff5a40)]; };
export class Giris {
  constructor(asker, ren, poz) {
    this.A = asker; this.ren = ren; this.poz = poz; this.t = 0; this.L = []; this.sars = 0; this.lv = new Hedef('celik', LEVHA[0], LEVHA[1], -PI / 2);
    const k = (t, f) => this.L.push([t, f]), A = asker, yer = () => A.namlu.getWorldPosition(v);
    girisHazirla(); [this.lazer, this.nokta] = isin;
    // elde: şarjör ve kurma
    k(.25, () => ses.cal('kumas0', .7)); k(.45, () => { A.ust.oyna('doldur', { dongu: false, yeniden: true, gecis: .1, hiz: klipSure('doldur') / 2.1 }); A.ik = 0; }); k(1.0, () => ses.cal('sarjorCik', .55)); k(1.72, () => ses.cal('sarjorTak', 1, { yan: .3 })); k(2.28, () => ses.cal('kurma', 1, { yan: .35 })); k(2.62, () => { A.ust.oyna('atesDur', { gecis: .3 }); this.ikA = 1; ses.cal('kumas1', .5); });
    k(3.2, () => { this.lazer.visible = this.nokta.visible = true; ses.cal('tik', .9, { yan: .2 }); });
    const ates = (n, son) => () => { yer(); const S = 'karabina'; W.efekt.namlu(v, 1, 0, S); ses.cal('karabina' + n, 1, { yan: .5 }); A.tepme = 1.6; A.kovanCik.getWorldPosition(p); W.efekt.kovan.at(p.x, p.y, p.z, rnd(-.2, .2), 2.4, 2.1); W.efekt.parla(v.x + .3, v.y + .1, v.z, 70, 0xffb070, .12, 16); this.sars = 1; ses.cal('kovan' + n, .55, { gecik: .55 + n * .05 }); W.efekt.iz(v.clone(), LEVHA[0], 1.35, LEVHA[1], 0xffe6b8);
      W.sonra(.05, () => { ses.cal('celik' + n, 1, { yan: .55, pan: .25 }); this.lv.hiz = (this.lv.hiz || 0) + 6; for (let i = 0; i < 14; i++) W.efekt.I.at(LEVHA[0] - .06, 1.35, LEVHA[1], -rnd(1, 5), rnd(0, 4), rnd(-3, 3), { o: rnd(.15, .4), s0: .045, k: 6, en: 4, yon: 1, c: [1, .75, .4], g: 10 }); if (son) { this.ac = this.t; ses.cal('kapi', .8, { yan: .5 }); $('#gad').classList.add('yan'); } else $('#gad').children[n].classList.add('var'); }); };
    k(4.15, ates(0)); k(4.65, ates(1)); k(5.35, ates(2, true)); k(6.2, () => ses.cal('kumas0', .5)); $('#gad').classList.add('ac');
  }
  /** true: bitti */
  kare(dt, kam, dar) {
    this.t += dt; const t = this.t, A = this.A; while (this.L.length && this.L[0][0] <= t) this.L.shift()[1](); if (this.ikA) A.ik = Math.min(1, A.ik + dt * 5); this.lv.guncel(dt); this.sars *= Math.exp(-dt * 9);
    const ay = this.ac === undefined ? 0 : t - this.ac, tit = ay > 0 && ay < .5 ? (Math.sin(ay * 90) > -.2 ? 1 : .35) : 1; this.ren.toneMappingExposure = this.poz * (this.ac === undefined ? lerp(.0, .2, yum(t / 1.2)) : lerp(.2, 1, cik(ay / .9) * tit));
    if (this.lazer.visible) { A.lazer.getWorldPosition(v); const l = Math.max(.1, LEVHA[0] - .05 - v.x), u = l * yum((t - 3.2) / .18); this.lazer.position.copy(v); this.nokta.position.set(v.x + u, lerp(v.y, 1.38, u / l), lerp(v.z, LEVHA[1], u / l)); this.lazer.lookAt(this.nokta.position); this.lazer.scale.z = Math.max(.01, this.nokta.position.distanceTo(v)); const s = 1 - yum((t - 6) / .8); this.lazer.material.opacity = s; this.nokta.visible = s > .05; }
    const { x, z } = SAHNE, q = this.sars * .03; // çekimler: el, omuz üstü, menüye süzülme
    if (t < 3.05) { const f = t / 3.05; p.set(x + 1.32 - f * .14, 1.36 + f * .1, z - .86 + f * .1); b.set(x + .26, 1.3, z + .02); kam.fov = 30; } else if (t < 5.75) { const f = (t - 3.05) / 2.7; p.set(x - 1.12 + f * .16, 1.74, z + .62 - f * .06); b.set(LEVHA[0], 1.2, LEVHA[1] - .1); kam.fov = lerp(40, 36, yum(f)); }
    else { const f = yum((t - 5.75) / 2.5); menuKam(this.mT = (this.mT || 0) + dt, dar, v, b, kam); p.set(x - 2.4, 2.3, z + 2.6); p.lerp(v, f); b.lerp(new T.Vector3(x + 1.6, 1.2, z), 1 - f); kam.fov = lerp(44, 36, f); }
    p.x += rnd(-q, q); p.y += rnd(-q, q); kam.position.copy(p); kam.up.set(0, 1, 0); kam.lookAt(b); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); if (t > 7.1) $('#gad').classList.add('git'); return t >= SURE;
  }
  bitir() { this.ren.toneMappingExposure = this.poz; this.lazer.visible = this.nokta.visible = false; $('#gad').className = ''; this.A.ust.oyna('tasi', { gecis: .5 }); this.A.ik = 1; }
}
/** menü kamerası: asker sağda, solda yazıya yer kalır */
export function menuKam(t, dar, P, B, kam) { const { x, z } = SAHNE, s = Math.sin(t * .16) * .22; if (dar) { P.set(x + 3.1 + s, 1.7, z + 4.6); B.set(x + .1, .55, z); } else { P.set(x + 1.75 + s, 1.42, z + 3.3); const as = kam.aspect; B.set(x - .9 - (as - 1.5) * .5 + s * .3, 1.16, z + .1); } }
