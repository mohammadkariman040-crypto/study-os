# نقطهٔ ادامه Study OS — v159

## نسخه و وضعیت
- نسخهٔ توسعه: `Study OS v159 — Tasks CSS Lazy Asset` بر پایهٔ نسخهٔ v158.
- `main` protected است؛ هیچ merge یا deploy/انتشار production انجام نشده است.

## فایل‌های کلیدی
- `study-os-app-shell-v159.js`
- `tasks-module-v159.css`
- `tasks-module-v158.js` (renderer بدون تغییر)
- چهار stylesheet جدید `*.base-v159.css`:
  - `spatial-ui-v1.base-v159.css`
  - `study-os-inline-theme-v124.base-v159.css`
  - `ui-quality-v5.base-v159.css`
  - `ui-quality-v8.base-v159.css`
- `index.html`, `sw.js`
- مستندات: `ARCHITECTURE-V159-STEP12-FA.md`, `CALENDAR-ASSISTANT-DEPENDENCY-MAP-V159-FA.md`, `MANUAL-TEST-CHECKLIST-V159-FA.md`, `V159-TEST-RESULTS-FA.txt`, `V159-TEST-FAILURE-NAMES.txt`, `V159-CSS-EXTRACTION-STATS.json`.

## تغییرات v159
- 39 CSS rules / 40 task-only selectors از چهار CSS global base به فایل Tasks مستقل منتقل شده‌اند.
- CSS Tasks فقط با route `#/tasks` و قبل از JS موجود بارگذاری می‌شود؛ فایل route CSS در HTML/preload نیست و در Service Worker precache هست.
- قواعد مشترک Home/Plan/Task, کارت‌ها، progress عمومی و نوار ناوبری global باقی مانده‌اند.
- CSS source files قبلی v155 حذف نشده‌اند؛ برای rollback در repository باقی هستند ولی index نسخه‌های v159 را مصرف می‌کند.
- App Shell v159 و cache فعال `study-os-shell-v159`.
- هیچ تغییر data/storage/auth/sync یا renderer logic صورت نگرفته است.

## نتایج تست
- baseline v158: 324 total / 279 pass / 42 fail / 3 skipped.
- v159: 327 total / 282 pass / 42 fail / 3 skipped.
- failure-name multiset برابر baseline است؛ نه failure تازه اضافه شده و نه failure قدیمی حذف شده.
- تست‌های جدید v159: 3/3.
- full suite log: `V159-TEST-RESULTS-FA.txt`.

## اعتبارسنجی باقیمانده
- Browser, Deploy Preview, Lighthouse/Web Vitals, devices, visual cascade و actual offline install هنوز تست نشده‌اند.
- CSS route-level در مرورگر واقعی باید از نظر ظاهر و ترتيب cascade بازبینی شود.
- هیچ deploy یا merge در main مجاز نیست تا تست دستی/مرورگر و تأیید کاربر انجام شود.

## گام بعد
- نقشهٔ وابستگی Calendar و Study Assistant: `CALENDAR-ASSISTANT-DEPENDENCY-MAP-V159-FA.md`.
- گام کم‌ریسک v160: افزودن فرمان‌های Calendar به facade و سپس lazy-load renderer تقویم. `seedCalendar`, `initData`, `maybeNotify`, reminder scheduler/ledger و cloud-sync data contract باید در هسته/سرویس باقی بمانند.
- Study Assistant بعدتر: UI route-lazy شود فقط پس از ساخت contract امن برای local history, consent, guardian allowlist, authenticated `study-ai` Edge Function, file restrictions and performance context. هرگز server secret را به client نیاور.

## مسیر پروژه در محیط کاری
`/mnt/data/work-v159-project`
