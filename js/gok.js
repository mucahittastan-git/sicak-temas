// Gökyüzü kubbesi: tema rengi, bulut, yıldız ve ufukta dağ ile liman silueti
import * as T from 'three';
const C = h => new T.Color(h);
const GOK = {
  aksam: { ust: 0x3d4a78, orta: 0xc77f6b, ufuk: 0xffb877, sil: 0x3b2f42, bulut: 0xffc3a0, y: 0 },
  gunduz: { ust: 0x3f78b8, orta: 0x9dc3e2, ufuk: 0xe6e2d3, sil: 0x8b98a6, bulut: 0xffffff, y: 0 },
  safak: { ust: 0x55698f, orta: 0xb4a5ae, ufuk: 0xffc894, sil: 0x4b5363, bulut: 0xf2cdb9, y: 0 },
  gece: { ust: 0x070b18, orta: 0x131d36, ufuk: 0x34405e, sil: 0x090c15, bulut: 0x2b3550, y: 1 },
  plaza: { ust: 0x070b18, orta: 0x131d36, ufuk: 0x34405e, sil: 0x090c15, bulut: 0x2b3550, y: 1 },
  siginak: { ust: 0x05070a, orta: 0x0a0d12, ufuk: 0x10141a, sil: 0x05070a, bulut: 0x0a0d12, y: 0 }
};
export function gokKur(ad, I) {
  const G = GOK[ad], m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: true, uniforms: { ust: { value: C(G.ust) }, orta: { value: C(G.orta) }, ufuk: { value: C(G.ufuk) }, sil: { value: C(G.sil) }, bul: { value: C(G.bulut) }, gun: { value: C(I.gun) }, yon: { value: new T.Vector3(...I.yon).normalize() }, yil: { value: G.y }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform vec3 ust,orta,ufuk,sil,bul,gun,yon;uniform float yil,t;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*9.1)*.08;}
void main(){vec3 k=normalize(d);float y=k.y;vec3 u=normalize(vec3(yon.x,0.,yon.z));float gy=dot(normalize(vec3(k.x,0.,k.z)),u)*.5+.5;
vec3 c=mix(mix(orta,ufuk,.35+.65*gy*gy),orta,smoothstep(0.,.22,y));c=mix(c,ust,smoothstep(.08,.75,y));
float s=max(0.,dot(k,yon));c+=gun*(pow(s,900.)*6.*(1.-yil*.6)+pow(s,14.)*.22);
vec2 bp=k.xz/(max(y,.02)+.16)*1.3+t*.004;float b=smoothstep(.5,.78,fb(bp))*smoothstep(.02,.2,y);c=mix(c,bul*(.7+.5*s),b*(.75-.3*yil));
if(yil>.5){vec2 q=vec2(atan(k.x,k.z)*42.,y*60.);float r=h(floor(q));vec2 f=fract(q)-.5;c+=vec3(.8,.88,1.)*step(.965,r)*smoothstep(.16,.0,length(f))*(1.-b)*smoothstep(.05,.3,y);}
vec2 cd=normalize(k.xz);float a=atan(k.x,k.z),dag=.045+.05*fb(cd*2.6+9.)+.018*n(cd*14.+20.),bi=floor(a*34.),bl=.014+.042*h(vec2(bi,3.))*step(.42,h(vec2(bi,8.)));float vin=step(.93,h(vec2(floor(a*22.),5.)))*(1.-step(.07,abs(fract(a*22.)-.5)))*.085;
vec3 sk=mix(sil,ufuk,.42);c=mix(c,sk,smoothstep(.003,-.003,y-dag));float o=max(bl,vin);c=mix(c,sil,smoothstep(.0015,-.0015,y-o));
if(yil>.5&&y<bl&&y>.003){vec2 w=vec2(a*260.,y*420.);c+=vec3(1.,.72,.36)*step(.86,h(floor(w)))*.5;}
gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
  }), o = new T.Mesh(new T.SphereGeometry(100, 48, 24), m); o.frustumCulled = false; o.renderOrder = 9; o.onBeforeRender = (r, s, k) => { }; return o;
}
