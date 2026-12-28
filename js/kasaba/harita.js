// "Kasaba Katili" haritası: Tozkuyu, çölde boşalmış maden kasabası. Ana cadde, saat kulesi meydanı, su kulesi, rüzgâr pompası, dönüştürme atölyesi
import * as T from 'three';
import { PI, TAU, uz, clamp, lerp, rnd } from '../cekirdek.js';
import { W } from '../dunya.js';
import { ISIK, OLCU, Yigin, kesik } from '../harita.js';
import { GOK } from '../gok.js';
import { Orman, zar } from '../zombi/orman.js';
import { dokuAc, doku, esyaEkle, esyaGeo, esyaKat, esyaMal } from '../modeller.js';
import { KASABADOKU } from '../veri/kasabadoku.js';
import { KARDOKU } from '../veri/kardoku.js';
import { KASABA } from '../veri/kasabaesya.js';

esyaEkle(KASABA);
const MT = { tip: 'metal' }, AH = { tip: 'tahta' }, YOK = { yok: 1 };
Object.assign(OLCU, {
  kEvA: YOK, kEvB: YOK, kDukkan: YOK, kKahve: YOK, kSaat: YOK, kSuKule: YOK, kPompa: YOK, kCark: YOK, kTabelaG: YOK, kDiken: YOK,
  kDirek: { ...AH, ince: .14 }, kCesme: { kes: [1.65, 1.65, .8] }, kKagni: { ...AH, kes: [.85, 1.5, 1.25] }, kHurda: MT, kKapsul: MT, kJen: MT, kKol: { ...MT, kes: [.55, .55, 2.2] }, kTezgah: AH, kKoli: MT, kCuval: OLCU.cuval, kKasa: OLCU.kasa, kVaril: OLCU.varil
});
/** evlerin duvarı [yarı en, yarı boy, yükseklik] ve sundurma direkleri [x..., z] */
const GOVDE = { kEvA: [3.8, 2.8, 3.4], kEvB: [4.2, 3.2, 6.2, [-3.9, 3.9], 4.55], kDukkan: [4, 3.1, 4.6, [-3.8, 3.8], 4.75], kKahve: [4.6, 3.2, 4.2, [-4.4, 4.4], 4.75], kSaat: [1.7, 1.7, 13] };
ISIK.kasaba = { gun: 0xffd3a4, g: 4.3, yon: [-.92, .60, .52], gok: 0xb9b2b0, yer: 0x8a7258, o: 1.95, su: 0, sis: 0xb08c66, zemin: 0xb39a78, dis: 0xe0cbb2, poz: 1.02 };
GOK.kasaba = { ust: 0x566a90, orta: 0xc7a184, ufuk: 0xffc98c, sil: 0x8a6a52, bulut: 0xffdcb4, golge: 0x9a7d72, y: 0, ort: .5, orman: 2 };
const R = h => new T.Color(h), TON = new T.Color().setRGB(.86, 1.0, 1.32); // sıvalar akşam güneşinde turuncuya kaçmasın
let dk; const dokular = () => dk ??= { kum: { map: dokuAc(KASABADOKU.kum, true), normalMap: dokuAc(KASABADOKU.kumN) }, yol: { map: dokuAc(KASABADOKU.yol, true), normalMap: dokuAc(KASABADOKU.yolN) }, kaya: { map: dokuAc(KARDOKU.kaya, true), normalMap: dokuAc(KARDOKU.kayaN) } };

