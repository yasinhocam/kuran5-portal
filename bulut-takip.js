/* ==========================================================================
   5. SINIF KUR'AN-I KERİM PORTALI — MERKEZİ BULUT TAKİP & SENKRONİZASYON
   Saf JavaScript (fetch), dış kütüphanesiz, CORS-uyumlu (text/plain;charset=utf-8).
   KVKK Uyumlu API Sözleşmesi: Tüm isteklerde `sinif` + `ogrenciId` birlikte kullanılır.
   - 2 Sekmeli Şifresiz Giriş (5-E / 5-F Bulut + Diğer Sınıflar / Misafir Yerel)
   - Ana Ekran "Kaldığın Yerden Devam Et" Kompakt Şeridi
   - Otomatik Bulut Kaydı (3 sn debounce + %80 tamamlama / Portala Dön anlık)
   - Öğretmen Paneli "Bulut Sınıf Takibi (5-E & 5-F)" Sekmesi + 26 Ders Detayı
   ========================================================================== */
(function (global) {
  'use strict';

  const BULUT_API_URL = 'https://script.google.com/macros/s/AKfycbxQWTeHZylv8qtAegSlwK1C0BVFXZtloeYlRn6Az3PzH4m0Mxn49B0PLhKeZKZUDRX5/exec';
  const LIST_CACHE_KEY = 'kuran5_bulut_liste_cache_v2';
  const TEACHER_KOD_KEY = 'kuran5_teacher_kod_v1';
  const FETCH_TIMEOUT_MS = 15000;
  const SAVE_DEBOUNCE_MS = 3000;
  const MAX_ILERLEME_CHARS = 42000;

  /* ------------------------------------------------------------------------
     ÇALIŞMA DURUMU
     ------------------------------------------------------------------------ */
  let cloudRoster = [];
  let listStatus = { state: 'idle', text: '' }; // idle | loading | cloud | cache | local | error
  let syncStatus = { state: 'idle', text: '' }; // idle | saving | ok | offline
  let debounceTimer = null;
  let pendingSaveOpts = null;
  let lastLoggedCompletedKey = '';
  let activeTeacherTab = 'local'; // local | cloud
  let activeCloudSubTab = 'students'; // students | logs
  let teacherReportData = { ogrenciler: [], sonKayitlar: [], fetchedAt: '' };
  let teacherReportLoading = false;
  let teacherReportError = '';
  let cloudClassFilter = 'ALL'; // ALL | 5-E | 5-F
  let cloudStatusFilter = 'ALL'; // ALL | ACTIVE | NEVER
  let cloudSearchQuery = '';
  let loginInFlight = false;

  /* ------------------------------------------------------------------------
     TEMEL YARDIMCILAR
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function clampPct(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  function normalizeTr(str) {
    return String(str || '')
      .trim()
      .toLocaleLowerCase('tr-TR')
      .replace(/[.,;:!?'"()\-_/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugify(raw) {
    const cleaned = String(raw || '')
      .trim()
      .replace(/[Çç]/g, 'c')
      .replace(/[Ğğ]/g, 'g')
      .replace(/[İIıi]/g, 'i')
      .replace(/[Öö]/g, 'o')
      .replace(/[Şş]/g, 's')
      .replace(/[Üü]/g, 'u')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return cleaned || 'ogrenci';
  }

  function safeJsonParse(raw, fallback) {
    if (raw && typeof raw === 'object') return raw;
    if (typeof raw !== 'string') return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    try {
      const parsed = JSON.parse(trimmed);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function getPortalModules() {
    if (typeof ALL_MODULES !== 'undefined' && Array.isArray(ALL_MODULES)) return ALL_MODULES;
    if (typeof UNITS !== 'undefined' && Array.isArray(UNITS)) return UNITS.flatMap(function (u) { return u.items || []; });
    return [];
  }

  function getPortalUnits() {
    if (typeof UNITS !== 'undefined' && Array.isArray(UNITS)) return UNITS;
    return [];
  }

  function getPortalGames() {
    if (typeof GAMES !== 'undefined' && Array.isArray(GAMES)) return GAMES;
    return [];
  }

  function getLocalRoster() {
    return Array.isArray(global.OGRENCILER) ? global.OGRENCILER : [];
  }

  function getActiveProfileSafe() {
    if (typeof activeProfile !== 'undefined') return activeProfile;
    return null;
  }

  function getCurrentOpenItemSafe() {
    if (typeof currentOpenItem !== 'undefined') return currentOpenItem;
    return null;
  }

  function getTeacherKod() {
    try {
      const saved = sessionStorage.getItem(TEACHER_KOD_KEY);
      if (saved && saved.trim()) return saved.trim();
    } catch (e) {}
    return '';
  }

  function submitCloudTeacherKod() {
    const inp = document.getElementById('bulutTeacherKodInput');
    const val = inp ? String(inp.value || '').trim() : '';
    if (!val) {
      teacherReportError = '⚠️ Lütfen bulut öğretmen şifresini girin.';
      renderTeacherCloudPanel();
      return;
    }
    setTeacherKod(val);
    teacherReportError = '';
    loadTeacherReport();
  }

  function setTeacherKod(kod) {
    try {
      if (kod) sessionStorage.setItem(TEACHER_KOD_KEY, String(kod).trim());
      else sessionStorage.removeItem(TEACHER_KOD_KEY);
    } catch (e) {}
  }

  function toast(msg) {
    if (typeof showPortalToast === 'function') {
      showPortalToast(msg);
    }
  }

  function makeClassScopedLocalId(sinif, ogrenciId, localMatch) {
    if (localMatch && localMatch.id) return String(localMatch.id).trim();
    return slugify(sinif).toUpperCase() + '_' + String(ogrenciId || '').trim();
  }

  function extractNumericOrder(val) {
    const m = String(val || '').match(/\d+/);
    return m ? parseInt(m[0], 10) : Number.MAX_SAFE_INTEGER;
  }

  /* ------------------------------------------------------------------------
     CORS-UYUMLU FETCH YARDIMCILARI
     POST çağrıları her zaman text/plain;charset=utf-8 + JSON.stringify
     ------------------------------------------------------------------------ */
  async function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || FETCH_TIMEOUT_MS;
    if (typeof AbortController === 'function') {
      const ctrl = new AbortController();
      const timer = setTimeout(function () { ctrl.abort(); }, ms);
      try {
        const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
        return await fetch(url, opts);
      } finally {
        clearTimeout(timer);
      }
    }
    return await fetch(url, options || {});
  }

  async function bulutGet(params) {
    const qs = new URLSearchParams(params || {}).toString();
    const url = BULUT_API_URL + (qs ? '?' + qs : '');
    const resp = await fetchWithTimeout(url, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!resp.ok) {
      throw new Error('HTTP ' + resp.status);
    }
    const text = await resp.text();
    const parsed = safeJsonParse(text, null);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Geçersiz sunucu yanıtı');
    }
    return parsed;
  }

  async function bulutPost(payload, extraOpts) {
    const bodyStr = JSON.stringify(payload || {});
    const opts = Object.assign({
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: bodyStr
    }, extraOpts || {});
    const resp = await fetchWithTimeout(BULUT_API_URL, opts);
    if (!resp.ok) {
      throw new Error('HTTP ' + resp.status);
    }
    const text = await resp.text();
    const parsed = safeJsonParse(text, null);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Geçersiz sunucu yanıtı');
    }
    return parsed;
  }

  /* ------------------------------------------------------------------------
     YEREL ÖĞRENCİ LİSTESİ (ogrenciler.js) İLE GRUP EŞLEŞTİRME
     Bulut listesinde grup yoksa Cüz/Kur'an grubu yerel listeden eşleştirilir.
     ------------------------------------------------------------------------ */
  function matchLocalRosterStudent(sinif, ad, ogrenciId) {
    const local = getLocalRoster();
    if (!local.length) return null;
    const normClass = String(sinif || '').trim().toUpperCase();
    const normName = normalizeTr(ad);
    const idStr = String(ogrenciId || '').trim();

    const sameClass = local.filter(function (s) {
      return !normClass || String(s.sinif || '').trim().toUpperCase() === normClass;
    });

    // 1) Birebir yerel id eşleşmesi (örn. 5E-01)
    if (idStr) {
      for (let i = 0; i < sameClass.length; i++) {
        if (String(sameClass[i].id || '').trim() === idStr) return sameClass[i];
      }
    }

    if (!normName) return null;

    // 2) Birebir ad eşleşmesi
    for (let i = 0; i < sameClass.length; i++) {
      if (normalizeTr(sameClass[i].ad) === normName) return sameClass[i];
    }

    // 3) Anonim ad + soyad baş harfi eşleşmesi:
    // Örn. yerel "Ali C." <-> bulut "Ali C."
    const cloudTokens = normName.split(' ').filter(Boolean);
    if (cloudTokens.length >= 2) {
      for (let i = 0; i < sameClass.length; i++) {
        const localTokens = normalizeTr(sameClass[i].ad).split(' ').filter(Boolean);
        if (localTokens.length < 2) continue;
        const localFirst = localTokens.slice(0, -1).join(' ');
        const localLast = localTokens[localTokens.length - 1];
        const cloudFirst = cloudTokens.slice(0, -1).join(' ');
        const cloudLast = cloudTokens[cloudTokens.length - 1];
        if (localFirst === cloudFirst && (cloudLast.startsWith(localLast) || localLast.startsWith(cloudLast))) {
          return sameClass[i];
        }
      }
    }

    // 4) İlk ad + soyad baş harfi gevşek eşleşme
    if (cloudTokens.length >= 2) {
      for (let i = 0; i < sameClass.length; i++) {
        const localTokens = normalizeTr(sameClass[i].ad).split(' ').filter(Boolean);
        if (localTokens.length >= 2 &&
          localTokens[0] === cloudTokens[0] &&
          localTokens[localTokens.length - 1][0] === cloudTokens[cloudTokens.length - 1][0]) {
          return sameClass[i];
        }
      }
    }

    return null;
  }

  function normalizeStudentEntry(raw, fallbackClass, idx) {
    let sinif = String(fallbackClass || '').trim();
    let ogrenciId = '';
    let ad = '';
    let grupRaw = '';

    if (typeof raw === 'string') {
      ad = raw.trim();
      ogrenciId = String((idx || 0) + 1);
    } else if (raw && typeof raw === 'object') {
      sinif = String(raw.sinif || raw.sube || raw.class || fallbackClass || '').trim();
      const rawId = raw.ogrenciId !== undefined && raw.ogrenciId !== null && raw.ogrenciId !== ''
        ? raw.ogrenciId
        : (raw.id !== undefined && raw.id !== null && raw.id !== ''
          ? raw.id
          : (raw.OgrenciID !== undefined && raw.OgrenciID !== null && raw.OgrenciID !== '' ? raw.OgrenciID : ''));
      ogrenciId = rawId !== '' ? String(rawId).trim() : String((idx || 0) + 1);
      ad = String(raw.ad || raw.adSoyad || raw.isim || raw.name || '').trim();
      grupRaw = String(raw.grup || raw.group || '').trim().toLowerCase();
    }

    if (!sinif || !ad || !ogrenciId) return null;

    const localMatch = matchLocalRosterStudent(sinif, ad, ogrenciId);
    let grup = 'cuz';
    if (grupRaw === 'kuran' || grupRaw === "kur'an" || grupRaw === 'kuran grubu') {
      grup = 'kuran';
    } else if (grupRaw === 'cuz' || grupRaw === 'cüz' || grupRaw === 'cüz grubu') {
      grup = 'cuz';
    } else if (localMatch && localMatch.grup) {
      grup = localMatch.grup === 'kuran' ? 'kuran' : 'cuz';
    }

    const grupEtiket = grup === 'kuran' ? "Kur'an" : 'Cüz';
    // Benzersiz yerel profil kimliği: 5-E ID=1 ile 5-F ID=1 asla çakışmaz
    const uniqueLocalId = makeClassScopedLocalId(sinif, ogrenciId, localMatch);

    return {
      id: uniqueLocalId,
      ogrenciId: ogrenciId,
      localId: localMatch ? String(localMatch.id) : '',
      sinif: sinif,
      ad: ad,
      grup: grup,
      grupEtiket: grupEtiket
    };
  }

  function parseListResponse(res) {
    const out = [];
    const seen = new Set();

    function pushItem(raw, fallbackClass, idx) {
      const item = normalizeStudentEntry(raw, fallbackClass, idx);
      if (!item) return;
      // Sınıf + ogrenciId birlikte benzersiz anahtardır
      const key = item.sinif.toUpperCase() + '|' + item.ogrenciId;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(item);
    }

    const root = (res && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) ? res.data : res;
    if (!root) return out;

    if (root.siniflar && typeof root.siniflar === 'object' && !Array.isArray(root.siniflar)) {
      Object.keys(root.siniflar).forEach(function (cls) {
        const arr = root.siniflar[cls];
        if (Array.isArray(arr)) {
          arr.forEach(function (r, i) { pushItem(r, cls, i); });
        }
      });
    } else if (Array.isArray(root)) {
      root.forEach(function (r, i) { pushItem(r, '', i); });
    } else if (Array.isArray(root.ogrenciler)) {
      root.ogrenciler.forEach(function (r, i) { pushItem(r, '', i); });
    } else if (Array.isArray(root.students)) {
      root.students.forEach(function (r, i) { pushItem(r, '', i); });
    } else if (Array.isArray(root.liste)) {
      root.liste.forEach(function (r, i) { pushItem(r, '', i); });
    } else if (typeof root === 'object') {
      Object.keys(root).forEach(function (k) {
        if (Array.isArray(root[k]) && /^[0-9]+-[A-Za-zÇĞİÖŞÜçğıöşü]+$/.test(k.trim())) {
          root[k].forEach(function (r, i) { pushItem(r, k.trim(), i); });
        }
      });
    }

    return out;
  }

  function saveListCache(list) {
    try {
      localStorage.setItem(LIST_CACHE_KEY, JSON.stringify({
        ts: Date.now(),
        savedAt: new Date().toLocaleString('tr-TR'),
        ogrenciler: list
      }));
    } catch (e) {}
  }

  function loadListCache() {
    try {
      const raw = localStorage.getItem(LIST_CACHE_KEY);
      if (!raw) return null;
      const parsed = safeJsonParse(raw, null);
      if (parsed && Array.isArray(parsed.ogrenciler) && parsed.ogrenciler.length) {
        const valid = parsed.ogrenciler.every(function (x) {
          return x && x.sinif && x.ogrenciId && x.ad;
        });
        if (valid) return parsed;
      }
    } catch (e) {}
    return null;
  }

  function buildLocalFallbackRoster() {
    const counters = {};
    return getLocalRoster().map(function (s) {
      const cls = String(s.sinif || '').trim();
      counters[cls] = (counters[cls] || 0) + 1;
      const fallbackOgrId = String(counters[cls]);
      const grup = s.grup === 'kuran' ? 'kuran' : 'cuz';
      return {
        id: String(s.id),
        ogrenciId: fallbackOgrId,
        localId: String(s.id),
        sinif: cls,
        ad: s.ad,
        grup: grup,
        grupEtiket: s.grupEtiket || (grup === 'kuran' ? "Kur'an" : 'Cüz')
      };
    });
  }

  function getProjeRoster() {
    if (cloudRoster.length) return cloudRoster;
    const cached = loadListCache();
    if (cached && cached.ogrenciler.length) {
      cloudRoster = cached.ogrenciler;
      return cloudRoster;
    }
    return buildLocalFallbackRoster();
  }

  function findProjeStudent(sinif, ogrenciIdOrLocalId) {
    const targetId = String(ogrenciIdOrLocalId || '').trim();
    const targetClass = String(sinif || '').trim();
    if (!targetId) return null;
    const list = getProjeRoster();

    if (targetClass) {
      for (let i = 0; i < list.length; i++) {
        if (String(list[i].sinif || '').trim() === targetClass &&
          (String(list[i].ogrenciId || '').trim() === targetId || String(list[i].id || '').trim() === targetId)) {
          return list[i];
        }
      }
    }

    for (let i = 0; i < list.length; i++) {
      if (String(list[i].id || '').trim() === targetId) return list[i];
    }
    return null;
  }

  function findProjeStudentById(studentId) {
    return findProjeStudent('', studentId);
  }

  function resolveProfileCloudIdentity(profile) {
    if (!profile || profile.ogrenciTuru !== 'proje') return null;
    const sinif = String(profile.bulutSinif || profile.sinif || '').trim();
    let ogrenciId = String(profile.ogrenciId || profile.bulutOgrenciId || '').trim();

    if (!ogrenciId && sinif) {
      // Eski yerel profilden dönüşüm: sınıf + ad veya localId üzerinden bulut ogrenciId eşleştir
      const list = getProjeRoster();
      const targetLocalId = String(profile.id || '').trim();
      const targetNormAd = normalizeTr(profile.ad);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (String(s.sinif || '').trim() !== sinif) continue;
        if ((targetLocalId && (s.id === targetLocalId || s.localId === targetLocalId)) ||
          (targetNormAd && normalizeTr(s.ad) === targetNormAd)) {
          ogrenciId = String(s.ogrenciId || '').trim();
          profile.ogrenciId = ogrenciId;
          profile.bulutOgrenciId = ogrenciId;
          profile.bulutSinif = sinif;
          break;
        }
      }
    }

    if (!sinif || !ogrenciId) return null;
    return { sinif: sinif, ogrenciId: ogrenciId };
  }

  function updateLoginListStatusUI() {
    const box = document.getElementById('bulutLoginStatus');
    if (!box) return;
    if (!listStatus.text) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden', 'warn', 'err', 'loading');
    if (listStatus.state === 'loading') box.classList.add('loading');
    else if (listStatus.state === 'cache' || listStatus.state === 'local') box.classList.add('warn');
    else if (listStatus.state === 'error') box.classList.add('err');

    const showRetry = listStatus.state === 'cache' || listStatus.state === 'local' || listStatus.state === 'error';
    box.innerHTML =
      '<span>' + escapeHtml(listStatus.text) + '</span>' +
      (showRetry ? '<button type="button" class="bulut-retry-btn" onclick="window.BulutTakip.refreshStudentList()">🔄 Yenile</button>' : '');
  }

  function refreshLoginBranchUI(preserveSelection) {
    const grid = document.getElementById('loginBranchGrid');
    const selEl = document.getElementById('loginStudentSelect');
    if (!grid) return;

    const roster = getProjeRoster();
    const prevBranch = preserveSelection && typeof selectedLoginBranch !== 'undefined' ? selectedLoginBranch : '';
    const prevOgrId = preserveSelection && selEl ? selEl.value : '';

    if (roster.length) {
      const branches = Array.from(new Set(roster.map(function (s) { return s.sinif; }))).sort(function (a, b) {
        return a.localeCompare(b, 'tr');
      });
      grid.innerHTML = branches.map(function (br) {
        return '<button type="button" class="branch-btn proje-branch-btn" data-branch="' + escapeHtml(br) + '" onclick="selectLoginBranch(\'' + escapeHtml(br) + '\')">🏫 ' + escapeHtml(br) + '</button>';
      }).join('');
    }

    if (prevBranch) {
      const btnExists = document.querySelector('.proje-branch-btn[data-branch="' + prevBranch.replace(/"/g, '\\"') + '"]');
      if (btnExists && typeof selectLoginBranch === 'function') {
        selectLoginBranch(prevBranch);
        if (prevOgrId && selEl) {
          selEl.value = prevOgrId;
          if (typeof onLoginStudentChange === 'function') onLoginStudentChange();
        }
      }
    }
  }

  async function refreshStudentList() {
    listStatus = { state: 'loading', text: '☁️ Bulut sınıf listesi (5-E / 5-F) yükleniyor...' };
    updateLoginListStatusUI();

    try {
      const res = await bulutGet({ action: 'list' });
      if (res && res.ok === false) {
        throw new Error(res.hata || res.error || 'Liste alınamadı');
      }
      const parsed = parseListResponse(res);
      if (!parsed.length) {
        throw new Error('Bulut listesi boş döndü');
      }
      cloudRoster = parsed;
      saveListCache(parsed);
      listStatus = {
        state: 'cloud',
        text: '☁️ Bulut listesi güncel (' + parsed.length + ' öğrenci • 5-E / 5-F)'
      };
      updateLoginListStatusUI();
      refreshLoginBranchUI(true);
      return true;
    } catch (err) {
      const cached = loadListCache();
      if (cached && cached.ogrenciler.length) {
        cloudRoster = cached.ogrenciler;
        listStatus = {
          state: 'cache',
          text: '⚠️ İnternet yok — son önbellekteki sınıf listesi gösteriliyor (' + (cached.savedAt || 'önbellek') + ').'
        };
      } else {
        cloudRoster = buildLocalFallbackRoster();
        listStatus = {
          state: 'local',
          text: '⚠️ Buluta ulaşılamadı — çevrimdışı yedek liste kullanılıyor.'
        };
      }
      updateLoginListStatusUI();
      refreshLoginBranchUI(true);
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     26 DERS İLERLEME HESAPLAMA & BULUT PAKETİ OLUŞTURMA / GERİ YÜKLEME
     ------------------------------------------------------------------------ */
  function getDefaultFirstLessonId(profile) {
    // 1. Bölge 1. Ders: Kur'an grubunda m26 (Mikro-Atölye), Cüz grubunda m01 (Harfler)
    if (profile && profile.grup === 'kuran') return 'm26';
    return 'm01';
  }

  function findModuleByIdOrTitle(idOrTitle) {
    const mods = getPortalModules();
    const raw = String(idOrTitle || '').trim();
    if (!raw) return null;
    for (let i = 0; i < mods.length; i++) {
      if (mods[i].id === raw) return mods[i];
    }
    const norm = normalizeTr(raw);
    for (let i = 0; i < mods.length; i++) {
      if (normalizeTr(mods[i].title) === norm) return mods[i];
    }
    for (let i = 0; i < mods.length; i++) {
      const nt = normalizeTr(mods[i].title);
      if (nt && (nt.includes(norm) || norm.includes(nt))) return mods[i];
    }
    return null;
  }

  function computeModulePercent(profile, modId) {
    let pct = 0;
    let done = false;

    if (global.KilitMotoru && typeof global.KilitMotoru.hesaplaModulDurumu === 'function') {
      const md = global.KilitMotoru.hesaplaModulDurumu(profile, modId);
      pct = clampPct(md.yuzde);
    } else if (typeof getModLockState === 'function') {
      const ls = getModLockState(profile, modId);
      pct = clampPct(ls.percent);
    }

    const effDone = typeof isModuleEffectivelyDone === 'function'
      ? isModuleEffectivelyDone(profile, modId)
      : Boolean(profile && profile.items && profile.items[modId] && profile.items[modId].done);

    const threshold = typeof COMPLETION_THRESHOLD !== 'undefined' ? COMPLETION_THRESHOLD : 80;
    done = effDone || pct >= threshold;
    if (done && pct < threshold) {
      pct = 100;
    }

    return { yuzde: pct, tamamlandi: done };
  }

  function compute26LessonSummary(profile) {
    const mods = getPortalModules();
    const dersler = {};
    let tamamlananSayisi = 0;
    let toplamYuzde = 0;
    let bestRecentMod = null;
    let bestRecentTs = -1;

    mods.forEach(function (m) {
      const res = computeModulePercent(profile, m.id);
      const rec = (profile && profile.items && profile.items[m.id]) || {};
      const lockRec = (profile && profile.lockState && profile.lockState.modules && profile.lockState.modules[m.id]) || {};
      const ts = typeof lockRec.ts === 'number' ? lockRec.ts : 0;

      dersler[m.id] = {
        id: m.id,
        ad: m.title,
        sayfa: m.page || '',
        yuzde: res.yuzde,
        tamamlandi: res.tamamlandi,
        visits: rec.visits || 0,
        audioPlays: rec.audioPlays || 0,
        seconds: rec.seconds || 0,
        lastAccess: rec.lastAccess || lockRec.updatedAt || ''
      };

      if (res.tamamlandi) tamamlananSayisi += 1;
      toplamYuzde += res.yuzde;

      if ((rec.visits > 0 || res.yuzde > 0 || res.tamamlandi) && ts >= bestRecentTs) {
        bestRecentTs = ts;
        bestRecentMod = dersler[m.id];
      }
    });

    const toplamDers = mods.length || 26;
    const ortalamaYuzde = toplamDers > 0 ? Math.round(toplamYuzde / toplamDers) : 0;

    let sonDers = null;
    if (profile && profile.sonDersId && dersler[profile.sonDersId]) {
      sonDers = dersler[profile.sonDersId];
    } else if (profile && profile.sonDersAdi) {
      const matched = findModuleByIdOrTitle(profile.sonDersAdi);
      if (matched && dersler[matched.id]) sonDers = dersler[matched.id];
    }
    if (!sonDers && bestRecentMod) {
      sonDers = bestRecentMod;
    }

    return {
      toplamDers: toplamDers,
      tamamlananSayisi: tamamlananSayisi,
      ortalamaYuzde: ortalamaYuzde,
      dersler: dersler,
      sonDers: sonDers
    };
  }

  function buildCloudProgressObject(profile) {
    const summary = compute26LessonSummary(profile);
    const mods = getPortalModules();
    const games = getPortalGames();
    const nowStr = new Date().toLocaleString('tr-TR');

    const lockModules = {};
    const modulesCompact = {};
    mods.forEach(function (m) {
      const d = summary.dersler[m.id];
      const lockRec = profile && profile.lockState && profile.lockState.modules ? profile.lockState.modules[m.id] : null;
      const hasAny = d.yuzde > 0 || d.tamamlandi || d.visits > 0 || d.audioPlays > 0 || d.seconds > 0;
      if (hasAny || lockRec) {
        lockModules[m.id] = {
          completed: d.tamamlandi,
          percent: d.yuzde,
          updatedAt: d.lastAccess || (lockRec && lockRec.updatedAt) || nowStr,
          ts: (lockRec && typeof lockRec.ts === 'number') ? lockRec.ts : Date.now()
        };
        modulesCompact[m.id] = {
          y: d.yuzde,
          t: d.tamamlandi ? 1 : 0,
          v: d.visits,
          a: d.audioPlays,
          s: d.seconds,
          la: d.lastAccess || ''
        };
      }
    });

    const gamesCompact = {};
    games.forEach(function (g) {
      const r = profile && profile.items ? profile.items[g.id] : null;
      if (r && (r.visits > 0 || r.seconds > 0 || r.interactions > 0 || r.done)) {
        gamesCompact[g.id] = {
          v: r.visits || 0,
          s: r.seconds || 0,
          i: r.interactions || 0,
          d: r.done ? 1 : 0,
          la: r.lastAccess || ''
        };
      }
    });

    const storageSnap = {};
    const ms = (profile && profile.moduleStorage) || {};
    Object.keys(ms).forEach(function (k) {
      if (typeof ms[k] === 'string' && ms[k].length > 0) {
        storageSnap[k] = ms[k];
      }
    });

    const payload = {
      v: 2,
      selectedGroup: profile.grup === 'kuran' ? 'kuran' : 'cuz',
      sonDersId: summary.sonDers ? summary.sonDers.id : '',
      sonDersAdi: summary.sonDers ? summary.sonDers.ad : '',
      sonDersYuzde: summary.sonDers ? summary.sonDers.yuzde : 0,
      updatedAt: nowStr,
      modules: lockModules,
      dersDetay: modulesCompact,
      games: gamesCompact,
      moduleStorage: storageSnap
    };

    // Google Sheets hücre limiti (50.000 karakter) koruması
    let serialized = JSON.stringify(payload);
    if (serialized.length > MAX_ILERLEME_CHARS) {
      const trimmedStorage = {};
      Object.keys(storageSnap).forEach(function (k) {
        if (!/_sync_|_mistakes_/i.test(k)) {
          trimmedStorage[k] = storageSnap[k];
        }
      });
      payload.moduleStorage = trimmedStorage;
      serialized = JSON.stringify(payload);
    }
    if (serialized.length > MAX_ILERLEME_CHARS) {
      delete payload.moduleStorage;
    }

    return { ilerleme: payload, summary: summary };
  }

  function hasMeaningfulCloudProgress(rawIlerleme) {
    const obj = safeJsonParse(rawIlerleme, null);
    if (!obj || typeof obj !== 'object') return false;
    const keys = Object.keys(obj);
    if (!keys.length) return false;
    if (obj.modules && typeof obj.modules === 'object' && Object.keys(obj.modules).length > 0) return true;
    if (obj.dersDetay && typeof obj.dersDetay === 'object' && Object.keys(obj.dersDetay).length > 0) return true;
    if (obj.games && typeof obj.games === 'object' && Object.keys(obj.games).length > 0) return true;
    if (obj.moduleStorage && typeof obj.moduleStorage === 'object' && Object.keys(obj.moduleStorage).length > 0) return true;
    if (obj.sonDersId || obj.sonDersAdi) return true;
    for (let i = 0; i < keys.length; i++) {
      if (/^m\d{2}$/.test(keys[i])) return true;
    }
    return false;
  }

  function applyCloudProgressToProfile(profile, rawIlerleme, ogrenciMeta) {
    const obj = safeJsonParse(rawIlerleme, null);
    if (!profile || !obj || typeof obj !== 'object') return false;

    const threshold = typeof COMPLETION_THRESHOLD !== 'undefined' ? COMPLETION_THRESHOLD : 80;
    const subKeySet = typeof SUBMODULE_KEY_SET !== 'undefined' ? SUBMODULE_KEY_SET : null;

    if (!profile.lockState || typeof profile.lockState !== 'object') profile.lockState = { modules: {} };
    if (!profile.lockState.modules || typeof profile.lockState.modules !== 'object') profile.lockState.modules = {};
    if (!profile.items || typeof profile.items !== 'object') profile.items = {};
    if (!profile.moduleStorage || typeof profile.moduleStorage !== 'object') profile.moduleStorage = {};

    // 1) Alt modül localStorage anahtarlarını (yıldızlar, rozetler, atölye durumu) geri yükle
    const ms = obj.moduleStorage && typeof obj.moduleStorage === 'object' ? obj.moduleStorage : null;
    if (ms) {
      Object.keys(ms).forEach(function (k) {
        if (typeof ms[k] !== 'string') return;
        if (subKeySet && !subKeySet.has(k)) return;
        profile.moduleStorage[k] = ms[k];
      });
    }

    // 2) kuran5_game_lock_v1 uyumlu modules yapısını geri yükle
    const modsMap = (obj.modules && typeof obj.modules === 'object') ? obj.modules : {};
    const detailMap = (obj.dersDetay && typeof obj.dersDetay === 'object') ? obj.dersDetay : {};
    const allModIds = new Set([
      ...Object.keys(modsMap),
      ...Object.keys(detailMap)
    ]);

    Object.keys(obj).forEach(function (k) {
      if (/^m\d{2}$/.test(k)) allModIds.add(k);
    });

    allModIds.forEach(function (modId) {
      const lm = modsMap[modId];
      const dm = detailMap[modId];
      const flatVal = /^m\d{2}$/.test(modId) ? obj[modId] : null;

      let pct = 0;
      let done = false;
      let updatedAt = new Date().toLocaleString('tr-TR');
      let ts = Date.now();

      if (lm && typeof lm === 'object') {
        pct = typeof lm.percent === 'number' ? clampPct(lm.percent) : (lm.completed ? 100 : 0);
        done = Boolean(lm.completed) || pct >= threshold;
        if (lm.updatedAt) updatedAt = lm.updatedAt;
        if (typeof lm.ts === 'number') ts = lm.ts;
      }
      if (dm && typeof dm === 'object') {
        const dp = typeof dm.y === 'number' ? clampPct(dm.y) : (typeof dm.yuzde === 'number' ? clampPct(dm.yuzde) : pct);
        pct = Math.max(pct, dp);
        done = done || Boolean(dm.t) || Boolean(dm.tamamlandi) || pct >= threshold;
        if (dm.la) updatedAt = dm.la;
      }
      if (typeof flatVal === 'number') {
        pct = Math.max(pct, clampPct(flatVal));
        done = done || pct >= threshold;
      } else if (flatVal && typeof flatVal === 'object') {
        const fp = typeof flatVal.percent === 'number' ? clampPct(flatVal.percent) : clampPct(flatVal.yuzde || 0);
        pct = Math.max(pct, fp);
        done = done || Boolean(flatVal.completed || flatVal.tamamlandi) || pct >= threshold;
      }

      const modObj = findModuleByIdOrTitle(modId);
      profile.lockState.modules[modId] = {
        completed: done,
        percent: pct,
        missing: done ? [] : (typeof DEFAULT_MISSING !== 'undefined' && DEFAULT_MISSING[modId] ? DEFAULT_MISSING[modId] : []),
        title: modObj ? modObj.title : '',
        updatedAt: updatedAt,
        ts: ts
      };

      const visits = dm && typeof dm.v === 'number' ? dm.v : ((pct > 0 || done) ? 1 : 0);
      const audioPlays = dm && typeof dm.a === 'number' ? dm.a : 0;
      const seconds = dm && typeof dm.s === 'number' ? dm.s : 0;
      profile.items[modId] = {
        visits: Math.max(visits, (pct > 0 || done) ? 1 : 0),
        seconds: seconds,
        audioPlays: audioPlays,
        interactions: 0,
        tamirCount: 0,
        done: done,
        lastAccess: (dm && dm.la) || updatedAt,
        ogrenciTuru: 'proje'
      };
    });

    // 3) Oyun geçmişini geri yükle
    const gamesMap = obj.games && typeof obj.games === 'object' ? obj.games : null;
    if (gamesMap) {
      Object.keys(gamesMap).forEach(function (gid) {
        const g = gamesMap[gid];
        if (!g || typeof g !== 'object') return;
        profile.items[gid] = {
          visits: g.v || 0,
          seconds: g.s || 0,
          audioPlays: 0,
          interactions: g.i || 0,
          tamirCount: 0,
          done: Boolean(g.d),
          lastAccess: g.la || null,
          ogrenciTuru: 'proje'
        };
      });
    }

    // 4) Son çalışılan ders bilgisi
    if (obj.sonDersId && findModuleByIdOrTitle(obj.sonDersId)) {
      const m = findModuleByIdOrTitle(obj.sonDersId);
      profile.sonDersId = m.id;
      profile.sonDersAdi = m.title;
    } else if (obj.sonDersAdi || (ogrenciMeta && ogrenciMeta.sonDers)) {
      const m = findModuleByIdOrTitle(obj.sonDersAdi || ogrenciMeta.sonDers);
      if (m) {
        profile.sonDersId = m.id;
        profile.sonDersAdi = m.title;
      }
    }

    if (typeof reevaluateProfileCompletion === 'function') {
      reevaluateProfileCompletion(profile);
    }

    return true;
  }

  /* ------------------------------------------------------------------------
     PROJE ÖĞRENCİSİ BULUT GİRİŞİ (POST { action: "login", sinif, ogrenciId })
     ------------------------------------------------------------------------ */
  async function loginProjeStudent(stu) {
    if (!stu || loginInFlight) return;
    loginInFlight = true;

    const confirmBtn = document.getElementById('btnConfirmProjeLogin');
    const origBtnHtml = confirmBtn ? confirmBtn.innerHTML : '';
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = '⏳ Bulut verilerin yükleniyor...';
    }

    const sinif = String(stu.sinif || '').trim();
    const ogrenciId = String(stu.ogrenciId || stu.id || '').trim();
    const ad = String(stu.ad || stu.adSoyad || '').trim();
    const uniqueLocalId = String(stu.id || makeClassScopedLocalId(sinif, ogrenciId, null)).trim();

    const stuPayload = {
      id: uniqueLocalId,
      ogrenciId: ogrenciId,
      bulutOgrenciId: ogrenciId,
      sinif: sinif,
      bulutSinif: sinif,
      ad: ad,
      bulutAd: ad,
      grup: stu.grup === 'kuran' ? 'kuran' : 'cuz',
      grupEtiket: stu.grup === 'kuran' ? "Kur'an" : 'Cüz',
      ogrenciTuru: 'proje'
    };

    const pid = typeof makeProjeProfileId === 'function' ? makeProjeProfileId(uniqueLocalId) : ('proje_' + uniqueLocalId);

    try {
      const res = await bulutPost({
        action: 'login',
        sinif: sinif,
        ogrenciId: ogrenciId
      });

      if (res && res.ok === false) {
        throw new Error(res.hata || res.error || 'Giriş doğrulaması başarısız');
      }

      const ogrenci = res.ogrenci || res.student || (res.data && res.data.ogrenci) || res;
      const rawIlerleme = ogrenci && ogrenci.ilerleme !== undefined ? ogrenci.ilerleme : res.ilerleme;
      const resolvedAd = (ogrenci && ogrenci.ad) ? String(ogrenci.ad).trim() : ad;

      // Başka öğrenciden kalan localStorage verisiyle karışmaması için HER ZAMAN temiz profil oluştur
      const freshProfile = createEmptyProfile(Object.assign({}, stuPayload, {
        profileId: pid,
        ad: resolvedAd
      }));
      freshProfile.ogrenciId = ogrenciId;
      freshProfile.bulutOgrenciId = ogrenciId;
      freshProfile.bulutSinif = sinif;
      freshProfile.bulutAd = resolvedAd;
      freshProfile.ad = resolvedAd;

      const hasCloudData = hasMeaningfulCloudProgress(rawIlerleme);
      if (hasCloudData) {
        applyCloudProgressToProfile(freshProfile, rawIlerleme, ogrenci);
      } else {
        // İlk giriş veya sıfırlanmış öğrenci: yerel eski profili temizle ve tertemiz oturum başlat
        try {
          if (typeof profileKey === 'function') localStorage.removeItem(profileKey(pid));
        } catch (e) {}
      }

      syncStatus = { state: 'ok', text: '☁️ Bulut Senkron' };
      if (typeof closeLoginConfirmModal === 'function') closeLoginConfirmModal();
      loginWithProfile(freshProfile);

      if (hasCloudData) {
        toast('☁️ Buluttaki ilerlemen yüklendi! Kaldığın yerden devam edebilirsin.');
      }
    } catch (err) {
      // İnternet yoksa öğrenciyi kilitleme: sadece bu öğrenciye ait yerel profil veya temiz oturum
      let fallbackProf = typeof loadSavedProfile === 'function' ? loadSavedProfile(pid) : null;
      if (!fallbackProf) {
        fallbackProf = createEmptyProfile(Object.assign({}, stuPayload, { profileId: pid }));
      }
      fallbackProf.ad = ad;
      fallbackProf.bulutAd = ad;
      fallbackProf.ogrenciId = ogrenciId;
      fallbackProf.bulutOgrenciId = ogrenciId;
      fallbackProf.bulutSinif = sinif;
      fallbackProf.sinif = sinif;
      fallbackProf.grup = stuPayload.grup;
      fallbackProf.grupEtiket = stuPayload.grupEtiket;

      syncStatus = { state: 'offline', text: '📴 Çevrimdışı' };
      if (typeof closeLoginConfirmModal === 'function') closeLoginConfirmModal();
      loginWithProfile(fallbackProf);
      toast('⚠️ Buluta bağlanılamadı — çevrimdışı modda giriş yapıldı.');
    } finally {
      loginInFlight = false;
      if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = origBtnHtml || '✅ Evet, Benim! Giriş Yap';
      }
    }
  }

  /* ------------------------------------------------------------------------
     "KALDIĞIN YERDEN DEVAM ET" KOMPAKT ŞERİDİ (ANA EKRAN)
     ------------------------------------------------------------------------ */
  function renderContinueBar(profile) {
    const mount = document.getElementById('bulutContinueMount');
    if (!mount) return;
    if (!profile) {
      mount.innerHTML = '';
      return;
    }

    const isProje = profile.ogrenciTuru === 'proje';
    const summary = compute26LessonSummary(profile);
    const defaultModId = getDefaultFirstLessonId(profile);
    const defaultMod = findModuleByIdOrTitle(defaultModId);
    const targetMod = summary.sonDers
      ? { id: summary.sonDers.id, ad: summary.sonDers.ad, yuzde: summary.sonDers.yuzde, tamamlandi: summary.sonDers.tamamlandi, started: true }
      : { id: defaultModId, ad: defaultMod ? defaultMod.title : '1. Bölge 1. Ders', yuzde: 0, tamamlandi: false, started: false };

    let syncChipHtml = '';
    if (!isProje) {
      syncChipHtml = '<span class="bulut-continue-chip guest">💾 Misafir (Yerel)</span>';
    } else if (syncStatus.state === 'saving') {
      syncChipHtml = '<span class="bulut-continue-chip sync-saving">⏳ Buluta Kaydediliyor...</span>';
    } else if (syncStatus.state === 'offline') {
      syncChipHtml = '<span class="bulut-continue-chip sync-offline">📴 Çevrimdışı (Cihaza Kayıtlı)</span>';
    } else {
      syncChipHtml = '<span class="bulut-continue-chip sync-ok">' + escapeHtml(syncStatus.text || '☁️ Bulut Senkron') + '</span>';
    }

    const lastPillHtml = targetMod.started
      ? '<span class="bulut-continue-last" title="' + escapeHtml(targetMod.ad) + '">' +
          '<span>Son ders:</span>' +
          '<span class="bulut-continue-last-title">' + escapeHtml(targetMod.ad) + '</span>' +
          '<span class="bulut-continue-last-pct ' + (targetMod.tamamlandi ? 'done' : '') + '">%' + targetMod.yuzde + '</span>' +
        '</span>'
      : '<span class="bulut-continue-last" title="' + escapeHtml(targetMod.ad) + '">' +
          '<span>İlk dersin hazır:</span>' +
          '<span class="bulut-continue-last-title">' + escapeHtml(targetMod.ad) + '</span>' +
        '</span>';

    mount.innerHTML =
      '<section class="bulut-continue-bar ' + (isProje ? '' : 'guest-mode') + '" aria-label="Kaldığın yerden devam et">' +
        '<div class="bulut-continue-left">' +
          '<div class="bulut-continue-identity">' +
            '<span class="bulut-continue-name">👋 ' + escapeHtml(profile.ad) + '</span>' +
            '<span class="bulut-continue-chip">' + escapeHtml(profile.sinif) + '</span>' +
            syncChipHtml +
          '</div>' +
          '<span class="bulut-continue-sep" aria-hidden="true"></span>' +
          '<div class="bulut-continue-metrics">' +
            '<span class="bulut-continue-summary">Tamamlanan: ' + summary.tamamlananSayisi + '/' + summary.toplamDers + ' Ders • Ortalama: %' + summary.ortalamaYuzde + '</span>' +
            lastPillHtml +
          '</div>' +
        '</div>' +
        '<div class="bulut-continue-actions">' +
          '<button type="button" class="bulut-btn-continue" onclick="window.BulutTakip.continueLastLesson()">▶️ Kaldığın Yerden Devam Et</button>' +
          '<button type="button" class="bulut-btn-switch" onclick="logoutStudent()" title="Güvenli çıkış yap veya başka öğrenci seç">Çıkış / Öğrenci Değiştir</button>' +
        '</div>' +
      '</section>';
  }

  function continueLastLesson() {
    const profile = getActiveProfileSafe();
    if (!profile || typeof openItem !== 'function') return;
    const summary = compute26LessonSummary(profile);
    const targetId = summary.sonDers ? summary.sonDers.id : getDefaultFirstLessonId(profile);
    openItem(targetId, false);
  }

  /* ------------------------------------------------------------------------
     OTOMATİK BULUT KAYDI (YALNIZCA 5-E VE 5-F PROJE SINIFLARI İÇİN)
     - Normal ilerleme: ~3 sn debounce
     - %80 tamamlama veya Portala Dön / Çıkış: anında gönder
     - Misafir / Diğer Sınıflar modunda tamamen devre dışı (0 istek)
     ------------------------------------------------------------------------ */
  function markLessonTouched(profile, item) {
    if (!profile || !item || String(item.id || '').startsWith('g')) return;
    profile.sonDersId = item.id;
    profile.sonDersAdi = item.title || '';
    if (typeof saveStudentProfile === 'function') saveStudentProfile(profile);
  }

  function clearDebounce() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  async function saveProgressNow(profile, opts) {
    if (!profile || profile.ogrenciTuru !== 'proje') return;
    const identity = resolveProfileCloudIdentity(profile);
    if (!identity) return;

    clearDebounce();
    pendingSaveOpts = null;

    const options = opts || {};
    const built = buildCloudProgressObject(profile);
    const summary = built.summary;

    const modulId = options.modulId || (summary.sonDers ? summary.sonDers.id : '');
    const modMeta = modulId ? summary.dersler[modulId] : summary.sonDers;
    const dersAdi = options.dersAdi || (modMeta ? modMeta.ad : (summary.sonDers ? summary.sonDers.ad : ''));
    const dersYuzde = typeof options.dersYuzde === 'number'
      ? clampPct(options.dersYuzde)
      : (modMeta ? modMeta.yuzde : 0);
    const threshold = typeof COMPLETION_THRESHOLD !== 'undefined' ? COMPLETION_THRESHOLD : 80;
    const tamamlandi = options.tamamlandi !== undefined
      ? Boolean(options.tamamlandi)
      : (modMeta ? modMeta.tamamlandi : dersYuzde >= threshold);
    const sonDersLabel = summary.sonDers ? summary.sonDers.ad : dersAdi;

    const payload = {
      action: 'saveProgress',
      sinif: identity.sinif,
      ogrenciId: identity.ogrenciId,
      sonDers: sonDersLabel || '',
      tamamlananSayisi: summary.tamamlananSayisi,
      ortalamaYuzde: summary.ortalamaYuzde,
      ilerleme: built.ilerleme,
      logYaz: Boolean(options.logYaz),
      modulId: modulId || '',
      dersAdi: dersAdi || '',
      dersYuzde: dersYuzde,
      tamamlandi: tamamlandi
    };

    syncStatus = { state: 'saving', text: '⏳ Kaydediliyor...' };
    renderContinueBar(getActiveProfileSafe());

    try {
      const extraOpts = options.keepalive ? { keepalive: true } : {};
      const res = await bulutPost(payload, extraOpts);
      if (res && res.ok === false) {
        throw new Error(res.hata || res.error || 'Kayıt başarısız');
      }
      const timeStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      syncStatus = { state: 'ok', text: '☁️ Kaydedildi (' + timeStr + ')' };
    } catch (err) {
      // Anlık internet kesintisinde ekranı kilitleme; localStorage kaydı kesintisiz devam eder
      syncStatus = { state: 'offline', text: '📴 Çevrimdışı' };
    } finally {
      renderContinueBar(getActiveProfileSafe());
    }
  }

  function scheduleDebouncedSave(profile, opts) {
    if (!profile || profile.ogrenciTuru !== 'proje') return;
    pendingSaveOpts = Object.assign({}, pendingSaveOpts || {}, opts || {});
    clearDebounce();
    debounceTimer = setTimeout(function () {
      const currentProf = getActiveProfileSafe();
      if (!currentProf || currentProf.ogrenciTuru !== 'proje') return;
      if (currentProf.profileId !== profile.profileId) return;
      saveProgressNow(currentProf, pendingSaveOpts || {});
    }, SAVE_DEBOUNCE_MS);
  }

  function onItemOpened(profile, item, isGame) {
    if (!profile || !item) return;
    if (!isGame) {
      markLessonTouched(profile, item);
      lastLoggedCompletedKey = '';
      renderContinueBar(profile);
    }
  }

  function onReturnToPortal(profile, closingItem) {
    if (!profile) return;
    if (closingItem && !String(closingItem.id || '').startsWith('g')) {
      markLessonTouched(profile, closingItem);
    }
    if (profile.ogrenciTuru !== 'proje') return;

    const isLesson = closingItem && !String(closingItem.id || '').startsWith('g');
    const modId = isLesson ? closingItem.id : '';
    const modStat = modId ? computeModulePercent(profile, modId) : { yuzde: 0, tamamlandi: false };

    saveProgressNow(profile, {
      logYaz: Boolean(isLesson),
      modulId: modId,
      dersAdi: isLesson ? closingItem.title : '',
      dersYuzde: modStat.yuzde,
      tamamlandi: modStat.tamamlandi
    });
  }

  function onManualDoneToggled(profile, itemId, isNowDone) {
    if (!profile) return;
    const item = findModuleByIdOrTitle(itemId);
    if (item) markLessonTouched(profile, item);
    if (profile.ogrenciTuru !== 'proje') return;

    const modStat = item ? computeModulePercent(profile, item.id) : { yuzde: 0, tamamlandi: Boolean(isNowDone) };
    saveProgressNow(profile, {
      logYaz: Boolean(isNowDone),
      modulId: item ? item.id : itemId,
      dersAdi: item ? item.title : '',
      dersYuzde: modStat.yuzde,
      tamamlandi: modStat.tamamlandi
    });
  }

  function onBeforeLogout(profile) {
    clearDebounce();
    if (!profile || profile.ogrenciTuru !== 'proje') return;
    const openItem = getCurrentOpenItemSafe();
    const isLesson = openItem && !String(openItem.id || '').startsWith('g');
    saveProgressNow(profile, {
      logYaz: Boolean(isLesson),
      modulId: isLesson ? openItem.id : '',
      dersAdi: isLesson ? openItem.title : '',
      keepalive: true
    });
  }

  // Merkezi kuran5_telemetry dinleyicisi (mevcut portal ve TÜBİTAK 2204-B dinleyicisini bozmadan)
  global.addEventListener('message', function (ev) {
    if (!ev.data || ev.data.type !== 'kuran5_telemetry') return;
    const evName = ev.data.event;
    if (evName !== 'module_progress' && evName !== 'module_completed' && evName !== 'audio_play' && evName !== 'interaction' && evName !== 'tamir') {
      return;
    }

    setTimeout(function () {
      const profile = getActiveProfileSafe();
      if (!profile || profile.ogrenciTuru !== 'proje') return;

      const openItem = getCurrentOpenItemSafe();
      const modId = ev.data.moduleId || (openItem && !String(openItem.id || '').startsWith('g') ? openItem.id : '');
      const modObj = modId ? findModuleByIdOrTitle(modId) : null;
      if (modObj) markLessonTouched(profile, modObj);

      const threshold = typeof COMPLETION_THRESHOLD !== 'undefined' ? COMPLETION_THRESHOLD : 80;
      if (modObj && (evName === 'module_progress' || evName === 'module_completed') && typeof ev.data.percent === 'number') {
        const pVal = clampPct(ev.data.percent);
        const doneVal = evName === 'module_completed' || Boolean(ev.data.completed) || pVal >= threshold;
        if (!profile.lockState) profile.lockState = { modules: {} };
        if (!profile.lockState.modules) profile.lockState.modules = {};
        const prevRec = profile.lockState.modules[modId];
        if (!prevRec || pVal > (prevRec.percent || 0) || (doneVal && !prevRec.completed)) {
          profile.lockState.modules[modId] = {
            completed: doneVal || Boolean(prevRec && prevRec.completed),
            percent: Math.max(pVal, prevRec ? (prevRec.percent || 0) : 0),
            missing: doneVal ? [] : (Array.isArray(ev.data.missing) ? ev.data.missing : []),
            title: modObj.title || ev.data.title || '',
            updatedAt: new Date().toLocaleString('tr-TR'),
            ts: Date.now()
          };
          if (doneVal && typeof ensureItemRecord === 'function') {
            const r = ensureItemRecord(profile, modId);
            r.done = true;
          }
          if (typeof writeLiveLockState === 'function') writeLiveLockState(profile);
          if (typeof saveStudentProfile === 'function') saveStudentProfile(profile);
        }
      }

      const computed = modId ? computeModulePercent(profile, modId) : { yuzde: 0, tamamlandi: false };
      const rawPct = typeof ev.data.percent === 'number' ? clampPct(ev.data.percent) : computed.yuzde;
      const bestPct = Math.max(rawPct, computed.yuzde);
      const isCompletedEvent = evName === 'module_completed' || Boolean(ev.data.completed) || bestPct >= threshold;

      const compKey = profile.profileId + '|' + modId;
      if ((evName === 'module_completed' || (evName === 'module_progress' && isCompletedEvent)) && modId && lastLoggedCompletedKey !== compKey) {
        lastLoggedCompletedKey = compKey;
        saveProgressNow(profile, {
          logYaz: true,
          modulId: modId,
          dersAdi: modObj ? modObj.title : (ev.data.title || ''),
          dersYuzde: bestPct,
          tamamlandi: true
        });
      } else if (evName === 'module_progress' || evName === 'audio_play' || evName === 'interaction' || evName === 'tamir') {
        scheduleDebouncedSave(profile, {
          logYaz: false,
          modulId: modId,
          dersAdi: modObj ? modObj.title : (ev.data.title || ''),
          dersYuzde: bestPct,
          tamamlandi: isCompletedEvent
        });
      }
    }, 30);
  });

  /* ------------------------------------------------------------------------
     ÖĞRETMEN PANELİ — "📊 BULUT SINIF TAKİBİ (5-E & 5-F)" SEKMESİ
     ------------------------------------------------------------------------ */
  function switchTeacherTab(tab) {
    activeTeacherTab = tab === 'cloud' ? 'cloud' : 'local';
    const localPane = document.getElementById('teacherPaneLocal');
    const cloudPane = document.getElementById('teacherPaneCloud');
    const btnLocal = document.getElementById('btnTeacherTabLocal');
    const btnCloud = document.getElementById('btnTeacherTabCloud');

    if (localPane) localPane.classList.toggle('hidden', activeTeacherTab !== 'local');
    if (cloudPane) cloudPane.classList.toggle('hidden', activeTeacherTab !== 'cloud');
    if (btnLocal) btnLocal.classList.toggle('active', activeTeacherTab === 'local');
    if (btnCloud) btnCloud.classList.toggle('active', activeTeacherTab === 'cloud');

    if (activeTeacherTab === 'cloud') {
      if (!teacherReportData.fetchedAt && !teacherReportLoading) {
        loadTeacherReport();
      } else {
        renderTeacherCloudPanel();
      }
    }
  }

  function normalizeReportStudent(raw, idx) {
    const sinif = String(raw.sinif || raw.sube || '').trim();
    const rawId = raw.ogrenciId !== undefined && raw.ogrenciId !== null && raw.ogrenciId !== ''
      ? raw.ogrenciId
      : (raw.id !== undefined && raw.id !== null && raw.id !== ''
        ? raw.id
        : (raw.OgrenciID !== undefined && raw.OgrenciID !== null && raw.OgrenciID !== ''
          ? raw.OgrenciID
          : (raw.no !== undefined && raw.no !== null && raw.no !== '' ? raw.no : String(idx + 1))));
    const ogrenciId = String(rawId).trim();
    const ad = String(raw.ad || raw.adSoyad || raw.isim || raw.name || '').trim();
    const girisSayisi = Number(raw.girisSayisi ?? raw.giris ?? raw.loginCount ?? 0) || 0;
    const sonGiris = String(raw.sonGiris || raw.sonGirisTarihi || raw.lastLogin || '').trim();
    const sonDers = String(raw.sonDers || raw.sonCalistigiDers || raw.lastLesson || '').trim();
    const ilerlemeObj = safeJsonParse(raw.ilerleme ?? raw.progress, null);

    let tamamlananSayisi = Number(raw.tamamlananSayisi ?? raw.tamamlanan ?? raw.completedCount);
    let ortalamaYuzde = Number(raw.ortalamaYuzde ?? raw.ortalama ?? raw.avgPercent);

    if (!Number.isFinite(tamamlananSayisi) || !Number.isFinite(ortalamaYuzde)) {
      const parsed26 = extract26LessonBreakdown(ilerlemeObj);
      if (!Number.isFinite(tamamlananSayisi)) tamamlananSayisi = parsed26.tamamlananSayisi;
      if (!Number.isFinite(ortalamaYuzde)) ortalamaYuzde = parsed26.ortalamaYuzde;
    }

    return {
      sinif: sinif,
      ogrenciId: ogrenciId,
      ad: ad,
      girisSayisi: girisSayisi,
      sonGiris: sonGiris,
      sonDers: sonDers,
      tamamlananSayisi: Math.max(0, Math.round(tamamlananSayisi || 0)),
      ortalamaYuzde: clampPct(ortalamaYuzde || 0),
      ilerleme: ilerlemeObj,
      hasLoggedIn: girisSayisi > 0 || Boolean(sonGiris)
    };
  }

  function normalizeReportLog(raw) {
    return {
      tarihSaat: String(raw.tarihSaat || raw.tarih || raw.zaman || raw.timestamp || '').trim(),
      sinif: String(raw.sinif || raw.sube || '').trim(),
      ogrenciId: raw.ogrenciId !== undefined && raw.ogrenciId !== null ? String(raw.ogrenciId).trim() : (raw.id !== undefined && raw.id !== null ? String(raw.id).trim() : ''),
      ad: String(raw.ad || raw.adSoyad || raw.ogrenci || '').trim(),
      islem: String(raw.islem || raw.aksiyon || raw.action || raw.olay || '').trim(),
      ders: String(raw.ders || raw.dersAdi || raw.sonDers || '').trim(),
      yuzde: raw.yuzde !== undefined && raw.yuzde !== null && raw.yuzde !== ''
        ? raw.yuzde
        : (raw.dersYuzde !== undefined && raw.dersYuzde !== null ? raw.dersYuzde : '')
    };
  }

  function extract26LessonBreakdown(ilerlemeRaw) {
    const obj = safeJsonParse(ilerlemeRaw, null);
    const mods = getPortalModules();
    const threshold = typeof COMPLETION_THRESHOLD !== 'undefined' ? COMPLETION_THRESHOLD : 80;
    const lockMods = (obj && obj.modules && typeof obj.modules === 'object') ? obj.modules : {};
    const detailMods = (obj && obj.dersDetay && typeof obj.dersDetay === 'object') ? obj.dersDetay : {};

    let tamamlananSayisi = 0;
    let sumPct = 0;
    const rows = mods.map(function (m) {
      const lm = lockMods[m.id];
      const dm = detailMods[m.id];
      const flat = obj ? obj[m.id] : null;

      let pct = 0;
      let done = false;
      if (lm && typeof lm === 'object') {
        pct = typeof lm.percent === 'number' ? clampPct(lm.percent) : (lm.completed ? 100 : 0);
        done = Boolean(lm.completed) || pct >= threshold;
      }
      if (dm && typeof dm === 'object') {
        const dp = typeof dm.y === 'number' ? clampPct(dm.y) : clampPct(dm.yuzde || 0);
        pct = Math.max(pct, dp);
        done = done || Boolean(dm.t || dm.tamamlandi) || pct >= threshold;
      }
      if (typeof flat === 'number') {
        pct = Math.max(pct, clampPct(flat));
        done = done || pct >= threshold;
      } else if (flat && typeof flat === 'object') {
        const fp = typeof flat.percent === 'number' ? clampPct(flat.percent) : clampPct(flat.yuzde || 0);
        pct = Math.max(pct, fp);
        done = done || Boolean(flat.completed || flat.tamamlandi) || pct >= threshold;
      }

      if (done && pct < threshold) pct = 100;
      if (done) tamamlananSayisi += 1;
      sumPct += pct;

      return {
        id: m.id,
        title: m.title,
        page: m.page || '',
        yuzde: pct,
        tamamlandi: done,
        durum: done ? 'Tamamlandı' : (pct > 0 ? 'Çalışılıyor' : 'Başlanmadı')
      };
    });

    return {
      rows: rows,
      tamamlananSayisi: tamamlananSayisi,
      ortalamaYuzde: mods.length ? Math.round(sumPct / mods.length) : 0
    };
  }

  async function loadTeacherReport() {
    const kod = getTeacherKod();
    if (!kod) {
      teacherReportLoading = false;
      teacherReportError = '🔐 Bulut sınıf verilerini görmek için öğretmen şifresini girin.';
      renderTeacherCloudPanel();
      return;
    }

    teacherReportLoading = true;
    teacherReportError = '';
    renderTeacherCloudPanel();

    try {
      const res = await bulutGet({ action: 'teacherReport', kod: kod });
      if (res && res.ok === false) {
        throw new Error(res.hata || res.error || 'Öğretmen raporu alınamadı (şifre veya yetki hatası).');
      }
      const root = (res && res.data && typeof res.data === 'object') ? res.data : res;
      const rawStudents = Array.isArray(root.ogrenciler) ? root.ogrenciler
        : (Array.isArray(root.students) ? root.students : (Array.isArray(root.liste) ? root.liste : []));
      const rawLogs = Array.isArray(root.sonKayitlar) ? root.sonKayitlar
        : (Array.isArray(root.kayitlar) ? root.kayitlar : (Array.isArray(root.loglar) ? root.loglar : []));

      const normalizedStudents = rawStudents.map(normalizeReportStudent).sort(function (a, b) {
        const clsCmp = (a.sinif || '').localeCompare(b.sinif || '', 'tr');
        if (clsCmp !== 0) return clsCmp;
        const nA = extractNumericOrder(a.ogrenciId);
        const nB = extractNumericOrder(b.ogrenciId);
        if (nA !== nB) return nA - nB;
        return (a.ad || '').localeCompare(b.ad || '', 'tr');
      });

      teacherReportData = {
        ogrenciler: normalizedStudents,
        sonKayitlar: rawLogs.map(normalizeReportLog),
        fetchedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      };
    } catch (err) {
      teacherReportError = '⚠️ Bulut verileri alınamadı: ' + (err && err.message ? err.message : 'Bağlantı hatası');
    } finally {
      teacherReportLoading = false;
      renderTeacherCloudPanel();
    }
  }

  function setCloudClassFilter(cls) {
    cloudClassFilter = cls || 'ALL';
    renderTeacherCloudPanel();
  }

  function setCloudStatusFilter(st) {
    cloudStatusFilter = st || 'ALL';
    renderTeacherCloudPanel();
  }

  function setCloudSubTab(sub) {
    activeCloudSubTab = sub === 'logs' ? 'logs' : 'students';
    renderTeacherCloudPanel();
  }

  function setCloudSearch(val) {
    cloudSearchQuery = String(val || '');
    renderTeacherCloudTableArea();
  }

  function getFilteredCloudStudents() {
    const q = normalizeTr(cloudSearchQuery);
    return teacherReportData.ogrenciler.filter(function (s) {
      if (cloudClassFilter !== 'ALL' && s.sinif !== cloudClassFilter) return false;
      if (cloudStatusFilter === 'ACTIVE' && !s.hasLoggedIn) return false;
      if (cloudStatusFilter === 'NEVER' && s.hasLoggedIn) return false;
      if (q) {
        const hay = normalizeTr(s.sinif + ' ' + s.ogrenciId + ' ' + s.ad + ' ' + s.sonDers);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getFilteredCloudLogs() {
    const q = normalizeTr(cloudSearchQuery);
    return teacherReportData.sonKayitlar.filter(function (l) {
      if (cloudClassFilter !== 'ALL' && l.sinif && l.sinif !== cloudClassFilter) return false;
      if (q) {
        const hay = normalizeTr(l.sinif + ' ' + l.ogrenciId + ' ' + l.ad + ' ' + l.islem + ' ' + l.ders);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTeacherCloudPanel() {
    const wrap = document.getElementById('teacherPaneCloud');
    if (!wrap) return;

    const classScoped = teacherReportData.ogrenciler.filter(function (s) {
      return cloudClassFilter === 'ALL' || s.sinif === cloudClassFilter;
    });
    const totalCount = classScoped.length;
    const activeCount = classScoped.filter(function (s) { return s.hasLoggedIn; }).length;
    const neverCount = totalCount - activeCount;
    const avgPct = totalCount > 0
      ? Math.round(classScoped.reduce(function (acc, s) { return acc + (s.ortalamaYuzde || 0); }, 0) / totalCount)
      : 0;

    const hasKod = Boolean(getTeacherKod());
    const statusBannerHtml = teacherReportLoading
      ? '<div class="bulut-banner-box info">⏳ Google Sheets canlı verileri yükleniyor...</div>'
      : (teacherReportError ? '<div class="bulut-banner-box err">' + escapeHtml(teacherReportError) + '</div>' : '');
    const kodPromptHtml = !hasKod
      ? '<div class="bulut-filters-bar" style="justify-content:center;">' +
          '<input type="password" class="bulut-search-input" id="bulutTeacherKodInput" placeholder="🔐 Bulut öğretmen şifresi..." autocomplete="off" onkeydown="if(event.key===\'Enter\') window.BulutTakip.submitCloudTeacherKod()">' +
          '<button type="button" class="btn btn-primary" onclick="window.BulutTakip.submitCloudTeacherKod()">🔓 Verileri Getir</button>' +
        '</div>'
      : '';

    wrap.innerHTML =
      '<div class="bulut-teacher-toolbar">' +
        '<div class="bulut-teacher-meta">' +
          '☁️ <strong>Canlı Bulut Sınıf Takibi (5-E &amp; 5-F)</strong>' +
          (teacherReportData.fetchedAt ? ' • Son güncelleme: <strong>' + escapeHtml(teacherReportData.fetchedAt) + '</strong>' : '') +
        '</div>' +
        '<button type="button" class="btn btn-primary" onclick="window.BulutTakip.loadTeacherReport()" ' + (teacherReportLoading ? 'disabled' : '') + '>' +
          (teacherReportLoading ? '⏳ Yenileniyor...' : '🔄 Verileri Yenile') +
        '</button>' +
      '</div>' +
      statusBannerHtml +
      kodPromptHtml +
      '<div class="bulut-summary-grid">' +
        '<div class="bulut-summary-card c-total">' +
          '<span class="bulut-summary-label">Toplam Öğrenci</span>' +
          '<span class="bulut-summary-val">' + totalCount + '</span>' +
          '<span class="bulut-summary-sub">' + (cloudClassFilter === 'ALL' ? '5-E ve 5-F toplam' : cloudClassFilter + ' sınıfı') + '</span>' +
        '</div>' +
        '<div class="bulut-summary-card c-active">' +
          '<span class="bulut-summary-label">Giriş Yapanlar</span>' +
          '<span class="bulut-summary-val" style="color:#059669;">' + activeCount + '</span>' +
          '<span class="bulut-summary-sub">' + (totalCount ? '%' + Math.round((activeCount / totalCount) * 100) + ' katılım' : '—') + '</span>' +
        '</div>' +
        '<div class="bulut-summary-card c-never">' +
          '<span class="bulut-summary-label">Hiç Girmeyenler</span>' +
          '<span class="bulut-summary-val" style="color:#d97706;">' + neverCount + '</span>' +
          '<span class="bulut-summary-sub">Henüz oturum açmamış</span>' +
        '</div>' +
        '<div class="bulut-summary-card c-avg">' +
          '<span class="bulut-summary-label">Sınıf Ortalaması (%)</span>' +
          '<span class="bulut-summary-val" style="color:#6d28d9;">%' + avgPct + '</span>' +
          '<span class="bulut-summary-sub">26 ders genel ortalaması</span>' +
        '</div>' +
      '</div>' +
      '<div class="bulut-subtabs">' +
        '<button type="button" class="bulut-subtab-btn ' + (activeCloudSubTab === 'students' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudSubTab(\'students\')">👥 Öğrenci Listesi <span class="bulut-count-badge">' + teacherReportData.ogrenciler.length + '</span></button>' +
        '<button type="button" class="bulut-subtab-btn ' + (activeCloudSubTab === 'logs' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudSubTab(\'logs\')">🕒 Son Çalışma Hareketleri <span class="bulut-count-badge">' + teacherReportData.sonKayitlar.length + '</span></button>' +
      '</div>' +
      '<div class="bulut-filters-bar">' +
        '<div class="bulut-filter-group">' +
          '<button type="button" class="filter-chip ' + (cloudClassFilter === 'ALL' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudClassFilter(\'ALL\')">Tümü</button>' +
          '<button type="button" class="filter-chip ' + (cloudClassFilter === '5-E' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudClassFilter(\'5-E\')">5-E</button>' +
          '<button type="button" class="filter-chip ' + (cloudClassFilter === '5-F' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudClassFilter(\'5-F\')">5-F</button>' +
        '</div>' +
        (activeCloudSubTab === 'students'
          ? '<span class="filter-sep" aria-hidden="true"></span>' +
            '<div class="bulut-filter-group">' +
              '<button type="button" class="filter-chip ' + (cloudStatusFilter === 'ALL' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudStatusFilter(\'ALL\')">Tümü</button>' +
              '<button type="button" class="filter-chip ' + (cloudStatusFilter === 'ACTIVE' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudStatusFilter(\'ACTIVE\')">✅ Giriş Yapanlar</button>' +
              '<button type="button" class="filter-chip ' + (cloudStatusFilter === 'NEVER' ? 'active' : '') + '" onclick="window.BulutTakip.setCloudStatusFilter(\'NEVER\')">⏳ Hiç Girmeyenler</button>' +
            '</div>'
          : '') +
        '<input type="search" class="bulut-search-input" id="bulutTeacherSearchInput" placeholder="🔍 Ad veya ID ara..." value="' + escapeHtml(cloudSearchQuery) + '" oninput="window.BulutTakip.setCloudSearch(this.value)">' +
      '</div>' +
      '<div id="bulutTeacherTableArea"></div>';

    renderTeacherCloudTableArea();
  }

  function renderTeacherCloudTableArea() {
    const area = document.getElementById('bulutTeacherTableArea');
    if (!area) return;

    const totalMods = getPortalModules().length || 26;

    if (activeCloudSubTab === 'logs') {
      const logs = getFilteredCloudLogs();
      if (!logs.length) {
        area.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted);font-size:0.84rem;">Gösterilecek çalışma hareketi bulunamadı.</div>';
        return;
      }
      const rowsHtml = logs.map(function (l) {
        const yuzdeStr = l.yuzde !== '' && l.yuzde !== null && l.yuzde !== undefined
          ? (String(l.yuzde).includes('%') ? String(l.yuzde) : '%' + l.yuzde)
          : '—';
        return '<tr>' +
          '<td style="white-space:nowrap;">' + escapeHtml(l.tarihSaat || '—') + '</td>' +
          '<td><strong>' + escapeHtml(l.sinif || '—') + '</strong></td>' +
          '<td>' + escapeHtml(l.ad || '—') + '</td>' +
          '<td><span class="mini-pill proje">' + escapeHtml(l.islem || '—') + '</span></td>' +
          '<td>' + escapeHtml(l.ders || '—') + '</td>' +
          '<td><strong>' + escapeHtml(yuzdeStr) + '</strong></td>' +
        '</tr>';
      }).join('');

      area.innerHTML =
        '<div class="table-scroll">' +
          '<table class="report-table bulut-table">' +
            '<thead><tr>' +
              '<th>Tarih-Saat</th><th>Sınıf</th><th>Ad</th><th>İşlem</th><th>Ders</th><th>Yüzde</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>';
      return;
    }

    const students = getFilteredCloudStudents();
    if (!students.length) {
      area.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted);font-size:0.84rem;">Seçili filtreye uygun öğrenci bulunamadı.</div>';
      return;
    }

    const rowsHtml = students.map(function (s) {
      const origIdx = teacherReportData.ogrenciler.indexOf(s);
      const girisPill = s.hasLoggedIn
        ? '<span class="mini-pill ok">' + s.girisSayisi + '</span>'
        : '<span class="mini-pill empty">0</span>';
      return '<tr>' +
        '<td><strong>' + escapeHtml(s.sinif) + '</strong></td>' +
        '<td class="bulut-id-cell"><span class="bulut-id-badge">' + escapeHtml(s.ogrenciId) + '</span></td>' +
        '<td><strong>' + escapeHtml(s.ad) + '</strong></td>' +
        '<td style="text-align:center;">' + girisPill + '</td>' +
        '<td style="white-space:nowrap;">' + escapeHtml(s.sonGiris || '—') + '</td>' +
        '<td>' + escapeHtml(s.sonDers || '—') + '</td>' +
        '<td style="white-space:nowrap;"><strong>' + s.tamamlananSayisi + '</strong> / ' + totalMods + '</td>' +
        '<td class="bulut-pct-cell">' +
          '<strong>%' + s.ortalamaYuzde + '</strong>' +
          '<div class="bulut-mini-bar"><div class="bulut-mini-fill" style="width:' + s.ortalamaYuzde + '%;"></div></div>' +
        '</td>' +
        '<td>' +
          '<div class="bulut-row-actions">' +
            '<button type="button" class="bulut-act-btn" onclick="window.BulutTakip.openStudentDetail(' + origIdx + ')">📋 Detay</button>' +
            '<button type="button" class="bulut-act-btn danger" onclick="window.BulutTakip.resetCloudStudent(' + origIdx + ', this)">🔄 Sıfırla</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
    }).join('');

    area.innerHTML =
      '<div class="table-scroll">' +
        '<table class="report-table bulut-table">' +
          '<thead><tr>' +
            '<th>Sınıf</th><th>ID</th><th>Ad</th><th>Giriş Sayısı</th><th>Son Giriş</th><th>Son Çalıştığı Ders</th><th>Tamamlanan</th><th>Ortalama %</th><th>İşlem</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     ÖĞRENCİ 26 DERS DETAY MODALI & BULUT SIFIRLAMA
     ------------------------------------------------------------------------ */
  function openStudentDetail(studentIdx) {
    const stu = teacherReportData.ogrenciler[studentIdx];
    const modal = document.getElementById('bulutDetailModal');
    const titleEl = document.getElementById('bulutDetailTitle');
    const subEl = document.getElementById('bulutDetailSub');
    const bodyEl = document.getElementById('bulutDetailBody');
    if (!stu || !modal || !bodyEl) return;

    const breakdown = extract26LessonBreakdown(stu.ilerleme);
    const byId = {};
    breakdown.rows.forEach(function (r) { byId[r.id] = r; });
    const totalMods = breakdown.rows.length || 26;

    titleEl.textContent = '📋 ' + stu.ad + ' — 26 Ders İlerleme Detayı';
    subEl.textContent = stu.sinif + ' • ID: ' + (stu.ogrenciId || '—') + ' • Son Giriş: ' + (stu.sonGiris || 'Henüz giriş yok');

    const headCards =
      '<div class="bulut-detail-head-cards">' +
        '<div class="bulut-detail-stat"><span>Giriş Sayısı</span><strong>' + stu.girisSayisi + '</strong></div>' +
        '<div class="bulut-detail-stat"><span>Tamamlanan</span><strong>' + stu.tamamlananSayisi + ' / ' + totalMods + ' Ders</strong></div>' +
        '<div class="bulut-detail-stat"><span>Genel Ortalama</span><strong>%' + stu.ortalamaYuzde + '</strong></div>' +
        '<div class="bulut-detail-stat"><span>Son Çalıştığı Ders</span><strong>' + escapeHtml(stu.sonDers || '—') + '</strong></div>' +
      '</div>';

    const unitsHtml = getPortalUnits().map(function (u) {
      const itemsHtml = (u.items || []).map(function (item) {
        const st = byId[item.id] || { yuzde: 0, tamamlandi: false, durum: 'Başlanmadı' };
        const cls = st.tamamlandi ? 'done' : (st.yuzde > 0 ? 'inprog' : '');
        const pillCls = st.tamamlandi ? 'ok' : (st.yuzde > 0 ? 'wait' : 'empty');
        const pillTxt = st.tamamlandi ? '✓ %' + st.yuzde : (st.yuzde > 0 ? '%' + st.yuzde : 'Başlanmadı');
        return '<div class="bulut-detail-lesson-item ' + cls + '">' +
          '<div class="bulut-detail-lesson-top">' +
            '<div>' +
              '<div class="bulut-detail-lesson-name">' + escapeHtml(item.title) + '</div>' +
              '<div class="bulut-detail-lesson-page">' + escapeHtml(item.page || '') + '</div>' +
            '</div>' +
            '<span class="mini-pill ' + pillCls + '">' + pillTxt + '</span>' +
          '</div>' +
          '<div class="bulut-mini-bar"><div class="bulut-mini-fill" style="width:' + st.yuzde + '%;"></div></div>' +
        '</div>';
      }).join('');
      return '<div class="bulut-detail-unit-title">' + escapeHtml((u.icon || '') + ' ' + u.title) + '</div>' +
        '<div class="bulut-detail-lesson-grid">' + itemsHtml + '</div>';
    }).join('');

    bodyEl.innerHTML = headCards + unitsHtml;
    modal.classList.add('open');
  }

  function closeStudentDetail() {
    const modal = document.getElementById('bulutDetailModal');
    if (modal) modal.classList.remove('open');
  }

  async function resetCloudStudent(studentIdx, btnEl) {
    const stu = teacherReportData.ogrenciler[studentIdx];
    if (!stu) return;

    const ok = confirm(
      stu.sinif + ' • ID: ' + stu.ogrenciId + ' • ' + stu.ad + '\n\n' +
      'Bu öğrencinin BULUTTAKİ (Google Sheets) tüm ilerlemesi, ders yüzdeleri ve giriş verisi sıfırlansın mı?\n' +
      'Bu işlem geri alınamaz.'
    );
    if (!ok) return;

    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = '⏳...';
    }

    try {
      const kod = getTeacherKod();
      if (!kod) {
        throw new Error('Öğretmen şifresi bulunamadı. Lütfen öğretmen panelinden tekrar giriş yapın.');
      }
      const res = await bulutPost({
        action: 'resetStudent',
        kod: kod,
        sinif: stu.sinif,
        ogrenciId: stu.ogrenciId
      });
      if (res && res.ok === false) {
        throw new Error(res.hata || res.error || 'Sıfırlama başarısız');
      }

      // Bu öğrenci şu an aynı tarayıcıda aktifse (sinif + ogrenciId eşleşiyorsa) yerel oturumunu da sıfırla
      const act = getActiveProfileSafe();
      const actIdentity = resolveProfileCloudIdentity(act);
      if (act && actIdentity &&
        actIdentity.sinif === stu.sinif &&
        actIdentity.ogrenciId === stu.ogrenciId) {
        const fresh = createEmptyProfile({
          profileId: act.profileId,
          id: act.id,
          ogrenciId: actIdentity.ogrenciId,
          bulutOgrenciId: actIdentity.ogrenciId,
          bulutSinif: actIdentity.sinif,
          ogrenciTuru: 'proje',
          sinif: act.sinif,
          ad: act.ad,
          grup: act.grup,
          grupEtiket: act.grupEtiket
        });
        fresh.bulutAd = act.bulutAd || act.ad;
        fresh.bulutSinif = actIdentity.sinif;
        fresh.ogrenciId = actIdentity.ogrenciId;
        fresh.bulutOgrenciId = actIdentity.ogrenciId;
        if (typeof global.__bulutSetActiveProfile === 'function') {
          global.__bulutSetActiveProfile(fresh);
        }
        if (typeof saveStudentProfile === 'function') saveStudentProfile(fresh);
        if (typeof restoreProfileToLiveWorkspace === 'function') restoreProfileToLiveWorkspace(fresh);
        if (typeof renderAll === 'function') renderAll();
      }

      toast('🔄 ' + stu.ad + ' (' + stu.sinif + ' • ID: ' + stu.ogrenciId + ') öğrencisinin bulut ilerlemesi sıfırlandı.');
      await loadTeacherReport();
    } catch (err) {
      alert('❌ Bulut sıfırlama hatası: ' + (err && err.message ? err.message : 'Bağlantı kurulamadı'));
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = origText || '🔄 Sıfırla';
      }
    }
  }

  /* ------------------------------------------------------------------------
     BAŞLATMA & DIŞA AÇIK API
     ------------------------------------------------------------------------ */
  function init() {
    const cached = loadListCache();
    if (cached && cached.ogrenciler.length) {
      cloudRoster = cached.ogrenciler;
    } else {
      cloudRoster = buildLocalFallbackRoster();
    }
    refreshStudentList();
  }

  global.BulutTakip = {
    BULUT_API_URL: BULUT_API_URL,
    init: init,
    getProjeRoster: getProjeRoster,
    findProjeStudent: findProjeStudent,
    findProjeStudentById: findProjeStudentById,
    refreshStudentList: refreshStudentList,
    loginProjeStudent: loginProjeStudent,
    renderContinueBar: renderContinueBar,
    continueLastLesson: continueLastLesson,
    onItemOpened: onItemOpened,
    onReturnToPortal: onReturnToPortal,
    onManualDoneToggled: onManualDoneToggled,
    onBeforeLogout: onBeforeLogout,
    setTeacherKod: setTeacherKod,
    submitCloudTeacherKod: submitCloudTeacherKod,
    switchTeacherTab: switchTeacherTab,
    loadTeacherReport: loadTeacherReport,
    setCloudClassFilter: setCloudClassFilter,
    setCloudStatusFilter: setCloudStatusFilter,
    setCloudSubTab: setCloudSubTab,
    setCloudSearch: setCloudSearch,
    openStudentDetail: openStudentDetail,
    closeStudentDetail: closeStudentDetail,
    resetCloudStudent: resetCloudStudent,
    compute26LessonSummary: compute26LessonSummary
  };
})(window);
