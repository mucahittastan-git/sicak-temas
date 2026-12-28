// Parçacık, iz, kan, kovan, patlama, sis ve ışık havuzları. Kare içinde nesne yaratılmaz.
import * as T from 'three';
import { W } from './dunya.js';
import { rnd, sec, clamp, lerp, PI, TAU, kayit, uz } from './cekirdek.js';
import { esyaGeo, metalMal } from './modeller.js';
import { ses } from './ses.js';
import { Izler, fb, nz } from './oyuk.js';
import { KAR } from './modeller.js';

const tuval = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, srgb = 1) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2; return t; };
const tohum = s => () => (s = s * 16807 % 2147483647) / 2147483647;

/** gürültüyle örülen hücreler: f(x, y) -1..1 arası noktada [parlaklık, saydamlık] verir */
const orgu = (g, i, f) => { const N = 256, I = g.createImageData(N, N), d = I.data; for (let y = 0, e = 0; y < N; y++) for (let x = 0; x < N; x++, e += 4) { const X = x / N * 2 - 1, Y = y / N * 2 - 1, r = Math.hypot(X, Y); if (r > .985) continue; const [l, a] = f(X, Y, r); d[e] = d[e + 1] = d[e + 2] = clamp(l, 0, 1) * 255; d[e + 3] = clamp(a, 0, 1) * clamp((.985 - r) * 9, 0, 1) * 255; } g.putImageData(I, i % 4 * N, (i >> 2) * N); };
const ara = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** parçacık atlası 4x4: 0-2 duman, 3 yumuşak ışık, 4 alev yıldızı, 5 damla, 6 kıvılcım çizgisi, 7 toz, 8-9 alev topu, 10-11 yoğun duman, 12 fışkıran toprak, 13 patlama parlaması, 14 toz püskürmesi */
function atlas() {
  return tuval(1024, 1024, (g) => {
    const hucre = (i, f) => { g.save(); g.translate(i % 4 * 256 + 128, (i >> 2) * 256 + 128); g.beginPath(); g.rect(-128, -128, 256, 256); g.clip(); f(); g.restore(); };
    const yum = (x, y, r, c, a) => { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(.55, `rgba(${c},${a * .62})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    for (let i = 0; i < 3; i++) hucre(i, () => { const R = tohum(31 + i * 77); for (let k = 0; k < 26; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 62, s = 26 + R() * 30; const x = Math.cos(a) * r, y = Math.sin(a) * r, t = 200 + (-x - y) * .42; yum(x, y, s, `${t | 0},${t | 0},${t | 0}`, .5); } });
    hucre(3, () => yum(0, 0, 122, '255,255,255', 1));
    hucre(4, () => { const R = tohum(5); for (let k = 0; k < 9; k++) { g.rotate(TAU / 9 + R() * .3); const G = g.createLinearGradient(0, 0, 60 + R() * 60, 0); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(0, -15); g.lineTo(118, 0); g.lineTo(0, 15); g.fill(); } yum(0, 0, 60, '255,255,255', 1); });
    hucre(5, () => { const R = tohum(9); yum(0, 0, 40, '255,255,255', 1); g.fillStyle = '#fff'; for (let k = 0; k < 24; k++) { const a = R() * TAU, r = 18 + R() * 88; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 3 + R() * 9 * (1 - r / 130), 2 + R() * 6, a, 0, TAU); g.fill(); } g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); });
    hucre(6, () => { const G = g.createLinearGradient(-120, 0, 120, 0); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.8, 'rgba(255,255,255,1)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.ellipse(0, 0, 120, 9, 0, 0, TAU); g.fill(); });
    hucre(7, () => { const R = tohum(3); for (let k = 0; k < 14; k++) yum((R() - .5) * 120, (R() - .5) * 120, 30 + R() * 40, '255,255,255', .22); });
    for (const k of [0, 1]) { const t = 13 + k * 31;
      orgu(g, 8 + k, (x, y, r) => { const b = fb(x * 2.2 + t, y * 2.2) - .5, c = fb(x * 4.5 + b * 3 + t, y * 4.5 - b * 3), w = r * 1.12 + (c - .5) * .75 + b * .3; return [.16 + 1.25 * ara(.85, .1, w) * (.45 + .75 * c), ara(.88, .55, w)]; });
      // karnabahar gibi kabaran duman: üst üste toplar, ışık yukarıdan gelir
      const T_ = tohum(91 + k * 7), L = Array.from({ length: 20 }, () => { const a = T_() * TAU, d = Math.sqrt(T_()) * .56; return [Math.cos(a) * d, Math.sin(a) * d, .2 + T_() * .2]; });
      orgu(g, 10 + k, (x, y) => { const n = fb(x * 4 + t, y * 4) - .5, n2 = fb(x * 11 + t, y * 11) - .5, X = x + n * .42 + n2 * .12, Y = y + (fb(x * 4, y * 4 + t) - .5) * .42 - n2 * .12; let h = 0, l = 0, a = 0; for (const [p, q, s] of L) { const u = (X - p) / s, v = (Y - q) / s, m = 1 - u * u - v * v; if (m <= 0) continue; const z = Math.sqrt(m) * s; a = Math.max(a, m); if (z > h) { h = z; l = .52 - v * .22 - u * .08 + Math.sqrt(m) * .12; } } return [l + n * .3 + n2 * .35 + h * .25, ara(.02, .85, a + n * .5)]; }); }
    orgu(g, 12, (x, y, r) => { const Y = 1 - (y + 1) / 2, a = Math.atan2(x, Y + .12), h = Math.hypot(x, Y + .12), s = nz(a * 9 + 20, h * 1.6) * .6 + nz(a * 24 + 50, h * 5) * .4, u = .55 + .5 * nz(a * 7 + 5, 3), p = nz(x * 26, y * 26); return [.45 + .5 * s + .25 * (p - .5), ara(.95, .5, Math.abs(a) / .62 + .25 * (s - .5)) * ara(u, u * .55, h + (p - .5) * .22) * ara(.2, .55, s + .35 * (1 - h)) * ara(0, .12, Y)]; });
    orgu(g, 13, (x, y, r) => { const a = Math.atan2(y, x), s = nz(a * 5 + 20, 1) * .5 + nz(a * 13 + 40, 7) * .5, w = r / (.22 + .8 * s * s * 1.5); return [1, Math.min(1, ara(1, 0, w) * 1.1 + ara(.42, 0, r))]; });
    orgu(g, 14, (x, y, r) => { const n = fb(x * 3.4 + 8, y * 3.4), m = nz(x * 17, y * 17); return [.7 + .5 * (n - .5) - y * .16 + .16 * (m - .5), ara(1.05, .25, r + (n - .5) * 1.1) * (.55 + .5 * n)]; });
  });
}
class Bulut { // tek çizim çağrılık parçacık havuzu
  constructor(sahne, n, doku, ekle) {
    this.n = n; this.i = 0; const q = new T.PlaneGeometry(1, 1), g = this.g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.C = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const a of [this.A, this.B, this.C]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.setAttribute('iC', this.C); g.instanceCount = 0;
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ekle ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: { value: doku }, isik: { value: new T.Color(1, 1, 1) } },
      vertexShader: `attribute vec4 iA,iB,iC;varying vec2 u;varying vec4 c;varying float yu;void main(){float r=iB.y,s=iA.w;vec2 p=position.xy*vec2(iB.z,1.)*s;p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r));vec4 m=viewMatrix*vec4(iA.xyz,1.);m.xy+=p;m.z+=s*.12;/* yere giren kenar keskin kesilmesin */yu=(iA.y+dot(vec3(p,s*.12),vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2])))/(s*.16+.01);gl_Position=projectionMatrix*m;float k=iB.x;u=(uv*.98+.01+vec2(mod(k,4.),3.-floor(k/4.)))*.25;c=iC;}`,
      fragmentShader: `uniform sampler2D t;uniform vec3 isik;varying vec2 u;varying vec4 c;varying float yu;void main(){vec4 x=texture2D(t,u);gl_FragColor=vec4(x.rgb*c.rgb*mix(isik,vec3(1.),clamp(c.r-1.,0.,1.)),x.a*c.a*clamp(yu,0.,1.));if(gl_FragColor.a<.004)discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = ekle ? 9 : 8; sahne.add(this.mesh); this.P = Array.from({ length: n }, () => ({ o: 0 }));
  }
  /** o:ömür s0,s1:boy a:saydamlık k:hücre rgb:renk g:yerçekimi d:sürtünme r:dönüş vr en */
  at(x, y, z, vx, vy, vz, o) { const p = this.P[this.i = (this.i + 1) % this.n]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.o = o.o; p.s0 = o.s0; p.s1 = o.s1 ?? o.s0; p.a = o.a ?? 1; p.k = o.k; p.c0 = o.c; p.c1 = o.c1 || o.c; p.g = o.g || 0; p.d = o.d || 0; p.r = o.r ?? rnd(TAU); p.vr = o.vr || 0; p.en = o.en || 1; p.gir = o.gir || 0; p.yon = o.yon; p.us = o.us ?? .5; p.dus = o.dus; p.tut = o.tut; return p; }
  guncel(dt, sag, ust) {
    let n = 0; const A = this.A.array, B = this.B.array, C = this.C.array;
    for (const p of this.P) { if (!p.o) continue; p.t += dt; if (p.t >= p.o) { p.o = 0; continue; } const f = p.t / p.o, s = Math.exp(-p.d * dt); p.vx *= s; p.vz *= s; p.vy = p.vy * s - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
      if (p.y < .02 && p.g > 0) { if (p.dus) { p.dus(p.x, p.z, p); p.o = 0; continue; } p.y = .02; p.vy *= -.35; p.vx *= .5; p.vz *= .5; }
      let r = p.r; if (p.yon) { const X = p.vx * sag.x + p.vy * sag.y + p.vz * sag.z, Y = p.vx * ust.x + p.vy * ust.y + p.vz * ust.z; r = Math.atan2(Y, X); }
      const e = n * 4, a = p.a * (p.gir && p.t < p.gir ? p.t / p.gir : 1) * (p.tut ? Math.min(1, (1 - f) / (1 - p.tut)) : 1 - f * f); A[e] = p.x; A[e + 1] = p.y; A[e + 2] = p.z; A[e + 3] = lerp(p.s0, p.s1, Math.pow(f, p.us)); B[e] = p.k; B[e + 1] = r; B[e + 2] = p.en; C[e] = lerp(p.c0[0], p.c1[0], f); C[e + 1] = lerp(p.c0[1], p.c1[1], f); C[e + 2] = lerp(p.c0[2], p.c1[2], f); C[e + 3] = a; n++; }
    this.g.instanceCount = n; if (n) for (const a of [this.A, this.B, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.mesh.visible = n > 0;
  }
  temizle() { for (const p of this.P) p.o = 0; }
}
/** yer ve duvar lekeleri atlası 4x2: 0-2 kan sıçraması, 3 kan gölü, 4 mermi izi, 5 yanık, 6 sürtünme, 7 kan damlası */
function lekeAtlas() {
  return tuval(1024, 512, g => {
    const h = (i, f) => { g.save(); g.translate(i % 4 * 256 + 128, (i >> 2) * 256 + 128); g.beginPath(); g.rect(-126, -126, 252, 252); g.clip(); f(tohum(i * 991 + 17)); g.restore(); };
    const kan = (R, n, yay, ana) => { g.fillStyle = 'rgba(92,6,6,.96)'; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * TAU, r = ana * (.72 + R() * .5); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); for (let k = 0; k < n; k++) { const a = (R() - .5) * yay, r = ana + Math.pow(R(), 1.6) * (118 - ana), s = (1 - r / 135) * 12 * R() + 1.5; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s * (1 + R() * 2.4), s, a, 0, TAU); g.fill(); if (R() > .7) { g.lineWidth = s * .8; g.strokeStyle = 'rgba(92,6,6,.9)'; g.beginPath(); g.moveTo(Math.cos(a) * ana * .6, Math.sin(a) * ana * .6); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } } g.fillStyle = 'rgba(48,2,3,.5)'; g.beginPath(); g.arc(-ana * .1, 0, ana * .55, 0, TAU); g.fill(); };
    h(0, R => { g.translate(-60, 0); kan(R, 70, 1.5, 30); }); h(1, R => { g.translate(-50, 0); kan(R, 55, 2.2, 36); }); h(2, R => kan(R, 80, TAU, 40));
    h(3, R => { g.fillStyle = 'rgba(74,4,5,.97)'; const L = []; for (let k = 0; k < 40; k++) L.push(92 + Math.sin(k / 40 * TAU * 3 + 1) * 9 + Math.sin(k / 40 * TAU * 5) * 7 + R() * 5); g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU, r = L[k % 40]; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); const G = g.createRadialGradient(0, 0, 20, 0, 0, 100); G.addColorStop(0, 'rgba(38,1,2,.7)'); G.addColorStop(1, 'rgba(38,1,2,0)'); g.fillStyle = G; g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.fill(); });
    h(4, R => { let G = g.createRadialGradient(0, 0, 8, 0, 0, 100); G.addColorStop(0, 'rgba(196,186,172,.75)'); G.addColorStop(.5, 'rgba(180,170,158,.35)'); G.addColorStop(1, 'rgba(180,170,158,0)'); g.fillStyle = G; g.fillRect(-128, -128, 256, 256); g.fillStyle = 'rgba(16,13,12,.95)'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, r = 26 + R() * 16; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
    h(5, R => { const G = g.createRadialGradient(0, 0, 6, 0, 0, 120); G.addColorStop(0, 'rgba(8,6,6,.96)'); G.addColorStop(.45, 'rgba(14,11,11,.8)'); G.addColorStop(1, 'rgba(20,16,16,0)'); g.fillStyle = G; g.fillRect(-128, -128, 256, 256); for (let k = 0; k < 46; k++) { const a = R() * TAU, l = 66 + R() * R() * 58, e = .02 + R() * .07; g.fillStyle = `rgba(12,9,9,${.12 + R() * .26})`; g.beginPath(); g.moveTo(Math.cos(a - e) * 34, Math.sin(a - e) * 34); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + e) * 34, Math.sin(a + e) * 34); g.fill(); } });
    h(6, R => { for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(28,23,22,${.1 + R() * .3})`; g.lineWidth = 1 + R() * 7; const y = (R() - .5) * 90; g.beginPath(); g.moveTo(-122 + R() * 60, y); g.lineTo(122 - R() * 60, y + (R() - .5) * 14); g.stroke(); } });
    h(7, R => { g.fillStyle = 'rgba(88,5,6,.96)'; g.beginPath(); g.ellipse(0, 0, 62, 52, 0, 0, TAU); g.fill(); for (let k = 0; k < 9; k++) { const a = R() * TAU; g.beginPath(); g.arc(Math.cos(a) * 85, Math.sin(a) * 78, 6 + R() * 9, 0, TAU); g.fill(); } });
  });
}
class Leke {
  constructor(sahne, n) {
    this.n = n; this.i = 0; this.say = 0; const q = new T.PlaneGeometry(1, 1).rotateX(-PI / 2), g = new T.InstancedBufferGeometry(); g.index = q.index; for (const a of ['position', 'uv', 'normal']) g.setAttribute(a, q.attributes[a]); this.K = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('iK', this.K);
    const m = new T.MeshStandardMaterial({ map: tex(lekeAtlas()), transparent: true, depthWrite: false, roughness: .55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iK;varying float vA;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(uv*.98+.01+vec2(mod(iK.x,4.),1.-floor(iK.x/4.)))*vec2(.25,.5);vA=iK.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=vA;'); };
    this.mesh = new T.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 2; this.mesh.count = 0; sahne.add(this.mesh); this.buyu = []; this.O = new T.Object3D(); this.q = new T.Quaternion(); this.U = new T.Vector3(0, 1, 0); this.N = new T.Vector3();
  }
  koy(k, x, y, z, boy, a = 1, aci = rnd(TAU), n) { const i = this.i = (this.i + 1) % this.n, O = this.O; if (n) { this.N.set(n.nx, n.ny, n.nz); O.quaternion.setFromUnitVectors(this.U, this.N).multiply(this.q.setFromAxisAngle(this.U, aci)); O.position.set(x + n.nx * .012, y + n.ny * .012, z + n.nz * .012); } else { O.rotation.set(0, aci, 0); O.position.set(x, .012 + (i % 40) * .0004, z); } O.scale.set(boy, 1, boy); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); this.K.setXY(i, k, a); this.mesh.count = this.say = Math.max(this.say, i + 1); this.kir = true; for (let j = this.buyu.length; j--;) if (this.buyu[j].i === i) this.buyu.splice(j, 1); return i; }
  /** ölünün altında yavaşça büyüyen kan gölü */
  gol(x, z, r, sure = 7) { const a = rnd(TAU), i = this.koy(3, x, 0, z, .05, 1, a); this.buyu.push({ i, x, z, r, t: 0, sure, a, y: .012 + (i % 40) * .0004 }); }
  guncel(dt) { for (let j = this.buyu.length; j--;) { const b = this.buyu[j]; b.t += dt; const f = Math.min(1, b.t / b.sure), O = this.O; O.position.set(b.x, b.y, b.z); O.rotation.set(0, b.a, 0); const s = .1 + b.r * (1 - (1 - f) ** 2.4); O.scale.set(s, 1, s); O.updateMatrix(); this.mesh.setMatrixAt(b.i, O.matrix); this.kir = true; if (f >= 1) this.buyu.splice(j, 1); } if (this.kir) { this.kir = false; this.mesh.instanceMatrix.needsUpdate = true; this.K.needsUpdate = true; } }
  temizle() { this.buyu.length = 0; this.i = -1; this.say = this.mesh.count = 0; }
}
class Sacinti { // kovan, moloz, şarjör: basit fizikli küçük parçalar
  constructor(sahne, n, geo, mal, r, dus, renkli) { this.n = n; this.renkli = renkli; this.r = r; this.dus = dus; this.m = new T.InstancedMesh(geo, mal, n); this.m.frustumCulled = false; this.m.count = 0; this.m.castShadow = false; sahne.add(this.m); this.P = Array.from({ length: n }, () => ({ e: 0 })); this.i = -1; this.O = new T.Object3D(); if (renkli) { this.R = new T.Color(); this.m.setColorAt(0, this.R); } }
  /** renk [r, g, b], en: incelik (1 topak, .25 kıymık) */
  at(x, y, z, vx, vy, vz, b = 1, renk, en = 1) { const p = this.P[this.i = (this.i + 1) % this.n]; if (this.renkli) { const k = rnd(.8, 1.2); this.m.setColorAt(this.i, this.R.setRGB(...(renk || TOZ)).multiplyScalar(k)); this.m.instanceColor.needsUpdate = true; } Object.assign(p, { x, y, z, vx, vy, vz, b, en, e: 1, s: 0, a: rnd(TAU), c: rnd(TAU), va: rnd(-22, 22), vc: rnd(-16, 16) }); this.m.count = Math.max(this.m.count, this.i + 1); }
  guncel(dt) { let k = false; this.P.forEach((p, i) => { if (!p.e) return; k = true; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.c += p.vc * dt; if (p.y < this.r * p.b) { p.y = this.r * p.b; if (p.vy < -1.1) { if (!p.s++) this.dus?.(p); p.vy *= -.38; p.vx *= .55; p.vz *= .55; p.va *= .5; p.vc *= .5; } else { p.vy = 0; p.vx *= .8; p.vz *= .8; p.va *= .7; p.vc = 0; p.a = lerp(p.a, 0, .4); if (Math.abs(p.vx) + Math.abs(p.vz) < .05) p.e = 0; } } const O = this.O; O.position.set(p.x, p.y, p.z); O.rotation.set(p.a, p.c, 0); { const s = p.b * (W.fp.ac && !this.renkli ? .5 : 1); O.scale.set(s * p.en, s * p.en, s * (2 - p.en)); } O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); }); if (k) this.m.instanceMatrix.needsUpdate = true; }
  temizle() { for (const p of this.P) p.e = 0; this.m.count = 0; this.i = -1; }
}
const BEY = [1, 1, 1], ATES = [1, .72, .34], KOR = [1, .36, .08], DUM = [.55, .52, .54], KOYU = [.11, .1, .11], TOZ = [.62, .55, .5], KANR = [.42, .012, .012], KANK = [.2, .004, .006];
/** zemine ve engele göre kopan parçanın rengi: [toz, parça] */
const RENK = { beton: [[.66, .61, .55], [.33, .31, .28]], doseme: [[.60, .57, .53], [.19, .18, .165]], metal: [[.7, .7, .72], [.14, .14, .15]], tahta: [[.62, .47, .31], [.42, .26, .13]], cuval: [[.75, .62, .4], [.4, .32, .2]], cam: [[.8, .9, .95], [.8, .9, .95]], kar: [[.93, .95, 1], [.86, .9, .97]], buz: [[.85, .92, 1], [.8, .88, .96]], toprak: [[.42, .33, .24], [.12, .085, .055]], kum: [[.78, .62, .43], [.40, .29, .18]] };
/** yontulmamış taş: köşeleri oynatılmış çokyüzlü */
const tasGeo = () => { const g = new T.IcosahedronGeometry(.05, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .55 + .75 * nz(x * 34 + 9, y * 34 + z * 51 + 20); p.setXYZ(i, x * k * 1.25, y * k * .8, z * k); } g.computeVertexNormals(); return g; };
const icte = (x, z, [a, b, c, d]) => Math.abs(x - a) < c && Math.abs(z - b) < d;
/** basılan yerin cinsi; oyuğun, tozun ve kopan parçanın görünüşünü belirler */
export function zeminTur(x, z) { const H = W.harita; if (!H) return 'doseme'; if (H.B?.gol && icte(x, z, H.B.gol)) return 'buz'; if (H.icinde(x, z)) return 'doseme'; return H.zemTur ? H.zemTur : KAR.uKar.value > 0 ? 'kar' : H.toprak ? 'toprak' : 'doseme'; }
export class Efekt {
  constructor(sahne, dusuk) {
    this.s = sahne; const a = tex(atlas()); this.dusuk = dusuk; this.N = new Bulut(sahne, dusuk ? 260 : 460, a, false); this.I = new Bulut(sahne, dusuk ? 160 : 260, a, true); this.L = new Leke(sahne, dusuk ? 120 : 240); this.K = new Izler(sahne, dusuk); this.izli = []; this.tuten = [];
    this.kovan = new Sacinti(sahne, 70, esyaGeo('kovan'), metalMal, .012, p => ses.yer('kovan' + (Math.random() * 3 | 0), p.x, p.z, .22)); this.fisek = new Sacinti(sahne, 16, esyaGeo('fisek'), metalMal, .018, p => ses.yer('fisekKovan', p.x, p.z, .4)); this.sarjor = new Sacinti(sahne, 12, esyaGeo('sarjor'), metalMal, .03, p => ses.yer('metal2', p.x, p.z, .16));
    this.moloz = new Sacinti(sahne, dusuk ? 60 : 150, tasGeo(), new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), .03, null, 1);
    this.isik = [0, 1].map(() => { const l = new T.PointLight(0xffb464, 0, 12, 1.8); sahne.add(l); return l; }); this.sars = 0; this.izler = []; this.izM = new T.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    const kg = new T.BoxGeometry(.022, .022, 1).translate(0, 0, .5); for (let i = 0; i < 24; i++) { const m = new T.Mesh(kg, this.izM.clone()); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; sahne.add(m); this.izler.push({ m, t: 9 }); }
    this.halka = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.965, 1, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 6; sahne.add(m); return { m, t: 9 }; }); this.dip = new T.InstancedMesh(new T.PlaneGeometry(1.25, 1.25).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: tex(tuval(64, 64, g => { const G = g.createRadialGradient(32, 32, 2, 32, 32, 31); G.addColorStop(0, 'rgba(6,5,12,.72)'); G.addColorStop(.45, 'rgba(6,5,12,.38)'); G.addColorStop(1, 'rgba(6,5,12,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 40); this.dip.frustumCulled = false; this.dip.renderOrder = 3; this.dip.count = 0; sahne.add(this.dip); this.sis = []; this.R = new T.Vector3(); this.U = new T.Vector3(); this.ates = [];
  }
  /** karakterlerin ayağına yumuşak temas gölgesi */
  dipGolge(L) { let n = 0; const m = this.dip.instanceMatrix.array; for (const k of L) { if (n >= 40 || k.gorun === false) continue; const s = k.oldu ? 1.5 : k.kay > 0 ? 1.3 : k.egik ? 1.12 : .92, o = n * 16; m.fill(0, o, o + 16); m[o] = m[o + 5] = m[o + 10] = s; m[o + 12] = k.x; m[o + 13] = .014; m[o + 14] = k.z; m[o + 15] = 1; n++; } this.dip.count = n; this.dip.instanceMatrix.needsUpdate = true; }
  parla(x, y, z, g, renk = 0xffb464, sure = .06, uzk = 12) { const l = this.isik[0].userData.t > 0 && this.isik[0].userData.t < (this.isik[0].userData.s || 0) && this.isik[0].userData.g > g ? this.isik[1] : this.isik[0]; l.position.set(x, y, z); l.color.set(renk); l.distance = uzk; l.userData = { t: sure, s: sure, g }; }
  namlu(p, dx, dz, tip) {
    const sus = tip === 'susturuculu', b = { pompali: 1.7, keskin: 1.6, lmg: 1.2, tabanca: .75, makineli: .8, mikro: .7, altipatlar: 1.25, yari: 1.35, otopompa: 1.6, agirmak: 1.35, bombaatar: .8, ray: 1.7, percin: 1.1 }[tip] || 1, E = { ark: [[.62, .86, 1], [.35, .68, 1], [.10, .24, .5], 0x74bcff], ray: [[1, .72, .55], [1, .42, .2], [.5, .16, .06], 0xff6a34] }[tip] || [[1, .84, .55], ATES, [.5, .27, .1], 0xffa552]; // elektrikli silahın alevi mavi
    if (!sus) { this.I.at(p.x + dx * .12, p.y, p.z + dz * .12, dx, 0, dz, { o: .05, s0: .62 * b, s1: .42 * b, k: 4, c: E[0] }); this.I.at(p.x + dx * .3, p.y, p.z + dz * .3, dx * 4, 0, dz * 4, { o: .045, s0: .24 * b, k: 6, en: 4.2, c: E[1], yon: 1 }); this.I.at(p.x, p.y, p.z, 0, 0, 0, { o: .07, s0: 1.9 * b, k: 3, c: E[2], a: .7 }); this.parla(p.x + dx * .3, p.y + .2, p.z + dz * .3, 26 * b, E[3], .06, 9); for (let i = 0; i < 3; i++) this.I.at(p.x, p.y, p.z, dx * rnd(8, 16) + rnd(-3, 3), rnd(-1, 2), dz * rnd(8, 16) + rnd(-3, 3), { o: rnd(.08, .16), s0: .05, k: 6, en: 4, yon: 1, c: E[1], d: 4 }); }
    if (Math.random() < (sus ? .9 : .6)) this.N.at(p.x + dx * .2, p.y, p.z + dz * .2, dx * 1.6 + rnd(-.2, .2), .5, dz * 1.6 + rnd(-.2, .2), { o: rnd(.5, 1), s0: .12, s1: .62 * b, k: Math.random() * 3 | 0, c: [.75, .72, .7], a: .2, d: 3, vr: rnd(-1, 1) });
  }
  iz(a, bx, by, bz, renk = 0xffe2b0, kal = 1) { const i = this.izler.find(i => i.t > .1); if (!i) return; const m = i.m, l = Math.hypot(bx - a.x, by - a.y, bz - a.z); if (l < 1) return; i.t = 0; i.l = l; i.a = i.a ? i.a.copy(a) : a.clone(); m.lookAt; m.position.copy(a); m.lookAt(bx, by, bz); i.dx = (bx - a.x) / l; i.dy = (by - a.y) / l; i.dz = (bz - a.z) / l; m.material.color.set(renk); m.scale.set(kal, kal, 1); m.visible = true; }
  /** mermi bir yüzeye girdi. n: yüzeyin yönü ve engeli {nx, ny, nz, e}, guc: merminin ağırlığı (1 tüfek) */
  carp(x, y, z, n, tip, guc = 1) {
    let t = tip === 'metal' || tip === 'patlar' ? 'metal' : tip === 'tahta' || tip === 'cuval' || tip === 'cam' ? tip : 'beton'; if (n.ny > .9 && !n.e) t = zeminTur(x, z);
    if (tip !== 'yok' && tip !== 'cam') { const yer = (t === 'toprak' || t === 'kum') || t === 'kar'; this.K.duvar(t === 'doseme' ? 'beton' : t, x, y, z, (t === 'metal' ? .13 : t === 'tahta' ? .26 : t === 'cuval' ? .17 : yer ? .38 : .42) * guc * rnd(.8, 1.2), n, t === 'tahta' ? Math.atan2(-n.nx, -n.nz) : undefined); }
    this.vurus(x, y, z, n, t, guc);
  }
  /** iz bırakmadan vuruş: kıvılcım, toz, kopan parça ve ses. Hareketli gövdeler (robot, araç) için de bu çağrılır. t: metal, beton, doseme, tahta, cuval, cam, buz, kar, toprak */
  vurus(x, y, z, n, t = 'metal', guc = 1) {
    const o = W.oyuncu, uzak = o && uz(x, z, o.x, o.z) > 26, az = uzak ? .34 : (this.dusuk ? .55 : 1) * (guc < .8 ? .5 : 1), [toz, par] = RENK[t] || RENK.beton, { nx, ny, nz: nZ } = n, N = this.N, I = this.I, kat = (k, f) => { k = k * az; k = (k | 0) + (Math.random() < k % 1); for (let i = 0; i < k; i++) f(i); };
    if (t === 'metal') {
      I.at(x + nx * .03, y + ny * .03, z + nZ * .03, 0, 0, 0, { o: .06, s0: .5 * guc, s1: .2, k: 13, c: [1, .86, .6] }); I.at(x + nx * .02, y + ny * .02, z + nZ * .02, 0, 0, 0, { o: .5, s0: .1 * guc, s1: .05, k: 3, c: [1, .5, .15], c1: KOR, a: .9 });
      kat(11, () => { const h = rnd(2, 9); I.at(x, y, z, nx * h + rnd(-3.4, 3.4), ny * h + rnd(-.5, 4.5), nZ * h + rnd(-3.4, 3.4), { o: rnd(.14, .5), s0: rnd(.022, .042), k: 6, en: rnd(3, 7), yon: 1, c: [1, .88, .6], c1: KOR, g: 13, d: 1 }); }); kat(1.4, () => N.at(x, y, z, nx * .8, ny + .4, nZ * .8, { o: rnd(.3, .6), s0: .06, s1: .34, k: Math.random() * 3 | 0, c: [.6, .6, .62], a: .3, d: 3 }));
    } else {
      const yumusak = t === 'kar' || (t === 'toprak' || t === 'kum') || t === 'cuval', b = guc * (yumusak ? 1.15 : 1);
      // yüzeyden dik fışkıran huzme, ardından yerinde asılı kalan toz
      kat(3.4, i => { const h = rnd(1.6, 4.6) * b; N.at(x + nx * .04, y + ny * .04, z + nZ * .04, nx * h + rnd(-.6, .6), ny * h + rnd(0, .9), nZ * h + rnd(-.6, .6), { o: rnd(.25, .6), s0: .07, s1: rnd(.28, .55) * b, k: 14, c: toz, a: .85, d: 5.5, vr: rnd(-2, 2) }); }); kat(1.3, () => N.at(x + nx * .1, y + ny * .1, z + nZ * .1, nx * .5, ny * .4 + .1, nZ * .5, { o: rnd(.8, 1.6), s0: .16, s1: .75 * b, k: 14, c: toz, a: .34, d: 1.8, vr: rnd(-.6, .6) }));
      if (yumusak && ny > .5) kat(1.6, () => N.at(x, y + .1, z, rnd(-.3, .3), rnd(1.6, 2.8), rnd(-.3, .3), { o: rnd(.3, .5), s0: .16, s1: .62 * b, k: 12, c: toz, a: .95, d: 2, g: 7, r: rnd(-.35, .35) }));
      if (t === 'beton' || t === 'doseme' || t === 'buz') { I.at(x + nx * .02, y + ny * .02, z + nZ * .02, 0, 0, 0, { o: .045, s0: .2 * guc, k: 13, c: ATES }); kat(3, () => I.at(x, y, z, nx * rnd(2, 7) + rnd(-3, 3), ny * 3 + rnd(0, 4), nZ * rnd(2, 7) + rnd(-3, 3), { o: rnd(.1, .26), s0: .028, k: 6, en: 4, yon: 1, c: ATES, g: 12 })); }
      if (t !== 'cam') kat(t === 'cuval' ? 0 : t === 'tahta' ? 5 : 4, () => this.moloz.at(x + nx * .04, y + ny * .04, z + nZ * .04, nx * rnd(.8, 3.6) + rnd(-1, 1), ny * rnd(1, 3) + rnd(.3, 2.4), nZ * rnd(.8, 3.6) + rnd(-1, 1), (t === 'tahta' ? rnd(.35, .8) : rnd(.18, .62)) * Math.min(1.3, guc), par, t === 'tahta' ? .22 : 1));
      if (t === 'cuval') kat(7, () => N.at(x + nx * .05, y, z + nZ * .05, nx * rnd(.3, .8), rnd(-.2, .3), nZ * rnd(.3, .8), { o: rnd(.4, .8), s0: rnd(.03, .06), k: 3, c: par, g: 7, tut: .8 })); // delikten akan kum
    }
    const ad = t === 'cuval' || t === 'kar' || (t === 'toprak' || t === 'kum') ? 'dusus' : t === 'doseme' || t === 'buz' ? 'beton' : t; ses.yer(ad + (Math.random() * (t === 'cam' ? 2 : 3) | 0), x, z, t === 'metal' ? .5 : .4);
  }
  /** mermi ete girince: sis, damla, arkaya sıçrama */
  kan(x, y, z, dx, dz, g = 1, fizik) {
    if (!kayit.ayar.kan) { for (let i = 0; i < 4; i++) this.N.at(x, y, z, dx * 2 + rnd(-1, 1), rnd(0, 1.5), dz * 2 + rnd(-1, 1), { o: .4, s0: .1, s1: .4, k: 7, c: TOZ, a: .8, d: 5 }); return; }
    this.N.at(x, y, z, dx * 1.5, .3, dz * 1.5, { o: .3, s0: .22 * g, s1: .85 * g, k: 5, c: KANR, a: .95, d: 4 }); this.N.at(x, y, z, dx * 2.6, .4, dz * 2.6, { o: .5, s0: .16, s1: .9 * g, k: 7, c: KANR, a: .6, d: 4 }); this.N.at(x, y, z, -dx * 1.2, .5, -dz * 1.2, { o: .26, s0: .1, s1: .42 * g, k: 5, c: KANR, a: .9, d: 5 });
    const yere = (X, Z, p) => this.L.koy(7, X, 0, Z, rnd(.05, .17), .95); for (let i = 0; i < (this.dusuk ? 5 : 11) * g; i++) { const h = rnd(1.5, 6.5) * (i % 4 ? 1 : -.4), s = rnd(-.45, .45); this.N.at(x, y, z, dx * h + dz * s * h * .6, rnd(.2, 3), dz * h - dx * s * h * .6, { o: 1.5, s0: rnd(.03, .075), k: 3, en: rnd(1, 2), yon: 1, c: KANK, a: 1, g: 11, tut: .9, dus: yere }); }
    const m = rnd(.7, 1.9), d = fizik?.isin(x, y, z, dx, 0, dz, 3); if (d) this.L.koy(Math.random() * 2 | 0, x + dx * d.t, y - rnd(.1), z + dz * d.t, rnd(.7, 1.25) * g, .95, undefined, d); if (!d || d.t > m) this.L.koy(Math.random() * 2 | 0, x + dx * m, 0, z + dz * m, rnd(.8, 1.5) * g, .92, Math.atan2(-dz, dx));
  }
  adimTozu(x, z, dx, dz) { this.N.at(x, .06, z, -dx * .4 + rnd(-.2, .2), .35, -dz * .4 + rnd(-.2, .2), { o: rnd(.4, .8), s0: .1, s1: .42, k: 7, c: TOZ, a: .4, d: 2 }); }
  /** yerde kayma: çakıl tozu, sürtünme izi, kıvılcım */
  kayma(x, z, dx, dz, h) {
    for (let i = 0; i < 2; i++) this.N.at(x - dx * .35 + rnd(-.18, .18), .07, z - dz * .35 + rnd(-.18, .18), -dx * rnd(.2, 1) + dz * rnd(-.8, .8), rnd(.3, .9), -dz * rnd(.2, 1) - dx * rnd(-.8, .8), { o: rnd(.5, 1.1), s0: .14, s1: rnd(.55, .95), k: Math.random() < .5 ? 7 : Math.random() * 3 | 0, c: TOZ, a: .5 * h, d: 2.4, vr: rnd(-1, 1) });
    if (Math.random() < .55) this.moloz.at(x, .05, z, dx * rnd(1, 4) + rnd(-1.6, 1.6), rnd(.6, 2), dz * rnd(1, 4) + rnd(-1.6, 1.6), rnd(.12, .3)); if (Math.random() < .3 * h) this.I.at(x + dz * .2, .04, z - dx * .2, -dx * 2 + rnd(-1, 1), rnd(.5, 2), -dz * 2 + rnd(-1, 1), { o: .2, s0: .03, k: 6, en: 4, yon: 1, c: ATES, g: 9 });
  }
  kayIzi(x, z, dx, dz) { this.L.koy(6, x, 0, z, 1.0, .5, Math.atan2(-dz, dx)); }
  /** bombanın yere ve çevredeki duvarlara verdiği zarar: oyuk, sökülen sıva, is */
  yaraAc(x, z, g, y, F) {
    const H = W.harita, tur = zeminTur(x, z), delik = H.B?.cukur && icte(x, z, H.B.cukur); // köprü altı gibi zemini olmayan yer
    if (y < .95 && !delik && !F.dolu(x, z, .05)) { this.L.koy(5, x, 0, z, 4.6 * g, tur === 'kar' ? .6 : .85); this.K.oyuk(tur === 'buz' ? 'kar' : tur, x, z, 2.9 * Math.min(1.3, g) * rnd(.93, 1.07)); }
    const h = Math.max(.55, Math.min(2, y + .25)), L = new Map, m = 2.5 * g; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, R = F.isin(x, h, z, Math.sin(a), 0, Math.cos(a), m, undefined, 1); if (!R || R.e.varil || R.t < .02) continue; const k = R.e.x + '|' + R.e.z + '|' + R.nx.toFixed(1) + R.nz.toFixed(1), e = L.get(k); if (!e || e.R.t > R.t) L.set(k, { R, x: x + Math.sin(a) * R.t, z: z + Math.cos(a) * R.t }); }
    for (const { R, x: X, z: Z } of [...L.values()].sort((a, b) => a.R.t - b.R.t).slice(0, 3)) { const f = 1 - R.t / m, b = (.55 + 1.15 * f) * g, t = R.e.tip; { const [p, q, r, s] = this.K.sigdir(R, X, h, Z, b * 2.1); if (s > .5) this.L.koy(5, p, q, r, s, .4 + .45 * f, undefined, R); } if (t === 'beton') this.K.duvar('siva', X, h, Z, b, R); else if (t === 'tahta') this.K.duvar('tahta', X, h, Z, b * .7, R, Math.atan2(-R.nx, -R.nz)); }
    return tur;
  }
  /** bombanın bütün etkisi. F verilirse (gerçek bomba) yerde oyuk açar, yakındaki duvarı söker */
  patlama(x, z, g = 1, y = .4, F) {
    const tur = F ? this.yaraAc(x, z, g, y, F) : zeminTur(x, z), [toz, par] = RENK[tur], n = this.dusuk ? .55 : 1, N = this.N, I = this.I, yerde = y < .95, kat = (k, f) => { for (let i = 0; i < k * n; i++) f(rnd(TAU), i); }; if (!F) this.L.koy(5, x, 0, z, 4.4 * g, .95);
    const v = Math.random() * 2 | 0; ses.yer('patlama' + v, x, z, 1.5, { yakin: 7, uzak: 75 }); ses.yer('patlama' + (1 - v), x, z, .8, { yakin: 8, uzak: 90, hiz: .58, yan: .4 }); // altta kalın gümbürtü
    if (F) for (let i = 0; i < 5; i++) W.sonra(rnd(.55, 1.5), () => ses.yer((yerde && (tur === 'kar' || (tur === 'toprak' || tur === 'kum')) ? 'dusus' : 'beton') + (Math.random() * 3 | 0), x + rnd(-3, 3), z + rnd(-3, 3), rnd(.12, .26), { hiz: rnd(.75, 1.15) })); // yağan parçalar
    this.parla(x, 1.6, z, 460 * g, 0xffa04a, .5, 26);
    I.at(x, y + .5, z, 0, 0, 0, { o: .09, s0: 5.5 * g, s1: 8 * g, k: 13, c: [1, .93, .78] }); I.at(x, y + .5, z, 0, 0, 0, { o: .3, s0: 3 * g, s1: 7.5 * g, k: 3, c: [1, .62, .3], c1: [.5, .12, .02], a: .8 });
    // ateş topu: önce sarı beyaz, sönerken kızıl ve is
    kat(13, (a, i) => { const h = rnd(.8, 5.2) * g; N.at(x + Math.cos(a) * .25, y + rnd(.6), z + Math.sin(a) * .25, Math.cos(a) * h, rnd(.8, 5) * g, Math.sin(a) * h, { o: rnd(.32, .75), s0: .7 * g, s1: rnd(1.9, 3) * g, k: 8 + i % 2, c: [4.2, 2.1, .62], c1: [.5, .09, .03], a: 1, d: 4, vr: rnd(-2.4, 2.4), us: .4, tut: .45 }); });
    // yükselen koyu duman
    kat(13, (a, i) => { const h = rnd(.3, 2.3) * g; N.at(x + Math.cos(a) * h * .4, y + rnd(1), z + Math.sin(a) * h * .4, Math.cos(a) * h, rnd(.8, 2.5), Math.sin(a) * h, { o: rnd(1.7, 4), s0: .9 * g, s1: rnd(2.5, 4) * g, k: 10 + i % 2, c: [.36, .24, .17], c1: [.30, .28, .28], a: .82, d: 1.5, gir: .45, vr: rnd(-.45, .45) }); });
    // yerden fışkıran toprak ya da beton tozu
    if (yerde) kat(6, a => { const h = rnd(.2, 2) * g; N.at(x + Math.cos(a) * .3, .7 * g, z + Math.sin(a) * .3, Math.cos(a) * h, rnd(4, 8) * g, Math.sin(a) * h, { o: rnd(.6, 1.05), s0: .9 * g, s1: rnd(2.4, 3.6) * g, k: 12, c: toz.map(k => k * .8), a: .95, d: 1.6, g: 9, r: rnd(-.5, .5), us: .6 }); });
    // yeri süpüren toz halkası
    kat(13, a => { const h = rnd(6, 12) * g; N.at(x, .2, z, Math.cos(a) * h, rnd(.2, .8), Math.sin(a) * h, { o: rnd(.7, 1.6), s0: .35, s1: rnd(1.1, 1.9) * g, k: 14, c: toz, a: .72, d: 3.7, vr: rnd(-1, 1) }); });
    kat(30, a => { const h = rnd(6, 19) * g; I.at(x, y + .2, z, Math.cos(a) * h, rnd(2, 12), Math.sin(a) * h, { o: rnd(.25, .85), s0: rnd(.04, .09), k: 6, en: rnd(5, 11), yon: 1, c: [1, .88, .62], c1: KOR, g: 13, d: 1 }); }); kat(9, a => { const h = rnd(.4, 2.4); I.at(x + Math.cos(a) * h * .5, y + rnd(.4, 1.6), z + Math.sin(a) * h * .5, Math.cos(a) * h, rnd(.8, 2.4), Math.sin(a) * h, { o: rnd(1, 2.4), s0: rnd(.03, .06), k: 3, c: [1, .5, .14], c1: KOR, d: .9, g: .5 }); }); // havada süzülen korlar
    kat(26, a => { const h = rnd(2, 9) * g; this.moloz.at(x, y, z, Math.cos(a) * h, rnd(2, 8.5), Math.sin(a) * h, rnd(.45, 1) ** 3 * 2.8 * g, par); }); kat(5, a => { const h = rnd(4, 9) * g; this.izli.push({ x, y: y + .2, z, vx: Math.cos(a) * h, vy: rnd(5, 9), vz: Math.sin(a) * h, k: 0, t: 0 }); }); // arkasında duman bırakan parçalar
    if (F && yerde) { this.tuten.push({ x, z, g, t: 6, k: .8 }); if (this.tuten.length > 5) this.tuten.shift(); }
    const h = this.halka.find(h => h.t > .4) || this.halka[0]; h.t = 0; h.g = g; h.m.position.set(x, .12, z); h.m.visible = true;
  }
  sisBas(x, z, fizik) { const s = { x, z, r: .3, t: 0, sure: 15, say: 0 }; this.sis.push(s); fizik.sis.push(s); s.f = fizik; ses.yer('sis', x, z, .8); return s; }
  yan(x, y, z, sure = 6, g = 1) { this.ates.push({ x, y, z, t: sure, g, k: 0 }); }
  guncel(dt, kam) {
    kam.matrixWorld.extractBasis(this.R, this.U, new T.Vector3); for (const l of this.isik) { const u = l.userData; if (u.t > 0) { u.t -= dt; l.intensity = u.g * Math.max(0, u.t / u.s); } else l.intensity = 0; }
    for (const i of this.izler) { if (i.t > .5) continue; i.t += dt; const v = 230, b = i.t * v, k = Math.max(0, b - 9); if (k >= i.l || i.t > .3) { i.m.visible = false; i.t = 9; continue; } const e = Math.min(b, i.l); i.m.position.set(i.a.x + i.dx * k, i.a.y + i.dy * k, i.a.z + i.dz * k); i.m.scale.z = Math.max(.1, e - k); i.m.material.opacity = .85; }
    for (const h of this.halka) { if (h.t > .5) continue; h.t += dt; const f = h.t / .42; if (f >= 1) { h.m.visible = false; h.t = 9; continue; } const r = 1 + 7.5 * h.g * (1 - (1 - f) ** 2); h.m.scale.set(r, 1, r); h.m.material.opacity = .4 * (1 - f); }
    for (let i = this.sis.length; i--;) { const s = this.sis[i]; s.t += dt; s.r = s.t < 3 ? lerp(.3, 4.1, 1 - (1 - s.t / 3) ** 2) : s.t > s.sure ? Math.max(0, s.r - dt * 1.4) : s.r; s.say -= dt; if (s.t < s.sure && s.say <= 0) { s.say = s.t < 3 ? .045 : .13; const a = rnd(TAU), r = Math.sqrt(rnd()) * s.r * .92; this.N.at(s.x + Math.cos(a) * r, rnd(.25, 1.5), s.z + Math.sin(a) * r, Math.cos(a) * rnd(.1, .5), rnd(0, .16), Math.sin(a) * rnd(.1, .5), { o: rnd(3.2, 4.8), s0: s.t < 3 ? 1 : 1.6, s1: rnd(2.5, 3.5), k: Math.random() * 3 | 0, c: [1.05, .95, .9], a: .93, d: .6, gir: .4, vr: rnd(-.16, .16), tut: .62 }); } if (s.r <= 0) { this.sis.splice(i, 1); const j = s.f.sis.indexOf(s); if (j >= 0) s.f.sis.splice(j, 1); } }
    for (let i = this.ates.length; i--;) { const a = this.ates[i]; a.t -= dt; a.k -= dt; if (a.k <= 0) { a.k = .06; this.N.at(a.x + rnd(-.25, .25) * a.g, a.y, a.z + rnd(-.25, .25) * a.g, rnd(-.2, .2), rnd(1, 2.2), rnd(-.2, .2), { o: rnd(.3, .6), s0: .5 * a.g, s1: .15, k: Math.random() * 3 | 0, c: [2.8, 1.2, .3], c1: [.8, .1, .02], a: .9 }); if (Math.random() < .4) this.N.at(a.x, a.y + .8, a.z, rnd(-.2, .2), 1.4, rnd(-.2, .2), { o: 2.4, s0: .4, s1: 1.8, k: Math.random() * 3 | 0, c: KOYU, a: .5, gir: .3 }); } if (a.t <= 0) this.ates.splice(i, 1); }
    for (let i = this.izli.length; i--;) { const p = this.izli[i]; p.t += dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .05 || p.t > 2) { this.izli.splice(i, 1); continue; } p.k -= dt; if (p.k <= 0) { p.k = this.dusuk ? .075 : .04; this.N.at(p.x, p.y, p.z, rnd(-.2, .2), .3, rnd(-.2, .2), { o: rnd(.5, .9), s0: .16, s1: .55, k: 10 + (Math.random() * 2 | 0), c: p.t < .25 ? [1.6, .7, .25] : [.3, .27, .26], c1: [.34, .32, .32], a: .6, d: 1 }); } }
    for (let i = this.tuten.length; i--;) { const p = this.tuten[i]; p.t -= dt; p.k -= dt; if (p.k <= 0) { p.k = this.dusuk ? .7 : .34; this.N.at(p.x + rnd(-.4, .4), .15, p.z + rnd(-.4, .4), rnd(-.1, .1), rnd(.5, .9), rnd(-.1, .1), { o: rnd(1.6, 2.8), s0: .3, s1: 1.5 * p.g, k: 10 + (Math.random() * 2 | 0), c: [.32, .3, .3], a: .3 * Math.min(1, p.t / 3), d: .3, gir: .4, vr: rnd(-.4, .4) }); } if (p.t <= 0) this.tuten.splice(i, 1); }
    this.K.guncel(dt); this.N.guncel(dt, this.R, this.U); this.I.guncel(dt, this.R, this.U); this.L.guncel(dt); this.kovan.guncel(dt); this.fisek.guncel(dt); this.sarjor.guncel(dt); this.moloz.guncel(dt);
  }
  temizle() { this.N.temizle(); this.I.temizle(); this.L.temizle(); this.K.temizle(); this.izli.length = this.tuten.length = 0; for (const k of ['kovan', 'fisek', 'sarjor', 'moloz']) this[k].temizle(); this.sis.length = 0; this.ates.length = 0; for (const i of this.izler) { i.t = 9; i.m.visible = false; } }
}
