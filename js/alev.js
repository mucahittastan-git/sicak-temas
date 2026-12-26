// Yanan zemin: kundakçının şişesi kırılınca açılan ateş alanı. Herkesi yakar, birkaç saniyede söner.
import * as T from 'three';
import { W } from './dunya.js';
import { TAU, rnd, uz } from './cekirdek.js';
import { ses } from './ses.js';
const ATES = [3, 1.35, .34], SON = [.8, .1, .02], IS = [.14, .125, .13];
export const ALEV_R = 2.1;
W.alev = [];
const DIL = 13, EN = 4; let ag, t0 = 0;
/** alev dilleri ve yanan zemin: tek çizimde, dokusuz */
export function alevKur(sahne) {
  const q = new T.PlaneGeometry(1, 1).translate(0, .5, 0), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const [n, k] of [['iP', 4], ['iG', 2]]) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(EN * (DIL + 1) * k), k).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 } },
    vertexShader: `attribute vec4 iP;attribute vec2 iG;varying vec2 u;varying vec3 v;void main(){u=uv;v=vec3(iP.w,iG);vec3 c=vec3(iP.x,.03,iP.y),r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),k=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.5));vec3 p=iG.y<.5?c+r*position.x*iP.z*.8+k*position.y*iP.z*1.55:c+vec3(position.x,0.,.5-position.y)*iP.z;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float t;varying vec2 u;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float f,s=v.x*17.;if(v.z<.5){float y=u.y,x=u.x+(n(vec2(u.x*2.+s,y*2.2-t*2.1))-.5)*1.1*y;float w=.46*pow(1.-y,.65)*smoothstep(-.12,.16,y);f=(1.-smoothstep(.15,1.,abs(x-.5)/(w+.001)))*(.3+1.25*n(vec2(u.x*5.+s,y*3.8-t*3.)))-y*.42;}
else{vec2 p=u-.5;float r=length(p)*2.+(n(p*7.+s)-.5)*.55;f=(1.-smoothstep(.62,.95,r))*(.18+.62*n(p*9.+vec2(s,-t*1.3))*n(p*4.-vec2(t*.7,s))*1.9);}
float a=smoothstep(.07,.36,f)*v.y;if(a<.01)discard;vec3 c=mix(vec3(.62,.07,.008),vec3(1.5,.46,.05),smoothstep(.16,.72,f));c=mix(c,vec3(2.,1.2,.4),smoothstep(.72,1.25,f));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a*.72);}` });
  ag = new T.Mesh(g, m); ag.frustumCulled = false; ag.renderOrder = 7; ag.visible = false; sahne.add(ag);
}
function ciz(dt) {
  const L = W.alev, g = ag.geometry, P = g.attributes.iP, G = g.attributes.iG; let n = 0; ag.visible = L.length > 0; g.instanceCount = 0; if (!L.length) return; ag.material.uniforms.t.value = t0 = (t0 + dt) % 600;
  for (const a of L.slice(-EN)) { const k = Math.min(1, a.t * 3.5, (a.sure - a.t) * 1.1); P.setXYZW(n, a.x, a.z, a.r * 2.3, a.dil[0][2]); G.setXY(n++, k, 1); for (const [x, z, s, b] of a.dil) { P.setXYZW(n, a.x + x, a.z + z, b * (.45 + .55 * k), s); G.setXY(n++, k, 0); } }
  g.instanceCount = n; P.needsUpdate = G.needsUpdate = true;
}
/** yer: şişenin kırıldığı nokta; kim: atan */
export function alevKoy(x, z, kim, r = ALEV_R, sure = 5) {
  const E = W.efekt; W.alev.push({ x, z, r, t: 0, sure, kim, is: 0, vur: .25, se: 0, dil: Array.from({ length: DIL }, (_, i) => { const u = i * 2.4 + rnd(.5), q = Math.sqrt((i + .4) / DIL) * r * .88; return [Math.cos(u) * q, Math.sin(u) * q, Math.random(), rnd(.85, 1.35) * (1.15 - q / r * .4) * r / ALEV_R]; }) }); E.L.koy(5, x, 0, z, r * 1.9, .8);
  ses.yer('sise' + (Math.random() * 2 | 0), x, z, .8, { yakin: 6 }); ses.yer('alevAl', x, z, .9, { yakin: 7 }); E.parla(x, 1.2, z, 160, 0xff8a34, .35, 14);
  for (let i = 0; i < (E.dusuk ? 8 : 16); i++) { const a = rnd(TAU), h = rnd(1, 5) * r / ALEV_R; E.N.at(x, .15, z, Math.cos(a) * h, rnd(.4, 1.8), Math.sin(a) * h, { o: rnd(.35, .7), s0: .5, s1: rnd(.9, 1.4), k: Math.random() * 3 | 0, c: ATES, c1: SON, a: 1, d: 3.4, vr: rnd(-2, 2) }); }
}
export function alevGuncel(dt) {
  const E = W.efekt, o = W.oyuncu; ciz(dt);
  for (let i = W.alev.length; i--;) {
    const a = W.alev[i]; a.t += dt; if (a.t > a.sure) { W.alev.splice(i, 1); continue; }
    const g = Math.min(1, a.t * 3, (a.sure - a.t) * 1.2), nokta = () => { const u = rnd(TAU), r = Math.sqrt(Math.random()) * a.r * .92; return [a.x + Math.cos(u) * r, a.z + Math.sin(u) * r]; };
    a.is -= dt; if (a.is <= 0) { a.is = E.dusuk ? .34 : .17; const [x, z] = nokta(); E.N.at(x, 1, z, rnd(-.2, .2), 1.5, rnd(-.2, .2), { o: 2, s0: .5, s1: 1.9, k: Math.random() * 3 | 0, c: IS, a: .45 * g, gir: .3 }); const [u, w] = nokta(); E.I.at(u, .3, w, rnd(-.4, .4), rnd(1.5, 3.4), rnd(-.4, .4), { o: rnd(.4, .9), s0: .035, k: 6, en: 2.4, yon: 1, c: ATES }); }
    a.se -= dt; if (a.se <= 0) { a.se = 2.55; ses.yer('ates', a.x, a.z, .75, { yakin: 5, uzak: 22 }); }
    a.vur -= dt; if (a.vur > 0) continue; a.vur = .4;
    for (const k of [o, ...W.dusman]) { if (k.oldu || k.kukla || k.T?.alev || uz(k.x, k.z, a.x, a.z) > a.r + .15) continue; k.vur(k === o ? 11 : 13, { dx: 0, dz: 1, x: k.x, y: .5, z: k.z, ates: 1, kim: a.kim }); }
  }
}
/** düşmanlar ateşe girmez, içindeyse çıkar */
export function alevKac(d) { for (const a of W.alev) { const x = d.x - a.x, z = d.z - a.z, l = Math.hypot(x, z) || .01; if (l < a.r + .7) { const g = (a.r + .7 - l) * 4 + 1; d.ivx += x / l * g; d.ivz += z / l * g; } } }
