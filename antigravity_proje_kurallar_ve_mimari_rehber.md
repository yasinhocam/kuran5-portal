# 5. Sınıf Kur'an-ı Kerim Etkileşimli Öğrenme Portalı — Antigravity Proje Kuralları

Bu dosya, **TÜBİTAK 2204-B** kapsamında geliştirilen *5. Sınıf Kur'an-ı Kerim Etkileşimli Öğrenme Portalı* için tek yetkili teknik ve pedagojik rehberdir. Bu klasörde çalışan tüm yapay zekâ ajanları (Antigravity vb.) her görevden önce bu kuralları okumalı ve istisnasız uygulamalıdır.

---

## 1. Proje Kimliği ve Temel Hedefler
* **Hedef Kitle:** 5. sınıf öğrencileri (10–11 yaş). Arayüz sade, motive edici, büyük dokunmatik alanlara sahip ve dikkat dağıtıcı unsurlardan arındırılmış olmalıdır.
* **Çalışma Prensibi (Offline-First):** Portal öncelikli olarak **tamamen çevrimdışı** (okul bilgisayarları, tabletler veya yerel ağ) çalışacak şekilde tasarlanmıştır.
* **Gelecek Vizyonu:** Mimari, ileride **PWA (Progressive Web App)** ve **Capacitor ile Android / Google Play** uygulamasına sorunsuz dönüşecek şekilde temiz ve standartlara uygun tutulmalıdır.

---

## 2. Klasör Mimarisi
Proje kök dizini aşağıdaki yapıyı korur:

```text
/ (Proje Kök Dizini)
├── index.html               # Ana portal, öğrenci profili, rozetler, raporlama ve iframe görüntüleyici
├── antigravity_proje_kurallar_ve_mimari_rehber.md  # Bu kural dosyası
├── fonts/                   # Yerel çevrimdışı Kur'an fontu (ScheherazadeNew-*.ttf ve kuran-font.css)
├── moduller/                # Etkileşimli ders ve sûre modülleri (sablon_sayfa*.html, yasin_sayfa*.html)
├── oyunlar/                 # 5 adet etkileşimli oyun (ada_fethi*, amiral_batt*, vb.)
└── assets/                  # (İleride ortak CSS/JS/Ses dosyaları için önerilen klasör)
```

---

## 3. Kesin Teknik Kurallar (Kırmızı Çizgiler)

### A. Çevrimdışı (Offline) Zorunluluğu
* **Harici CDN Yasak:** Google Fonts, Tailwind CDN, FontAwesome CDN veya herhangi bir harici URL'den CSS/JS/resim/ses çağrısı **yapılmamalıdır**.
* Tüm stiller, ikonlar (emoji veya satır içi SVG) ve medya dosyaları yerel olmalıdır.
* Dosya yolları her zaman **göreli (relative)** olmalıdır (örn: `moduller/sablon_sayfa17_harfler.html`). Başında `/` olan kök yollar `file://` protokolünde kırılacağı için kullanılmamalıdır.

### B. Telemetri ve Veri Köprüsü (`kuran5_telemetry`)
`index.html` tüm modül ve oyunları bir `<iframe>` içinde açar ve `window.addEventListener('message', ...)` ile veri dinler.
* `moduller/` ve `oyunlar/` içindeki **her dosya**, öğrenci etkileşimlerini ana portala şu standart formatta bildirmelidir:

```javascript
// Ses oynatıldığında:
window.parent.postMessage({ type: 'kuran5_telemetry', event: 'audio_play' }, '*');

// Etkileşim / soru çözümü / oyun hamlesinde:
window.parent.postMessage({ type: 'kuran5_telemetry', event: 'interaction' }, '*');

// Tilavet Tamir İstasyonu gibi düzeltme etkinliklerinde:
window.parent.postMessage({ type: 'kuran5_telemetry', event: 'tamir' }, '*');
```

* Yeni bir modül veya oyun eklendiğinde bu köprü mutlaka entegre edilmelidir.

### C. Veri Saklama ve Güvenlik (`localStorage`)
* Ana veri deposu anahtarı `kuran5_tubitak_portal_v2` olarak korunmalıdır. Mevcut öğrenci kayıtlarını bozacak şema değişiklikleri yapılmadan önce geriye dönük uyumluluk (migration) sağlanmalıdır.
* Öğrenci kimlikleri **anonim kodlar** (`D1`, `D12` vb.) üzerinden yürütülür; ad-soyad gibi kişisel veri (KVKK) toplanmaz.
* CSV dışa aktarma dosyaları Türkçe Excel uyumluluğu için mutlaka UTF-8 BOM (`\uFEFF`) ve noktalı virgül (`;`) ayırıcı ile üretilmelidir.

---

