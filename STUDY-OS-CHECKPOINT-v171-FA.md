# نقطهٔ ادامهٔ پروژه Study OS — v171

## نسخهٔ جاری
`Study OS v171 — Test Center Experience` بر پایهٔ سورس کامل v170.

## خروجی‌ها
- Full source ZIP: `Study-OS-v171-test-center-experience.zip`
- Changes-only ZIP: `Study-OS-v171-step24-changes-only.zip`
- Patch: `Study-OS-v171-step24.patch`
- SHA256: `Study-OS-v171-SHA256SUMS.txt`

## آزمون‌ها
- کل: ۴۶۱
- موفق: ۴۵۸
- ناموفق: ۰
- Skip: ۳ مقایسهٔ تاریخی وابسته به fixture نسخهٔ v91 که در بستهٔ جاری وجود ندارد.
- JavaScript سطح پروژه: ۴۸ فایل؛ بدون خطای نحوی.
- JavaScript آزمون‌ها: ۶۱ فایل؛ بدون خطای نحوی.
- CSS: ۶۳ فایل؛ بدون خطای PostCSS.
- Service Worker: ۷۹ ورودی یکتا، بدون دارایی مفقود/تکراری.
- ارجاع‌های محلی HTML: ۸۷ مورد؛ بدون مورد مفقود.

## تغییرات v171
- `study-os-test-center-v171.css`: لایهٔ بصری route-loaded برای مرکز آزمون.
- `test-center-ux-v171.js`: نقشهٔ سؤال‌ها، وضعیت ذخیرهٔ محلی، دسترس‌پذیری گزینه‌ها و حالت تمام‌صفحه.
- App Shell پس از core مالک، CSS و JS نسخهٔ ۱۷۱ را بارگذاری می‌کند.
- دو دارایی جدید به precache افزوده شدند.
- ۶ آزمون اختصاصی برای قرارداد و رفتار کمکی v171 اضافه شد.

## حفاظت از داده
- `answer-sheet-core-v146.js` نسبت به v170 بایت‌به‌بایت یکسان است.
- `cloud-sync.js`، `manifest.webmanifest`، `study-space-core-v122.js` و تمام `supabase/` بدون تغییرند.
- هیچ schema، storage key، فرمان نوشتن یا سیاست تأیید حساب تغییر نکرده است.

## QA انجام‌نشده
- مرورگر واقعی و بررسی دستی ظاهر.
- Lighthouse و اندازه‌گیری واقعی شبکه.
- گوشی/تبلت فیزیکی در portrait و landscape.
- PWA نصب‌شده و حالت آفلاین واقعی.

## انتشار
هیچ Preview، Deploy، commit یا push انجام نشده است. `main` دست‌نخورده باقی مانده است.

## گام پیشنهادی بعدی
v172 — کارنامه، تحلیل مبحثی و مرور شخصی‌سازی‌شده؛ اتصال دقیق هر سؤال و نتیجه به روند مرور و گزارش‌ها، بدون ساخت دادهٔ تکراری.
