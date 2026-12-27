// Modüllerin paylaştığı oyun durumu
import { clamp, kayit, uz } from './cekirdek.js';
export const W = {
  dusman: [], dost: [], ag: null, gorR: [12, 8], hedef: [], bomba: [], bekle: [], t: 0, sarsinti: 0,
  sonra(s, f) { this.bekle.push({ t: this.t + s, f }); },
  sars(g) { if (kayit.ayar.sars) this.sarsinti = Math.min(1.4, this.sarsinti + g); },
  /** ses duyuldu: düşmanlar tepki verir */
  gurultu(x, z, r, kim) { if (this.hayatta) r = this.hayatta.gurultu(x, z, r, kim); if (kim && kim.taraf === 'dusman') r *= .5; for (const d of this.dusman) if (!d.oldu && uz(x, z, d.x, d.z) < r) d.duy(x, z, kim); },
  /** kaynakla oyuncu arasında yüksek duvar var mı (ses boğuklaşır) */
  duyum(k) { const o = this.oyuncu; return !this.harita.f.gorur(k.x, 2, k.z, o.x, 2, o.z, false); },
  zaman(dt) { this.t += dt; for (let i = this.bekle.length; i--;) if (this.bekle[i].t <= this.t) { const f = this.bekle[i].f; this.bekle.splice(i, 1); f(); } }
};
