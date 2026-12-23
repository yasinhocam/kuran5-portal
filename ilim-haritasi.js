/* ==========================================================================
   5. SINIF KUR'AN-I KERİM PORTALI — İLİM YOLCULUĞU GÖRSEL GÖREV HARİTASI
   Tamamen çevrimdışı (offline-first), dış kütüphanesiz saf JavaScript.
   Mevcut UNITS, GAMES, activeProfile, KilitMotoru ve Öğretmen Bypass
   mekanizmalarıyla salt-okunur ve geriye dönük uyumlu çalışır.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ==========================================================================
     1. KOLAY KOORDİNAT AYAR BÖLÜMÜ (Öğretmen İçin Tek Noktadan Düzenlenebilir)
        Konsoldan `window.haritaKoordinatModu = true` yazıp haritada herhangi
        bir yere tıklayarak anlık `left: X%, top: Y%` değerini okuyabilirsiniz.
     ========================================================================== */
  const HARITA_GORSELLERI = {
    anaHarita: 'assets/img/harita/ana-harita.jpeg',
    kandil: 'assets/img/harita/kandil.png'
  };

  /**
   * 1. Katman: Ana Dünya Haritası üzerindeki 6 Ada ve müfredat eşleşmesi.
   * Yeni bir bölüm eklendiğinde (ör. UNITS içine id: 'u6') otomatik aktifleşir.
   */
  const ANA_HARITA_ADALARI = [
    {
      unitId: 'u1',
      bolgeNo: 1,
      ad: 'Harf Bahçesi',
      altBaslik: 'Harfler ve Harekeler',
      gorsel: 'assets/img/harita/bolge-1.jpeg',
      x: 19,
      y: 72,
      kandilOffsetY: -12,
      hedefOyunId: 'g08'
    },
    {
      unitId: 'u2',
      bolgeNo: 2,
      ad: 'Ses Köprüsü',
      altBaslik: 'Cezim, Şedde ve Tenvin',
      gorsel: 'assets/img/harita/bolge-2.jpeg',
      x: 50,
      y: 74,
      kandilOffsetY: -12,
      hedefOyunId: 'g07'
    },
    {
      unitId: 'u3',
      bolgeNo: 3,
      ad: 'Med Adası',
      altBaslik: 'Med Harfleri ve Asar–Çeker',
      gorsel: 'assets/img/harita/bolge-3.jpeg',
      x: 81,
      y: 75,
      kandilOffsetY: -12,
      hedefOyunId: 'g04'
    },
    {
      unitId: 'u4',
      bolgeNo: 4,
      ad: 'Hikmet Kapısı',
      altBaslik: 'Özel Okuma Kuralları',
      gorsel: 'assets/img/harita/bolge-4.jpeg',
      x: 19,
      y: 32,
      kandilOffsetY: -12,
      hedefOyunId: 'g01'
    },
    {
      unitId: 'u5',
      bolgeNo: 5,
      ad: 'Tilavet Zirvesi',
      altBaslik: 'Sure ve Ayet Tilaveti',
      gorsel: 'assets/img/harita/bolge-5.jpeg',
      x: 50,
      y: 26,
      kandilOffsetY: -12,
      hedefOyunId: 'g09'
    },
    {
      unitId: 'u6',
      bolgeNo: 6,
      ad: 'Tecvid Diyarı',
      altBaslik: 'Tecvid Kuralları',
      gorsel: 'assets/img/harita/bolge-6.jpeg',
      x: 82,
      y: 29,
      kandilOffsetY: -12,
      hedefOyunId: null
    }
  ];

  /**
   * 2. Katman: Her bölgenin taş yolu üzerindeki durak koordinatları ve sağdaki
   * kemerli Bölge Oyun Kapısı konumu (yüzdelik x = left%, y = top%).
   * Modül sayısı değişirse duraklar otomatik sırayla bu noktalar üzerine yerleşir;
   * nokta sayısından fazla modül olursa yol çizgisi boyunca otomatik dağıtılır.
   */
  const BOLGE_YOL_NOKTALARI = {
    u1: {
      duraklar: [
        { x: 22, y: 78 },
        { x: 19, y: 50 },
        { x: 36, y: 36 },
        { x: 54, y: 57 },
        { x: 70, y: 63 }
      ],
      kapi: { x: 85, y: 40 }
    },
    u2: {
      duraklar: [
        { x: 24, y: 69 },
        { x: 31, y: 35 },
        { x: 75, y: 49 }
      ],
      kapi: { x: 88, y: 28 }
    },
    u3: {
      duraklar: [
        { x: 23, y: 52 },
        { x: 43, y: 40 },
        { x: 46, y: 78 },
        { x: 73, y: 62 }
      ],
      kapi: { x: 85, y: 35 }
    },
    u4: {
      duraklar: [
        { x: 27, y: 74 },
        { x: 48, y: 52 },
        { x: 46, y: 81 },
        { x: 72, y: 73 }
      ],
      kapi: { x: 82, y: 37 }
    },
    u5: {
      duraklar: [
        { x: 21, y: 83 },
        { x: 42, y: 81 },
        { x: 67, y: 77 },
        { x: 62, y: 64 },
        { x: 54, y: 51 }
      ],
      kapi: { x: 70, y: 33 }
    },
    u6: {
      duraklar: [
        { x: 16, y: 62 },
        { x: 27, y: 54 },
        { x: 40, y: 64 },
        { x: 46, y: 80 },
        { x: 64, y: 71 }
      ],
      kapi: { x: 75, y: 53 }
    }
  };

  /* Kısa ve okunaklı durak etiketleri (yeni modüllerde otomatik kısaltma devrededir) */
  const KISA_MODUL_ADLARI = {
    m01: "Kur'an Harfleri",
    m02: 'Başta-Ortada-Sonda',
    m03: 'Üstün Harekesi',
    m04: 'Esre Harekesi',
    m05: 'Ötre Harekesi',
    m06: 'Cezim',
    m07: 'Şedde',
    m08: 'Tenvin',
    m09: 'Med Elif (ا)',
    m10: 'Med Vav (و)',
    m11: 'Med Ye (ي)',
    m12: 'Âsar ve Çeker',
    m13: 'Lafzatullah',
    m14: 'Med ve Kasır',
    m15: 'Zamir Kuralı',
    m16: 'Hurufımukattaa',
    m26: 'Mikro-Atölye',
    m17: 'Fâtiha Suresi',
    m18: 'Bakara (1–5)',
    m19: 'Bakara (6–16)',
    m20: 'Yâsîn 1. Sayfa',
    m21: 'Yâsîn 2. Sayfa',
    m22: 'Yâsîn 3. Sayfa',
    m23: 'Yâsîn 4. Sayfa',
    m24: 'Yâsîn 5. Sayfa',
    m25: 'Yâsîn 6. Sayfa'
  };

  const VIEW_MODE_STORAGE_KEY = 'kuran5_modules_view_mode';
  const YASIN_DEFAULT_IDS = ['m20', 'm21', 'm22', 'm23', 'm24', 'm25'];

  /* ==========================================================================
     2. ÇALIŞMA DURUMU VE KOORDİNAT MODU DEĞİŞKENİ
     ========================================================================== */
  let currentViewMode = loadSavedViewMode();
  let selectedUnitId = null; // null = 1. Katman (Ana Harita), 'u1'..'u6' = 2. Katman
  let lastCoordClick = null;
  let lastRenderedProfile = null;
  let coordModeFlag = false;

  // window.haritaKoordinatModu = true / false yapıldığında haritayı otomatik tazele
  if (!Object.getOwnPropertyDescriptor(global, 'haritaKoordinatModu')) {
    Object.defineProperty(global, 'haritaKoordinatModu', {
      configurable: true,
      enumerable: true,
      get: function () {
        return coordModeFlag;
      },
      set: function (val) {
        coordModeFlag = Boolean(val);
        if (!coordModeFlag) lastCoordClick = null;
        if (lastRenderedProfile) {
          renderMapView(lastRenderedProfile);
        }
      }
    });
  }

  function loadSavedViewMode() {
    try {
      const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (saved === 'list' || saved === 'map') return saved;
    } catch (e) {}
    return 'map';
  }

  function saveViewMode(mode) {
    currentViewMode = mode === 'list' ? 'list' : 'map';
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, currentViewMode);
    } catch (e) {}
  }

  /* ==========================================================================
     3. PORTAL VERİLERİNE GÜVENLİ ERİŞİM (SALT-OKUNUR)
     ========================================================================== */
  function getUnits() {
    if (typeof UNITS !== 'undefined' && Array.isArray(UNITS)) return UNITS;
    if (Array.isArray(global.UNITS)) return global.UNITS;
    return [];
  }

  function getGames() {
    if (typeof GAMES !== 'undefined' && Array.isArray(GAMES)) return GAMES;
    if (Array.isArray(global.GAMES)) return global.GAMES;
    return [];
  }

  function getYasinIds() {
    if (typeof YASIN_IDS !== 'undefined' && Array.isArray(YASIN_IDS)) return YASIN_IDS;
    return YASIN_DEFAULT_IDS;
  }

  function getPrereqIds() {
    if (typeof PREREQ_MOD_IDS !== 'undefined' && Array.isArray(PREREQ_MOD_IDS)) return PREREQ_MOD_IDS;
    return ['m02', 'm03', 'm04', 'm05', 'm20', 'm21'];
  }

  function isBypassActive() {
    if (typeof isTeacherBypassActive === 'function') return isTeacherBypassActive();
    if (typeof global.isTeacherBypassActive === 'function') return global.isTeacherBypassActive();
    return false;
  }

  function safeEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str || '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function safeToast(msg) {
    if (typeof showPortalToast === 'function') {
      showPortalToast(msg);
    }
  }

  function triggerOpenItem(itemId, isGame) {
    if (typeof openItem === 'function') {
      openItem(itemId, Boolean(isGame));
    } else if (typeof global.openItem === 'function') {
      global.openItem(itemId, Boolean(isGame));
    }
  }

  function triggerSwitchTab(tab) {
    if (typeof switchTab === 'function') {
      switchTab(tab);
    } else if (typeof global.switchTab === 'function') {
      global.switchTab(tab);
    }
  }

  function getShortLabel(item) {
    if (!item) return '';
    if (KISA_MODUL_ADLARI[item.id]) return KISA_MODUL_ADLARI[item.id];
    const clean = String(item.title || '').replace(/^[^A-Za-zÇĞİÖŞÜçğıöşü0-9]+/, '').trim();
    return clean.length > 22 ? clean.slice(0, 20) + '…' : clean;
  }

  /**
   * Bir modülün %0..%100 ilerlemesini ve 4 görsel durumunu hesaplar.
   * Mevcut KilitMotoru.hesaplaModulDurumu + isModuleEffectivelyDone ile %100 uyumludur.
   */
  function getModuleProgress(profile, modId) {
    let pct = 0;
    let done = false;

    if (global.KilitMotoru && typeof global.KilitMotoru.hesaplaModulDurumu === 'function') {
      const md = global.KilitMotoru.hesaplaModulDurumu(profile, modId);
      if (md && typeof md.yuzde === 'number') pct = md.yuzde;
    } else if (typeof getModLockState === 'function') {
      pct = getModLockState(profile, modId).percent || 0;
    }

    if (typeof isModuleEffectivelyDone === 'function') {
      done = isModuleEffectivelyDone(profile, modId);
    } else {
      done = pct >= 80 || !!(profile && profile.items && profile.items[modId] && profile.items[modId].done);
    }

    // Ön koşul olmayan modüllerde manuel "✓" işaretlendiyse Liste görünümüyle tutarlı kal
    const isPrereq = getPrereqIds().includes(modId);
    if (!isPrereq && done && pct < 80) {
      pct = 80;
    }
    if (pct >= 80) {
      done = true;
    }

    let state = 'not_started';
    if (pct >= 100) state = 'mastery';
    else if (done || pct >= 80) state = 'done';
    else if (pct > 0) state = 'progress';

    return {
      modId: modId,
      percent: Math.max(0, Math.min(100, Math.round(pct))),
      done: done,
      state: state
    };
  }

  function getUnitById(unitId) {
    return getUnits().find(function (u) { return u.id === unitId; }) || null;
  }

  function getRegionStats(profile, unitId) {
    const unit = getUnitById(unitId);
    const items = unit && Array.isArray(unit.items) ? unit.items : [];
    const total = items.length;
    if (!total) {
      return {
        hasModules: false,
        total: 0,
        doneCount: 0,
        percent: 0,
        allDone: false,
        items: [],
        missingItems: []
      };
    }

    let doneCount = 0;
    let pctSum = 0;
    const missingItems = [];

    items.forEach(function (item) {
      const mp = getModuleProgress(profile, item.id);
      if (mp.done) {
        doneCount += 1;
        pctSum += 100;
      } else {
        pctSum += Math.min(99, Math.round((mp.percent / 80) * 100));
        missingItems.push({ item: item, progress: mp });
      }
    });

    const allDone = doneCount === total;
    const percent = allDone ? 100 : Math.min(99, Math.round(pctSum / total));

    return {
      hasModules: true,
      total: total,
      doneCount: doneCount,
      percent: percent,
      allDone: allDone,
      items: items,
      missingItems: missingItems
    };
  }

  /**
   * Öğrencinin çalışma grubuna (Cüz / Kur'an) göre sıradaki aktif modülü ve
   * bulunduğu adayı belirler. Kandil (kandil.png) bu ada ve durağın üzerinde parlar.
   */
  function findActiveTarget(profile) {
    const units = getUnits();
    const allModules = [];
    const modToUnit = {};
    units.forEach(function (u) {
      (u.items || []).forEach(function (item) {
        allModules.push(item);
        modToUnit[item.id] = u.id;
      });
    });

    if (!allModules.length) return null;

    let orderedIds = [];
    if (profile && profile.grup === 'kuran') {
      // Kur'an Grubu öncelik sırası: Mikro-Atölye -> Yâsîn 1-6 -> Fâtiha/Bakara -> Özel Kurallar -> Diğerleri
      const kuranPriority = [
        'm26', 'm20', 'm21', 'm22', 'm23', 'm24', 'm25',
        'm17', 'm18', 'm19',
        'm13', 'm14', 'm15', 'm16'
      ];
      const seen = new Set();
      kuranPriority.forEach(function (id) {
        if (modToUnit[id] && !seen.has(id)) {
          orderedIds.push(id);
          seen.add(id);
        }
      });
      allModules.forEach(function (m) {
        if (!seen.has(m.id)) {
          orderedIds.push(m.id);
          seen.add(m.id);
        }
      });
    } else {
      // Cüz Grubu: 1. Bölgeden başlayarak doğal müfredat sırası
      orderedIds = allModules.map(function (m) { return m.id; });
    }

    let nextId = orderedIds.find(function (id) {
      return !getModuleProgress(profile, id).done;
    });

    // Tüm modüller %80+ bittiyse %100 olmayan ilk modülü öner, hepsi %100 ise ilk modül
    if (!nextId) {
      nextId = orderedIds.find(function (id) {
        return getModuleProgress(profile, id).percent < 100;
      }) || orderedIds[0];
    }

    const modObj = allModules.find(function (m) { return m.id === nextId; }) || allModules[0];
    const unitId = modToUnit[modObj.id] || 'u1';
    const island = ANA_HARITA_ADALARI.find(function (a) { return a.unitId === unitId; }) || ANA_HARITA_ADALARI[0];

    return {
      unitId: unitId,
      island: island,
      modId: modObj.id,
      item: modObj,
      isYasin: getYasinIds().includes(modObj.id)
    };
  }

  /* ==========================================================================
     4. BÖLGE İÇİ DİNAMİK DURAK OLUŞTURMA (5. BÖLÜMDE YÂSÎN GRUP DURAĞI)
     ========================================================================== */
  function buildRegionStops(profile, unitId) {
    const unit = getUnitById(unitId);
    if (!unit || !Array.isArray(unit.items) || !unit.items.length) return [];

    const yasinSet = new Set(getYasinIds());
    const stops = [];
    const yasinItems = [];

    unit.items.forEach(function (item) {
      if (unitId === 'u5' && yasinSet.has(item.id)) {
        yasinItems.push(item);
      } else {
        const mp = getModuleProgress(profile, item.id);
        stops.push({
          type: 'single',
          key: item.id,
          modId: item.id,
          item: item,
          label: getShortLabel(item),
          percent: mp.percent,
          done: mp.done,
          state: mp.state
        });
      }
    });

    // 5. Bölüm: Yâsîn Suresi 6 sayfasını tek özel altın durakta grupla
    if (yasinItems.length > 0) {
      let donePages = 0;
      let masteryPages = 0;
      let pctSum = 0;
      yasinItems.forEach(function (yi) {
        const mp = getModuleProgress(profile, yi.id);
        if (mp.done) donePages += 1;
        if (mp.percent >= 100) masteryPages += 1;
        pctSum += mp.percent;
      });
      const avgPct = Math.round(pctSum / yasinItems.length);
      let groupState = 'not_started';
      if (masteryPages === yasinItems.length) groupState = 'mastery';
      else if (donePages === yasinItems.length) groupState = 'done';
      else if (avgPct > 0 || donePages > 0) groupState = 'progress';

      stops.push({
        type: 'yasin_group',
        key: 'yasin_group',
        items: yasinItems,
        donePages: donePages,
        totalPages: yasinItems.length,
        label: '📖 Yâsîn Suresi • ' + donePages + '/' + yasinItems.length + ' Sayfa',
        percent: avgPct,
        done: donePages === yasinItems.length,
        state: groupState
      });
    }

    return stops;
  }

  /**
   * Verilen durak sayısı için BOLGE_YOL_NOKTALARI içinden koordinat üretir.
   * Durak sayısı tanımlı nokta sayısına eşit veya küçükse doğrudan sırayla yerleştirir;
   * gelecekte daha fazla modül eklenirse yol eğrisi üzerinde eşit aralıklı dağıtır.
   */
  function resolveStopCoordinates(unitId, count) {
    const cfg = BOLGE_YOL_NOKTALARI[unitId];
    const pts = cfg && Array.isArray(cfg.duraklar) && cfg.duraklar.length
      ? cfg.duraklar
      : [{ x: 20, y: 70 }, { x: 42, y: 55 }, { x: 64, y: 60 }, { x: 78, y: 45 }];

    if (count <= 0) return [];
    if (count <= pts.length) {
      return pts.slice(0, count);
    }

    // Poliline boyunca eşit mesafe enterpolasyonu (dinamik genişleme garantisi)
    const segLengths = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1].x - pts[i].x;
      const dy = pts[i + 1].y - pts[i].y;
      const len = Math.hypot(dx, dy);
      segLengths.push(len);
      totalLen += len;
    }

    const result = [];
    for (let k = 0; k < count; k++) {
      const targetDist = count === 1 ? 0 : (k / (count - 1)) * totalLen;
      let acc = 0;
      let placed = false;
      for (let i = 0; i < segLengths.length; i++) {
        const seg = segLengths[i];
        if (acc + seg >= targetDist || i === segLengths.length - 1) {
          const ratio = seg > 0 ? Math.max(0, Math.min(1, (targetDist - acc) / seg)) : 0;
          result.push({
            x: +(pts[i].x + (pts[i + 1].x - pts[i].x) * ratio).toFixed(1),
            y: +(pts[i].y + (pts[i + 1].y - pts[i].y) * ratio).toFixed(1)
          });
          placed = true;
          break;
        }
        acc += seg;
      }
      if (!placed) result.push(pts[pts.length - 1]);
    }
    return result;
  }

  /* ==========================================================================
     5. 8 KÖŞELİ TEZHİP MADALYONU SVG ÜRETİCİ (4 GÖRSEL DURUM)
     ========================================================================== */
  function buildMedallionSvg(state, percent, isYasinGroup) {
    // 8 köşeli Selçuklu / Tezhip yıldızı (iki iç içe 45° döndürülmüş kare)
    let fill = '#fdf8ec';
    let stroke = '#c7932b';
    let innerStroke = 'rgba(180, 125, 30, 0.42)';

    if (state === 'done') {
      fill = '#059669';
      stroke = '#a7f3d0';
      innerStroke = 'rgba(255, 255, 255, 0.35)';
    } else if (state === 'mastery') {
      fill = '#d97706';
      stroke = '#fef08a';
      innerStroke = 'rgba(255, 251, 235, 0.55)';
    } else if (isYasinGroup) {
      fill = '#fef3c7';
      stroke = '#d97706';
      innerStroke = 'rgba(180, 83, 9, 0.38)';
    }

    // İlerleme halkası (%1-%79 arası aktif)
    const r = 46;
    const circumference = +(2 * Math.PI * r).toFixed(2);
    const pctClamped = Math.max(0, Math.min(100, percent || 0));
    const dashOffset = +(circumference * (1 - pctClamped / 100)).toFixed(2);

    const ringHtml = state === 'progress'
      ? '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="6.5"/>' +
        '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#10b981" stroke-width="6.5" stroke-linecap="round" ' +
        'stroke-dasharray="' + circumference + '" stroke-dashoffset="' + dashOffset + '" transform="rotate(-90 50 50)"/>'
      : '';

    const goldAuraHtml = state === 'mastery'
      ? '<circle cx="50" cy="50" r="46" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="5 4" opacity="0.9"/>'
      : '';

    return (
      '<svg class="ilim-stop-svg" viewBox="0 0 100 100" aria-hidden="true">' +
        goldAuraHtml +
        ringHtml +
        '<g>' +
          '<rect x="20" y="20" width="60" height="60" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3.6"/>' +
          '<rect x="20" y="20" width="60" height="60" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3.6" transform="rotate(45 50 50)"/>' +
          '<circle cx="50" cy="50" r="27" fill="' + fill + '" stroke="' + innerStroke + '" stroke-width="1.8"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildPathConnectorSvg(coords, gateCoord) {
    const allPts = coords.slice();
    if (gateCoord) allPts.push(gateCoord);
    if (allPts.length < 2) return '';
    const pointsAttr = allPts.map(function (p) { return p.x + ',' + p.y; }).join(' ');
    return (
      '<svg class="ilim-path-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<polyline points="' + pointsAttr + '" fill="none" stroke="rgba(254, 243, 199, 0.52)" stroke-width="0.65" stroke-dasharray="1.6 1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>'
    );
  }

  /* ==========================================================================
     6. MODALLAR (YÂSÎN 6 SAYFA SEÇİCİ & BÖLGE OYUN KAPISI BİLGİSİ)
     ========================================================================== */
  function ensureMapModals() {
    if (!document.getElementById('ilimYasinModal')) {
      const yModal = document.createElement('div');
      yModal.id = 'ilimYasinModal';
      yModal.className = 'ilim-modal-backdrop';
      yModal.setAttribute('role', 'dialog');
      yModal.setAttribute('aria-modal', 'true');
      yModal.innerHTML =
        '<div class="ilim-modal">' +
          '<div class="ilim-modal-head">' +
            '<div>' +
              '<div class="ilim-modal-title">📖 Yâsîn Suresi — 6 Sayfa Yolculuğu</div>' +
              '<div class="ilim-modal-sub" id="ilimYasinModalSub">Çalışmak istediğin sayfayı seçerek hemen başlayabilirsin.</div>' +
            '</div>' +
            '<button type="button" class="ilim-modal-close" id="ilimYasinModalClose" aria-label="Kapat">✕</button>' +
          '</div>' +
          '<div class="ilim-yasin-grid" id="ilimYasinModalGrid"></div>' +
        '</div>';
      yModal.addEventListener('click', function (ev) {
        if (ev.target === yModal) closeYasinModal();
      });
      document.body.appendChild(yModal);
      document.getElementById('ilimYasinModalClose').addEventListener('click', closeYasinModal);
    }

    if (!document.getElementById('ilimGateModal')) {
      const gModal = document.createElement('div');
      gModal.id = 'ilimGateModal';
      gModal.className = 'ilim-modal-backdrop';
      gModal.setAttribute('role', 'dialog');
      gModal.setAttribute('aria-modal', 'true');
      gModal.innerHTML =
        '<div class="ilim-modal">' +
          '<div class="ilim-modal-head">' +
            '<div>' +
              '<div class="ilim-modal-title" id="ilimGateModalTitle">🔒 Bölge Oyun Kapısı</div>' +
              '<div class="ilim-modal-sub" id="ilimGateModalSub"></div>' +
            '</div>' +
            '<button type="button" class="ilim-modal-close" id="ilimGateModalClose" aria-label="Kapat">✕</button>' +
          '</div>' +
          '<div id="ilimGateModalBody"></div>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-outline" id="ilimGateModalOk">Kapat</button>' +
          '</div>' +
        '</div>';
      gModal.addEventListener('click', function (ev) {
        if (ev.target === gModal) closeGateModal();
      });
      document.body.appendChild(gModal);
      document.getElementById('ilimGateModalClose').addEventListener('click', closeGateModal);
      document.getElementById('ilimGateModalOk').addEventListener('click', closeGateModal);
    }
  }

  function closeYasinModal() {
    const el = document.getElementById('ilimYasinModal');
    if (el) el.classList.remove('open');
  }

  function closeGateModal() {
    const el = document.getElementById('ilimGateModal');
    if (el) el.classList.remove('open');
  }

  function openYasinModal(profile) {
    ensureMapModals();
    const u5 = getUnitById('u5');
    const yasinSet = new Set(getYasinIds());
    const yasinItems = u5 ? (u5.items || []).filter(function (it) { return yasinSet.has(it.id); }) : [];
    const activeTarget = findActiveTarget(profile);

    let doneCount = 0;
    const cardsHtml = yasinItems.map(function (item, idx) {
      const mp = getModuleProgress(profile, item.id);
      if (mp.done) doneCount += 1;
      const isNext = activeTarget && activeTarget.modId === item.id;

      let stateCls = '';
      let statusLabel = 'Başlanmadı';
      if (mp.state === 'mastery') {
        stateCls = 'is-mastery';
        statusLabel = '⭐ %100 Ustalık';
      } else if (mp.state === 'done') {
        stateCls = 'is-done';
        statusLabel = '✓ %' + mp.percent;
      } else if (mp.state === 'progress') {
        statusLabel = '⏳ %' + mp.percent;
      }
      if (isNext && !mp.done) stateCls += ' is-active';

      const verseMatch = String(item.title || '').match(/\(([^)]+)\)/);
      const verseText = verseMatch ? verseMatch[1] : item.page;

      return (
        '<button type="button" class="ilim-yasin-card ' + stateCls + '" data-open-mod="' + safeEscape(item.id) + '">' +
          '<div class="ilim-yasin-top">' +
            '<span class="ilim-yasin-badge">' + (isNext ? '🕯️ ' : '') + (idx + 1) + '. Sayfa</span>' +
            '<span class="ilim-yasin-status">' + statusLabel + '</span>' +
          '</div>' +
          '<div class="ilim-yasin-name">' + safeEscape(verseText) + '</div>' +
          '<div class="ilim-yasin-track"><div class="ilim-yasin-fill" style="width:' + mp.percent + '%;"></div></div>' +
        '</button>'
      );
    }).join('');

    const sub = document.getElementById('ilimYasinModalSub');
    if (sub) {
      sub.textContent = 'Tamamlanan: ' + doneCount + ' / ' + yasinItems.length + ' Sayfa • Çalışmak istediğin sayfaya tıkla.';
    }
    const grid = document.getElementById('ilimYasinModalGrid');
    if (grid) {
      grid.innerHTML = cardsHtml;
      grid.querySelectorAll('[data-open-mod]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const mid = btn.getAttribute('data-open-mod');
          closeYasinModal();
          triggerOpenItem(mid, false);
        });
      });
    }

    document.getElementById('ilimYasinModal').classList.add('open');
  }

  function handleRegionGateClick(profile, island, stats) {
    const bypass = isBypassActive();
    const gateOpen = (stats.hasModules && stats.allDone) || bypass;

    if (gateOpen) {
      const targetGameId = island.hedefOyunId;
      if (targetGameId) {
        const gameExists = getGames().some(function (g) { return g.id === targetGameId; });
        if (gameExists) {
          const canLaunchDirectly = bypass || (
            typeof oyunKilitDurumu === 'function'
              ? oyunKilitDurumu(targetGameId, profile, bypass).acik
              : true
          );
          if (canLaunchDirectly) {
            triggerOpenItem(targetGameId, true);
            return;
          }
        }
      }
      triggerSwitchTab('games');
      safeToast('🎮 ' + island.ad + ' Oyun Kapısı açıldı! Oyun Arenası\'ndan istediğin oyunu seçebilirsin.');
      return;
    }

    // Kapı henüz kilitli: kalan modül sayısını ve doğrudan derse gitme listesini göster
    ensureMapModals();
    const kalan = stats.missingItems.length;
    document.getElementById('ilimGateModalTitle').textContent = '🔒 ' + island.ad + ' Oyun Kapısı';
    document.getElementById('ilimGateModalSub').textContent =
      'Bu kapının altın ışıkla açılması için ' + kalan + ' modülü daha en az %80 tamamlamalısın (' + stats.doneCount + ' / ' + stats.total + ').';

    const listHtml = stats.items.map(function (item) {
      const mp = getModuleProgress(profile, item.id);
      if (mp.done) {
        return (
          '<li class="ilim-gate-row is-done">' +
            '<div class="ilim-gate-row-left">' +
              '<span class="ilim-gate-row-title">✅ ' + safeEscape(item.title) + '</span>' +
              '<span class="ilim-gate-row-sub">Tamamlandı • %' + mp.percent + '</span>' +
            '</div>' +
          '</li>'
        );
      }
      return (
        '<li class="ilim-gate-row">' +
          '<div class="ilim-gate-row-left">' +
            '<span class="ilim-gate-row-title">⏳ ' + safeEscape(item.title) + '</span>' +
            '<span class="ilim-gate-row-sub">İlerleme: %' + mp.percent + ' / %80</span>' +
          '</div>' +
          '<button type="button" class="btn-goto-lesson" data-gate-mod="' + safeEscape(item.id) + '">Derse Git →</button>' +
        '</li>'
      );
    }).join('');

    const body = document.getElementById('ilimGateModalBody');
    body.innerHTML = '<ul class="ilim-gate-list">' + listHtml + '</ul>';
    body.querySelectorAll('[data-gate-mod]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mid = btn.getAttribute('data-gate-mod');
        closeGateModal();
        triggerOpenItem(mid, false);
      });
    });

    document.getElementById('ilimGateModal').classList.add('open');
    if (global.OgretmenRehber && typeof global.OgretmenRehber.destekKilitKapi === 'function') {
      global.OgretmenRehber.destekKilitKapi(island, stats, profile);
    }
  }

  /* ==========================================================================
     7. KOORDİNAT AYAR MODU (window.haritaKoordinatModu = true)
     ========================================================================== */
  function attachCoordHelper(canvasEl, contextLabel) {
    if (!coordModeFlag || !canvasEl) return;

    canvasEl.classList.add('coord-mode-on');

    const banner = document.createElement('div');
    banner.className = 'ilim-coord-banner';
    banner.textContent = '🎯 Koordinat Ayar Modu (' + contextLabel + ') — Haritada istediğin noktaya tıkla';
    canvasEl.appendChild(banner);

    const readout = document.createElement('div');
    readout.className = 'ilim-coord-readout';
    readout.innerHTML = lastCoordClick
      ? '<span>left: ' + lastCoordClick.x + '%, top: ' + lastCoordClick.y + '% &nbsp;|&nbsp; { x: ' + lastCoordClick.x + ', y: ' + lastCoordClick.y + ' }</span>' +
        '<button type="button" class="ilim-coord-copy-btn" id="ilimCoordCopyBtn">📋 Kopyala</button>'
      : '<span>Nokta seçmek için haritaya tıklayın…</span>';
    canvasEl.appendChild(readout);

    let pinEl = null;
    if (lastCoordClick) {
      pinEl = document.createElement('div');
      pinEl.className = 'ilim-coord-pin';
      pinEl.style.left = lastCoordClick.x + '%';
      pinEl.style.top = lastCoordClick.y + '%';
      canvasEl.appendChild(pinEl);
    }

    function wireCopyBtn() {
      const btn = canvasEl.querySelector('#ilimCoordCopyBtn');
      if (!btn || !lastCoordClick) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const snippet = '{ x: ' + lastCoordClick.x + ', y: ' + lastCoordClick.y + ' }';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(snippet).catch(function () {});
        }
        btn.textContent = '✓ Kopyalandı';
        setTimeout(function () { btn.textContent = '📋 Kopyala'; }, 1200);
      });
    }
    wireCopyBtn();

    // Capture aşamasında yakala ki koordinat modunda yanlışlıkla modül açılmasın
    canvasEl.addEventListener('click', function (ev) {
      if (!coordModeFlag) return;
      if (ev.target && ev.target.closest && ev.target.closest('#ilimCoordCopyBtn')) return;
      ev.preventDefault();
      ev.stopPropagation();

      const rect = canvasEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = +(((ev.clientX - rect.left) / rect.width) * 100).toFixed(1);
      const y = +(((ev.clientY - rect.top) / rect.height) * 100).toFixed(1);
      lastCoordClick = { x: x, y: y };

      if (!pinEl) {
        pinEl = document.createElement('div');
        pinEl.className = 'ilim-coord-pin';
        canvasEl.appendChild(pinEl);
      }
      pinEl.style.left = x + '%';
      pinEl.style.top = y + '%';

      readout.innerHTML =
        '<span>left: ' + x + '%, top: ' + y + '% &nbsp;|&nbsp; { x: ' + x + ', y: ' + y + ' }</span>' +
        '<button type="button" class="ilim-coord-copy-btn" id="ilimCoordCopyBtn">📋 Kopyala</button>';
      wireCopyBtn();

      if (global.console && typeof global.console.log === 'function') {
        global.console.log('[İlim Haritası Koordinat • ' + contextLabel + ']', 'left: ' + x + '%, top: ' + y + '%', { x: x, y: y });
      }
    }, true);
  }

  /* ==========================================================================
     8. 1. KATMAN RENDER — 6 ADALI ANA DÜNYA HARİTASI
     ========================================================================== */
  function renderWorldMap(container, profile, activeTarget) {
    const allUnits = getUnits();
    let totalMods = 0;
    let totalDone = 0;
    allUnits.forEach(function (u) {
      const st = getRegionStats(profile, u.id);
      totalMods += st.total;
      totalDone += st.doneCount;
    });
    const overallPct = totalMods > 0 ? Math.round((totalDone / totalMods) * 100) : 0;
    const grupBadge = profile && profile.grup === 'kuran' ? "🕌 Kur'an Grubu Rotası" : '📘 Cüz Grubu Rotası';

    const islandsHtml = ANA_HARITA_ADALARI.map(function (island) {
      const stats = getRegionStats(profile, island.unitId);
      const isSoon = !stats.hasModules;
      const isActive = !isSoon && activeTarget && activeTarget.unitId === island.unitId;
      const isCompleted = !isSoon && stats.allDone;

      const classes = ['ilim-island-node'];
      if (isActive) classes.push('is-active');
      if (isCompleted) classes.push('is-completed');
      if (isSoon) classes.push('is-soon');

      const rightTopHtml = isSoon
        ? '<span class="ilim-island-soon-pill">✨ Yakında</span>'
        : '<span class="ilim-island-count">' + (isCompleted ? '✓ ' : '') + stats.doneCount + ' / ' + stats.total + '</span>';

      const progressBarHtml = isSoon
        ? ''
        : '<div class="ilim-island-bar"><div class="ilim-island-bar-fill" style="width:' + stats.percent + '%;"></div></div>';

      return (
        '<button type="button" class="' + classes.join(' ') + '" ' +
          'style="left:' + island.x + '%; top:' + island.y + '%;" ' +
          'data-island-unit="' + safeEscape(island.unitId) + '" ' +
          'aria-label="' + island.bolgeNo + '. Bölge ' + safeEscape(island.ad) + '">' +
          '<div class="ilim-island-head">' +
            '<span class="ilim-island-num">' + island.bolgeNo + '. Bölge</span>' +
            rightTopHtml +
          '</div>' +
          '<div class="ilim-island-title">' + safeEscape(island.ad) + '</div>' +
          '<div class="ilim-island-sub">' + safeEscape(island.altBaslik) + '</div>' +
          progressBarHtml +
        '</button>'
      );
    }).join('');

    let kandilHtml = '';
    if (activeTarget && activeTarget.island) {
      const a = activeTarget.island;
      const kTop = Math.max(17, a.y + (typeof a.kandilOffsetY === 'number' ? a.kandilOffsetY : -11));
      kandilHtml =
        '<div class="ilim-kandil world-kandil" style="left:' + a.x + '%; top:' + kTop + '%;" aria-hidden="true">' +
          '<img src="' + HARITA_GORSELLERI.kandil + '" alt="">' +
        '</div>';
    }

    container.innerHTML =
      '<div class="ilim-map-shell">' +
        '<div class="ilim-stage-header">' +
          '<div class="ilim-stage-header-left">' +
            '<div class="ilim-stage-title-wrap">' +
              '<div class="ilim-stage-title">🕌 İlim Yolculuğu — 6 Ada Dünya Haritası</div>' +
              '<div class="ilim-stage-sub">' + grupBadge + ' • Bir adaya tıklayarak görev yoluna gir</div>' +
            '</div>' +
          '</div>' +
          '<div class="ilim-stage-progress">' +
            '<span>' + totalDone + ' / ' + totalMods + ' Modül</span>' +
            '<div class="ilim-stage-progress-track"><div class="ilim-stage-progress-fill" style="width:' + overallPct + '%;"></div></div>' +
            '<span>%' + overallPct + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="ilim-canvas" id="ilimWorldCanvas">' +
          '<img class="ilim-canvas-bg" src="' + HARITA_GORSELLERI.anaHarita + '" alt="İlim Yolculuğu 6 Adalı Ana Harita">' +
          '<div class="ilim-canvas-vignette"></div>' +
          islandsHtml +
          kandilHtml +
        '</div>' +
      '</div>';

    const canvas = container.querySelector('#ilimWorldCanvas');
    container.querySelectorAll('[data-island-unit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const uid = btn.getAttribute('data-island-unit');
        const stats = getRegionStats(profile, uid);
        const island = ANA_HARITA_ADALARI.find(function (x) { return x.unitId === uid; });
        if (!stats.hasModules) {
          safeToast('✨ ' + (island ? island.ad : 'Bu bölge') + ' yakında açılacak!');
          return;
        }
        selectedUnitId = uid;
        lastCoordClick = null;
        renderMapView(profile);
      });
    });

    attachCoordHelper(canvas, 'Ana Harita');
  }

  /* ==========================================================================
     9. 2. KATMAN RENDER — BÖLGE İÇİ DİNAMİK YOL HARİTASI
     ========================================================================== */
  function renderRegionMap(container, profile, unitId, activeTarget) {
    const island = ANA_HARITA_ADALARI.find(function (a) { return a.unitId === unitId; });
    const stats = getRegionStats(profile, unitId);
    if (!island || !stats.hasModules) {
      selectedUnitId = null;
      renderWorldMap(container, profile, activeTarget);
      return;
    }

    const stops = buildRegionStops(profile, unitId);
    const coords = resolveStopCoordinates(unitId, stops.length);
    const yolCfg = BOLGE_YOL_NOKTALARI[unitId] || {};
    const gateCoord = yolCfg.kapi || { x: 85, y: 38 };
    const bypass = isBypassActive();
    const gateOpen = stats.allDone || bypass;

    let kandilHtml = '';
    const stopsHtml = stops.map(function (stop, idx) {
      const pt = coords[idx] || { x: 50, y: 50 };
      const isYasinGroup = stop.type === 'yasin_group';
      const isActiveStop = !!(
        activeTarget &&
        activeTarget.unitId === unitId &&
        (isYasinGroup ? activeTarget.isYasin : activeTarget.modId === stop.modId)
      );

      const classes = ['ilim-stop-node'];
      if (stop.state === 'progress') classes.push('is-progress');
      if (stop.state === 'done') classes.push('is-done');
      if (stop.state === 'mastery') classes.push('is-mastery');
      if (isActiveStop) classes.push('is-active');
      if (isYasinGroup) classes.push('is-yasin-group');

      let centerHtml = '';
      if (stop.state === 'done' || stop.state === 'mastery') {
        centerHtml = '<span class="ilim-stop-num">✓</span>';
      } else if (isYasinGroup) {
        centerHtml =
          '<span class="ilim-stop-num">📖</span>' +
          '<span class="ilim-stop-pct-sub">' + stop.donePages + '/' + stop.totalPages + '</span>';
      } else if (stop.state === 'progress') {
        centerHtml =
          '<span class="ilim-stop-num">' + (idx + 1) + '</span>' +
          '<span class="ilim-stop-pct-sub">%' + stop.percent + '</span>';
      } else {
        centerHtml = '<span class="ilim-stop-num">' + (idx + 1) + '</span>';
      }

      const starCrownHtml = stop.state === 'mastery'
        ? '<span class="ilim-stop-star-crown" aria-hidden="true">⭐</span>'
        : '';

      if (isActiveStop) {
        const kTop = Math.max(16, pt.y - 6.5);
        kandilHtml =
          '<div class="ilim-kandil stop-kandil" style="left:' + pt.x + '%; top:' + kTop + '%;" aria-hidden="true">' +
            '<img src="' + HARITA_GORSELLERI.kandil + '" alt="">' +
          '</div>';
      }

      const tooltipTitle = isYasinGroup
        ? 'Yâsîn Suresi (' + stop.donePages + '/' + stop.totalPages + ' sayfa tamamlandı)'
        : (stop.item.title + ' — %' + stop.percent);

      return (
        '<button type="button" class="' + classes.join(' ') + '" ' +
          'style="left:' + pt.x + '%; top:' + pt.y + '%;" ' +
          'data-stop-index="' + idx + '" ' +
          'title="' + safeEscape(tooltipTitle) + '" ' +
          'aria-label="' + safeEscape(tooltipTitle) + '">' +
          '<div class="ilim-stop-medal">' +
            starCrownHtml +
            buildMedallionSvg(stop.state, stop.percent, isYasinGroup) +
            '<div class="ilim-stop-center">' + centerHtml + '</div>' +
          '</div>' +
          '<span class="ilim-stop-label">' + safeEscape(stop.label) + '</span>' +
        '</button>'
      );
    }).join('');

    const gateMainText = gateOpen ? '✨ Oyun Kapısı' : '🔒 Oyun Kapısı';
    const gateSubText = gateOpen
      ? (bypass && !stats.allDone ? 'Öğretmen Açtı' : 'Açık • Oyuna Git')
      : (stats.doneCount + '/' + stats.total + ' (%80 Gerekli)');

    const gateHtml =
      '<button type="button" class="ilim-gate-btn ' + (gateOpen ? 'is-open' : '') + '" ' +
        'id="ilimRegionGateBtn" ' +
        'style="left:' + gateCoord.x + '%; top:' + gateCoord.y + '%;" ' +
        'title="' + safeEscape(island.ad + ' Bölge Oyun Kapısı') + '">' +
        '<span class="ilim-gate-main">' + gateMainText + '</span>' +
        '<span class="ilim-gate-sub">' + gateSubText + '</span>' +
      '</button>';

    container.innerHTML =
      '<div class="ilim-map-shell">' +
        '<div class="ilim-stage-header">' +
          '<div class="ilim-stage-header-left">' +
            '<button type="button" class="ilim-back-btn" id="ilimBackToWorldBtn">← Ana Haritaya Dön</button>' +
            '<div class="ilim-stage-title-wrap">' +
              '<div class="ilim-stage-title">' + island.bolgeNo + '. Bölge — ' + safeEscape(island.ad) + '</div>' +
              '<div class="ilim-stage-sub">' + safeEscape(island.altBaslik) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ilim-stage-progress">' +
            '<span>' + stats.doneCount + ' / ' + stats.total + ' Tamamlandı</span>' +
            '<div class="ilim-stage-progress-track"><div class="ilim-stage-progress-fill" style="width:' + stats.percent + '%;"></div></div>' +
            '<span>%' + stats.percent + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="ilim-canvas" id="ilimRegionCanvas">' +
          '<img class="ilim-canvas-bg" src="' + island.gorsel + '" alt="' + safeEscape(island.ad) + ' Bölge Haritası">' +
          '<div class="ilim-canvas-vignette"></div>' +
          buildPathConnectorSvg(coords, gateCoord) +
          stopsHtml +
          kandilHtml +
          gateHtml +
        '</div>' +
      '</div>';

    const backBtn = container.querySelector('#ilimBackToWorldBtn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        selectedUnitId = null;
        lastCoordClick = null;
        renderMapView(profile);
      });
    }

    container.querySelectorAll('[data-stop-index]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = Number(btn.getAttribute('data-stop-index'));
        const stop = stops[idx];
        if (!stop) return;
        if (stop.type === 'yasin_group') {
          openYasinModal(profile);
        } else {
          triggerOpenItem(stop.modId, false);
        }
      });
    });

    const gateBtn = container.querySelector('#ilimRegionGateBtn');
    if (gateBtn) {
      gateBtn.addEventListener('click', function () {
        handleRegionGateClick(profile, island, stats);
      });
    }

    const canvas = container.querySelector('#ilimRegionCanvas');
    attachCoordHelper(canvas, island.bolgeNo + '. Bölge (' + island.unitId + ')');
  }

  /* ==========================================================================
     10. ÜST GEÇİŞ ANAHTARI VE ANA RENDER KOORDİNATÖRÜ
     ========================================================================== */
  function renderToolbar(toolbarEl, profile, activeTarget) {
    if (!toolbarEl) return;
    const isMap = currentViewMode === 'map';

    let nextHtml = '';
    if (activeTarget && activeTarget.item) {
      const nextName = getShortLabel(activeTarget.item);
      nextHtml =
        '<div class="ilim-next-banner">' +
          '<span>🕯️ Sıradaki Görev: <strong>' + safeEscape(activeTarget.island.ad) + '</strong> — ' + safeEscape(nextName) + '</span>' +
          '<button type="button" class="ilim-next-go-btn" id="ilimNextGoBtn">▶ Devam Et</button>' +
        '</div>';
    }

    toolbarEl.innerHTML =
      '<div class="ilim-view-switch" role="tablist" aria-label="Ders modülleri görünüm seçimi">' +
        '<button type="button" class="ilim-switch-btn ' + (isMap ? 'active' : '') + '" id="btnViewModeMap" role="tab" aria-selected="' + (isMap ? 'true' : 'false') + '">🕌 İlim Yolculuğu</button>' +
        '<button type="button" class="ilim-switch-btn ' + (!isMap ? 'active' : '') + '" id="btnViewModeList" role="tab" aria-selected="' + (!isMap ? 'true' : 'false') + '">📋 Liste</button>' +
      '</div>' +
      nextHtml;

    toolbarEl.querySelector('#btnViewModeMap').addEventListener('click', function () {
      setViewMode('map');
    });
    toolbarEl.querySelector('#btnViewModeList').addEventListener('click', function () {
      setViewMode('list');
    });

    const nextBtn = toolbarEl.querySelector('#ilimNextGoBtn');
    if (nextBtn && activeTarget) {
      nextBtn.addEventListener('click', function () {
        if (currentViewMode === 'map' && selectedUnitId !== activeTarget.unitId) {
          selectedUnitId = activeTarget.unitId;
          renderMapView(profile);
        } else {
          triggerOpenItem(activeTarget.modId, false);
        }
      });
    }
  }

  function applyVisibility() {
    const mapWrap = document.getElementById('viewModulesMap');
    const listWrap = document.getElementById('viewModulesList');
    const isMap = currentViewMode === 'map';
    if (mapWrap) mapWrap.classList.toggle('hidden', !isMap);
    if (listWrap) listWrap.classList.toggle('hidden', isMap);
  }

  function renderMapView(profile) {
    lastRenderedProfile = profile;
    const toolbarEl = document.getElementById('modulesViewToolbar');
    const mapWrap = document.getElementById('viewModulesMap');
    if (!mapWrap || !profile) return;

    const activeTarget = findActiveTarget(profile);
    renderToolbar(toolbarEl, profile, activeTarget);
    applyVisibility();

    if (currentViewMode !== 'map') return;

    if (selectedUnitId) {
      renderRegionMap(mapWrap, profile, selectedUnitId, activeTarget);
    } else {
      renderWorldMap(mapWrap, profile, activeTarget);
    }
  }

  function setViewMode(mode) {
    saveViewMode(mode);
    applyVisibility();
    if (lastRenderedProfile) {
      renderMapView(lastRenderedProfile);
    }
  }

  function resetToWorldMap() {
    selectedUnitId = null;
    lastCoordClick = null;
    closeYasinModal();
    closeGateModal();
  }

  /* ==========================================================================
     11. GLOBAL DIŞA AKTARIM
     ========================================================================== */
  global.IlimHaritasi = {
    ANA_HARITA_ADALARI: ANA_HARITA_ADALARI,
    BOLGE_YOL_NOKTALARI: BOLGE_YOL_NOKTALARI,
    render: renderMapView,
    setViewMode: setViewMode,
    getViewMode: function () { return currentViewMode; },
    openRegion: function (unitId) {
      selectedUnitId = unitId || null;
      saveViewMode('map');
      if (lastRenderedProfile) renderMapView(lastRenderedProfile);
    },
    resetToWorldMap: resetToWorldMap
  };
})(typeof window !== 'undefined' ? window : globalThis);
