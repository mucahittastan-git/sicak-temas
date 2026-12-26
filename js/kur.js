// "Uygulamayı ekle": tarayıcı izin veriyorsa tek dokunuşla kurar, vermiyorsa cihaza uygun adımları gösterir
export const ADRES = 'https://mucahittastan-git.github.io/sicak-temas/';
/** oyunun kendi adresi açılınca true yapılır */
const YAYINDA = true;
const mm = q => matchMedia(q).matches, ua = navigator.userAgent;
export const ios = /iPhone|iPad|iPod/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, android = /Android/.test(ua);
const cerceve = (() => { try { return window.top !== window; } catch { return true; } })(), apk = /; wv\)/.test(ua) || location.hostname.endsWith('.local') || location.hostname === 'oyun.gecebaskini';
let istem = null, kurulu = false, dinle = () => { };
/** oyun zaten uygulama olarak mı açık */
export const uygulamaMi = () => apk && !cerceve || kurulu || navigator.standalone === true || mm('(display-mode:standalone)') || !cerceve && !document.fullscreenElement && mm('(display-mode:fullscreen)');
export const kendiAdresi = () => !cerceve && location.protocol === 'https:' && location.hostname !== 'claude.ai';
export const degisince = f => { dinle = f; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; dinle(); }); addEventListener('appinstalled', () => { kurulu = true; istem = null; dinle(); });
/** true: kurulum penceresi açıldı. false: adımlar gösterilmeli */
export async function dogrudanKur() { if (!istem) return false; const e = istem; istem = null; e.prompt(); try { await e.userChoice; } catch { } dinle(); return true; }
export function adimlar() {
  if (!kendiAdresi() && !YAYINDA) return { yazi: 'Oyun şu an Claude’un içinde açık, telefona buradan kurulamaz. Kendi web adresi henüz yayında değil. Android’de APK dosyasını kullanabilirsin.', L: [] };
  if (!kendiAdresi()) return { yazi: 'Bu sayfa başka bir uygulamanın içinde açıldığı için telefona buradan kurulamaz. Oyunu kendi adresinde aç, sonra aynı düğmeye orada bas.', L: [], ac: ADRES };
  if (ios) return { yazi: 'iPhone ve iPad’de kurulum Safari’den yapılır, 10 saniye sürer.', L: ['Alttaki ya da üstteki <b>Paylaş</b> simgesine dokun (yukarı oklu kutu).', 'Listeden <b>Ana Ekrana Ekle</b>’yi seç.', '<b>Ekle</b>’ye bas. Oyun ana ekranında simge olarak durur ve tam ekran açılır.'] };
  if (android) return { yazi: 'Tarayıcın kurulum penceresini kendiliğinden açmadı. Menüden ekleyebilirsin.', L: ['Tarayıcının <b>⋮</b> menüsünü aç.', '<b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>’yi seç.', 'Onayla. Oyun simgesinden tam ekran ve yatay açılır.'], apk: 1 };
  return { yazi: 'Bilgisayarda Chrome ya da Edge ile kurabilirsin.', L: ['Adres çubuğunun sağındaki <b>yükle</b> simgesine tıkla.', 'Telefonda kurmak için bu adresi telefonunun tarayıcısında aç.'] };
}
