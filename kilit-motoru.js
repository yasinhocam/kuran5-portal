/* ==========================================================================
   5. SINIF KUR'AN-I KERİM PORTALI — İKİ KATMANLI OYUN KİLİDİ MOTORU
   Tamamen çevrimdışı (offline-first), dış kütüphanesiz, geriye dönük uyumlu.
   Mevcut öğrenci profillerini (localStorage) ve öğretmen bypass özelliğini
   değiştirmeden salt-okunur (read-only) değerlendirme yapar.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------------
     1. MODÜL DEPOLAMA VE METADATA HARİTASI (26 MODÜL — m01..m26)
        Mevcut modüllerin localStorage anahtarlarını okuyarak ders sayfası
        okuma/dinleme ve etkinlik yüzdesini otomatik hesaplar.
     ------------------------------------------------------------------------ */
  const MODUL_BILGILERI = {
    m01: { ad: "Kur'an Harflerini Tanıyalım", sayfa: 'Sayfa 17', starsKey: 'kuran5_sayfa17_stars_v4', badgesKey: 'kuran5_sayfa17_badges_v4', starType: 'array', totalStars: 28, gameCount: 3 },
    m02: { ad: 'Harflerin Başta, Ortada, Sonda Yazılışı', sayfa: 'Sayfa 22–23', starsKey: 'kuran5_s22_23_seen_v1', badgesKey: 'kuran5_s22_23_badges_v1', starType: 'array', totalStars: 28, gameCount: 3 },
    m03: { ad: 'Üstün Harekesi', sayfa: 'Sayfa 27–28', lStarsKey: 'kuran5_s27_28_lstars_v1', wStarsKey: 'kuran5_s27_28_wstars_v1', badgesKey: 'kuran5_s27_28_badges_v1', starType: 'dual_keys', totalL: 28, totalW: 25, gameCount: 3 },
    m04: { ad: 'Esre Harekesi', sayfa: 'Sayfa 30–31', lStarsKey: 'kuran5_s30_31_lstars_v1', wStarsKey: 'kuran5_s30_31_wstars_v1', badgesKey: 'kuran5_s30_31_badges_v1', starType: 'dual_keys', totalL: 28, totalW: 25, gameCount: 3 },
    m05: { ad: 'Ötre Harekesi', sayfa: 'Sayfa 33–34', lStarsKey: 'kuran5_s33_34_lstars_v1', wStarsKey: 'kuran5_s33_34_wstars_v1', badgesKey: 'kuran5_s33_34_badges_v1', starType: 'dual_keys', totalL: 28, totalW: 25, gameCount: 3 },

    m06: { ad: 'Cezim', sayfa: 'Sayfa 52–54', starsKey: 'kuran_s52_54_cezim_stars_v1', badgesKey: 'kuran_s52_54_cezim_badges_v1', starType: 'obj_lw', totalL: 81, totalW: 25, gameCount: 3 },
    m07: { ad: 'Şedde', sayfa: 'Sayfa 55–56', starsKey: 'kuran_s55_56_sedde_stars_v1', badgesKey: 'kuran_s55_56_sedde_badges_v1', starType: 'obj_lw', totalL: 81, totalW: 25, gameCount: 3 },
    m08: { ad: 'Tenvin', sayfa: 'Sayfa 59–64', starsKey: 'kuran_s59_64_tenvin_stars_v1', badgesKey: 'kuran_s59_64_tenvin_badges_v1', starType: 'obj_tabs', tabKeys: ['1', '2', '3', '4', '5', '6'], totalStars: 75, gameCount: 3 },

    m09: { ad: 'Med Harfi Elif (ا)', sayfa: 'Sayfa 80–82', starsKey: 'kuran_s80_82_med_elif_stars_v1', badgesKey: 'kuran_s80_82_med_elif_badges_v1', starType: 'obj_12', total1: 28, total2: 25, gameCount: 3 },
    m10: { ad: 'Med Harfi Vav (و)', sayfa: 'Sayfa 83–84', starsKey: 'kuran_s83_84_med_vav_stars_v1', badgesKey: 'kuran_s83_84_med_vav_badges_v1', starType: 'obj_12', total1: 28, total2: 25, gameCount: 3 },
    m11: { ad: 'Med Harfi Ye (ي)', sayfa: 'Sayfa 85–86', starsKey: 'kuran_s85_86_med_ye_stars_v1', badgesKey: 'kuran_s85_86_med_ye_badges_v1', starType: 'obj_12', total1: 28, total2: 25, gameCount: 3 },
    m12: { ad: 'Âsar ve Çeker', sayfa: 'Sayfa 90–91', starsKey: 'kuran_s90_91_asar_ceker_stars_v1', badgesKey: 'kuran_s90_91_asar_ceker_badges_v1', starType: 'array', totalStars: 25, gameCount: 3 },

    m13: { ad: "Lafzatullah'ın Okunuşu", sayfa: 'Sayfa 96–97', starsKey: 'kuran_s96_97_lafzatullah_stars_v1', badgesKey: 'kuran_s96_97_lafzatullah_badges_v1', starType: 'array', totalStars: 50, gameCount: 3 },
    m14: { ad: 'Med ve Kasır', sayfa: 'Sayfa 98–99', starsKey: 'kuran_s98_99_med_kasir_stars_v1', badgesKey: 'kuran_s98_99_med_kasir_badges_v1', starType: 'array', totalStars: 25, gameCount: 3 },
    m15: { ad: 'Zamirinin Okunuşu', sayfa: 'Sayfa 100–101', starsKey: 'kuran_s100_101_zamir_stars_v1', badgesKey: 'kuran_s100_101_zamir_badges_v1', starType: 'array', totalStars: 50, gameCount: 3 },
    m16: { ad: 'Hurufımukattaa', sayfa: 'Sayfa 102', starsKey: 'kuran_s102_mukattaa_stars_v1', badgesKey: 'kuran_s102_mukattaa_badges_v1', starType: 'array', totalStars: 14, gameCount: 3 },

    m26: { ad: 'Okuma Kuralları Mikro-Atölyesi', sayfa: 'Mikro-Atölye', stateKey: 'kuran5_okuma_atolyesi_state_v1', starType: 'atolye', gameCount: 4 },
    m17: { ad: 'Fâtiha Suresi', sayfa: 'Sayfa 109', starsKey: 'kuran_s109_fatiha_stars_v2', badgesKey: 'kuran_s109_fatiha_badges_v2', starType: 'array', totalStars: 10, gameCount: 4 },
    m18: { ad: 'Bakara Suresi (1–5. Ayetler)', sayfa: 'Sayfa 108', starsKey: 'kuran_s108_bakara1_5_stars_v2', badgesKey: 'kuran_s108_bakara1_5_badges_v2', starType: 'array', totalStars: 10, gameCount: 4 },
    m19: { ad: 'Bakara Suresi (6–16. Ayetler)', sayfa: 'Sayfa 107', starsKey: 'kuran_s107_bakara6_16_stars_v2', badgesKey: 'kuran_s107_bakara6_16_badges_v2', starType: 'array', totalStars: 20, gameCount: 4 },

    m20: { ad: 'Yâsîn Suresi 1. Sayfa (1–12)', sayfa: 'Yâsîn 1', starsKey: 'kuran_yasin_sayfa1_stars_v1', badgesKey: 'kuran_yasin_sayfa1_badges_v1', starType: 'array', totalStars: 13, gameCount: 4 },
    m21: { ad: 'Yâsîn Suresi 2. Sayfa (13–27)', sayfa: 'Yâsîn 2', starsKey: 'kuran_yasin_sayfa2_stars_v1', badgesKey: 'kuran_yasin_sayfa2_badges_v1', starType: 'array', totalStars: 16, gameCount: 4 },
    m22: { ad: 'Yâsîn Suresi 3. Sayfa (28–40)', sayfa: 'Yâsîn 3', starsKey: 'kuran_yasin_sayfa3_stars_v1', badgesKey: 'kuran_yasin_sayfa3_badges_v1', starType: 'array', totalStars: 14, gameCount: 4 },
    m23: { ad: 'Yâsîn Suresi 4. Sayfa (41–54)', sayfa: 'Yâsîn 4', starsKey: 'kuran_yasin_sayfa4_stars_v1', badgesKey: 'kuran_yasin_sayfa4_badges_v1', starType: 'array', totalStars: 15, gameCount: 4 },
    m24: { ad: 'Yâsîn Suresi 5. Sayfa (55–70)', sayfa: 'Yâsîn 5', starsKey: 'kuran_yasin_sayfa5_stars_v1', badgesKey: 'kuran_yasin_sayfa5_badges_v1', starType: 'array', totalStars: 17, gameCount: 4 },
    m25: { ad: 'Yâsîn Suresi 6. Sayfa (71–83)', sayfa: 'Yâsîn 6', starsKey: 'kuran_yasin_sayfa6_stars_v1', badgesKey: 'kuran_yasin_sayfa6_badges_v1', starType: 'array', totalStars: 14, gameCount: 4 }
  };

  /* ------------------------------------------------------------------------
     2. DÖRT BÖLGE HARİTASI (Cüz ve Kur'an Gruplarına Otomatik Uyarlanır)
     ------------------------------------------------------------------------ */
  const BOLGE_HARITASI = {
    bolge1: {
      id: 'bolge1',
      sira: 1,
      ikon: '🌱',
      ad: { cuz: '1. Bölge: Harf Bahçesi', kuran: '1. Bölge: Atölye & Yâsîn 1' },
      moduller: {
        cuz: ['m01', 'm02', 'm03', 'm04', 'm05'],
        kuran: ['m26', 'm20']
      }
    },
    bolge2: {
      id: 'bolge2',
      sira: 2,
      ikon: '🌉',
      ad: { cuz: '2. Bölge: Ses Köprüsü', kuran: '2. Bölge: Yâsîn 2–3. Sayfa' },
      moduller: {
        cuz: ['m06', 'm07', 'm08'],
        kuran: ['m21', 'm22']
      }
    },
    bolge3: {
      id: 'bolge3',
      sira: 3,
      ikon: '🏝️',
      ad: { cuz: '3. Bölge: Med Adası', kuran: '3. Bölge: Özel Kurallar & Yâsîn 4–5' },
      moduller: {
        cuz: ['m09', 'm10', 'm11', 'm12'],
        kuran: ['m13', 'm14', 'm15', 'm23', 'm24']
      }
    },
    bolge4: {
      id: 'bolge4',
      sira: 4,
      ikon: '🏔️',
      ad: { cuz: '4. Bölge: Tilavet Zirvesi', kuran: '4. Bölge: Tilavet Zirvesi' },
      moduller: {
        cuz: ['m13', 'm14', 'm15', 'm16', 'm17', 'm18', 'm19'],
        kuran: ['m25', 'm17', 'm18', 'm19']
      }
    }
  };

  const BOLGE_SIRASI = ['bolge1', 'bolge2', 'bolge3', 'bolge4'];

  /* ------------------------------------------------------------------------
     3. MERKEZİ KURAL TABLOSU (OYUN_KILIT_KURALLARI)
        Tüm oyunların kilit şartları tek nesnededir; ileride doğrudan buradan
        düzenlenebilir veya yeni oyunlar kolayca eklenebilir.

        Desteklenen kural tipleri:
          - bolge:                   { tip: 'bolge', bolgeId, minYuzde, sayfaOkumaZorunlu }
          - tum_bolgeler:            { tip: 'tum_bolgeler', bolgeIds, minYuzde, sayfaOkumaZorunlu }
          - modul_yuzde:             { tip: 'modul_yuzde', modulId, minYuzde }
          - bolgelerden_min_ustalik: { tip: 'bolgelerden_min_ustalik', bolgeIds, minAdet, minYuzde }
          - toplam_dinleme:          { tip: 'toplam_dinleme', hedef }
          - herhangi_bir_bolge_tam:  { tip: 'herhangi_bir_bolge_tam', minYuzde }
          - toplam_ustalik_modulu:   { tip: 'toplam_ustalik_modulu', minAdet, minYuzde }
          - hata_antrenmani:         { tip: 'hata_antrenmani', hedef }
     ------------------------------------------------------------------------ */
  const OYUN_KILIT_KURALLARI = {
    /* ================= KATMAN 1: ANA YOL OYUNLARI (1–4. BÖLGELER) ================= */
    g08: {
      oyunId: 'g08',
      ad: "Kur'an Kaşifi 3D: 4 Dünya Büyük Macera",
      katman: 'ana_yol',
      sira: 1,
      etiket: '🌱 1. Bölge Ana Oyun',
      aciklama: '1. Bölgedeki tüm ders sayfalarını oku ve etkinlikleri en az %80 tamamla.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'bolge', bolgeId: 'bolge1', minYuzde: 80, sayfaOkumaZorunlu: true }
        ],
        kuran: [
          { tip: 'bolge', bolgeId: 'bolge1', minYuzde: 80, sayfaOkumaZorunlu: true }
        ]
      }
    },

    g07: {
      oyunId: 'g07',
      ad: "Kur'an Yarışı: 3 Şeritli Kapı Yarışı",
      katman: 'ana_yol',
      sira: 2,
      etiket: '🌉 2. Bölge Ana Oyun',
      aciklama: '2. Bölgedeki tüm ders sayfalarını oku ve etkinlikleri en az %80 tamamla.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'bolge', bolgeId: 'bolge2', minYuzde: 80, sayfaOkumaZorunlu: true }
        ],
        kuran: [
          { tip: 'bolge', bolgeId: 'bolge2', minYuzde: 80, sayfaOkumaZorunlu: true }
        ]
      }
    },

    g04: {
      oyunId: 'g04',
      ad: "Kale Kuşatması: Kur'an Kart Düellosu",
      katman: 'ana_yol',
      sira: 3,
      etiket: '🏝️ 3. Bölge Ana Oyun',
      aciklama: '3. Bölgedeki tüm ders sayfalarını oku ve etkinlikleri en az %80 tamamla.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'bolge', bolgeId: 'bolge3', minYuzde: 80, sayfaOkumaZorunlu: true }
        ],
        kuran: [
          { tip: 'bolge', bolgeId: 'bolge3', minYuzde: 80, sayfaOkumaZorunlu: true }
        ]
      }
    },

    g09: {
      oyunId: 'g09',
      ad: "Kur'an Grand Prix: 4 Etaplı Şampiyonluk",
      katman: 'ana_yol',
      sira: 4,
      etiket: '🏆 4. Bölge & Büyük Final',
      aciklama: '4 bölgenin tamamında ders sayfalarını okuyup ≥%80 başarıya ulaş ve en az 5 modülde %100 yap.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'tum_bolgeler', bolgeIds: ['bolge1', 'bolge2', 'bolge3', 'bolge4'], minYuzde: 80, sayfaOkumaZorunlu: true },
          { tip: 'toplam_ustalik_modulu', minAdet: 5, minYuzde: 100 }
        ],
        kuran: [
          { tip: 'tum_bolgeler', bolgeIds: ['bolge1', 'bolge2', 'bolge3', 'bolge4'], minYuzde: 80, sayfaOkumaZorunlu: true },
          { tip: 'toplam_ustalik_modulu', minAdet: 5, minYuzde: 100 }
        ]
      }
    },

    /* ================= KATMAN 2: BONUS / USTALIK & ÇABA OYUNLARI ================= */
    g03: {
      oyunId: 'g03',
      ad: "Hedef 4: Kur'an Strateji Düellosu",
      katman: 'bonus',
      sira: 5,
      etiket: '⭐ Ustalık • Dörtlü Sıra',
      aciklama: 'Kritik kural modüllerinde %100 başarıya ulaş.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'modul_yuzde', modulId: 'm06', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm07', minYuzde: 100 }
        ],
        kuran: [
          { tip: 'modul_yuzde', modulId: 'm20', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm21', minYuzde: 100 }
        ]
      }
    },

    g01: {
      oyunId: 'g01',
      ad: "Ada Fethi: Kur'an Takımadası",
      katman: 'bonus',
      sira: 6,
      etiket: '⭐ Ustalık • Altıgen Fetih',
      aciklama: 'Med ve Özel Okuma Kuralları modüllerinde %100 başarıya ulaş.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'modul_yuzde', modulId: 'm09', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm10', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm11', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm13', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm15', minYuzde: 100 }
        ],
        kuran: [
          { tip: 'modul_yuzde', modulId: 'm13', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm14', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm15', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm26', minYuzde: 100 }
        ]
      }
    },

    g02: {
      oyunId: 'g02',
      ad: "Amiral Battı: Kur'an Filosu",
      katman: 'bonus',
      sira: 7,
      etiket: '⚓ Ustalık • Kur\'an Filosu',
      aciklama: '1. ve 2. bölgelerden en az 3 modülde %100 başarıya ulaş.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'bolgelerden_min_ustalik', bolgeIds: ['bolge1', 'bolge2'], minAdet: 3, minYuzde: 100 }
        ],
        kuran: [
          { tip: 'bolgelerden_min_ustalik', bolgeIds: ['bolge1', 'bolge2'], minAdet: 3, minYuzde: 100 }
        ]
      }
    },

    g05: {
      oyunId: 'g05',
      ad: "Kur'an Futbolu (Yapay Zekaya Karşı)",
      katman: 'bonus',
      sira: 8,
      etiket: '🔊 Çaba Şartı • Kontra Atak',
      aciklama: 'Ders modüllerinde toplam en az 80 sesli dinleme yap.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'toplam_dinleme', hedef: 80 }
        ],
        kuran: [
          { tip: 'toplam_dinleme', hedef: 80 }
        ]
      }
    },

    g06: {
      oyunId: 'g06',
      ad: 'Nitro & Vites Düellosu',
      katman: 'bonus',
      sira: 9,
      etiket: '⚡ Hız / Ustalık',
      aciklama: 'Herhangi bir bölgedeki tüm modülleri %100 tamamla.',
      aktif: true,
      kurallar: {
        cuz: [
          { tip: 'herhangi_bir_bolge_tam', minYuzde: 100 }
        ],
        kuran: [
          { tip: 'herhangi_bir_bolge_tam', minYuzde: 100 }
        ]
      }
    },

    /* ================= GELECEK OYUNLAR İÇİN HAZIR ŞABLON KAYITLARI =================
       Yeni bir oyun eklendiğinde GAMES dizisine eklediğiniz ID ile bu kayıtları
       eşleştirip aktif: true yapmanız yeterlidir. */
    sablon_halat_cekme: {
      oyunId: 'sablon_halat_cekme',
      ad: 'Halat Çekme (Hazır Şablon)',
      katman: 'sablon',
      sira: 10,
      etiket: '🪢 Ustalık Şablonu • Halat Çekme',
      aciklama: 'Peltek Harfler ve Harekeler modüllerinde %100 başarıya ulaş.',
      aktif: false,
      kurallar: {
        cuz: [
          { tip: 'modul_yuzde', modulId: 'm01', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm03', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm04', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm05', minYuzde: 100 }
        ],
        kuran: [
          { tip: 'modul_yuzde', modulId: 'm26', minYuzde: 100 },
          { tip: 'modul_yuzde', modulId: 'm20', minYuzde: 100 }
        ]
      }
    },

    sablon_hata_avcisi: {
      oyunId: 'sablon_hata_avcisi',
      ad: 'Hata Avcısı Bonus Oyun (Hazır Şablon)',
      katman: 'sablon',
      sira: 11,
      etiket: '🛠️ Hata Avcısı Şablonu',
      aciklama: 'Yanlışlarımla Kısa Antrenman / Tamir görevini en az 2 kez tamamla.',
      aktif: false,
      kurallar: {
        cuz: [
          { tip: 'hata_antrenmani', hedef: 2 }
        ],
        kuran: [
          { tip: 'hata_antrenmani', hedef: 2 }
        ]
      }
    }
  };

  /* ------------------------------------------------------------------------
     4. YARDIMCI HESAPLAMA FONKSİYONLARI (SALT-OKUNUR)
     ------------------------------------------------------------------------ */
  function safeJsonParse(raw, fallback) {
    if (typeof raw !== 'string') return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function clampPct(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function getGrup(profil) {
    return profil && profil.grup === 'kuran' ? 'kuran' : 'cuz';
  }

  function getModulAdi(modulId) {
    const meta = MODUL_BILGILERI[modulId];
    return meta ? `${meta.ad} (${meta.sayfa})` : modulId;
  }

  function getModulKisaAdi(modulId) {
    const meta = MODUL_BILGILERI[modulId];
    return meta ? meta.ad : modulId;
  }

  function getBolgeModulleri(bolgeId, grup) {
    const b = BOLGE_HARITASI[bolgeId];
    if (!b) return [];
    const g = grup === 'kuran' ? 'kuran' : 'cuz';
    return Array.isArray(b.moduller[g]) ? b.moduller[g] : [];
  }

  function getBolgeAdi(bolgeId, grup) {
    const b = BOLGE_HARITASI[bolgeId];
    if (!b) return bolgeId;
    const g = grup === 'kuran' ? 'kuran' : 'cuz';
    return b.ad[g] || b.ad.cuz;
  }

  function getGrubunTumModulleri(grup) {
    const set = new Set();
    BOLGE_SIRASI.forEach(bid => {
      getBolgeModulleri(bid, grup).forEach(id => set.add(id));
    });
    return Array.from(set);
  }

  function countBadges(badgesObj, gameCount) {
    if (!badgesObj || typeof badgesObj !== 'object') return 0;
    let c = 0;
    for (let i = 1; i <= gameCount; i++) {
      if (badgesObj['g' + i]) c += 1;
    }
    return c;
  }

  /**
   * Bir modülün mevcut ders sayfası okuma/dinleme ve etkinlik yüzdesini
   * hem lockState.modules hem de moduleStorage + items üzerinden hesaplar.
   */
  function hesaplaModulDurumu(ogrenciProfili, modulId) {
    const meta = MODUL_BILGILERI[modulId];
    const profil = ogrenciProfili || {};
    const ms = profil.moduleStorage || {};
    const lockRec = profil.lockState && profil.lockState.modules ? profil.lockState.modules[modulId] : null;
    const itemRec = profil.items ? profil.items[modulId] : null;

    let storagePct = null;
    let studyRatio = 0;
    let studyDoneCount = 0;
    let studyTotalCount = 0;
    let activityRatio = 0;
    let hasStorageData = false;

    if (meta) {
      if (meta.starType === 'atolye') {
        if (ms[meta.stateKey]) {
          const st = safeJsonParse(ms[meta.stateKey], null);
          if (st && typeof st === 'object') {
            hasStorageData = true;
            const b = st.badges || {};
            const p = st.bestPct || {};
            let doneTabs = 0;
            let acc = 0;
            let sumPct = 0;
            ['t1', 't2', 't3', 't4'].forEach(k => {
              const best = clampPct(p[k] || 0);
              sumPct += best;
              if (b[k] || best >= 80) {
                doneTabs += 1;
                acc += 25;
              } else {
                acc += Math.min(19, Math.floor((best / 80) * 19));
              }
            });
            storagePct = doneTabs === 4 ? 100 : Math.min(79, acc);
            studyTotalCount = 4;
            studyDoneCount = doneTabs;
            studyRatio = doneTabs / 4;
            activityRatio = sumPct / 400;
          }
        }
      } else if (meta.starType === 'dual_keys') {
        if (ms[meta.lStarsKey] || ms[meta.wStarsKey] || ms[meta.badgesKey]) {
          hasStorageData = true;
          const ls = safeJsonParse(ms[meta.lStarsKey], []);
          const ws = safeJsonParse(ms[meta.wStarsKey], []);
          const badges = safeJsonParse(ms[meta.badgesKey], {});
          const doneL = Array.isArray(ls) ? Math.min(meta.totalL, new Set(ls).size) : 0;
          const doneW = Array.isArray(ws) ? Math.min(meta.totalW, new Set(ws).size) : 0;
          const gDone = countBadges(badges, meta.gameCount);
          const ratio = ((doneL / meta.totalL) + (doneW / meta.totalW) + gDone) / (2 + meta.gameCount);
          storagePct = clampPct(ratio * 100);
          studyDoneCount = doneL + doneW;
          studyTotalCount = meta.totalL + meta.totalW;
          studyRatio = studyTotalCount > 0 ? studyDoneCount / studyTotalCount : 0;
          activityRatio = meta.gameCount > 0 ? gDone / meta.gameCount : 0;
        }
      } else if (meta.starType === 'obj_lw') {
        if (ms[meta.starsKey] || ms[meta.badgesKey]) {
          hasStorageData = true;
          const saved = safeJsonParse(ms[meta.starsKey], {});
          const lArr = Array.isArray(saved.l) ? saved.l : [];
          const wArr = Array.isArray(saved.w) ? saved.w : [];
          const badges = safeJsonParse(ms[meta.badgesKey], {});
          const doneL = Math.min(meta.totalL, new Set(lArr).size);
          const doneW = Math.min(meta.totalW, new Set(wArr).size);
          const gDone = countBadges(badges, meta.gameCount);
          const ratio = ((doneL / meta.totalL) + (doneW / meta.totalW) + gDone) / (2 + meta.gameCount);
          storagePct = clampPct(ratio * 100);
          studyDoneCount = doneL + doneW;
          studyTotalCount = meta.totalL + meta.totalW;
          studyRatio = studyTotalCount > 0 ? studyDoneCount / studyTotalCount : 0;
          activityRatio = meta.gameCount > 0 ? gDone / meta.gameCount : 0;
        }
      } else if (meta.starType === 'obj_12') {
        if (ms[meta.starsKey] || ms[meta.badgesKey]) {
          hasStorageData = true;
          const saved = safeJsonParse(ms[meta.starsKey], {});
          const a1 = Array.isArray(saved[1]) ? saved[1] : (Array.isArray(saved['1']) ? saved['1'] : []);
          const a2 = Array.isArray(saved[2]) ? saved[2] : (Array.isArray(saved['2']) ? saved['2'] : []);
          const badges = safeJsonParse(ms[meta.badgesKey], {});
          const done1 = Math.min(meta.total1, new Set(a1).size);
          const done2 = Math.min(meta.total2, new Set(a2).size);
          const gDone = countBadges(badges, meta.gameCount);
          const ratio = ((done1 / meta.total1) + (done2 / meta.total2) + gDone) / (2 + meta.gameCount);
          storagePct = clampPct(ratio * 100);
          studyDoneCount = done1 + done2;
          studyTotalCount = meta.total1 + meta.total2;
          studyRatio = studyTotalCount > 0 ? studyDoneCount / studyTotalCount : 0;
          activityRatio = meta.gameCount > 0 ? gDone / meta.gameCount : 0;
        }
      } else if (meta.starType === 'obj_tabs') {
        if (ms[meta.starsKey] || ms[meta.badgesKey]) {
          hasStorageData = true;
          const saved = safeJsonParse(ms[meta.starsKey], {});
          const badges = safeJsonParse(ms[meta.badgesKey], {});
          let doneTotal = 0;
          (meta.tabKeys || []).forEach(tk => {
            if (Array.isArray(saved[tk])) doneTotal += new Set(saved[tk]).size;
          });
          doneTotal = Math.min(meta.totalStars, doneTotal);
          const gDone = countBadges(badges, meta.gameCount);
          const ratio = ((doneTotal / meta.totalStars) + gDone) / (1 + meta.gameCount);
          storagePct = clampPct(ratio * 100);
          studyDoneCount = doneTotal;
          studyTotalCount = meta.totalStars;
          studyRatio = meta.totalStars > 0 ? doneTotal / meta.totalStars : 0;
          activityRatio = meta.gameCount > 0 ? gDone / meta.gameCount : 0;
        }
      } else if (meta.starType === 'array') {
        if (ms[meta.starsKey] || ms[meta.badgesKey]) {
          hasStorageData = true;
          const stars = safeJsonParse(ms[meta.starsKey], []);
          const badges = safeJsonParse(ms[meta.badgesKey], {});
          const doneS = Array.isArray(stars) ? Math.min(meta.totalStars, new Set(stars).size) : 0;
          const gDone = countBadges(badges, meta.gameCount);
          const ratio = ((doneS / meta.totalStars) + gDone) / (1 + meta.gameCount);
          storagePct = clampPct(ratio * 100);
          studyDoneCount = doneS;
          studyTotalCount = meta.totalStars;
          studyRatio = meta.totalStars > 0 ? doneS / meta.totalStars : 0;
          activityRatio = meta.gameCount > 0 ? gDone / meta.gameCount : 0;
        }
      }
    }

    const lockPct = lockRec && typeof lockRec.percent === 'number'
      ? clampPct(lockRec.percent)
      : (lockRec && lockRec.completed ? 100 : null);

    let yuzde = 0;
    if (lockPct !== null && storagePct !== null) {
      yuzde = Math.max(lockPct, storagePct);
    } else if (lockPct !== null) {
      yuzde = lockPct;
    } else if (storagePct !== null) {
      yuzde = storagePct;
    }

    // Geriye dönük uyumluluk: Eski kayıtlarda modül manuel "Tamamlandı" işaretlendiyse ve
    // detaylı yüzde yoksa öğrencinin eski emeğini koru (%80 kabul et).
    const legacyDone = !!(itemRec && itemRec.done);
    if (legacyDone && !hasStorageData && lockPct === null && yuzde < 80) {
      yuzde = 80;
    }

    const visits = itemRec && typeof itemRec.visits === 'number' ? itemRec.visits : 0;
    const audioPlays = itemRec && typeof itemRec.audioPlays === 'number' ? itemRec.audioPlays : 0;
    const sayfaOkundu = visits > 0 || audioPlays > 0 || studyDoneCount > 0 || yuzde >= 80 || legacyDone;

    return {
      modulId,
      ad: meta ? meta.ad : modulId,
      sayfa: meta ? meta.sayfa : '',
      yuzde,
      sayfaOkundu,
      studyDoneCount,
      studyTotalCount,
      studyYuzde: clampPct(studyRatio * 100),
      etkinlikYuzde: clampPct(activityRatio * 100),
      tamamlandi80: sayfaOkundu && yuzde >= 80,
      tamamlandi100: sayfaOkundu && yuzde >= 100
    };
  }

  /**
   * Toplam sesli dinleme sayısını hesaplar (mevcut profil items.*.audioPlays toplamı).
   */
  function toplamDinlemeSayisi(ogrenciProfili) {
    if (!ogrenciProfili || !ogrenciProfili.items) return 0;
    return Object.values(ogrenciProfili.items).reduce((acc, rec) => {
      return acc + (rec && typeof rec.audioPlays === 'number' ? rec.audioPlays : 0);
    }, 0);
  }

  /**
   * Yanlışlarımla Kısa Antrenman / Tamir görevi tamamlanma sayısını hesaplar.
   * Profildeki tamirCount + modül badges.repairedCount + gelecekteki drillCount alanlarını birleştirir.
   */
  function toplamHataAntrenmaniSayisi(ogrenciProfili) {
    if (!ogrenciProfili) return 0;
    let totalTamirEvents = 0;
    if (ogrenciProfili.items) {
      Object.values(ogrenciProfili.items).forEach(rec => {
        if (rec && typeof rec.tamirCount === 'number') totalTamirEvents += rec.tamirCount;
      });
    }
    let totalRepairedBadges = 0;
    const ms = ogrenciProfili.moduleStorage || {};
    Object.keys(MODUL_BILGILERI).forEach(modId => {
      const meta = MODUL_BILGILERI[modId];
      if (meta && meta.badgesKey && ms[meta.badgesKey]) {
        const b = safeJsonParse(ms[meta.badgesKey], {});
        if (b && typeof b.repairedCount === 'number') totalRepairedBadges += b.repairedCount;
      }
    });
    const directCount = typeof ogrenciProfili.hataAntrenmaniSayisi === 'number'
      ? ogrenciProfili.hataAntrenmaniSayisi
      : 0;
    return Math.max(directCount, totalTamirEvents, totalRepairedBadges);
  }

  /**
   * Tek bir bölgenin özet durumunu hesaplar.
   */
  function hesaplaBolgeDurumu(ogrenciProfili, bolgeId, minYuzde, sayfaOkumaZorunlu) {
    const grup = getGrup(ogrenciProfili);
    const modIds = getBolgeModulleri(bolgeId, grup);
    const hedefPct = typeof minYuzde === 'number' ? minYuzde : 80;
    const okumaSart = sayfaOkumaZorunlu !== false;
    const modDurumlari = modIds.map(id => hesaplaModulDurumu(ogrenciProfili, id));

    let tamamlanan = 0;
    let oranToplam = 0;
    let ilkEksikModulId = null;

    modDurumlari.forEach(m => {
      const ok = m.yuzde >= hedefPct && (!okumaSart || m.sayfaOkundu);
      if (ok) {
        tamamlanan += 1;
        oranToplam += 100;
      } else {
        if (!ilkEksikModulId) ilkEksikModulId = m.modulId;
        const pctOran = Math.min(99, Math.round((m.yuzde / hedefPct) * 100));
        oranToplam += okumaSart && !m.sayfaOkundu ? Math.min(pctOran, 50) : pctOran;
      }
    });

    const toplam = modDurumlari.length;
    const tamamlandi = toplam > 0 && tamamlanan === toplam;
    const yuzde = toplam > 0 ? (tamamlandi ? 100 : Math.min(99, Math.round(oranToplam / toplam))) : 0;

    return {
      bolgeId,
      ad: getBolgeAdi(bolgeId, grup),
      ikon: BOLGE_HARITASI[bolgeId] ? BOLGE_HARITASI[bolgeId].ikon : '📘',
      moduller: modDurumlari,
      tamamlanan,
      toplam,
      yuzde,
      tamamlandi,
      ilkEksikModulId: ilkEksikModulId || (modIds[0] || null)
    };
  }

  /* ------------------------------------------------------------------------
     5. ANA DENETİM FONKSİYONU
        oyunKilitDurumu(oyunId, ogrenciProfili, bypassAktif)
        Dönüş:
        {
          acik: boolean,
          gercekAcik: boolean,
          bypassAktif: boolean,
          yuzde: number,
          katman: string,
          etiket: string,
          aciklama: string,
          sartlar: [{ metin, tamamlandi, hedefModulId, mevcutYuzde, hedefYuzde }]
        }
     ------------------------------------------------------------------------ */
  function oyunKilitDurumu(oyunId, ogrenciProfili, bypassAktif) {
    const bypass = Boolean(bypassAktif);
    const kuralKaydi = OYUN_KILIT_KURALLARI[oyunId];

    // Tanımlı kural yoksa güvenli varsayılan: açık
    if (!kuralKaydi) {
      return {
        acik: true,
        gercekAcik: true,
        bypassAktif: bypass,
        yuzde: 100,
        katman: 'bonus',
        etiket: '🎮 Serbest Oyun',
        aciklama: 'Bu oyun için ek kilit şartı tanımlanmamış.',
        sartlar: []
      };
    }

    const grup = getGrup(ogrenciProfili);
    const kuralListesi = Array.isArray(kuralKaydi.kurallar)
      ? kuralKaydi.kurallar
      : (kuralKaydi.kurallar && Array.isArray(kuralKaydi.kurallar[grup])
          ? kuralKaydi.kurallar[grup]
          : []);

    const sartlar = [];
    const agirlikliOranlar = [];

    kuralListesi.forEach(kural => {
      if (!kural || !kural.tip) return;

      /* --- 1) TEK BÖLGE ŞARTI (Her modül kendi satırı + Derse Git butonuyla listelenir) --- */
      if (kural.tip === 'bolge') {
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 80;
        const okumaZorunlu = kural.sayfaOkumaZorunlu !== false;
        const bDurum = hesaplaBolgeDurumu(ogrenciProfili, kural.bolgeId, minYuzde, okumaZorunlu);

        bDurum.moduller.forEach(m => {
          const tamam = m.yuzde >= minYuzde && (!okumaZorunlu || m.sayfaOkundu);
          const oran = tamam
            ? 100
            : Math.min(99, Math.round((m.yuzde / minYuzde) * 100));
          const durumNotu = tamam
            ? `Ders okundu • %${m.yuzde}`
            : (!m.sayfaOkundu
                ? `Ders okunmadı • %${m.yuzde} / %${minYuzde}`
                : `Ders okundu • %${m.yuzde} / %${minYuzde}`);

          sartlar.push({
            metin: `${getModulAdi(m.modulId)} — ${durumNotu}`,
            tamamlandi: tamam,
            hedefModulId: m.modulId,
            mevcutYuzde: m.yuzde,
            hedefYuzde: minYuzde
          });
          agirlikliOranlar.push(oran);
        });
        return;
      }

      /* --- 2) TÜM BÖLGELER ŞARTI (4 Bölge >= %80 + Ders Sayfaları Okundu) --- */
      if (kural.tip === 'tum_bolgeler') {
        const bolgeIds = Array.isArray(kural.bolgeIds) && kural.bolgeIds.length ? kural.bolgeIds : BOLGE_SIRASI;
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 80;
        const okumaZorunlu = kural.sayfaOkumaZorunlu !== false;

        bolgeIds.forEach(bid => {
          const bDurum = hesaplaBolgeDurumu(ogrenciProfili, bid, minYuzde, okumaZorunlu);
          sartlar.push({
            metin: `${bDurum.ad} (${bDurum.tamamlanan}/${bDurum.toplam} modül ≥%${minYuzde} • %${bDurum.yuzde})`,
            tamamlandi: bDurum.tamamlandi,
            hedefModulId: bDurum.ilkEksikModulId,
            mevcutYuzde: bDurum.yuzde,
            hedefYuzde: 100
          });
          agirlikliOranlar.push(bDurum.yuzde);
        });
        return;
      }

      /* --- 3) BELİRLİ MODÜL YÜZDESİ (Örn. Cezim %100, Şedde %100) --- */
      if (kural.tip === 'modul_yuzde') {
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 100;
        const m = hesaplaModulDurumu(ogrenciProfili, kural.modulId);
        const tamam = m.yuzde >= minYuzde;
        const oran = tamam ? 100 : Math.min(99, Math.round((m.yuzde / minYuzde) * 100));

        sartlar.push({
          metin: `${getModulAdi(m.modulId)} — %${m.yuzde} / %${minYuzde}`,
          tamamlandi: tamam,
          hedefModulId: m.modulId,
          mevcutYuzde: m.yuzde,
          hedefYuzde: minYuzde
        });
        agirlikliOranlar.push(oran);
        return;
      }

      /* --- 4) SEÇİLİ BÖLGELERDEN EN AZ N MODÜL %100 (Örn. 1–2. Bölgeden 3 modül %100) --- */
      if (kural.tip === 'bolgelerden_min_ustalik') {
        const bolgeIds = Array.isArray(kural.bolgeIds) ? kural.bolgeIds : ['bolge1', 'bolge2'];
        const minAdet = typeof kural.minAdet === 'number' ? kural.minAdet : 3;
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 100;

        const havuzSet = new Set();
        bolgeIds.forEach(bid => getBolgeModulleri(bid, grup).forEach(mid => havuzSet.add(mid)));
        const havuz = Array.from(havuzSet).map(mid => hesaplaModulDurumu(ogrenciProfili, mid));

        const tamOlanlar = havuz.filter(m => m.yuzde >= minYuzde);
        const tamam = tamOlanlar.length >= minAdet;
        const eksikler = havuz
          .filter(m => m.yuzde < minYuzde)
          .sort((a, b) => b.yuzde - a.yuzde);
        const hedefMod = eksikler.length ? eksikler[0].modulId : (havuz[0] ? havuz[0].modulId : null);

        const enIyiN = havuz
          .slice()
          .sort((a, b) => b.yuzde - a.yuzde)
          .slice(0, minAdet);
        const oran = tamam
          ? 100
          : (minAdet > 0
              ? Math.min(99, Math.round(enIyiN.reduce((s, x) => s + Math.min(100, (x.yuzde / minYuzde) * 100), 0) / minAdet))
              : 0);

        const bolgeEtiket = bolgeIds.map(bid => (BOLGE_HARITASI[bid] ? `${BOLGE_HARITASI[bid].sira}.` : bid)).join('–') + ' Bölge';
        sartlar.push({
          metin: `${bolgeEtiket} modüllerinden en az ${minAdet} tanesinde %${minYuzde} başarı (${tamOlanlar.length}/${minAdet})`,
          tamamlandi: tamam,
          hedefModulId: hedefMod,
          mevcutYuzde: oran,
          hedefYuzde: 100
        });
        agirlikliOranlar.push(oran);
        return;
      }

      /* --- 5) ÇABA ŞARTI: TOPLAM DİNLEME SAYISI >= HEDEF --- */
      if (kural.tip === 'toplam_dinleme') {
        const hedef = typeof kural.hedef === 'number' ? kural.hedef : 80;
        const mevcut = toplamDinlemeSayisi(ogrenciProfili);
        const tamam = mevcut >= hedef;
        const oran = tamam ? 100 : Math.min(99, Math.round((mevcut / hedef) * 100));

        // Öğrenciyi grubundaki tamamlanmamış ilk modüle yönlendir
        const grupModulleri = getGrubunTumModulleri(grup);
        const ilkEksik = grupModulleri.find(mid => hesaplaModulDurumu(ogrenciProfili, mid).yuzde < 100);
        const hedefMod = ilkEksik || grupModulleri[0] || 'm01';

        sartlar.push({
          metin: `Toplam sesli dinleme sayısı en az ${hedef} olmalı (${mevcut} / ${hedef} dinleme • %${oran})`,
          tamamlandi: tamam,
          hedefModulId: hedefMod,
          mevcutYuzde: oran,
          hedefYuzde: 100
        });
        agirlikliOranlar.push(oran);
        return;
      }

      /* --- 6) HIZ / USTALIK: HERHANGİ BİR BÖLGEDEKİ TÜM MODÜLLER %100 --- */
      if (kural.tip === 'herhangi_bir_bolge_tam') {
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 100;
        const bolgeler = BOLGE_SIRASI.map(bid => hesaplaBolgeDurumu(ogrenciProfili, bid, minYuzde, true));
        const biten = bolgeler.find(b => b.tamamlandi);
        const enYakin = bolgeler.slice().sort((a, b) => b.yuzde - a.yuzde)[0] || bolgeler[0];
        const tamam = Boolean(biten);
        const oran = tamam ? 100 : (enYakin ? enYakin.yuzde : 0);

        sartlar.push({
          metin: tamam
            ? `${biten.ad} tüm modülleri %${minYuzde} tamamlandı!`
            : `Herhangi bir bölgedeki tüm modülleri %${minYuzde} tamamla (En yakın: ${enYakin.ad} • %${enYakin.yuzde})`,
          tamamlandi: tamam,
          hedefModulId: enYakin ? enYakin.ilkEksikModulId : null,
          mevcutYuzde: oran,
          hedefYuzde: 100
        });
        agirlikliOranlar.push(oran);
        return;
      }

      /* --- 7) TOPLAM EN AZ N MODÜLDE %100 USTALIK (Büyük Final) --- */
      if (kural.tip === 'toplam_ustalik_modulu') {
        const minAdet = typeof kural.minAdet === 'number' ? kural.minAdet : 5;
        const minYuzde = typeof kural.minYuzde === 'number' ? kural.minYuzde : 100;
        const grupModulleri = getGrubunTumModulleri(grup);
        const durumlar = grupModulleri.map(mid => hesaplaModulDurumu(ogrenciProfili, mid));
        const tamOlanlar = durumlar.filter(m => m.yuzde >= minYuzde);
        const tamam = tamOlanlar.length >= minAdet;
        const eksikler = durumlar.filter(m => m.yuzde < minYuzde).sort((a, b) => b.yuzde - a.yuzde);
        const hedefMod = eksikler.length ? eksikler[0].modulId : (grupModulleri[0] || null);
        const enIyiN = durumlar.slice().sort((a, b) => b.yuzde - a.yuzde).slice(0, minAdet);
        const oran = tamam
          ? 100
          : (minAdet > 0
              ? Math.min(99, Math.round(enIyiN.reduce((s, x) => s + Math.min(100, (x.yuzde / minYuzde) * 100), 0) / minAdet))
              : 0);

        sartlar.push({
          metin: `Toplam en az ${minAdet} modülde %${minYuzde} ustalık (${tamOlanlar.length} / ${minAdet} modül • %${oran})`,
          tamamlandi: tamam,
          hedefModulId: hedefMod,
          mevcutYuzde: oran,
          hedefYuzde: 100
        });
        agirlikliOranlar.push(oran);
        return;
      }

      /* --- 8) HATA AVCISI: YANLIŞLARIMLA KISA ANTRENMAN / TAMİR >= HEDEF --- */
      if (kural.tip === 'hata_antrenmani') {
        const hedef = typeof kural.hedef === 'number' ? kural.hedef : 2;
        const mevcut = toplamHataAntrenmaniSayisi(ogrenciProfili);
        const tamam = mevcut >= hedef;
        const oran = tamam ? 100 : Math.min(99, Math.round((mevcut / hedef) * 100));
        const grupModulleri = getGrubunTumModulleri(grup);
        const hedefMod = grupModulleri[0] || 'm01';

        sartlar.push({
          metin: `Yanlışlarımla Kısa Antrenman / Tamir görevi en az ${hedef} kez tamamlanmalı (${mevcut} / ${hedef})`,
          tamamlandi: tamam,
          hedefModulId: hedefMod,
          mevcutYuzde: oran,
          hedefYuzde: 100
        });
        agirlikliOranlar.push(oran);
      }
    });

    const gercekAcik = sartlar.length === 0 || sartlar.every(s => s.tamamlandi);
    const yuzde = gercekAcik
      ? 100
      : (agirlikliOranlar.length > 0
          ? Math.min(99, Math.round(agirlikliOranlar.reduce((a, b) => a + b, 0) / agirlikliOranlar.length))
          : 0);

    return {
      acik: gercekAcik || bypass,
      gercekAcik,
      bypassAktif: bypass,
      yuzde,
      katman: kuralKaydi.katman || 'bonus',
      etiket: kuralKaydi.etiket || '🎮 Oyun',
      aciklama: kuralKaydi.aciklama || '',
      sartlar
    };
  }

  /**
   * Öğrencinin 4 bölge özetini ve tüm aktif oyunların kilit özetini döndürür.
   */
  function profilOyunOzeti(ogrenciProfili, oyunListesi, bypassAktif) {
    const bypass = Boolean(bypassAktif);
    const bolgeler = BOLGE_SIRASI.map(bid => hesaplaBolgeDurumu(ogrenciProfili, bid, 80, true));
    const liste = Array.isArray(oyunListesi)
      ? oyunListesi
      : Object.values(OYUN_KILIT_KURALLARI).filter(k => k.aktif).map(k => ({ id: k.oyunId }));

    const durumMap = {};
    let acikSayisi = 0;
    let gercekAcikSayisi = 0;
    let toplamYuzde = 0;

    liste.forEach(item => {
      const id = typeof item === 'string' ? item : item.id;
      const d = oyunKilitDurumu(id, ogrenciProfili, bypass);
      durumMap[id] = d;
      if (d.acik) acikSayisi += 1;
      if (d.gercekAcik) gercekAcikSayisi += 1;
      toplamYuzde += d.yuzde;
    });

    const toplamOyun = liste.length;
    const ortalamaYuzde = toplamOyun > 0 ? Math.round(toplamYuzde / toplamOyun) : 0;

    return {
      grup: getGrup(ogrenciProfili),
      bypassAktif: bypass,
      bolgeler,
      durumMap,
      acikSayisi,
      gercekAcikSayisi,
      toplamOyun,
      ortalamaYuzde
    };
  }

  /* ------------------------------------------------------------------------
     6. GLOBAL DIŞA AKTARIM (Çevrimdışı tarayıcı + Node/test uyumlu)
     ------------------------------------------------------------------------ */
  const api = {
    MODUL_BILGILERI,
    BOLGE_HARITASI,
    BOLGE_SIRASI,
    OYUN_KILIT_KURALLARI,
    oyunKilitDurumu,
    hesaplaModulDurumu,
    hesaplaBolgeDurumu,
    toplamDinlemeSayisi,
    toplamHataAntrenmaniSayisi,
    profilOyunOzeti,
    getBolgeModulleri,
    getBolgeAdi,
    getModulAdi,
    getModulKisaAdi
  };

  global.OYUN_KILIT_KURALLARI = OYUN_KILIT_KURALLARI;
  global.oyunKilitDurumu = oyunKilitDurumu;
  global.KilitMotoru = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
