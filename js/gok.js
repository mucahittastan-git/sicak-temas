// Gökyüzü kubbesi: bulutlar kurulurken küp dokuya bir kez çizilir; güneş, yıldız ve ufuk silueti anlık
import * as T from 'three';
const C = h => new T.Color(h);
export const GOK = {
  aksam: { ust: 0x3c5478, orta: 0xa99a94, ufuk: 0xffc083, sil: 0x3a3a48, bulut: 0xffd2a6, golge: 0x6b6a80, y: 0, ort: .50 },
  gunduz: { ust: 0x3a70b0, orta: 0x94bbdc, ufuk: 0xe2e0d6, sil: 0x8b98a6, bulut: 0xffffff, golge: 0x93a3b6, y: 0, ort: .52 },
  safak: { ust: 0x55698f, orta: 0xaaa6b0, ufuk: 0xffc894, sil: 0x4b5363, bulut: 0xf6d6bd, golge: 0x73788c, y: 0, ort: .44 },
  gece: { ust: 0x070b18, orta: 0x131d36, ufuk: 0x34405e, sil: 0x090c15, bulut: 0x36425e, golge: 0x101626, y: 1, ort: .5 },
  plaza: { ust: 0x070b18, orta: 0x131d36, ufuk: 0x34405e, sil: 0x090c15, bulut: 0x36425e, golge: 0x101626, y: 1, ort: .5 },
  siginak: { ust: 0x05070a, orta: 0x0a0d12, ufuk: 0x10141a, sil: 0x05070a, bulut: 0x0a0d12, golge: 0x05070a, y: 0, ort: .5 }
};
const GUR = 'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
export function gokKur(ad, I, dusuk) {
  const G = GOK[ad], B = dusuk ? 512 : 1024, kup = new T.WebGLCubeRenderTarget(B, { depthBuffer: false }), un = { ust: { value: C(G.ust) }, orta: { value: C(G.orta) }, ufuk: { value: C(G.ufuk) }, sil: { value: C(G.sil) }, bul: { value: C(G.bulut) }, gol: { value: C(G.golge) }, gun: { value: C(I.gun) }, yon: { value: new T.Vector3(...I.yon).normalize() }, yil: { value: G.y }, ort: { value: G.ort }, orm: { value: G.orman || 0 }, kup: { value: kup.texture } };
  const cizim = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { ...un, kup: { value: null } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 ust,orta,ufuk,bul,gol,gun,yon;uniform float yil,ort;varying vec3 d;${GUR}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
float yog(vec2 p){vec2 w=vec2(fb(p*.9+2.),fb(p*.9+9.));return fb(p+w*1.1);}
void main(){vec3 k=normalize(d);float y=k.y;vec3 u=normalize(vec3(yon.x,0.,yon.z));float gy=dot(normalize(vec3(k.x,0.,k.z)),u)*.5+.5;
vec3 c=mix(mix(orta,ufuk,.30+.70*gy*gy),orta,smoothstep(0.,.24,y));c=mix(c,ust,smoothstep(.07,.72,y));float s=max(0.,dot(k,yon));c+=gun*pow(s,10.)*.20*(1.-yil*.7);
if(y>.005){vec2 p=k.xz/(y+.14)*.95,g=yon.xz/(yon.y+.14)*.95;float b=yog(p),e=smoothstep(ort,ort+.20,b);vec2 yn=normalize(g-p)*.16;float o=smoothstep(ort-.02,ort+.34,yog(p+yn)),isk=clamp(1.-o*.95,0.,1.);
vec3 r=mix(gol,bul,isk)*(.82+.45*pow(s,5.));r+=gun*pow(s,9.)*(1.-e)*.9*(1.-yil);r=mix(r,mix(orta,ufuk,.5+.5*gy),smoothstep(.26,.03,y)*.62);c=mix(c,r,e*smoothstep(.01,.14,y)*(1.-.25*yil));
float ti=fb(vec2(p.x*.5+p.y*.2,p.y*2.2)+11.);c=mix(c,bul*.95,smoothstep(.5,.85,ti)*.28*(1.-e)*smoothstep(.12,.4,y)*(1.-yil));}
gl_FragColor=vec4(sqrt(clamp(c*.5,0.,1.)),1.);}` });
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: un, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform samplerCube kup;uniform vec3 ufuk,sil,gun,yon;uniform float yil,orm;varying vec3 d;${GUR}
float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*9.1)*.08;}
void main(){vec3 k=normalize(d);float y=k.y;vec3 c=textureCube(kup,vec3(-k.x,k.yz)).rgb;c=c*c*2.;float s=max(0.,dot(k,yon));c+=gun*(pow(s,1400.)*7.+pow(s,60.)*.35)*(1.-yil*.6);
if(yil>.5&&y>.04){vec2 q=vec2(atan(k.x,k.z)*42.,y*60.);float r=h(floor(q));vec2 f=fract(q)-.5;c+=vec3(.8,.88,1.)*step(.965,r)*smoothstep(.16,.0,length(f))*smoothstep(.05,.3,y)*.8;}
if(y<.13){vec2 cd=normalize(k.xz);float a=atan(k.x,k.z),dag=.045+.05*fb(cd*2.6+9.)+.018*n(cd*14.+20.)+.004*n(cd*90.),bi=floor(a*34.),bl=.014+.042*h(vec2(bi,3.))*step(.42,h(vec2(bi,8.)));float vin=step(.93,h(vec2(floor(a*22.),5.)))*(1.-step(.07,abs(fract(a*22.)-.5)))*.085;
vec3 sk=mix(sil,ufuk,.55-.2*smoothstep(0.,.09,y));c=mix(c,sk,smoothstep(.0015,-.0015,y-dag));if(orm>1.5){bl=-1.;vin=-1.;}else if(orm>.5){float t=a*46.;bl=.030+.018*n(vec2(a*9.,1.))+.050*(1.-abs(fract(t)-.5)*2.)*(.35+.65*h(vec2(floor(t),4.)));vin=0.;}float o=max(bl,vin);c=mix(c,mix(sil,ufuk,.12),smoothstep(.0012,-.0012,y-o));
if(yil>.5&&orm<.5&&y<bl&&y>.003){vec2 w=vec2(a*260.,y*420.);c+=vec3(1.,.72,.36)*step(.86,h(floor(w)))*.5;}}
gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new T.Mesh(new T.SphereGeometry(100, 48, 24), m); o.frustumCulled = false; o.renderOrder = 9; let ren = null;
  o.pisir = r => { if (ren === r) return; ren = r; const s = new T.Scene(), g = new T.SphereGeometry(5, 32, 16), q = new T.Mesh(g, cizim), k = new T.CubeCamera(.1, 20, kup), t = r.getRenderTarget(), tm = r.toneMapping, a = r.shadowMap.autoUpdate; q.frustumCulled = false; s.add(q); r.toneMapping = T.NoToneMapping; r.shadowMap.autoUpdate = false; k.update(r, s); r.toneMapping = tm; r.shadowMap.autoUpdate = a; r.setRenderTarget(t); g.dispose(); cizim.dispose(); };
  o.sil = () => kup.dispose(); return o;
}
