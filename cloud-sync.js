/* Study OS cloud sync v105 — cache recovery and account/device controls — production: educational data sync only; device-local preferences retained locally. */
(function () {
  'use strict';
  // Production compatibility: retain the existing v79 config/session/meta keys so current accounts stay signed in.
  var CONFIG_KEY = 'studyOSCloudConfigV79';
  var SESSION_KEY = 'studyOSCloudSessionV79';
  var META_KEY = 'studyOSCloudMetaV79';
  // Public publishable browser key only; RLS protects each user's private row. Never put service_role/secret keys here.
  var DEFAULT_CONFIG = {
    url: 'https://mekwowszoevgyrsguhxo.supabase.co',
    key: 'sb_publishable_GbzAB9CnD-zeVG3rF3RYHg__6-f9Plu'
  };
  // Only the two educational stores are shared. Previous v79 session/config keys remain compatible.
  // Legacy preference keys in old remote snapshots are filtered and removed on the next successful sync.
  var DATA_KEYS = ['pasokhBargDigitalV2', 'pasokhBargStudyOS_v2'];
  var STUDY_DATA_KEY = 'pasokhBargStudyOS_v2';
  // These fields describe this device's view/preferences, not the learner's shared academic record.
  var DEVICE_LOCAL_STUDY_SETTINGS = [
    'selectedDate', 'focusRangeV68', 'focusFromV68', 'focusToV68',
    'plannerSubject', 'taskSubject', 'selectedGoal', 'sessionKind', 'alarmEnabled'
  ];
  var DEVICE_LOCAL_GOAL_SETTINGS = ['focusGoalModeV68'];
  var state = { session: null, syncing: false, dirty: false, applying: false, panelOpen: false, installPrompt: null, poll: null, pollCount: 0, localRevision: 0, lastLocalChangeAt: 0, queuedRemote: null, realtime: null, realtimeReady: false, realtimeTopic: null, joinRef: null, heartbeat: null, reconnectTimer: null, reconnectAttempt: 0, stopRealtime: false, syncRetryTimer: null, syncRetryAttempt: 0, startupRetryTimer: null, startupRetryAttempt: 0, deviceHeartbeatTimer: null, adminRefreshTimer: null, adminRefreshDebounceTimer: null, approvalCheckTimer: null, profile: null, deviceKey: null, currentDeviceId: null, deviceAccessRevoked: false, adminUsers: [], adminDevices: [], adminTab: 'accounts', emailVerificationPending: false };

  function byId(id) { return document.getElementById(id); }
  function readJSON(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (e) { return fallback; } }
  function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function getConfig() { var saved = readJSON(CONFIG_KEY, null); return saved && saved.url && saved.key ? saved : DEFAULT_CONFIG; }
  function getSession() { return readJSON(SESSION_KEY, null); }
  function getMeta() { return readJSON(META_KEY, { lastRemoteUpdatedAt: null, initialized: false, dirty: false, basePayload: null, lastLocalChangeAt: 0 }); }
  function setMeta(patch) {
    var m = getMeta(); Object.keys(patch).forEach(function (k) { m[k] = patch[k]; });
    try { writeJSON(META_KEY, m); state.metaPersistFailed = false; return true; }
    catch (e) {
      // Never let a sync-bookkeeping quota failure bubble through the app's data write.
      // The educational record has already been written locally; mark sync as needing attention.
      state.metaPersistFailed = true; state.dirty = true;
      try { note('دادهٔ این دستگاه ذخیره شد، اما فضای کافی برای ثبت وضعیت همگام‌سازی نیست. یک پشتیبان کامل دانلود کن.', true); } catch (_) {}
      return false;
    }
  }
  function safeParse(raw, fallback) {
    try { return raw == null ? fallback : JSON.parse(raw); } catch (e) { return fallback; }
  }
  function cloneJSON(value) {
    if (value == null || typeof value !== 'object') return value;
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return value; }
  }
  function stripDeviceLocalStudyFields(value) {
    var data = cloneJSON(value);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
    if (data.settings && typeof data.settings === 'object') {
      DEVICE_LOCAL_STUDY_SETTINGS.forEach(function (key) { delete data.settings[key]; });
    }
    if (data.goals && typeof data.goals === 'object') {
      DEVICE_LOCAL_GOAL_SETTINGS.forEach(function (key) { delete data.goals[key]; });
    }
    return data;
  }
  function preserveDeviceLocalStudyFields(incomingRaw, currentRaw) {
    var incoming = safeParse(incomingRaw, {}), current = safeParse(currentRaw, {});
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) incoming = {};
    if (!current || typeof current !== 'object' || Array.isArray(current)) current = {};
    incoming = cloneJSON(incoming);
    incoming.settings = incoming.settings && typeof incoming.settings === 'object' ? incoming.settings : {};
    var currentSettings = current.settings && typeof current.settings === 'object' ? current.settings : {};
    DEVICE_LOCAL_STUDY_SETTINGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(currentSettings, key)) incoming.settings[key] = cloneJSON(currentSettings[key]);
      else delete incoming.settings[key];
    });
    incoming.goals = incoming.goals && typeof incoming.goals === 'object' ? incoming.goals : {};
    var currentGoals = current.goals && typeof current.goals === 'object' ? current.goals : {};
    DEVICE_LOCAL_GOAL_SETTINGS.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(currentGoals, key)) incoming.goals[key] = cloneJSON(currentGoals[key]);
      else delete incoming.goals[key];
    });
    return JSON.stringify(incoming);
  }
  function normalizeSyncPayload(payload) {
    var out = {};
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return out;
    DATA_KEYS.forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(payload, key)) return;
      if (key === STUDY_DATA_KEY) {
        var parsed = safeParse(payload[key], null);
        out[key] = parsed && typeof parsed === 'object' ? JSON.stringify(stripDeviceLocalStudyFields(parsed)) : String(payload[key]);
      } else {
        out[key] = String(payload[key]);
      }
    });
    return out;
  }
  function snapshot() {
    var obj = {};
    DATA_KEYS.forEach(function (key) {
      var value = localStorage.getItem(key);
      if (value === null) return;
      if (key === STUDY_DATA_KEY) {
        var parsed = safeParse(value, null);
        obj[key] = parsed && typeof parsed === 'object' ? JSON.stringify(stripDeviceLocalStudyFields(parsed)) : value;
      } else obj[key] = value;
    });
    return obj;
  }
  function hasMeaningfulLocalData() {
    var exam = readJSON('pasokhBargDigitalV2', {});
    if ((exam.books && exam.books.length) || (exam.dailyTestLog && exam.dailyTestLog.length)) return true;
    var study = readJSON('pasokhBargStudyOS_v2', {});
    if ((study.sessions && study.sessions.length) || (study.reviewed && Object.keys(study.reviewed).length) || (study.goals && Object.keys(study.goals).length)) return true;
    var collections = [study.plans, study.tasks, study.reviewSchedule];
    for (var i = 0; i < collections.length; i++) {
      var c = collections[i];
      if (c && Object.keys(c).some(function (d) { return Array.isArray(c[d]) ? c[d].length > 0 : !!c[d]; })) return true;
    }
    return false;
  }
  function hasMeaningfulSnapshot(obj) {
    if (!obj || !Object.keys(obj).length) return false;
    try {
      var exam = JSON.parse(obj.pasokhBargDigitalV2 || '{}');
      if ((exam.books && exam.books.length) || (exam.dailyTestLog && exam.dailyTestLog.length)) return true;
      var study = JSON.parse(obj.pasokhBargStudyOS_v2 || '{}');
      if ((study.sessions && study.sessions.length) || (study.reviewed && Object.keys(study.reviewed).length) || (study.goals && Object.keys(study.goals).length)) return true;
      var cs = [study.plans, study.tasks, study.reviewSchedule];
      for (var i = 0; i < cs.length; i++) if (cs[i] && Object.keys(cs[i]).some(function (d) { return Array.isArray(cs[i][d]) ? cs[i][d].length > 0 : !!cs[i][d]; })) return true;
    } catch (e) { return true; }
    return false;
  }
  function cleanUrl(url) { return String(url || '').trim().replace(/\/+$/, ''); }
  function validConfig(c) { return c && /^https:\/\/[a-zA-Z0-9.-]+$/.test(cleanUrl(c.url)) && c.key && c.key.length > 20; }
  function setStatus(text, mode) {
    var t = byId('sosCloudStatusText'), dot = byId('sosCloudDot');
    if (t) t.textContent = text;
    if (dot) dot.className = 'sos-cloud-dot ' + (mode || 'idle');
    var p = byId('sosCloudPill');
    if (p) p.setAttribute('aria-label', 'وضع همگام‌سازی: ' + text);
  }
  function showPanel(open) {
    state.panelOpen = open;
    var panel = byId('sosCloudPanel');
    if (panel) panel.hidden = !open;
    var workspace = byId('sosCloudWorkspace');
    if (!open && workspace) workspace.hidden = true;
    var btn = byId('sosCloudPill');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && state.profile && state.profile.role === 'admin') { refreshAdminAccounts(); if (!state.adminRefreshTimer) state.adminRefreshTimer = setInterval(refreshAdminAccounts, 15000); }
    else if (!open && state.adminRefreshTimer) { clearInterval(state.adminRefreshTimer); state.adminRefreshTimer = null; }
    if (open && state.profile && state.profile.approved) refreshMyDevices();
  }
  function ensureCloudWorkspace() {
    var workspace = byId('sosCloudWorkspace');
    if (!workspace) {
      workspace = document.createElement('section');
      workspace.id = 'sosCloudWorkspace';
      workspace.hidden = true;
      workspace.setAttribute('role', 'dialog');
      workspace.setAttribute('aria-modal', 'true');
      workspace.setAttribute('aria-label', 'فضای ابری Study OS');
      workspace.innerHTML = '<div class="sos-cloud-workspace-shell"><div id="sosCloudWorkspaceMount"></div></div>';
      document.body.appendChild(workspace);
      workspace.addEventListener('click', function (event) {
        if (event.target === workspace) showPanel(false);
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && workspace && !workspace.hidden) showPanel(false);
      });
    }
    var panel = byId('sosCloudPanel');
    var mount = byId('sosCloudWorkspaceMount');
    if (panel && mount && panel.parentElement !== mount) mount.appendChild(panel);
    return workspace;
  }
  function note(msg, isError) {
    var el = byId('sosCloudNote');
    if (el) { el.textContent = msg; el.className = 'sos-cloud-note' + (isError ? ' error' : ''); }
  }
  function setBusy(busy) {
    ['sosCloudSignup','sosCloudLogin','sosCloudResendVerification','sosCloudSyncNow','sosCloudSaveConfig'].forEach(function (id) {
      var el = byId(id); if (el) el.disabled = !!busy;
    });
  }
  function authHeaders(token) {
    var c = getConfig();
    return { 'apikey': c.key, 'Authorization': 'Bearer ' + (token || c.key), 'Content-Type': 'application/json' };
  }
  function parseResponse(res) {
    return res.text().then(function (txt) {
      var body = {}; try { body = txt ? JSON.parse(txt) : {}; } catch (e) { body = { message: txt }; }
      if (!res.ok) {
        var msg = body.msg || body.message || body.error_description || body.error || ('HTTP ' + res.status);
        var err = new Error(msg);
        err.status = res.status;
        err.code = body.code || body.error_code || '';
        var retryAfter = Number(res.headers && res.headers.get ? res.headers.get('Retry-After') : 0);
        if (retryAfter > 0) err.retryAfter = retryAfter;
        throw err;
      }
      return body;
    });
  }
  function requireFreshLogin(error) {
    var current = getSession();
    if (!current) return;
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    state.session = null; state.profile = null; state.currentDeviceId = null;
    state.deviceAccessRevoked = false; state.queuedRemote = null;
    stopRealtime(); stopDeviceHeartbeat(); clearStartupRetry();
    if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null;
    if (state.poll) clearInterval(state.poll); state.poll = null;
    if (state.approvalCheckTimer) clearInterval(state.approvalCheckTimer); state.approvalCheckTimer = null;
    state.dirty = true; setMeta({ dirty: true });
    refreshAccountUI();
    setStatus('ورود دوباره لازم است', 'warn');
    note('نشست ابری دیگر معتبر نیست. اطلاعات آموزشی این دستگاه پاک نشده‌اند؛ برای ادامهٔ همگام‌سازی با همان حساب دوباره وارد شو.' + (error && error.message ? ' (' + error.message + ')' : ''), true);
  }
  function api(path, options, retry) {
    var c = getConfig(), s = getSession();
    if (!validConfig(c)) return Promise.reject(new Error('نشانی پروژه و کلید عمومی را کامل وارد کن.'));
    options = options || {};
    var headers = options.headers || {};
    headers.apikey = c.key;
    headers.Authorization = 'Bearer ' + (s && s.access_token ? s.access_token : c.key);
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    options.headers = headers;
    return fetch(c.url + path, options).then(function (res) {
      if (res.status === 401 && retry !== false && s) {
        if (!s.refresh_token) { requireFreshLogin(new Error('نشست منقضی شده است.')); return parseResponse(res); }
        return refreshSession().then(function () { return api(path, options, false); }).catch(function (error) {
          if (error.status === 400 || error.status === 401 || /invalid.*refresh|refresh.*(not found|expired|used)/i.test(error.message || '')) requireFreshLogin(error);
          throw error;
        });
      }
      return parseResponse(res);
    });
  }
  function refreshSession() {
    // Supabase rotates refresh tokens. Serialize concurrent 401 recoveries so two
    // simultaneous RPCs cannot race with the same one-time refresh token.
    if (state.refreshPromise) return state.refreshPromise;
    var c = getConfig(), s = getSession();
    if (!s || !s.refresh_token) return Promise.reject(new Error('نشست منقضی شده؛ دوباره وارد شو.'));
    var request = fetch(c.url + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(parseResponse).then(function (data) { storeSession(data); return data; });
    state.refreshPromise = request.then(function (data) {
      state.refreshPromise = null;
      return data;
    }, function (error) {
      state.refreshPromise = null;
      // Another open tab may have rotated the one-time refresh token first.
      // Adopt its newer session instead of treating a valid account as signed out.
      var latest = getSession();
      if (latest && latest.access_token && latest.refresh_token &&
          latest.refresh_token !== s.refresh_token) {
        state.session = latest;
        return latest;
      }
      if (error.status === 400 || /invalid.*refresh|refresh.*(not found|expired|used)/i.test(error.message || '')) requireFreshLogin(error);
      throw error;
    });
    return state.refreshPromise;
  }
  function storeSession(data) {
    if (!data || !data.access_token) throw new Error('ورود کامل نشد؛ پاسخ سرویس نشست معتبر نداشت.');
    var s = {
      access_token: data.access_token, refresh_token: data.refresh_token,
      token_type: data.token_type || 'bearer', expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      user: data.user || (getSession() || {}).user || null
    };
    writeJSON(SESSION_KEY, s); state.session = s;
    if (state.realtime && state.realtime.readyState === 1 && state.realtimeTopic) {
      try { state.realtime.send(JSON.stringify({ topic: state.realtimeTopic, event: 'access_token', payload: { access_token: s.access_token }, ref: String(Date.now()), join_ref: state.joinRef || null })); } catch (e) {}
    }
    return s;
  }
  function signup() {
    var c = getConfig(), email = (byId('sosCloudEmail').value || '').trim(), password = byId('sosCloudPassword').value;
    if (!email || !password || password.length < 8) return Promise.reject(new Error('ایمیل را وارد کن و برای گذرواژه حداقل ۸ نویسه در نظر بگیر.'));
    return fetch(c.url + '/auth/v1/signup', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, password: password }) })
      .then(parseResponse).then(function (data) {
        byId('sosCloudPassword').value = '';
        if (data.access_token) { storeSession(data); return startSync(false).then(function () { state.emailVerificationPending = false; note('درخواست ساخت حساب ثبت شد. پس از تأیید مدیر اصلی، اتصال دستگاه و همگام‌سازی خودکار آغاز می‌شود.'); }); }
        state.emailVerificationPending = true;
        refreshAccountUI();
        note('درخواست ساخت حساب ثبت شد. ابتدا ایمیل را تأیید کن؛ سپس مدیر اصلی می‌تواند درخواست عضویت را بررسی کند.');
        return null;
      });
  }
  function resendVerification() {
    var c = getConfig(), email = (byId('sosCloudEmail').value || '').trim();
    if (!email) return Promise.reject(new Error('ابتدا ایمیل حساب را وارد کن.'));
    return fetch(c.url + '/auth/v1/resend', {
      method: 'POST',
      headers: { apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'signup', email: email })
    }).then(parseResponse).then(function () {
      note('درخواست ارسال دوبارهٔ ایمیل تأیید ثبت شد. صندوق ورودی و پوشهٔ هرزنامه را بررسی کن.');
      return true;
    });
  }
  function login() {
    var c = getConfig(), email = (byId('sosCloudEmail').value || '').trim(), password = byId('sosCloudPassword').value;
    if (!email || !password) return Promise.reject(new Error('ایمیل و گذرواژه را وارد کن.'));
    return fetch(c.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, password: password }) })
      .then(parseResponse).then(function (data) { state.emailVerificationPending = false; byId('sosCloudPassword').value = ''; storeSession(data); return startSync(true); });
  }
  function currentUserId() { var s = getSession(); return s && s.user && s.user.id; }
  function edgeRequest(action, extra) {
    var payload = Object.assign({ action: action }, extra || {});
    return api('/functions/v1/study-admin', { method: 'POST', body: JSON.stringify(payload) });
  }
  function loadAccountStatus() {
    return edgeRequest('account_status').then(function (data) { return data.profile || null; }).catch(function (edgeError) {
      // A deployment may still be on the previous Edge Function; fall back to the self-read RLS profile.
      var uid = currentUserId();
      if (!uid) throw edgeError;
      return api('/rest/v1/study_os_user_profiles?select=user_id,email,role,approved,approval_status,access_suspended,suspended_at&user_id=eq.' + encodeURIComponent(uid) + '&limit=1', { method: 'GET' })
        .then(function (rows) { if (!rows || !rows.length) throw edgeError; return rows[0]; });
    });
  }
  function getDeviceKey() {
    if (state.deviceKey) return state.deviceKey;
    try {
      var key = localStorage.getItem('studyOSDeviceKeyV1');
      if (!key) {
        key = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'sos-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-' + Math.random().toString(36).slice(2);
        localStorage.setItem('studyOSDeviceKeyV1', key);
      }
      state.deviceKey = key;
      return key;
    } catch (e) { throw new Error('شناسهٔ امن دستگاه ذخیره نشد؛ فضای ذخیره‌سازی مرورگر را بررسی کن.'); }
  }
  function getDeviceInfo() {
    var kind = 'unknown';
    try { if (window.StudyOSDeviceProfileV85 && window.StudyOSDeviceProfileV85.getDevice) kind = window.StudyOSDeviceProfileV85.getDevice(); } catch (e) {}
    if (!['desktop','tablet','phone'].includes(kind)) {
      var ua = navigator.userAgent || '';
      kind = /ipad|tablet/i.test(ua) ? 'tablet' : (/mobile|iphone|android/i.test(ua) ? 'phone' : 'desktop');
    }
    return { type: kind, label: kind === 'tablet' ? 'تبلت' : kind === 'phone' ? 'موبایل' : kind === 'desktop' ? 'کامپیوتر' : 'دستگاه' };
  }
  function registerCurrentDevice() {
    var info = getDeviceInfo();
    return api('/rest/v1/rpc/study_os_register_device', {
      method: 'POST',
      body: JSON.stringify({ p_device_key: getDeviceKey(), p_device_label: info.label, p_device_type: info.type })
    }).then(function (result) {
      var row = Array.isArray(result) ? result[0] : result;
      if (!row || row.allowed !== true) {
        var code = row && row.error_code || 'device_limit';
        if (code === 'approval_required') throw new Error('در انتظار تأیید حساب');
        var registrationError = new Error(code === 'device_revoked' ? 'دسترسی این دستگاه لغو شده؛ از یک دستگاه مجاز دیگر آن را دوباره فعال کن.' : 'device_limit'); registrationError.code = code; throw registrationError;
      }
      return row;
    });
  }
  function currentSectionLabel() {
    var candidates = document.querySelectorAll('[data-tab], [role="tab"], .nav-item.active, .tab-button.active');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      var active = el.classList.contains('active') || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-current') === 'page';
      if (active) return String(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48) || 'داخل سامانه';
    }
    return 'داخل سامانه';
  }
  function heartbeatDevice() {
    if (!getSession() || !state.profile || state.profile.approved !== true || state.profile.access_suspended === true || state.deviceAccessRevoked || !navigator.onLine) return Promise.resolve();
    var activity = document.visibilityState === 'hidden' ? 'background' : (Date.now() - (state.lastInteractionAt || Date.now()) > 120000 ? 'idle' : 'active');
    return api('/rest/v1/rpc/study_os_device_heartbeat', {
      method: 'POST',
      body: JSON.stringify({ p_device_key: getDeviceKey(), p_current_section: currentSectionLabel(), p_activity_state: activity })
    }).then(function (result) {
      var row = Array.isArray(result) ? result[0] : result;
      if (row && row.ok === false) {
        state.deviceAccessRevoked = true; stopDeviceHeartbeat(); refreshAccountUI();
        setStatus('دسترسی این دستگاه برداشته شده', 'error');
        stopRealtime(); if (state.poll) clearInterval(state.poll); state.poll = null;
        note('این دستگاه از مدیریت حساب خارج شده است. همگام‌سازی سرور نیز این دستگاه را نمی‌پذیرد؛ برای ادامه باید دوباره تأیید شود.', true);
      }
    }).catch(function () {});
  }
  function startDeviceHeartbeat() {
    stopDeviceHeartbeat(); heartbeatDevice();
    state.deviceHeartbeatTimer = setInterval(heartbeatDevice, 15000);
  }
  function stopDeviceHeartbeat() {
    if (state.deviceHeartbeatTimer) clearInterval(state.deviceHeartbeatTimer);
    state.deviceHeartbeatTimer = null;
  }
  function refreshMyDevices() {
    if (!getSession() || !state.profile || state.profile.approved !== true || state.profile.access_suspended === true) return Promise.resolve();
    var uid = currentUserId(); if (!uid) return Promise.resolve();
    return api('/rest/v1/study_os_devices?select=device_key,device_label,device_type,status,current_section,activity_state,last_seen_at,online_until,created_at&user_id=eq.' + encodeURIComponent(uid) + '&order=created_at.asc', { method: 'GET' })
      .then(function (rows) { renderMyDevices(rows || []); return rows || []; }).catch(function () {});
  }
  function appendText(parent, tag, className, value) {
    var el = document.createElement(tag); if (className) el.className = className; el.textContent = value == null ? '' : String(value); parent.appendChild(el); return el;
  }
  function renderMyDevices(rows) {
    var host = byId('sosCloudDeviceList'); if (!host) return;
    host.textContent = '';
    var active = rows.filter(function (r) { return r.status === 'active'; });
    appendText(host, 'div', 'sos-cloud-small', 'دستگاه‌های ثبت‌شده: ' + active.length + ' از ۳');
    if (!rows.length) { appendText(host, 'div', 'sos-cloud-empty', 'هنوز دستگاهی ثبت نشده است.'); return; }
    rows.forEach(function (row) {
      var online = row.status === 'active' && Date.parse(row.online_until || '') > Date.now();
      var current = row.device_key === getDeviceKey();
      var card = document.createElement('div'); card.className = 'sos-cloud-device';
      var title = appendText(card, 'strong', '', (row.device_label || 'دستگاه') + (current ? ' · همین دستگاه' : ''));
      appendText(card, 'span', online ? 'sos-cloud-state online' : 'sos-cloud-state', row.status === 'revoked' ? 'دسترسی لغو شده' : online ? 'آنلاین' : 'آفلاین');
      appendText(card, 'small', '', (row.current_section || 'داخل سامانه') + ' · ' + (row.activity_state === 'background' ? 'پس‌زمینه' : row.activity_state === 'idle' ? 'بدون فعالیت' : 'فعال'));
      if (!current && row.status === 'active') {
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'secondary'; btn.textContent = 'خروج دستگاه'; btn.dataset.revokeDevice = row.device_key; card.appendChild(btn);
      } else if (!current && row.status === 'revoked') {
        var restore = document.createElement('button'); restore.type = 'button'; restore.className = 'secondary'; restore.textContent = 'اجازهٔ اتصال دوباره'; restore.dataset.restoreDevice = row.id; card.appendChild(restore);
      }
      host.appendChild(card);
    });
  }
  function restoreMyDevice(deviceId) {
    return api('/rest/v1/rpc/study_os_restore_device', { method: 'POST', body: JSON.stringify({ p_device_id: deviceId }) })
      .then(function (result) {
        var row = Array.isArray(result) ? result[0] : result;
        if (!row || row.restored !== true) throw new Error(row && row.error_code === 'device_limit' ? 'هر سه جایگاه دستگاه پر است؛ ابتدا یک دستگاه فعال را خارج کن.' : 'فعال‌سازی دستگاه انجام نشد.');
        note('دسترسی دستگاه دوباره مجاز شد. برای اتصال دوباره، همان دستگاه را یک بار بارگذاری مجدد کن.');
        return refreshMyDevices();
      }).catch(function (err) { note('فعال‌سازی مجدد دستگاه انجام نشد: ' + err.message, true); });
  }
  function revokeMyDevice(deviceKey) {
    return api('/rest/v1/rpc/study_os_revoke_device', { method: 'POST', body: JSON.stringify({ p_device_key: deviceKey }) })
      .then(function () { note('دسترسی دستگاه انتخاب‌شده لغو شد.'); return refreshMyDevices(); })
      .then(function (rows) { if (state.profile && state.profile.approved && !state.currentDeviceId) return registerCurrentDevice().then(function (registration) { state.currentDeviceId = registration.device_id || null; state.deviceAccessRevoked = false; startDeviceHeartbeat(); beginPolling(); connectRealtime(); refreshMyDevices(); return runSync(true); }); return rows; })
      .catch(function (err) { note('لغو دستگاه انجام نشد: ' + err.message, true); });
  }
  function scheduleAdminRefresh() {
    if (!state.panelOpen || !state.profile || state.profile.role !== 'admin' || state.adminRefreshDebounceTimer) return;
    state.adminRefreshDebounceTimer = setTimeout(function () {
      state.adminRefreshDebounceTimer = null;
      if (state.panelOpen) refreshAdminAccounts();
    }, 2500);
  }
  function refreshAdminAccounts() {
    if (!state.profile || state.profile.role !== 'admin' || !state.profile.approved) return Promise.resolve(null);
    var refresh = byId('sosCloudAdminRefresh');
    if (refresh) refresh.disabled = true;
    return edgeRequest('list').then(function (data) {
      state.adminUsers = Array.isArray(data.users) ? data.users : [];
      state.adminDevices = Array.isArray(data.devices) ? data.devices : [];
      renderAdminAccounts(state.adminUsers, state.adminDevices);
      return data;
    }).catch(function (err) {
      var host = byId('sosCloudAdminAccounts');
      if (host) { host.textContent = ''; appendText(host, 'div', 'sos-cloud-empty sos-cloud-error', 'دریافت حساب‌ها انجام نشد: ' + err.message); }
      note('دریافت اطلاعات مدیریت انجام نشد: ' + err.message, true);
      return null;
    }).then(function (result) {
      if (refresh) refresh.disabled = false;
      return result;
    });
  }
  function adminBadge(label, tone) {
    var el = document.createElement('span');
    el.className = 'sos-admin-badge ' + (tone || 'neutral');
    el.textContent = label;
    return el;
  }
  function appendAdminAction(parent, label, action, attrs, secondary) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = secondary ? 'secondary sos-admin-action' : 'sos-admin-action';
    b.textContent = label;
    Object.keys(attrs || {}).forEach(function (key) { b.dataset[key] = attrs[key]; });
    b.dataset.action = action;
    parent.appendChild(b);
    return b;
  }
  function renderAdminAccounts(users, devices) {
    state.adminUsers = Array.isArray(users) ? users : [];
    state.adminDevices = Array.isArray(devices) ? devices : [];
    var accountsHost = byId('sosCloudAdminAccounts');
    var devicesHost = byId('sosCloudAdminDevices');
    var statsHost = byId('sosCloudAdminStats');
    if (!accountsHost || !devicesHost || !statsHost) return;
    accountsHost.textContent = ''; devicesHost.textContent = ''; statsHost.textContent = '';
    var allUsers = state.adminUsers, allDevices = state.adminDevices;
    var pendingCount = allUsers.filter(function (u) { return u.access_suspended !== true && (u.approval_status === 'pending' || (!u.approval_status && !u.approved)); }).length;
    var suspendedCount = allUsers.filter(function (u) { return u.access_suspended === true; }).length;
    var activeDevices = allDevices.filter(function (d) { return d.status === 'active'; });
    var onlineDevices = activeDevices.filter(function (d) { return d.online === true; });
    [
      ['حساب‌ها', allUsers.length],
      ['در انتظار بررسی', pendingCount],
      ['تعلیق‌شده', suspendedCount],
      ['دستگاه‌های فعال', activeDevices.length],
      ['آنلاین', onlineDevices.length]
    ].forEach(function (item) {
      var card = document.createElement('div'); card.className = 'sos-admin-stat';
      appendText(card, 'span', 'sos-admin-stat-label', item[0]);
      appendText(card, 'strong', 'sos-admin-stat-value', item[1]);
      statsHost.appendChild(card);
    });
    var query = (byId('sosCloudAdminSearch') && byId('sosCloudAdminSearch').value || '').trim().toLowerCase();
    var accountFilter = byId('sosCloudAdminAccountFilter') ? byId('sosCloudAdminAccountFilter').value : 'all';
    var deviceFilter = byId('sosCloudAdminDeviceFilter') ? byId('sosCloudAdminDeviceFilter').value : 'all';
    var emailById = new Map(allUsers.map(function (u) { return [u.user_id, u.email || u.user_id]; }));
    var filteredUsers = allUsers.filter(function (user) {
      var status = user.access_suspended === true ? 'suspended' : (user.approval_status || (user.approved ? 'approved' : 'pending'));
      var matchesStatus = accountFilter === 'all' || (accountFilter === 'pending' ? status === 'pending' : accountFilter === 'approved' ? status === 'approved' : accountFilter === 'suspended' ? status === 'suspended' : status === 'rejected');
      var email = String(user.email || user.user_id || '').toLowerCase();
      var deviceText = allDevices.filter(function (d) { return d.user_id === user.user_id; }).map(function (d) { return d.device_label || ''; }).join(' ').toLowerCase();
      return matchesStatus && (!query || email.indexOf(query) !== -1 || deviceText.indexOf(query) !== -1);
    });
    if (!filteredUsers.length) appendText(accountsHost, 'div', 'sos-cloud-empty', allUsers.length ? 'با این جست‌وجو یا فیلتر حسابی پیدا نشد.' : 'هنوز حسابی ثبت نشده است.');
    filteredUsers.forEach(function (user) {
      var status = user.access_suspended === true ? 'suspended' : (user.approval_status || (user.approved ? 'approved' : 'pending'));
      var pending = status === 'pending', rejected = status === 'rejected', suspended = status === 'suspended';
      var userDevices = allDevices.filter(function (d) { return d.user_id === user.user_id; });
      var activeForUser = userDevices.filter(function (d) { return d.status === 'active'; });
      var onlineForUser = activeForUser.filter(function (d) { return d.online === true; });
      var card = document.createElement('article'); card.className = 'sos-admin-record';
      var head = document.createElement('div'); head.className = 'sos-admin-record-head';
      var identity = document.createElement('div'); identity.className = 'sos-admin-identity';
      appendText(identity, 'strong', 'sos-admin-user-email user-content', user.email || user.user_id);
      appendText(identity, 'span', 'sos-admin-user-meta', (user.role === 'admin' ? 'مدیر اصلی' : user.role === 'manager' ? 'مدیر آموزشی' : 'کاربر') + ' · ' + activeForUser.length + ' از ۳ دستگاه');
      head.appendChild(identity);
      head.appendChild(adminBadge(suspended ? 'دسترسی تعلیق‌شده' : pending ? 'در انتظار بررسی' : rejected ? 'رد شده' : 'تأییدشده', suspended || rejected ? 'danger' : pending ? 'warning' : 'success'));
      card.appendChild(head);
      var detail = document.createElement('div'); detail.className = 'sos-admin-record-meta';
      appendText(detail, 'span', '', 'دستگاه‌های آنلاین: ' + onlineForUser.length + ' از ' + activeForUser.length);
      appendText(detail, 'span', '', 'کل دستگاه‌های ثبت‌شده: ' + userDevices.length);
      card.appendChild(detail);
      var actions = document.createElement('div'); actions.className = 'sos-admin-actions';
      if (pending) {
        appendAdminAction(actions, 'تأیید حساب', 'approve', { accountAction: 'approve_account', userId: user.user_id }, false);
        appendAdminAction(actions, 'رد درخواست', 'reject', { accountAction: 'reject_account', userId: user.user_id }, true);
      } else if (suspended) {
        appendText(card, 'p', 'sos-admin-suspended-note', 'سوابق آموزشی این حساب حفظ شده‌اند. با بازفعال‌سازی، کاربر می‌تواند دوباره وارد شود و همگام‌سازی را ادامه دهد.');
        appendAdminAction(actions, 'بازگرداندن دسترسی حساب', 'restore-account', { accountAction: 'restore_account', userId: user.user_id }, false);
      } else if (rejected) {
        appendAdminAction(actions, 'تأیید دوباره حساب', 'approve', { accountAction: 'approve_account', userId: user.user_id }, false);
      } else if (user.role !== 'admin') {
        var nextRole = user.role === 'manager' ? 'user' : 'manager';
        var roleLabel = user.role === 'manager' ? 'برداشتن نقش مدیر آموزشی' : 'ارتقا به مدیر آموزشی';
        appendAdminAction(actions, roleLabel, 'role', { accountRoleAction: 'set_user_role', userId: user.user_id, role: nextRole }, true);
        appendAdminAction(actions, 'تعلیق دسترسی حساب', 'suspend-account', { accountAction: 'suspend_account', userId: user.user_id }, true);
      }
      if (actions.children.length) card.appendChild(actions);
      accountsHost.appendChild(card);
    });
    var filteredDevices = allDevices.filter(function (device) {
      var status = device.status === 'revoked' ? 'revoked' : device.online === true ? 'online' : 'offline';
      var matchesStatus = deviceFilter === 'all' || status === deviceFilter;
      var email = String(emailById.get(device.user_id) || '').toLowerCase();
      var label = String(device.device_label || '').toLowerCase();
      var section = String(device.current_section || '').toLowerCase();
      return matchesStatus && (!query || email.indexOf(query) !== -1 || label.indexOf(query) !== -1 || section.indexOf(query) !== -1);
    });
    if (!filteredDevices.length) appendText(devicesHost, 'div', 'sos-cloud-empty', allDevices.length ? 'دستگاهی با این جست‌وجو یا فیلتر پیدا نشد.' : 'هنوز دستگاهی ثبت نشده است.');
    filteredDevices.forEach(function (device) {
      var online = device.status === 'active' && device.online === true;
      var revoked = device.status === 'revoked';
      var card = document.createElement('article'); card.className = 'sos-admin-record sos-admin-device-record';
      var head = document.createElement('div'); head.className = 'sos-admin-record-head';
      var identity = document.createElement('div'); identity.className = 'sos-admin-identity';
      appendText(identity, 'strong', 'sos-admin-device-name user-content', device.device_label || 'دستگاه');
      appendText(identity, 'span', 'sos-admin-user-meta user-content', emailById.get(device.user_id) || device.user_id);
      head.appendChild(identity);
      head.appendChild(adminBadge(revoked ? 'دسترسی لغوشده' : online ? 'آنلاین' : 'آفلاین', revoked ? 'danger' : online ? 'success' : 'neutral'));
      card.appendChild(head);
      var detail = document.createElement('div'); detail.className = 'sos-admin-record-meta';
      appendText(detail, 'span', '', 'بخش فعال: ' + (device.current_section || 'داخل سامانه'));
      appendText(detail, 'span', '', 'وضعیت فعالیت: ' + (device.activity_state === 'background' ? 'پس‌زمینه' : device.activity_state === 'idle' ? 'بدون فعالیت' : 'فعال'));
      card.appendChild(detail);
      var actions = document.createElement('div'); actions.className = 'sos-admin-actions';
      if (device.status === 'active') appendAdminAction(actions, 'قطع دسترسی دستگاه', 'revoke-device', { adminRevokeDevice: device.id }, true);
      else appendAdminAction(actions, 'بازگرداندن دسترسی', 'restore-device', { adminRestoreDevice: device.id }, false);
      card.appendChild(actions);
      devicesHost.appendChild(card);
    });
    document.querySelectorAll('#sosCloudAdminPanel [data-admin-tab]').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.adminTab === state.adminTab);
      tab.setAttribute('aria-pressed', tab.dataset.adminTab === state.adminTab ? 'true' : 'false');
    });
    var accountArea = byId('sosCloudAdminAccountArea'), deviceArea = byId('sosCloudAdminDeviceArea');
    if (accountArea) accountArea.hidden = state.adminTab !== 'accounts';
    if (deviceArea) deviceArea.hidden = state.adminTab !== 'devices';
    var accountFilterWrap = byId('sosCloudAdminAccountFilterWrap'), deviceFilterWrap = byId('sosCloudAdminDeviceFilterWrap');
    if (accountFilterWrap) accountFilterWrap.hidden = state.adminTab !== 'accounts';
    if (deviceFilterWrap) deviceFilterWrap.hidden = state.adminTab !== 'devices';
  }
  function handleAccountPanelClick(event) {
    var target = event.target && event.target.closest ? event.target.closest('button') : event.target;
    if (!target || !target.dataset) return;
    if (target.dataset.adminTab) { state.adminTab = target.dataset.adminTab === 'devices' ? 'devices' : 'accounts'; renderAdminAccounts(state.adminUsers, state.adminDevices); return; }
    if (target.dataset.revokeDevice) { revokeMyDevice(target.dataset.revokeDevice); return; }
    if (target.dataset.adminRevokeDevice) {
      if (!window.confirm('دسترسی این دستگاه لغو شود؟')) return;
      edgeRequest('revoke_any_device', { deviceId: target.dataset.adminRevokeDevice }).then(refreshAdminAccounts).catch(function (e) { note('قطع دستگاه انجام نشد: ' + e.message, true); });
      return;
    }
    if (target.dataset.restoreDevice) { restoreMyDevice(target.dataset.restoreDevice); return; }
    if (target.dataset.adminRestoreDevice) {
      if (!window.confirm('دسترسی این دستگاه دوباره فعال شود؟')) return;
      edgeRequest('restore_any_device', { deviceId: target.dataset.adminRestoreDevice }).then(function () { note('دسترسی دستگاه دوباره فعال شد.'); return refreshAdminAccounts(); }).catch(function (e) { note('فعال‌سازی مجدد دستگاه انجام نشد: ' + e.message, true); });
      return;
    }
    if (target.dataset.accountRoleAction) {
      var role = target.dataset.role;
      var rolePrompt = role === 'manager' ? 'این حساب به مدیر آموزشی ارتقا پیدا کند؟' : 'نقش مدیر آموزشی از این حساب برداشته شود؟';
      if (!window.confirm(rolePrompt)) return;
      edgeRequest('set_user_role', { userId: target.dataset.userId, role: role })
        .then(function () { note(role === 'manager' ? 'نقش مدیر آموزشی فعال شد.' : 'نقش حساب به کاربر عادی تغییر کرد.'); return refreshAdminAccounts(); })
        .catch(function (e) { note('تغییر نقش حساب انجام نشد: ' + e.message, true); });
      return;
    }
    if (target.dataset.accountAction) {
      var action = target.dataset.accountAction;
      if (action === 'reject_account' && !window.confirm('درخواست عضویت این حساب رد شود؟')) return;
      if (action === 'suspend_account' && !window.confirm('دسترسی این حساب قطع شود؟ اطلاعات آزمون و مطالعه حذف نمی‌شوند و بعداً می‌توانی دسترسی را بازگردانی.')) return;
      if (action === 'restore_account' && !window.confirm('دسترسی این حساب دوباره فعال شود؟ سوابق آموزشی حذف نمی‌شوند و کاربر پس از ورود دوباره می‌تواند همگام‌سازی را ادامه دهد.')) return;
      edgeRequest(action, { userId: target.dataset.userId }).then(function () { note(action === 'approve_account' ? 'حساب تأیید شد.' : action === 'suspend_account' ? 'دسترسی حساب قطع شد؛ اطلاعات آموزشی حفظ شده‌اند.' : action === 'restore_account' ? 'حساب دوباره فعال شد؛ کاربر می‌تواند دوباره وارد شود.' : 'درخواست حساب رد شد.'); return refreshAdminAccounts(); })
        .catch(function (e) { note('تغییر وضعیت حساب انجام نشد: ' + e.message, true); });
    }
  }
  function getRemote() {
    var uid = currentUserId();
    if (!uid) return Promise.reject(new Error('ابتدا وارد حساب شو.'));
    return api('/rest/v1/rpc/study_os_sync_read', { method: 'POST', body: JSON.stringify({ p_device_key: getDeviceKey() }) }).then(function (rows) { return rows && rows.length ? rows[0] : null; });
  }
  function saveRemote(payload, expectedUpdatedAt) {
    return api('/rest/v1/rpc/study_os_sync_save', { method: 'POST', body: JSON.stringify({ p_payload: payload, p_expected_updated_at: expectedUpdatedAt || null, p_device_key: getDeviceKey() }) }).then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      if (!row) throw new Error('پاسخ ذخیره‌سازی ابری خالی بود.');
      if (!row.saved) return { conflict: true, row: row };
      return { conflict: false, row: row };
    });
  }
  function backupLocalBeforeRestore() {
    var hasLocalStore = false;
    try { hasLocalStore = DATA_KEYS.some(function (key) { return localStorage.getItem(key) !== null; }); }
    catch (readError) { note('خواندن اطلاعات محلی ممکن نیست؛ دریافت نسخهٔ ابری برای حفظ داده‌ها متوقف شد.', true); return Promise.reject(readError); }
    if (!hasLocalStore) return Promise.resolve();
    // Prefer an IndexedDB recovery snapshot so cloud reconciliation does not duplicate
    // a potentially multi-megabyte study archive inside localStorage.
    if (window.StudyOSRecoveryV1 && typeof window.StudyOSRecoveryV1.takeSnapshot === 'function') {
      return window.StudyOSRecoveryV1.takeSnapshot('before-cloud-apply').catch(function (err) {
        note('نسخهٔ امن محلی پیش از همگام‌سازی ساخته نشد؛ برای جلوگیری از جایگزینی بدون پشتیبان، دریافت دادهٔ ابری متوقف شد.', true);
        throw err;
      });
    }
    var backupKey = 'studyOSLocalBackupBeforeCloudV89';
    if (localStorage.getItem(backupKey)) return Promise.resolve();
    try { localStorage.setItem(backupKey, JSON.stringify(snapshot())); return Promise.resolve(); }
    catch (e) { note('فضای مرورگر برای تهیهٔ نسخهٔ پشتیبان کافی نیست؛ همگام‌سازی متوقف شد.', true); return Promise.reject(e); }
  }
  function canonical(value) {
    if (value === undefined) return 'undefined';
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    return '{' + Object.keys(value).sort().map(function (k) { return JSON.stringify(k) + ':' + canonical(value[k]); }).join(',') + '}';
  }
  function equalValue(a, b) { return canonical(a) === canonical(b); }
  function isObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
  function arrayKey(item) {
    if (!item || typeof item !== 'object') return null;
    var keys = ['id', 'date', 'n', 'key', 'questionNumber', 'planId', 'sessionId', 'taskId'];
    for (var i = 0; i < keys.length; i++) if (item[keys[i]] !== undefined && item[keys[i]] !== null) return keys[i] + ':' + String(item[keys[i]]);
    return null;
  }
  function hasUniqueArrayKeys(items) {
    var seen = new Set();
    for (var i = 0; i < (items || []).length; i++) {
      var key = arrayKey(items[i]);
      if (key === null || seen.has(key)) return false;
      seen.add(key);
    }
    return true;
  }
  function mergeArray(base, local, remote, localTime, remoteTime) {
    var sample = (local || []).concat(remote || [], base || []).filter(function (x) { return x !== undefined; });
    // Never collapse distinct records just because a fallback field (for example date) is shared.
    var keyed = sample.length && hasUniqueArrayKeys(base || []) && hasUniqueArrayKeys(local || []) && hasUniqueArrayKeys(remote || []);
    if (keyed) {
      var bm = new Map(), lm = new Map(), rm = new Map(), order = [];
      (base || []).forEach(function (x) { var k = arrayKey(x); bm.set(k, x); if (order.indexOf(k) < 0) order.push(k); });
      (local || []).forEach(function (x) { var k = arrayKey(x); lm.set(k, x); if (order.indexOf(k) < 0) order.push(k); });
      (remote || []).forEach(function (x) { var k = arrayKey(x); rm.set(k, x); if (order.indexOf(k) < 0) order.push(k); });
      var out = [];
      order.forEach(function (k) {
        var b = bm.has(k) ? bm.get(k) : undefined, l = lm.has(k) ? lm.get(k) : undefined, r = rm.has(k) ? rm.get(k) : undefined;
        var v = mergeNode(b, l, r, localTime, remoteTime);
        if (v !== undefined) out.push(v);
      });
      return out;
    }
    var primitive = sample.every(function (x) { return x === null || ['string','number','boolean'].indexOf(typeof x) >= 0; });
    if (primitive) {
      var bset = new Set(base || []), lset = new Set(local || []), rset = new Set(remote || []), additions = [];
      (local || []).concat(remote || []).forEach(function (x) { if (!bset.has(x) && additions.indexOf(x) < 0) additions.push(x); });
      var kept = [];
      (base || []).forEach(function (x) { if (lset.has(x) && rset.has(x)) kept.push(x); });
      return kept.concat(additions);
    }
    if (Array.isArray(base) && base.length === (local || []).length && base.length === (remote || []).length) {
      return base.map(function (x, i) { return mergeNode(x, local[i], remote[i], localTime, remoteTime); });
    }
    return (localTime || 0) >= (remoteTime || 0) ? (local || []) : (remote || []);
  }
  var DATED_BUCKET_META_V105 = '__studyOsSyncBucketV105';
  function flattenDatedCollection(value) {
    if (!isObject(value)) return null;
    var out = [];
    var dates = Object.keys(value);
    for (var di = 0; di < dates.length; di++) {
      var date = dates[di], list = value[date];
      if (!Array.isArray(list)) return null;
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (!isObject(item) || item.id === undefined || item.id === null || item.id === '' || Object.prototype.hasOwnProperty.call(item, DATED_BUCKET_META_V105)) return null;
        var copy = cloneJSON(item);
        copy[DATED_BUCKET_META_V105] = { date: date, order: i };
        out.push(copy);
      }
    }
    return out;
  }
  function hasUniqueRecordIds(items) {
    var seen = new Set();
    for (var i = 0; i < (items || []).length; i++) {
      var item = items[i];
      if (!isObject(item) || item.id === undefined || item.id === null || item.id === '') return false;
      var id = String(item.id);
      if (seen.has(id)) return false;
      seen.add(id);
    }
    return true;
  }
  function mergeDatedCollection(base, local, remote, localTime, remoteTime) {
    var b = flattenDatedCollection(base == null ? {} : base), l = flattenDatedCollection(local), r = flattenDatedCollection(remote);
    if (!b || !l || !r || !hasUniqueRecordIds(b) || !hasUniqueRecordIds(l) || !hasUniqueRecordIds(r)) return null;
    var merged = mergeArray(b, l, r, localTime, remoteTime), buckets = {};
    for (var i = 0; i < merged.length; i++) {
      var item = merged[i], meta = item && item[DATED_BUCKET_META_V105];
      if (!isObject(item) || !isObject(meta) || typeof meta.date !== 'string') return null;
      var copy = cloneJSON(item);
      delete copy[DATED_BUCKET_META_V105];
      if (!buckets[meta.date]) buckets[meta.date] = [];
      buckets[meta.date].push({ order: Number(meta.order) || 0, id: String(copy.id), item: copy });
    }
    Object.keys(buckets).forEach(function (date) {
      buckets[date].sort(function (a, b) { return a.order - b.order || a.id.localeCompare(b.id); });
      buckets[date] = buckets[date].map(function (entry) { return entry.item; });
    });
    return buckets;
  }
  function mergeNode(base, local, remote, localTime, remoteTime, path) {
    // When one device deletes a record while the other edits it, preserve the edit.
    // A deletion still wins when the other side left the base record unchanged.
    if (local === undefined && remote !== undefined) return equalValue(remote, base) ? undefined : remote;
    if (remote === undefined && local !== undefined) return equalValue(local, base) ? undefined : local;
    if (equalValue(local, remote)) return local;
    if (equalValue(local, base)) return remote;
    if (equalValue(remote, base)) return local;
    // Plans and tasks are stored in date buckets. Merge them by globally unique record ID
    // so a move on one device and an edit on another remain one record in the destination day.
    if (path === STUDY_DATA_KEY + '.plans' || path === STUDY_DATA_KEY + '.tasks') {
      var dated = mergeDatedCollection(base, local, remote, localTime, remoteTime);
      if (dated !== null) return dated;
    }
    if (isObject(local) && isObject(remote)) {
      var result = {}, keys = new Set(Object.keys(base || {}).concat(Object.keys(local), Object.keys(remote)));
      keys.forEach(function (key) {
        var bHas = isObject(base) && Object.prototype.hasOwnProperty.call(base, key);
        var lHas = Object.prototype.hasOwnProperty.call(local, key);
        var rHas = Object.prototype.hasOwnProperty.call(remote, key);
        var b = bHas ? base[key] : undefined, l = lHas ? local[key] : undefined, r = rHas ? remote[key] : undefined;
        var childPath = path ? path + '.' + key : key;
        var v = mergeNode(b, l, r, localTime, remoteTime, childPath);
        if (v !== undefined) result[key] = v;
      });
      return result;
    }
    if (Array.isArray(local) && Array.isArray(remote)) return mergeArray(Array.isArray(base) ? base : [], local, remote, localTime, remoteTime);
    return (localTime || 0) >= (remoteTime || 0) ? local : remote;
  }
  function parseStoredValue(raw) {
    if (raw === undefined) return undefined;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  }
  function mergePayload(basePayload, localPayload, remotePayload, localTime, remoteTime) {
    var base = basePayload || {}, local = localPayload || {}, remote = remotePayload || {}, result = {};
    DATA_KEYS.forEach(function (key) {
      var b = parseStoredValue(base[key]), l = parseStoredValue(local[key]), r = parseStoredValue(remote[key]);
      var merged = mergeNode(b, l, r, localTime, remoteTime, key);
      if (merged !== undefined) result[key] = typeof merged === 'string' && (typeof l === 'string' || typeof r === 'string') ? merged : JSON.stringify(merged);
    });
    return result;
  }
  function payloadEqual(a, b) {
    a = normalizeSyncPayload(a || {}); b = normalizeSyncPayload(b || {});
    return DATA_KEYS.every(function (key) {
      var av = Object.prototype.hasOwnProperty.call(a, key) ? parseStoredValue(a[key]) : undefined;
      var bv = Object.prototype.hasOwnProperty.call(b, key) ? parseStoredValue(b[key]) : undefined;
      return equalValue(av, bv);
    });
  }
  function payloadHasLegacyDeviceSettings(payload) {
    if (!payload || typeof payload !== 'object') return false;
    return Object.keys(payload).some(function (key) { return DATA_KEYS.indexOf(key) === -1; });
  }
  function writeLocalPayload(payload, updatedAt, rebuildAfterBackup) {
    var atStart = snapshot();
    // If reconciliation would not change local educational data, avoid an unnecessary IDB snapshot.
    if (payloadEqual(atStart, payload)) return Promise.resolve([]);
    return backupLocalBeforeRestore().then(function () {
      // IndexedDB backup is asynchronous. Re-merge against the latest local state afterwards,
      // so a study action made while the snapshot is being committed is not overwritten.
      var currentBeforeWrite = snapshot();
      var nextPayload = typeof rebuildAfterBackup === 'function' ? rebuildAfterBackup(currentBeforeWrite) : payload;
      if (payloadEqual(currentBeforeWrite, nextPayload)) return [];
      var changed = [];
      state.applying = true;
      try {
        DATA_KEYS.forEach(function (key) {
          var next = Object.prototype.hasOwnProperty.call(nextPayload || {}, key) ? String(nextPayload[key]) : null;
          var current = localStorage.getItem(key);
          // Keep device-specific navigation/timer defaults and preferences when applying remote study data.
          if (key === STUDY_DATA_KEY && next !== null) next = preserveDeviceLocalStudyFields(next, current);
          if (current === next) return;
          if (next === null) localStorage.removeItem(key); else localStorage.setItem(key, next);
          changed.push(key);
        });
      } finally { state.applying = false; }
      if (changed.length) {
        try { window.dispatchEvent(new CustomEvent('studyos:cloud-data-updated', { detail: { changedKeys: changed, updatedAt: updatedAt || null } })); } catch (e) {}
      }
      return changed;
    });
  }
  function updateSyncedMeta(remote) {
    var payload = remote && remote.payload ? normalizeSyncPayload(remote.payload) : snapshot();
    var stored = setMeta({ lastRemoteUpdatedAt: remote && remote.updated_at || null, initialized: true, dirty: false, basePayload: payload, lastLocalChangeAt: 0 });
    state.dirty = !stored;
    if (stored) {
      state.syncRetryAttempt = 0;
      if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null;
      setStatus('همگام است', 'ok');
      note('اطلاعات آموزشی همگام شدند؛ تنظیمات ظاهری و صدای این دستگاه محلی باقی می‌مانند.');
    } else {
      setStatus('همگام شد؛ وضعیت محلی ذخیره نشد', 'warn');
      note('داده‌ها به ابر رسیدند، اما وضعیت محلی همگام‌سازی به‌دلیل کمبود فضای مرورگر ثبت نشد. یک پشتیبان دانلود کن.', true);
    }
  }
  function reconcileRemote(remote, attempt) {
    attempt = attempt || 0;
    if (attempt > 5) return Promise.reject(new Error('همگام‌سازی هم‌زمان چند دستگاه بیش از حد تکرار شد؛ چند ثانیه بعد دوباره تلاش می‌کنیم.'));
    var meta = getMeta(), localAtStart = snapshot(), revisionAtStart = state.localRevision;
    var localTime = Number(meta.lastLocalChangeAt || state.lastLocalChangeAt || 0);
    var remoteTime = remote && remote.updated_at ? Date.parse(remote.updated_at) : 0;
    if (!remote && meta.initialized && meta.lastRemoteUpdatedAt) {
      // The row may have been removed or temporarily hidden. Re-create from the local copy instead of discarding it.
      note('رکورد ابری در دسترس نیست؛ نسخهٔ محلی حفظ و برای بازیابی ارسال می‌شود.', true);
    }
    var base = meta.initialized && meta.basePayload ? normalizeSyncPayload(meta.basePayload) : {};
    var remotePayload = remote && remote.payload && typeof remote.payload === 'object' ? normalizeSyncPayload(remote.payload) : (meta.initialized && meta.basePayload ? normalizeSyncPayload(meta.basePayload) : {});
    var merged = mergePayload(base, localAtStart, remotePayload, localTime, remoteTime);
    return writeLocalPayload(merged, remote && remote.updated_at, function (latestLocal) {
      var latestMeta = getMeta();
      var latestLocalTime = Number(latestMeta.lastLocalChangeAt || state.lastLocalChangeAt || localTime);
      return mergePayload(base, latestLocal, remotePayload, latestLocalTime, remoteTime);
    }).then(function () {
      var localNow = snapshot();
      if (remote && payloadEqual(localNow, normalizeSyncPayload(remote.payload)) && !payloadHasLegacyDeviceSettings(remote.payload)) {
        updateSyncedMeta(remote);
        if (state.localRevision !== revisionAtStart) { state.dirty = true; setMeta({ dirty: true }); setTimeout(function () { runSync(false); }, 120); }
        return remote;
      }
      setStatus('در حال هماهنگ‌سازی…', 'busy');
      return saveRemote(localNow, remote && remote.updated_at || null).then(function (result) {
        if (result.conflict) return getRemote().then(function (latest) { return reconcileRemote(latest, attempt + 1); });
        var savedRow = result.row || { payload: localNow, updated_at: null };
        var currentChanged = state.localRevision !== revisionAtStart;
        var metaStored = setMeta({ lastRemoteUpdatedAt: savedRow.updated_at, initialized: true, dirty: currentChanged, basePayload: normalizeSyncPayload(savedRow.payload || localNow), lastLocalChangeAt: currentChanged ? (state.lastLocalChangeAt || Date.now()) : 0 });
        state.dirty = currentChanged || !metaStored;
        if (!currentChanged && metaStored) { state.syncRetryAttempt = 0; if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null; }
        if (!metaStored) {
          setStatus('همگام شد؛ وضعیت محلی ذخیره نشد', 'warn');
          note('داده به ابر ارسال شد، اما فضای کافی برای ثبت مبنای همگام‌سازی در این مرورگر نیست. یک پشتیبان دانلود کن.', true);
        } else if (currentChanged) {
          setStatus('تغییر تازه در صف ارسال', 'warn');
          setTimeout(function () { runSync(false); }, 120);
        } else {
          setStatus('همگام است', 'ok');
          note('اطلاعات آموزشی همگام شدند؛ تنظیمات ظاهری و صدای این دستگاه محلی باقی می‌مانند.');
        }
        return savedRow;
      });
    });
  }
  function scheduleSyncRetry(delayOverride) {
    if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer);
    state.syncRetryTimer = null;
    if (!getSession() || !navigator.onLine || !state.profile || state.profile.approved !== true) return;
    var delay = Number(delayOverride) || Math.min(60000, 1800 * Math.pow(1.8, state.syncRetryAttempt++));
    state.syncRetryTimer = setTimeout(function () {
      state.syncRetryTimer = null;
      if (navigator.onLine && getSession()) runSync(false);
    }, delay);
  }
  function finishSync() {
    state.syncing = false; setBusy(false);
    var queued = state.queuedRemote; state.queuedRemote = null;
    if (queued && getSession() && navigator.onLine) { handleRemoteRow(queued); return; }
    if (state.dirty && getSession() && navigator.onLine && !state.deviceAccessRevoked) scheduleSyncRetry();
  }
  function runSync(force) {
    if (state.syncing) return Promise.resolve();
    var s = getSession();
    if (!s || !s.access_token) { setStatus('فقط روی این دستگاه', 'idle'); return Promise.resolve(); }
    if (!navigator.onLine) { state.dirty = true; setMeta({ dirty: true }); setStatus('آفلاین؛ اطلاعات محلی محفوظ است', 'warn'); return Promise.resolve(); }
    state.syncing = true; setStatus('در حال بررسی…', 'busy');
    return getRemote().then(function (remote) { return reconcileRemote(remote, 0); })
      .catch(function (err) {
        state.dirty = true; setMeta({ dirty: true });
        if (!getSession()) { setStatus('برای همگام‌سازی دوباره وارد شو', 'warn'); return; }
        setStatus(navigator.onLine ? 'خطا در همگام‌سازی؛ تلاش دوباره زمان‌بندی شد' : 'آفلاین؛ اطلاعات محلی محفوظ است', navigator.onLine ? 'error' : 'warn');
        note('همگام‌سازی انجام نشد: ' + err.message + '؛ اطلاعات محلی محفوظ است و دوباره تلاش می‌کنیم.', true);
        if (navigator.onLine) scheduleSyncRetry(err.status === 429 ? Math.max(12000, Math.min(60000, (err.retryAfter || 15) * 1000)) : undefined);
      })
      .then(finishSync);
  }
  function handleRemoteRow(row) {
    if (!row || !row.payload || row.user_id !== currentUserId()) return;
    var meta = getMeta();
    if (row.updated_at && row.updated_at === meta.lastRemoteUpdatedAt) return;
    if (state.syncing) { state.queuedRemote = row; return; }
    if (!getSession() || !navigator.onLine) return;
    state.syncing = true; setStatus('دریافت تغییر دستگاه دیگر…', 'busy');
    reconcileRemote(row, 0)
      .catch(function (err) { note('دریافت زنده انجام نشد: ' + err.message, true); setStatus('در انتظار همگام‌سازی مجدد', 'warn'); })
      .then(finishSync);
  }
  function nextRef() { state.ref = (Number(state.ref) || 0) + 1; return String(state.ref); }
  function sendRealtime(event, payload, topic, ref) {
    var ws = state.realtime;
    if (!ws || ws.readyState !== 1) return false;
    var targetTopic = topic || state.realtimeTopic || 'phoenix';
    var message = { topic: targetTopic, event: event, payload: payload || {}, ref: ref || nextRef() };
    if (targetTopic !== 'phoenix' && state.joinRef) message.join_ref = state.joinRef;
    try { ws.send(JSON.stringify(message)); return true; } catch (e) { return false; }
  }
  function stopRealtime() {
    state.stopRealtime = true; state.realtimeReady = false;
    if (state.heartbeat) clearInterval(state.heartbeat); state.heartbeat = null;
    if (state.reconnectTimer) clearTimeout(state.reconnectTimer); state.reconnectTimer = null;
    if (state.realtime) { try { state.realtime.onclose = null; state.realtime.close(); } catch (e) {} }
    state.realtime = null; state.realtimeTopic = null; state.joinRef = null;
  }
  function scheduleRealtimeReconnect() {
    if (state.stopRealtime || !getSession() || !navigator.onLine || state.reconnectTimer) return;
    var delay = Math.min(30000, 1200 * Math.pow(1.7, state.reconnectAttempt++));
    state.reconnectTimer = setTimeout(function () { state.reconnectTimer = null; connectRealtime(); }, delay);
  }
  function connectRealtime() {
    var c = getConfig(), session = getSession(), uid = currentUserId();
    if (!uid || !session || !session.access_token || !navigator.onLine || typeof WebSocket === 'undefined') return;
    if (state.realtime && (state.realtime.readyState === 0 || state.realtime.readyState === 1)) return;
    state.stopRealtime = false;
    var topic = 'realtime:public:study_os_devices'; state.realtimeTopic = topic;
    var endpoint = cleanUrl(c.url).replace(/^https:/, 'wss:') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(c.key) + '&vsn=1.0.0';
    var ws;
    try { ws = new WebSocket(endpoint); } catch (e) { scheduleRealtimeReconnect(); return; }
    state.realtime = ws;
    ws.onopen = function () {
      state.reconnectAttempt = 0;
      var uidNow = currentUserId();
      if (!uidNow) { stopRealtime(); return; }
      state.joinRef = String(nextRef());
      sendRealtime('phx_join', {
        config: { broadcast: { ack: false, self: false, replication_ready: true }, presence: { enabled: false, key: uidNow }, postgres_changes: [{ event: '*', schema: 'public', table: 'study_os_devices' }], private: false },
        access_token: (getSession() || {}).access_token || ''
      }, topic, state.joinRef);
      if (state.heartbeat) clearInterval(state.heartbeat);
      state.heartbeat = setInterval(function () { sendRealtime('heartbeat', {}, 'phoenix'); }, 20000);
    };
    ws.onmessage = function (event) {
      var message; try { message = JSON.parse(event.data); } catch (e) { return; }
      if (message.event === 'phx_reply' && message.payload && message.payload.status === 'ok' && String(message.ref || '') === String(state.joinRef || '')) {
        state.reconnectAttempt = 0;
        setStatus('اتصال زندهٔ دستگاه‌ها برقرار شد', 'ok');
        return;
      }
      if (message.event === 'phx_reply' && message.payload && message.payload.status === 'error') {
        state.realtimeReady = false;
        note('کانال زنده هنوز فعال نشده؛ همگام‌سازی پشتیبان ادامه دارد. اگر این وضعیت ماند، SQL فعال‌سازی Realtime را اجرا کن.', true);
        try { ws.close(); } catch (e) {}
        return;
      }
      if (message.event === 'postgres_changes') {
        var data = message.payload && message.payload.data || {};
        var record = data.record || message.payload && message.payload.record;
        var table = data.table || data.table_name || '';
        if (table === 'study_os_devices') {
          if (state.panelOpen) refreshMyDevices();
          if (state.profile && state.profile.role === 'admin') scheduleAdminRefresh();
          if (record && record.user_id === currentUserId() && record.sync_signal_at) {
            var signaledAt = Date.parse(record.sync_signal_at);
            var lastAppliedAt = Date.parse(getMeta().lastRemoteUpdatedAt || '');
            if (Number.isFinite(signaledAt) && (!Number.isFinite(lastAppliedAt) || signaledAt > lastAppliedAt)) checkRemoteVersion();
          }
        } else if (record) handleRemoteRow(record);
      }
      if (message.event === 'system' && message.payload) {
        if (message.payload.extension === 'postgres_changes' && message.payload.status === 'ok') {
          state.realtimeReady = true; setStatus('وضعیت دستگاه‌ها زنده است؛ داده‌ها پیوسته بررسی می‌شوند', 'ok');
        } else if (message.payload.status === 'error') {
          state.realtimeReady = false; note('کانال زنده موقتاً قطع شد؛ همگام‌سازی پشتیبان ادامه دارد.');
          try { ws.close(); } catch (e) {}
        }
      }
    };
    ws.onerror = function () { state.realtimeReady = false; };
    ws.onclose = function () {
      if (state.heartbeat) clearInterval(state.heartbeat); state.heartbeat = null;
      if (state.realtime === ws) { state.realtime = null; state.realtimeReady = false; }
      if (getSession() && navigator.onLine) setStatus('همگام‌سازی پشتیبان فعال است', 'warn');
      scheduleRealtimeReconnect();
    };
  }
  function scheduleStartupRetry(delayOverride) {
    if (state.startupRetryTimer || !getSession() || !navigator.onLine || state.deviceAccessRevoked) return;
    var delay = Number(delayOverride) || Math.min(60000, 2500 * Math.pow(1.8, state.startupRetryAttempt++));
    state.startupRetryTimer = setTimeout(function () {
      state.startupRetryTimer = null;
      if (getSession() && navigator.onLine && !state.deviceAccessRevoked) startSync(false).catch(function () {});
    }, delay);
  }
  function clearStartupRetry() {
    if (state.startupRetryTimer) clearTimeout(state.startupRetryTimer);
    state.startupRetryTimer = null; state.startupRetryAttempt = 0;
  }
  function startSync(fromLogin) {
    state.dirty = !!getMeta().dirty;
    refreshAccountUI();
    return loadAccountStatus().then(function (profile) {
      state.profile = profile;
      refreshAccountUI();
      if (!profile || profile.approved !== true || profile.approval_status !== 'approved') {
        stopDeviceHeartbeat();
        if (state.approvalCheckTimer) clearInterval(state.approvalCheckTimer);
        state.approvalCheckTimer = setInterval(function () { loadAccountStatus().then(function (latest) { if (latest && latest.access_suspended !== true && latest.approved === true && latest.approval_status === 'approved') { clearInterval(state.approvalCheckTimer); state.approvalCheckTimer = null; startSync(false).catch(function () {}); } else { state.profile = latest; refreshAccountUI(); } }).catch(function () {}); }, 20000);
        var suspended = profile && profile.access_suspended === true;
        var rejected = profile && profile.approval_status === 'rejected';
        setStatus(suspended ? 'دسترسی حساب تعلیق شده' : rejected ? 'درخواست حساب رد شده' : 'در انتظار تأیید مدیر', suspended ? 'error' : 'warn');
        note(suspended ? 'دسترسی این حساب توسط مدیر تعلیق شده است. داده‌های آموزشی این دستگاه حذف نشده‌اند؛ برای بازگشت دسترسی با مدیر اصلی تماس بگیر.' : rejected ? 'درخواست ساخت حساب تأیید نشده است. برای پیگیری با مدیر Study OS تماس بگیر.' : 'حساب ساخته شد، اما تا تأیید مدیر اصلی هیچ داده‌ای از فضای ابری دریافت یا ارسال نمی‌شود.', suspended || rejected);
        return null;
      }
      return registerCurrentDevice().then(function (registration) {
        clearStartupRetry();
        state.currentDeviceId = registration.device_id || null; state.deviceAccessRevoked = false;
        note(fromLogin ? 'ورود تأیید شد؛ دستگاه به فضای مشترک حساب متصل شد.' : 'اتصال حساب و دستگاه بررسی شد؛ همگام‌سازی خودکار فعال است.');
        beginPolling(); connectRealtime(); startDeviceHeartbeat();
        refreshMyDevices();
        if (state.approvalCheckTimer) clearInterval(state.approvalCheckTimer); state.approvalCheckTimer = null;
        if (profile.role === 'admin') refreshAdminAccounts();
        return runSync(true);
      });
    }).catch(function (err) {
      if (err.code === 'device_revoked') {
        state.deviceAccessRevoked = true; stopDeviceHeartbeat(); stopRealtime();
        if (state.poll) clearInterval(state.poll); state.poll = null;
        setStatus('دسترسی این دستگاه لغو شده', 'error');
        note('این دستگاه توسط مدیر یا صاحب حساب خارج شده است. برای فعال‌سازی دوباره، از یک دستگاه مجاز دیگر وارد مدیریت دستگاه‌ها شو.', true);
        refreshAccountUI(); refreshMyDevices(); if (state.profile && state.profile.role === 'admin') refreshAdminAccounts();
        throw err;
      }
      if (err.code === 'device_limit' || String(err.message || '').indexOf('device_limit') !== -1) {
        setStatus('ظرفیت سه دستگاه تکمیل است', 'error');
        note('این حساب هم‌اکنون سه دستگاه ثبت‌شده دارد. از فهرست زیر یکی از دستگاه‌های قبلی را خارج کن تا این دستگاه جایگزین شود.', true);
        refreshAccountUI(); refreshMyDevices(); if (state.profile && state.profile.role === 'admin') refreshAdminAccounts();
        throw err;
      }
      if (!getSession()) throw err;
      setStatus('اتصال حساب نیاز به بررسی دارد', 'error');
      note('شروع همگام‌سازی انجام نشد: ' + err.message + '؛ داده‌های محلی دست‌نخورده باقی ماندند و اتصال دوباره تلاش می‌شود.', true);
      scheduleStartupRetry(err.status === 429 ? Math.max(12000, Math.min(60000, (err.retryAfter || 15) * 1000)) : undefined);
      throw err;
    });
  }
  function queueSync() {
    if (state.applying) return;
    if (!getSession()) return;
    if (!state.profile || state.profile.approved !== true || state.profile.access_suspended === true) {
      state.dirty = true;
      setMeta({ dirty: true, lastLocalChangeAt: Date.now() });
      return;
    }
    var metaBeforeQueue = getMeta();
    if (metaBeforeQueue.initialized && payloadEqual(snapshot(), normalizeSyncPayload(metaBeforeQueue.basePayload || {}))) return;
    state.localRevision += 1;
    state.lastLocalChangeAt = Date.now();
    state.dirty = true; setMeta({ dirty: true, lastLocalChangeAt: state.lastLocalChangeAt });
    setStatus(navigator.onLine ? 'در حال ارسال تغییر…' : 'آفلاین؛ ذخیرهٔ محلی', 'warn');
    clearTimeout(queueSync.timer);
    queueSync.timer = setTimeout(function () { runSync(false); }, 60);
  }
  function checkRemoteVersion() {
    if (state.syncing || !navigator.onLine || !getSession() || !state.currentDeviceId || state.deviceAccessRevoked) return Promise.resolve();
    return api('/rest/v1/rpc/study_os_sync_version', {
      method: 'POST',
      body: JSON.stringify({ p_device_key: getDeviceKey() })
    }).then(function (rows) {
      var row = Array.isArray(rows) ? rows[0] : rows;
      var remoteUpdatedAt = row && row.updated_at || null;
      var meta = getMeta();
      if (remoteUpdatedAt !== (meta.lastRemoteUpdatedAt || null)) return runSync(false);
    }).catch(function (err) {
      // A marker read is intentionally small. Full snapshot reconciliation remains available
      // through the retry path, and local data is never cleared on marker failure.
      if (state.dirty) scheduleSyncRetry();
    });
  }
  function beginPolling() {
    if (state.poll) clearInterval(state.poll);
    // The sync snapshot is protected by a device-checked RPC, so its payload table cannot
    // expose Postgres row events to the browser. Poll only its tiny version marker every 8s;
    // device presence itself is pushed live through the RLS-protected device table.
    state.pollCount = 0;
    state.poll = setInterval(function () {
      if (document.visibilityState !== 'hidden' && navigator.onLine && getSession()) {
        state.pollCount += 1;
        checkRemoteVersion();
        if (state.pollCount % 3 === 0 && state.panelOpen) {
          refreshMyDevices();
          if (state.profile && state.profile.role === 'admin') refreshAdminAccounts();
        }
      }
    }, 8000);
  }
  function clearPendingRemote() { state.queuedRemote = null; }
  function refreshAccountUI() {
    var logged = !!(getSession() && getSession().access_token);
    var auth = byId('sosCloudAuthFields'), logout = byId('sosCloudLogout'), login = byId('sosCloudLogin'), signup = byId('sosCloudSignup'), sync = byId('sosCloudSyncNow');
    var devices = byId('sosCloudDevicesPanel'), adminPanel = byId('sosCloudAdminPanel');
    if (auth) auth.hidden = logged;
    if (logout) logout.hidden = !logged;
    if (login) login.hidden = logged;
    if (signup) signup.hidden = logged;
    if (sync) sync.hidden = !(logged && state.profile && state.profile.approved === true && state.profile.access_suspended !== true && state.currentDeviceId && !state.deviceAccessRevoked);
    var resend = byId('sosCloudResendVerification');
    if (resend) resend.hidden = logged;
    if (devices) devices.hidden = !(logged && state.profile && state.profile.approved === true && state.profile.access_suspended !== true);
    if (adminPanel) adminPanel.hidden = !(logged && state.profile && state.profile.role === 'admin' && state.profile.approved === true && state.profile.access_suspended !== true);
    if (logged && state.profile && state.profile.access_suspended === true) { setStatus('دسترسی حساب تعلیق شده', 'error'); note('دسترسی این حساب تعلیق شده است. سوابق آموزشی حذف نشده‌اند؛ فقط مدیر اصلی می‌تواند دسترسی را بازگردانی کند.', true); }
    else if (logged && state.profile && state.profile.approved !== true) setStatus(state.profile.approval_status === 'rejected' ? 'درخواست رد شده' : 'در انتظار تأیید مدیر', 'warn');
    else if (logged) setStatus('حساب متصل', 'ok'); else setStatus('فقط روی این دستگاه', 'idle');
  }
  function logout() {
    stopRealtime(); stopDeviceHeartbeat(); clearStartupRetry(); if (state.adminRefreshDebounceTimer) clearTimeout(state.adminRefreshDebounceTimer); state.adminRefreshDebounceTimer = null; if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null; if (state.adminRefreshTimer) clearInterval(state.adminRefreshTimer); state.adminRefreshTimer = null; if (state.approvalCheckTimer) clearInterval(state.approvalCheckTimer); state.approvalCheckTimer = null;
    var c = getConfig(), s = getSession();
    var req = s ? fetch(c.url + '/auth/v1/logout', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + s.access_token } }).catch(function () {}) : Promise.resolve();
    return req.then(function () { localStorage.removeItem(SESSION_KEY); state.session = null; state.profile = null; state.currentDeviceId = null; state.dirty = false; refreshAccountUI(); setStatus('فقط روی این دستگاه', 'idle'); note('از حساب ابری خارج شدی؛ اطلاعات محلی این دستگاه پاک نشده است.'); });
  }
  function saveConfig() {
    var url = cleanUrl(byId('sosCloudUrl').value), key = (byId('sosCloudKey').value || '').trim();
    if (!/^https:\/\/[a-zA-Z0-9.-]+$/.test(url)) throw new Error('نشانی پروژه باید با https:// شروع شود.');
    if (key.length < 20) throw new Error('کلید عمومی پروژه کامل به نظر نمی‌رسد.');
    var prev = getConfig();
    if (prev.url !== url || prev.key !== key) { stopRealtime(); localStorage.removeItem(SESSION_KEY); localStorage.removeItem(META_KEY); }
    writeJSON(CONFIG_KEY, { url: url, key: key });
    refreshAccountUI(); note('تنظیمات پروژه ذخیره شد. حالا با همان حساب در همهٔ دستگاه‌ها وارد شو.');
  }
  function installApp() {
    if (state.installPrompt) {
      state.installPrompt.prompt();
      state.installPrompt.userChoice.then(function () { state.installPrompt = null; var b = byId('sosInstallApp'); if (b) b.hidden = true; });
    } else {
      var ua = navigator.userAgent || '';
      if (/iphone|ipad|ipod/i.test(ua)) note('برای نصب روی iPhone یا iPad، دکمهٔ Share را در Safari بزن و گزینهٔ Add to Home Screen را انتخاب کن.');
      else if (/android/i.test(ua)) note('در Chrome اندروید، منوی سه‌نقطه را باز کن و گزینهٔ Install app یا Add to Home screen را انتخاب کن.');
      else note('برای نصب، در Chrome یا Edge از منوی مرورگر گزینهٔ Install Study OS یا Apps را انتخاب کن.');
    }
  }
  function buildUI() {
    var css = document.createElement('style');
    css.textContent = '#sosCloudPill{position:fixed;z-index:9998;left:14px;bottom:14px;border:1px solid rgba(129,157,210,.32);background:rgba(17,27,46,.94);color:#eaf0ff;border-radius:999px;padding:9px 13px;display:flex;align-items:center;gap:8px;box-shadow:0 5px 24px rgba(0,0,0,.2);font:500 13px Tahoma,sans-serif;cursor:pointer}#sosCloudPill:focus-visible,#sosCloudPanel button:focus-visible{outline:2px solid #83baff;outline-offset:2px}.sos-cloud-dot{width:8px;height:8px;border-radius:50%;background:#8b96aa;display:inline-block}.sos-cloud-dot.ok{background:#55cf9c}.sos-cloud-dot.busy{background:#71baff;box-shadow:0 0 0 4px rgba(113,186,255,.13)}.sos-cloud-dot.warn{background:#e8bd69}.sos-cloud-dot.error{background:#ed7777}#sosCloudPanel{position:fixed;z-index:9999;left:12px;bottom:62px;width:min(370px,calc(100vw - 24px));max-height:82vh;overflow:auto;background:#111b2e;color:#ecf2ff;border:1px solid rgba(134,161,211,.28);border-radius:16px;padding:15px;box-shadow:0 16px 52px rgba(0,0,0,.36);font:13px/1.75 Tahoma,sans-serif;direction:rtl}#sosCloudPanel[hidden],#sosCloudChoice[hidden]{display:none}#sosCloudPanel h3{font-size:15px;margin:0 0 5px}#sosCloudPanel p{margin:4px 0 12px;color:#b9c5da}#sosCloudPanel label{display:block;margin:9px 0 3px;color:#cbd7ea}#sosCloudPanel input{display:block;width:100%;min-height:40px;padding:8px 10px;border-radius:9px;border:1px solid #354763;background:#0b1322;color:#fff;font:13px Tahoma,sans-serif;direction:ltr;text-align:left}#sosCloudPanel input:focus{outline:2px solid #679bdc;outline-offset:1px}#sosCloudPanel button{border:0;border-radius:9px;padding:9px 11px;background:#4979c7;color:white;font:600 12px Tahoma,sans-serif;cursor:pointer;min-height:38px}#sosCloudPanel button.secondary{background:#263752;color:#e5edff}#sosCloudPanel button:disabled{opacity:.55;cursor:wait}.sos-cloud-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.sos-cloud-note{margin-top:10px;padding:9px 10px;border-radius:9px;background:#1a2a43;color:#cbdaf1;overflow-wrap:anywhere}.sos-cloud-note.error{background:#3a222d;color:#ffd6dc}.sos-cloud-small{font-size:11px;color:#9eacc4;margin-top:10px}.sos-cloud-choice-title{font-weight:700;color:#fff;margin-bottom:4px}.sos-cloud-choice-copy{color:#becae0}.sos-cloud-choice-actions{display:grid;gap:7px;margin-top:10px}.sos-cloud-choice{padding:11px;margin-top:12px;border:1px solid #53698e;border-radius:11px;background:#192942}#sosCloudPanel .sos-cloud-top{display:flex;justify-content:space-between;align-items:center;gap:10px}#sosCloudPanel .sos-cloud-top button{min-height:30px;padding:4px 9px}#sosCloudPanel .sos-cloud-warning{color:#e9ca8b;font-size:11px;margin-top:8px}.sos-cloud-section{margin-top:13px;padding-top:12px;border-top:1px solid rgba(134,161,211,.2)}.sos-cloud-section h4{font-size:13px;margin:0 0 7px}.sos-cloud-device,.sos-cloud-account{display:grid;grid-template-columns:1fr auto;gap:4px 8px;padding:9px;margin-top:7px;border:1px solid #354763;border-radius:10px;background:#15243a}.sos-cloud-device small,.sos-cloud-account small{grid-column:1/-1;color:#aebdd4}.sos-cloud-device button,.sos-cloud-account button{font-size:11px;min-height:30px;padding:5px 8px}.sos-cloud-state{font-size:10px;color:#d9bd7a}.sos-cloud-state.online{color:#67d8a6}.sos-cloud-empty{font-size:12px;color:#9eacc4;padding:8px}.sos-cloud-admin-device{display:block!important;grid-column:1/-1!important;overflow-wrap:anywhere}@media(max-width:520px){#sosCloudPill{left:10px;bottom:10px;padding:8px 11px}#sosCloudPanel{left:8px;bottom:56px;width:calc(100vw - 16px);max-height:78vh}}';
    css.textContent += `
      /* V89: compact icon-only cloud control, consistent on desktop/tablet/phone. */
      #sosCloudPill { position:fixed!important; z-index:100007!important; left:14px!important; right:auto!important; bottom:14px!important; width:46px!important; min-width:46px!important; max-width:46px!important; height:46px!important; min-height:46px!important; padding:0!important; display:grid!important; place-items:center!important; border-radius:50%!important; background:rgba(17,27,46,.97)!important; border:1px solid rgba(129,157,210,.42)!important; color:#eaf0ff!important; box-shadow:0 5px 18px rgba(0,0,0,.24)!important; }
      #sosCloudPill .sos-cloud-glyph { display:flex!important; width:23px!important; height:23px!important; align-items:center!important; justify-content:center!important; }
      #sosCloudPill .sos-cloud-glyph svg { display:block!important; width:23px!important; height:23px!important; fill:none!important; stroke:currentColor!important; stroke-width:1.8!important; stroke-linecap:round!important; stroke-linejoin:round!important; }
      #sosCloudPill .sos-cloud-label { display:none!important; }
      #sosCloudPill .sos-cloud-dot { position:absolute!important; top:5px!important; right:5px!important; width:7px!important; height:7px!important; border:1px solid #111b2e!important; border-radius:50%!important; }
      @media(max-width:600px){ #sosCloudPill{left:10px!important;bottom:10px!important;width:42px!important;min-width:42px!important;max-width:42px!important;height:42px!important;min-height:42px!important;} }
    `;
    css.textContent += `
      /* V83: actual vector cloud glyph; tablet retains its own safe-area offset. */
      #sosCloudPill .sos-cloud-glyph { display:none; flex:0 0 21px; width:21px; height:21px; align-items:center; justify-content:center; }
      #sosCloudPill .sos-cloud-glyph svg { display:block; width:21px; height:21px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
      #sosCloudPill .sos-cloud-label { display:inline-block; line-height:1.25; }

    `;
    css.textContent += `
      /* V83: tablet class is based on touch + physical screen shape, not CSS viewport width alone. */
      html.sos-device-tablet #sosCloudPill {
        position:fixed !important; z-index:100007 !important;
        left:12px !important; right:auto !important;
        bottom:calc(84px + env(safe-area-inset-bottom,0px)) !important;
        display:inline-flex !important; align-items:center !important; justify-content:center !important;
        gap:8px !important; width:46px !important; min-width:46px !important; max-width:46px !important;
        min-height:46px !important; height:46px !important; padding:0 !important;
        box-sizing:border-box !important; border:1px solid rgba(129,157,210,.38) !important;
        border-radius:999px !important; background:rgba(17,27,46,.97) !important; color:#eaf0ff !important;
        box-shadow:0 5px 18px rgba(0,0,0,.22) !important; font:600 13px/1.25 system-ui,'Noto Naskh Arabic',Tahoma,sans-serif !important;
        direction:rtl !important; white-space:nowrap !important; transform:none !important; filter:none !important;
        touch-action:manipulation !important; -webkit-tap-highlight-color:transparent !important;
      }
      html.sos-device-tablet #sosCloudPill .sos-cloud-glyph { display:flex !important; flex:0 0 22px !important; width:22px !important; height:22px !important; }
      html.sos-device-tablet #sosCloudPill .sos-cloud-glyph svg { display:block !important; width:20px !important; height:20px !important; fill:none !important; stroke:currentColor !important; stroke-width:1.9 !important; stroke-linecap:round !important; stroke-linejoin:round !important; }
      html.sos-device-tablet #sosCloudPill .sos-cloud-dot { position:absolute!important;top:5px!important;right:5px!important;flex:0 0 7px!important;width:7px!important;height:7px!important;border-radius:50%!important; }
      html.sos-device-tablet #sosCloudPanel {
        position:fixed !important; z-index:100008 !important;
        left:12px !important; right:12px !important; bottom:calc(138px + env(safe-area-inset-bottom,0px)) !important;
        width:auto !important; max-width:460px !important; max-height:calc(100vh - 158px) !important;
        box-sizing:border-box !important; overflow:auto !important; overscroll-behavior:contain !important;
        -webkit-overflow-scrolling:touch !important; border-radius:16px !important;
      }
      html.sos-device-tablet #sosCloudPanel button { min-height:42px !important; border-radius:10px !important; white-space:normal !important; }
      html.sos-device-tablet #sosCloudPanel input { min-width:0 !important; max-width:100% !important; }
    `;
    css.textContent += `
      /* V89 final override: icon-only cloud button wins over all legacy V83 rules. */
      #sosCloudPill { display:grid!important; place-items:center!important; width:46px!important; min-width:46px!important; max-width:46px!important; height:46px!important; min-height:46px!important; padding:0!important; border-radius:50%!important; }
      #sosCloudPill .sos-cloud-glyph { display:flex!important; width:23px!important; height:23px!important; flex:0 0 23px!important; }
      #sosCloudPill .sos-cloud-label { display:none!important; }
      #sosCloudPill .sos-cloud-dot { position:absolute!important; top:5px!important; right:5px!important; width:7px!important; height:7px!important; flex:0 0 7px!important; }
      html.sos-device-tablet #sosCloudPill { display:grid!important; place-items:center!important; width:46px!important; min-width:46px!important; max-width:46px!important; height:46px!important; min-height:46px!important; padding:0!important; border-radius:50%!important; }
      html.sos-device-tablet #sosCloudPill .sos-cloud-glyph { display:flex!important; width:23px!important; height:23px!important; flex:0 0 23px!important; }
      html.sos-device-tablet #sosCloudPill .sos-cloud-label { display:none!important; }
      @media(max-width:600px){#sosCloudPill{width:42px!important;min-width:42px!important;max-width:42px!important;height:42px!important;min-height:42px!important}}
    `;
    css.textContent += "\n      /* v99: dedicated account/device management workspace, responsive and bilingual through the shared DOM translator. */\n      #sosCloudPanel{width:min(570px,calc(100vw - 24px))!important;max-height:min(86vh,900px)!important;padding:17px!important}\n      #sosCloudAdminPanel{display:grid;gap:12px}\n      #sosCloudAdminPanel[hidden]{display:none!important}\n      #sosCloudAdminPanel .sos-admin-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}\n      #sosCloudAdminPanel .sos-admin-heading h4{font-size:15px;margin:0 0 2px}\n      #sosCloudAdminPanel .sos-admin-heading p{margin:0;color:#9eacc4;font-size:11px}\n      #sosCloudAdminPanel .sos-admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}\n      #sosCloudAdminPanel .sos-admin-stat{min-width:0;padding:10px;border:1px solid rgba(134,161,211,.2);border-radius:12px;background:linear-gradient(145deg,#192a43,#142238);display:grid;gap:5px}\n      #sosCloudAdminPanel .sos-admin-stat-label{font-size:10px;color:#aab8cf}\n      #sosCloudAdminPanel .sos-admin-stat-value{font-size:22px;line-height:1.1;font-weight:800;color:#f1f5ff;font-variant-numeric:tabular-nums}\n      #sosCloudAdminPanel .sos-admin-toolbar{display:grid;grid-template-columns:1fr 1fr;gap:9px;padding:11px;border:1px solid rgba(134,161,211,.2);border-radius:14px;background:rgba(7,15,29,.46)}\n      #sosCloudAdminPanel .sos-admin-tabs{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:4px;border-radius:11px;background:#0d1728}\n      #sosCloudAdminPanel .sos-admin-tabs button{min-height:36px;padding:7px 9px;border:1px solid transparent;background:transparent!important;color:#9eacc4!important;font-size:11px!important}\n      #sosCloudAdminPanel .sos-admin-tabs button.active{background:#263b5d!important;border-color:rgba(126,161,220,.32);color:#fff!important}\n      #sosCloudAdminPanel .sos-admin-toolbar label{display:block;margin:0 0 4px;color:#aab8cf;font-size:10px}\n      #sosCloudAdminPanel .sos-admin-toolbar input,#sosCloudAdminPanel .sos-admin-toolbar select{width:100%;min-width:0;min-height:37px;padding:7px 9px;border:1px solid #354763;border-radius:9px;background:#0b1525;color:#edf3ff;font:inherit;font-size:11px}\n      #sosCloudAdminPanel .sos-admin-search-label{grid-column:1/-1}\n      #sosCloudAdminPanel .sos-admin-record-list{display:grid;gap:8px}\n      #sosCloudAdminPanel .sos-admin-record{display:grid;gap:9px;padding:12px;border:1px solid #344964;border-radius:13px;background:linear-gradient(145deg,#17263b,#122034);min-width:0}\n      #sosCloudAdminPanel .sos-admin-record-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}\n      #sosCloudAdminPanel .sos-admin-identity{display:grid;gap:3px;min-width:0}\n      #sosCloudAdminPanel .sos-admin-user-email,#sosCloudAdminPanel .sos-admin-device-name{font-size:12px;color:#f0f4ff;overflow-wrap:anywhere}\n      #sosCloudAdminPanel .sos-admin-user-meta{font-size:10px;color:#9fb0ca;overflow-wrap:anywhere}\n      #sosCloudAdminPanel .sos-admin-record-meta{display:flex;gap:7px 14px;flex-wrap:wrap;color:#aebdd4;font-size:10px}\n      #sosCloudAdminPanel .sos-admin-badge{flex:0 0 auto;padding:4px 8px;border:1px solid rgba(150,170,205,.18);border-radius:999px;background:#23334a;color:#cbd6e8;font-size:9px;font-weight:700}\n      #sosCloudAdminPanel .sos-admin-badge.success{background:rgba(44,139,102,.14);border-color:rgba(73,198,150,.22);color:#83e0bb}\n      #sosCloudAdminPanel .sos-admin-badge.warning{background:rgba(180,135,53,.13);border-color:rgba(224,183,94,.24);color:#f0ce84}\n      #sosCloudAdminPanel .sos-admin-badge.danger{background:rgba(179,66,82,.13);border-color:rgba(221,104,121,.24);color:#ffabb7}\n      #sosCloudAdminPanel .sos-admin-actions{display:flex;gap:7px;flex-wrap:wrap}\n      #sosCloudAdminPanel .sos-admin-actions button{min-height:32px;padding:6px 10px;font-size:10px}\n      #sosCloudAdminPanel .sos-admin-actions button.secondary{background:#2b3c58!important}\n      #sosCloudAdminPanel .sos-cloud-error{color:#ffb5bd}\n      #sosCloudAdminPanel [hidden]{display:none!important}\n      @media(max-width:600px){\n        #sosCloudPanel{width:calc(100vw - 16px)!important;max-height:82vh!important;left:8px!important;right:8px!important}\n        #sosCloudAdminPanel .sos-admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}\n        #sosCloudAdminPanel .sos-admin-toolbar{grid-template-columns:1fr}\n        #sosCloudAdminPanel .sos-admin-heading{align-items:flex-start}\n      }\n      html[dir=\"rtl\"] #sosCloudPanel,html[dir=\"rtl\"] #sosCloudPanel *{direction:rtl}\n      html[dir=\"ltr\"] #sosCloudPanel,html[dir=\"ltr\"] #sosCloudPanel *{direction:ltr}\n      html[dir=\"ltr\"] #sosCloudPanel input,html[dir=\"ltr\"] #sosCloudPanel select{direction:ltr;text-align:left}\n      html[dir=\"rtl\"] #sosCloudPanel input[type=\"email\"],html[dir=\"rtl\"] #sosCloudPanel input[type=\"password\"],html[dir=\"rtl\"] #sosCloudPanel input[type=\"url\"],html[dir=\"rtl\"] #sosCloudPanel input[type=\"search\"]{direction:ltr;text-align:left}\n";

    css.textContent += `
      /* v140: Cloud is a first-class workspace, not a floating mini-panel. */
      #sosCloudPill{display:none!important}
      #sosCloudWorkspace[hidden]{display:none!important}
      #sosCloudWorkspace{
        position:fixed!important;inset:0!important;z-index:1009000!important;
        display:grid!important;place-items:center!important;
        padding:calc(88px + env(safe-area-inset-top,0px)) 18px 22px!important;
        background:rgba(4,10,20,.76)!important;
        backdrop-filter:blur(13px)!important;-webkit-backdrop-filter:blur(13px)!important;
        direction:rtl!important;overflow:auto!important;
      }
      #sosCloudWorkspace .sos-cloud-workspace-shell{
        width:min(980px,100%)!important;max-height:100%!important;overflow:auto!important;
        border:1px solid rgba(151,177,208,.24)!important;border-radius:22px!important;
        background:linear-gradient(145deg,#17263a,#101b2c 68%,#172137)!important;
        box-shadow:0 28px 90px rgba(0,0,0,.42)!important;padding:clamp(12px,2vw,22px)!important;
      }
      #sosCloudWorkspace #sosCloudPanel{
        position:relative!important;inset:auto!important;left:auto!important;right:auto!important;bottom:auto!important;
        z-index:auto!important;width:100%!important;max-width:none!important;max-height:none!important;
        margin:0!important;overflow:visible!important;border-radius:16px!important;
      }
      @media(max-width:700px){
        #sosCloudWorkspace{padding:calc(72px + env(safe-area-inset-top,0px)) 9px max(12px,env(safe-area-inset-bottom))!important;}
        #sosCloudWorkspace .sos-cloud-workspace-shell{border-radius:17px!important;padding:10px!important;}
        #sosCloudWorkspace #sosCloudPanel{padding:13px!important;}
      }
    `;
    document.head.appendChild(css);
    var markup = '<button id="sosCloudPill" type="button" aria-expanded="false" aria-label="وضع همگام‌سازی"><span id="sosCloudDot" class="sos-cloud-dot"></span><span class="sos-cloud-glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7.2 18h9.6a4.4 4.4 0 0 0 .7-8.75 5.7 5.7 0 0 0-11.1 1.2A3.8 3.8 0 0 0 7.2 18Z"/></svg></span></button>' +
      '<section id="sosCloudPanel" hidden aria-label="همگام‌سازی ابری"><div class="sos-cloud-top"><div><h3>همگام‌سازی Study OS</h3><div id="sosCloudStatusText" class="sos-cloud-small">فقط روی این دستگاه</div></div><button id="sosCloudClose" class="secondary" type="button">بستن</button></div>' +
      '<p>تمام داده‌های آموزشی مشترک از جمله آزمون‌ها، پاسخ‌ها، شمارش تست، برنامه‌ها، تقویم، کارها، مرورها، جلسه‌های مطالعه، یادداشت‌های سریع و گزارش‌های وابسته بین دستگاه‌های تأییدشده همگام می‌شوند. تنظیمات ظاهری، قلم، اعلان‌ها و چیدمان هر دستگاه جداگانه باقی می‌مانند. هر حساب حداکثر سه دستگاه دارد.</p>' +
      '<label for="sosCloudUrl">نشانی پروژهٔ Supabase</label><input id="sosCloudUrl" inputmode="url" autocomplete="url" placeholder="https://your-project.supabase.co">' +
      '<label for="sosCloudKey">کلید عمومی (anon / publishable)</label><input id="sosCloudKey" type="password" autocomplete="off" placeholder="کلید عمومی پروژه">' +
      '<div class="sos-cloud-actions"><button id="sosCloudSaveConfig" type="button">ذخیرهٔ تنظیمات پروژه</button><button id="sosInstallApp" type="button" class="secondary">افزودن به صفحهٔ اصلی</button></div>' +
      '<div id="sosCloudAuthFields"><label for="sosCloudEmail">ایمیل حساب</label><input id="sosCloudEmail" type="email" autocomplete="username" placeholder="ایمیل حساب"><label for="sosCloudPassword">گذرواژه</label><input id="sosCloudPassword" type="password" autocomplete="current-password" placeholder="گذرواژه"><div class="sos-cloud-actions"><button id="sosCloudLogin" type="button">ورود</button><button id="sosCloudSignup" type="button" class="secondary">درخواست ساخت حساب</button><button id="sosCloudResendVerification" type="button" class="secondary" hidden>ارسال دوبارهٔ ایمیل تأیید</button><span class="sos-cloud-small" id="sosCloudInviteOnly">ساخت حساب پس از ثبت درخواست و تأیید مدیر اصلی فعال می‌شود.</span></div></div>' +
      '<div class="sos-cloud-actions"><button id="sosCloudSyncNow" type="button" hidden>همگام‌سازی همین حالا</button><button id="sosCloudLogout" type="button" class="secondary" hidden>خروج از حساب</button></div>' +
      '<section id="sosCloudDevicesPanel" class="sos-cloud-section" hidden><h4>دستگاه‌های این حساب · حداکثر ۳</h4><div id="sosCloudDeviceList"></div></section>' +
      '<section id="sosCloudAdminPanel" class="sos-cloud-section sos-cloud-admin-v99" hidden>' +
      '<div class="sos-admin-heading"><div><h4>مرکز مدیریت Study OS</h4><p>مدیریت حساب‌ها، درخواست‌های عضویت و اتصال دستگاه‌ها</p></div><button id="sosCloudAdminRefresh" type="button" class="secondary">به‌روزرسانی</button></div>' +
      '<div id="sosCloudAdminStats" class="sos-admin-stats"></div>' +
      '<div class="sos-admin-toolbar"><div class="sos-admin-tabs" role="tablist" aria-label="بخش مدیریت"><button type="button" class="active" data-admin-tab="accounts" aria-pressed="true">حساب‌ها و درخواست‌ها</button><button type="button" data-admin-tab="devices" aria-pressed="false">دستگاه‌ها</button></div>' +
      '<label class="sos-admin-search-label" for="sosCloudAdminSearch">جست‌وجو</label><input id="sosCloudAdminSearch" type="search" placeholder="ایمیل، نام دستگاه یا بخش فعال">' +
      '<div id="sosCloudAdminAccountFilterWrap"><label for="sosCloudAdminAccountFilter">وضعیت حساب</label><select id="sosCloudAdminAccountFilter"><option value="all">همهٔ حساب‌ها</option><option value="pending">در انتظار بررسی</option><option value="approved">تأییدشده</option><option value="suspended">دسترسی تعلیق‌شده</option><option value="rejected">ردشده</option></select></div>' +
      '<div id="sosCloudAdminDeviceFilterWrap" hidden><label for="sosCloudAdminDeviceFilter">وضعیت دستگاه</label><select id="sosCloudAdminDeviceFilter"><option value="all">همهٔ دستگاه‌ها</option><option value="online">آنلاین</option><option value="offline">آفلاین</option><option value="revoked">دسترسی لغوشده</option></select></div></div>' +
      '<div id="sosCloudAdminAccountArea" role="tabpanel"><div id="sosCloudAdminAccounts" class="sos-admin-record-list"></div></div>' +
      '<div id="sosCloudAdminDeviceArea" role="tabpanel" hidden><div id="sosCloudAdminDevices" class="sos-admin-record-list"></div></div>' +
      '</section>' +
      '<div id="sosCloudChoice" class="sos-cloud-choice" hidden></div><div id="sosCloudNote" class="sos-cloud-note">هنوز به فضای ابری وصل نشده‌ای.</div>' +
      '<div class="sos-cloud-warning">فقط کلید عمومی پروژه را وارد کن؛ کلید service_role محرمانه است و نباید در برنامه قرار بگیرد.</div>' +
      '<div class="sos-cloud-small">هر حساب حداکثر سه دستگاه ثبت‌شده دارد. ساخت حساب با درخواست انجام می‌شود و فعال‌شدن فضای ابری به تأیید مدیر اصلی وابسته است. تغییرات هنگام آفلاین روی دستگاه می‌مانند و پس از برگشت اتصال دوباره ارسال می‌شوند.</div></section>';
    document.body.insertAdjacentHTML('beforeend', markup);
    byId('sosCloudPill').onclick = function () { showPanel(!state.panelOpen); };
    byId('sosCloudClose').onclick = function () { showPanel(false); };
    byId('sosCloudSaveConfig').onclick = function () { try { saveConfig(); } catch (e) { note(e.message, true); } };
    byId('sosCloudLogin').onclick = function () { setBusy(true); login().catch(function (e) { note('ورود انجام نشد: ' + e.message, true); }).then(function () { setBusy(false); }); };
    byId('sosCloudResendVerification').onclick = function () { setBusy(true); resendVerification().catch(function (e) { note('ارسال ایمیل تأیید انجام نشد: ' + e.message, true); }).then(function () { setBusy(false); }); };
     byId('sosCloudSignup').onclick = function () { setBusy(true); signup().catch(function (e) { note('ثبت درخواست انجام نشد: ' + e.message, true); }).then(function () { setBusy(false); }); };
    byId('sosCloudDeviceList').addEventListener('click', handleAccountPanelClick);
    byId('sosCloudAdminPanel').addEventListener('click', handleAccountPanelClick);
    byId('sosCloudAdminSearch').addEventListener('input', function () { renderAdminAccounts(state.adminUsers, state.adminDevices); });
    byId('sosCloudAdminAccountFilter').addEventListener('change', function () { renderAdminAccounts(state.adminUsers, state.adminDevices); });
    byId('sosCloudAdminDeviceFilter').addEventListener('change', function () { renderAdminAccounts(state.adminUsers, state.adminDevices); });
    byId('sosCloudAdminRefresh').onclick = refreshAdminAccounts;
    byId('sosCloudSyncNow').onclick = function () { runSync(true); };
    byId('sosCloudLogout').onclick = logout;
    byId('sosInstallApp').onclick = installApp;
    var c = getConfig(); if (c.url) byId('sosCloudUrl').value = c.url; if (c.key) byId('sosCloudKey').value = c.key;
    refreshAccountUI();
  }
  function installHooks() {
    ['pointerdown','keydown','input','touchstart','wheel'].forEach(function (type) {
      document.addEventListener(type, function () { state.lastInteractionAt = Date.now(); }, true);
    });
    var originalSet = Storage.prototype.setItem;
    var originalRemove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (key, value) {
      originalSet.call(this, key, value);
      if (this === localStorage && !state.applying && DATA_KEYS.indexOf(String(key)) !== -1) queueSync();
    };
    Storage.prototype.removeItem = function (key) {
      originalRemove.call(this, key);
      if (this === localStorage && !state.applying && DATA_KEYS.indexOf(String(key)) !== -1) queueSync();
    };
    window.addEventListener('storage', function (event) {
      if (event.storageArea !== localStorage) return;
      if (event.key && DATA_KEYS.indexOf(String(event.key)) !== -1) { queueSync(); return; }
      if (event.key === SESSION_KEY) {
        var latestSession = getSession();
        if (latestSession && latestSession.access_token) {
          state.session = latestSession;
          if (state.realtime && state.realtime.readyState === 1 && state.realtimeTopic) {
            try { state.realtime.send(JSON.stringify({ topic: state.realtimeTopic, event: 'access_token', payload: { access_token: latestSession.access_token }, ref: String(Date.now()), join_ref: state.joinRef || null })); } catch (e) {}
          }
          refreshAccountUI();
          if (!state.profile) startSync(false).catch(function () {});
        } else {
          state.session = null; state.profile = null; state.currentDeviceId = null;
          stopRealtime(); stopDeviceHeartbeat(); clearStartupRetry();
          if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null;
          if (state.poll) clearInterval(state.poll); state.poll = null;
          if (state.approvalCheckTimer) clearInterval(state.approvalCheckTimer); state.approvalCheckTimer = null;
          refreshAccountUI(); setStatus('فقط روی این دستگاه', 'idle');
        }
      }
    });
    window.addEventListener('offline', function () { state.dirty = true; setMeta({ dirty: true }); setStatus('آفلاین؛ تغییرات روی همین دستگاه محفوظ‌اند', 'warn'); if (state.syncRetryTimer) clearTimeout(state.syncRetryTimer); state.syncRetryTimer = null; });
    window.addEventListener('online', function () { if (getSession()) { state.syncRetryAttempt = 0; note('اینترنت وصل شد؛ اتصال حساب، دستگاه و تغییرات معوق دوباره بررسی می‌شوند.'); startSync(false).catch(function () {}); } });
    window.addEventListener('beforeinstallprompt', function (event) { event.preventDefault(); state.installPrompt = event; var b = byId('sosInstallApp'); if (b) b.textContent = 'نصب Study OS'; });
    window.addEventListener('appinstalled', function () { state.installPrompt = null; note('Study OS به صفحهٔ اصلی اضافه شد.'); });
    document.addEventListener('visibilitychange', function () { if (getSession() && navigator.onLine) { heartbeatDevice(); if (document.visibilityState === 'visible') startSync(false).catch(function () {}); } });
  }
  function registerWorker() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js?v=143', { scope: './' }).catch(function (err) { console.warn('Study OS offline setup:', err); }); });
    }
  }
  function captureAuthCallback() {
    // Supabase email-confirmation links may return an implicit-flow token in the URL fragment.
    // Persist only the standard session fields, then remove tokens from the visible address bar.
    var hash = String(window.location.hash || '').replace(/^#/, '');
    if (!hash) return null;
    var params;
    try { params = new URLSearchParams(hash); } catch (e) { return null; }
    var authError = params.get('error_description') || params.get('error');
    if (authError) { try { localStorage.setItem('studyOSCloudAuthCallbackErrorV79', String(authError).slice(0, 500)); } catch (e) {} }
    var access = params.get('access_token');
    if (!access) return null;
    var expiresIn = Math.max(60, Number(params.get('expires_in')) || 3600);
    var user = null;
    try {
      var parts = access.split('.');
      if (parts.length >= 2) {
        var payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        user = JSON.parse(decodeURIComponent(escape(atob(payload))));
      }
    } catch (e) { user = null; }
    var session = {
      access_token: access,
      refresh_token: params.get('refresh_token') || null,
      token_type: params.get('token_type') || 'bearer',
      expires_at: Date.now() + expiresIn * 1000,
      user: user ? { id: user.sub || null, email: user.email || null } : null
    };
    writeJSON(SESSION_KEY, session);
    try { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); } catch (e) {}
    return session;
  }
  function init() {
    captureAuthCallback();
    buildUI();
    var callbackError = localStorage.getItem('studyOSCloudAuthCallbackErrorV79');
    if (callbackError) { note('تأیید ایمیل کامل نشد: ' + callbackError, true); localStorage.removeItem('studyOSCloudAuthCallbackErrorV79'); }
    installHooks(); registerWorker();
    if (getSession()) {
      state.session = getSession();
      if (navigator.onLine) startSync(false);
      else setStatus('آفلاین؛ اطلاعات محلی محفوظ است', 'warn');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.StudyOSCloudV108 = {
    openCloudPanel: function () {
      // v141: mount the panel in its own visible workspace before opening it.
      try {
        if (!byId('sosCloudPanel')) buildUI();
        var panel = byId('sosCloudPanel');
        if (!panel) return false;
        var workspace = ensureCloudWorkspace();
        var mount = byId('sosCloudWorkspaceMount');
        if (!workspace || !mount) return false;
        if (panel.parentElement !== mount) mount.appendChild(panel);
        var management = byId('sosManagementWorkspace');
        if (management) management.hidden = true;
        workspace.hidden = false;
        workspace.removeAttribute('hidden');
        workspace.style.removeProperty('display');
        showPanel(true);
        panel.hidden = false;
        panel.removeAttribute('hidden');
        panel.style.removeProperty('display');
        panel.style.removeProperty('visibility');
        panel.scrollTop = 0;
        var close = byId('sosCloudClose');
        if (close) close.focus({preventScroll:true});
        return true;
      } catch (error) {
        console.error('Study OS Cloud Space could not open:', error);
        return false;
      }
    },
    installApp: installApp,
    openAdminConsole: function () {
      // v142: Admin shares the same visible Cloud workspace, never the hidden legacy mini-panel.
      var api = window.StudyOSCloudV108;
      if (!api || typeof api.openCloudPanel !== 'function' || !api.openCloudPanel()) return false;
      state.adminTab = 'accounts';
      refreshAccountUI();
      if (state.profile && state.profile.role === 'admin' && state.profile.approved === true && state.profile.access_suspended !== true) {
        var adminPanel = byId('sosCloudAdminPanel');
        if (adminPanel) adminPanel.hidden = false;
        refreshAdminAccounts();
        byId('sosCloudAdminPanel')?.scrollIntoView({block:'nearest'});
      } else if (!getSession()) {
        note('برای مدیریت حساب‌ها ابتدا با حساب مدیر اصلی وارد شو. درخواست‌های عضویت پس از ورود مدیر در همین صفحه نمایش داده می‌شوند.');
      } else if (!state.profile) {
        note('در حال بررسی دسترسی مدیریت هستیم. چند لحظه دیگر دوباره امتحان کن.');
      } else {
        note('این حساب دسترسی مدیریت ندارد. برای دسترسی مدیریتی باید با حساب مدیر اصلی وارد شوی.');
      }
      return true;
    }
  };
})();
