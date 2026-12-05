# نقطهٔ ادامهٔ پروژه Study OS — v156

## نسخهٔ فعلی
`Study OS v156 — Transactional Planning/Tasks Service Commands` بر پایهٔ v155.

## خروجی‌ها
- بستهٔ کامل: `/mnt/data/Study-OS-v156-plans-tasks-services-preview.zip`
- بستهٔ تغییرات: `/mnt/data/Study-OS-v156-step9-changes-only.zip`
- patch: `/mnt/data/Study-OS-v156-step9.patch`
- مستندات: `ARCHITECTURE-V156-STEP9-FA.md`, `PLANNING-TASKS-SERVICE-CONTRACT-V156-FA.md`, `MANUAL-TEST-CHECKLIST-V156-FA.md`, `V156-TEST-RESULTS-FA.txt`, `V156-TEST-FAILURE-NAMES.txt`.

## تغییرات کد
- `study-space-core-v122.js` گسترش یافت و `window.StudyOSStudyServicesV156` اضافه شد.
- APIهای قبلی `StudyOSStudyServicesV151` تا `V155` و `StudyOSV93` حفظ شدند؛ قرارداد `study-services-v1` و version 1 additive مانده‌اند.
- Plans: `create`, `update`, `remove`, `setDone`, `reorder`, `copyDate` و `moveTo` تراکنشی.
- Tasks: `create`, `update`, `remove`, `setDone`, `setPriority`, `cyclePriority`, `markAll`, `clearDone`, `copyDate`, `applyTemplate`, `reorder`.
- خروجی فرمان‌ها `{ok, code, value?}` و snapshot هستند؛ input validation برای تاریخ، عنوان، subject، kind، priority، start, minutes، booleans و timestamp انجام می‌شود.
- هر mutation snapshot کامل data می‌گیرد؛ اگر `save()` شکست بخورد، state درون حافظه rollback می‌شود و رویداد domain-success منتشر نمی‌شود.
- پس از save موفق، `plans-changed` یا `tasks-changed` event منتشر می‌شود.
- اتصال Plan↔Task از `setPlanTaskStateV58` استفاده می‌کند. جابه‌جایی Plan، mirror مرتبط را جابه‌جا می‌کند؛ حذف mirror، `taskMirrorHidden` را حفظ می‌کند؛ حذف Plan، task را detach کرده و باقی می‌گذارد؛ clear done برنامهٔ اصلی را حذف نمی‌کند.
- API قدیمی `plans.move()` با خروجی boolean و رفتار render قبلی حفظ شده؛ فرمان تراکنشی جدید `plans.moveTo()` است.
- هیچ Renderer برنامه‌ریزی/کار هنوز lazy یا جدا نشده است؛ v156 فقط API/زیرساخت mutation را آماده می‌کند.

## نسخه و cache
- Core: `study-space-core-v122.js?v=156`.
- App Shell: `study-os-app-shell-v156.js?v=156`, VERSION `156.0.0`، با aliasهای V148 تا V156.
- Service Worker active cache: `study-os-shell-v156`؛ core و app shell versioned در SHELL هستند.
- storage keys/schema، Auth/Supabase و Cloud Sync contract تغییر نکرده‌اند. `cloud-sync.js` و `study-os-v93.js` تغییر نکرده‌اند.

## اندازه
- core v155 خام: 145,470 بایت؛ gzip -9: 40,804 بایت.
- core v156 خام: 164,311 بایت؛ gzip -9: 44,609 بایت.
- افزایش خام: 18,841 بایت؛ افزایش gzip -9: 3,805 بایت. این هزینهٔ موقت زیرساخت فرمان‌هاست و هنوز بهبود سرعت ادعا نمی‌شود؛ جداسازی rendererها در v157/v158 باید هسته را مجدداً کوچک کند. این اعداد gzip محلی‌اند، نه انتقال واقعی Netlify/Brotli یا Web Vitals.

## تست‌ها
- تست اختصاصی v156: 15/15 موفق.
- مجموعه کامل: 310 تست، 265 pass، 42 fail، 3 skipped.
- خط مبنای v155: 295 تست، 250 pass، همان 42 fail، 3 skipped.
- multiset شکست‌ها دقیقاً برابر است؛ هیچ failure جدید یا حذف‌شده‌ای نداریم.
- 36 فایل JavaScript سطح ریشه با `node --check` موفق.
- تست‌های جدید Plan/Task شامل linkage، CRUD، copy/move, completion, priority, templates, reorder, rollback و API compatibility هستند.

## محدودیت‌های آزمایش و انتشار
- تست مرورگر واقعی، Netlify Deploy Preview، Lighthouse/Web Vitals، گوشی/تبلت فیزیکی و PWA آفلاین واقعی اجرا نشده‌اند.
- هیچ merge یا production deploy انجام نشده؛ `main` محافظت‌شده بماند.
- قبل از انتشار، چک‌لیست v156 برای Plan↔Task، Timer، Dashboard، Reports، Calendar، Cloud Sync، ناوبری، RTL/LTR و PWA باید در Deploy Preview اجرا شود.

## گام بعدی پیشنهادی v157
- ابتدا renderer برنامه‌ریزی را به `planning-module-v157.js` منتقل و فقط در مسیر `#/planning` lazy-load کن.
- UI باید فقط از `StudyOSStudyServicesV156` snapshotها و mutation commandها را مصرف کند؛ هیچ دست‌کاری مستقیم `data.plans` یا `data.tasks` در ماژول مستقل مجاز نیست.
- `reconcilePlanTaskLinksV58`, wrappers/listeners V58، Timer, Dashboard, Reports و storage/sync در Core باقی بمانند.
- پس از تست‌های خودکار و شبیه‌سازی runtime، v158 برای renderer کارها آماده شود.
