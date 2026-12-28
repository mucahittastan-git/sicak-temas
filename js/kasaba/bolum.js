// "Kasaba Katili": Tozkuyu kasabasında geçen robot bölümü. Adımların biçimi bolumler.js başında yazılı.
// Burada yalnız metin ve yer var; robotlar, baş düşman ve sesler kasaba/kur.js ile oynanınca iner (KB onun doldurduğu işler)
import { PI } from '../cekirdek.js';
import { W } from '../dunya.js';
import { yakin, ikili, yanyana, de } from '../bolumler.js';

export const KB = {};
const N_ = 'rNobet', G_ = 'rGozcu', A_ = 'rAgir', Y_ = 'rYari', B_ = 'rBicak', DUR = { dur: 1 };

export const KASABA_BOLUM = [
  { id: 'kk1', ad: 'Kasaba Katili', yer: 'Tozkuyu kasabası, akşamüstü', harita: 'kk1', isik: 'kasaba', zor: .5, silah: [['karabina'], ['tabanca']], bomba: 3,
    yazi: 'Meridyen’in kayıtlarında üstü çizilmemiş tek bir yer kaldı: Tozkuyu. Dört yüz on iki kişi yaşıyordu, üç haftadır kimseden haber yok. Kasabaya gir, ne olduğunu öğren.',
    dosya: [[-10.4, -14.2, 'Kahvecinin defteri: "Atölyeye protez taktırmaya giden döndü ama bizi tanımadı. Ayak sesinden biliyoruz artık, demir gibi basıyorlar."'], [24.6, -28.6, 'Bakım fişi: "Bekçi birimi üç üreteçten beslenir. Üreteçler durursa kendi çekirdeğine geçer. Çekirdek sırtta, kapağı yok."'], [43, -18, 'Atölye kaydı: "Denek 001, gece bekçisi Halil. Kasabayı en iyi o tanıyor. Kapı kapı dolaşmasını o istedi sanıyor."']],
    adim: [
      { ad: 'Kasabaya gir', yazi: 'Tabelayı geç, ana caddeye çık. Etraf fazla sessiz.', bas: [-62, 3.4, PI / 2], demir: 1, poyraz: 1, git: [-44, 2.6, 2.4],
        soz: [[3, [['Mücahit', 'Tabelada dört yüz on iki yazıyor. Ben sıfır sayıyorum.'], ['Nurullah', 'Kapılar içeriden değil, dışarıdan çivilenmiş.']]], [[-51, 3, 4], [['Mehmet', 'Durun. Dinleyin. Ayak sesi bu.'], ['Mücahit', 'Komutanım, hiçbir postal böyle ses çıkarmaz.']]]],
        sinema: h => { yanyana(h); yanyana(h, h.Y); return [
          { s: 6.4, a: [-66, 9, 14], a2: [-58, 6, 11], b: [-30, 2, 0], b2: [-22, 2, 0], fov: 50, sars: .3, kart: ['Kasaba Katili', 'Tozkuyu, akşamüstü'], ol: de([['Defne', 'Kule kayıtlarında üstü çizilmemiş tek yer Tozkuyu. Üç haftadır telefonlara kimse bakmıyor.']]) },
          { s: 4.6, a: [6, 13, 16], a2: [0, 11, 15], b: [4.6, 5, -13], fov: 46, sars: .3, ol: de([['Defne', 'Meridyen orada bedava protez atölyesi açmış. Bütün kasaba sıraya girmiş.']]) },
          ikili(W.oyuncu, h.D, 4.8, { ol: de([['Mücahit', 'Bedava olan her şeyden korkarım ben.'], ['Mehmet', 'Yavaş girelim. Gözünüz pencerelerde olsun.']]) })]; } },
      { ad: 'Caddeyi temizle', yazi: 'Bunlar insan değil. Gövdeleri zırhlı, başlarındaki göz zayıf. Caddeyi temizle.', bas: [-47, 2.8, PI / 2], demir: 1, poyraz: 1, temizle: 1, sayAd: 'ROBOT',
        dusman: [[N_, -31, 3.4, { a: PI / 2 }], [Y_, -24, 7.2], [Y_, -26.4, -3]], dalga: [[9, [[N_, -9, 1], [Y_, -14, 9]]], [20, [[B_, -4, -7], [N_, -6, 6], [Y_, -30, -14]]], [32, [[B_, -31, 20], [N_, -7, 2], [Y_, -4, 9]]]],
        telsiz: [['Nurullah', 'Göğsüne üç mermi sıktım, dönüp bana baktı.'], ['Mehmet', 'Başlarındaki ışığa nişan alın!']],
        soz: [['d1', [['Mücahit', 'Şunun yarısı insan! Üstünde fırıncı önlüğü var!'], ['Defne', 'Protez takmamışlar Mehmet. İnsanları parça parça değiştirmişler.']]], ['d2', [['Nurullah', 'Kolunda bıçak olan üstünüze koşar, yaklaştırmayın.']]], ['k2', [['Mücahit', 'Düşen silahlar elektrik atıyor. Bir tane alıyorum.']]]] },
      { ad: 'Meydan', yazi: 'Saat kulesinin önündeki meydanı temizle.', bas: [-12, 2.8, PI / 2], demir: 1, poyraz: 1, temizle: 1, sayAd: 'ROBOT', silah: [['ark', -8.4, 1.2, 60]],
        dusman: [[N_, 6.4, -3], [N_, 11, 6], [G_, 17.4, -1.6, DUR], [Y_, -1, 11]], dalga: [[12, [[A_, 24, 1.6]]], [22, [[Y_, 8, 18], [B_, 16, 9]]], [33, [[N_, 22, -2], [G_, 26, 3], [Y_, -10, 17]]], [45, [[A_, 30, 1], [B_, 14, -14]]]],
        sinema: h => { yanyana(h); return [
          { s: 5.6, a: [-9, 1.5, 6.6], a2: [-7.6, 1.7, 6.2], b: [5, 2.2, -6], fov: 36, sars: .6, ol: () => { KB.golge?.(h, 0); de([['Mücahit', 'Çeşmenin arkasındaki de ne öyle?']])(); } },
          { s: 6.2, a: [4, .6, -3.6], a2: [4.4, .8, -4], b: [7.9, 2.05, -7.1], fov: 46, sars: .8, ol: () => { KB.golge?.(h, 1); de([['Bekçi', 'Saat dokuz. Sokağa çıkmak yasak. Evinize dönün.'], ['Nurullah', 'Bu makine konuşuyor.']])(); } },
          { s: 4.6, a: [10.4, 5, 5.4], a2: [9.6, 5.4, 6.4], b: [6, 1.8, -8], fov: 48, ol: () => { KB.golge?.(h, 2); de([['Defne', 'O sesi tanıyorum. Kayıtlarda var, kasabanın gece bekçisi Halil.']])(); } }]; },
        soz: [['d1', [['Mehmet', 'Ağır olan geliyor! Sırtında parlayan bir şey var.'], ['Nurullah', 'Siz oyalayın, ben arkasına dolanırım.']]], ['d3', [['Mücahit', 'Kırmızı çizgi görürseniz yere yatın!']]]], bitis: [['Defne', 'Bekçi hâlâ ayakta. Kasabadaki üç üreteçten besleniyor. Önce onları kapatın.']] },
      { ad: 'Üç üreteç', yazi: 'Kasabanın arka sokaklarındaki üç üreteci kapat. Sırası önemli değil.', bas: [-3, 3.4, PI / 2], demir: 1, poyraz: 1, sayAd: 'ÜRETEÇ', ac: ['at1', 'at2'],
        dusman: [[N_, -20, 22.4, DUR], [Y_, -9, 23.6], [G_, -28, 27, DUR], [N_, -34, -18.6, DUR], [B_, -29.4, -14], [Y_, -26, -26], [A_, 20.4, -22, DUR], [N_, 27, -26.6]],
        kullan: [{ x: -22, z: 24.7, r: 1.9, ad: 'ÜRETECİ KAPAT', sn: 2.2, ol: h => KB.uretec?.(h, 0) }, { x: -38.4, z: -18.7, r: 1.9, ad: 'ÜRETECİ KAPAT', sn: 2.2, ol: h => KB.uretec?.(h, 1) }, { x: 23.4, z: -22.7, r: 1.9, ad: 'ÜRETECİ KAPAT', sn: 2.2, ol: h => KB.uretec?.(h, 2) }],
        soz: [[4, [['Mücahit', 'Kilitli evlerin birinden tıkırtı geliyor. Yaşayan var komutanım.'], ['Mehmet', 'Önce üreteçler. Sonra herkesi çıkaracağız.']]]], bitis: [['Defne', 'Üçü de sustu. Atölyenin kapıları açıldı, doğu ucunda.']] },
      { ad: 'Dönüşüm atölyesi', yazi: 'Atölyeye gir, makineleri temizle ve arka duvardaki ana şalteri indir.', bas: [33, 2.4, PI / 2], demir: 1, poyraz: 1, temizle: 1, silah: [['ray', 41.6, -1.6, 10]],
        dusman: [[N_, 46.4, -7], [Y_, 55, -2.6], [G_, 60, -7.4, DUR], [N_, 50.6, -9.6, DUR], [Y_, 46, -13, DUR], [A_, 56.4, -16.4, DUR]], dalga: [[14, [[B_, 34, -10], [Y_, 58, 9]]], [27, [[N_, 32, 3], [Y_, 34, 8], [B_, 60, 8]]]], kullan: [{ x: 52, z: -18.8, r: 1.9, ad: 'ANA ŞALTERİ İNDİR', sn: 2.4 }],
        soz: [[[45, -5, 5], [['Mücahit', 'Tüplerin içinde insanlar var. Uyuyorlar gibi.']]], [[52, -14, 6], [['Mehmet', 'Defne, bunları uyandırabilir miyiz?'], ['Defne', 'Şalteri indirirseniz bağlantı kopar. Ama Bekçi de bunu hisseder.']]]] },
      { ad: 'Kasaba Katili', yazi: 'Bekçi’yi durdur. Kırmızı göz ışınından siperle, yere vuruşundan kayarak kaç. Hücum ederken duvara çarptır, sersemleyince sırtındaki çekirdeği vur.', bas: [-6, 6.2, PI / 2], demir: 1, poyraz: 1, kusatma: 1, alan: [5, 5], sayAd: 'BEKÇİ', silah: [['percin', -4.6, 8.4, 80], ['ark', 12.4, 8.6, 60]],
        dusman: [['rBekci', 7, -7, { a: -PI / 2, dur: 1 }]], kosul: h => KB.bittiMi?.(h), guncel: (h, dt) => KB.sahne?.(h, dt),
        sinema: h => { yanyana(h); yanyana(h, h.Y); return [
          { s: 4.4, a: [22, 3, 9], a2: [18, 3, 8.4], b: [4.6, 5, -12], fov: 46, sars: .4, ol: de([['Defne', 'Bağlantı koptu. Tüplerdekiler nefes alıyor. Ama Bekçi meydana döndü.']]) },
          { s: 6.2, a: [3.6, .8, -2.2], a2: [4, 1, -2.6], b: [7, 2.4, -7], fov: 44, sars: .8, ol: () => { KB.uyan?.(h); de([['Bekçi', 'Dört yüz on iki kişi saydım. Hepsi evinde. Siz fazlasınız.']])(); } },
          yakin(W.oyuncu, 4.4, { ol: de([['Mehmet', 'Halil Usta! Beni duyuyorsan diren!'], ['Mücahit', 'Duymuyor komutanım. Dağılın!']]) })]; } }],
    son: h => [
      { s: 5.6, ...KB.sonCekim?.(h), fov: 38, sars: .4, ol: de([['Halil', 'Saat kaç oldu evlat? Lambaları yakmadım daha.'], ['Mehmet', 'Biz yakarız Halil Usta. Sen dinlen.']]) },
      { s: 6, a: [31.5, 1.7, -.6], a2: [30.4, 1.9, .4], b: [39.5, 1.5, -4], fov: 44, sars: .3, ol: () => { h.karart(1); KB.cikanlar?.(); de([['Nurullah', 'Atölyeden çıkıyorlar. Yürüyen otuz sekiz kişi saydım.'], ['Mücahit', 'Tabelayı düzeltmek lazım o zaman.']])(); } },
      { s: 7, a: [-30, 7, 12], a2: [-44, 12, 16], b: [0, 3, 0], fov: 50, sars: .3, ol: de([['Defne', 'Atölyenin siparişlerini buldum Mehmet. Tozkuyu denemeymiş. On bir kasaba daha var.']]) }] }
];
