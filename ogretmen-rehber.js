/* ==========================================================================
   5. SINIF KUR'AN-I KERİM PORTALI — 4 POZLU REHBER ÖĞRETMEN & BİLGİ BALONCUĞU
   Tamamen çevrimdışı (offline-first), dış kütüphanesiz saf JavaScript.
   Mevcut İlim Yolculuğu haritasını, öğrenci localStorage verilerini ve
   öğretmen panelini bozmadan çalışır.
   ========================================================================== */
(function (global) {
  'use strict';

  const SESSION_GREET_PREFIX = 'kuran5_rehber_karsilandi_';
  const SESSION_MUTE_KEY = 'kuran5_rehber_ses_kapali_v1';
  const DEFAULT_BTN_TEXT = 'Anladım, Çalışmaya Başla 👍';

  const DEFAULT_POZLAR = {
    selam: 'assets/img/ogretmen/selam.png',
    anlatim: 'assets/img/ogretmen/anlatim.png',
    destek: 'assets/img/ogretmen/destek.png',
    tebrik: 'assets/img/ogretmen/tebrik.png'
  };

  const POZ_ETIKETLERI = {
    selam: '👋 Rehber Öğretmen',
    anlatim: '📘 Çalışma Notu',
    destek: '💛 Rehber Desteği',
    tebrik: '🎉 Tebrikler!'
  };

  /* ------------------------------------------------------------------------
     ÇALIŞMA DURUMU
     ------------------------------------------------------------------------ */
  let rootEl = null;
  let bubbleEl = null;
  let kickerEl = null;
  let titleEl = null;
  let sectionsEl = null;
  let audioBtnEl = null;
  let closeBtnEl = null;
  let okBtnEl = null;
  let audioPillEl = null;
  let charBtnEl = null;
  let charImgEl = null;
  let miniBtnEl = null;
  let miniImgEl = null;

  let isReady = false;
  let isPortalVisible = false;
  let isTeacherModalOpen = false;
  let isMinimized = false;
  let isMuted = loadMutedPreference();

  let currentAudio = null;
  let audioToken = 0;
  let closeAnimTimer = null;

  // O an açık olan ders modülünün çalışma notu (avatara tıklayınca bunu tekrar açar)
  let activeModulePayload = null;
  // Portalda açık modül yokken son gösterilen mesaj
  let lastGeneralPayload = null;
  // Ekranda şu an yüklü olan mesaj
  let displayedPayload = null;

  /* ------------------------------------------------------------------------
     YARDIMCI FONKSİYONLAR
     ------------------------------------------------------------------------ */
  function getContentStore() {
    return global.REHBER_ICERIK || { pozlar: DEFAULT_POZLAR, genel: {}, moduller: {} };
  }

  function getPoseUrl(poz) {
    const store = getContentStore();
    const map = (store && store.pozlar) || DEFAULT_POZLAR;
    return map[poz] || DEFAULT_POZLAR[poz] || DEFAULT_POZLAR.selam;
  }

  function loadMutedPreference() {
    try {
      return sessionStorage.getItem(SESSION_MUTE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function saveMutedPreference(val) {
    try {
      if (val) sessionStorage.setItem(SESSION_MUTE_KEY, '1');
      else sessionStorage.removeItem(SESSION_MUTE_KEY);
    } catch (e) {}
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /**
   * Metni güvenli şekilde HTML'e çevirir ve içindeki Arapça harf / hareke
   * dizilerini (örn. ث - ذ - ظ, ــَـ, بُ) otomatik olarak büyük ve net
   * yerel Kur'an fontu (.rehber-ar, dir="rtl") ile sarar.
   */
  function renderRichText(str) {
    const safe = escapeHtml(str);
    return safe.replace(
      /([\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s*[-–—]\s*[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g,
      '<span class="rehber-ar" dir="rtl" lang="ar">$1</span>'
    );
  }

  function formatTemplate(str, vars) {
    const source = String(str || '');
    if (!vars || typeof vars !== 'object') return source;
    return source.replace(/\{(\w+)\}/g, function (_, key) {
      return vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : '';
    });
  }

  function cleanTitle(raw) {
    return String(raw || '').replace(/^[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû0-9]+/, '').trim() || String(raw || '');
  }

  function getFirstName(profile) {
    if (!profile || !profile.ad) return 'Öğrencim';
    const ad = String(profile.ad).trim();
    return ad || 'Öğrencim';
  }

  function cancelCloseAnim() {
    if (closeAnimTimer) {
      clearTimeout(closeAnimTimer);
      closeAnimTimer = null;
    }
    if (rootEl) {
      rootEl.classList.remove('is-closing');
    }
  }

  function updateVisibilityClass() {
    if (!rootEl) return;
    const shouldHide = !isPortalVisible || isTeacherModalOpen || !displayedPayload;
    rootEl.classList.toggle('is-hidden', shouldHide);
  }

  function updateMuteButtonUI(hasAudioUrl) {
    if (!audioBtnEl) return;
    if (typeof hasAudioUrl === 'boolean') {
      audioBtnEl.classList.toggle('is-hidden-btn', !hasAudioUrl);
    }
    audioBtnEl.textContent = isMuted ? '🔇' : '🔊';
    audioBtnEl.classList.toggle('is-muted', isMuted);
    audioBtnEl.setAttribute('aria-label', isMuted ? 'Sesi aç' : 'Sesi kapat');
    audioBtnEl.title = isMuted ? 'Sesi aç' : 'Sesi kapat';
  }

  function setAudioPlayingUI(playing) {
    if (!audioPillEl) return;
    audioPillEl.classList.toggle('is-playing', Boolean(playing));
  }

  /* ------------------------------------------------------------------------
     SES YÖNETİMİ (sesUrl doluysa çalar, boşsa/eksikse sessizce hatasız kalır)
     ------------------------------------------------------------------------ */
  function stopAudio() {
    audioToken += 1;
    if (currentAudio) {
      try {
        currentAudio.onended = null;
        currentAudio.onerror = null;
        currentAudio.onplaying = null;
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (e) {}
      currentAudio = null;
    }
    setAudioPlayingUI(false);
  }

  function playAudio(sesUrl) {
    stopAudio();
    const url = typeof sesUrl === 'string' ? sesUrl.trim() : '';
    if (!url || isMuted) return;

    const myToken = audioToken;
    try {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      currentAudio = audio;

      audio.onplaying = function () {
        if (myToken !== audioToken) return;
        setAudioPlayingUI(true);
      };

      audio.onended = function () {
        if (myToken !== audioToken) return;
        setAudioPlayingUI(false);
        currentAudio = null;
      };

      audio.onerror = function () {
        if (myToken !== audioToken) return;
        setAudioPlayingUI(false);
        currentAudio = null;
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          if (myToken !== audioToken) return;
          setAudioPlayingUI(false);
          currentAudio = null;
        });
      }
    } catch (e) {
      setAudioPlayingUI(false);
      currentAudio = null;
    }
  }

  /* ------------------------------------------------------------------------
     3 BÖLÜMLÜ ÇALIŞMA NOTU RENDER (Daktilo beklemesi olmadan anında görünür)
     ------------------------------------------------------------------------ */
  function renderStudyNoteSections(payload) {
    if (!sectionsEl) return;

    const parts = [];
    const altin = payload && typeof payload.altinKural === 'string' ? payload.altinKural.trim() : '';
    const dikkatList = payload && Array.isArray(payload.dikkatEt)
      ? payload.dikkatEt.map(function (item) { return String(item || '').trim(); }).filter(Boolean)
      : [];
    const ipucu = payload && typeof payload.ipucu === 'string' ? payload.ipucu.trim() : '';
    const duzMetin = payload && typeof payload.metin === 'string' ? payload.metin.trim() : '';

    if (altin) {
      parts.push(
        '<div class="rehber-sec rehber-sec-altin">' +
          '<div class="rehber-sec-head">🎯 Altın Kural</div>' +
          '<div class="rehber-sec-body">' + renderRichText(altin) + '</div>' +
        '</div>'
      );
    } else if (duzMetin) {
      parts.push(
        '<div class="rehber-sec rehber-sec-altin">' +
          '<div class="rehber-sec-head">🎯 Önemli Not</div>' +
          '<div class="rehber-sec-body">' + renderRichText(duzMetin) + '</div>' +
        '</div>'
      );
    }

    if (dikkatList.length > 0) {
      const liHtml = dikkatList.map(function (line) {
        return '<li>' + renderRichText(line) + '</li>';
      }).join('');
      parts.push(
        '<div class="rehber-sec rehber-sec-dikkat">' +
          '<div class="rehber-sec-head">⚠️ Dikkat Et</div>' +
          '<ul class="rehber-dikkat-list">' + liHtml + '</ul>' +
        '</div>'
      );
    }

    if (ipucu) {
      parts.push(
        '<div class="rehber-sec rehber-sec-ipucu">' +
          '<div class="rehber-sec-head">💡 İpucu</div>' +
          '<div class="rehber-sec-body">' + renderRichText(ipucu) + '</div>' +
        '</div>'
      );
    }

    sectionsEl.innerHTML = parts.join('');
    sectionsEl.scrollTop = 0;
  }

  /* ------------------------------------------------------------------------
     DOM OLUŞTURMA VE TAM EKRAN (FULLSCREEN) UYUMU
     ------------------------------------------------------------------------ */
  function ensureDom() {
    if (isReady && rootEl) return;

    rootEl = document.createElement('aside');
    rootEl.id = 'ogretmenRehberRoot';
    rootEl.className = 'rehber-root is-hidden pose-selam';
    rootEl.setAttribute('aria-live', 'polite');
    rootEl.setAttribute('aria-label', 'Rehber Öğretmen ve Çalışma Notu');

    rootEl.innerHTML =
      '<div class="rehber-bubble" role="dialog" aria-label="Çalışma Notu Bilgi Baloncuğu">' +
        '<div class="rehber-bubble-head">' +
          '<div class="rehber-title-wrap">' +
            '<div class="rehber-kicker" id="rehberKicker">📘 Çalışma Notu</div>' +
            '<div class="rehber-title" id="rehberTitle">Rehber Öğretmen</div>' +
          '</div>' +
          '<div class="rehber-head-controls">' +
            '<button type="button" class="rehber-icon-btn is-hidden-btn" id="rehberBtnAudio" aria-label="Sesi kapat" title="Sesi aç/kapat">🔊</button>' +
            '<button type="button" class="rehber-icon-btn" id="rehberBtnClose" aria-label="Küçült" title="Küçült">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="rehber-sections" id="rehberSections"></div>' +
        '<div class="rehber-bubble-foot">' +
          '<span class="rehber-audio-pill" id="rehberAudioPill">🔊 Ses çalıyor…</span>' +
          '<button type="button" class="rehber-ok-btn" id="rehberBtnOk">' + DEFAULT_BTN_TEXT + '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="rehber-character-wrap" id="rehberCharBtn" title="Çalışma notunu küçült / sesi tekrar oynat" aria-label="Rehber Öğretmen">' +
        '<img class="rehber-character-img" id="rehberCharImg" src="' + getPoseUrl('selam') + '" alt="Rehber Öğretmen" decoding="async">' +
      '</button>' +
      '<button type="button" class="rehber-mini-btn" id="rehberMiniBtn" title="Çalışma notunu ve ipucunu aç" aria-label="Rehber Öğretmen — İpucunu aç">' +
        '<img class="rehber-mini-img" id="rehberMiniImg" src="' + getPoseUrl('selam') + '" alt="Rehber Öğretmen" decoding="async">' +
        '<span class="rehber-mini-tag" aria-hidden="true">💡 İpucu</span>' +
      '</button>';

    document.body.appendChild(rootEl);

    bubbleEl = rootEl.querySelector('.rehber-bubble');
    kickerEl = rootEl.querySelector('#rehberKicker');
    titleEl = rootEl.querySelector('#rehberTitle');
    sectionsEl = rootEl.querySelector('#rehberSections');
    audioBtnEl = rootEl.querySelector('#rehberBtnAudio');
    closeBtnEl = rootEl.querySelector('#rehberBtnClose');
    okBtnEl = rootEl.querySelector('#rehberBtnOk');
    audioPillEl = rootEl.querySelector('#rehberAudioPill');
    charBtnEl = rootEl.querySelector('#rehberCharBtn');
    charImgEl = rootEl.querySelector('#rehberCharImg');
    miniBtnEl = rootEl.querySelector('#rehberMiniBtn');
    miniImgEl = rootEl.querySelector('#rehberMiniImg');

    updateMuteButtonUI(false);

    closeBtnEl.addEventListener('click', function () {
      kucult();
    });

    okBtnEl.addEventListener('click', function () {
      kucult();
    });

    audioBtnEl.addEventListener('click', function () {
      toggleMute();
    });

    charBtnEl.addEventListener('click', function () {
      // Ses varsa baştan oynat; yoksa balonu yumuşakça küçült
      if (displayedPayload && displayedPayload.sesUrl && !isMuted) {
        playAudio(displayedPayload.sesUrl);
      } else {
        kucult();
      }
    });

    miniBtnEl.addEventListener('click', function () {
      tekrarAc();
    });

    // Tam ekran (fullscreen) modül çalışırken Rehber Öğretmen'in görünür kalmasını sağla
    function syncFullscreenMount() {
      if (!rootEl) return;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const targetParent = fsEl && fsEl.nodeType === 1 ? fsEl : document.body;
      if (rootEl.parentNode !== targetParent) {
        targetParent.appendChild(rootEl);
      }
    }
    document.addEventListener('fullscreenchange', syncFullscreenMount);
    document.addEventListener('webkitfullscreenchange', syncFullscreenMount);

    isReady = true;
  }

  /* ------------------------------------------------------------------------
     TEMEL GÖSTERİM / KÜÇÜLTME / TEKRAR AÇMA / SES KONTROLÜ
     ------------------------------------------------------------------------ */
  function applyPoseVisual(poz) {
    const validPose = DEFAULT_POZLAR[poz] ? poz : 'selam';
    const src = getPoseUrl(validPose);

    rootEl.classList.remove('pose-selam', 'pose-anlatim', 'pose-destek', 'pose-tebrik');
    rootEl.classList.add('pose-' + validPose);

    if (kickerEl) {
      kickerEl.textContent = POZ_ETIKETLERI[validPose] || '📘 Çalışma Notu';
    }
    if (charImgEl && charImgEl.getAttribute('src') !== src) {
      charImgEl.setAttribute('src', src);
    }
    if (miniImgEl && miniImgEl.getAttribute('src') !== src) {
      miniImgEl.setAttribute('src', src);
    }
  }

  function goster(opts) {
    ensureDom();
    if (!opts || typeof opts !== 'object') return;

    cancelCloseAnim();

    const poz = DEFAULT_POZLAR[opts.poz] ? opts.poz : 'selam';
    const baslik = String(opts.baslik || 'Rehber Öğretmen');
    const altinKural = typeof opts.altinKural === 'string' ? opts.altinKural : '';
    const dikkatEt = Array.isArray(opts.dikkatEt) ? opts.dikkatEt.slice() : [];
    const ipucu = typeof opts.ipucu === 'string' ? opts.ipucu : '';
    const metin = typeof opts.metin === 'string' ? opts.metin : '';
    const butonMetni = typeof opts.butonMetni === 'string' && opts.butonMetni.trim()
      ? opts.butonMetni.trim()
      : DEFAULT_BTN_TEXT;
    const sesUrl = typeof opts.sesUrl === 'string' ? opts.sesUrl.trim() : '';

    displayedPayload = {
      poz: poz,
      baslik: baslik,
      altinKural: altinKural,
      dikkatEt: dikkatEt,
      ipucu: ipucu,
      metin: metin,
      butonMetni: butonMetni,
      sesUrl: sesUrl
    };

    if (opts.kaydetGenel !== false) {
      lastGeneralPayload = displayedPayload;
    }

    isPortalVisible = true;
    isMinimized = Boolean(opts.baslangictaKucuk);

    applyPoseVisual(poz);
    if (titleEl) titleEl.innerHTML = renderRichText(baslik);
    if (okBtnEl) okBtnEl.textContent = butonMetni;
    renderStudyNoteSections(displayedPayload);
    updateMuteButtonUI(Boolean(sesUrl));

    rootEl.classList.toggle('is-minimized', isMinimized);
    updateVisibilityClass();

    if (isMinimized) {
      stopAudio();
    } else {
      if (bubbleEl) {
        bubbleEl.style.animation = 'none';
        void bubbleEl.offsetWidth;
        bubbleEl.style.animation = '';
      }
      playAudio(sesUrl);
    }
  }

  function kucult(aninda) {
    ensureDom();
    stopAudio();
    if (!rootEl) return;

    if (isMinimized) {
      cancelCloseAnim();
      updateVisibilityClass();
      return;
    }

    const prefersReduced =
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (aninda || prefersReduced) {
      cancelCloseAnim();
      isMinimized = true;
      rootEl.classList.add('is-minimized');
      updateVisibilityClass();
      return;
    }

    // Bilgi baloncuğu yumuşakça kapanır, ardından küçük tıklanabilir öğretmen avatarı kalır
    cancelCloseAnim();
    rootEl.classList.add('is-closing');
    closeAnimTimer = setTimeout(function () {
      closeAnimTimer = null;
      isMinimized = true;
      if (rootEl) {
        rootEl.classList.remove('is-closing');
        rootEl.classList.add('is-minimized');
      }
      updateVisibilityClass();
    }, 190);
  }

  function tekrarAc() {
    ensureDom();
    // Ders açıksa o anki dersin çalışma notu baloncuğunu yeniden aç;
    // aksi halde son aktif portal mesajını aç.
    const target = activeModulePayload || displayedPayload || lastGeneralPayload;
    if (!target) return;
    goster(Object.assign({}, target, {
      kaydetGenel: false,
      baslangictaKucuk: false
    }));
  }

  function toggleMute() {
    isMuted = !isMuted;
    saveMutedPreference(isMuted);
    updateMuteButtonUI(Boolean(displayedPayload && displayedPayload.sesUrl));
    if (isMuted) {
      stopAudio();
    } else if (!isMinimized && displayedPayload && displayedPayload.sesUrl) {
      playAudio(displayedPayload.sesUrl);
    }
  }

  function gizle() {
    cancelCloseAnim();
    stopAudio();
    isPortalVisible = false;
    activeModulePayload = null;
    displayedPayload = null;
    lastGeneralPayload = null;
    isMinimized = false;
    updateVisibilityClass();
  }

  function setOgretmenPaneliAcik(acik) {
    isTeacherModalOpen = Boolean(acik);
    if (isTeacherModalOpen) {
      stopAudio();
    }
    updateVisibilityClass();
  }

  /* ------------------------------------------------------------------------
     ŞABLON ÇÖZÜMLEME YARDIMCISI
     ------------------------------------------------------------------------ */
  function buildStructuredPayload(poz, rec, fallbackRec, vars, opts) {
    const src = rec || {};
    const fb = fallbackRec || {};
    const hasCustomNote = Boolean(
      (typeof src.altinKural === 'string' && src.altinKural.trim()) ||
      (Array.isArray(src.dikkatEt) && src.dikkatEt.length > 0) ||
      (typeof src.ipucu === 'string' && src.ipucu.trim()) ||
      (typeof src.metin === 'string' && src.metin.trim())
    );

    const active = hasCustomNote ? src : fb;
    const rawBaslik = (typeof src.baslik === 'string' && src.baslik.trim())
      ? src.baslik
      : (fb.baslik || '{ders}');

    const dikkatRaw = Array.isArray(active.dikkatEt) ? active.dikkatEt : [];
    const dikkatFormatted = dikkatRaw
      .map(function (line) { return formatTemplate(line, vars).trim(); })
      .filter(Boolean);

    const sesUrl = (typeof src.sesUrl === 'string' && src.sesUrl.trim())
      ? src.sesUrl.trim()
      : (typeof fb.sesUrl === 'string' ? fb.sesUrl.trim() : '');

    return Object.assign({
      poz: poz,
      baslik: formatTemplate(rawBaslik, vars),
      altinKural: formatTemplate(active.altinKural || '', vars),
      dikkatEt: dikkatFormatted,
      ipucu: formatTemplate(active.ipucu || '', vars),
      metin: formatTemplate(active.metin || '', vars),
      butonMetni: active.butonMetni || fb.butonMetni || DEFAULT_BTN_TEXT,
      sesUrl: sesUrl
    }, opts || {});
  }

  /* ------------------------------------------------------------------------
     PORTAL OLAY KANCALARI (4 POZ OTOMATİK TETİKLEME)
     ------------------------------------------------------------------------ */

  /**
   * 1) Giriş onayı yapıldığında (aynı oturumda 1 kez, sessionStorage ile) -> selam.png
   */
  function karsila(profile, opts) {
    if (!profile) return;
    ensureDom();

    const pid = String(profile.profileId || profile.id || profile.ad || 'aktif');
    const greetKey = SESSION_GREET_PREFIX + pid;
    let alreadyGreeted = false;
    try {
      alreadyGreeted = sessionStorage.getItem(greetKey) === '1';
    } catch (e) {}

    const store = getContentStore();
    const g = (store.genel && store.genel.giris) || {};
    const vars = {
      ad: getFirstName(profile),
      sinif: profile.sinif || '',
      grup: profile.grupEtiket || (profile.grup === 'kuran' ? "Kur'an" : 'Cüz')
    };

    const payload = buildStructuredPayload('selam', g, {
      baslik: 'Hoş Geldin {ad}!',
      altinKural: 'Haritadaki ışıklı kandili takip ederek sıradaki dersine hemen başlayabilirsin.',
      dikkatEt: ['Önce sesli örnekleri dinle, sonra etkinlikleri tamamlayarak %80 hedefine ulaş.'],
      ipucu: 'Takıldığın her an sağ alttaki 💡 İpucu avatarına tıklayabilirsin.'
    }, vars);

    activeModulePayload = null;
    isPortalVisible = true;

    const forceSilentAvatar = opts && opts.sadeceHazirla;
    if (alreadyGreeted || forceSilentAvatar) {
      goster(Object.assign({}, payload, { baslangictaKucuk: true }));
      return;
    }

    try {
      sessionStorage.setItem(greetKey, '1');
    } catch (e) {}

    goster(Object.assign({}, payload, { baslangictaKucuk: false }));
  }

  /**
   * Çıkış yapıldığında oturum karşılama bayrağını temizle ve bileşeni gizle
   */
  function cikisYapildi(profile) {
    try {
      if (profile) {
        const pid = String(profile.profileId || profile.id || profile.ad || 'aktif');
        sessionStorage.removeItem(SESSION_GREET_PREFIX + pid);
      } else {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const k = sessionStorage.key(i);
          if (k && k.indexOf(SESSION_GREET_PREFIX) === 0) {
            sessionStorage.removeItem(k);
          }
        }
      }
    } catch (e) {}
    gizle();
  }

  /**
   * 2) Bir ders modülü açıldığında -> anlatim.png + Çalışma Notu Bilgi Baloncuğu
   */
  function modulAcildi(item, profile) {
    if (!item || !item.id) return;
    ensureDom();

    const store = getContentStore();
    const modKayit = (store.moduller && store.moduller[item.id]) || null;
    const varsayilan = (store.genel && store.genel.varsayilanDers) || {};
    const dersAdi = cleanTitle(item.title || (modKayit && modKayit.baslik) || item.id);
    const vars = {
      ad: getFirstName(profile),
      ders: dersAdi
    };

    const payload = buildStructuredPayload('anlatim', modKayit, {
      baslik: varsayilan.baslik || '{ders}',
      altinKural: varsayilan.altinKural || 'Önce sayfadaki sesli örnekleri dinle, ardından etkinlikleri tamamla.',
      dikkatEt: Array.isArray(varsayilan.dikkatEt) ? varsayilan.dikkatEt : [],
      ipucu: varsayilan.ipucu || 'Takıldığında sağ alttaki 💡 İpucu simgesinden notu yeniden açabilirsin.',
      butonMetni: varsayilan.butonMetni || DEFAULT_BTN_TEXT,
      sesUrl: varsayilan.sesUrl || ''
    }, vars, { kaydetGenel: false, baslangictaKucuk: false });

    activeModulePayload = payload;
    goster(payload);
  }

  /**
   * Oyun açıldığında ders bağlamını temizle ve balonu kapat
   */
  function oyunAcildi() {
    if (!isPortalVisible) return;
    activeModulePayload = null;
    kucult(true);
  }

  /**
   * ← Portala Dön butonuna basıldığında açık balon otomatik kapansın
   */
  function modulKapandi() {
    if (!isPortalVisible) return;
    activeModulePayload = null;
    kucult(true);
    if (lastGeneralPayload) {
      displayedPayload = lastGeneralPayload;
      applyPoseVisual(lastGeneralPayload.poz);
      if (titleEl) titleEl.innerHTML = renderRichText(lastGeneralPayload.baslik);
      if (okBtnEl) okBtnEl.textContent = lastGeneralPayload.butonMetni || DEFAULT_BTN_TEXT;
      renderStudyNoteSections(lastGeneralPayload);
      updateMuteButtonUI(Boolean(lastGeneralPayload.sesUrl));
    }
  }

  /**
   * Uyarı modalı kapatıldığında açık destek balonunu sakinleştir
   */
  function destekKapat() {
    if (!isPortalVisible) return;
    if (displayedPayload && displayedPayload.poz === 'destek' && !isMinimized) {
      kucult(false);
    }
  }

  /**
   * 3A) Modül %80 tamamlanmadan çıkılmak istendiğinde -> destek.png
   */
  function destekCikis(item, mevcutYuzde, profile) {
    ensureDom();
    const store = getContentStore();
    const g = (store.genel && store.genel.destekCikis) || {};
    const vars = {
      ad: getFirstName(profile),
      ders: cleanTitle((item && item.title) || 'Bu ders'),
      yuzde: typeof mevcutYuzde === 'number' ? Math.max(0, Math.min(100, Math.round(mevcutYuzde))) : 0
    };

    const payload = buildStructuredPayload('destek', g, {
      baslik: 'Az Kaldı {ad}, Devam Edelim!',
      altinKural: '{ders} dersinde şu an %{yuzde} seviyesindesin; en az %80 hedefine ulaşmalısın.',
      dikkatEt: ['Eksik kalan dinleme ve etkinlikleri tamamlayarak modülü bitirebilirsin.'],
      ipucu: 'Kalan birkaç adımı bitirip oyun kapısını aç!'
    }, vars, { kaydetGenel: false, baslangictaKucuk: false });

    goster(payload);
  }

  /**
   * 3B) Kilitli oyuna tıklandığında -> destek.png
   */
  function destekKilitOyun(game, durum, profile) {
    ensureDom();
    const store = getContentStore();
    const g = (store.genel && store.genel.destekKilitOyun) || {};
    const vars = {
      ad: getFirstName(profile),
      oyun: cleanTitle((game && game.title) || 'Bu oyun'),
      yuzde: durum && typeof durum.yuzde === 'number' ? Math.max(0, Math.min(100, Math.round(durum.yuzde))) : 0
    };

    const payload = buildStructuredPayload('destek', g, {
      baslik: 'Oyun Kilidini Birlikte Açalım!',
      altinKural: '{oyun} oyununu açmak için önündeki ders görevlerini tamamlaman gerekiyor (şu an %{yuzde}).',
      dikkatEt: ['Listeden "Derse Git →" butonuna tıklayarak sıradaki derse geçebilirsin.'],
      ipucu: 'Dersleri %80 tamamladığında kilit otomatik açılır!'
    }, vars, { kaydetGenel: false, baslangictaKucuk: false });

    goster(payload);
  }

  /**
   * 3C) Haritada kilitli Bölge Oyun Kapısına tıklandığında -> destek.png
   */
  function destekKilitKapi(island, stats, profile) {
    ensureDom();
    const store = getContentStore();
    const g = (store.genel && store.genel.destekKilitKapi) || {};
    const kalan = stats && Array.isArray(stats.missingItems) ? stats.missingItems.length : 1;
    const vars = {
      ad: getFirstName(profile),
      bolge: (island && island.ad) || 'Bu bölge',
      kalan: kalan
    };

    const payload = buildStructuredPayload('destek', g, {
      baslik: 'Oyun Kapısına Çok Yakınsın!',
      altinKural: '{bolge} Oyun Kapısı\'nın açılması için {kalan} dersi daha en az %80 tamamlaman gerekiyor.',
      dikkatEt: ['Listede bekleyen derse tıklayıp hemen çalışmaya devam edebilirsin.'],
      ipucu: 'Tüm bölge dersleri %80\'i geçtiğinde oyun kapısı açılır!'
    }, vars, { kaydetGenel: false, baslangictaKucuk: false });

    goster(payload);
  }

  /**
   * 4) Modül tamamlandığında -> tebrik.png
   */
  function tebrikEt(item, profile, yuzde) {
    ensureDom();
    const store = getContentStore();
    const g = (store.genel && store.genel.tebrik) || {};
    const vars = {
      ad: getFirstName(profile),
      ders: cleanTitle((item && item.title) || 'Bu ders'),
      yuzde: typeof yuzde === 'number' ? Math.max(0, Math.min(100, Math.round(yuzde))) : 100
    };

    const payload = buildStructuredPayload('tebrik', g, {
      baslik: 'Harikasın {ad}! 🎉',
      altinKural: 'Tebrikler! {ders} modülünü %{yuzde} başarıyla tamamladın.',
      dikkatEt: ['Yeni rozetlerini ve açılan oyun kapılarını kontrol etmeyi unutma.'],
      ipucu: 'İlim Yolculuğu haritasındaki ışıklı kandil sıradaki durağını gösteriyor!'
    }, vars, { kaydetGenel: true, baslangictaKucuk: false });

    goster(payload);
  }

  /* ------------------------------------------------------------------------
     GLOBAL DIŞA AKTARIM
     ------------------------------------------------------------------------ */
  global.OgretmenRehber = {
    goster: goster,
    karsila: karsila,
    cikisYapildi: cikisYapildi,
    modulAcildi: modulAcildi,
    oyunAcildi: oyunAcildi,
    modulKapandi: modulKapandi,
    destekKapat: destekKapat,
    destekCikis: destekCikis,
    destekKilitOyun: destekKilitOyun,
    destekKilitKapi: destekKilitKapi,
    tebrikEt: tebrikEt,
    kucult: kucult,
    gizle: gizle,
    tekrarAc: tekrarAc,
    tekrarOynat: tekrarAc,
    sesAcKapa: toggleMute,
    setOgretmenPaneliAcik: setOgretmenPaneliAcik
  };
})(typeof window !== 'undefined' ? window : globalThis);
