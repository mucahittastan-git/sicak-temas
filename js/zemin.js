// Zemin: kir, çatlak, lastik izi, yama, su birikintisi ve geniş çevre gölgesi harita kurulurken tek dokuya pişirilir.
// Oyun sırasında her noktada gürültü hesaplanmaz, yalnızca doku okunur.
import * as T from 'three';
import { doku } from './modeller.js';
import { FullScreenQuad } from './tamkare.js';

const GUR = 'float hz(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float nz(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}';
const KAT = '1.6'; // pişmiş renk çarpanının üst sınırı

/** yere basılı izler: 0 lastik izi, 1 yama, 2 rögar, 3 yağ lekesi, 4 ızgara, 5 patlama isi */
let izT; function izAtlas() {
  if (izT) return izT; const B = 256, c = document.createElement('canvas'); c.width = B * 3; c.height = B * 2; const g = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const huc = (i, f) => { g.save(); g.beginPath(); g.rect(i % 3 * B, (i / 3 | 0) * B, B, B); g.clip(); g.translate(i % 3 * B + B / 2, (i / 3 | 0) * B + B / 2); f(); g.restore(); };
  const yum = (x, y, R, a) => { const G = g.createRadialGradient(x, y, 0, x, y, R); G.addColorStop(0, `rgba(0,0,0,${a})`); G.addColorStop(.6, `rgba(0,0,0,${a * .6})`); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(x - R, y - R, R * 2, R * 2); };
  huc(0, () => { for (const y of [-62, 62]) for (let x = -128; x < 128; x += 7) { const u = 1 - Math.abs(x) / 128; g.fillStyle = `rgba(0,0,0,${Math.min(1, u * 2.4) * (.25 + r() * .4)})`; for (let k = 0; k < 4; k++) g.fillRect(x + (k % 2) * 3, y - 21 + k * 11 + r() * 1.5, 5, 8); } });
  huc(1, () => { g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.moveTo(-104, -96); g.lineTo(100, -104); g.lineTo(106, 98); g.lineTo(-98, 104); g.fill(); g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 5; g.stroke(); for (let k = 0; k < 900; k++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.10)'; g.fillRect(-100 + r() * 200, -98 + r() * 196, 2 + r() * 3, 2 + r() * 3); } });
  huc(2, () => { g.fillStyle = 'rgba(0,0,0,.62)'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.2)'; for (let x = -5; x < 6; x++) for (let y = -5; y < 6; y++) if (Math.hypot(x, y) < 5.2) g.fillRect(x * 17 - 5, y * 17 - 5, 10, 10); g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(-66, -7, 24, 14); g.fillRect(42, -7, 24, 14); });
  huc(3, () => { for (let k = 0; k < 26; k++) { const a = r() * 7, d = r() ** .7 * 78; yum(Math.cos(a) * d, Math.sin(a) * d, 14 + r() * 34, .34); } });
  huc(4, () => { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(-120, -44, 240, 88); g.fillStyle = 'rgba(0,0,0,.95)'; for (let k = 0; k < 13; k++) g.fillRect(-112 + k * 17.6, -36, 10, 72); });
  huc(5, () => { yum(0, 0, 110, .7); for (let k = 0; k < 60; k++) { const a = r() * 7, l = 50 + r() * 70; g.strokeStyle = `rgba(0,0,0,${.1 + r() * .2})`; g.lineWidth = 2 + r() * 7; g.beginPath(); g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); } });
  izT = new T.CanvasTexture(c); return izT;
}
/** izlerin yeri: açık alana, eşyadan bağımsız ve her açılışta aynı */
function izler(h) {
  const L = []; let s = Math.round(h.w * 37 + h.d * 91); const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, W = h.w / 2 - 2, D = h.d / 2 - 2, ic = (x, z) => h.icinde(x, z, .6), n = h.w * h.d / 100;
  const koy = (i, k, en, by, a, dis = 1) => { for (let q = 0; q < k; q++) { const x = (r() * 2 - 1) * W, z = (r() * 2 - 1) * D; if (dis && ic(x, z)) continue; L.push([i, x, z, en * (.8 + r() * .5), by * (.8 + r() * .4), a ?? r() * 6.28]); } };
  for (let q = 0; q < n * .22; q++) { const x = (r() * 2 - 1) * W * .8, z = (r() * 2 - 1) * D * .8, a = (r() < .7 ? 0 : Math.PI / 2) + (r() - .5) * .5; for (let t = -1; t < 2; t++) { const X = x + Math.cos(a) * t * 4.2, Z = z - Math.sin(a) * t * 4.2; if (!ic(X, Z)) L.push([0, X, Z, 6, 1.9, a]); } }
  koy(1, n * .32, 2.6, 2, 0); koy(3, n * .7, 1.8, 1.5, undefined, 0); koy(5, n * .10, 2.6, 2.6);
  for (let q = 0; q < n * .12; q++) { const x = Math.round((r() * 2 - 1) * W / 3) * 3 + 1.5, z = Math.round((r() * 2 - 1) * D / 3) * 3 + 1.5; if (!ic(x, z)) L.push(r() < .5 ? [2, x, z, .85, .85, 0] : [4, x, z + 1.32, 1.2, 1.2, 0]); }
  return L;
}
const QV = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';

export function zeminKur(h, ISIKR) {
  const I = h.I, az = h.kal.dusuk, ds = h.doseme || [0, 1, 1, 0], pl = ds[0], to = h.toprak ? 1 : 0, kapali = h.plaza || h.isikAd === 'siginak', R = c => new T.Color(c), pay = 3, W2 = h.w / 2 + pay, D2 = h.d / 2 + pay;
  const en = Math.min(az ? 1024 : h.kal.parla ? 3072 : 2048, Math.round(W2 * 2 * 60)), rt = new T.WebGLRenderTarget(en, Math.round(en * D2 / W2), { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: az ? 1 : 4 });
  const zem = doku('zemin'), cak = h.zemDoku || doku('cakil'), un = { uP: { value: rt.texture }, uB: { value: new T.Vector4(h.w / 2, h.d / 2, W2, D2) }, uD: { value: R(I.dis) }, uTr: { value: R(h.toprak || 0) }, uC: { value: cak.map }, uCn: { value: cak.normalMap }, uPl: { value: new T.Vector4(...ds) }, uGk: { value: R(I.gok) }, ...h.cukur && { uCk: { value: new T.Vector4(...h.cukur) } } };
  const m = new T.MeshStandardMaterial({ map: zem.map, normalMap: zem.normalMap, color: I.zemin, roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vZ;uniform sampler2D uP,uC,uCn;uniform vec4 uB,uPl;uniform vec3 uD,uTr,uGk;float disM,suM,tpM;' + (h.cukur ? 'uniform vec4 uCk;' : ''))
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (h.cukur ? '\n{vec2 q=abs(vZ-uCk.xy)-uCk.zw;if(max(q.x,q.y)<0.)discard;}' : ''))
      .replace('#include <map_fragment>', `vec4 ps=texture2D(uP,vZ/(2.*uB.zw)+.5);vec3 pk=ps.rgb*ps.rgb*${KAT};
disM=smoothstep(${h.kenarYumus ? '-5.,2.5' : '0.,.02'},max(abs(vZ.x)-uB.x-.3,abs(vZ.y)-uB.y-.3));suM=max(0.,ps.a*2.-1.)*(1.-disM);
vec3 ck=texture2D(uC,vZ*.19).rgb,ck2=texture2D(uC,vZ.yx*.043+.37).rgb;
${pl ? `tpM=disM;vec3 ic=pk;${pl > 1.5 ? 'ic*=.35+2.9*texture2D(map,vMapUv*2.3).g;' : ''}` : `tpM=max(disM,max(0.,1.-ps.a*2.));vec3 ic=diffuseColor.rgb*texture2D(map,vMapUv).rgb*pk;{float ly=dot(ck,vec3(.3,.6,.1));tpM=smoothstep(.0,.55,tpM*1.7-.55+(ly-.15)*1.6*(1.-tpM));}`}
${pl ? `{vec2 q=vZ/uPl.y,f=abs(fract(q)-.5);float w=fwidth(q.x)+.001;ic*=1.-${pl < 1.5 ? '.35' : pl < 2.5 ? '.12' : '.3'}*max(smoothstep(.5-.008-w,.5-.003,f.x),smoothstep(.5-.008-w,.5-.003,f.y));}` : `{vec2 f=abs(fract(vZ/3.)-.5);float w=fwidth(vZ.x)/3.+.002;ic*=1.-.46*max(smoothstep(.5-.006-w,.5-.004,f.x),smoothstep(.5-.006-w,.5-.004,f.y));}`}
vec3 top=ck*(.7+3.4*dot(ck2,vec3(.33)));vec3 dt=top*mix(uTr,uD,disM);dt=mix(dt,top*pk*mix(vec3(.62,.56,.47),uTr*2.4,${to}.),1.-disM);diffuseColor.rgb=mix(ic,dt,tpM);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(${pl ? 'uPl.z' : 'clamp(.62+.42*dot(pk,vec3(.33)),.3,1.)'},1.,tpM);roughnessFactor=mix(roughnessFactor,.05,suM);`)
      .replace('#include <normal_fragment_maps>', `vec3 duzN=normal;{vec3 a=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;${az ? '' : 'vec3 b=texture2D(uCn,vZ*.19).xyz*2.-1.;b.xy*=1.5;a=mix(a,b,tpM);'}normal=normalize(tbn*vec3(a.xy*normalScale,a.z));}normal=normalize(mix(normal,duzN,max(suM*.97,${pl ? '(1.-uPl.w)*(1.-disM)' : '0.'})));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGk*suM*.045;');
  }; m.customProgramCacheKey = () => 'zemin' + (pl < 1 ? 0 : pl < 1.5 ? 1 : pl < 2.5 ? 2 : 3) + to + (az ? 'a' : '') + (h.cukur ? 'c' : '') + (h.kenarYumus ? 'y' : '');
  const W = h.kat ? h.w + .9 : h.w + 70, D = h.kat ? h.d + .9 : h.d + 70, g = new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W / 3.4, u.getY(i) * D / 3.4);
  const z = new T.Mesh(g, m); z.receiveShadow = true; h.g.add(z); h.cop.push(g, m, rt);
  let ren = null; // hangi çizicide pişti
  /** dokular inince bir kez çalışır; sonraki karelerde yalnız bir karşılaştırma */
  h.pisir = r => {
    h.gokM?.pisir?.(r); if (ren === r || !zem.map.image || !doku('detay').map.image) return; ren = r; const eski = r.getRenderTarget(), oto = r.autoClear, yk = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const q = new FullScreenQuad(new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: QV, uniforms: { ...un, k: { value: doku('detay').map }, uSu: { value: h.plaza ? 0 : I.su || 0 }, uPr: { value: R(h.dosemeR || 0) } }, fragmentShader: `varying vec2 u;uniform sampler2D k;uniform vec4 uB,uPl;uniform vec3 uPr;uniform float uSu;${GUR}
void main(){vec2 v=(u-.5)*2.*uB.zw;vec3 c;float a=.5;float bz=nz(v*.23)*.6+nz(v*.9)*.28+nz(v*4.)*.12;
if(uPl.x<.5){vec2 ki=floor(v/3.),kf=abs(fract(v/3.)-.5);vec3 d1=texture2D(k,v*.11).rgb,d2=texture2D(k,v.yx*.37+.3).rgb,d3=texture2D(k,v*.043+.6).rgb;
float t=(.86+.20*hz(ki))*(.74+.46*bz);t*=mix(1.,.68,smoothstep(.55,.95,d3.r)*smoothstep(.3,.8,d1.r+.2*d2.g));t*=.86+.28*d2.g;t*=1.-.22*smoothstep(.40,.5,max(kf.x,kf.y)+(d1.r-.5)*.09);
float yag=smoothstep(.72,.9,nz(v*.55+7.)*.72+nz(v*2.3)*.28);t*=1.-.32*yag;
float ca=nz(v*.7+21.)*.62+nz(v*2.6+4.)*.28+nz(v*9.)*.10,ci=smoothstep(.42,.62,nz(v*.33+11.));t*=1.-.6*(1.-smoothstep(.0,.0065,abs(ca-.5)))*ci;
c=vec3(t)*mix(vec3(1.),vec3(1.06,.98,.86),smoothstep(.45,.9,d3.b));
float sh=nz(v*.34+31.)*.62+nz(v*1.4+2.)*.28+nz(v*5.)*.10,su=uSu*smoothstep(.645,.69,sh);c*=mix(1.,.78,uSu*smoothstep(.52,.68,sh));c*=mix(1.,.62,su);
float ke=max(abs(v.x)-uB.x,abs(v.y)-uB.y),tp=smoothstep(.60,.80,nz(v*.19+3.)*.55+d1.r*.30+d2.r*.15);tp=max(tp*.9,smoothstep(-1.5,.1,ke+(d1.r-.5)*1.6)*.95);${to ? 'tp=1.;c=vec3(.78+.5*bz);' : kapali ? 'tp=0.;' : ''}
a=su>.02?.5+.5*su:.5-.5*tp;}
else{vec2 pk=v/uPl.y,pi=floor(pk),pf=abs(fract(pk)-.5);float r=hz(pi);vec3 pc=uPr*(.88+.16*r)*(.9+.2*bz);
if(uPl.x<1.5){float q=nz(v*.8+pi*3.7+nz(v*2.1)*2.4)*.65+nz(v*4.3+pi)*.35,da=(1.-smoothstep(.0,.022,abs(q-.5)))*smoothstep(.45,.75,nz(v*1.3+pi*1.7+9.)),q2=nz(v*1.9+pi*1.3+nz(v*3.3)*1.7);pc*=1.-.18*da;pc*=1.-.12*(1.-smoothstep(0.,.012,abs(q2-.5)));pc*=1.+.14*(q-.5);}
else if(uPl.x<2.5){float lif=nz(v*vec2(60.,9.))*.5+nz(v*vec2(9.,60.))*.5;pc*=(.82+.3*lif)*(mod(pi.x+pi.y,2.)<.5?1.:.93);}
else pc*=(.72+.5*nz(v*22.))*(.8+.35*nz(v*.5+3.));
c=pc*(1.-.25*smoothstep(.7,.95,nz(v*.4+5.)));}
gl_FragColor=vec4(sqrt(clamp(c/${KAT},0.,1.)),a);}` }));
    r.autoClear = true; r.setRenderTarget(rt); q.render(r); q.material.dispose(); r.autoClear = false;
    const s = new T.Scene(), k = new T.OrthographicCamera(W2, -W2, D2, -D2, -5, 5); k.position.set(0, 1, 0); k.up.set(0, 0, 1); k.lookAt(0, 0, 0); // satır ve sütun sırası dokuyla aynı
    if (!pl && !h.orman) { const L = izler(h), M = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: izAtlas() } }, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute float iK;varying vec2 u;varying float s;void main(){s=iK;u=(vec2(mod(iK,3.),1.-floor(iK/3.))+mix(vec2(.004),vec2(.996),uv))/vec2(3.,2.);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;varying float s;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(c.rgb/max(c.a,.01),c.a*(s<.5?.34:s<1.5?.5:s<2.5?.8:s<3.5?.5:.75));}' }), L.length), O = new T.Object3D(); M.geometry.setAttribute('iK', new T.InstancedBufferAttribute(new Float32Array(L.map(l => l[0])), 1)); L.forEach(([, x, z, w, d, a], i) => { O.position.set(x, 0, z); O.rotation.set(0, a, 0); O.scale.set(w, 1, d); O.updateMatrix(); M.setMatrixAt(i, O.matrix); }); M.frustumCulled = false; s.add(M); }
    s.add(genisGolge(h)); r.setRenderTarget(rt); r.render(s, k); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); r.autoClear = oto; r.shadowMap.autoUpdate = yk; r.setRenderTarget(eski);
  };
}
/** duvar, bina ve eşyanın çevresine 2 metreye yayılan yumuşak karartma: gökyüzünü örten her şey yeri karartır */
function genisGolge(h) {
  const p = [], l = [], q = [], ix = []; h.ao.filter(a => a[2] + a[3] > .5).forEach(([x, z, W, D, a, g], k) => { const C = Math.cos(a), S = Math.sin(a), e = Math.min(2.4, .8 + (W + D) * .5); for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const X = i * (W + e), Z = j * (D + e); p.push(x + X * C + Z * S, 0, z - X * S + Z * C); l.push(X, Z, e); q.push(W, D); } const i = k * 4; ix.push(i, i + 1, i + 2, i, i + 2, i + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(l, 3)); g.setAttribute('aH', new T.Float32BufferAttribute(q, 2)); g.setIndex(ix);
  const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute vec3 aL;attribute vec2 aH;varying vec3 l;varying vec2 h;void main(){l=aL;h=aH;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 l;varying vec2 h;void main(){float d=length(max(abs(l.xy)-h,0.)),a=1.-smoothstep(0.,l.z,d);gl_FragColor=vec4(.03,.03,.04,a*a*.34);}' })); o.frustumCulled = false; return o;
}
