'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const home = read('home-dashboard-v170.js');
const homeCss = read('study-os-home-v170.css');
const dashboard = read('dashboard-v106.js');
const html = read('index.html');
const sw = read('sw.js');

function bootHome(services) {
  const listeners = Object.create(null);
  const calls = [];
  let renderer = null;
  let nextInterval = 1;
  const document = {
    documentElement: { lang: 'fa' },
    body: { classList: { contains: () => false } },
    hidden: false,
    addEventListener(type, callback) { (listeners[`document:${type}`] ||= []).push(callback); },
    querySelector() { return null; },
    createElement() { return { className: '', dataset: {}, setAttribute() {}, appendChild() {} }; }
  };
  const window = {
    StudyOSStudyServicesV167: services,
    StudyOSDashboardV106: {
      setHomeRenderer(value) { renderer = value; calls.push(['register', value]); },
      go(route) { calls.push(['navigate', route]); return true; }
    },
    addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
    setInterval(callback, ms) { calls.push(['interval', ms]); return nextInterval++; },
    clearInterval(id) { calls.push(['clearInterval', id]); },
    setTimeout(callback, ms) { calls.push(['timeout', ms]); return nextInterval++; }
  };
  const context = vm.createContext({ window, document, console, requestAnimationFrame: fn => fn() });
  vm.runInContext(home, context, { timeout: 3000 });
  return { window, document, listeners, calls, get renderer() { return renderer; } };
}

function sampleServices() {
  const today = '2026-12-04';
  return {
    state: { getSnapshot: () => ({ goals: { focusDailyMinutesV68: 90, dailyStudyMinutes: 120 } }) },
    dates: { today: () => today },
    plans: { forDate: () => [
      { id: 'p-later', title: 'مرور زیست', subject: 'زیست', start: '14:00', minutes: 30, done: false, timeFlexible: false },
      { id: 'p-now', title: 'حل تمرین', subject: 'شیمی', start: '09:00', minutes: 45, done: true, timeFlexible: false }
    ] },
    tasks: { forDate: () => [
      { id: 't-normal', title: 'مطالعه', subject: 'زیست', priority: 'normal', done: false },
      { id: 't-high', title: 'آزمونک', subject: 'شیمی', priority: 'high', done: false },
      { id: 't-done', title: 'مرور قبلی', subject: 'زیست', priority: 'later', done: true }
    ], setDone: (...args) => ({ ok: true, args }) },
    sessions: { all: () => [
      { id: 's-today', date: today, subject: 'زیست', duration: 900 },
      { id: 's-yesterday', date: '2026-12-03', subject: 'شیمی', duration: 600 },
      { id: 's-future', date: '2026-12-05', subject: 'زیست', duration: 9999 }
    ] },
    timer: { getSnapshot: () => null, getPreferences: () => ({ selectedGoal: 3600 }), start: config => ({ ok: true, config }) },
    reports: { getTestRows: () => [
      { date: today, count: 12, statuses: { correct: 8, wrong: 2, blank: 2 } },
      { date: '2026-12-03', count: 5, statuses: { correct: 3, wrong: 2 } }
    ] },
    review: { getSnapshot: () => ({ items: [
      { key: 'due', dueDate: '2026-12-02' },
      { key: 'today', dueDate: today },
      { key: 'later', dueDate: '2026-12-06' }
    ] }) },
    calendar: { getEvents: () => [
      { id: 'e1', date: '2026-12-05', title: 'آزمون آزمایشی', note: 'زیست' },
      { id: 'e2', date: '2026-12-10', title: 'کلاس' }
    ] },
    catalog: { getSubjects: () => ['زیست', 'شیمی', 'فیزیک'] }
  };
}

test('v170 Home module registers with the existing dashboard adapter without creating a second router', () => {
  const env = bootHome(sampleServices());
  assert.equal(env.window.StudyOSHomeDashboardV170.version, '170.0.0');
  assert.equal(typeof env.renderer.mount, 'function');
  assert.equal(typeof env.renderer.refresh, 'function');
  assert.ok(env.calls.some(call => call[0] === 'register'));
  assert.equal(typeof env.window.StudyOSDashboardV106.go, 'function');
});

test("Home reads service snapshots and calculates today's time, goal, tests, tasks and review queue", () => {
  const env = bootHome(sampleServices());
  const model = env.window.StudyOSHomeDashboardV170.readModel();
  assert.equal(model.today, '2026-12-04');
  assert.equal(model.studySeconds, 900);
  assert.equal(model.goalMinutes, 90, 'the current V68 focus goal takes precedence over the legacy daily goal');
  assert.equal(model.progress, 17);
  assert.equal(model.tests.count, 12);
  assert.equal(model.taskDone, 1);
  assert.equal(model.tasks.length, 3);
  assert.equal(model.dueReviews.length, 2);
  assert.equal(model.plans.length, 2);
  assert.equal(model.events.length, 2);
  assert.deepEqual(Array.from(model.subjects), ['زیست', 'شیمی', 'فیزیک']);
});