/** yere yakın savrulan kum: ince taneler ile seyrek, yumuşak toz öbekleri. İki çizim, hesap ekran kartında */
function kumSavur(n, toz) {
  const yap = (n, B, boy, renk, al, hiz, ust, parca) => {
    const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: new T.Vector3() }, e: { value: 1 }, r: { value: R(renk) }, gu: { value: 1 } }, vertexShader: `uniform float t,e,gu;uniform vec3 o;varying float a;varying float s;void main(){vec3 B=vec3(${B.map(v => v.toFixed(1))});float h=fract(position.x*17.3+position.z*5.1);vec3 q=position*B+vec3(${hiz.toFixed(2)}*t*(.7+.6*h),0.,sin(t*.7+h*40.)*.7+t*.5);q=mod(q-o,B)-B*.5+o;float y=position.y;q.y=.05+y*y*${ust.toFixed(2)}+sin(t*2.3+h*50.)*.05;s=h*6.28+t*.1;vec4 v=viewMatrix*vec4(q,1.);float u=-v.z;vec2 k=abs(q.xz-o.xz)/(B.xz*.5);a=(1.-smoothstep(.75,1.,max(k.x,k.y)))*smoothstep(.6,2.4,u)*(1.-y*.5)*gu;gl_PointSize=clamp(${boy.toFixed(2)}*e*(.6+.8*h)/max(u,.5),1.,${parca ? '260.' : '7.'});${parca ? 'q.y+=.0;v.y+=gl_PointSize/e*.02;' : ''}gl_Position=projectionMatrix*v;}`, fragmentShader: `uniform vec3 r;varying float a;varying float s;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(a<.02)discard;${parca ? 'float c=cos(s),k=sin(s);vec2 w=vec2(q.x*c-q.y*k,q.x*k+q.y*c);float n=.75+.25*sin(w.x*13.+sin(w.y*9.)*2.);gl_FragColor=vec4(r,a*' + al.toFixed(3) + '*n*smoothstep(.5,.0,d));' : 'gl_FragColor=vec4(r,a*' + al.toFixed(3) + '*smoothstep(.5,.2,d));'}#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace(';#include', ';\n#include') });
    const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
  };
  return [yap(n, [40, 1, 34], 1.5, 0xe9c493, .62, 5.2, 1.5), yap(toz, [44, 1, 36], 150, 0xd9b286, .17, 1.9, 1.1, 1)];
}

export class Kasaba extends Orman {
  constructor(B, kal) { super({ kis: 1, temiz: 1, agacsiz: 1, ...B }, kal); this.toprak = 0xb5a898; this.zemTur = 'kum'; this.kenarYumus = 1; this.zemDoku = dokular().kum; this.sisK = [0xd0a67c, 36, 128]; this.parcali = B.parcali ?? 26; this.donen = []; this.yuvar = []; this.fener = []; }
  /** ev ve dükkân: yalnız duvarı ve sundurma direkleri çarpışır */
  ev(ad, x, z, a = 0, renk) { const [hw, hd, h, D, dz] = GOVDE[ad], e = this.esya(ad, x, z, a, { renk: TON.clone().multiply(R(renk ?? 0xffffff)) }), c = Math.cos(a), s = Math.sin(a); this.f.ekle(x, z, hw, hd, h, { a, tip: 'beton' }); for (const u of D || []) this.f.ekle(x + u * c + dz * s, z - u * s + dz * c, .1, .1, 3, { a, tip: 'tahta', siperYok: 1 }); this.ao.push([x, z, hw, hd, a, 1.1]); (this.yapi ??= []).push(e); return e; }
  sira(ad, x1, z1, x2, z2, ara) { const l = uz(x1, z1, x2, z2), n = Math.round(l / ara), a = Math.atan2(-(z2 - z1), x2 - x1); for (let i = 0; i < n; i++) { const t = (i + .5) / n; this.esya(ad, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, a); } }
  /** alçak kerpiç bahçe duvarı; uçları yıkık */
  bahce(x1, z1, x2, z2, h = 1.05) { const l = uz(x1, z1, x2, z2), a = Math.atan2(-(z2 - z1), x2 - x1), r = zar(Math.round(x1 * 13 + z1 * 7 + 500)), n = Math.max(1, Math.round(l / 1.7)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, k = i && i < n - 1 ? 1 : .72; this.duvarKutu(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, l / n + .02, .32, h * k * (.94 + r() * .1), { a, renk: 0xc4a27a, ust: 0xd8bb92 }); } }
  /** direkten direğe sarkan iki tel */
  tel(L, y = 7) { const p = [], ix = []; for (let i = 1; i < L.length; i++) for (const s of [-.62, .62]) { const a = L[i - 1], b = L[i]; let o = -1; for (let k = 0; k <= 10; k++) { const t = k / 10, n = p.length / 3; p.push(a[0] + (b[0] - a[0]) * t, y - Math.sin(t * PI) * .8, a[1] + (b[1] - a[1]) * t + s); if (o >= 0) ix.push(o, n); o = n; } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new T.LineBasicMaterial({ color: 0x2a221c }); this.g.add(new T.LineSegments(g, m)); this.cop.push(g, m); }
  /** kumtaşı yamaç; yan: -1 kuzey, 1 güney (güneydeki yalnız göz hizasında çizilir) */
  yamac(x1, x2, z0, yan, h) {
    const nx = Math.ceil((x2 - x1) / 2.4), p = [], u = [], ix = [], ka = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + z0 * 7.3) * 43758.5; return s - Math.floor(s); }, kr = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, F = f * f * (3 - 2 * f), G = g * g * (3 - 2 * g); return lerp(lerp(ka(i, j), ka(i + 1, j), F), lerp(ka(i, j + 1), ka(i + 1, j + 1), F), G) * 2 - 1; };
    const YK = [0, .10, .20, .46, .50, .74, .78, .97, 1, 1.02], ZK = [0, 1.6, 3.2, 4.0, 5.2, 5.8, 7.4, 8, 12, 20], K = YK.length; // moloz eteği, üç basamak, düz tepe
    for (let i = 0; i <= nx; i++) { const x = x1 + (x2 - x1) * i / nx, H = h * (1 + kr(x * .05, 3) * .5 + kr(x * .15, 9) * .16), on = kr(x * .08, 21) * 2.2 + 1.6;
      for (let k = 0; k < K; k++) { const c = k ? 1 : 0, Y = k ? YK[k] * H + kr(x * .35, k * .9) * .45 : -.4; p.push(x + c * kr(x * .6, k + 60) * .6, Y, z0 + yan * (ZK[k] + c * (on + kr(x * .5, k * .6 + 80) * .9))); u.push(x * .11, (Y + ZK[k] * .5) * .11); } }
    for (let i = 0; i < nx; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; yan < 0 ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = kesik(new T.MeshStandardMaterial({ ...dokular().kaya, normalScale: new T.Vector2(1.5, 1.5), roughness: 1 }), .5), o = new T.Mesh(g, m); m.color.setRGB(1.85, 1.45, 1.1); o.castShadow = o.receiveShadow = true; this.g.add(o); this.cop.push(g, m); if (yan > 0) (this.guney ??= []).push(o);
    for (let x = x1 + 2; x < x2; x += 4) this.f.ekle(x, z0 + yan * 1.7, 2.05, 1.3, h * .7, { tip: 'beton', siperYok: 1 });
  }
  /** rüzgârın yönünde yatmış alçak kumul */
  kumul(L) { const Y = []; const g0 = new T.SphereGeometry(1, 14, 7, 0, TAU, 0, PI / 2); for (const [x, z, w, d, h, a] of L) Y.push([x, z, w, d, h, a]); { const n = g0.attributes.position.count, c = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) { const t = clamp(g0.attributes.position.getY(i) / .5, 0, 1); c[i * 4 + 3] = t * t * (3 - 2 * t); } g0.setAttribute('color', new T.BufferAttribute(c, 4)); } const m = new T.MeshStandardMaterial({ ...dokular().kum, color: 0xffffff, roughness: 1, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.color.setRGB(.88, .76, .62); const I = new T.InstancedMesh(g0, m, Y.length), O = new T.Object3D(), q = g0.attributes.uv, P = g0.attributes.position; for (let i = 0; i < q.count; i++) q.setXY(i, P.getX(i) * 1.1, P.getZ(i) * .8); Y.forEach(([x, z, w, d, h, a], i) => { O.position.set(x, -.03, z); O.rotation.set(0, a, 0); O.scale.set(w, h, d); O.updateMatrix(); I.setMatrixAt(i, O.matrix); }); I.receiveShadow = true; I.frustumCulled = false; this.g.add(I); this.cop.push(I, g0, m); }
  /** kumla dolmuş, tekerlek izli yol; kenarı yumuşak */
  patika() {
    const p = [], n = [], c = [], u = [], ix = [], r = zar(77); for (const L of this.yollar) { const G = L === this.yollar[0] ? this.B.yolG : this.B.yolG * .55; L.forEach(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = uz(...a, ...b) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w1 = G * (.9 + r() * .2), w2 = G * (.9 + r() * .2), k = p.length / 3; for (const [t, al] of [[-w1 * 1.5, 0], [-w1 * .8, .8], [0, .95], [w2 * .8, .8], [w2 * 1.5, 0]]) { p.push(x + nx * t, .012, z + nz * t); n.push(0, 1, 0); c.push(1, 1, 1, al); u.push((x + nx * t) * .24, (z + nz * t) * .24); } if (i) for (let j = 0; j < 4; j++) { const o = k - 5 + j, y = k + j; ix.push(o, o + 1, y, o + 1, y + 1, y); } }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new T.MeshStandardMaterial({ ...dokular().yol, color: 0xcbbcaa, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), o = new T.Mesh(g, m); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m);
  }
  orman() { this.patika(); }
  /** telgraf direğine asılı sokak feneri */
  direkFener(L, renk = 0xffbe78) { const K = new T.CylinderGeometry(.05, .2, .16, 8), k = new T.BoxGeometry(.05, .05, 1.1), c = new T.SphereGeometry(.085, 8, 6), km = new T.MeshStandardMaterial({ color: 0x2c2622, roughness: .7, metalness: .5 }), cm = new T.MeshBasicMaterial({ color: renk }), O = new T.Object3D(); cm.color.multiplyScalar(2.2); for (const [g, m, y, dz] of [[k, km, 4.3, .55], [K, km, 4.18, 1.05], [c, cm, 4.06, 1.05]]) { const I = new T.InstancedMesh(g, m, L.length); L.forEach(([x, z, s = 1], i) => { O.position.set(x, y, z + dz * s); O.updateMatrix(); I.setMatrixAt(i, O.matrix); }); I.frustumCulled = false; this.g.add(I); this.cop.push(I, g); } this.cop.push(km, cm); for (const [x, z, s = 1] of L) this.lamba(x, z + 1.05 * s, 0, renk, 42, 3.9); }
  /** atölyenin döşemesi */
  yer(x, z, w, d, renk, olc = 3.2) { const g = new T.PlaneGeometry(w, d).rotateX(-PI / 2), q = g.attributes.uv, m = new T.MeshStandardMaterial({ ...doku('zemin'), color: renk, roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); for (let i = 0; i < 4; i++) q.setXY(i, q.getX(i) * w / olc, q.getY(i) * d / olc); const o = new T.Mesh(g, m); o.position.set(x, .014, z); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m); }
  bina(x, z, w, d, o) { this.yer(x, z, w - .3, d - .3, R(o.zemin).multiplyScalar(.62)); return super.bina(x, z, w, d, o); }
  /** rüzgâr pompası: çarkı döner */
  pompa(x, z, a) { this.esya('kPompa', x, z, a); this.f.ekle(x, z, .9, .9, 7, { a, ...MT, siperYok: 1 }); this.don(x, z, a, 'kCark', 7.4, .5, 1.1); }
  /** kasabada varil, kasa ve kum torbası çok: uzakta ve gölgede sadeleşen kopyaları kullanılır */
  varil(x, z, renk = 0x3f6ea8, patlar = false) { return this.esya('kVaril', x, z, rnd(TAU), { renk: patlar ? 0xc0392b : renk, patlar }); }
  don(x, z, a, ad, y, on, hiz) { const m = new T.Mesh(esyaGeo(ad), esyaMal); m.position.set(x + Math.sin(a) * on, y, z + Math.cos(a) * on); m.rotation.order = 'YXZ'; m.rotation.y = a; m.castShadow = true; this.g.add(esyaKat(m)); this.donen.push([m, hiz]); }
  /** cam kapsül: içi ışır */
  kapsul(x, z, a, renk = 0x59d8c4) { this.esya('kKapsul', x, z, a); this.fener.push([x, 1.12, z, renk]); }
  bitir() {
    { const [K, D] = [this.fener, new T.Object3D()]; if (K.length) { const g = new T.CylinderGeometry(.47, .47, 1.5, 16, 1, true), m = new T.MeshStandardMaterial({ color: 0x8fd0c4, transparent: true, opacity: .22, roughness: .08, metalness: .2, emissive: 0x2a8f80, emissiveIntensity: .55, depthWrite: false, side: T.DoubleSide }), I = new T.InstancedMesh(g, m, K.length); K.forEach(([x, y, z], i) => { D.position.set(x, y, z); D.updateMatrix(); I.setMatrixAt(i, D.matrix); }); I.frustumCulled = false; I.renderOrder = 4; this.g.add(I); this.cop.push(I, g, m); this.camM = m; } }
    const h = super.bitir(), k = this.kal; this.kum = kumSavur(k.dusuk ? 170 : 420, k.dusuk ? 8 : 16); for (const o of this.kum) { this.g.add(o); this.cop.push(o.geometry, o.material); }
    { const g = esyaGeo('kDiken'); for (let i = 0; i < (k.dusuk ? 3 : 5); i++) { const m = new T.Mesh(g, esyaMal); m.castShadow = true; this.g.add(m); this.yuvar.push({ m, x: rnd(-40, 40), z: rnd(-4, 8), v: 0, y: 0, vy: 0, a: rnd(TAU), s: rnd(.75, 1.1) }); } } return h;
  }
  /** yuvarlanan dikenler: rüzgâr hamle yapınca hızlanır, seker, duvara takılınca durur */
  dikenler(dt) { const gu = .55 + .45 * Math.sin(W.t * .35) * Math.sin(W.t * .13 + 1); for (const d of this.yuvar) { const v0 = 3.4 * clamp(gu * 1.4, .15, 1); d.v = lerp(d.v, v0, Math.min(1, dt * .8)); const r = .42 * d.s; let X = d.x + d.v * dt, Z = d.z + Math.sin(W.t * .5 + d.a) * .35 * dt * d.v; if (this.f.dolu(X, Z, r * .8)) { Z = d.z + (d.yan ??= Math.random() < .5 ? 1 : -1) * d.v * dt; X = d.x; if (this.f.dolu(X, Z, r * .8)) { X = d.x; Z = d.z; d.v = 0; if ((d.tak = (d.tak || 0) + dt) > 6) { d.tak = 0; X = -this.w / 2 - 2; Z = rnd(-3, 7); } } } else d.tak = 0; d.vy -= 9 * dt; d.y += d.vy * dt; if (d.y < 0) { d.y = 0; d.vy = d.v > 1.2 ? rnd(.4, 1.7) : 0; } if (X > this.w / 2 + 3) { X = -this.w / 2 - 2; Z = rnd(-3, 7); d.yan = null; } d.m.rotation.z -= (X - d.x) / r; d.m.rotation.y = Math.sin(d.a) * .4; d.x = X; d.z = Z; d.m.position.set(X, r + d.y, Z); d.m.scale.setScalar(d.s); } }
  guncel(dt, x, z, fp, ...a) {
    super.guncel(dt, x, z, fp, ...a); const k = W.kam; for (const o of this.kum || []) { const u = o.material.uniforms; u.t.value += dt; fp && k ? u.o.value.set(k.position.x, 0, k.position.z) : u.o.value.set(x, 0, z); u.e.value = innerHeight / 60 * (fp ? 1 : 1.25); u.gu.value = this.icinde(x, z) && fp ? .25 : 1; }
    for (const [m, h] of this.donen) m.rotation.z -= dt * h * (1 + .35 * Math.sin(W.t * .4)); this.dikenler(dt); for (const o of this.guney || []) o.visible = !!fp; for (const f of this.kareF || []) f(dt);
  }
}
/** tabela yazısı: baktığı yöne göre duvara */
const tabela = (h, t, x, y, z, boy, a, renk) => h.yazi(t, x, z, boy, { duvar: y, a, renk, al: .92 });

export const HARITALAR = {
  kk1(kal) {
    const h = new Kasaba({ w: 134, d: 82, isik: 'kasaba', tohum: 1871, yolG: 3.5, yol: [[-106, 6], [-68, 3], [-50, 3], [-30, 2.4], [-10, 2.6], [6, 2.4], [26, 1], [38, -1], [68, 7], [104, 10]], dal: [[[-28.6, 2], [-29.4, -14], [-37, -20]], [[5, 4], [4, 18], [-10, 27], [-22, 27]], [[18.4, 1], [18.6, -14], [26, -22]], [[44, 4], [48, 16], [50, 30]]] }, kal);
    h.yamac(-72, 72, -34.5, -1, 11); h.yamac(-72, 72, 38, 1, 8);
    // giriş
    h.esya('kTabelaG', -56, 3, -PI / 2); for (const s of [-1, 1]) h.f.ekle(-56, 3 + s * 2.6, .16, .16, 4, { tip: 'tahta', siperYok: 1 });
    // ana cadde, kuzey sırası
    h.ev('kEvA', -47, -8, .03, 0xfff0dc); h.ev('kDukkan', -36.4, -8.2, 0, 0xf2e6d2); h.ev('kEvB', -20.8, -8.6, 0, 0xffe9d0); h.ev('kKahve', -10.4, -8.4, 0); h.ev('kSaat', 4.6, -13.4, 0); h.ev('kDukkan', 25.6, -9.6, 0, 0xe0ecea);
    // güney sırası
    h.ev('kDukkan', -46, 13.6, PI, 0xe9f0e2); h.ev('kEvA', -35.4, 13.4, PI, 0xf4dcc4); h.ev('kEvB', -24.6, 13.8, PI, 0xffeedd); h.ev('kEvA', -13.6, 13.6, PI + .05, 0xfff4e4); h.ev('kEvA', 21.6, 14.4, PI, 0xecdcc8); h.ev('kEvB', 31.8, 14.2, PI, 0xf6e4d2);
    // arka mahalle
    h.ev('kEvA', -50, -22.5, .25, 0xe8d2b8); h.ev('kEvA', -14, -24, -.12, 0xf0e0cc); h.ev('kEvA', 8, 28, PI - .1, 0xeed8c0); h.ev('kEvB', -44, 29, PI, 0xf2dcc6);
    tabela(h, 'KAHVE', -10.4, 3.55, -5.25, .62, 0, '#e9d9b6'); tabela(h, 'HIRDAVAT', -36.4, 4.72, -5.02, .7, 0, '#e6d3ac'); tabela(h, 'ZAHİRE', 25.6, 4.72, -6.42, .7, 0, '#e6d3ac'); tabela(h, 'BERBER', -46, 4.72, 10.42, .7, PI, '#e6d3ac'); tabela(h, 'TOZKUYU', -56.12, 3.82, 3, .78, -PI / 2, '#2a1d12'); tabela(h, 'NÜFUS 412', -55.88, 3.82, 3, .5, PI / 2, '#2a1d12');
    // meydan
    h.esya('kCesme', 5.4, 3.4, 0); for (const [x, z, a, r] of [[-3.4, 9.2, .1, 0xffffff], [1.6, 11.6, -.15, 0xe8d8ff], [11.6, 10.4, .2, 0xd8ffe8], [13.6, -4.6, -PI / 2 + .1, 0xffe8d8]]) h.esya('kTezgah', x, z, a, { renk: r }); h.esya('kKagni', -1.6, -3.4, 1.2); h.esya('kKagni', 15.4, 4.6, .5);
    for (const [x, z, a] of [[-6, 3.6, PI / 2], [10.8, -1.2, .2], [1, 6.8, 0], [8.8, 7.2, PI / 2], [-.4, -8.4, .3], [10.4, -9.6, 0]]) h.esya('kCuval', x, z, a);
    // cadde siperleri
    h.esya('kKagni', -41.6, 5.2, 1.9); h.esya('kKagni', -30.4, .2, .4); h.esya('kKagni', 29.4, 4, 1.4); h.esya('kHurda', -18.4, 5.2, .6); h.esya('kHurda', 35.4, -4.6, 2.2); for (const [x, z, a] of [[-51, .6, PI / 2], [-45, -1.4, .2], [-37, 6.6, .1], [-24.6, 1.6, PI / 2], [-14.4, .4, .3], [-12, 6.6, 0], [21, 5.6, .2], [24, -1.6, PI / 2], [36, 2.6, PI / 2]]) h.esya('kCuval', x, z, a);
    for (const [x, z] of [[-42.4, -4.4], [-31.4, -5], [-15.4, -4.6], [-20, 9.6], [-30.2, 9.4], [20.6, -5], [30.6, -5.2], [27, 10.2]]) h.esya('kKasa', x, z, x); for (const [x, z] of [[-41.2, -4.6], [-26.2, 9], [17.2, 10.4], [31.8, -6]]) h.esya('sandik', x, z, z * .1); for (const [x, z] of [[-33.4, 5.8], [-7.6, -3.6], [12.6, 1.8], [33.6, .4]]) h.varil(x, z, 0, true); for (const [x, z] of [[-48.4, 8.4], [-16.6, 9], [21.6, -13.6], [37.6, 9.6]]) h.varil(x, z, 0x7a6a55);
    // kuzey arka sokak: rüzgâr pompası ve ikinci üreteç
    h.pompa(-32.4, -25.4, .5); h.esya('kJen', -38.6, -20.4, .15); h.bahce(-43.6, -15.6, -34, -15.6); h.bahce(-43.6, -28.4, -43.6, -16); h.bahce(-28, -29, -22, -29); h.bahce(-24.6, -18, -19, -18); for (const [x, z, a] of [[-41, -24.6, .3], [-33, -18.4, 1.2], [-25, -23, PI / 2]]) h.esya('kCuval', x, z, a); h.esya('kKasa', -36, -17.6, .3); h.esya('kHurda', -20.6, -24.6, 1); h.varil(-40.8, -18, 0, true);
    // güney arka bahçeler: birinci üreteç
    h.esya('kJen', -22, 26.4, -.1); h.bahce(-31, 20, -31, 30); h.bahce(-17, 20.4, -9, 20.4); h.bahce(-12, 31.4, -3, 31.4); for (const [x, z, a] of [[-27, 23.4, PI / 2], [-16.6, 25, .1], [-9, 25.6, PI / 2], [-1, 21.4, .2], [2.6, 17.4, 0]]) h.esya('kCuval', x, z, a); h.esya('kKagni', -6, 22.6, .8); h.esya('kKasa', -19, 22, 0); h.varil(-24.6, 28.8, 0, true); h.esya('kHurda', -14, 29, .2);
    // su kulesi ve üçüncü üreteç
    h.esya('kSuKule', 30.6, -25.4, .3); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = .3, X = i * 1.5, Z = j * 1.5; h.f.ekle(30.6 + X * Math.cos(a) + Z * Math.sin(a), -25.4 - X * Math.sin(a) + Z * Math.cos(a), .16, .16, 6, { tip: 'tahta', siperYok: 1 }); } h.ao.push([30.6, -25.4, 1.6, 1.6, .3, 1.2]);
    h.esya('kJen', 23.4, -24.4, 0); h.bahce(15, -19.4, 15, -29); h.bahce(20.4, -18, 27, -18); for (const [x, z, a] of [[18.6, -21, PI / 2], [27.4, -22, .4], [21, -28.4, 0], [34.4, -21, PI / 2]]) h.esya('kCuval', x, z, a); h.esya('kKagni', 12, -21, .2); h.esya('kKasa', 25.8, -28, .5); h.varil(19.4, -26.4, 0, true);
    // atölye
    h.bina(52, -9, 25, 24, { kapi: [['b', 5, 3.2], ['g', 5, 3]], pen: [['g', -7, 2.2], ['k', -7, 2.2], ['k', 6, 2.2], ['d', -5, 2.2], ['d', 4, 2.2]], h: 3.8, renk: 0x9b8672, zemin: 0x7a6f64, cati: 0x6e5140, ad: 'atölye' });
    h.duvar(39.8, -11, 64.2, -11, { h: 3.8, k: .26, renk: 0x8d7c6c, bosluk: [[6.5, 2.4], [19.5, 2.4]] }); h.kapiKoy('at1', 39.5, -4, 3.2, PI / 2); h.kapiKoy('at2', 57, 3, 3, 0);
    for (const x of [43.4, 48.2, 53, 57.8, 62.2]) h.kapsul(x, -19, 0); for (const z of [-15.4, -13]) h.kapsul(63, z, -PI / 2); h.esya('kKol', 45.8, -3, .6); h.esya('kKol', 52.4, -4.4, -1.2); h.esya('kKol', 55.4, -14.6, 2.2); h.esya('kKoli', 46, -.6, PI); h.esya('kKoli', 52, -7.6, 0); h.esya('kKoli', 49, -14.4, PI / 2); h.esya('kKoli', 60.4, -4.4, -PI / 2); h.esya('kHurda', 61.4, .6, .4); h.esya('kHurda', 42.2, -8.6, 1.4); h.esya('kutuElektrik', 52, -20.4, 0); h.esya('raf', 63.6, -8, PI / 2); h.esya('kKasa', 57.4, -8.6, .2); h.esya('sandik', 43, -13, .1);
    for (const [x, z, r] of [[46, -4.4, 0xffd09a], [57, -4.4, 0xffd09a], [46, -16, 0x8fe8d8], [57.6, -16, 0x8fe8d8]]) h.lamba(x, z, 0, r, 34, 3.2); tabela(h, 'DÖNÜŞÜM ATÖLYESİ', 39.18, 3.42, -4, .62, -PI / 2, '#e9d9b6');
    // hurdalık ve doğu kenarı
    for (const [x, z, a] of [[44, 20, .3], [52, 24, 1.6], [58, 14, 2.4], [47, 30, .8]]) h.esya('kHurda', x, z, a); h.esya('kKol', 55, 20, .4); h.bahce(40, 12, 40, 30); h.bahce(42, 11.4, 50, 11.4); h.esya('kKagni', 60, 26, 1); h.esya('kCuval', 50.6, 17.6, .2); h.bahce(8, 21.6, 14, 21.6);
    const D = [[-62, -2.4], [-44, -2.8], [-27, -2.6], [-6.4, -4.6], [16.6, -4.6], [36.6, -8]]; for (const [x, z] of D) h.esya('kDirek', x, z, PI / 2); h.tel(D); const D2 = [[-62, 34], [-40, 19.6], [-17.4, 18.4], [16, 19.6], [38.4, 18.8]]; for (const [x, z] of D2.slice(1)) h.esya('kDirek', x, z, PI / 2); h.tel(D2.slice(1));
    h.direkFener(D);
    h.kumul([[-60, -14, 9, 5, 1.1, .3], [-62, 20, 8, 6, 1.3, .2], [-54, 14, 5, 3, .5, .4], [62, 20, 7, 5, 1, .2], [64, 32, 9, 5, 1.4, .1], [-2, -29, 9, 3.4, .9, .1], [40, -29, 8, 4, 1, -.1], [-29, 34, 10, 3, .8, 0], [24, 32, 9, 4, 1, .1], [-52, 6.4, 3, 1.4, .28, .1], [-29.6, 6.8, 2.6, 1.1, .22, .2], [18.6, -9, 1.6, 3, .3, 0], [-5.4, -13, 2, 4, .4, 0]]);
    { const r = zar(9); for (let i = 0, k = 0; i < 300 && k < 34; i++) { const x = (r() * 2 - 1) * 64, z = (r() * 2 - 1) * 33, t = r(); if (h.yolUz(x, z) < 3.6 || h.icinde(x, z, 1) || h.f.e.some(b => uz(x, z, b.x, b.z) < b.r + .7)) continue; k++; if (t < .55) h.esya('kDiken', x, z, r() * TAU, { s: .6 + r() * .5, carp: false }); else h.esya('zKaya', x, z, r() * TAU, { s: .55 + r() * .5, renk: 0xd9a878, carp: t > .8 }); } }
    h.nokta = { bas: [-62, 3.4, PI / 2], jen: [[-22, 26.4], [-38.6, -20.4], [23.4, -24.4]], salter: [52, -19.4], saat: [4.6, -13.4] }; return h.bitir();
  }
};
