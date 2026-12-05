# تغییرات Study OS v166

## افزوده‌ها
- facade نسخه‌دار `StudyOSStudyServicesV166.testCenter.commands`.
- عملیات `updateExam`, `deleteExam`, `deleteChapter`, `deleteBook`, `deleteSubject` با اعتبارسنجی ورودی.
- پاک‌سازی هماهنگ نشان‌های تست روزانه و snapshotهای سؤال.
- پاک‌سازی `reviewSchedule`, `reviewed` و `plan.reviewKeys` بدون حذف خود برنامه یا وضعیت انجام آن.
- rollback جبرانی هنگام شکست ذخیرهٔ metadata و خطای جداگانه برای rollback ناموفق.
- سازگارسازی snapshotهای روزانه هنگام تغییر نام/درس آزمون.

## تغییرات رفتاری
- ویرایش بازه قبل از حذف داده‌های سؤال خارج از بازه تأیید می‌گیرد.
- مسیرهای حذف درس/منبع/فصل/آزمون از سرویس مشترک می‌گذرند.
- مسیرهای destructive و range تا بارگذاری مالک مرکز آزمون fail-closed هستند.
- facade قدیمی v165 بدون فرمان‌های حذف و تغییر بازه باقی می‌ماند.

## نسخه و آفلاین
- cache Service Worker به `study-os-shell-v166` ارتقا یافت.
- URLهای فعال HTML، route shell و Service Worker به `?v=166` ارتقا یافتند.
- lazy-loading مرکز آزمون حفظ شده است.

## موارد حفظ‌شده
- `pasokhBargDigitalV2` و `pasokhBargStudyOS_v2` بدون تغییر.
- allowlist فضای ابری، `cloud-sync.js`، `manifest.webmanifest` و پوشهٔ Supabase بدون تغییر باینری.
- تاریخچهٔ آزمون و داده‌های سؤال‌های باقی‌مانده حفظ می‌شوند.
