// "Kar Körlüğü" haritaları: karlı köy, dağ geçidi, yıkık şehir, baraj, hava alanı. Kar örtüsü gölgelendiricidedir (modeller.js KAR).
import * as T from 'three';
import { PI, TAU, uz, clamp, lerp } from '../cekirdek.js';
import { W } from '../dunya.js';
import { ISIK, OLCU, Yigin, kesik } from '../harita.js';
import { GOK } from '../gok.js';
import { Orman, zar } from '../zombi/orman.js';
import { dokuAc, doku, esyaEkle, esyaGeo, KAR } from '../modeller.js';
import { KARDOKU } from '../veri/kardoku.js';
import { SAVAS } from '../veri/savasesya.js';

esyaEkle(SAVAS);
const MT = { tip: 'metal' }, AH = { tip: 'tahta' };
Object.assign(OLCU, {
  sCip: { ...MT, kes: [1, 2.2, 1.3] }, sPikap: { ...MT, kes: [1, 2.5, 1.5] }, sPikapEnkaz: { ...MT, kes: [1, 2.5, 1.4] }, sTeker: { yok: 1 }, sTekerB: { yok: 1 }, sKamyon: { ...MT, kes: [1.25, 3.4, 2.5] }, sKamyonT: { ...MT, kes: [1.25, 3.4, 2.8] }, sZirhli: { ...MT, kes: [1.3, 3.5, 2.2] }, sKule: { yok: 1 }, sAgir: { yok: 1 }, sAyak: { yok: 1 }, sUcak: { yok: 1 }, sPervane: { yok: 1 },
  sEv: { ...AH, kes: [3.5, 3, 5] }, sEvB: { ...AH, kes: [3.7, 4.2, 6] }, sAhir: { ...AH, kes: [4, 4.5, 5] }, sCan: { kes: [1.6, 1.6, 9] }, sCit: { ...AH, kes: [1.5, .08, 1.2] }, sYigin: { kes: [1.5, .7, 1] }, sYiginK: { yok: 1 }, sSaman: AH, sKuyu: { kes: [.85, .85, 1] }, sMoloz: { kes: [1.1, .9, 1.1] }, sMolozB: { kes: [2, 1.5, 1.15] },
  sCepheA: { kes: [4.5, .9, 12] }, sCepheB: { kes: [4.5, .9, 9] }, sCepheC: { kes: [4.5, .9, 12] }, sTramvay: { ...MT, kes: [1.1, 4.6, 3.4] }, sDirek: { ...MT, ince: .12 }, sTurbin: { ...MT, kes: [2, 2, 2.4] }, sTrafo: MT, sKorkuluk: { ...MT, kes: [1, .05, 1.1] }, sVana: { ...MT, kes: [.7, .4, 1.6] }, sKardelen: MT, sSandik: MT, sHangar: { yok: 1 }, sKuleHava: { kes: [2.6, 2.6, 12] }, sYakit: MT, sTakoz: MT
});
Object.assign(ISIK, {
  karGece: { gun: 0xb9cdf2, g: 2.5, yon: [-.62, 1, .42], gok: 0x6f86a8, yer: 0x55606e, o: 1.95, su: 0, sis: 0x182230, zemin: 0x97a2b2, dis: 0xaab6c8, poz: 1.16, gece: 1 },
  karSafak: { gun: 0xffbd8a, g: 3.9, yon: [-.95, .62, .42], gok: 0x8fa6c6, yer: 0x7b7f8c, o: 1.85, su: 0, sis: 0x8a90a0, zemin: 0xa2a8b2, dis: 0xb4bac6, poz: 1.12 },
  karSehir: { gun: 0xe8eef8, g: 2.5, yon: [-.55, 1.2, .5], gok: 0xb3bfce, yer: 0x7f8288, o: 2.35, su: 0, sis: 0xa0a8b2, zemin: 0x9aa0a8, dis: 0xa8aeb8, poz: 1.02 },
  karFirtina: { gun: 0xaebfe0, g: 1.7, yon: [-.5, 1, .3], gok: 0x64788f, yer: 0x4b525e, o: 2.1, su: 0, sis: 0x141b26, zemin: 0x8c96a6, dis: 0x98a4b6, poz: 1.28, gece: 1 },
  karGundogdu: { gun: 0xffcf9a, g: 4.6, yon: [.95, .52, .36], gok: 0x9db6d6, yer: 0x8a8a90, o: 1.9, su: 0, sis: 0xb09f9a, zemin: 0xa6aab2, dis: 0xb8bcc6, poz: 1.08 }
});
Object.assign(GOK, {
  karGece: { ust: 0x070d1a, orta: 0x14223a, ufuk: 0x3a5068, sil: 0x0d1620, bulut: 0x3a4d66, golge: 0x101a28, y: 1, ort: .52, orman: 2 },
  karSafak: { ust: 0x4c6690, orta: 0xa7adbc, ufuk: 0xffc49a, sil: 0x56627a, bulut: 0xffd9c0, golge: 0x7c86a0, y: 0, ort: .47, orman: 2 },
  karSehir: { ust: 0x8a96a6, orta: 0xaab4c0, ufuk: 0xc6ccd2, sil: 0x767f8a, bulut: 0xd2d8de, golge: 0x8e98a4, y: 0, ort: .22 },
  karFirtina: { ust: 0x080c14, orta: 0x101824, ufuk: 0x26323f, sil: 0x0a0f16, bulut: 0x2a3646, golge: 0x0c121b, y: 0, ort: .22, orman: 2 },
  karGundogdu: { ust: 0x47699c, orta: 0xb2b6c2, ufuk: 0xffd0a0, sil: 0x6a7488, bulut: 0xffe2c8, golge: 0x8b93a8, y: 0, ort: .5, orman: 2 }
});
const SIS = { karGece: [0x141e2b, 26, 74], karSafak: [0xa9a9b4, 34, 120], karSehir: [0xaab2bb, 30, 105], karFirtina: [0x121a25, 14, 54], karGundogdu: [0xc3b0a8, 40, 170] };
let dk; const dokular = () => dk ??= { kar: { map: dokuAc(KARDOKU.kar, true), normalMap: dokuAc(KARDOKU.karN) }, iz: { map: dokuAc(KARDOKU.iz, true), normalMap: dokuAc(KARDOKU.izN) }, kaya: { map: dokuAc(KARDOKU.kaya, true), normalMap: dokuAc(KARDOKU.kayaN) }, tas: dokuAc(KARDOKU.tas, true) };
const R = h => new T.Color(h);

