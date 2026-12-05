/* Study OS v174 — route-lazy Music workspace; playback remains owned by StudyOSMediaV93. */
(() => {
  'use strict';
  if (window.StudyOSMusicModuleV174) return;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isFa = () => (document.documentElement.lang || 'fa').toLowerCase().startsWith('fa');
  const tr = (fa, en) => isFa() ? fa : en;
  const media = () => window.StudyOSMediaV93 || null;
  let playerFrame = null;
  let persistentHost = null;
  const options = [
    ['quietLatest', 'تازه‌ترین موسیقی تمرکز', 'Latest focus music'],
    ['quietNoVocals', 'تمرکز بدون آواز', 'Focus without vocals'],
    ['quietClassic', 'موسیقی آرام برای تمرکز', 'Calm music for focus'],
    ['quietThinking', 'موسیقی Ambient برای تفکر', 'Ambient music for thinking'],
    ['custom', 'پیوند دلخواه YouTube', 'Custom YouTube link']
  ];
  function ensurePlayerHost() {
    if (persistentHost && persistentHost.isConnected) return persistentHost;
    persistentHost = document.getElementById('s174PlayerPersistentHost');
    if (!persistentHost) {
      persistentHost = document.createElement('div');
      persistentHost.id = 's174PlayerPersistentHost';
      persistentHost.setAttribute('aria-hidden', 'true');
      document.body.appendChild(persistentHost);
    }
    return persistentHost;
  }
  function stashPlayer() {
    const current = $('v93PlayerFrame');
    if (current) playerFrame = current;
    if (playerFrame) ensurePlayerHost().appendChild(playerFrame);
  }
  function render() {
    const panel = $('sPanel');
    const api = media();
    if (!panel || !api?.getSnapshot) return false;
    const prefs = api.getSnapshot();
    panel.innerHTML = `
      <section class="s174-page" data-service="music">
        <header class="s174-hero"><div><span class="s174-eyebrow">STUDY OS · FOCUS AUDIO</span><h1>${tr('موسیقی و تمرکز', 'Music & Focus')}</h1><p>${tr('موسیقی پس‌زمینه را برای جلسهٔ مطالعه تنظیم کن. پخش فقط با اقدام خودت آغاز می‌شود و دسترسی به YouTube به شبکه و سرویس مقصد بستگی دارد.', 'Set background audio for a study session. Playback starts only after your action, and YouTube availability depends on your network and the destination service.')}</p></div></header>
        <div class="s174-grid">
          <section class="s174-panel">
            <h2>${tr('پخش موسیقی', 'Music playback')}</h2>
            <p>${tr('یکی از فهرست‌های پیشنهادی را انتخاب کن یا پیوند و شناسهٔ ویدئو/فهرست خودت را وارد کن.', 'Choose a suggested playlist or enter your own YouTube video or playlist link.')}</p>
            <div class="s174-divider"></div>
            <label class="s174-field" for="s174Playlist">${tr('فهرست پخش', 'Playlist')}</label>
            <select class="s174-control" id="s174Playlist">${options.map(([key, fa, en]) => `<option value="${key}" ${prefs.playlist === key ? 'selected' : ''}>${tr(fa, en)}</option>`).join('')}</select>
            <label class="s174-field" id="s174CustomWrap" for="s174Custom" ${prefs.playlist === 'custom' ? '' : 'hidden'}>${tr('پیوند یا شناسهٔ YouTube', 'YouTube link or ID')}<input class="s174-control" id="s174Custom" type="text" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/watch?v=…" value="${esc(prefs.customPlaylist || '')}"></label>
            <label class="s174-field" for="s174MusicVolume">${tr('بلندی موسیقی', 'Music volume')}</label>
            <div class="s174-range-row"><input id="s174MusicVolume" type="range" min="0" max="100" step="1" value="${Number(prefs.musicVolume) || 0}"><output id="s174MusicVolumeValue">${Number(prefs.musicVolume) || 0}%</output></div>
            <div class="s174-action-row"><button class="s174-button primary" id="s174Play" type="button">${tr('شروع پخش', 'Play')}</button><button class="s174-button" id="s174Pause" type="button">${tr('توقف', 'Pause')}</button><button class="s174-button" id="s174OpenExternal" type="button">${tr('بازکردن در YouTube', 'Open YouTube')}</button></div>
            <div class="s174-player-frame" id="s174PlayerMount"><div class="s174-player-placeholder">${tr('پس از شروع پخش، ویدئوی انتخاب‌شده اینجا نمایش داده می‌شود.', 'The selected video appears here after playback starts.')}</div></div>
            <div class="s174-status" id="s174MusicStatus" role="status">${tr('هنوز پخشی شروع نشده است.', 'Playback has not started yet.')}</div>
          </section>
          <section class="s174-panel">
            <h2>${tr('هشدار زمان‌سنج', 'Timer alert')}</h2>
            <p>${tr('نوع و بلندی صدای هشدار پایان جلسه را جدا از موسیقی تنظیم کن.', 'Choose the timer completion sound and volume independently from music.')}</p>
            <div class="s174-divider"></div>
            <label class="s174-field" for="s174AlertTone">${tr('نوع هشدار', 'Alert tone')}</label>
            <select id="s174AlertTone" class="s174-control"><option value="bright">${tr('زنگ روشن', 'Bright')}</option><option value="soft">${tr('ملایم', 'Soft')}</option><option value="playful">${tr('شاد و پرتحرک', 'Playful')}</option></select>
            <label class="s174-field" for="s174AlertVolume">${tr('بلندی هشدار', 'Alert volume')}</label>
            <div class="s174-range-row"><input id="s174AlertVolume" type="range" min="20" max="100" step="1" value="${Number(prefs.alertVolumePercent) || 20}"><output id="s174AlertVolumeValue">${Number(prefs.alertVolumePercent) || 20}%</output></div>
            <button class="s174-button full" id="s174TestAlert" type="button">${tr('آزمایش صدای هشدار', 'Test alert sound')}</button>
            <div class="s174-note" style="margin-top:14px">${tr('ترجیحات موسیقی و هشدار فقط در حافظهٔ محلی همین دستگاه ذخیره می‌شوند و وارد همگام‌سازی ابری نمی‌شوند.', 'Music and alert preferences are stored locally on this device and are not included in cloud synchronization.')}</div>
          </section>
        </div>
        <div class="s174-note">${tr('اگر پخش توکار در دسترس نبود، گزینهٔ «بازکردن در YouTube» را امتحان کن. Study OS محدودیت شبکه یا دسترسی سرویس مقصد را دور نمی‌زند.', 'If embedded playback is unavailable, use “Open YouTube”. Study OS does not bypass network restrictions or destination-service access controls.')}</div>
      </section>`;

    const legacyPlayerFrame = $('v93PlayerFrame');
    if (legacyPlayerFrame) playerFrame = legacyPlayerFrame;
    const playerMount = $('s174PlayerMount');
    if (playerFrame && playerMount) playerMount.replaceChildren(playerFrame);

    const playlist = $('s174Playlist'), custom = $('s174Custom');
    const updatePlaylist = () => {
      $('s174CustomWrap').hidden = playlist.value !== 'custom';
      api.selectPlaylist?.(playlist.value, custom?.value || '');
    };
    playlist.onchange = updatePlaylist;
    custom.onchange = updatePlaylist;
    custom.oninput = () => api.selectPlaylist?.('custom', custom.value);
    $('s174AlertTone').value = prefs.alertTone || 'bright';
    $('s174MusicVolume').oninput = event => {
      const value = api.setMusicVolume(event.target.value);
      $('s174MusicVolumeValue').textContent = `${value}%`;
    };
    $('s174AlertVolume').oninput = event => {
      const value = api.setAlertVolume(event.target.value);
      $('s174AlertVolumeValue').textContent = `${value}%`;
    };
    $('s174AlertTone').onchange = event => api.setAlertTone(event.target.value);
    $('s174Play').onclick = () => {
      const result = api.play(playlist.value, custom.value);
      const status = $('s174MusicStatus');
      status.textContent = result.ok ? tr('درخواست پخش به YouTube فرستاده شد؛ ممکن است به اجازهٔ مرورگر نیاز باشد.', 'Playback was requested from YouTube; your browser may ask for permission.') : tr('شناسه یا پیوند YouTube معتبر نیست.', 'The YouTube link or ID is invalid.');
      status.classList.toggle('error', !result.ok);
    };
    $('s174Pause').onclick = () => { api.pause(); $('s174MusicStatus').textContent = tr('درخواست توقف پخش ارسال شد.', 'Pause was requested.'); };
    $('s174OpenExternal').onclick = () => { const result = api.openExternally(); $('s174MusicStatus').textContent = result ? tr('پیوند YouTube باز شد.', 'YouTube link opened.') : tr('پیوند معتبر برای بازکردن وجود ندارد.', 'There is no valid link to open.'); };
    $('s174TestAlert').onclick = () => api.testAlert();
    return true;
  }
  window.StudyOSMusicModuleV174 = Object.freeze({ version: 174, render, stashPlayer });
  window.addEventListener('studyos:routechange', event => {
    if (event.detail?.module?.id !== 'music') stashPlayer();
  });
  document.addEventListener('studyos:language-changed', () => {
    if (window.StudyOSAppShellV148?.getCurrentModule?.()?.id === 'music') render();
  });
})();
