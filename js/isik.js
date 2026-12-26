// Işık kalitesi: film tonlama ve renk düzeni, gökyüzü yansıması, yüksek kalitede parlama
import * as T from 'three';
import { FullScreenQuad } from './tamkare.js';

/** ACES eğrisi üstüne doygunluk, kontrast, gölgeye serin ve ışığa sıcak ton */
export function tonKur(r) {
  const k = T.ShaderChunk.tonemapping_pars_fragment; if (!k.includes('tonDuz')) T.ShaderChunk.tonemapping_pars_fragment = k.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping(vec3 color){ // tonDuz
color=ACESFilmicToneMapping(color);float l=dot(color,vec3(.2126,.7152,.0722));color=mix(vec3(l),color,1.1);color=mix(color,color*color*(3.-2.*color),.22);
color+=vec3(-.004,.003,.010)*(1.-smoothstep(0.,.35,l));color*=mix(vec3(1.),vec3(1.025,1.004,.965),smoothstep(.35,.9,l));return clamp(color,0.,1.);}`); r.toneMapping = T.CustomToneMapping;
}
const cev = {};
/** temanın gök, ufuk ve güneş renginden yansıma haritası */
export function cevreKur(r, ad, I) {
  if (cev[ad]) return cev[ad]; const s = new T.Scene(), C = h => new T.Color(h), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { gok: { value: C(I.gok) }, yer: { value: C(I.yer) }, gun: { value: C(I.gun) }, yon: { value: new T.Vector3(...I.yon).normalize() }, g: { value: I.g } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 gok,yer,gun,yon;uniform float g;varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 u=mix(gok*1.25,gun*.9,.45+.4*max(0.,dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(yon.x,0.,yon.z)))));vec3 c=y>0.?mix(u,gok*.85,pow(clamp(y,0.,1.),.45)):mix(u*.6,yer*.6,smoothstep(0.,.25,-y));c+=gun*g*2.2*pow(max(0.,dot(n,yon)),90.);gl_FragColor=vec4(c,1.);}' });
  const k = new T.Mesh(new T.SphereGeometry(10, 32, 16), m); s.add(k); const p = new T.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); k.geometry.dispose(); m.dispose(); return cev[ad] = t;
}
/** yüksek kalite: sahne önce geniş aralıklı dokuya çizilir, parlak yerler ışık saçar */
export class Parlama {
  constructor(r) {
    this.r = r; const o = { type: T.HalfFloatType, depthBuffer: false }; this.A = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }); this.G = new T.WebGLRenderTarget(4, 4, { type: T.UnsignedByteType, depthBuffer: false }); this.B = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o)); this.C = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o));
    const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, un) => new FullScreenQuad(new T.ShaderMaterial({ uniforms: un, vertexShader: V, fragmentShader: 'varying vec2 u;uniform sampler2D t;' + f, depthTest: false, depthWrite: false }));
    this.sec = M('uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 x=texture2D(t,u+p*(vec2(mod(float(i),2.),floor(float(i)/2.))*2.-1.)).rgb;c+=min(x,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.6,l),1.);}', { t: { value: null }, p: { value: new T.Vector2() } });
    this.bul = M('uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.23).rgb+texture2D(t,u-p*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new T.Vector2() } });
    // derinlikten temas gölgesi: köşelerde, eşya diplerinde ve kıvrımlarda koyulaşma
    this.kose = M(`uniform vec2 p;uniform vec4 k;float zz(vec2 q){float d=texture2D(t,q).x;return k.x*k.y/((k.y-k.x)*d-k.y);}vec3 yer(vec2 q){float z=zz(q);return vec3((q*2.-1.)*vec2(k.z*k.w,k.z)*-z,z);}
void main(){vec3 P=yer(u);if(-P.z>k.y*.7){gl_FragColor=vec4(1.);return;}vec3 X=dFdx(P),Y=dFdy(P),N=normalize(cross(X,Y));float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,R=.55,o=0.;vec2 e=R/(-P.z*k.z*2.)*vec2(1./k.w,1.);e=min(e,vec2(.12));
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,a=g+float(i)*2.39996;vec3 V=yer(u+vec2(cos(a),sin(a))*e*f)-P;float d=dot(V,V);o+=max(0.,dot(V,N)-.018-.0016*-P.z)/(d+.012)*sqrt(d)*smoothstep(R*R*1.6,0.,d);}gl_FragColor=vec4(vec3(clamp(1.-o*.17,0.,1.)),1.);}`, { t: { value: null }, p: { value: new T.Vector2() }, k: { value: new T.Vector4() } });
    this.son = M('uniform sampler2D a,b,g;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb;float s=(texture2D(g,u+p*vec2(-2.,-2.)).r+texture2D(g,u+p*vec2(2.,-2.)).r+texture2D(g,u+p*vec2(-2.,2.)).r+texture2D(g,u+p*vec2(2.,2.)).r)*.25;vec3 k=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;c=max(vec3(0.),c+clamp(c-k,-.12,.12)*.45);c*=mix(vec3(s*.92,s*.95,s),vec3(1.),smoothstep(1.5,4.,max(c.r,max(c.g,c.b))));c+=texture2D(a,u).rgb*.32+texture2D(b,u).rgb*.38;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { t: { value: null }, a: { value: null }, b: { value: null }, g: { value: null }, p: { value: new T.Vector2() } });
  }
  boyut(w, h) { w = Math.round(w); h = Math.round(h); if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.A.setSize(w, h); this.G.setSize(w >> 1, h >> 1); for (const [L, k] of [[this.B, 4], [this.C, 12]]) for (const t of L) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); }
  ciz(sahne, kam) {
    const r = this.r, G = (q, hedef, t, px, py) => { const u = q.material.uniforms; u.t.value = t.texture; u.p.value.set(px, py); r.setRenderTarget(hedef); q.render(r); }; r.setRenderTarget(this.A); r.render(sahne, kam); const oto = r.info.autoReset; r.info.autoReset = false;
    this.kose.material.uniforms.k.value.set(kam.near, kam.far, Math.tan(kam.fov * Math.PI / 360), kam.aspect); G(this.kose, this.G, { texture: this.A.depthTexture }, 0, 0);
    const [b, B] = this.B, [c, C] = this.C; G(this.sec, b, this.A, 1 / this.w, 1 / this.h); G(this.bul, B, b, 1 / b.width, 0); G(this.bul, b, B, 0, 1 / b.height); G(this.bul, c, b, 1 / c.width, 0); G(this.bul, C, c, 0, 1 / c.height); G(this.bul, c, C, 1.6 / c.width, 0); G(this.bul, C, c, 0, 1.6 / c.height);
    const u = this.son.material.uniforms; u.a.value = b.texture; u.b.value = C.texture; u.g.value = this.G.texture; G(this.son, null, this.A, 1 / this.w, 1 / this.h); r.info.autoReset = oto;
  }
  sil() { for (const t of [this.A, this.G, ...this.B, ...this.C]) t.dispose(); }
}