/** kar yağışı: tek çizim, noktalar kameranın çevresinde döner durur */
function tipi(n, hiz, ruz, boy) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...KAR, t: { value: 0 }, o: { value: new T.Vector3() }, b: { value: boy }, r: { value: R(0xe6edf8) }, e: { value: 1 } }, vertexShader: `uniform float t,b,e;uniform vec3 o;uniform vec4 uIc[8];varying float a;void main(){vec3 B=vec3(34.,15.,34.);vec3 q=position*B+vec3(${ruz.toFixed(2)}*t+sin(t*.8+position.y*40.)*.5,-${hiz.toFixed(2)}*t*(.75+position.x*.5),sin(t*.6+position.x*50.)*.6);q=mod(q-o,B)-B*.5+o;q.y=mod(position.y*15.-${hiz.toFixed(2)}*t*(.75+position.x*.5),15.);a=1.;if(q.y<4.6)for(int i=0;i<8;i++){vec2 d=abs(q.xz-uIc[i].xy)-uIc[i].zw;if(max(d.x,d.y)<0.)a=0.;}vec4 v=viewMatrix*vec4(q,1.);float u=-v.z;a*=smoothstep(.4,1.6,u)*(1.-smoothstep(24.,36.,u));gl_PointSize=clamp(b*e/max(u,.5),1.2,14.);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform vec3 r;varying float a;void main(){float d=length(gl_PointCoord-.5);if(a<.02)discard;gl_FragColor=vec4(r,a*.72*smoothstep(.5,.15,d));}' });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

export class Kar extends Orman {
  /** B'ye ek: iz: yol dokusu ('iz' tekerlek izli kar, 'tas' karı süpürülmüş taş yol), yag: kar yağışı [adet, hız, rüzgâr], agacsiz, cukur [x, z, yarı en, yarı boy] */
  constructor(B, kal) { super({ kis: 1, ...B }, kal); this.toprak = this.I.gece ? 0x93a0b6 : 0xaeb6c4; this.zemDoku = dokular().kar; this.sisK = SIS[B.isik]; this.cukur = B.cukur; this.parcali = B.parcali ?? 30; this.donuk = []; this.sahra = {}; }
  // --- yapı taşları
  ev(ad, x, z, a = 0, renk) { if (renk) renk = R(renk).multiplyScalar(2.3); const e = this.esya(ad, x, z, a, { renk }); this.yapi ??= []; this.yapi.push(e); return e; }
  sira(ad, x1, z1, x2, z2, ara) { const l = uz(x1, z1, x2, z2), n = Math.round(l / ara), a = Math.atan2(-(z2 - z1), x2 - x1); for (let i = 0; i < n; i++) { const t = (i + .5) / n; this.esya(ad, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, a); } }
  /** iki yanı kum torbalı, ağır makineli mevzi. a: baktığı yön */
  mevzi(x, z, a) { const c = Math.cos(a), s = Math.sin(a), y = (u, v) => [x + u * c + v * s, z - u * s + v * c]; for (const [u, v, d] of [[0, 1.2, 0], [-1.7, .5, PI / 2], [1.7, .5, PI / 2]]) this.esya('cuval', ...y(u, v), a + d); this.esya('sAyak', x, z, a); /* silahı başındaki nişancı tutar */ }
  /** direkler arası sarkan tel */
  tel(L, y = 5.2) { const p = [], ix = []; for (let i = 1; i < L.length; i++) for (const s of [0, .35]) { const a = L[i - 1], b = L[i]; let o = -1; for (let k = 0; k <= 8; k++) { const t = k / 8, n = p.length / 3; p.push(a[0] + (b[0] - a[0]) * t, y - s - Math.sin(t * PI) * .55, a[1] + (b[1] - a[1]) * t); if (o >= 0) ix.push(o, n); o = n; } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new T.LineBasicMaterial({ color: 0x1a1c20 }); this.g.add(new T.LineSegments(g, m)); this.cop.push(g, m); }
  /** kayalık yamaç: x1..x2 boyunca, z0'dan dışa doğru yükselir. yan: -1 kuzey, 1 güney. bos: [x, yarı en] geçit boşlukları */
  yamac(x1, x2, z0, yan, h, bos = []) {
    const nx = Math.ceil((x2 - x1) / 1.9), K = 12, p = [], u = [], ix = [], ka = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + z0 * 7.3) * 43758.5; return s - Math.floor(s); }, kr = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, F = f * f * (3 - 2 * f), G = g * g * (3 - 2 * g); return lerp(lerp(ka(i, j), ka(i + 1, j), F), lerp(ka(i, j + 1), ka(i + 1, j + 1), F), G) * 2 - 1; };
    // dik yüz, karın tuttuğu basamak, ikinci yüz, geriye yatan tepe
    const YK = [0, .2, .38, .5, .55, .72, .86, .93, 1, 1.06, 1.12, 1.16], ZK = [0, .35, .9, 1.4, 3, 3.6, 4.3, 5.2, 7, 9.5, 12.5, 16];
    for (let i = 0; i <= nx; i++) { const x = x1 + (x2 - x1) * i / nx, dar = bos.reduce((k, [X, w]) => Math.min(k, clamp((Math.abs(x - X) - w) / 6, 0, 1)), 1), H = h * (1 + kr(x * .045, 3) * .42 + kr(x * .13, 9) * .2) * dar, on = kr(x * .07, 21) * 1.5 + 1, bas = kr(x * .1, 33) * .12;
      for (let k = 0; k < K; k++) { const c = k ? 1 : 0, sirt = 1 - Math.abs(kr(x * .33, k * .55 + 40)) * 2, Y = (YK[k] + (k > 1 && k < 8 ? bas : 0)) * H + c * kr(x * .4, k * .9) * .8 * dar; p.push(x + c * kr(x * .7, k + 60) * .7, k ? Math.max(Y, -.2) : -.4, z0 + yan * Math.max(k ? .15 : 0, ZK[k] + c * (on + sirt * .8 + kr(x * .8, k * 1.3 + 80) * .5))); u.push(x * .13, (Y + ZK[k] * .6) * .13); } }
    for (let i = 0; i < nx; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; yan < 0 ? ix.push(a, b, a + 1, b, b + 1, a + 1) : ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = kesik(new T.MeshStandardMaterial({ map: dokular().kaya.map, normalMap: dokular().kaya.normalMap, normalScale: new T.Vector2(1.6, 1.6), roughness: 1 }), .5, null, .5), o = new T.Mesh(g, m); m.color.setRGB(1.05, 1.36, 1.8); o.castShadow = o.receiveShadow = true; this.g.add(o); this.cop.push(g, m); if (yan > 0) (this.guney ??= []).push(o);
    for (let x = x1 + 2; x < x2; x += 4) if (!bos.some(([X, w]) => Math.abs(x - X) < w + 2)) this.f.ekle(x, z0 + yan * 1.6, 2.05, 1.3, h * .7, { tip: 'beton', siperYok: 1 });
  }
  /** derin uçurum: zeminde delik (cukur), duvarları kaya ya da beton, dibinde buz tutmuş su */
  ucurumKur(der, beton) {
    const [x, z, w, d] = this.cukur, Y = new Yigin, k = beton ? R(0x8d9299) : new T.Color(1, 1.15, 1.4), yuz = (A, B, n) => { const l = uz(...A, ...B), s = Math.max(1, Math.round(l / 6)), kat = Math.max(1, Math.round(der / 4)); for (let i = 0; i < s; i++) for (let j = 0; j < kat; j++) { const P = (t, q) => { const e = beton ? 0 : Math.sin(t * s * 2.3 + q * 5) * .5 + .3, X = A[0] + (B[0] - A[0]) * t, Z = A[1] + (B[1] - A[1]) * t; return [X - n[0] * e * q * 1.4, -q * der, Z - n[2] * e * q * 1.4]; }; const a = P(i / s, (j + 1) / kat), b = P((i + 1) / s, (j + 1) / kat), c = P((i + 1) / s, j / kat), e = P(i / s, j / kat); Y.dort(a, b, c, e, n, [i * 1.4, -(j + 1) * .9, (i + 1) * 1.4, -(j + 1) * .9, (i + 1) * 1.4, -j * .9, i * 1.4, -j * .9], k.clone().multiplyScalar(1 - .5 * j / kat)); } };
    yuz([x - w, z - d], [x + w, z - d], [0, 0, 1]); yuz([x + w, z + d], [x - w, z + d], [0, 0, -1]); yuz([x - w, z + d], [x - w, z - d], [1, 0, 0]); yuz([x + w, z - d], [x + w, z + d], [-1, 0, 0]);
    const m = new T.MeshStandardMaterial({ ...(beton ? doku('duvar') : dokular().kaya), vertexColors: true, roughness: 1, side: T.DoubleSide }), o = new T.Mesh(Y.geo(), m); o.receiveShadow = true; this.g.add(o); const b = new T.Mesh(new T.PlaneGeometry(w * 2 + 4, d * 2 + 4).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: this.I.gece ? 0x26323f : 0x59697a, map: dokular().kar.map, roughness: .35, metalness: .1 })); { const q = b.geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * w / 5, q.getY(i) * d / 5); } b.position.set(x, -der + .1, z); this.g.add(b); this.cop.push(o.geometry, m, b.geometry, b.material);
  }
  /** uçurumun geçilmeyen kenarı: dizden alçak, üstünden ateş edilir */
  bosluk(x, z, hw, hd) { return this.f.ekle(x, z, hw, hd, .5, { siperYok: 1, tip: 'bos' }); }
  patika() {
    const p = [], n = [], c = [], u = [], ix = [], r = zar(77), tas = this.B.iz === 'tas'; for (const L of this.yollar) { const G = this.B.yolG || 1.15; let s = 0; L.forEach(([x, z], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = uz(...a, ...b) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; s += i ? uz(x, z, ...L[i - 1]) : 0; const k = p.length / 3, sap = (r() - .5) * .25; for (const [t, al, v] of [[-1.35, 0, 0], [-1, tas ? .9 : .5, .13], [0, tas ? 1 : .9, .5], [1, tas ? .9 : .5, .87], [1.35, 0, 1]]) { const q = G * t + sap; p.push(x + nx * q, .012, z + nz * q); n.push(0, 1, 0); c.push(1, 1, 1, al); tas ? u.push((x + nx * q) * .3, (z + nz * q) * .3) : u.push(v * Math.max(1, Math.round(G / 1.35)), s * .37); } if (i) for (let j = 0; j < 4; j++) { const o = k - 5 + j, y = k + j; ix.push(o, o + 1, y, o + 1, y + 1, y); } }); }
    if (!ix.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const m = new T.MeshStandardMaterial({ map: tas ? dokular().tas : dokular().iz.map, ...!tas && { normalMap: dokular().iz.normalMap }, color: this.I.gece ? 0xb4bed0 : 0xd8dbe2, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), o = new T.Mesh(g, m); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m);
  }
  orman() { if (this.B.agacsiz) this.patika(); else super.orman(); }
  /** kar tutmayan düz zemin: beton döşeme, pist */
  yer(x, z, w, d, renk, olc = 3.2) { const g = new T.PlaneGeometry(w, d).rotateX(-PI / 2), q = g.attributes.uv, m = new T.MeshStandardMaterial({ ...doku('zemin'), color: renk, roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); for (let i = 0; i < 4; i++) q.setXY(i, q.getX(i) * w / olc, q.getY(i) * d / olc); const o = new T.Mesh(g, m); o.position.set(x, .012, z); o.receiveShadow = true; this.g.add(o); this.cop.push(g, m); }
  bina(x, z, w, d, o) { this.yer(x, z, w - .3, d - .3, R(o.zemin).multiplyScalar(.62)); return super.bina(x, z, w, d, o); }
  suda(x, z, p = 0) { const c = this.cukur, g = this.B.gol; return c && Math.abs(x - c[0]) < c[2] + p && Math.abs(z - c[1]) < c[3] + p || g && Math.abs(x - g[0]) < g[2] + p && Math.abs(z - g[1]) < g[3] + p; }
  /** duvarlı, içine girilen yer kar tutmaz */
  bitir() {
    const h = super.bitir(); KAR.uKar.value = 1; KAR.uIc.value.forEach((v, i) => { const b = this.binalar[i]; b ? v.set(b.x, b.z, b.W + .2, b.D + .2) : v.set(1e5, 1e5, 0, 0); });
    if (this.B.yag) { const [n, hiz, ruz] = this.B.yag, k = this.kal; this.tipiN = tipi(Math.round(n * (k.dusuk ? .4 : 1)), hiz, ruz, 5.2); this.g.add(this.tipiN); this.cop.push(this.tipiN.geometry, this.tipiN.material); } return h;
  }
  guncel(dt, x, z, fp, ...a) {
    super.guncel(dt, x, z, fp, ...a); if (this.tipiN) { const u = this.tipiN.material.uniforms, k = W.kam; u.t.value += dt; fp && k ? u.o.value.copy(k.position) : u.o.value.set(x, 0, z); u.o.value.y = 0; u.e.value = innerHeight / 60 * (fp ? 1 : 1.25); } for (const o of this.guney || []) o.visible = !!fp; for (const f of this.kareF || []) f(dt);
  }
}
/** ormana ve yamaca dağılmış kaya, kütük, kar yığını */
function dagit(h, n) { const r = zar(h.B.tohum * 11 + 3), Wx = h.w / 2 - 2, D = h.d / 2 - 2; for (let i = 0, k = 0; i < n * 8 && k < n; i++) { const x = (r() * 2 - 1) * Wx, z = (r() * 2 - 1) * D, t = r(), a = r() * TAU; if (h.yolUz(x, z) < (h.B.yolG || 1.2) + 1.6 || h.acikta(x, z, .5) || h.icinde(x, z, 1.5) || h.f.e.some(b => uz(x, z, b.x, b.z) < b.r + 1.4)) continue; k++; const ad = t < .2 ? 'zKutuk' : t < .4 ? 'zKaya' : t < .52 ? 'zKayaB' : t < .75 ? 'sYigin' : 'sYiginK'; h.esya(ad, x, z, a, { s: .8 + r() * .4, renk: ad[1] === 'K' && ad[2] === 'a' ? 0x8f9bb0 : undefined }); } }
const nobetci = (h, x, z) => { h.esya('mFici', x, z, 1); h.ates(x + 1.2, z + .6, 26); };

export const HARITALAR = {
  // 1. Dreva köyü, gece, kar. Güneybatı ormanından meydana
  s1(kal) {
    const h = new Kar({ w: 124, d: 86, isik: 'karGece', tohum: 311, yolG: 1.7, seyrek: 1.35, parcali: 26, yag: [1100, 1.7, .5], yol: [[-66, -5], [-40, -4], [-14, -1], [4, 1], [24, -2], [44, -6], [66, -6]], dal: [[[-52, 36], [-44, 28], [-32, 22], [-24, 12], [-14, 0]], [[6, 1], [5, 14], [10, 26]], [[26, -2], [28, -16]]], acik: [[-8, 4, 22], [16, -4, 24], [38, 0, 20], [-26, 6, 9], [8, 24, 9], [56, -6, 9], [-50, 35, 3.5]], cali: [[-38, 27, 1.4], [-33.5, 18, 1.4], [-29, 25, 1.3], [-27.6, 14.6, 1.3], [-46, 24, 1.4]] }, kal);
    // ev sıraları: ana yolun iki yanı, meydan kuyunun çevresi
    h.ev('sEv', -27, -12, .12); h.ev('sEvB', -14, -13, 0); h.ev('sCan', -2, -14, 0); h.ev('sEv', 10, -12.5, -.08); h.ev('sEvB', 20, -14.5, .05); h.ev('sAhir', 34, -17, 0); h.ev('sEv', 48, -15, .1);
    h.ev('sEv', -20, 13.5, PI - .1); h.ev('sEvB', -7, 16.5, PI); h.ev('sEv', 15.5, 14, PI + .1); h.ev('sEv', 40, 11, PI); h.ev('sEvB', 54, 10, PI + .08);
    h.kulube(27, 11, 8, 6, 'k'); h.esya('mYatak', 24.4, 12.6, PI / 2); h.esya('mTezgah', 28.4, 13, PI); h.esya('masa', 27, 10.6, 0); h.esya('raf', 30.2, 10.4, PI / 2); h.lamba(27, 11, 0, 0xffb566, 24, 2.2); // Voskan'ın evi
    h.esya('sKuyu', 3, 5.6, .3); h.esya('sKamyonT', 13, -5, 1.45); h.esya('sKamyon', -20, -5.4, 1.62); h.esya('sSaman', 29.4, -10.4, .3); h.esya('sSaman', 39.6, -13, 1.2); h.esya('sSaman', 41, -15.4, .2);
    h.sira('sCit', -33, 8, -24, 8.4, 3); h.sira('sCit', -14.5, 20.6, -11, 11, 3); h.sira('sCit', 33, 6, 33, 16, 3); h.sira('sCit', -33, -7.4, -31, -16, 3); h.sira('sCit', 43.6, -9.6, 53, -9.6, 3); h.sira('sCit', 21, 7, 21, 16, 3);
    for (const [x, z, a] of [[-2, 1.6, .2], [7, -3.6, 0], [9.4, 4.4, PI / 2], [-6, 6.4, .6], [17.4, 2.8, .1], [-10.4, -3.8, PI / 2]]) h.esya('cuval', x, z, a); for (const [x, z] of [[-12, 5], [12, 8.6], [22, -6.6]]) h.esya('kasa', x, z, x); h.esya('sandik', 14.6, -8.6, .2); h.varil(11, -8.6, 0, true); h.varil(-18.6, -9, 0, true); h.varil(38, -9.4, 0, true);
    nobetci(h, -9.6, 2); nobetci(h, 19.6, 4.8); for (const [x, z, a] of [[-24, -3, PI], [-4, -5.4, PI], [16.6, -4.8, PI], [36, -8, PI], [52, -9.4, PI], [23.4, 6.6, PI]]) h.lamba(x, z, a, 0xffbe78, 46);
    h.esya('sKardelen', -8, -9.6, 0, { s: .01, carp: false }); const D = [[-40, -8], [-24, -8.4], [-6, -7.6], [14, -9.4], [30, -8.6], [46, -9.8], [60, -9.6]]; for (const [x, z] of D) h.esya('sDirek', x, z, PI / 2); h.tel(D); for (const [x, z, a] of [[-17, 9.6, .2], [1, -9.4, 0], [25, 3.4, .1], [45, 3, .3], [-29, -1.4, .2], [36, -2, 0]]) h.esya('sYigin', x, z, a); h.esya('zTabela', -37, -1.4, .4); dagit(h, 30);
    h.nokta = { bas: [-50, 35], cip: [31.5, -9.6, 1.5] }; return h.bitir();
  },
  // 2. Karga Geçidi, şafak. Batıdan doğuya sürülen dağ yolu, sonunda uçurum üstünde köprü
  s2(kal) {
    const h = new Kar({ w: 360, d: 46, isik: 'karSafak', tohum: 517, yolG: 2.9, seyrek: 1.5, parcali: 26, yag: [420, 1.1, .3], cukur: [128, 0, 15, 62], yol: [[-184, 4], [-160, 4], [-138, -5], [-112, -7], [-88, 5], [-62, 7], [-38, -4], [-12, -7], [14, 4], [40, 7], [66, -3], [88, -4], [112.5, 0]], dal: [[[143.5, 0], [160, 1], [184, 0]]], acik: [[-168, 4, 7], [-112, -6, 5], [-38, -3, 5], [14, 3, 5], [100, 0, 14], [128, 0, 22], [156, 0, 12]] }, kal);
    h.yamac(-196, 196, -17.5, -1, 13, [[128, 15]]); h.yamac(-196, 196, 18.5, 1, 11, [[128, 15]]); h.ucurumKur(13);
    for (const [x, z, a] of [[-124, -11, 1], [-101, 2.6, .4], [-76, -2, 1.2], [-52, 12, .3], [-25, 3, 2], [2, 6, .2], [28, -2.6, 1], [54, 13, .7], [78, 5, .4]]) h.esya('zKayaB', x, z, a, { s: 1.15 }); h.esya('sPikapEnkaz', -96, 10.6, 1.9); h.esya('sKamyonT', 33, 12.2, 1.75); h.esya('sPikapEnkaz', 70, 4.4, 1.2);
    // köprü: üç parça, ortası patlayınca düşer
    h.bosluk(128, -18 - 3.6, 15, 18); h.bosluk(128, 18 + 3.6, 15, 18); h.kopru = [-1, 0, 1].map(i => { const G = new T.Group(), Y = new Yigin, k = R(0x8c9096), c = R(0x565c64); Y.kutu(0, -.42, 0, 10.04, .43, 7.2, 0, k, 2.6, R(0xb9bec6)); for (const z of [-2.4, 2.4]) Y.kutu(0, -1.5, z, 10.04, 1.1, .35, 0, c, 2.6); for (const x of [-4, 0, 4]) Y.kutu(x, -1.3, 0, .3, .8, 5, 0, c, 2.6); if (i) Y.kutu(i * 1.2, -13, 0, 1.6, 11.6, 4.6, 0, k, 2.6); const m = kesik(new T.MeshStandardMaterial({ ...doku('duvar'), vertexColors: true, roughness: 1 }), 1.05, null, 1), o = new T.Mesh(Y.geo(), m); o.castShadow = o.receiveShadow = true; G.add(o); G.position.x = 128 + i * 10; h.g.add(G); h.cop.push(o.geometry, m); return G; });
    for (let x = 114; x < 143; x += 2) for (const z of [-3.5, 3.5]) h.esya('sKorkuluk', x, z, 0); for (const [x, z, a] of [[108.4, -5.2, PI / 2], [108.4, 5.2, PI / 2], [102, 2.4, PI / 2], [97, -4.6, 1.3], [146, -4.8, PI / 2], [146, 4.8, PI / 2], [104, 9.6, .2], [94, 6.4, 1.8]]) h.esya('cuval', x, z, a); h.esya('bariyer', 99.4, -9.6, .3); h.esya('bariyer', 91, 1.4, 1.5); h.varil(105.6, -8, 0, true); h.esya('kasa', 106.4, 8.2, .3); h.esya('sandik', 110.4, -7, 0); h.esya('zTabela', 108, 8.4, 1.2); h.lamba(110.4, -5.4, PI / 2, 0xffc890, 30);
    dagit(h, 34); h.nokta = { bas: [-172, 5.4], cip: [-169, 4, PI / 2], engel: [[-112, -7, 1.5], [-62, 7, 1.5], [-12, -7, 1.5], [40, 7, 1.5]] }; return h.bitir();
  },
  // 3. Orsa: yıkık şehir, öğle, kapalı hava
  s3(kal) {
    const h = new Kar({ w: 136, d: 74, isik: 'karSehir', tohum: 733, agacsiz: 1, iz: 'tas', yolG: 4.2, parcali: 24, yag: [700, 1.3, .8], yol: [[-70, 6], [-40, 6], [-10, 6], [22, 6], [70, 6]], dal: [[[-22, 6], [-22, -30]], [[26, 6], [26, 34]], [[24, 6], [28.4, -12]]] }, kal);
    const C = ['sCepheA', 'sCepheB', 'sCepheC'], renk = [0xd8c8ae, 0xb9c0b4, 0xc9b3a2, 0xd0cfc8, 0xaab4bd]; let k = 0; const dizi = (x1, x2, z, a, atla = []) => { for (let x = x1; x <= x2; x += 9.1) { if (atla.some(([p, q]) => x > p && x < q)) continue; h.ev(C[(k * 7 + (k >> 1)) % 3], x, z, a, renk[k++ % 5]); } };
    dizi(-63, -29, -3.4, 0); dizi(-14, 12, -3.4, 0); dizi(-63, 14, 15.6, PI, [[-24, -14]]); dizi(38, 64, 15.6, PI); // ana cadde
    for (const z of [-9, -18, -27]) { h.ev(C[k % 3], -30.6, z, PI / 2, renk[k++ % 5]); h.ev(C[k % 3], -13.4, z, -PI / 2, renk[k++ % 5]); } h.ev('sCepheB', 17.4, 22, PI / 2, 0xc9b3a2); h.ev('sCepheA', 34.6, 22, -PI / 2, 0xb9c0b4); h.ev('sCepheC', 17.4, 31, PI / 2, 0xd0cfc8); h.ev('sCepheB', 34.6, 31, -PI / 2, 0xd8c8ae);
    // hastane
    h.bina(47, -18, 34, 20, { kapi: [['g', -8, 3], ['d', 4, 2], ['b', 2, 2]], pen: [['g', -14, 2], ['g', -1, 2], ['g', 5, 2], ['g', 12, 2], ['k', -10, 2], ['k', 0, 2], ['k', 10, 2]], h: 3.2, renk: 0xb4b8b4, zemin: 0x8f9694, ad: 'hastane' }); h.duvar(38, -8.2, 38, -28, { h: 3.2, k: .2, renk: 0xa9b8b0, bosluk: [[4, 2], [15, 1.8]] }); h.duvar(38.2, -18, 63.8, -18, { h: 3.2, k: .2, renk: 0xa9b8b0, bosluk: [[5, 1.8], [18, 1.8]] }); h.duvar(51, -18, 51, -28, { h: 3.2, k: .2, renk: 0xa9b8b0, bosluk: [] });
    for (const [x, z, a] of [[41, -26, 0], [44, -26, 0], [47, -26, 0], [55, -26.4, 0], [59, -26.4, 0], [33, -25, PI / 2]]) h.esya('mYatak', x, z, a, { renk: 0xc9d4d6 }); h.esya('masa', 54, -13, .1); h.esya('masa', 36, -13.6, 1.5); h.esya('raf', 62.6, -23, PI / 2); h.esya('raf', 62.6, -13, PI / 2); h.esya('kasa', 41, -10.6, .4); h.esya('kasa', 58, -10, .2); h.lamba(45, -13, 0, 0xdfeaff, 34, 2.7); h.lamba(45, -23, 0, 0xffd9a8, 26, 2.7); h.lamba(57, -23, 0, 0xffd9a8, 26, 2.7);
    h.esya('sTramvay', -4, 5.4, 1.36, { renk: 0xd9c9b0 }); h.esya('sTramvay', 52, 7.8, 1.72); for (const [x, z, a] of [[-46, 9.4, .4], [-36, 2.4, 1.2], [-16, 10.6, .2], [9, 1.6, .8], [31, 11, .3], [66, 3, 1.1], [-25.6, -13, 1.2], [-18.4, -24, .3], [20.4, 27, 1.4]]) h.esya('sMolozB', x, z, a); for (const [x, z, a] of [[-52, 3, 0], [-41, 11, 1], [-30, 9.4, .5], [-9, 11, 2], [2, 10.6, 1], [15, 9.4, .2], [40, 3.6, .7], [59, 11, 1.8], [-20, -8, 1], [-25, -21, 2], [30, -3, .5], [23, 18, 0]]) h.esya('sMoloz', x, z, a); h.esya('sPikapEnkaz', -56, 8.6, 1.2); h.esya('sPikapEnkaz', 18.6, 3.2, 2.4); h.esya('sKamyonT', -23.6, -28, .1);
    for (const [x, z, a] of [[-44, 6.4, PI / 2], [-33, 5.4, PI / 2], [-14, 2.6, PI / 2], [6, 7, PI / 2], [12, 9.8, PI / 2], [38, 1, .1], [44, 3.2, 0], [36, -4.6, 0], [46.4, -4.6, 0], [28, 13, 0]]) h.esya('cuval', x, z, a); h.mevzi(27, 3, -PI / 2 + .1); for (const [x, z, a] of [[-62, 1.4, 1.4], [0, 2, 1.7], [34, 8.4, 1.5], [22.4, 12, 0]]) h.esya('bariyer', x, z, a); h.varil(14.8, 1.8, 0, true); h.varil(42, 9.8, 0, true); for (const [x, z] of [[-60, 11.4], [-32, 11.4], [-10, 0], [16, 11.4], [44, 11.4]]) h.lamba(x, z, z > 5 ? PI : 0, 0xdfe6ff, 0); const D = [[-64, .4], [-42, .4], [-19, .4], [6, .2], [34, -.4]]; for (const [x, z] of D) h.esya('sDirek', x, z, PI / 2); h.tel(D);
    for (const [x, z] of [[62.5, -31], [30, -32]]) h.esya('sYigin', x, z, x); h.sira('sCit', 30.4, -30, 64, -30, 3); h.sira('bariyer', 69, -6, 69, -30, 2.4); h.sira('bariyer', 68, 1, 68, 11, 2.2); dagit(h, 6); h.nokta = { bas: [-65, 7.4] }; return h.bitir();
  },
  // 4. Sova Barajı: gece, fırtına. Batı ucundan baraj sırtını geçip santrale
  s4(kal) {
    const h = new Kar({ w: 132, d: 66, isik: 'karFirtina', tohum: 911, yolG: 2.4, parcali: 26, yag: [1700, 3.4, 5.5], cukur: [-26, 18, 26, 26], gol: [-26, -37, 27, 17], yol: [[-70, -14], [-54, -14], [0, -14], [16, -13], [34, -10], [70, -10]], acik: [[-26, -12, 40], [30, 4, 40], [-60, -12, 8]] }, kal);
    h.ucurumKur(24, 1); h.bosluk(-26, 18, 26, 26); h.bosluk(-26, -28, 27, 8.4); for (let x = -51; x < 0; x += 2) { h.esya('sKorkuluk', x, -8.2, 0); h.esya('sKorkuluk', x, -19.8, 0); } // sırt: güneyi boşluk, kuzeyi donmuş göl
    { const g = new T.PlaneGeometry(54, 34).rotateX(-PI / 2), m = new T.MeshStandardMaterial({ color: 0x3d5064, map: dokular().kar.map, roughness: .16, metalness: .2, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), o = new T.Mesh(g, m); o.position.set(-26, .02, -37.2); o.receiveShadow = true; h.g.add(o); h.cop.push(g, m); }
    for (const x of [-46, -26, -6]) { h.duvarKutu(x, -18.6, 3, 2, 3.4, { renk: 0x8a9098 }); h.lamba(x, -17.4, 0, 0xffc98c, 60, 3.2); h.esya('sVana', x + 3.2, -18.6, 0); } for (const [x, z, a] of [[-42, -11, PI / 2], [-34, -16, PI / 2], [-20, -11, PI / 2], [-13, -15.6, PI / 2], [-29, -13, 1.3], [4, -16, PI / 2], [6, -9.6, PI / 2]]) h.esya('cuval', x, z, a); h.esya('sKamyonT', -14.4, -10.6, 1.5); for (const [x, z] of [[-38, -17.4], [-22, -16.6], [2, -11]]) h.esya('kasa', x, z, x);
    // santral
    h.bina(31, 8, 46, 24, { kapi: [['b', -6, 2.4], ['k', -4, 2.4], ['d', 0, 3]], pen: [['k', -16, 2], ['k', 6, 2], ['k', 14, 2], ['g', -14, 2], ['g', 0, 2], ['g', 14, 2]], h: 3.6, renk: 0x8f959a, zemin: 0x7c8288, ad: 'santral' }); h.duvar(37, -3.8, 37, 19.8, { h: 3.6, k: .25, renk: 0x99a3a0, bosluk: [[5, 2.4], [17.6, 2]] }); h.duvar(37.2, 9, 53.8, 9, { h: 3.6, k: .25, renk: 0x99a3a0, bosluk: [[5, 2]] });
    for (const x of [14.5, 22, 29.5]) h.esya('sTurbin', x, 9.5, x); for (const [x, z, a] of [[11, 17.8, PI], [18, 18, PI], [33.6, 17.8, PI], [10, -1.6, 0]]) h.esya('kutuElektrik', x, z, a); for (const [x, z, a] of [[18, 3, 0], [26, 4, .1], [33, 13.6, PI / 2], [25.6, 14.8, 0]]) h.esya('bariyer', x, z, a); for (let i = 0; i < 12; i++) h.esya('sSandik', 41.4 + (i % 4) * 2.3, 13 + (i / 4 | 0) * 1.9, 0, { ...(i % 3 === 1 && { a: .1 }) }); h.esya('masa', 41, 4.4, .1); h.esya('raf', 52.6, 3, PI / 2); h.esya('raf', 52.6, 6, PI / 2); h.esya('sandik', 46, -1.6, .2);
    for (const [x, z] of [[18.5, 6], [26, 13], [33.4, 2], [45, 2], [45, 15]]) h.lamba(x, z, 0, 0xffe0b4, 34, 3.1); h.esya('sKardelen', 58.6, -20.6, PI, { s: 1.5 }); for (const [x, z, a] of [[53, -23, 0], [64, -23, 0]]) h.esya('sTrafo', x, z, a); for (const [x, z, a] of [[54.4, -16.4, .1], [62.6, -16.6, -.1], [49.6, -19, PI / 2], [44, -8, .2], [30, -13.6, PI / 2], [20, -8, PI / 2], [58, -7, 0]]) h.esya('cuval', x, z, a); h.sira('sCit', 46, -27, 66, -27, 3); h.lamba(50, -14.6, 0, 0xffc98c, 60); h.lamba(62, -14, 0, 0xffc98c, 60); h.lamba(24, -10, 0, 0xffc98c, 50); h.esya('telsizKule', 40, -22, 0); h.esya('sKamyonT', 38, -14.6, 1.35); h.varil(34, -16.6, 0, true); h.varil(56, 1, 0, true); dagit(h, 8);
    h.nokta = { bas: [-62, -13], vana: [[-42.8, -17.2], [-22.8, -17.2], [-2.8, -17.2]] }; return h.bitir();
  },
  // 5. Lisk hava alanı: gün doğumu
  s5(kal) {
    const h = new Kar({ w: 300, d: 88, isik: 'karGundogdu', tohum: 1213, agacsiz: 0, seyrek: 1.7, yolG: 2.8, parcali: 30, yag: [260, .9, .4], yol: [[-154, 26], [-128, 26], [-96, 30], [-60, 22], [-26, 27], [6, 22], [36, 20], [53, 14]], acik: [[60, -4, 46], [120, -10, 46], [20, -24, 34], [-30, -24, 34], [-80, -24, 34], [-140, -24, 34], [-36, 25, 6], [6, 22, 8]] }, kal);
    h.yer(0, -24, 306, 22, 0x767c86, 5); h.yer(84, -2, 60, 22, 0x858b94, 5); { const Y = new Yigin, c = R(0xc9ccd0), cz = (x, z, w, d) => Y.kutu(x, .014, z, w, .004, d, 0, c, 2); for (let x = -144; x < 150; x += 12) cz(x, -24, 6, .5); for (const z of [-34.2, -13.8]) cz(0, z, 300, .3); for (let i = -4; i < 5; i++) cz(140, -24 + i * 2, 9, .9); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), o = new T.Mesh(Y.geo(), m); o.receiveShadow = true; h.g.add(o); h.cop.push(o.geometry, m); } // pist ve apron
    for (const [x, z] of [[62, 24], [82, 24], [102, 24]]) { h.esya('sHangar', x, z, PI); for (const s of [-1, 1]) h.f.ekle(x + s * 7.9, z, .2, 6.6, 5, { tip: 'metal' }); h.f.ekle(x, z + 6.5, 8, .2, 5, { tip: 'metal' }); h.binalar.push({ x, z, W: 7.8, D: 6.4, u: { value: 0 }, h: 6 }); h.ao.push([x, z, 8, 6.6, 0, .9]); }
    h.ev('sKuleHava', 122, 18, 0); h.esya('sYakit', 116, 8, .2); h.esya('sYakit', 122, 7, .1); for (const [x, z] of [[111.5, 7.4], [113, 10], [70, 12.6], [92, 13]]) h.varil(x, z, 0, true); for (const [x, z, a] of [[74, 2, 0], [84, 3.4, .1], [94, 2, 0], [66, -5, PI / 2], [104, -4, PI / 2], [88, -7.6, .2], [78, -8.6, 0], [98, 9, .4], [56, 4, 1.2], [110, -2, 1.3], [70, 9, .2]]) h.esya('cuval', x, z, a); for (const [x, z, a] of [[80, 8, 0], [90, 8.6, .1], [100, -8, 1.4], [62, 2, 1.5]]) h.esya('sTakoz', x, z, a); for (let i = 0; i < 5; i++) h.esya('sandik', 84 + i * 1.7, 13, .1 * i); h.esya('sKamyonT', 60, 13, .3); h.esya('sPikapEnkaz', 108, 12.6, 1.8);
    h.sira('sCit', -150, 14, 46, 14, 3); for (let x = -140; x <= 146; x += 26) { h.esya('koni', x, -12.6, 0); h.esya('koni', x, -35.4, 0); } for (const [x, z, a] of [[-118, 22, 1], [-74, 32, .3], [-44, 17.4, 2], [-10, 31, .4], [22, 27.6, 1]]) h.esya('zKayaB', x, z, a); for (const [x, z, a] of [[-104, 35, 0], [-30, 32, 0], [28, 13.4, PI]]) h.mevzi(x, z, PI + a); h.yamac(-160, 48, 41, 1, 7); dagit(h, 30); for (const [x, z] of [[54, 8], [72, 14], [92, 14], [110, 4]]) h.lamba(x, z, PI, 0xffd9a0, 24);
    h.nokta = { bas: [-146, 26], kamyon: [[-146, 26], [-128, 26], [-96, 30], [-60, 22], [-26, 27], [6, 22], [36, 20], [56, 14], [66, 8]], ucak: [92, -22, -PI / 2] }; return h.bitir();
  }
};
