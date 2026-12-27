// Engeller (döndürülmüş kutular), ışın, daire itme, görüş ve yol bulma
import { clamp } from './cekirdek.js';
export class Fizik {
  constructor(w, d) { this.e = []; this.w = w; this.d = d; this.sis = []; this.H = .5; this.nx = Math.ceil(w / this.H); this.nz = Math.ceil(d / this.H); }
  /** x,z merkez; hw,hd yarı ölçü; a açı; y0,h düşey aralık */
  ekle(x, z, hw, hd, h, o = {}) { const a = o.a || 0, b = { x, z, hw, hd, h, y0: 0, tip: 'beton', c: Math.cos(a), s: Math.sin(a), r: Math.hypot(hw, hd), ...o }; this.e.push(b); this.kirli = 1; return b; }
  cikar(b) { const i = this.e.indexOf(b); if (i >= 0) this.e.splice(i, 1); this.kirli = 1; if (this.izgara) this.tara(b.x, b.z, b.r + 1); }
  /** kalabalık haritada (orman) yalnız yakındaki engeller: 4 metrelik kareler. Az engelde dizinin kendisi */
  yakin(x0, z0, x1, z1) {
    if (this.e.length < 260) return this.e; const K = 4, gx = Math.ceil(this.w / K) + 6; if (this.kirli || !this.kova) { this.kirli = 0; this.kova = new Map; this.damga = 0; for (const b of this.e) { b.dm = 0; for (let i = Math.floor((b.x - b.r + this.w / 2) / K); i <= (b.x + b.r + this.w / 2) / K; i++) for (let j = Math.floor((b.z - b.r + this.d / 2) / K); j <= (b.z + b.r + this.d / 2) / K; j++) { const k = (j + 3) * gx + i + 3; (this.kova.get(k) ?? this.kova.set(k, []).get(k)).push(b); } } }
    const L = [], s = ++this.damga, a = Math.floor((Math.min(x0, x1) + this.w / 2) / K), b = Math.floor((Math.max(x0, x1) + this.w / 2) / K), c = Math.floor((Math.min(z0, z1) + this.d / 2) / K), d = Math.floor((Math.max(z0, z1) + this.d / 2) / K); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const q = this.kova.get((j + 3) * gx + i + 3); if (q) for (const e of q) if (e.dm !== s) { e.dm = s; L.push(e); } } return L;
  }
  /** ışın: en yakın engel; {t, e, nx, ny, nz}. cam: 1 ise cam bölmeler görülmez */
  isin(ox, oy, oz, dx, dy, dz, max, atla, cam) {
    let en = max, R = null;
    for (const b of this.yakin(ox, oz, ox + dx * max, oz + dz * max)) {
      const rx = b.x - ox, rz = b.z - oz, h2 = dx * dx + dz * dz, pr = h2 > 0 ? clamp((rx * dx + rz * dz) / h2, 0, en) : 0, ex = rx - dx * pr, ez = rz - dz * pr; if (ex * ex + ez * ez > b.r * b.r || b === atla || b.gecir || cam && b.saydam) continue;
      const px = -rx * b.c + rz * b.s, pz = -rx * b.s - rz * b.c, qx = dx * b.c - dz * b.s, qz = dx * b.s + dz * b.c; let t0 = 0, t1 = en, n = 0, sg = 0;
      const dil = (p, q, h, id) => { if (Math.abs(q) < 1e-9) return Math.abs(p) <= h; let a = (-h - p) / q, c = (h - p) / q, s = -1; if (a > c) { const k = a; a = c; c = k; s = 1; } if (a > t0) { t0 = a; n = id; sg = s; } if (c < t1) t1 = c; return t0 <= t1; };
      const my = (b.y0 + b.h) / 2, hy = (b.h - b.y0) / 2; if (!dil(px, qx, b.hw, 1) || !dil(pz, qz, b.hd, 2) || !dil(oy - my, dy, hy, 3)) continue;
      if (n && t0 < en) { en = t0; R = { t: t0, e: b, nx: n === 1 ? sg * b.c : n === 2 ? sg * b.s : 0, ny: n === 3 ? sg : 0, nz: n === 1 ? -sg * b.s : n === 2 ? sg * b.c : 0 }; }
    } return R;
  }
  /** daireyi engellerin dışına iter; [x,z,çarptı] */
  it(x, z, r, y = .4) {
    let c = false; const Y = this.yakin(x - r - .5, z - r - .5, x + r + .5, z + r + .5); for (let k = 0; k < 3; k++) { let oldu = false; for (const b of Y) {
      if (b.h < y || b.y0 > 1.5 || b.gecilir) continue; const rx = x - b.x, rz = z - b.z; if (rx * rx + rz * rz > (b.r + r) ** 2) continue;
      const lx = rx * b.c - rz * b.s, lz = rx * b.s + rz * b.c, qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd); let ex = lx - qx, ez = lz - qz, m = Math.hypot(ex, ez), it;
      if (m >= r) continue; if (m < 1e-6) { const ax = b.hw - Math.abs(lx), az = b.hd - Math.abs(lz); if (ax < az) { ex = Math.sign(lx) || 1; ez = 0; it = ax + r; } else { ex = 0; ez = Math.sign(lz) || 1; it = az + r; } } else { ex /= m; ez /= m; it = r - m; }
      x += (ex * b.c + ez * b.s) * it; z += (-ex * b.s + ez * b.c) * it; oldu = c = true; } if (!oldu) break; }
    return [clamp(x, -this.w / 2 + r, this.w / 2 - r), clamp(z, -this.d / 2 + r, this.d / 2 - r), c];
  }
  /** görüş hattı: siperler ve sis */
  gorur(ax, ay, az, bx, by, bz, sisli = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1; if (this.isin(ax, ay, az, dx / l, dy / l, dz / l, l - .05, undefined, 1)) return false;
    if (sisli) for (const s of this.sis) { if (s.r < .8) continue; const t = clamp(((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = ax + dx * t - s.x, ez = az + dz * t - s.z; if (ex * ex + ez * ez < (s.r * .82) ** 2) return false; } return true;
  }
  // --- yol bulma
  hucre(x, z) { return [clamp((x + this.w / 2) / this.H | 0, 0, this.nx - 1), clamp((z + this.d / 2) / this.H | 0, 0, this.nz - 1)]; }
  yer(i) { return [(i % this.nx + .5) * this.H - this.w / 2, ((i / this.nx | 0) + .5) * this.H - this.d / 2]; }
  dolu(x, z, r = .4) { if (Math.abs(x) > this.w / 2 - r || Math.abs(z) > this.d / 2 - r) return true; for (const b of this.yakin(x - r, z - r, x + r, z + r)) { if (b.h < .4 || b.y0 > 1.5 || b.gecilir) continue; const rx = x - b.x, rz = z - b.z; if (rx * rx + rz * rz > (b.r + r) ** 2) continue; const lx = Math.abs(rx * b.c - rz * b.s) - b.hw, lz = Math.abs(rx * b.s + rz * b.c) - b.hd; if (Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) < r) return true; } return false; }
  tara(x, z, r) { if (x === undefined) this.kirli = 1;  const [a, b] = x === undefined ? [0, 0] : this.hucre(x - r, z - r), [c, d] = x === undefined ? [this.nx - 1, this.nz - 1] : this.hucre(x + r, z + r); this.izgara ??= new Uint8Array(this.nx * this.nz); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { const k = j * this.nx + i, [px, pz] = this.yer(k); this.izgara[k] = this.dolu(px, pz) ? 1 : 0; } }
  bosHucre(x, z) { const [i, j] = this.hucre(x, z); if (!this.izgara[j * this.nx + i]) return j * this.nx + i; for (let r = 1; r < 10; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const X = i + a, Z = j + b; if (X >= 0 && Z >= 0 && X < this.nx && Z < this.nz && !this.izgara[Z * this.nx + X]) return Z * this.nx + X; } return -1; }
  yol(ax, az, bx, bz, ceza) {
    const nx = this.nx, N = nx * this.nz, A = this.bosHucre(ax, az), B = this.bosHucre(bx, bz); if (A < 0 || B < 0) return null; this.G ??= new Float32Array(N); this.K ??= new Int32Array(N); this.G.fill(1e9); const G = this.G, K = this.K, Y = [], bX = B % nx, bZ = B / nx | 0;
    const h = i => { const a = Math.abs(i % nx - bX), b = Math.abs((i / nx | 0) - bZ); return Math.max(a, b) + .414 * Math.min(a, b); };
    const at = (i, f) => { let c = Y.length; Y.push([f, i]); while (c) { const p = c - 1 >> 1; if (Y[p][0] <= f) break; Y[c] = Y[p]; c = p; } Y[c] = [f, i]; }, al = () => { const u = Y[0], s = Y.pop(); if (Y.length) { let c = 0; for (; ;) { let k = 2 * c + 1; if (k >= Y.length) break; if (k + 1 < Y.length && Y[k + 1][0] < Y[k][0]) k++; if (Y[k][0] >= s[0]) break; Y[c] = Y[k]; c = k; } Y[c] = s; } return u; };
    G[A] = 0; K[A] = -1; at(A, h(A)); let say = 0, bul = false;
    while (Y.length && say++ < 9000) { const [f, i] = al(); if (i === B) { bul = true; break; } if (f > G[i] + h(i) + .01) continue; const x = i % nx, z = i / nx | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const X = x + a, Z = z + b, j = Z * nx + X; if (X < 0 || Z < 0 || X >= nx || Z >= this.nz || this.izgara[j] || (a && b && (this.izgara[z * nx + X] || this.izgara[Z * nx + x]))) continue; const g = G[i] + (a && b ? 1.414 : 1) * (1 + (ceza ? ceza[j] : 0)); if (g < G[j] - .001) { G[j] = g; K[j] = i; at(j, g + h(j)); } } }
    if (!bul) return null; const P = []; for (let i = B; i >= 0; i = K[i]) P.push(this.yer(i)); P.reverse();
    const S = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 14); while (j > i + 1 && !this.duzYol(P[i], P[j])) j--; S.push(P[j]); i = j; } return S;
  }
  duzYol(a, b) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .3); for (let i = 1; i < n; i++) { const t = i / n, [x, z] = this.hucre(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (this.izgara[z * this.nx + x]) return false; } return true; }
  /** siper noktaları: engel kenarlarında ayakta durulabilen yerler */
  siperler() { const S = []; for (const b of this.e) { if (b.h < .75 || b.y0 > .2 || b.gecilir || b.siperYok) continue; const L = [], k = .62; for (const s of [-1, 1]) { for (let u = -b.hw + .35; u <= b.hw - .3 || u === -b.hw + .35; u += 1.1) L.push([u, s * (b.hd + k), 0, -s]); for (let u = -b.hd + .35; u <= b.hd - .3 || u === -b.hd + .35; u += 1.1) L.push([s * (b.hw + k), u, -s, 0]); }
      for (const [u, v, nx, nz] of L) { const x = b.x + u * b.c + v * b.s, z = b.z - u * b.s + v * b.c; if (!this.dolu(x, z, .42)) S.push({ x, z, nx: nx * b.c + nz * b.s, nz: -nx * b.s + nz * b.c, alcak: b.h < 1.35 }); } } return S; }
}
