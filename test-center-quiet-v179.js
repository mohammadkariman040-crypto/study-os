/* Study OS v179 — quiet Test Center actions.
 * Presentation-only layer. The existing owner button still performs the
 * validated V167 note command; this module only relocates its entry point.
 */
(() => {
  'use strict';
  if (window.StudyOSTestCenterQuietV179) return;

  const $ = id => document.getElementById(id);
  let lastQuestionNumber = null;
  let questionObserver = null;

  function questionCards() {
    const grid = $('questions');
    return grid ? Array.from(grid.querySelectorAll('[data-q-card]')) : [];
  }

  function currentCard() {
    const cards = questionCards();
    if (!cards.length) return null;

    const focused = document.activeElement?.closest?.('#questions [data-q-card]');
    if (focused && cards.includes(focused)) return focused;

    const keyboardCurrent = cards.find(card =>
      card.classList.contains('kbd-current-v58') || card.getAttribute('aria-current') === 'true'
    );
    if (keyboardCurrent) return keyboardCurrent;

    if (lastQuestionNumber != null) {
      const previous = cards.find(card => Number(card.dataset.qCard) === Number(lastQuestionNumber));
      if (previous) return previous;
    }
    return cards[0];
  }

  function updateNoteButton() {
    const button = $('tcV179QuestionNoteButton');
    if (!button) return;
    const card = currentCard();
    const noteAction = card?.querySelector('[data-question-note]');
    const questionNumber = card ? Number(card.dataset.qCard) : null;
    const hasNote = !!noteAction?.classList.contains('has-note');

    button.disabled = !noteAction;
    button.dataset.hasNote = String(hasNote);
    button.dataset.questionNumber = questionNumber == null ? '' : String(questionNumber);
    button.textContent = hasNote ? 'ویرایش یادداشت سؤال' : 'یادداشت سؤال';
    button.title = noteAction
      ? `${hasNote ? 'ویرایش' : 'افزودن'} یادداشت سؤال ${questionNumber}`
      : 'ابتدا یک سؤال را انتخاب کن';
    button.setAttribute('aria-label', button.title);
  }

  function createNoteButton() {
    const actions = document.querySelector('#answerToolbar .v130-answer-actions');
    if (!actions) return false;
    if ($('tcV179QuestionNoteButton')) return true;

    const button = document.createElement('button');
    button.id = 'tcV179QuestionNoteButton';
    button.type = 'button';
    button.className = 'secondary';
    button.textContent = 'یادداشت سؤال';
    button.addEventListener('click', () => {
      const card = currentCard();
      const noteAction = card?.querySelector('[data-question-note]');
      if (!noteAction) return;
      lastQuestionNumber = Number(card.dataset.qCard);
      // The hidden source control retains the established V167 validation,
      // storage, confirmation message and existing note value.
      noteAction.click();
      updateNoteButton();
    });

    const clearAnswers = $('clearAnswers');
    if (clearAnswers && clearAnswers.parentElement === actions) actions.insertBefore(button, clearAnswers);
    else actions.append(button);
    updateNoteButton();
    return true;
  }

  function rememberQuestion(target) {
    const card = target?.closest?.('#questions [data-q-card]');
    if (!card) return;
    lastQuestionNumber = Number(card.dataset.qCard);
    updateNoteButton();
  }

  function init() {
    if (!createNoteButton()) return false;

    document.addEventListener('pointerdown', event => rememberQuestion(event.target), true);
    document.addEventListener('focusin', event => rememberQuestion(event.target), true);
    document.addEventListener('click', event => {
      const targetQuestion = event.target.closest?.('[data-target-question]');
      if (targetQuestion) {
        lastQuestionNumber = Number(targetQuestion.dataset.targetQuestion);
        updateNoteButton();
      }
    }, true);

    const grid = $('questions');
    if (grid && typeof MutationObserver !== 'undefined') {
      questionObserver = new MutationObserver(updateNoteButton);
      questionObserver.observe(grid, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'aria-current']
      });
    }

    window.addEventListener('pasokh-open-exam', () => {
      lastQuestionNumber = null;
      updateNoteButton();
    });
    updateNoteButton();
    return true;
  }

  window.StudyOSTestCenterQuietV179 = Object.freeze({
    version: '179.0.0',
    init,
    currentCard,
    updateNoteButton
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