test('weekly study rhythm includes the active day but excludes future sessions', () => {
  const model = bootHome(sampleServices()).window.StudyOSHomeDashboardV170.readModel();
  assert.equal(model.weekSeconds, 1500);
  assert.equal(model.weekDays.find(day => day.date === '2026-12-04').seconds, 900);
  assert.equal(model.weekDays.find(day => day.date === '2026-12-03').seconds, 600);
  assert.equal(model.weekDays.length, 7);
  assert.equal(model.weekDays.at(-1).date, '2026-12-04', 'the seven-day window ends today and excludes future sessions');
});

test('a paused timer remains visible as an unfinished session and is never silently replaced', () => {
  const services = sampleServices();
  services.timer.getSnapshot = () => ({ id: 'paused-1', subject: 'زیست', running: false, accumulatedSeconds: 500, elapsedSeconds: 500, firstStartedAt: '2026-12-04T08:00:00' });
  const model = bootHome(services).window.StudyOSHomeDashboardV170.readModel();
  assert.equal(model.timer.running, false);
  assert.equal(model.timer.elapsedSeconds, 500);
  assert.equal(model.liveSeconds, 500);
  const startTimer = home.slice(home.indexOf('function startTimer('), home.indexOf('\n  function bind()'));
  assert.match(startTimer, /if \(current\) \{ navigate\("timer"\); return; \}/);
});

test('Home sends task completion through the Tasks command API and never mutates a live store', () => {
  assert.match(home, /services\(\)\?\.tasks\?\.setDone\?\./);
  assert.match(home, /api\?\.timer\?\.start\?\./);
  assert.doesNotMatch(home, /localStorage\.(?:setItem|removeItem)/);
  assert.doesNotMatch(home, /getLiveData/);
  assert.doesNotMatch(home, /localStorage/);
});

test('dashboard adapter gives the registered Home renderer priority over the legacy dashboard', () => {
  assert.match(dashboard, /if\(homeRenderer && typeof homeRenderer\.mount === "function"\)/);
  assert.match(dashboard, /one\("\.v106-dashboard",panel\)\?\.remove\(\)/);
  assert.match(dashboard, /homeRenderer \? !one\("\.study-home-v170"/);
  assert.match(dashboard, /clearInterval\(statsTimer\);statsTimer=0/);
});

test('Home assets load after the dashboard adapter, before the navigation initializer, and are precached', () => {
  const dashboardIndex = html.indexOf('dashboard-v106.js?v=178');
  const homeScriptIndex = html.indexOf('home-dashboard-v170.js?v=170');
  const navigationIndex = html.indexOf('study-os-navigation-v169.js?v=169');
  assert.ok(dashboardIndex >= 0 && dashboardIndex < homeScriptIndex && homeScriptIndex < navigationIndex);
  assert.match(html, /rel="preload" as="style" href="\.\/study-os-home-v170\.css\?v=170"/);
  assert.match(html, /rel="stylesheet" href="\.\/study-os-home-v170\.css\?v=170"/);
  assert.match(sw, /'\.\/home-dashboard-v170\.js\?v=170'/);
  assert.match(sw, /'\.\/study-os-home-v170\.css\?v=170'/);
  assert.match(sw, /cache\.addAll\(SHELL\)/);
  assert.match(sw, /const ACTIVE_CACHE = 'study-os-shell-v167'/, 'the active cache namespace stays stable during module rollout');
  assert.equal((sw.match(/'\.\/home-dashboard-v170\.js\?v=170'/g) || []).length, 1);
  assert.equal((sw.match(/'\.\/study-os-home-v170\.css\?v=170'/g) || []).length, 1);
});

test('Home listens for the locale-change event on the document target used by the app', () => {
  const env = bootHome(sampleServices());
  assert.equal((env.listeners['document:studyos:language-changed'] || []).length, 1);
  assert.equal((env.listeners['studyos:language-changed'] || []).length, 0);
});

test('Home styling is responsive, scoped, keyboard-visible and respects reduced motion', () => {
  assert.match(homeCss, /#studyOS \.study-home-v170/);
  assert.match(homeCss, /@media\(max-width:820px\)/);
  assert.match(homeCss, /@media\(max-width:600px\)/);
  assert.match(homeCss, /@media\(max-width:360px\)/);
  assert.match(homeCss, /:focus-visible/);
  assert.match(homeCss, /prefers-reduced-motion:reduce/);
  assert.match(homeCss, /min-height:44px/);
});

test('v170 version marker is synchronized with its Home / Today release identity', () => {
  assert.equal(read('VERSION.txt').trim(), 'Study OS v180 — Test Center Map, Foreground Routing & Persian Text Flow (QA build)');
});