## 4. Tasarım, Arapça Tipografi ve Mobil Uyumluluk
* **Yerel Kur'an Fontu Zorunluluğu:** **Tüm yeni modüllerde yerel `Scheherazade New` fontu zorunludur.** Harici CDN veya Google Fonts bağlantısı kesinlikle kullanılmamalıdır.
  * Kök dizindeki sayfalarda `<link rel="stylesheet" href="fonts/kuran-font.css">`, alt klasörlerdeki (`moduller/`, `oyunlar/`) tüm sayfalarda ise `<link rel="stylesheet" href="../fonts/kuran-font.css">` göreli yolu ile yerel `@font-face` tanımları dahil edilmelidir (`file://` protokolü uyumu için).
  * `--ar-font` değişkeni ve tüm Arapça metin sınıfları (`.ar-inline`, `.verse-ar-line`, `.lens-word`, `.ar-show`, `.ar-opt`, `.hunt-word-btn`, `.surah-ar-title`) şu öncelik sırasını kullanmalıdır:
    `'Scheherazade New', 'Amiri', 'Traditional Arabic', serif`
* **Arapça Metinler:** Kur'an harfleri, harekeler (üstün, esre, ötre, cezim, şedde, tenvin, med) kesinlikle bozulmamalı, üst üste binmemeli ve `dir="rtl"` ile doğru yönde gösterilmelidir. Satır yüksekliği (`line-height`) harekelerin kesilmemesi için en az `1.8`–`2.2` tutulmalıdır.
* **Renk Paleti (Mevcut Standart):**
  * Ana Tema (Dersler): `#0f5c5c` (Koyu Petrol Yeşili) ve `#e6f4f1`
  * Oyun Arenası: `#6d28d9` (Mor) ve `#ede9fe`
  * Başarı / Tamamlandı: `#059669` (Zümrüt Yeşili)
  * Vurgu / Rozet: `#d97706` (Kehribar)
* **Dokunmatik ve Mobil Dostu:** Butonlar tablet ve telefonlarda rahat basılacak büyüklükte (en az `44px` yükseklik) olmalı, `375px` genişlikte yatay taşma (`overflow-x`) oluşmamalıdır.

---

## 5. Ajan Çalışma Disiplini (Antigravity İçin Zorunlu Akış)

1. **Önce Planla, Sonra Kodla:** Dosyalarda değişiklik yapmadan önce hangi dosyaların etkileneceğini ve ne yapılacağını madde madde özetle, kullanıcı onayını bekle.
2. **Çalışan Yapıyı Bozma:** `index.html` içindeki `UNITS`, `GAMES`, `BADGES` yapılarını ve çalışan dosya yollarını gereksiz yere yeniden adlandırma.
3. **Toplu İşlemlerde Önce Raporla:** `moduller/` veya `oyunlar/` klasöründe toplu bir düzenleme yapılacaksa, önce tüm dosyaları tarayıp eksik/hatalı olanların listesini çıkar.
4. **Test ve Denetim:** Bir değişiklik bittiğinde şu kontrolleri yap:
   * Konsolda JavaScript hatası var mı?
   * Tüm `moduller/` ve `oyunlar/` bağlantıları doğru dosyayı açıyor mu?
   * `375px` (mobil) ve `1280px` (masaüstü) ekranlarda tasarım düzgün mü?
   * `kuran5_telemetry` mesajları ana portaldaki sayaçları artırıyor mu?

---

## 6. Öncelikli Geliştirme Yol Haritası

### Faz 1: Çevrimdışı Sağlamlaştırma (Öncelikli)
- [ ] `index.html` içinde oturum süresini her 15 saniyede bir ve `beforeunload` anında otomatik kaydetme.
- [ ] `localStorage` verileri için **JSON Yedek Al / Geri Yükle** butonlarının eklenmesi.
- [ ] Mobil ekranlarda `.viewer-bar` üst çubuğunun tek satırda ve kompakt görünmesi.
- [ ] 19 modül ve 5 oyunun tamamında `kuran5_telemetry` köprüsünün ve dosya yollarının doğrulanması.

### Faz 2: PWA (Çevrimdışı Kurulabilir Web Uygulaması)
- [ ] `manifest.json` ve uygulama ikonlarının eklenmesi.
- [ ] Tüm HTML, CSS, JS ve ses dosyalarını önbelleğe alan `service-worker.js` yazılması.

### Faz 3: Google Play (Android Uygulaması)
- [ ] Projenin **Capacitor** ile sarmalanması (`capacitor.config.json`).
- [ ] Android geri tuşu (hardware back button) basıldığında uygulamanın kapanması yerine `closeViewer()` fonksiyonunun tetiklenmesi.
- [ ] İsteğe bağlı bulut senkronizasyonu (Firebase / Google Sheets) entegrasyonu.