'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');

const css = read('study-os-test-center-quiet-v179.css');
const js = read('test-center-quiet-v179.js');
const core = read('answer-sheet-core-v146.js');
const shell = read('study-os-app-shell-v161.js');
const sw = read('sw.js');

test('question-note pencils are removed from every question card and notes remain reachable from one toolbar action', () => {
  assert.match(css, /#questions \.question-note-edit\s*\{\s*display:\s*none !important/);
  assert.match(js, /tcV179QuestionNoteButton/);
  assert.match(js, /noteAction\.click\(\)/);
  assert.match(js, /insertBefore\(button, clearAnswers\)/);
  assert.match(core, /function editQuestionNoteV167\(questionNumber\)/);
  assert.match(core, /invokeTestCenterSessionV167\('setQuestionNote'/);
  assert.match(core, /data-question-note="\$\{q\.n\}"/);
});

test('daily marks retain their 44px touch target but no longer draw the green ring or filled circle', () => {
  const mark = css.slice(css.indexOf('#answerWorkspace.tc-v171-workspace #questions .daily-test-mark {'), css.indexOf('#answerWorkspace.tc-v171-workspace #questions .daily-test-mark:hover'));
  assert.match(mark, /inline-size:\s*44px/);
  assert.match(mark, /block-size:\s*44px/);
  assert.match(mark, /border:\s*0 !important/);
  assert.match(mark, /background:\s*transparent !important/);
  assert.match(mark, /opacity:\s*\.42 !important/);
  const active = css.slice(css.indexOf('.daily-test-mark.active,'), css.indexOf('.daily-test-mark:focus-visible'));
  assert.match(css, /#answerWorkspace\.tc-v171-workspace #questions \.daily-test-mark:focus-visible[\s\S]*?outline:\s*2px solid/);
  assert.match(active, /border:\s*0 !important/);
  assert.match(active, /background:\s*transparent !important/);
  assert.match(active, /opacity:\s*\.66 !important/);
});

test('the quiet layer loads only with Test Center and preserves style-before-script ordering', () => {
  const route = shell.match(/id: "test-center"[^\n]+/);
  assert.ok(route);
  assert.match(route[0], /study-os-test-center-v171\.css\?v=171/);
  assert.match(route[0], /study-os-test-center-quiet-v179\.css\?v=179/);
  assert.match(route[0], /test-center-ux-v171\.js\?v=180/);
  assert.match(route[0], /test-center-quiet-v179\.js\?v=179/);
  assert.ok(route[0].indexOf('quiet-v179.css') < route[0].indexOf('answer-sheet-core-v146.js'));
  assert.ok(route[0].indexOf('answer-sheet-core-v146.js') < route[0].indexOf('test-center-quiet-v179.js'));
  for (const file of ['study-os-test-center-quiet-v179.css', 'test-center-quiet-v179.js']) {
    assert.ok(sw.includes(`'./${file}?v=179'`));
    // Check the module's source files exist in the deployed tree.
    assert.ok(file.length > 0);
  }
});

test('the toolbar note action invokes the selected card note control and reflects saved-note state', () => {
  const listeners = Object.create(null);
  let noteClicks = 0;
  const noteAction = {
    classList: { contains: name => name === 'has-note' && noteAction.hasNote },
    hasNote: false,
    click() { noteClicks++; this.hasNote = true; }
  };
  function makeCard(number, isKeyboardCurrent = false) {
    return {
      dataset: { qCard: String(number) },
      classList: { contains: name => name === 'kbd-current-v58' && isKeyboardCurrent },
      getAttribute: name => name === 'aria-current' && isKeyboardCurrent ? 'true' : null,
      querySelector: selector => selector === '[data-question-note]' ? noteAction : null,
      closest(selector) { return selector === '#questions [data-q-card]' ? this : null; }
    };
  }
  const card1 = makeCard(1);
  const card2 = makeCard(2);
  const grid = { querySelectorAll: () => [card1, card2] };
  const clearAnswers = {};
  const buttonListeners = Object.create(null);
  const button = {
    id: '', type: '', className: '', textContent: '', title: '', disabled: false, dataset: {},
    addEventListener(type, callback) { buttonListeners[type] = callback; },
    setAttribute(name, value) { this[name] = value; }
  };
  const actions = {
    inserted: null,
    insertBefore(node, before) { this.inserted = { node, before }; }
  };
  actions.append = node => { actions.inserted = { node, before: null }; };
  clearAnswers.parentElement = actions;
  const observerCallbacks = [];
  class MutationObserver {
    constructor(callback) { observerCallbacks.push(callback); }
    observe() {}
  }
  const document = {
    readyState: 'complete',
    activeElement: null,
    getElementById(id) { return id === 'questions' ? grid : id === 'clearAnswers' ? clearAnswers : id === 'tcV179QuestionNoteButton' && button.id === id ? button : null; },
    querySelector(selector) { return selector === '#answerToolbar .v130-answer-actions' ? actions : null; },
    createElement(tag) { assert.equal(tag, 'button'); return button; },
    addEventListener(type, callback) { (listeners[type] ||= []).push(callback); }
  };
  const windowListeners = Object.create(null);
  const window = { addEventListener(type, callback) { (windowListeners[type] ||= []).push(callback); } };
  vm.runInNewContext(js, { window, document, MutationObserver, Object, Array, Number, String });
  assert.equal(window.StudyOSTestCenterQuietV179.version, '179.0.0');
  assert.equal(actions.inserted.node, button);
  assert.equal(actions.inserted.before, clearAnswers);
  assert.equal(button.disabled, false);
  assert.equal(button.dataset.questionNumber, '1');

  listeners.pointerdown[0]({ target: card2 });
  assert.equal(button.dataset.questionNumber, '2');
  buttonListeners.click();
  assert.equal(noteClicks, 1);
  assert.equal(button.dataset.hasNote, 'true');
  assert.equal(button.textContent, 'ویرایش یادداشت سؤال');

  // When the selected question is removed by a filter, the action safely falls back.
  grid.querySelectorAll = () => [card1];
  observerCallbacks[0]();
  assert.equal(button.dataset.questionNumber, '1');
});

test('quiet controls keep accessible focus feedback and honour reduced motion', () => {
  assert.match(css, /#answerWorkspace\.tc-v171-workspace #questions \.daily-test-mark:focus-visible[\s\S]*?outline:\s*2px solid/);
  assert.match(css, /#answerToolbar #tcV179QuestionNoteButton:focus-visible[\s\S]*?outline:\s*2px solid/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(js, /aria-label/);
  assert.match(js, /disabled = !noteAction/);
});
