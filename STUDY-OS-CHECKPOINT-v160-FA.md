# Study OS — نقطهٔ ادامه v160

## وضعیت
- نسخهٔ توسعه: `Study OS v160 — Calendar Lazy Module + Calendar Service`.
- مبنا: نسخهٔ کامل v159.
- این نسخه پیش‌نمایش توسعه است؛ در `main` ادغام یا در سایت اصلی منتشر نشده است.

## خروجی‌ها
- Full Preview ZIP: `/mnt/data/Study-OS-v160-calendar-lazy-preview.zip`
- Changes-only ZIP: `/mnt/data/Study-OS-v160-step13-changes-only.zip`
- Patch: `/mnt/data/Study-OS-v160-step13.patch`
- مستندات: `ARCHITECTURE-V160-STEP13-FA.md`, `CALENDAR-SERVICE-CONTRACT-V160-FA.md`, `MANUAL-TEST-CHECKLIST-V160-FA.md`, `V160-TEST-RESULTS-FA.txt`, `V160-TEST-FAILURE-NAMES.txt`, `V160-CALENDAR-CSS-STATS.json`.

## کارهای انجام‌شده
- `calendar-module-v160.js`: renderer و controls اختصاصی تقویم.
- `calendar-module-v160.css`: استایل‌های اختصاصی تقویم.
- `study-os-app-shell-v160.js`: ثبت route `#/calendar`; stylesheet پیش از script load می‌شود و بارگذاری فقط هنگام ورود به تقویم انجام می‌شود.
- `study-space-core-v122.js`: bridge رندر، اعتبارسنجی و سرویس Calendar شامل snapshots و create/remove event/class با persistence rollback.
- `study-os-v93.js`: ابزارهای تاریخ شمسی را export می‌کند؛ renderer قدیمی تقویم حذف شده؛ `initData`, `seedCalendar`, `maybeNotify`, reminder interval و ledger همچنان همیشه‌فعال‌اند.
- `index.html`: CSS base جدید v160، core v160 و app shell v160؛ Calendar CSS/JS در startup HTML و preload نیستند. شناسهٔ `studyOsV93Style` مانع تزریق دوبارهٔ CSS پایه می‌شود.
- `sw.js`: cache فعال `study-os-shell-v160`; CSS/JS Calendar در precache آفلاین باقی می‌مانند.

## نتایج آزمون
- Full suite: 337 total, 292 pass, 42 fail, 3 skipped.
- v159 baseline: 327 total, 282 pass, همان 42 fail، 3 skipped.
- multiset نام شکست‌ها دقیقاً یکسان است؛ no new regression failures.
- dedicated v160: 10/10.
- 44 JS root files including SW parsed with `node --check`.
- 29 unique global CSS stylesheets + one route Calendar CSS parsed by PostCSS.
- 71 SW precache assets; unique and all exist.

## قراردادهای حفظ‌شده
- `pasokhBargStudyOS_v2` و schema رکوردها تغییر نکرده‌اند.
- `cloud-sync.js`, auth/Supabase و قرارداد sync دست‌نخورده‌اند.
- reminder ledger `studyOSCalendarReminderLedgerV93` و seed version 4 حفظ شده‌اند.
- app shell aliases v148–v160 و Study Services aliases v151–v160 نگه داشته شده‌اند.

## محدودیت‌های صریح
- تست مرورگر واقعی، Netlify Deploy Preview، Lighthouse/Web Vitals، گوشی/تبلت و PWA offline واقعی اجرا نشده‌اند.
- CSS cascade فقط با parser/آزمون ساختاری بررسی شده و نمایش واقعی هنوز نیازمند بررسی است.
- `main` محافظت‌شده باقی بماند؛ هیچ deploy/merge بدون اجازهٔ صریح کاربر.

## گام بعدی
- v161: سرویس دستیار مطالعه را با قراردادهای جداگانهٔ تاریخچهٔ محلی، consent، guardian approval، authenticated Edge Function و فایل‌های مجاز تعریف و تست کن؛ سپس فقط UI را lazy-load کن. **هیچ تاریخچهٔ چت، رضایت سرپرست یا دادهٔ حساس را به cloud sync اضافه نکن.**
- پیش از دستیار، اگر لازم است، انجام یک audit محدود برای تضمین استقلال کامل Calendar CSS در مرورگر واقعی پس از فراهم‌شدن Deploy Preview.
