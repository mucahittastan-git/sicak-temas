// Telsiz altyazıları ve ara sahne kamerası
import * as T from 'three';
import { W } from './dunya.js';
import { $, PI, clamp, lerp } from './cekirdek.js';
import { KES } from './harita.js';
import { ses } from './ses.js';
import { anahtar, hazirla, hazir, cal } from './seslendir.js';

const el = $('#altyazi'), kart = $('#kart'), RENK = { Mehmet: '#ebe5d5', Defne: '#8fd0ff', Mücahit: '#6fe39a', Ahmet: '#ecb629', 'Kara Miralay': '#ff6a50', Nurullah: '#c9b6ff', Voskan: '#d9c08a', Rezan: '#ff8a5c', Sorgucu: '#9fb0bd', Halil: '#ffd9a0', 'Bekçi': '#ff7a5c', 'Bir ses': '#c9b6ff' }; let q = [], kal = 0, bekle = 0;
/** 'Bir ses' henüz tanınmayan Nurullah'dır; (kayıt) ve uzaktakiler telsizden duyulur */
const kimin = k => k === 'Bir ses' ? 'Nurullah' : k === 'Bekçi' ? 'Halil' : k, uzakta = (kim, soz) => /^\(kayıt\)/.test(soz) || kim === 'Defne' || kim === 'Rezan' && !W.gorev?.R || kim === 'Ahmet' && !W.sorgu && !W.gorev?.C && !(W.gorev?.P && !W.gorev.P.oldu) || kim === 'Mücahit' && !W.gorev?.D || kim === 'Nurullah' && !W.gorev?.Y; let calan = null, bekT = 0;
export const telsiz = {
  /** L: [[kim, söz, süre?], ...] sırayla gösterir; kim boşsa anlatım */
  de(L) { q.push(...L); for (const s of q.slice(0, 3)) hazirla(anahtar(kimin(s[0]), s[1])); },
  sus() { q = []; kal = bekle = 0; el.classList.remove('var'); W.konusma = 0; if (calan) { calan.dur = 1; try { calan.stop(); } catch { } calan = null; } },
  get dolu() { return kal > 0 || q.length > 0; }, get sira() { return q.length; },
  guncel(dt) {
    if (kal > 0) { kal -= dt; if (kal <= 0) { el.classList.remove('var'); bekle = .2; W.konusma = q.length ? 1 : 0; } return; } if (bekle > 0) { bekle -= dt; return; } const s = q[0]; if (!s) return;
    const [kim, soz, sn] = s, a = anahtar(kimin(kim), soz); hazirla(a); const h = hazir(a); if (h < 0 && (bekT += dt) < 1.2) return; bekT = 0; q.shift(); if (q[0]) hazirla(anahtar(kimin(q[0][0]), q[0][1]));
    el.firstElementChild.textContent = kim || ''; el.firstElementChild.style.color = RENK[kim] || ''; el.lastElementChild.textContent = soz; el.classList.add('var'); W.konusma = 1; const r = uzakta(kim, soz); calan = h > 0 ? cal(a, { radyo: r }) : null; kal = calan ? h + .12 : sn || 1.5 + soz.length * .052; if (kim && r) ses.cal('tik', .3, { hiz: 1.5 });
  }
};
const yum = t => t * t * (3 - 2 * t), A = new T.Vector3(), B = new T.Vector3(), a2 = new T.Vector3();
/** çekim: { s süre, a kamera, b bakış, a2, b2 bitiş, fov, kart: [başlık, alt], cati: 1 çatıyı açar, kule: 1 üst katları gösterir, ol() başında çalışır } */
export function sinema(L, bitti) {
  const F = W.fp, fp = F.ac; F.ac = false; document.body.classList.remove('fp'); W.gorunumDegisti(); W.harita.gokM.visible = true; document.body.classList.add('sinema'); W.sessiz = 1; W.sin = { L, i: -1, t: 0, bitti, fp }; sonraki(); W.girdiSifir?.();
}
function sonraki() { const s = W.sin; s.i++; s.t = 0; const c = s.L[s.i]; if (!c) return; if (c.kart) { kart.firstElementChild.textContent = c.kart[0]; kart.lastElementChild.textContent = c.kart[1] || ''; kart.classList.remove('var'); void kart.offsetWidth; kart.classList.add('var'); } else kart.classList.remove('var'); W.sorgu = c.brif ? 1 : 0; W.brifing?.(c.brif || 0, c); c.ol?.(); tek(c.tek); }
/** yakın çekimde yalnız konuşan görünsün */
function tek(k) { for (const n of [W.oyuncu, ...W.dost, W.gorev?.P]) if (n?.asker) n.asker.kok.visible = !k || n === k; }
export function sinemaBit(atla) {
  const s = W.sin; if (!s) return; if (atla) { for (let i = s.i + 1; i < s.L.length; i++) s.L[i].ol?.(); telsiz.sus(); } W.sorgu = 0; W.brifing?.(0); W.sin = null; W.sessiz = 0; if (W.harita.kule) W.harita.kule.visible = false; tek(); kart.classList.remove('var'); document.body.classList.remove('sinema'); const F = W.fp; F.ac = s.fp; document.body.classList.toggle('fp', F.ac); if (F.ac) F.yaw = W.oyuncu.nisan; W.gorunumDegisti(); W.kesme(); s.bitti?.();
}
/** kamerayı yerleştirir; bittiğinde kapatır */
export function sinemaKare(kam, dt) {
  const s = W.sin, c = s.L[s.i]; s.t += dt; const son = s.i === s.L.length - 1, f = yum(clamp(s.t / c.s, 0, 1)); A.fromArray(c.a); if (c.a2) A.lerp(a2.fromArray(c.a2), f); B.fromArray(c.b); if (c.b2) B.lerp(a2.fromArray(c.b2), f); if (c.izle) B.fromArray(c.izle()); { const t = W.sinT = (W.sinT || 0) + dt, k = (c.sars ?? .5) * .02; A.x += (Math.sin(t * .9) + Math.sin(t * 2.1) * .4) * k; A.y += (Math.sin(t * 1.15 + 2) + Math.sin(t * 2.7) * .3) * k * .7; B.x += Math.sin(t * .7 + 1) * k; } kam.near = .2; kam.fov = c.fov || 40; kam.position.copy(A); kam.up.set(0, 1, 0); kam.lookAt(B); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); KES.uOyE.value.set(0, 0, .001); KES.uOyZ.value = 1e6; W.harita.gokM.position.copy(A); ses.D.x = B.x; ses.D.z = B.z;
  const H = W.harita; H.guncel(dt, B.x, B.z, !c.cati, B.x, B.z); if (H.tavan) H.tavan.visible = A.y < 2.9 && !c.kule; if (H.kule) H.kule.visible = !!c.kule; if (s.t >= c.s && !telsiz.dolu) { if (son) sinemaBit(); else sonraki(); }
}
$('#gatla').addEventListener('click', () => { if (W.sin) sinemaBit(1); }); addEventListener('keydown', e => { if (W.sin && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); sinemaBit(1); } });
