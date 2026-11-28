/* Study OS Recovery v1 — local snapshots, integrity-checked backup and safe restore.
 * Additive working-master module. Does not change cloud-sync keys, PWA cache metadata, or study schemas.
 */
(function () {
  'use strict';

  var STUDY_KEY = 'pasokhBargStudyOS_v2';
  var EXAM_KEY = 'pasokhBargDigitalV2';
  var DB_NAME = 'StudyOSRecoveryV1';
  var DB_VERSION = 2;
  var SNAPSHOT_STORE = 'snapshots';
  var MAX_SNAPSHOTS = 3;
  var MAX_BEFORE_RESTORE = 2;
  var MAX_BEFORE_CLOUD_APPLY = 2;
  var MAX_BACKUP_BYTES = 80 * 1024 * 1024;
  var LOCAL_SETTING_KEYS = [
    'pasokhBargLiveCorrectMode', 'pasokhBargTheme', 'pasokhBargSidebarCollapsed',
    'pasokhBargAmbientMotion_v1', 'pasokhBargPrismModeV60', 'pasokhBargPrismStrengthV60',
    'pasokhBargPrismSpeedV60', 'pasokhBargPrismPaletteV61', 'pasokhBargPrismHoverV61',
    'pasokhBargPrismLiftV61', 'pasokhBargPrismPaletteV63', 'pasokhBargPrismCustomV63',
    'pasokhBargPrismThicknessV63', 'pasokhBargPrismGlowV63', 'pasokhBargPrismPowerV65'
  ];
  var dbPromise = null;
  var snapshotTimer = null;
  var snapshotBusy = false;
  var snapshotQueued = false;
  var lastSignature = '';
  var modal = null;
  var healthNode = null;
  var snapshotCounter = 0;

  function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function plainObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
  function parseJSON(raw) { try { return JSON.parse(raw); } catch (e) { return null; } }
  function safeText(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function formatDate(value) {
    try { return new Date(value).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return String(value || ''); }
  }
  function fnv1a(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }
  function validateExamDB(db) {
    if (!plainObject(db) || !Array.isArray(db.books)) return { ok: false, reason: 'ساختار بانک آزمون معتبر نیست.' };
    if (db.subjects != null && !Array.isArray(db.subjects)) return { ok: false, reason: 'فهرست درس‌ها معتبر نیست.' };
    if (db.dailyTestLog != null && !Array.isArray(db.dailyTestLog)) return { ok: false, reason: 'تاریخچه تست روزانه معتبر نیست.' };
    for (var bi = 0; bi < db.books.length; bi++) {
      var book = db.books[bi];
      if (!plainObject(book)) return { ok: false, reason: 'یکی از کتاب‌ها ساختار معتبری ندارد.' };
      if (book.chapters != null && !Array.isArray(book.chapters)) return { ok: false, reason: 'فهرست فصل‌های یک کتاب معتبر نیست.' };
      for (var ci = 0; ci < (book.chapters || []).length; ci++) {
        var chapter = book.chapters[ci];
        if (!plainObject(chapter) || (chapter.exams != null && !Array.isArray(chapter.exams))) return { ok: false, reason: 'ساختار فصل یا آزمون معتبر نیست.' };
        for (var ei = 0; ei < (chapter.exams || []).length; ei++) {
          var exam = chapter.exams[ei];
          if (!plainObject(exam) || (exam.questions != null && !Array.isArray(exam.questions))) return { ok: false, reason: 'ساختار سؤال‌های یک آزمون معتبر نیست.' };
        }
      }
    }
    return { ok: true };
  }
  function validateStudyData(data) {
    if (!plainObject(data) || !Array.isArray(data.sessions)) return { ok: false, reason: 'ساختار تاریخچهٔ مطالعه معتبر نیست.' };
    var objectFields = ['tasks', 'plans', 'reviewed', 'settings', 'goals', 'reviewSchedule'];
    for (var i = 0; i < objectFields.length; i++) {
      var key = objectFields[i];
      if (data[key] != null && !plainObject(data[key])) return { ok: false, reason: 'بخش «' + key + '» ساختار معتبری ندارد.' };
    }
    var arrayFields = ['externalTests', 'externalReviewItems', 'calendarEvents', 'recurringClasses'];
    for (var j = 0; j < arrayFields.length; j++) {
      var arrKey = arrayFields[j];
      if (data[arrKey] != null && !Array.isArray(data[arrKey])) return { ok: false, reason: 'فهرست «' + arrKey + '» ساختار معتبری ندارد.' };
    }
    return { ok: true };
  }
  function validateLocalStorageData() {
    var studyRaw = null, examRaw = null;
    try { studyRaw = localStorage.getItem(STUDY_KEY); examRaw = localStorage.getItem(EXAM_KEY); }
    catch (e) { return { ok: false, reason: 'خواندن فضای ذخیرهٔ مرورگر ممکن نیست.' }; }
    var study = studyRaw == null ? null : parseJSON(studyRaw);
    var exam = examRaw == null ? null : parseJSON(examRaw);
    if (studyRaw != null) {
      var sv = validateStudyData(study);
      if (!sv.ok) return { ok: false, reason: 'دادهٔ مطالعه قابل پشتیبان‌گیری نیست: ' + sv.reason };
    }
    if (examRaw != null) {
      var ev = validateExamDB(exam);
      if (!ev.ok) return { ok: false, reason: 'دادهٔ پاسخ‌برگ قابل پشتیبان‌گیری نیست: ' + ev.reason };
    }
    if (studyRaw == null && examRaw == null) return { ok: false, reason: 'هنوز داده‌ای برای پشتیبان‌گیری وجود ندارد.' };
    return { ok: true, studyRaw: studyRaw, examRaw: examRaw, study: study, exam: exam };
  }
  function capturePreferences() {
    var out = {};
    LOCAL_SETTING_KEYS.forEach(function (key) {
      try { var value = localStorage.getItem(key); if (value !== null) out[key] = value; }
      catch (e) {}
    });
    return out;
  }
  function captureSnapshot(reason) {
    var data = validateLocalStorageData();
    if (!data.ok) return data;
    return {
      ok: true,
      reason: reason || 'automatic',
      createdAt: new Date().toISOString(),
      stores: { study: data.studyRaw, exam: data.examRaw },
      localSettings: capturePreferences(),
      counts: countData(data.study, data.exam)
    };
  }
  function countData(study, exam) {
    var sessions = study && Array.isArray(study.sessions) ? study.sessions.length : 0;
    var plans = 0, tasks = 0, questions = 0, tests = 0;
    if (study && plainObject(study.plans)) Object.keys(study.plans).forEach(function (d) { plans += Array.isArray(study.plans[d]) ? study.plans[d].length : 0; });
    if (study && plainObject(study.tasks)) Object.keys(study.tasks).forEach(function (d) { tasks += Array.isArray(study.tasks[d]) ? study.tasks[d].length : 0; });
    if (exam && Array.isArray(exam.books)) exam.books.forEach(function (b) { (b.chapters || []).forEach(function (c) { (c.exams || []).forEach(function (e) { questions += Array.isArray(e.questions) ? e.questions.length : 0; tests++; }); }); });
    return { sessions: sessions, plans: plans, tasks: tasks, tests: tests, questions: questions };
  }
  function openDB() {
    if (dbPromise) return dbPromise;
    if (!('indexedDB' in window)) return Promise.reject(new Error('این مرورگر IndexedDB را در دسترس قرار نداده است.'));
    dbPromise = new Promise(function (resolve, reject) {
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('بازکردن فضای پشتیبان ناموفق بود.')); };
      req.onblocked = function () { reject(new Error('پایگاه پشتیبان در برگهٔ دیگری در حال به‌روزرسانی است.')); };
    });
    return dbPromise;
  }
  function txRequest(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('عملیات IndexedDB ناموفق بود.')); };
    });
  }
  function readAllSnapshots() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(SNAPSHOT_STORE, 'readonly');
        var req = tx.objectStore(SNAPSHOT_STORE).getAll();
        req.onsuccess = function () { resolve((req.result || []).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); })); };
        req.onerror = function () { reject(req.error || new Error('خواندن نسخه‌های محلی ناموفق بود.')); };
      });
    });
  }
  function saveSnapshotRecord(snapshot, keepId) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(SNAPSHOT_STORE, 'readwrite');
        var store = tx.objectStore(SNAPSHOT_STORE);
        var record = {
          id: keepId || ('snap-' + Date.now() + '-' + (++snapshotCounter)),
          createdAt: snapshot.createdAt || new Date().toISOString(),
          reason: snapshot.reason || 'automatic',
          stores: snapshot.stores,
          localSettings: snapshot.localSettings || {},
          counts: snapshot.counts || {},
          signature: snapshot.signature || ''
        };
        store.put(record);
        var allReq = store.getAll();
        allReq.onsuccess = function () {
          var all = (allReq.result || []).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
          var general = all.filter(function (x) { return x.reason !== 'before-restore' && x.reason !== 'before-cloud-apply'; });
          general.slice(MAX_SNAPSHOTS).forEach(function (x) { store.delete(x.id); });
          // Keep separate bounded histories so cloud reconciliation cannot evict every normal recovery point.
          all.filter(function (x) { return x.reason === 'before-restore'; }).slice(MAX_BEFORE_RESTORE).forEach(function (x) { store.delete(x.id); });
          all.filter(function (x) { return x.reason === 'before-cloud-apply'; }).slice(MAX_BEFORE_CLOUD_APPLY).forEach(function (x) { store.delete(x.id); });
        };
        tx.oncomplete = function () { resolve(record); };
        tx.onerror = function () { reject(tx.error || new Error('ذخیرهٔ نسخهٔ خودکار ناموفق بود.')); };
        tx.onabort = function () { reject(tx.error || new Error('ذخیرهٔ نسخهٔ خودکار لغو شد.')); };
      });
    });
  }
  function takeSnapshot(reason) {
    var snap = captureSnapshot(reason);
    if (!snap.ok) return Promise.reject(new Error(snap.reason));
    var signatureSource = JSON.stringify([snap.stores, snap.localSettings]);
    snap.signature = fnv1a(signatureSource) + ':' + signatureSource.length;
    if (snap.signature === lastSignature && reason === 'automatic') return Promise.resolve(null);
    return saveSnapshotRecord(snap).then(function (record) {
      lastSignature = snap.signature;
      updateHealth('ok', 'پشتیبان محلی به‌روز است');
      try { window.dispatchEvent(new CustomEvent('studyos:recovery-snapshot', { detail: { createdAt: record.createdAt, reason: record.reason } })); } catch (e) {}
      return record;
    });
  }
  function scheduleSnapshot(reason) {
    clearTimeout(snapshotTimer);
    snapshotTimer = setTimeout(function () {
      if (snapshotBusy) { snapshotQueued = true; return; }
      snapshotBusy = true;
      takeSnapshot(reason || 'automatic').catch(function (err) {
        updateHealth('warn', 'پشتیبان خودکار در دسترس نیست');
        console.warn('Study OS recovery snapshot:', err);
      }).then(function () {
        snapshotBusy = false;
        if (snapshotQueued) { snapshotQueued = false; scheduleSnapshot('automatic'); }
        refreshStorageEstimate();
      });
    }, 650);
  }
  function updateHealth(mode, label) {
    if (!healthNode) return;
    healthNode.textContent = label;
    healthNode.dataset.state = mode;
    healthNode.title = label;
  }
  function approximateLocalStorageBytes() {
    var bytes = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i) || '';
        var value = localStorage.getItem(key) || '';
        bytes += (key.length + value.length) * 2;
      }
    } catch (e) { return null; }
    return bytes;
  }
  function refreshStorageEstimate() {
    var localBytes = approximateLocalStorageBytes();
    if (localBytes != null && localBytes >= 3800 * 1024) updateHealth('warn', 'فضای localStorage به حدود ۳٫۸ مگابایت رسیده است');
    if (!navigator.storage || typeof navigator.storage.estimate !== 'function') return;
    navigator.storage.estimate().then(function (e) {
      var usage = Number(e.usage) || 0, quota = Number(e.quota) || 0;
      if (!quota || !healthNode) return;
      var percent = Math.min(100, Math.round(usage / quota * 100));
      var label = 'فضای ذخیره‌سازی مرورگر: ' + percent + '٪';
      if (percent >= 90) { updateHealth('warn', label + ' — نزدیک سقف'); }
      else if (healthNode.dataset.state !== 'warn') updateHealth('ok', label);
      healthNode.title = label + ' (' + Math.round(usage / 1048576) + ' از ' + Math.round(quota / 1048576) + ' مگابایت)';
    }).catch(function () {});
  }
  function getDigest(text) {
    if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === 'undefined') return Promise.resolve(null);
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (hash) {
      return Array.prototype.map.call(new Uint8Array(hash), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }).catch(function () { return null; });
  }
  function downloadFile(content, filename, mime) {
    var blob = new Blob([content], { type: mime || 'application/json' });
    var url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = filename; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function exportFullBackup() {
    var current = validateLocalStorageData();
    if (!current.ok) { window.alert(current.reason); return; }
    var localSettings = capturePreferences();
    // Hash the normalized JSON representation used by the importer, not possible whitespace in raw storage.
    var studyText = current.study == null ? '' : JSON.stringify(current.study);
    var examText = current.exam == null ? '' : JSON.stringify(current.exam);
    Promise.all([getDigest(studyText), getDigest(examText)]).then(function (digests) {
      var pack = {
        app: 'PasokhBargStudyOS', version: 80, exportedAt: new Date().toISOString(),
        examDB: current.exam, studyData: current.study,
        theme: localSettings.pasokhBargTheme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light'),
        localSettings: localSettings,
        integrity: {
          algorithm: digests[0] && digests[1] ? 'SHA-256' : 'shape-only',
          studyData: digests[0] && digests[1] ? digests[0] : null,
          examDB: digests[0] && digests[1] ? digests[1] : null
        }
      };
      downloadFile(JSON.stringify(pack, null, 2), 'study-os-full-backup-v80.json', 'application/json');
      updateHealth('ok', 'پشتیبان کامل صادر شد');
    }).catch(function (err) { window.alert('ساخت پشتیبان کامل ناموفق بود: ' + err.message); });
  }
  function normalizeIncomingBackup(parsed) {
    if (!plainObject(parsed)) throw new Error('فایل پشتیبان باید یک شیء JSON باشد.');
    var study = null, exam = null, localSettings = null;
    if (parsed.app === 'PasokhBargStudyOS') {
      study = parsed.studyData == null ? null : parsed.studyData;
      exam = parsed.examDB == null ? null : parsed.examDB;
      localSettings = plainObject(parsed.localSettings) ? parsed.localSettings : null;
    } else if (Array.isArray(parsed.sessions) && plainObject(parsed.tasks)) study = parsed;
    else if (Array.isArray(parsed.books)) exam = parsed;
    else throw new Error('قالب فایل پشتیبان شناخته نشد.');
    if (study != null) { var sv = validateStudyData(study); if (!sv.ok) throw new Error(sv.reason); }
    if (exam != null) { var ev = validateExamDB(exam); if (!ev.ok) throw new Error(ev.reason); }
    if (study == null && exam == null) throw new Error('فایل پشتیبان هیچ دادهٔ قابل بازیابی ندارد.');
    if (localSettings) {
      LOCAL_SETTING_KEYS.forEach(function (key) {
        if (!own(localSettings, key)) return;
        var value = localSettings[key];
        if (value !== null && ['string', 'number', 'boolean'].indexOf(typeof value) < 0) {
          throw new Error('یکی از تنظیمات محلی فایل پشتیبان قالب معتبری ندارد.');
        }
      });
    }
    var normalized = { study: study, exam: exam, localSettings: localSettings, theme: parsed.theme || null, exportedAt: parsed.exportedAt || null, integrityAlgorithm: null };
    if (parsed.integrity) {
      if (!plainObject(parsed.integrity)) throw new Error('بخش بررسی سلامت فایل پشتیبان معتبر نیست.');
      if (parsed.integrity.algorithm === 'shape-only') {
        // Older browsers without SubtleCrypto can still export a structure-validated backup.
        // It is explicitly marked and shown to the user as not cryptographically verified.
        if (parsed.integrity.studyData != null || parsed.integrity.examDB != null) {
          throw new Error('اطلاعات checksum فایل با حالت بررسی ساختاری سازگار نیست.');
        }
        normalized.integrityAlgorithm = 'shape-only';
        return Promise.resolve(normalized);
      }
      if (parsed.integrity.algorithm !== 'SHA-256') throw new Error('روش بررسی سلامت فایل پشتیبان شناخته‌شده نیست.');
      if ((study != null && typeof parsed.integrity.studyData !== 'string') || (exam != null && typeof parsed.integrity.examDB !== 'string')) {
        throw new Error('اطلاعات بررسی سلامت فایل پشتیبان ناقص است.');
      }
      return Promise.all([
        study == null ? Promise.resolve(null) : getDigest(JSON.stringify(study)),
        exam == null ? Promise.resolve(null) : getDigest(JSON.stringify(exam))
      ]).then(function (digests) {
        if (study != null && (!digests[0] || parsed.integrity.studyData !== digests[0])) throw new Error('بررسی سلامت دادهٔ مطالعه ناموفق بود؛ فایل ممکن است تغییر کرده باشد یا مرورگر نتواند آن را بررسی کند.');
        if (exam != null && (!digests[1] || parsed.integrity.examDB !== digests[1])) throw new Error('بررسی سلامت پاسخ‌برگ ناموفق بود؛ فایل ممکن است تغییر کرده باشد یا مرورگر نتواند آن را بررسی کند.');
        normalized.integrityAlgorithm = 'SHA-256';
        return normalized;
      });
    }
    return Promise.resolve(normalized);
  }
  function currentRawState() {
    var keys = [STUDY_KEY, EXAM_KEY].concat(LOCAL_SETTING_KEYS), out = {};
    keys.forEach(function (key) { try { out[key] = localStorage.getItem(key); } catch (e) { out[key] = null; } });
    return out;
  }
  function applyRawState(state) {
    var keys = [STUDY_KEY, EXAM_KEY].concat(LOCAL_SETTING_KEYS);
    // Clear selected keys first: replacing a large database should not temporarily
    // require quota for both the previous and incoming copies at the same time.
    keys.forEach(function (key) { localStorage.removeItem(key); });
    keys.forEach(function (key) {
      var value = own(state, key) ? state[key] : null;
      if (value != null) localStorage.setItem(key, String(value));
    });
  }
  function snapshotFromRaw(raw, reason) {
    var study = raw[STUDY_KEY] == null ? null : parseJSON(raw[STUDY_KEY]);
    var exam = raw[EXAM_KEY] == null ? null : parseJSON(raw[EXAM_KEY]);
    return {
      reason: reason || 'before-restore', createdAt: new Date().toISOString(),
      stores: { study: raw[STUDY_KEY], exam: raw[EXAM_KEY] },
      localSettings: LOCAL_SETTING_KEYS.reduce(function (out, key) { if (raw[key] != null) out[key] = raw[key]; return out; }, {}),
      counts: countData(study, exam)
    };
  }
  function setRecoveryMarker(value) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('meta', 'readwrite'), store = tx.objectStore('meta');
        if (value) store.put({ id: 'restore-in-progress', value: value });
        else store.delete('restore-in-progress');
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error('ثبت وضعیت بازیابی ناموفق بود.')); };
        tx.onabort = function () { reject(tx.error || new Error('ثبت وضعیت بازیابی لغو شد.')); };
      });
    });
  }
  function getRecoveryMarker() {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('meta', 'readonly');
        var req = tx.objectStore('meta').get('restore-in-progress');
        req.onsuccess = function () { resolve(req.result ? req.result.value : null); };
        req.onerror = function () { reject(req.error || new Error('خواندن وضعیت بازیابی ناموفق بود.')); };
      });
    });
  }
  function commitIncoming(incoming, reason) {
    var rawBefore = currentRawState();
    var currentSnapshot = snapshotFromRaw(rawBefore, 'before-restore');
    var marker = { createdAt: new Date().toISOString(), reason: reason || 'restore', snapshotId: null };
    return saveSnapshotRecord(currentSnapshot).then(function (record) {
      marker.snapshotId = record.id;
      return setRecoveryMarker(marker);
    }).then(function () {
      var nextRaw = Object.assign({}, rawBefore);
      if (incoming.study != null) nextRaw[STUDY_KEY] = JSON.stringify(incoming.study);
      if (incoming.exam != null) nextRaw[EXAM_KEY] = JSON.stringify(incoming.exam);
      if (incoming.localSettings) {
        LOCAL_SETTING_KEYS.forEach(function (key) {
          if (own(incoming.localSettings, key)) nextRaw[key] = String(incoming.localSettings[key]);
        });
      }
      if (incoming.theme === 'dark' || incoming.theme === 'light') nextRaw.pasokhBargTheme = incoming.theme;
      try {
        applyRawState(nextRaw);
      } catch (writeError) {
        try { applyRawState(rawBefore); }
        catch (rollbackError) { throw new Error('بازیابی ناموفق شد و بازگردانی خودکار هم کامل نشد؛ نسخهٔ امن در IndexedDB نگه‌داری شده است.'); }
        return setRecoveryMarker(null).catch(function () {}).then(function () {
          throw new Error('فضای ذخیره برای این فایل کافی نیست؛ اطلاعات قبلی بازگردانده شد.');
        });
      }
      return takeSnapshot('after-restore').catch(function () { return null; }).then(function () {
        return setRecoveryMarker(null);
      }).then(function () {
        window.alert(reason === 'snapshot' ? 'نسخهٔ محلی بازیابی شد. صفحه دوباره بارگذاری می‌شود.' : 'بازیابی انجام شد. صفحه دوباره بارگذاری می‌شود.');
        window.location.reload();
      });
    });
  }
  function restoreFromFile(file) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) { window.alert('حجم فایل از حد مجاز ۸۰ مگابایت بیشتر است.'); return; }
    file.text().then(function (text) {
      var parsed;
      try { parsed = JSON.parse(text); } catch (e) { throw new Error('فایل JSON قابل خواندن نیست.'); }
      return normalizeIncomingBackup(parsed);
    }).then(function (incoming) {
      var parts = [];
      if (incoming.study != null) parts.push('تاریخچهٔ مطالعه');
      if (incoming.exam != null) parts.push('پاسخ‌برگ و بانک آزمون');
      var msg = 'این موارد جایگزین داده‌های فعلی می‌شوند: ' + parts.join(' و ') + '.\nپیش از تغییر، نسخهٔ فعلی در پشتیبان محلی ذخیره می‌شود.';
      if (incoming.integrityAlgorithm !== 'SHA-256') {
        msg += '\nتوجه: این فایل checksum رمزنگاری‌شده ندارد؛ فقط ساختار داده‌ها بررسی شده است.';
      }
      msg += '\nادامه می‌دهی؟';
      if (!window.confirm(msg)) return null;
      return commitIncoming(incoming, 'file');
    }).catch(function (err) { window.alert('بازیابی انجام نشد: ' + err.message); })
      .finally(function () { var input = document.getElementById('sRestoreFile'); if (input) input.value = ''; });
  }
  function validateSnapshotRecord(record) {
    if (!plainObject(record) || !plainObject(record.stores)) return { ok: false, reason: 'ساختار نسخهٔ محلی معتبر نیست.' };
    if (record.stores.study != null && typeof record.stores.study !== 'string') return { ok: false, reason: 'دادهٔ مطالعهٔ نسخهٔ محلی قالب معتبری ندارد.' };
    if (record.stores.exam != null && typeof record.stores.exam !== 'string') return { ok: false, reason: 'دادهٔ پاسخ‌برگ نسخهٔ محلی قالب معتبری ندارد.' };
    if (record.localSettings != null && !plainObject(record.localSettings)) return { ok: false, reason: 'تنظیمات محلی نسخه معتبر نیست.' };
    if (record.localSettings) {
      for (var settingKey in record.localSettings) {
        if (!own(record.localSettings, settingKey) || LOCAL_SETTING_KEYS.indexOf(settingKey) < 0) continue;
        var settingValue = record.localSettings[settingKey];
        if (settingValue !== null && ['string', 'number', 'boolean'].indexOf(typeof settingValue) < 0) return { ok: false, reason: 'یکی از تنظیمات محلی نسخه ساختار معتبری ندارد.' };
      }
    }
    var hasStudy = typeof record.stores.study === 'string';
    var hasExam = typeof record.stores.exam === 'string';
    if (!hasStudy && !hasExam) return { ok: false, reason: 'نسخهٔ محلی داده‌ای برای بازیابی ندارد.' };
    var study = hasStudy ? parseJSON(record.stores.study) : null;
    var exam = hasExam ? parseJSON(record.stores.exam) : null;
    if (hasStudy) { var sv = validateStudyData(study); if (!sv.ok) return { ok: false, reason: sv.reason }; }
    if (hasExam) { var ev = validateExamDB(exam); if (!ev.ok) return { ok: false, reason: ev.reason }; }
    if (record.signature) {
      var signatureSource = JSON.stringify([record.stores, record.localSettings || {}]);
      var expected = fnv1a(signatureSource) + ':' + signatureSource.length;
      if (record.signature !== expected) return { ok: false, reason: 'بررسی سلامت نسخهٔ محلی ناموفق بود.' };
    }
    return { ok: true, study: study, exam: exam, localSettings: record.localSettings || {} };
  }
  function restoreSnapshotRecord(record) {
    var checked = validateSnapshotRecord(record);
    if (!checked.ok) { window.alert('نسخهٔ انتخاب‌شده معتبر نیست: ' + checked.reason); return; }
    var incoming = { study: checked.study, exam: checked.exam, localSettings: checked.localSettings };
    if (!window.confirm('اطلاعات فعلی با نسخهٔ محلی ' + formatDate(record.createdAt) + ' جایگزین شود؟ قبل از آن، داده‌های فعلی نیز نگه‌داری می‌شوند.')) return;
    commitIncoming(incoming, 'snapshot').catch(function (err) { window.alert('بازیابی نسخهٔ محلی انجام نشد: ' + err.message); });
  }
  function buildModal() {
    var existing = document.getElementById('sosRecoveryDialogV1');
    if (existing) { modal = existing; return; }
    var dialog = document.createElement('dialog');
    dialog.id = 'sosRecoveryDialogV1';
    dialog.className = 'sos-recovery-dialog-v1';
    dialog.setAttribute('aria-labelledby', 'sosRecoveryTitleV1');
    dialog.innerHTML = '<div class="sos-recovery-head-v1"><div><h2 id="sosRecoveryTitleV1">پشتیبان و بازیابی</h2><p>نسخه‌های خودکار روی همین دستگاه ذخیره می‌شوند.</p></div><button type="button" class="sos-recovery-close-v1" aria-label="بستن">×</button></div><div class="sos-recovery-summary-v1" id="sosRecoverySummaryV1">در حال بررسی فضای ذخیره‌سازی…</div><div class="sos-recovery-actions-v1"><button type="button" class="primary" id="sosRecoveryExportV1">ساخت پشتیبان کامل</button><button type="button" class="secondary" id="sosRecoveryImportV1">بازیابی از فایل JSON</button><button type="button" class="secondary" id="sosRecoveryPersistV1">درخواست نگه‌داری پایدار داده‌ها</button></div><h3>نسخه‌های خودکار همین دستگاه</h3><div id="sosRecoveryListV1" class="sos-recovery-list-v1"><p class="sos-recovery-empty-v1">در حال خواندن نسخه‌ها…</p></div><p class="sos-recovery-foot-v1">این نسخه‌ها فقط روی همین مرورگر ذخیره می‌شوند و جایگزین پشتیبان دانلودشده یا همگام‌سازی ابری نیستند.</p>';
    document.body.appendChild(dialog);
    modal = dialog;
    dialog.querySelector('.sos-recovery-close-v1').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (ev) { if (ev.target === dialog) dialog.close(); });
    dialog.querySelector('#sosRecoveryExportV1').addEventListener('click', exportFullBackup);
    dialog.querySelector('#sosRecoveryImportV1').addEventListener('click', function () { dialog.close(); var input = document.getElementById('sRestoreFile'); if (input) input.click(); });
    dialog.querySelector('#sosRecoveryPersistV1').addEventListener('click', requestPersistentStorage);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && dialog.open) dialog.close(); });
    addModalStyles();
  }
  function addModalStyles() {
    if (document.getElementById('sosRecoveryStylesV1')) return;
    var style = document.createElement('style'); style.id = 'sosRecoveryStylesV1';
    style.textContent = '.sos-recovery-dialog-v1{width:min(560px,calc(100vw - 28px));max-width:calc(100vw - 28px);max-height:min(82vh,760px);overflow:auto;overscroll-behavior:contain;padding:20px;border:1px solid var(--shell-line,#dfe4ef);border-radius:22px;background:var(--shell-card,#fff);color:var(--shell-ink,#253047);box-shadow:0 26px 90px #08142a50;direction:rtl}.sos-recovery-dialog-v1::backdrop{background:#07132688;backdrop-filter:blur(5px)}.sos-recovery-head-v1{display:flex;justify-content:space-between;align-items:flex-start;gap:15px}.sos-recovery-head-v1 h2{font-size:1.12rem;margin:0}.sos-recovery-head-v1 p,.sos-recovery-foot-v1{font-size:.78rem;color:var(--shell-muted,#7b8498);margin:5px 0 0}.sos-recovery-close-v1{width:44px;height:44px;border:0;border-radius:13px;background:var(--shell-bg,#f1f3f8);color:inherit;font-size:1.35rem}.sos-recovery-summary-v1{margin:14px 0;padding:11px 13px;border:1px solid var(--shell-line,#dfe4ef);border-radius:13px;font-size:.82rem}.sos-recovery-actions-v1{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 18px}.sos-recovery-dialog-v1 button{min-height:44px;padding:9px 13px;border-radius:11px;border:1px solid var(--shell-line,#dfe4ef);font:inherit;cursor:pointer}.sos-recovery-dialog-v1 button.primary{background:var(--shell-accent,#6374d8);color:#fff;border-color:transparent}.sos-recovery-dialog-v1 button.secondary{background:var(--shell-bg,#f3f5f9);color:inherit}.sos-recovery-dialog-v1 h3{font-size:.9rem;margin:16px 0 9px}.sos-recovery-list-v1{display:grid;gap:8px;max-height:34vh;overflow:auto}.sos-recovery-item-v1{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--shell-line,#dfe4ef);border-radius:13px}.sos-recovery-item-v1 strong{display:block;font-size:.82rem}.sos-recovery-item-v1 small{display:block;color:var(--shell-muted,#7b8498);font-size:.7rem;margin-top:3px}.sos-recovery-item-v1 button{flex:0 0 auto;background:var(--shell-accent-soft,#eeedff);color:var(--shell-accent,#6374d8);border:0}.sos-recovery-empty-v1{color:var(--shell-muted,#7b8498);font-size:.8rem;padding:12px;border:1px dashed var(--shell-line,#dfe4ef);border-radius:13px}.sos-recovery-health-v1{font-size:.68rem;color:var(--shell-muted,#778197);margin-inline-start:8px;white-space:nowrap}.sos-recovery-health-v1[data-state=warn]{color:#bd7b25}.sos-recovery-health-v1[data-state=ok]{color:#278b68}@media(max-width:560px){.sos-recovery-dialog-v1{padding:15px;border-radius:18px}.sos-recovery-actions-v1{display:grid;grid-template-columns:1fr}.sos-recovery-item-v1{align-items:flex-start}.sos-recovery-item-v1 button{min-width:84px}}#sosRecoveryDialogV1[open]{animation:sosRecoveryIn .18s ease-out}@keyframes sosRecoveryIn{from{opacity:0;transform:translateY(8px) scale(.99)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){#sosRecoveryDialogV1[open]{animation:none}}';
    document.head.appendChild(style);
  }
  function updateSnapshotList() {
    if (!modal) return Promise.resolve();
    var list = modal.querySelector('#sosRecoveryListV1');
    return readAllSnapshots().then(function (items) {
      if (!items.length) { list.innerHTML = '<p class="sos-recovery-empty-v1">هنوز نسخهٔ خودکاری ساخته نشده است. پس از ذخیرهٔ داده‌ها، نخستین نسخه به‌طور خودکار ثبت می‌شود.</p>'; return; }
      list.textContent = '';
      items.forEach(function (record) {
        var row = document.createElement('div'); row.className = 'sos-recovery-item-v1';
        var copy = document.createElement('div');
        var strong = document.createElement('strong'); strong.textContent = record.reason === 'before-restore' ? 'پیش از بازیابی' : record.reason === 'before-cloud-apply' ? 'پیش از همگام‌سازی ابری' : record.reason === 'after-restore' ? 'پس از بازیابی' : 'نسخهٔ خودکار';
        var small = document.createElement('small');
        var c = record.counts || {};
        small.textContent = formatDate(record.createdAt) + ' · ' + (c.sessions || 0) + ' جلسه · ' + (c.tests || 0) + ' آزمون · ' + (c.questions || 0) + ' سؤال';
        copy.appendChild(strong); copy.appendChild(small);
        var button = document.createElement('button'); button.type = 'button'; button.textContent = 'بازیابی';
        var canRestore = validateSnapshotRecord(record).ok;
        button.disabled = !canRestore;
        if (!canRestore) button.textContent = 'غیرقابل بازیابی';
        button.addEventListener('click', function () { if (canRestore) restoreSnapshotRecord(record); });
        row.appendChild(copy); row.appendChild(button); list.appendChild(row);
      });
    }).catch(function (err) {
      list.innerHTML = '<p class="sos-recovery-empty-v1">نسخه‌های محلی در دسترس نیستند: ' + safeText(err.message) + '</p>';
    });
  }
  function openRecoveryDialog() {
    buildModal();
    if (!modal.open) modal.showModal();
    var summary = modal.querySelector('#sosRecoverySummaryV1');
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (e) {
        var usage = Number(e.usage) || 0, quota = Number(e.quota) || 0;
        summary.textContent = quota ? 'مصرف فضای ذخیره‌سازی این مرورگر: ' + Math.round(usage / 1048576) + ' از ' + Math.round(quota / 1048576) + ' مگابایت (' + Math.round(usage / quota * 100) + '٪).' : 'برآورد فضای ذخیره‌سازی در این مرورگر ارائه نشده است.';
      }).catch(function () { summary.textContent = 'برآورد فضای ذخیره‌سازی در این مرورگر در دسترس نیست.'; });
    } else summary.textContent = 'برآورد فضای ذخیره‌سازی در این مرورگر پشتیبانی نمی‌شود.';
    updateSnapshotList();
  }
  function requestPersistentStorage() {
    if (!navigator.storage || typeof navigator.storage.persist !== 'function') { window.alert('این مرورگر درخواست نگه‌داری پایدار داده‌ها را پشتیبانی نمی‌کند.'); return; }
    navigator.storage.persist().then(function (granted) {
      window.alert(granted ? 'مرورگر نگه‌داری پایدار فضای داده را پذیرفت.' : 'مرورگر درخواست را نپذیرفت؛ دانلود دوره‌ای فایل پشتیبان همچنان ضروری است.');
      refreshStorageEstimate();
    }).catch(function () { window.alert('درخواست نگه‌داری پایدار انجام نشد.'); });
  }
  function migrateLegacyCloudBackup() {
    var legacyKey = 'studyOSLocalBackupBeforeCloudV89';
    var raw;
    try { raw = localStorage.getItem(legacyKey); } catch (e) { return Promise.resolve(false); }
    if (!raw) return Promise.resolve(false);
    var parsed = parseJSON(raw);
    if (!plainObject(parsed)) return Promise.resolve(false);
    var studyRaw = typeof parsed[STUDY_KEY] === 'string' ? parsed[STUDY_KEY] : null;
    var examRaw = typeof parsed[EXAM_KEY] === 'string' ? parsed[EXAM_KEY] : null;
    var study = studyRaw == null ? null : parseJSON(studyRaw);
    var exam = examRaw == null ? null : parseJSON(examRaw);
    if (studyRaw != null && !validateStudyData(study).ok) return Promise.resolve(false);
    if (examRaw != null && !validateExamDB(exam).ok) return Promise.resolve(false);
    if (studyRaw == null && examRaw == null) return Promise.resolve(false);
    var snap = {
      reason: 'before-cloud-apply', createdAt: new Date().toISOString(),
      stores: { study: studyRaw, exam: examRaw },
      localSettings: capturePreferences(), counts: countData(study, exam)
    };
    return saveSnapshotRecord(snap).then(function () {
      // Delete the duplicate localStorage copy only after IndexedDB confirms the snapshot commit.
      localStorage.removeItem(legacyKey);
      return true;
    }).catch(function () { return false; });
  }
  function installHooks() {
    try {
      var originalSet = Storage.prototype.setItem;
      var originalRemove = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (key, value) {
        var result = originalSet.call(this, key, value);
        if (this === localStorage && (key === STUDY_KEY || key === EXAM_KEY)) scheduleSnapshot('automatic');
        return result;
      };
      Storage.prototype.removeItem = function (key) {
        var result = originalRemove.call(this, key);
        if (this === localStorage && (key === STUDY_KEY || key === EXAM_KEY)) scheduleSnapshot('automatic');
        return result;
      };
      window.addEventListener('storage', function (event) {
        if (event.storageArea === localStorage && (event.key === STUDY_KEY || event.key === EXAM_KEY)) scheduleSnapshot('automatic');
      });
    } catch (e) { console.warn('Study OS recovery hooks are unavailable:', e); }
    function flushSnapshot() {
      clearTimeout(snapshotTimer);
      if (snapshotBusy) { snapshotQueued = true; return; }
      snapshotBusy = true;
      takeSnapshot('automatic').catch(function (err) {
        updateHealth('warn', 'پشتیبان خودکار در دسترس نیست');
        console.warn('Study OS recovery snapshot:', err);
      }).then(function () {
        snapshotBusy = false;
        if (snapshotQueued) { snapshotQueued = false; scheduleSnapshot('automatic'); }
        refreshStorageEstimate();
      });
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushSnapshot(); });
    window.addEventListener('pagehide', flushSnapshot);
  }
  function init() {
    var status = document.getElementById('osSaveStatus');
    if (status && status.parentElement) {
      healthNode = document.createElement('span'); healthNode.className = 'sos-recovery-health-v1'; healthNode.id = 'sosRecoveryHealthV1'; healthNode.setAttribute('role', 'status'); healthNode.setAttribute('aria-live', 'polite'); healthNode.textContent = 'پشتیبان محلی در حال راه‌اندازی';
      status.insertAdjacentElement('afterend', healthNode);
    }
    var exportButton = document.getElementById('sExport');
    var restoreButton = document.getElementById('sRestore');
    var fileInput = document.getElementById('sRestoreFile');
    if (exportButton) exportButton.onclick = exportFullBackup;
    var exportAllButton = document.getElementById('exportAll');
    if (exportAllButton) exportAllButton.onclick = exportFullBackup;
    // Report tabs create their JSON backup action dynamically and call the global helper.
    try { window.fullBackup = exportFullBackup; } catch (e) {}
    if (restoreButton) restoreButton.onclick = openRecoveryDialog;
    var legacyImport = document.getElementById('importBtn');
    if (legacyImport) legacyImport.onclick = openRecoveryDialog;
    if (fileInput) fileInput.onchange = function (ev) { var file = ev.target.files && ev.target.files[0]; if (file) restoreFromFile(file); };
    buildModal();
    installHooks();
    openDB().then(function () {
      return migrateLegacyCloudBackup().then(function () { return getRecoveryMarker(); }).then(function (marker) {
        if (marker) {
          updateHealth('warn', 'بازیابی قبلی کامل نشده؛ نسخهٔ امن موجود است');
          openRecoveryDialog();
          var summary = modal && modal.querySelector('#sosRecoverySummaryV1');
          if (summary) summary.textContent = 'یک بازیابی قبلی کامل نشده است. نسخهٔ قبل از بازیابی در فهرست زیر نگه‌داری شده؛ پیش از ادامه، آن را بررسی یا بازیابی کن.';
          return;
        }
        updateHealth('busy', 'در حال ساخت نخستین نسخهٔ پشتیبان…');
        scheduleSnapshot('automatic');
        refreshStorageEstimate();
      });
    }).catch(function (err) {
      updateHealth('warn', 'پشتیبان خودکار در دسترس نیست');
      console.warn('Study OS recovery store:', err);
    });
  }
  window.StudyOSRecoveryV1 = {
    version: 1,
    takeSnapshot: function (reason) { return takeSnapshot(reason || 'manual'); },
    listSnapshots: readAllSnapshots,
    exportBackup: exportFullBackup,
    restoreFile: restoreFromFile,
    open: openRecoveryDialog,
    validateStudyData: validateStudyData,
    validateExamDB: validateExamDB,
    validateSnapshotRecord: validateSnapshotRecord,
    normalizeBackup: normalizeIncomingBackup,
    countData: countData
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
