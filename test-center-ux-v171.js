/* Study OS v171 — Test Center interaction and accessibility layer.
 * Presentation-only enhancement: does not own, migrate or write study data.
 */
(() => {
  'use strict';
  if (window.StudyOSTestCenterUXV171) return;

  const $ = id => document.getElementById(id);
  const stateOf = card => {
    if (!card) return { answered:false, blank:true, wrong:false, marked:false, important:false, correct:false };
    const selected = !!card.querySelector('.opt.selected, [data-a].selected');
    const wrong = card.classList.contains('wrong') || !!card.querySelector('.opt.answer-wrong, [data-a].answer-wrong');
    const correct = card.classList.contains('answer-correct-state');
    const answered = selected || wrong || correct || card.classList.contains('answered-ungraded');
    return {
      answered,
      blank: !answered,
      wrong,
      marked: card.classList.contains('marked-for-review'),
      important: card.classList.contains('important'),
      correct
    };
  };

  let refreshQueued = false;
  let questionObserver = null;
  let workspaceObserver = null;
  let mapRoot = null;
  let saveLabel = null;

  function create(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function ensureSaveState() {
    const head = document.querySelector('#answerWorkspace .answer-workspace-head');
    if (!head || head.querySelector('.tc-v171-save-state')) return;
    const state = create('span', 'tc-v171-save-state');
    state.setAttribute('role', 'status');
    state.setAttribute('aria-live', 'polite');
    const dot = create('i', 'tc-v171-save-dot');
    saveLabel = create('span', 'tc-v171-save-label', 'ذخیرهٔ خودکار محلی فعال');
    state.append(dot, saveLabel);
    head.append(state);
  }

  function ensureKeyboardHelp() {
    const toolbar = $('answerToolbar');
    if (!toolbar || document.querySelector('.tc-v171-keyboard-help')) return;
    const details = create('details', 'tc-v171-keyboard-help');
    const summary = create('summary', '', 'راهنمای میان‌برها');
    const content = create('div', 'tc-v171-keyboard-list');
    const rows = [
      ['۱ تا ۴', 'ثبت گزینه'], ['Space', 'سؤال بعدی'], ['←', 'سؤال بعدی'], ['→', 'سؤال قبلی'],
      ['I', 'علامت مهم'], ['O', 'برای مرور'], ['Delete', 'پاک‌کردن پاسخ'], ['Esc', 'خروج از تمام‌صفحه']
    ];
    rows.forEach(([key, label]) => {
      const item = create('span', 'tc-v171-key-help-item');
      item.append(create('kbd', '', key), create('span', '', label));
      content.append(item);
    });
    details.append(summary, content);
    toolbar.parentNode.insertBefore(details, toolbar.nextSibling);
  }

  function ensureQuestionMap() {
    const workspace = $('answerWorkspace');
    const grid = $('questions');
    if (!workspace || !grid) return;
    if (!grid.dataset.tcMapClickBound) {
      grid.dataset.tcMapClickBound = 'true';
      grid.addEventListener('click', event => {
        if (event.target.closest('.opt, [data-daily-mark]')) scheduleRefresh();
      }, true);
    }
    if (workspace.querySelector('.tc-v171-question-map')) {
      mapRoot = workspace.querySelector('.tc-v171-question-map');
      return;
    }
    mapRoot = create('section', 'tc-v171-question-map');
    mapRoot.setAttribute('aria-label', 'نقشهٔ سؤال‌های آزمون');
    mapRoot.innerHTML = [
      '<div class="tc-v171-map-head">',
      '  <div class="tc-v171-map-title">',
      '    <strong>نقشهٔ سؤال‌ها</strong>',
      '    <span class="tc-v171-map-summary" data-tc-summary>هنوز سؤالی نمایش داده نشده است</span>',
      '  </div>',
      '  <div class="tc-v171-map-progress" aria-hidden="true"><span data-tc-progress></span></div>',
      '</div>',
      '<nav class="tc-v171-question-nav" aria-label="رفتن مستقیم به سؤال"></nav>',
      '<div class="tc-v171-map-legend" aria-label="راهنمای وضعیت سؤال‌ها">',
      '  <span data-state="answered">پاسخ‌داده‌شده</span>',
      '  <span data-state="blank">نزده</span>',
      '  <span data-state="wrong">غلط</span>',
      '  <span data-state="marked">برای مرور</span>',
      '  <span data-state="important">مهم</span>',
      '</div>'
    ].join('');
    grid.parentNode.insertBefore(mapRoot, grid);

    mapRoot.addEventListener('click', event => {
      const button = event.target.closest('[data-target-question]');
      if (!button) return;
      const n = Number(button.dataset.targetQuestion);
      if (!Number.isInteger(n)) return;
      const card = grid.querySelector(`[data-q-card="${n}"]`);
      if (!card) return;
      try { card.focus({ preventScroll:true }); } catch (_) { card.focus(); }
      card.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'center', inline:'nearest' });
    });
  }

  function refreshQuestionMap() {
    const grid = $('questions');
    if (!grid || !mapRoot) return;
    const nav = mapRoot.querySelector('.tc-v171-question-nav');
    const summary = mapRoot.querySelector('[data-tc-summary]');
    const progress = mapRoot.querySelector('[data-tc-progress]');
    if (!nav || !summary || !progress) return;

    const cards = Array.from(grid.querySelectorAll('[data-q-card]'));
    if (!cards.length) {
      nav.replaceChildren();
      summary.textContent = 'در این نما سؤالی برای نمایش وجود ندارد';
      progress.style.width = '0%';
      return;
    }

    let answered = 0, blank = 0, wrong = 0, marked = 0, important = 0;
    let currentNumber = null;
    const fragment = document.createDocumentFragment();
    for (const card of cards) {
      const n = Number(card.dataset.qCard);
      const state = stateOf(card);
      card.setAttribute('role', 'listitem');
      if (state.answered) answered++;
      if (state.blank) blank++;
      if (state.wrong) wrong++;
      if (state.marked) marked++;
      if (state.important) important++;
      if (card.classList.contains('kbd-current-v58') || card.getAttribute('aria-current') === 'true' || card === document.activeElement) currentNumber = n;

      const chip = create('button', 'tc-v171-q-chip', n);
      chip.type = 'button';
      chip.dataset.targetQuestion = String(n);
      const primaryState = state.wrong ? 'wrong' : state.answered ? 'answered' : 'blank';
      chip.dataset.state = primaryState;
      chip.dataset.marked = String(state.marked);
      chip.dataset.important = String(state.important);
      chip.classList.toggle('is-answered', primaryState === 'answered');
      chip.classList.toggle('is-blank', primaryState === 'blank');
      chip.classList.toggle('is-wrong', primaryState === 'wrong');
      chip.classList.toggle('is-marked', state.marked);
      chip.classList.toggle('is-important', state.important);
      chip.classList.toggle('is-correct', state.correct);
      chip.setAttribute('aria-label', `رفتن به سؤال ${n}${state.answered ? '، پاسخ داده شده' : '، بدون پاسخ'}${state.wrong ? '، غلط' : ''}${state.marked ? '، علامت‌گذاری برای مرور' : ''}${state.important ? '، مهم' : ''}`);
      chip.setAttribute('aria-current', 'false');
      fragment.append(chip);

      card.querySelectorAll('[data-a]').forEach(option => {
        option.setAttribute('aria-pressed', String(option.classList.contains('selected')));
      });
    }
    nav.replaceChildren(fragment);
    if (currentNumber != null) nav.querySelector(`[data-target-question="${currentNumber}"]`)?.setAttribute('aria-current', 'true');
    const percent = cards.length ? Math.round(answered / cards.length * 100) : 0;
    summary.textContent = `${answered} از ${cards.length} پاسخ داده شده · ${blank} نزده${wrong ? ` · ${wrong} غلط` : ''}`;
    progress.style.width = `${percent}%`;
    mapRoot.dataset.progress = String(percent);
    mapRoot.dataset.markedCount = String(marked);
    mapRoot.dataset.importantCount = String(important);
  }

  function scheduleRefresh() {
    if (refreshQueued) return;
    refreshQueued = true;
    const run = () => { refreshQueued = false; refreshQuestionMap(); syncWorkspaceState(); };
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(run);
    else Promise.resolve().then(run);
  }

  function syncWorkspaceState() {
    const workspace = $('answerWorkspace');
    if (!workspace) return;
    const fullscreen = workspace.classList.contains('answer-fullscreen');
    const button = $('toggleAnswerFullscreen');
    if (button) {
      button.setAttribute('aria-pressed', String(fullscreen));
      button.setAttribute('aria-label', fullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه');
      button.title = fullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه';
    }
  }

  function setSavedStatus(message, state = 'saved') {
    const node = document.querySelector('.tc-v171-save-state');
    if (!node) return;
    node.dataset.state = state;
    if (saveLabel) saveLabel.textContent = message;
    else node.querySelector('.tc-v171-save-label')?.replaceChildren(document.createTextNode(message));
  }

  function enhance() {
    const examArea = $('examArea');
    const workspace = $('answerWorkspace');
    if (!examArea || !workspace) return false;
    examArea.classList.add('tc-v171-exam-area');
    workspace.classList.add('tc-v171-workspace');

    const examHeader = examArea.querySelector(':scope > .row');
    examHeader?.classList.add('tc-v171-exam-header');
    const stats = $('examArea')?.querySelector('.stats');
    stats?.setAttribute('aria-label', 'خلاصهٔ پیشرفت آزمون');
    const timer = Array.from(examArea.children).find(node => node.classList?.contains('card') && node.querySelector('#timerDisplay'));
    timer?.classList.add('tc-v171-timer-panel');

    const toolbar = $('answerToolbar');
    toolbar?.setAttribute('role', 'toolbar');
    toolbar?.setAttribute('aria-label', 'فیلترها و ابزارهای پاسخ‌برگ');
    $('questions')?.setAttribute('role', 'list');
    $('questions')?.setAttribute('aria-label', 'سؤال‌های آزمون');
    $('answerKey')?.setAttribute('aria-label', 'کلید پاسخ سؤال‌ها');

    ensureSaveState();
    ensureKeyboardHelp();
    ensureQuestionMap();
    refreshQuestionMap();
    syncWorkspaceState();

    if (!questionObserver && $('questions') && typeof MutationObserver !== 'undefined') {
      questionObserver = new MutationObserver(scheduleRefresh);
      questionObserver.observe($('questions'), { childList:true, subtree:true, attributes:true, attributeFilter:['class'] });
    }
    if (!workspaceObserver && workspace && typeof MutationObserver !== 'undefined') {
      workspaceObserver = new MutationObserver(syncWorkspaceState);
      workspaceObserver.observe(workspace, { attributes:true, attributeFilter:['class'] });
    }
    return true;
  }

  function init() {
    if (!enhance()) return;
    window.addEventListener('studyos:test-center:data-changed', () => setSavedStatus('ذخیره شد روی این دستگاه', 'saved'));
    window.addEventListener('studyos:cloud-data-updated', event => {
      const changed = Array.isArray(event.detail?.changedKeys) ? event.detail.changedKeys : [];
      if (changed.includes('pasokhBargDigitalV2')) setSavedStatus('دادهٔ آزمون از فضای ابری به‌روزرسانی شد', 'updated');
    });
    window.addEventListener('pasokh-open-exam', () => { enhance(); scheduleRefresh(); });
    document.addEventListener('click', event => {
      if (event.target.closest('#showAll,#showWrong,#showBlank,#showImportant,[data-open]')) scheduleRefresh();
    }, true);
    document.addEventListener('focusin', event => {
      if (event.target.closest('#questions [data-q-card]')) scheduleRefresh();
    }, true);
    document.addEventListener('studyos:language-changed', scheduleRefresh);
  }

  window.StudyOSTestCenterUXV171 = Object.freeze({
    version: '180.0.0',
    stateOf,
    enhance,
    refreshQuestionMap,
    scheduleRefresh,
    syncWorkspaceState
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();
