// Araç camları: saydam, mermide ve çarpmada çatlar, yeterince hasar alınca dökülür. Çerçeve modelin kendisindedir (uretim/savas/savas.py sCip, uretim/zombi/orman.py aKaporta)
import * as T from 'three';
import { W } from './dunya.js';
import { clamp, rnd } from './cekirdek.js';
import { ses } from './ses.js';

const t = y => .86 - .06 - (y - 1.3) * .2, yan = (s, a, b, c, d) => [[1.31, a], [1.31, b], [1.8, c], [1.8, d]].map(([y, z]) => [s * t(y), y, z]);
/** her cam dört köşe: alt, alt, üst, üst (araca göre x, y, z). İlki ön cam */
const CAM = {
  cip: [[[-.71, 1.248, .825], [.71, 1.248, .825], [.71, 1.772, .695], [-.71, 1.772, .695]]],
  araba: [[[-t(1.31), 1.31, .97], [t(1.31), 1.31, .97], [t(1.82), 1.82, .47], [-t(1.82), 1.82, .47]], [[-t(1.31), 1.31, -.64], [t(1.31), 1.31, -.64], [t(1.82), 1.82, -.69], [-t(1.82), 1.82, -.69]], yan(-1, .86, -.1, -.1, .42), yan(1, .86, -.1, -.1, .42), yan(-1, -.16, -.57, -.6, -.16), yan(1, -.16, -.57, -.6, -.16)]
};
const COK = 6, DAY = 3; // en çok iz, bir camın dayandığı mermi
const G = {}, L = [], m = new T.Matrix4(), p = new T.Vector3(), q = new T.Vector3(), I = new T.Ray(), a = new T.Vector3(), b = new T.Vector3();
function geo(tur) {
  if (G[tur]) return G[tur]; const P = [], N = [], K = [], E = [], D = [], g = new T.BufferGeometry();
  CAM[tur].forEach((c, i) => { const V = c.map(v => new T.Vector3(...v)), e1 = V[1].clone().sub(V[0]), w = e1.length(), n = e1.clone().cross(V[3].clone().sub(V[0])).normalize(), e2 = n.clone().cross(e1.normalize()), h = V[3].clone().sub(V[0]).dot(e2); V.forEach((v, k) => { const d = v.clone().sub(V[0]); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); K.push(d.dot(e1), d.dot(e2), i); E.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0, w, h); }); D.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); c.e = { V, O: V[0], e1, e2, n }; });
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 3)); g.setAttribute('aE', new T.Float32BufferAttribute(E, 4)); g.setIndex(D); return G[tur] = g;
}
/** iz: (u, v, cam no, güç). kirik: camın döküldüğü; çerçevede yalnız sivri parçalar kalır */
function malzeme(u) {
  const M = new T.MeshStandardMaterial({ color: 0xbfd6dc, transparent: true, opacity: 1, depthWrite: false, side: T.DoubleSide, roughness: .1, metalness: 0, envMapIntensity: 1.3 });
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aK;attribute vec4 aE;varying vec3 vK;varying vec4 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aK;vE=aE;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vK;varying vec4 vE;uniform vec4 uIz[${COK}];uniform float uKirik[6];
float ch(float x){return fract(sin(x*127.1)*4375.5);}
float cn(float x){float i=floor(x);return mix(ch(i),ch(i+1.),fract(x));}`).replace('#include <color_fragment>', `#include <color_fragment>
{int no=int(vK.z+.5);vec2 kn=min(vE.xy,1.-vE.xy)*vE.zw;float ke=min(kn.x,kn.y),cz=0.,px=fwidth(vK.x)+fwidth(vK.y)+.0008;
for(int i=0;i<6;i++)if(i==no&&uKirik[i]>.5){vec2 o=vK.xy-vE.zw*.5;float a=atan(o.y,o.x)*9.;float dis=.014+.17*abs(fract(a+cn(a*.7))-.5)*2.*ch(floor(a+cn(a*.7))+vK.z*7.);if(ke>dis)discard;cz=.16+.5*smoothstep(px*3.+.004,0.,dis-ke);}
for(int i=0;i<${COK};i++){vec4 z=uIz[i];if(z.w<=0.||abs(z.z-vK.z)>.5)continue;vec2 o=vK.xy-z.xy;float d=length(o),R=.16+.22*z.w;if(d>R)continue;float s=float(i)*3.7+z.x*9.,n=13.,a=(atan(o.y,o.x)/6.28318+.5)*n+(cn(d*13.+s)-.5)*.38,k=floor(a),f=abs(fract(a)-.5);
float son=R*(.45+.55*ch(mod(k,n)+s)),g=(.5-f)*6.28318/n*d,ce=(1.-smoothstep(px*.25,px*.7+.0006,g))*step(d,son);
float r=d*cos((fract(a)-.5)*6.28318/n),hk=0.;for(int j=1;j<4;j++){float y=(.028+.05*float(j)*(.8+.5*ch(s+float(j))))*(.6+.5*z.w);hk=max(hk,(1.-smoothstep(px*.25,px*.65+.0005,abs(r-y)))*step(.38,ch(mod(k,n)*3.+float(j)+s))*step(d,son));}
cz=max(cz,max(ce,hk)*.8*(1.-smoothstep(R*.55,R,d)*.6));cz=max(cz,.9*(1.-smoothstep(.012,.030,d)));cz=max(cz,.22*(1.-smoothstep(.0,.10,d)));if(d<.008)discard;}
float ka=1.-smoothstep(.0,.05,ke),bk=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
diffuseColor.rgb=mix(diffuseColor.rgb*.55,vec3(.90,.96,.98),cz);diffuseColor.a=clamp(.07+.07*ka+.30*pow(bk,3.)+cz*.85,0.,.95);}`);
  }; M.customProgramCacheKey = () => 'araccam'; return M;
}
export class AracCam {
  /** ana: aracın gövde grubu */
  constructor(tur, ana) {
    this.C = CAM[tur]; const g = geo(tur), u = this.u = { uIz: { value: Array.from({ length: COK }, () => new T.Vector4(0, 0, 0, 0)) }, uKirik: { value: [0, 0, 0, 0, 0, 0] } }; this.i = 0; this.guc = this.C.map(() => 0);
    const o = this.m = new T.Mesh(g, malzeme(u)); o.renderOrder = 4; o.name = 'cam'; ana.add(o); L.push(this);
  }
  get sahnede() { let o = this.m; while (o.parent) o = o.parent; return o === W.sahne; }
  sil() { this.m.removeFromParent(); this.m.material.dispose(); const i = L.indexOf(this); if (i >= 0) L.splice(i, 1); }
  /** cama iz bırakır; güç birikince cam dökülür. yon: [x, z] kırığın saçılacağı taraf */
  vur(no, u, v, guc, yon) {
    if (this.u.uKirik.value[no]) return; this.guc[no] += guc; if (this.guc[no] >= DAY) { this.kir(no, yon); return; }
    this.u.uIz.value[this.i].set(u, v, no, clamp(guc, .5, 1.6)); this.i = (this.i + 1) % COK; const e = this.C[no].e; p.copy(e.O).addScaledVector(e.e1, u).addScaledVector(e.e2, v); this.m.updateWorldMatrix(true, false); p.applyMatrix4(this.m.matrixWorld); ses.yer('cam0', p.x, p.z, .45, { hiz: 1.35 }); this.sac(p, 3, yon, .03);
  }
  kir(no, yon, sessiz) {
    if (this.u.uKirik.value[no]) return; this.u.uKirik.value[no] = 1; for (const z of this.u.uIz.value) if (z.w && z.z === no) z.w = 0; const { V } = this.C[no].e, n = W.efekt.dusuk ? 10 : 24; this.m.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { const s = rnd(), k = rnd(); p.lerpVectors(a.lerpVectors(V[0], V[1], s), b.lerpVectors(V[3], V[2], s), k).applyMatrix4(this.m.matrixWorld); this.sac(p, 1, yon, rnd(.02, .045)); } if (!sessiz) ses.yer('cam1', p.x, p.z, .55);
  }
  sac(p, n, [x, z] = [0, 0], b) { for (let i = 0; i < n; i++) { const h = rnd(.4, 2.6); W.efekt.I.at(p.x, p.y, p.z, x * h + rnd(-.8, .8), rnd(0, 1.6), z * h + rnd(-.8, .8), { o: rnd(.3, .6), s0: b, k: 6, en: 1.6, yon: 1, c: [.5, .62, .68], a: .8, g: 10 }); } }
  /** çarpma: ön cam çatlar, sert çarpmada dökülür */
  darbe(guc, no = 0) { const E = this.C[no].e, w = E.V[1].distanceTo(E.V[0]), h = E.V[3].clone().sub(E.V[0]).dot(E.e2); this.vur(no, w * rnd(.15, .85), h * rnd(.2, .8), guc); }
  hepsi() { this.C.forEach((_, i) => this.kir(i, undefined, i)); }
}
const say = () => { for (let i = L.length; i--;) if (!L[i].sahnede) L[i].sil(); return L.length; };
/** mermi yolu: geçtiği camlar çatlar. Araçtaki arkadaş kendi camını kırmaz */
export function aracCamMermi(o, X, Y, Z, son) {
  if (!L.length || !say()) return; for (const c of [...L]) {
    const e = c.m.matrixWorld.elements, dx = e[12] - o.x, dz = e[14] - o.z, s = clamp(dx * X + dz * Z, 0, son); if (Math.hypot(dx - X * s, dz - Z * s) > 1.6 || o.kim?.arac && o.kim.arac.cam === c) continue;
    m.copy(c.m.matrixWorld).invert(); I.origin.set(o.x, o.y, o.z).applyMatrix4(m); I.direction.set(X, Y, Z).transformDirection(m); c.C.forEach((k, i) => { const { V, O, e1, e2 } = k.e, r = I.intersectTriangle(V[0], V[1], V[2], false, q) || I.intersectTriangle(V[0], V[2], V[3], false, q); if (!r || q.distanceTo(I.origin) > son) return; q.sub(O); c.vur(i, q.dot(e1), q.dot(e2), o.h > 60 ? DAY : o.h > 28 ? 1.5 : 1, [X, Z]); });
  }
}
/** patlama: yakındaki araç camları dökülür, uzaktakiler çatlar */
export function aracCamPatla(x, z, r) { if (!L.length || !say()) return; for (const c of [...L]) { const e = c.m.matrixWorld.elements, d = Math.hypot(e[12] - x, e[14] - z); if (d < r * .7) c.hepsi(); else if (d < r * 1.3) c.darbe(1.2); } }
