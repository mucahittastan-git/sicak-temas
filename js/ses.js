// Ses: gerçek kayıtlar, konuma göre pan ve uzaklık, duvar arkasında boğuklaşma, ses yığılmasına sınır
import { SES } from './veri/sesler.js';
import { b64, clamp, kayit, rnd } from './cekirdek.js';
/** bir adımın boyu (m): koşu kliplerinde ayağın yere değdiği aralık. Daha kısa verilirse ses, görünen adımdan sık çıkar */
export const adimBoy = (h, egik) => egik ? 1.1 : h > 5.2 ? 2.5 : h > 2.5 ? 2.35 : .9;
let ac, ana, bas, fx, konus, telsizG, yanki, yankiG; const buf = {}, son = {}; let canli = 0; const D = { x: 0, z: 0, kulak: 0 };
function yankiYap() { const n = ac.sampleRate * 1.5 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let s = 0; for (let i = 0; i < n; i++) { const t = i / n; s += ((Math.random() * 2 - 1) - s) * (.5 - .42 * t); d[i] = s * Math.pow(1 - t, 3.2) * (i < 900 ? i / 900 : 1); } for (const [t, g] of [[.045, .5], [.083, .36], [.137, .24]]) d[(t + c * .007) * ac.sampleRate | 0] += g; } return b; }
const coz1 = async (c, n, s) => { if (buf[n]) return; try { const b = await c.decodeAudioData(b64(s).buffer), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; buf[n] = { b, bas: Math.max(0, i / b.sampleRate - .002) }; } catch { } };
let hz; const coz = c => Promise.all(Object.entries(SES).map(([n, s]) => coz1(c, n, s)));
export const ses = {
  /** kayıtları yükleme sırasında çözer. Ses bağlamı ancak dokunuşla açılabilir ama çözmek için dokunuş gerekmez; ilk dokunuşa bırakılırsa ekran saniyelerce tepkisiz kalır */
  hazirla() { return hz ??= (async () => { try { await coz(new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000)); } catch { } })(); },
  D, hazir: false,
  async ac() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ana = ac.createGain(); ana.gain.value = kayit.ayar.ses; bas = ac.createDynamicsCompressor(); bas.threshold.value = -14; bas.ratio.value = 5; bas.attack.value = .002; bas.release.value = .16; ana.connect(bas).connect(ac.destination);
    fx = ac.createGain(); fx.connect(ana); konus = ac.createGain(); konus.gain.value = (kayit.ayar.soz ?? 1) * 1.15; konus.connect(ana);
    { telsizG = ac.createGain(); const f = (t, q, Q, g) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = q; if (Q) b.Q.value = Q; if (g) b.gain.value = g; return b; }, w = ac.createWaveShaper(), e = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; e[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } w.curve = e; telsizG.connect(f('highpass', 360, .8)).connect(w).connect(f('peaking', 1750, .9, 5)).connect(f('lowpass', 3500, .8)).connect(konus); }
    yanki = ac.createConvolver(); yanki.buffer = yankiYap(); yankiG = ac.createGain(); yankiG.gain.value = .5; yanki.connect(yankiG).connect(fx); ac.resume().catch(() => { });
    await this.hazirla(); await coz(ac); this.hazir = true;
  },
  /** sonradan inen ses paketi (zombi modu); aynı paket ikinci kez çözülmez */
  async ekle(L) { if (!ac) return; await Promise.all(Object.entries(L).map(([n, s]) => coz1(ac, n, s))); },
  /** sürekli ses: düzeyi ve hızı sonradan değişir, birakinca söner */
  dongu(ad, g = 1, hiz = 1) { const k = buf[ad]; if (!k || ac.state !== 'running') return null; const s = ac.createBufferSource(), G = ac.createGain(); s.buffer = k.b; s.loop = true; s.loopStart = k.bas; s.loopEnd = Math.max(k.bas + .1, k.b.duration - .03); s.playbackRate.value = hiz; G.gain.value = 0; G.gain.setTargetAtTime(g, ac.currentTime, .25); s.connect(G).connect(fx); s.start(0, k.bas); return { duzey(v, h) { G.gain.setTargetAtTime(v, ac.currentTime, .12); if (h) s.playbackRate.setTargetAtTime(h, ac.currentTime, .1); }, birak() { G.gain.setTargetAtTime(0, ac.currentTime, .2); s.stop(ac.currentTime + 1); } }; },
  coz(b) { return ac ? ac.decodeAudioData(b) : Promise.reject(); },
  /** konuşma: telsiz ise süzgeçten geçer; x, z verilirse o noktadan gelir. Çalarken öbür sesler kısılır */
  konus(b, { radyo = 0, x, z, g = 1, engel } = {}) {
    if (!ac || ac.state !== 'running' || kayit.ayar.soz === 0) return; const s = ac.createBufferSource(), G = ac.createGain(), t = ac.currentTime; s.buffer = b; let u = s; if (x !== undefined) { const dx = x - D.x, dz = z - D.z, d = Math.hypot(dx, dz); g *= Math.pow(5 / Math.max(5, d), .7); if (engel) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; u = u.connect(f); } u = u.connect(G); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp((D.yaw === undefined ? dx : dz * Math.sin(D.yaw) - dx * Math.cos(D.yaw)) / 14, -.7, .7); u = u.connect(p); } const y = ac.createGain(); y.gain.value = .16; G.connect(y).connect(yanki); } else u = u.connect(G);
    G.gain.value = g; u.connect(radyo ? telsizG : konus); s.start(t); if (x === undefined) { fx.gain.setTargetAtTime(.5, t, .06); this.kisT = t + b.duration; s.onended = () => { if (ac.currentTime >= this.kisT - .1 || s.dur) fx.gain.setTargetAtTime(1, ac.currentTime, .25); }; } return s;
  },
  sozDuzey(v) { if (konus) konus.gain.setTargetAtTime(v * 1.15, ac.currentTime, .05); },
  duzey(v) { if (ana) ana.gain.setTargetAtTime(v, ac.currentTime, .05); },
  uyu(u) { if (ac) (u ? ac.suspend() : ac.resume()).catch(() => { }); },
  /** arayüz ve oyuncunun kendi sesi */
  cal(ad, g = 1, { hiz = 1, pan = 0, yan = 0, bogu = 0, gecik = 0 } = {}) {
    const k = buf[ad]; if (!k || ac.state !== 'running' || g < .004) return; const t = ac.currentTime + gecik; if (canli > 42 && g < .5) return; if (t - (son[ad] || 0) < .018) return; son[ad] = t;
    const s = ac.createBufferSource(); s.buffer = k.b; s.playbackRate.value = hiz * rnd(.965, 1.035); const G = ac.createGain(); G.gain.value = g; let u = s; if (bogu) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = bogu; u = u.connect(f); } u = u.connect(G); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -.85, .85); u = u.connect(p); } u.connect(fx); if (yan) { const y = ac.createGain(); y.gain.value = yan; G.connect(y).connect(yanki); } s.start(t, k.bas); canli++; s.onended = () => { canli--; }; return s;
  },
  /** dünyadaki bir noktadan gelen ses */
  yer(ad, x, z, g = 1, { yakin = 4, uzak = 38, yan = .12, hiz = 1, engel = false } = {}) { const dx = x - D.x, dz = z - D.z, d = Math.hypot(dx, dz); if (d > uzak * 1.6) return; const k = yakin / Math.max(yakin, d), s = clamp(1 - (d - uzak) / (uzak * .6), 0, 1); return this.cal(ad, g * Math.pow(k, .8) * s, { pan: (D.yaw === undefined ? dx : dz * Math.sin(D.yaw) - dx * Math.cos(D.yaw)) / 14, yan: yan * (1 + d / 18), hiz, bogu: engel ? 1100 : d > 16 ? clamp(16000 - d * 260, 2200, 16000) : 0 }); },
  /** ayak sesi. x verilmezse oyuncunun kendi adımı; aynı anda basanların sesi üst üste binmez */
  adim(ad, g, x, z, uzak = 14) { g *= (kayit.ayar.adim ?? 1) * (ad === 'ot' ? .7 : 1) /* çalı kayıtları daha yüksek */; if (!g || !ac) return; ad += Math.random() * 5 | 0; if (x === undefined) { this.cal(ad, g); return; } if (ac.currentTime < (this.adT || 0)) return; if (Math.hypot(x - D.x, z - D.z) < uzak * 1.6) this.adT = ac.currentTime + .1; this.yer(ad, x, z, g, { yakin: 3, uzak }); },
  atis(tip, x, z, ben, engel, hiz = 1) {
    const v = { karabina: 3, ak: 3, susturuculu: 4, makineli: 3, tabanca: 3, pompali: 2, keskin: 2, lmg: 3, kompakt: 3, uclu: 3, agirmak: 3, mikro: 3, altipatlar: 3, yari: 2, otopompa: 2, bombaatar: 2, roketatar: 2, ark: 3, ray: 2, percin: 3 }[tip] || 1, ad = (tip === 'lmg' ? 'ak' : tip === 'roketatar' ? 'bombaatar' : tip) + (Math.random() * v | 0), g = { susturuculu: .5, makineli: .72, tabanca: .72, pompali: 1.05, keskin: 1.1, lmg: .85, mikro: .62, altipatlar: 1, yari: 1, otopompa: 1, bombaatar: .95, agirmak: .95, roketatar: 1.1, ark: .8, ray: 1.1, percin: .9 }[tip] || .85, h = tip === 'lmg' ? .88 : tip === 'roketatar' ? .7 : hiz;
    if (ben) this.cal(ad, g, { yan: tip === 'susturuculu' ? .08 : .26, hiz: h }); else { const d = Math.hypot(x - D.x, z - D.z); this.yer(ad, x, z, g * .95, { yakin: 6, uzak: 60, yan: .3, hiz: h, engel }); if (d > 20 && tip !== 'susturuculu') this.yer('uzak' + (Math.random() * 2 | 0), x, z, .5, { yakin: 9, uzak: 80, yan: .3 }); }
  },
  cinla() { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = 3650; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0004, t + 2.2); o.connect(g).connect(bas); o.start(t); o.stop(t + 2.3); ana.gain.cancelScheduledValues(t); ana.gain.setValueAtTime(kayit.ayar.ses * .25, t); ana.gain.linearRampToValueAtTime(kayit.ayar.ses, t + 1.8); },
  bip(f = 900, s = .06, g = .05) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), k = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0005, t + s); o.connect(k).connect(fx); o.start(t); o.stop(t + s + .02); }
};
