// Robot ve yarı robot gövdeleri: çelik malzemesi, insan gövdesine eklenen metal uzuvlar
import * as T from 'three';
import { malzeme, geoEkle, askerGeo, askerPar } from '../karakter.js';
import { geoAc, katli } from '../modeller.js';
import { ROBOT } from '../veri/robotlar.js';

/** asker malzemesinin üstüne çelik: aR 1 olan köşeler metal çizilir. Köşe alfası: 0 lastik, .25 boyalı sac, .55 çıplak çelik, 1 ışıyan */
export function robotMal() {
  const m = malzeme(); m.userData.u.uIsik = { value: 1 }; m.userData.u.uKir = { value: 0 }; const e = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    e.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aR;varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;uniform float uIsik,uKir;float cel,isi;')
      .replace('#include <roughnessmap_fragment>', `cel=0.;isi=0.;float ro=0.;if(vR>.5){isi=step(.8,vK);cel=smoothstep(.36,.5,vK)*(1.-isi);float bo=smoothstep(.12,.22,vK)*(1.-cel)*(1.-isi);
float n1=n3(vB*19.),n2=n3(vB*vec3(70.,150.,70.)),n4=n3(vB*240.);vec3 c=vColor.rgb*vColor.rgb;c*=.95+.4*n1+.2*(n4-.5);
c=mix(c,vec3(.34,.32,.29)*(.7+.5*n4),smoothstep(.80,.90,n2*.5+n1*.45+.10*n4)*bo*.55);c=mix(c,c*vec3(.55,.42,.32),smoothstep(.52,.8,n1)*.55*(1.-isi));
c=mix(c,vec3(.30,.225,.145)*(.8+.4*n4),(smoothstep(.55,.0,vB.y)*.55+.10)*(.35+.65*n1)*(1.-isi));kan=0.;for(int i=0;i<6;i++){vec4 k=uKan[i];if(k.w<=0.)continue;float d=distance(vB,k.xyz)/k.w;kan=max(kan,1.-smoothstep(.25,.8,d+(n2-.5)*.5));}
c=mix(c,vec3(.012,.011,.010),kan*.9*(1.-isi));diffuseColor.rgb=c;ro=mix(mix(.92,.55,bo),.36+.22*n1,cel)+kan*.3;}
#include <roughnessmap_fragment>`)
      .replace('roughnessFactor=mix(roughnessFactor,mix(.56,.12,goz),ten);', 'roughnessFactor=mix(roughnessFactor,mix(.56,.12,goz),ten);if(vR>.5)roughnessFactor=ro;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(vR>.5)metalnessFactor=cel*.55+.12*(1.-isi);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vR>.5)normal=nonPerturbedNormal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(vR>.5){vec3 wr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),4.);totalEmissiveRadiance+=mix(vec3(.10,.075,.05),vec3(.42,.40,.42),smoothstep(-.25,.7,wr.y))*(diffuseColor.rgb*(.30+1.0*cel)+fr*.12*(1.-kan))*(1.-isi);totalEmissiveRadiance+=isi*vColor.rgb*vColor.rgb*3.4*uIsik;diffuseColor.rgb*=1.-isi*.8;}`)
      .replace('totalEmissiveRadiance+=vec3(.9,.35,.25)*uFlas+diffuseColor.rgb*.10+(', 'totalEmissiveRadiance+=mix(vec3(.9,.35,.25),vec3(1.,.8,.45),vR)*uFlas+(1.-step(.5,vR))*(diffuseColor.rgb*.10)+(1.-step(.5,vR))*(');
  };
  m.customProgramCacheKey = () => 'robot'; return m;
}
/** hangi insan üçgenleri atılır. k: köşenin bağlı olduğu kemik (karakter.js sırası), bind duruşunda kol yana açık, sağ -x */
const SAGKOL = k => k >= 30 && k <= 52, SOLKOL = k => k >= 6 && k <= 28, SOLBACAK = k => k >= 56 && k <= 60, kol = x => Math.abs(x) > .155;
const KES = {
  rYari: { taban: 'militan', at: (x, y, k) => SAGKOL(k) && kol(x) || x < -.17 && y > 1.2 || (SOLBACAK(k) || x > .02) && y < .885 },
  rBicak: { taban: 'avci', at: (x, y, k) => (SAGKOL(k) || SOLKOL(k)) && kol(x) || Math.abs(x) > .17 && y > 1.2 || y < .885 }
};
function birlestir(ad, { taban, at }) {
  const K = askerGeo(taban), R = katli(geoAc(ROBOT[ad]), ROBOT[ad]), n = K.attributes.position.count, k = R.attributes.position.count, P = K.attributes.position, G = new T.BufferGeometry(), PAR = askerPar(taban);
  const yok = new Uint8Array(n); for (let i = 0; i < n; i++) { let e = 0, b = 0; for (let j = 0; j < 4; j++) { const w = K.attributes.skinWeight.array[i * 4 + j]; if (w > e) { e = w; b = K.attributes.skinIndex.array[i * 4 + j]; } } yok[i] = at(P.getX(i), P.getY(i), b) ? 1 : 0; }
  // yüzün sağ yarısına oturan çelik maske: başın kendi yüzeyi 4 mm dışarı alınır
  const M = [], mi = new Map(), KI = K.index.array, KB = K.userData.bol, N = K.attributes.normal, maske = i => i >= PAR.giysi && i < PAR.yuz && P.getX(i) < -.004 && P.getY(i) > 1.565 && P.getZ(i) > -.045 && P.getY(i) - P.getZ(i) * .15 < 1.70, L = [[], [], []];
  KB.forEach(([b, m], q) => { for (let j = b; j < b + m; j += 3) { const a = KI[j], c = KI[j + 1], d = KI[j + 2]; if (!(yok[a] || yok[c] || yok[d])) L[q].push(a, c, d); if (maske(a) && maske(c) && maske(d)) for (const v of [a, c, d]) { if (!mi.has(v)) { mi.set(v, n + k + M.length); M.push(v); } L[q].push(mi.get(v)); } } });
  const RB = R.userData.bol, RI = R.index.array; RB.forEach(([b, m], q) => { for (let j = b; j < b + m; j++) L[q].push(RI[j] + n); });
  const t = n + k + M.length; const dizi = (a, A, en, kat = 1) => { const y = new A(t * en); y.set(K.attributes[a].array); if (R.attributes[a]) y.set(R.attributes[a].array, n * en); M.forEach((v, i) => { for (let j = 0; j < en; j++) y[(n + k + i) * en + j] = K.attributes[a].array[v * en + j]; }); G.setAttribute(a, new T.BufferAttribute(y, en, kat === 2)); return y; };
  const po = dizi('position', Float32Array, 3); M.forEach((v, i) => { const o = (n + k + i) * 3; po[o] += N.getX(v) * .0045; po[o + 1] += N.getY(v) * .0045; po[o + 2] += N.getZ(v) * .0045; });
  dizi('normal', Int8Array, 3, 2); const co = dizi('color', Uint8Array, 4, 2); dizi('skinIndex', Uint8Array, 4); dizi('skinWeight', Uint8Array, 4, 2); dizi('uv', K.attributes.uv.array.constructor, 2, 2);
  M.forEach((v, i) => { const x = P.getX(v), y = P.getY(v), yarik = Math.abs(y - 1.605) < .004 || Math.abs(x + .012) < .0035 && y > 1.62; co.set(yarik ? [38, 40, 42, 120] : [140, 135, 128, 142], (n + k + i) * 4); });
  const aR = new Uint8Array(t); aR.fill(1, n); G.setAttribute('aR', new T.BufferAttribute(aR, 1)); const J = new Uint16Array(L.reduce((s, l) => s + l.length, 0)), bol = []; let o = 0; for (const l of L) { J.set(l, o); bol.push([o, l.length]); o += l.length; } G.setIndex(new T.BufferAttribute(J, 1)); G.userData.bol = bol; G.boundingBox = K.boundingBox; G.boundingSphere = K.boundingSphere; return G;
}
let hazir; export function govdeHazirla() {
  if (hazir) return; hazir = 1; for (const ad in ROBOT) { let g; if (KES[ad]) g = birlestir(ad, KES[ad]); else { g = katli(geoAc(ROBOT[ad]), ROBOT[ad]); const n = g.attributes.position.count; g.setAttribute('uv', new T.BufferAttribute(new Uint8Array(n * 2), 2, true)); g.setAttribute('aR', new T.BufferAttribute(new Uint8Array(n).fill(1), 1)); } g.userData.mal = robotMal; geoEkle(ad, g); if (ad === 'rNobet') geoEkle('rGozcu', g); }
}
