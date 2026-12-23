/* ==========================================================================
   5. SINIF KUR'AN-I KERİM PORTALI — REHBER ÖĞRETMEN İÇERİK VERİSİ
   Tamamen çevrimdışı (offline-first), dış kütüphanesiz saf JavaScript.

   KULLANIM REHBERİ:
   - Her ders modülü için aşağıdaki 3 bölümlü Çalışma Notu yapısı kullanılır:
       baslik     : Balon üst başlığı
       altinKural : 🎯 Altın Kural (kısa, vurgulu ana kural)
       dikkatEt   : ⚠️ Dikkat Et (madde işaretli dizi; Arapça harfler otomatik büyütülür)
       ipucu      : 💡 İpucu (yumuşak renkli alt not)
       sesUrl     : İsteğe bağlı yerel ses dosyası yolu (örn. 'assets/ses/rehber/m01.mp3')
                    Boş bırakılırsa ('') sessizce yalnızca bilgi baloncuğu gösterilir.
   ========================================================================== */
(function (global) {
  'use strict';

  const REHBER_ICERIK = {
    /* ----------------------------------------------------------------------
       1. ÖĞRETMEN POZ GÖRSELLERİ (Göreli Yerel Yollar)
       ---------------------------------------------------------------------- */
    pozlar: {
      selam: 'assets/img/ogretmen/selam.png',
      anlatim: 'assets/img/ogretmen/anlatim.png',
      destek: 'assets/img/ogretmen/destek.png',
      tebrik: 'assets/img/ogretmen/tebrik.png'
    },

    /* ----------------------------------------------------------------------
       2. GENEL OLAY MESAJLARI
          Yer tutucular: {ad}, {ders}, {yuzde}, {oyun}, {bolge}, {kalan}
       ---------------------------------------------------------------------- */
    genel: {
      giris: {
        baslik: 'Hoş Geldin {ad}!',
        altinKural: 'Haritadaki ışıklı kandili takip ederek sıradaki dersine hemen başlayabilirsin.',
        dikkatEt: [
          'Her derste önce sesli örnekleri dikkatle dinle, ardından etkinlik ve oyunları tamamla.',
          'Derslerde en az %80 başarıya ulaştığında Bölge Oyun Kapıları otomatik açılır.'
        ],
        ipucu: 'Derste takıldığın her an sağ alttaki Rehber Öğretmen simgesine tıklayıp çalışma notunu tekrar açabilirsin.',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      },
      varsayilanDers: {
        baslik: '{ders}',
        altinKural: 'Önce sayfadaki sesli örnekleri dikkatle dinle, ardından etkinlikleri tamamlayarak en az %80 hedefine ulaş.',
        dikkatEt: [
          'Harflerin ve harekelerin seslerini dinlerken içinden mutlaka tekrar et.',
          'Zorlandığın örnekleri birkaç kez üst üste dinlemek öğrenmeni hızlandırır.'
        ],
        ipucu: 'Çalışırken ihtiyacın olursa sağ alttaki 💡 İpucu avatarına tıklayıp bu nota yeniden dönebilirsin.',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      },
      destekCikis: {
        baslik: 'Az Kaldı {ad}, Devam Edelim!',
        altinKural: '{ders} dersinde şu an %{yuzde} seviyesindesin; tamamlamak için en az %80 hedefine ulaşmalısın.',
        dikkatEt: [
          'Sayfadaki dinlenmemiş örnekleri ve kalan etkinlik oyunlarını tamamla.',
          'En az %80 oranına ulaştığında modül otomatik olarak tamamlandı işaretlenir.'
        ],
        ipucu: 'Kalan birkaç adımı bitirip hem yıldızlarını topla hem de oyun kapısını aç!',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      },
      destekKilitOyun: {
        baslik: 'Oyun Kilidini Birlikte Açalım!',
        altinKural: '{oyun} oyununu açmak için önündeki ders görevlerini tamamlaman gerekiyor (şu an %{yuzde}).',
        dikkatEt: [
          'Açılan listedeki eksik derslerin yanındaki "Derse Git →" butonuna tıklayabilirsin.',
          'Gerekli dersleri en az %80 tamamladığında bu oyun otomatik olarak açılır.'
        ],
        ipucu: 'Her tamamladığın ders seni Oyun Arenası\'ndaki büyük maceraya bir adım daha yaklaştırır!',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      },
      destekKilitKapi: {
        baslik: 'Oyun Kapısına Çok Yakınsın!',
        altinKural: '{bolge} Oyun Kapısı\'nın açılması için {kalan} dersi daha en az %80 tamamlaman gerekiyor.',
        dikkatEt: [
          'Listede bekleyen derslerin yanındaki "Derse Git →" butonuna tıklayıp hemen başlayabilirsin.',
          'Bölgedeki tüm dersler tamamlandığında oyun kapısı altın ışıkla açılır.'
        ],
        ipucu: 'Adım adım ilerlediğinde bölge oyununu çok kısa sürede açacaksın!',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      },
      tebrik: {
        baslik: 'Harikasın {ad}! 🎉',
        altinKural: 'Tebrikler! {ders} modülünü %{yuzde} başarıyla tamamladın.',
        dikkatEt: [
          'Kazandığın yeni rozetleri ve açılan oyun kapılarını kontrol etmeyi unutma.',
          'Dilersen %100 ustalık için tekrar yapabilir veya sıradaki durağa geçebilirsin.'
        ],
        ipucu: 'İlim Yolculuğu haritasındaki ışıklı kandil sana sıradaki dersini gösteriyor!',
        butonMetni: 'Anladım, Çalışmaya Başla 👍',
        sesUrl: ''
      }
    },

    /* ----------------------------------------------------------------------
       3. TÜM DERS MODÜLLERİ (26 Gerçek Modül ID: m01 – m26)
          - 1. Bölge (m01–m05): Harfler ve Harekeler (5 ders)
          - 2. Bölge (m06–m08): Cezim, Şedde ve Tenvin (3 ders)
          - 3. Bölge (m09–m12): Med Harfleri ve Asar–Çeker (4 ders)
          - 4. Bölge (m13–m16): Özel Okuma Kuralları (4 ders)
          - 5. Bölge (m26, m17–m25): Sure ve Ayet Tilavet Uygulamaları (10 ders)
       ---------------------------------------------------------------------- */
    moduller: {
      /* ==================== 1. BÖLGE: HARFLER VE HAREKELER (u1) ==================== */
      m01: {
        baslik: "Kur'an Harflerini Tanıyalım",
        altinKural: 'Arapça sağdan sola okunur ve 28 harf vardır.',
        dikkatEt: [
          '3 Peltek Harf (ث - ذ - ظ): Dilinin ucunu üst dişlerinin ucuna hafifçe dokundur.',
          '7 Kalın Harf (خ - ص - ض - ط - ظ - غ - ق): Ağzını doldurarak tok bir sesle oku.'
        ],
        ipucu: 'Birbirine benzeyen harfleri noktalarından (altta/üstte, 1-2-3 nokta) kolayca ayırt edebilirsin.',
        sesUrl: ''
      },
      m02: {
        baslik: 'Harflerin Başta, Ortada, Sonda Yazılışı',
        altinKural: 'Harfler kelimede birleşirken sadece kuyruklarını bırakır; baş şekilleri ve noktaları değişmez.',
        dikkatEt: [
          'Şu 6 özel harf kendisinden sonraki harfe asla birleşmez: ا - د - ذ - ر - ز - و (Elif, Dal, Zel, Ra, Ze, Vav).'
        ],
        ipucu: 'Kelime içinde bir harfi tanıyamazsan hemen nokta sayısına ve yerine bak.',
        sesUrl: ''
      },
      m03: {
        baslik: 'Üstün Harekesi ( ــَـ )',
        altinKural: "Harfin üstündeki eğik çizgidir. İnce harfi 'e', kalın harfi 'a' sesiyle okutur.",
        dikkatEt: [
          "Kalın harfleri 'e' diye inceltme; ince harfleri de 'a' diye kalınlaştırma."
        ],
        ipucu: 'Harekeyi uzatmadan, kısa ve net bir vuruşla oku (ke-te-be gibi).',
        sesUrl: ''
      },
      m04: {
        baslik: 'Esre Harekesi ( ــِـ )',
        altinKural: "Harfin altındaki eğik çizgidir. İnce harfi 'i', kalın harfi 'ı-i' arası bir sesle okutur.",
        dikkatEt: [
          'Üstün ile karıştırma! Üstün harfin üstünde, Esre harfin altında durur.'
        ],
        ipucu: "Kalın harflerde 'ı-i' sesini çıkarırken dudaklarını geriye doğru hafifçe çekerek oku.",
        sesUrl: ''
      },
      m05: {
        baslik: 'Ötre Harekesi ( ــُـ )',
        altinKural: "Harfin üstündeki küçük vav işaretidir. İnce harfi 'u-ü' arası bir sesle, kalın harfi 'u' sesiyle okutur.",
        dikkatEt: [
          'Ötreli her harfte dudaklarını mutlaka öne doğru yuvarla; yoksa ses bozulur.'
        ],
        ipucu: "İnce harfleri 'u' diye kalınlaştırmamaya dikkat et (örneğin بُ 'bu' değil, 'bü' okunur).",
        sesUrl: ''
      },

      /* ==================== 2. BÖLGE: CEZİM, ŞEDDE VE TENVİN (u2) ==================== */
      m06: {
        baslik: 'Cezim ( ــْـ )',
        poz: 'anlatim',
        altinKural: 'Harfin üzerindeki küçük yuvarlak işarettir. Üzerinde bulunduğu harfi harekesiz bırakır ve bir önceki harfe bağlayarak durdurur.',
        dikkatEt: [
          "Cezimli harfi okurken sonuna fazladan 'e, ı, u' gibi ses ekleme (أَبْ 'ebe' değil, 'eb' diye net durarak okunur).",
          'Cezimli harf tek başına okunmaz; mutlaka kendinden önceki harekeli harfe tutunur.'
        ],
        ipucu: 'Cezmi kırmızı ışık gibi düşün; önceki harften gelir, cezimli harfte sesi kesip durursun (مِنْ = min, هَلْ = hel).',
        sesUrl: ''
      },
      m07: {
        baslik: 'Şedde ( ــّـ )',
        poz: 'anlatim',
        altinKural: 'Harfin üzerindeki küçük tarak (w) işaretidir. Üzerinde bulunduğu harfi iki kez (önce cezimli gibi tutarak, sonra kendi harekesiyle) okutur.',
        dikkatEt: [
          'Şeddeli harfi tek harf gibi hızlıca geçme; harfi önce hafifçe tutup baskı yap, sonra harekesiyle bırak.',
          'Şeddenin hemen altındaki çizgi esre demektir; onu üstünle karıştırma.'
        ],
        ipucu: "Şeddeyi çift vuruş gibi düşün: رَبَّ 're-be' değil 'reb-be', إِنَّ 'i-ne' değil 'in-ne' diye okunur.",
        sesUrl: ''
      },
      m08: {
        baslik: 'Tenvin ( ــًـ  ــٍـ  ــٌـ )',
        poz: 'anlatim',
        altinKural: "İki üstün, iki esre ve iki ötre işaretleridir. Sadece kelimenin son harfinde bulunur ve sonuna 'n' sesi ekler (en/an, in/ın, ün/un).",
        dikkatEt: [
          'İnce harflerde en–in–ün, kalın harflerde an–ın–un okunur.',
          'İki üstünün yanına çoğu zaman okunmayan bir Elif (ا) gelir; onu uzatma harfi sanıp fazladan çekme (كِتَابًا = kitâben).'
        ],
        ipucu: "Tek hareke normal ses verir; çift hareke görünce sonuna 'n' ekle (بَ = be → بًا = ben, بٍ = bin, بٌ = bün).",
        sesUrl: ''
      },

      /* ==================== 3. BÖLGE: MED HARFLERİ VE ASAR–ÇEKER (u3) ==================== */
      m09: {
        baslik: 'Med Harfi Elif ( ا )',
        poz: 'anlatim',
        altinKural: 'Harekeli olmayan (boş) Elif, kendinden önceki üstünlü harfi bir elif miktarı (yaklaşık bir parmak kaldırma süresi) uzatarak okutur.',
        dikkatEt: [
          'Elif harfinin üzerinde hareke veya cezim varsa uzatma harfi olmaz, kendi sesini verir.',
          "İnce harfleri temiz ve net, kalın harfleri ise ağzı doldurarak tok bir 'â' sesiyle uzat (قَالَ = kâle, كَانَ = kâne)."
        ],
        ipucu: 'Üstün + harekesiz Elif yan yana gelince sesi hemen kesme, akıcı şekilde uzat (بَ = be → بَا = bâ).',
        sesUrl: ''
      },
      m10: {
        baslik: 'Med Harfi Vav ( و )',
        poz: 'anlatim',
        altinKural: 'Harekeli olmayan (sakin) Vav, kendinden önceki ötreli harfi bir elif miktarı uzatarak okutur.',
        dikkatEt: [
          "Vav'ın kendi harekesi varsa uzatma yapmaz; normal 'v' sesiyle okunur.",
          'Uzatırken dudaklarını öne doğru yuvarlak tut; dudaklarını erken açarsan ses bozulur.'
        ],
        ipucu: "Ötre + sakin Vav ikilisini görünce 'u / ü' sesini bir parmak kaldırma süresi kadar uzat (نُورُ = nûru, يَقُولُ = yekûlü).",
        sesUrl: ''
      },
      m11: {
        baslik: 'Med Harfi Ye ( ي )',
        poz: 'anlatim',
        altinKural: 'Harekeli olmayan (sakin) Ye, kendinden önceki esreli harfi bir elif miktarı uzatarak okutur.',
        dikkatEt: [
          "Ye harfinin üzerinde hareke varsa med (uzatma) harfi olmaz, normal 'y' sesiyle okunur.",
          "İnce harflerde temiz 'î', kalın harflerde tok ses dengesini koruyarak uzat (فِي = fî, قِيلَ = kîle)."
        ],
        ipucu: 'Esre + sakin Ye yan yana geldiğinde sesi hemen bırakma, bir elif miktarı akıcı şekilde uzat (بِ = bi → بِي = bî).',
        sesUrl: ''
      },
      m12: {
        baslik: 'Asar ve Çeker ( ــٰـ  ــٖـ )',
        poz: 'anlatim',
        altinKural: 'Harfin üstüne veya altına konulan dik çizgi işaretidir. Yanında med harfi yazılmasa bile o harfi bir elif miktarı uzatarak okutur.',
        dikkatEt: [
          'Harfin üstündeki dik çizgi (çeker üstün) üstün gibi uzatır (هٰذَا = hâzâ).',
          "Harfin altındaki dik çizgi (çeker esre) esre gibi 'î' sesiyle uzatır (بِهِٖ = bihî)."
        ],
        ipucu: "Dik çizgiyi 'gizli uzatma harfi' gibi düşün; normal eğik harekeden farklı olarak dik durur ve harfi uzatmanı ister.",
        sesUrl: ''
      },

      /* ==================== 4. BÖLGE: ÖZEL OKUMA KURALLARI (u4) ==================== */
      m13: {
        baslik: "Lafzatullah'ın Okunuşu",
        poz: 'anlatim',
        altinKural: 'Allah lafzından (اَللّٰهُ) önceki harfin harekesi üstün veya ötre ise kalın, esre ise ince okunur.',
        dikkatEt: [
          'Önceki harfte üstün veya ötre varsa ağzı doldurarak kalın oku (مِنَ اللّٰهِ = minallâh, رَسُولُ اللّٰهِ = rasûlullâh).',
          'Önceki harfte esre varsa ince oku (بِسْمِ اللّٰهِ = bismillâhi).'
        ],
        ipucu: 'Kuralı hatırlamak için sadece Allah lafzından bir önceki harfin harekesine bak: üstün/ötre → kalın, esre → ince.',
        sesUrl: ''
      },
      m14: {
        baslik: 'Med ve Kasır',
        poz: 'anlatim',
        altinKural: 'Harfin üzerindeki uzun dalgalı işaret ( ~ ) o harfin 4 elif miktarı uzatılacağını; "قصر" (kasır) işareti ise uzatılmadan kısa okunacağını gösterir.',
        dikkatEt: [
          'Med işareti (~) gördüğünde normal 1 elifle yetinme; sesi akıcı biçimde uzat (جَٓاءَ, شَٓاءَ).',
          'Altında veya üstünde "قصر" (kasır) yazan kelimede yanında med harfi görünse bile uzatma yapma (örneğin أَنَا = "enâ" değil, "ene" diye kısa okunur).'
        ],
        ipucu: '"Med" kelimesi uzatmayı, "Kasır" kelimesi ise kısa ve normal okumayı hatırlatır; Mushaf\'taki küçük uyarılara dikkat et.',
        sesUrl: ''
      },
      m15: {
        baslik: 'Zamirinin Okunuşu ( ـه )',
        poz: 'anlatim',
        altinKural: 'Kelime sonundaki "ه" (zamir), kendinden önceki harf harekeli ise bir elif miktarı uzatılarak; cezimli veya med harfi ise uzatılmadan kısa okunur.',
        dikkatEt: [
          'Önceki harf harekeli olduğunda uzat: بِه۪ (bihî), لَهُۥ (lehû).',
          'Önceki harf cezimli veya uzatma harfi olduğunda kısa geç: مِنْهُ (minhü), ف۪يهِ (fîhi), عَلَيْهِ (aleyhi).'
        ],
        ipucu: "Harekeli → uzat, harekesiz/medli → kısa oku! Özel istisnai yerlerde Mushaf'taki küçük çeker veya kasır işaretine uy.",
        sesUrl: ''
      },
      m16: {
        baslik: 'Hurufımukattaa',
        poz: 'anlatim',
        altinKural: 'Bazı surelerin başında bulunan ve birbirinden ayrı olarak her biri kendi harf ismiyle okunan özel harflerdir.',
        dikkatEt: [
          'Bu harfleri kelime gibi birleştirerek okuma (الم "elem" değil, "Elif - Lâââm - Mîîîm" diye okunur).',
          'Elif (ا) hiç uzatılmaz; üzerinde dalgalı med işareti (~) olan harfler 4 elif miktarı uzun okunur.'
        ],
        ipucu: 'Kolay şifre: ح - ي - ط - ه - ر (Hayyün Tahur) harflerini 1 elif miktarı uzat; dalgalı işaret (~) olanları 4 elif çek (örneğin يس = Yâ-Sîîîn, طه = Tâ-Hâ).',
        sesUrl: ''
      },

      /* ==================== 5. BÖLGE: SURE VE AYET TİLAVET UYGULAMALARI (u5) ==================== */
      m26: {
        baslik: '5. Sınıf Okuma Kuralları Mikro-Atölyesi',
        poz: 'anlatim',
        altinKural: 'Sure okumaya geçmeden önce tüm temel kuralları (ince-kalın harf, Lafzatullah, med-kasır ve durma-geçme) bir arada uygularız.',
        dikkatEt: [
          'Zor ve uzun kelimeleri tek seferde okumaya çalışıp takılma; hece hece parçalayıp sonra birleştir.',
          'Ayet sonlarında veya durak işaretlerinde dururken son harfi cezimli gibi durdur (vakıf kuralı).'
        ],
        ipucu: 'Önce yavaş ve hatasız oku; kurallar oturdukça okuman kendiliğinden hızlanacaktır.',
        sesUrl: ''
      },
      m17: {
        baslik: 'Fâtiha Suresi',
        poz: 'anlatim',
        altinKural: "Namazların her rekâtında okunan Kur'an'ın açılış suresidir; harflerin mahreçlerine ve uzatmalara özen göstererek tane tane okunur.",
        dikkatEt: [
          '"إِيَّاكَ" (İyyâke) kelimesindeki şeddeyi tutup uzatmayı unutma; "iyake" diye hızlı geçme.',
          'Son ayetteki "وَلَا الضَّٓالّ۪ينَ" kelimesinde kalın Dad (ض) harfini 4 elif uzatıp şeddeli Lam (لّ) harfini tutarak oku.'
        ],
        ipucu: '"صِرَاطَ" kelimesinde Sad (ص) ve Tı (ط) harflerini kalın okuyarak sureye güçlü bir ahenk kazandır.',
        sesUrl: ''
      },
      m18: {
        baslik: 'Bakara Suresi (1–5. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Sure "الٓمٓ" (Elif - Lâââm - Mîîîm) hurufımukattaasıyla başlar; harfler birleştirilmeden kendi isimleriyle ve uzun medlerle okunur.',
        dikkatEt: [
          '2. ayetteki üç nokta ( ۛ ) işaretinde ya birinci noktada ya da ikinci noktada durulur; ikisinde birden durulmaz.',
          '"أُولٰٓئِكَ" kelimesindeki Vav (و) harfi okunmaz, dalgalı med işareti (~) ise uzun çekilir.'
        ],
        ipucu: 'İlk 5 ayet kısa ve akıcıdır; önce sesli takiple ritmi yakala, sonra kendi sesinle tekrar et.',
        sesUrl: ''
      },
      m19: {
        baslik: 'Bakara Suresi (6–16. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Ayetler uzadığında nefes kontrolü önemlidir; durak işaretlerinden yararlanarak acele etmeden oku.',
        dikkatEt: [
          '"سَوَٓاءٌ" ve "أَلَٓا إِنَّهُمْ" gibi yerlerdeki uzun med (~) işaretlerini ve şeddeleri eksik bırakma.',
          '"يُخَادِعُونَ", "مُسْتَهْزِؤُ۫نَ" gibi uzun kelimeleri önce hecelere bölerek çalış.'
        ],
        ipucu: 'Nefesin ayet ortasında biterse durak işaretinde (ط، ج، قلى) dur; durak yoksa kelimeyi bölmeden durup bir önceki kelimeden alarak devam et.',
        sesUrl: ''
      },
      m20: {
        baslik: 'Yâsîn Suresi 1. Sayfa (1–12. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Sure "يٰسٓ" (Yâ-Sîîîn) ile başlar; Yâ harfi 1 elif, Sîn harfi 4 elif miktarı uzatılarak okunur.',
        dikkatEt: [
          '"صِرَاطٍ مُسْتَق۪يمٍ" ve "فَأَغْشَيْنَاهُمْ" gibi kelimelerde kalın-ince harf geçişlerine ve cezimli harflere dikkat et.',
          'Ayet sonlarındaki uzatmaları (medleri) dengeli ve temiz bitir.'
        ],
        ipucu: 'İlk sayfada ayetler kısadır; kelime takip modunu açıp her ayeti iki kez dinleyerek kulağını alıştır.',
        sesUrl: ''
      },
      m21: {
        baslik: 'Yâsîn Suresi 2. Sayfa (13–27. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Bu sayfada elçilerin kıssası anlatılır; karşılıklı konuşma akışı içinde durak işaretlerine uyarak oku.',
        dikkatEt: [
          '"فَعَزَّزْنَا بِثَالِثٍ" ifadesinde peltek Se (ث) ve şeddeli Ze (ز) harflerini net çıkar.',
          '"طَٓائِرُكُمْ" ve "إِنَّٓا إِذًا" gibi yerlerdeki uzun med (~) işaretlerini unutma.'
        ],
        ipucu: 'Uzun ayetlerde gözün bir sonraki kelimeyi önceden görsün; böylece takılmadan akıcı okursun.',
        sesUrl: ''
      },
      m22: {
        baslik: 'Yâsîn Suresi 3. Sayfa (28–40. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Geçişlerdeki (vasıl) bağlantılara ve şeddeli harflere dikkat ederek akıcılığı koru.',
        dikkatEt: [
          '"ق۪يلَ ادْخُلِ الْجَنَّةَ" gibi geçişlerde aradaki harekesiz Elif okunmaz, kelimeler birbirine bağlanır.',
          '"سُبْحَانَ الَّذ۪ي" ve "لِمُسْتَقَرٍّ لَهَا" ifadelerinde cezim, peltek Zel (ذ) ve şeddeleri temiz oku.'
        ],
        ipucu: "Takıldığın bir kelime olursa Tilavet Tamir İstasyonu'nda o kelimeyi 3 kez üst üste dinleyip tekrar et.",
        sesUrl: ''
      },
      m23: {
        baslik: 'Yâsîn Suresi 4. Sayfa (41–54. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Bu sayfada 52. ayette özel bir duruş olan Sekte (سكتة) işareti bulunur; onu tanıyarak oku.',
        dikkatEt: [
          '52. ayetteki "مِنْ مَرْقَدِنَاۜ هٰذَا" yerinde nefes almadan çok kısa bekleyip (sekte) devam et.',
          '"فَلَا يَسْتَط۪يعُونَ تَوْصِيَةً" gibi uzun kelimelerde med harflerini ve kalın harfleri (ط، ص) karıştırma.'
        ],
        ipucu: 'Zorlandığın satırları baştan sona bir bütün gibi değil, ikişer ayetlik küçük parçalar halinde çalış.',
        sesUrl: ''
      },
      m24: {
        baslik: 'Yâsîn Suresi 5. Sayfa (55–70. Ayetler)',
        poz: 'anlatim',
        altinKural: 'Cennet nimetleri ve öğütlerin yer aldığı bu sayfada tenvinlere, medlere ve sakin harflere özen göster.',
        dikkatEt: [
          '"سَلَامٌ قَوْلًا مِنْ رَبٍّ رَح۪يمٍ" ayetinde tenvin ve şeddeleri acele etmeden netleştir.',
          '"وَامْتَازُوا الْيَوْمَ" gibi başlangıçlarda harfleri yutmadan her heceyi tam çıkar.'
        ],
        ipucu: 'Ayet sonlarındaki benzer ses akışı okumayı kolaylaştırır; ritmi bozmadan sakin bir tempoyla ilerle.',
        sesUrl: ''
      },
      m25: {
        baslik: 'Yâsîn Suresi 6. Sayfa (71–83. Ayetler)',
        poz: 'anlatim',
        altinKural: "Yâsîn Suresi'nin son sayfasındasın; uzun medlere ve son ayetlerin vakur ritmine dikkat ederek sureyi tamamla.",
        dikkatEt: [
          '"قُلْ يُحْي۪يهَا الَّذ۪ٓي أَنْشَأَهَٓا" gibi ayetlerde peş peşe gelen uzun med (~) ve çeker işaretlerini eksiksiz uzat.',
          '"كُنْ فَيَكُونُ" (82. ayet) ve son ayette durakları aceleye getirmeden temiz bitir.'
        ],
        ipucu: "Bu sayfayı bitirdiğinde tüm Yâsîn Suresi'ni tamamlamış olacaksın; haritadaki Tilavet Zirvesi rozetin seni bekliyor!",
        sesUrl: ''
      }
    }
  };

  global.REHBER_ICERIK = REHBER_ICERIK;
})(typeof window !== 'undefined' ? window : globalThis);
