// Oyunun kendi yatay klavyesi. Telefon dik tutulurken oyun CSS ile yan çevrilir ama sistem klavyesi çevrilemez, yatayda da ekranın yarısını kaplar.
// Dokunmatikte yazı alanı <input> değil <button> olarak çizilir: sistem klavyesi hiç açılmaz.
import { $ } from './cekirdek.js';
import { ses } from './ses.js';
const kac = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), buyut = s => s.toLocaleUpperCase('tr');
const AD = ['1234567890', 'qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'], KOD = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
let K = null;
/** yazı alanı: değeri her iki hâlde de .value ile okunur */
export const alan = (id, dokun, deger, yer, ek) => dokun ? `<button type="button" class="yaz${deger ? '' : ' bos'}" id="${id}" value="${kac(deger)}" data-yer="${kac(yer)}">${kac(deger || yer)}</button>` : `<input id="${id}" value="${kac(deger)}" placeholder="${kac(yer)}" autocomplete="off" ${ek}>`;
export const klavyeKapat = () => { if (!K) return; const k = K; K = null; clearInterval(k.sil); removeEventListener('keydown', k.tus, true); k.d.remove(); };
/** hedef: alan() düğmesi. boy: en çok harf, kod: yalnızca büyük harf ve rakam, temiz: yapıştırılan yazıyı süzer */
export function klavyeAc(hedef, { baslik, boy, kod = false, temiz = s => s.replace(/\s+/g, ' ').slice(0, boy) }) {
  klavyeKapat(); const d = document.createElement('div'), k = K = { d, sil: 0 }; let v = hedef.value, ust = !kod && !v;
  const harf = c => `<button type="button" data-h="${c}">${c}</button>`, S = kod ? KOD : AD;
  d.id = 'klavye'; d.className = kod ? 'kodlu' : ''; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', baslik);
  d.innerHTML = `<div class="kust"><span>${baslik}</span><output aria-live="polite"></output>${navigator.clipboard?.readText ? '<button type="button" class="yan" data-i="yap">Yapıştır</button>' : ''}<button type="button" class="tamam" data-i="tamam">Tamam</button></div>${S.map((s, i) => `<div class="ks">${i === 3 && !kod ? '<button type="button" class="gen" data-i="ust" aria-label="Büyük harf"><svg viewBox="0 0 24 24"><path d="M12 4l8 8h-4v7H8v-7H4z"/></svg></button>' : ''}${[...s].map(harf).join('')}${i === 3 ? '<button type="button" class="gen" data-i="sil" aria-label="Sil"><svg viewBox="0 0 24 24"><path d="M9 5h12v14H9l-6-7zM12 9l6 6M18 9l-6 6"/></svg></button>' : ''}</div>`).join('')}${kod ? '' : '<div class="ks"><button type="button" class="bosluk" data-h=" ">Boşluk</button></div>'}`;
  const o = d.querySelector('output'), H = [...d.querySelectorAll('[data-h]')].filter(b => b.dataset.h !== ' '), ustB = d.querySelector('[data-i=ust]');
  const goster = () => { o.innerHTML = `${kac(v)}<i></i>${v ? '' : `<em>${kac(hedef.dataset.yer)}</em>`}`; if (!kod) { for (const b of H) b.textContent = ust ? buyut(b.dataset.h) : b.dataset.h; ustB.classList.toggle('acik', ust); } };
  const yaz = c => { if (v.length >= boy) return; v += ust ? buyut(c) : c; ust = !kod && c === ' '; goster(); };
  const sil = () => { v = v.slice(0, -1); if (!v && !kod) ust = true; goster(); };
  const bitir = () => { v = v.trim(); hedef.value = v; hedef.textContent = v || hedef.dataset.yer; hedef.classList.toggle('bos', !v); klavyeKapat(); };
  const bas = b => { ses.cal('tik', .3); if (b.dataset.h) yaz(b.dataset.h); else if (b.dataset.i === 'ust') { ust = !ust; goster(); } else if (b.dataset.i === 'sil') { sil(); clearInterval(k.sil); let n = 0; k.sil = setInterval(() => { if (++n > 4) sil(); }, 90); } };
  const birak = () => clearInterval(k.sil), dokunusla = b => b && !['tamam', 'yap'].includes(b.dataset.i);
  // harfler parmak değer değmez yazılır; Tamam ve boşluğa dokunma tıklamayla biter, yoksa aynı dokunuş alttaki düğmeye de basar
  d.onpointerdown = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!dokunusla(b)) return; e.preventDefault(); if (e.button) return; bas(b); };
  d.onpointerup = d.onpointercancel = birak;
  d.onclick = async e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (e.target === d) { bitir(); return; } if (!b) return;
    if (b.dataset.i === 'tamam') { ses.cal('tik', .5); bitir(); } else if (b.dataset.i === 'yap') { try { const y = await navigator.clipboard.readText(); if (K === k && temiz(y)) { v = temiz(y); goster(); } } catch { } } else if (e.detail === 0) { bas(b); birak(); }
  };
  // telefona bağlı gerçek klavye de çalışır
  k.tus = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return; e.stopPropagation(); if (e.key === 'Enter' && e.target.closest?.('#klavye') && !e.target.closest('.tamam')) return; if (e.key === ' ' && e.target.closest?.('#klavye button')) return; e.preventDefault(); if (e.key === 'Enter' || e.key === 'Escape') bitir(); else if (e.key === 'Backspace') sil(); else if (e.key.length === 1 && v.length < boy) { const y = kod ? temiz(e.key) : e.key; if (y) { v += y; ust = false; goster(); } } };
  addEventListener('keydown', k.tus, true); goster(); $('#alan').append(d);
}
/** ayarlardaki seçim listesi. L: [[değer, ad]], sec: şimdiki değer, f(değer, ad) seçilince çağrılır */
export function listeAc(baslik, L, sec, f) {
  klavyeKapat(); const d = document.createElement('div'), k = K = { d, sil: 0 }; d.id = 'liste'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', baslik);
  d.innerHTML = `<div><h2>${baslik}</h2>${L.map(([v, ad], i) => `<button type="button" class="btn${String(v) === String(sec) ? ' sec' : ''}" data-i="${i}">${ad}</button>`).join('')}</div>`;
  d.onpointerdown = e => e.stopPropagation(); d.onclick = e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b && e.target !== d) return; ses.cal('tik', .5); klavyeKapat(); if (b) f(...L[b.dataset.i]); };
  k.tus = e => { if (e.key !== 'Escape') return; e.stopPropagation(); klavyeKapat(); }; addEventListener('keydown', k.tus, true); $('#alan').append(d);
}
