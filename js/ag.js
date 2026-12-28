// Arkadaşla oyun: PeerJS ile cihazdan cihaza bağlantı. Odayı kuran ev sahibidir, herkes ona bağlanır.
import { W } from './dunya.js';
import { clamp, kayit } from './cekirdek.js';
import { benimKod, kodTemizle } from './kiyafet.js';
const HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ON = 'sicaktemas5-', AZAMI = 4;
const say = (v, a, b, y = 0) => Number.isFinite(v) ? clamp(v, a, b) : y, AGV = 11 /* ileti biçimi değişince artar */, temizAd = s => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 12) || 'Oyuncu';
export const KOD_BOY = 5, kodTemiz = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, KOD_BOY);
/** tarayıcı ve sayfa bu bağlantıya izin veriyor mu */
/** karşı taraf yetişemiyorsa eski durumlar kuyrukta birikmesin; nasılsa yenisi gelir */
const dolu = c => (c?.bufferSize || 0) > 8 || (c?.dataChannel?.bufferedAmount || 0) > 96e3;
export const agOlur = () => { try { if (window.top !== window) return false; } catch { return false; } return !!window.RTCPeerConnection && /^https?:$/.test(location.protocol); };
/** yalnız ev sahibinin gönderebileceği iletiler; misafirden gelirse atılır */
const EV_ILETI = new Set(['oy', 'kabul', 'basla', 'bit', 'cik', 'D', 'sk', 'eol', 'esya', 'oda', 'surum']);
let peer, evR, evD, sayac; const mis = new Map();
const kutup = () => { const m = /[?&]ag=(\d+)/.exec(location.search); return m ? { host: 'localhost', port: +m[1], path: '/', secure: false, config: { iceServers: [] } } : {}; };
const kitap = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('kitap')); document.head.append(s); });
const HATA = { 'peer-unavailable': 'Bu kodla açık bir oda yok. Kodu kontrol et.', network: 'Eşleştirme sunucusuna ulaşılamadı. İnternetini kontrol et.', 'server-error': 'Eşleştirme sunucusu yanıt vermiyor. Birazdan yeniden dene.', 'socket-error': 'Eşleştirme sunucusuna ulaşılamadı.', 'browser-incompatible': 'Bu tarayıcı çevrim içi oyunu desteklemiyor.', webrtc: 'İki cihaz birbirine bağlanamadı. Farklı bir ağ dene.' };
const hataYaz = e => HATA[e?.type] || (e?.message === 'kitap' ? 'Bağlantı dosyası yüklenemedi. İnternetini kontrol et.' : 'Bağlantı kurulamadı. Yeniden dene.');
export const ag = {
  rol: null, ben: 0, kod: '', sonKod: '', EV_ILETI, z: 1, basM: null, oy: [], mod: 'duello', harita: 'poligon', oyunda: false, dinle: {}, sonD: {},
  get bagli() { return !!this.rol; },
  /** yeni oda; kodu döndürür */
  async kur() {
    this.kapat(); await kitap(); for (let d = 0; d < 4; d++) { const kod = Array.from({ length: KOD_BOY }, () => HARF[Math.random() * HARF.length | 0]).join(''); try { peer = await new Promise((ok, no) => { const p = new Peer(ON + kod, kutup()); p.once('open', () => ok(p)); p.once('error', e => { p.destroy(); no(e); }); setTimeout(() => no({ type: 'network' }), 12000); }); this.kod = kod; break; } catch (e) { if (e.type !== 'unavailable-id') throw new Error(hataYaz(e)); } } if (!peer) throw new Error(hataYaz());
    this.rol = 'ev'; this.ben = 0; this.oy = [{ id: 0, ad: temizAd(kayit.ad), kar: benimKod() }]; peer.on('connection', c => this.gelen(c)); peer.on('disconnected', () => { try { peer?.reconnect(); } catch { } }); peer.on('error', () => { }); this.saat(); return this.kod;
  },
  async katil(kod) {
    this.kapat(); kod = kodTemiz(kod); if (kod.length !== KOD_BOY) throw new Error('Oda kodu 5 harf ya da rakamdır.'); await kitap(); const p = peer = new Peer(kutup());
    try { await new Promise((ok, no) => { p.on('error', no); setTimeout(() => no({ type: 'webrtc' }), 20000); p.once('open', () => { evR = p.connect(ON + kod, { label: 'r', reliable: true, serialization: 'json' }); evR.on('open', () => { evD = p.connect(ON + kod, { label: 'd', reliable: false, serialization: 'json', metadata: { } }); evD.on('data', m => this.al(m, 0, true)); evR.send({ t: 'gir', ad: temizAd(kayit.ad), kar: benimKod(), v: AGV }); }); evR.on('data', m => { this.al(m, 0); if (m?.t === 'kabul') m.v === AGV ? ok() : no({ message: 'surum' }); if (m?.t === 'dolu' || m?.t === 'surum') no({ message: m.t }); }); evR.on('close', () => this.koptu()); }); }); } catch (e) { this.kapat(); throw new Error(e.message === 'surum' ? 'Oyun sürümleriniz farklı. İkiniz de oyunu kapatıp yeniden açın.' : e.message === 'dolu' ? 'Oda dolu, en çok 4 kişi oynayabilir.' : hataYaz(e)); }
    this.rol = 'misafir'; this.kod = this.sonKod = kod; this.saat();
  },
  gelen(c) {
    c.on('open', () => { const es = [...mis.values()].find(m => m.peer === c.peer); if (c.label === 'd') { if (es) { es.d = c; c.on('data', m => this.al(m, es.id, true)); } else c.close(); return; }
      c.on('data', m => { const k = [...mis.values()].find(x => x.r === c); if (!k) { if (m?.t !== 'gir') return; if (m.v !== AGV) { c.send({ t: 'surum' }); setTimeout(() => c.close(), 500); return; } let id = 1; while (mis.has(id)) id++; if (id >= AZAMI) { c.send({ t: 'dolu' }); setTimeout(() => c.close(), 500); return; } mis.set(id, { id, r: c, peer: c.peer, son: performance.now() }); this.oy.push({ id, ad: temizAd(m.ad), kar: kodTemizle(m.kar) }); c.send({ t: 'kabul', v: AGV, ben: id, oy: this.oy, mod: this.mod, harita: this.harita, z: this.z }); this.yolla({ t: 'oy', oy: this.oy }); this.dinle.oy?.(); if (this.oyunda) this.dinle.gecGelen?.(id); return; } this.al(m, k.id); }); c.on('close', () => { const k = [...mis.values()].find(x => x.r === c); if (k) this.cikar(k.id); }); });
  },
  cikar(id) { const m = mis.get(id); if (!m) return; mis.delete(id); try { m.r.close(); m.d?.close(); } catch { } this.oy = this.oy.filter(o => o.id !== id); this.yolla({ t: 'cik', id }); this.yolla({ t: 'oy', oy: this.oy }); this.dinle.cik?.({ id }); this.dinle.oy?.(); },
  /** gelen ileti: k gönderen. Ev sahibi, başkasını ilgilendireni aktarır */
  al(m, k, hizli) {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (this.rol === 'ev') { const e = mis.get(k); if (!e) return; e.son = performance.now(); m.k = k; if (EV_ILETI.has(m.t)) return; if (m.t === 'nb') return; if (m.t === 'kar') { this.karYaz(k, m.kar); return; } if (m.he === undefined || m.he > 0) for (const [id, x] of mis) if (id !== k && (m.he === undefined || m.he === id)) this.tek(x, m, hizli); if (m.he > 0) return; }
    else { this.sonEv = performance.now(); if (m.t === 'nb') return; if (m.t === 'kabul') { this.ben = m.ben | 0; this.oyAl(m.oy); this.oda(m); } if (m.t === 'oy') { this.oyAl(m.oy); this.dinle.oy?.(); return; } if (m.t === 'oda') { this.oda(m); this.dinle.oy?.(); return; } }
    if (hizli) { const a = m.t + (m.k ?? 0); if (m.n <= (this.sonD[a] ?? -1)) return; this.sonD[a] = m.n; } this.dinle[m.t]?.(m);
  },
  oyAl(L) { if (Array.isArray(L)) this.oy = L.slice(0, AZAMI).map(o => ({ id: o.id | 0, ad: temizAd(o.ad), kar: kodTemizle(o.kar) })); }, oda(m) { if (/^[a-z]{3,9}$/.test(m.mod)) this.mod = m.mod; if (/^[a-z0-9]{2,9}$/.test(m.harita)) this.harita = m.harita; if (m.z !== undefined) this.z = say(m.z, 0, 2, 1) | 0; },
  tek(x, m, hizli) { const c = hizli && x.d?.open ? x.d : x.r; if (hizli && dolu(c)) return; try { if (c?.open) c.send(m); } catch { } },
  /** güvenilir ileti; he: yalnız o oyuncuya */
  yolla(m) { if (this.rol === 'ev') { m.k ??= 0; for (const [id, x] of mis) if (m.he === undefined || m.he === id) this.tek(x, m); } else if (evR?.open) try { evR.send(m); } catch { } },
  /** karakterim değişti: ev sahibi üye listesini yeniden dağıtır */
  karYolla() { if (this.rol === 'ev') this.karYaz(0, benimKod()); else if (this.rol) this.yolla({ t: 'kar', kar: benimKod() }); },
  karYaz(id, kar) { const o = this.oy.find(o => o.id === id); if (!o) return; o.kar = kodTemizle(kar); this.yolla({ t: 'oy', oy: this.oy }); this.dinle.oy?.(); },
  /** oyuncunun kıyafet kodu; '' operatör */
  kar(id) { return this.oy.find(o => o.id === id)?.kar || ''; },
  /** sık giden durum; kaybolursa sonraki yeter */
  hizli(m) { m.n = this.no = (this.no || 0) + 1; if (this.rol === 'ev') { m.k = 0; for (const x of mis.values()) this.tek(x, m, true); } else { const c = evD?.open ? evD : evR; if (c?.open && !dolu(c)) try { c.send(m); } catch { } } },
  odaYaz(mod, harita, z = this.z) { this.mod = mod; this.harita = harita; this.z = z; this.yolla({ t: 'oda', mod, harita, z }); },
  saat() { clearInterval(sayac); this.sonEv = this.sonTik = performance.now(); sayac = setInterval(() => { const t = performance.now(), uyudu = t - this.sonTik > 6000; this.sonTik = t; if (uyudu) { this.sonEv = t; for (const x of mis.values()) x.son = t; } /* arka planda duran sekme uyanınca karşıdakileri hemen kopmuş sayma */ if (this.rol === 'ev') { if (peer?.disconnected && !peer.destroyed) try { peer.reconnect(); } catch { } this.yolla({ t: 'nb' }); for (const [id, x] of [...mis]) if (t - x.son > 20000) this.cikar(id); } else { this.yolla({ t: 'nb' }); if (t - this.sonEv > 25000) this.koptu(); } }, 1500); },
  koptu() { if (this.rol !== 'misafir') return; this.kapat(); this.dinle.koptu?.(); },
  kapat() { clearInterval(sayac); this.rol = null; this.oyunda = false; this.kod = ''; this.oy = []; this.sonD = {}; this.no = 0; this.basM = null; mis.clear(); evR = evD = null; try { peer?.destroy(); } catch { } peer = null; },
  ad(id) { return this.oy.find(o => o.id === id)?.ad || 'Oyuncu'; }, say
};
addEventListener('pagehide', () => { if (ag.rol) ag.kapat(); }); // sekme kapanınca oda hemen haber alsın
