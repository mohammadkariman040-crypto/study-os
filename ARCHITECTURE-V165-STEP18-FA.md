# معماری v165 — سرویس فرمان‌های مرکز آزمون

## مسیر خواندن

`Library / Dashboard / Review / Reports` → `StudyOSStudyServicesV165` → `testCenter.getSnapshot() / getDatabase()` → clone از دادهٔ مالک آزمون.

Library مستقیماً از `getSnapshot()` استفاده می‌کند. `catalog.getExamDB()` برای سازگاری قدیمی، مدل کامل DB را از `getDatabase()` دریافت می‌کند.

## مسیر نوشتن

`Test Center UI یا مصرف‌کنندهٔ مجاز` → `StudyOSStudyServicesV165.testCenter.commands` → `invokeTestCenterCommandV165` → `window.StudyOSTestCenterCommandsV165` → `createTestCenterCommandAdapterV165` → draft → `persist()` مالک آزمون.

فرمان در صورت بارگذاری‌نشدن ماژول مرکز آزمون fail-closed می‌شود. هیچ مصرف‌کننده‌ای به `db` زنده دسترسی نمی‌گیرد.

## فرمان‌های فعال

- ساخت درس
- ساخت منبع
- ساخت فصل
- ساخت آزمون و سؤال‌های اولیه
- تغییر نام آزمون

چهار مسیر ساخت در UI فعلی نیز از همین facade استفاده می‌کنند. ویرایش پیشرفتهٔ آزمون، حذف ساختارها و حذف سؤال هنوز از مسیر قدیمی داخل مالک آزمون استفاده می‌کنند؛ اینها تا زمان طراحی تراکنش دو مخزنی به API عمومی منتقل نشده‌اند.

## مرز ذخیره‌سازی و Sync

DB آزمون همچنان در `pasokhBargDigitalV2` است. دادهٔ Study OS و metadata مرور همچنان در `pasokhBargStudyOS_v2` قرار دارند. allowlist فضای ابری همان دو کلید است. هیچ schema یا مهاجرتی در Supabase انجام نشده و فایل `cloud-sync.js` هم تغییر نکرده است.

## نسخه‌بندی دارایی

- active cache: `study-os-shell-v165`
- Test Center JS: `answer-sheet-core-v146.js?v=165`
- Study core: `study-space-core-v122.js?v=165`
- Library: `dashboard-library-v150.js?v=165`
- app shell: `study-os-app-shell-v161.js?v=165`

Test Center و Library همچنان lazy هستند و در HTML اولیه اجرا نمی‌شوند.
