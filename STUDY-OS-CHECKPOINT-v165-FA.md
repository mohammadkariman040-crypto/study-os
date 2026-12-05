# نقطهٔ ادامهٔ پروژه Study OS — v165

## نسخهٔ جاری

`Study OS v165 — Test Center Command Service` بر پایهٔ بستهٔ کامل v164.

## خروجی‌ها

- Full source ZIP: `Study-OS-v165-test-center-command-service.zip`
- Changes-only ZIP: `Study-OS-v165-step18-changes-only.zip`
- Patch: `Study-OS-v165-step18.patch`
- SHA256: `Study-OS-v165-SHA256SUMS.txt`

## نتایج

- آزمون‌ها: ۳۹۱ کل، ۳۸۸ موفق، صفر ناموفق، ۳ skip عمدی.
- JS: ۴۵ فایل ریشه + ۵۵ فایل آزمون، بدون خطا.
- CSS: ۶۰ فایل، بدون خطای parser.
- Service Worker: ۷۳ ورودی یکتا، فایل مفقود/تکراری صفر.
- وابستگی محلی HTML: مفقود صفر.
- cloud-sync.js، manifest، config و تمام Supabase بایت‌به‌بایت با v164 یکسان‌اند.

## معماری

- Test Center همچنان مالک `pasokhBargDigitalV2` است.
- سرویس خواندنی v164 حفظ شده و `getDatabase()` افزوده شده است.
- Library به snapshot سرویس منتقل شده؛ fallback قدیمی حفظ شده است.
- `catalog.getExamDB()` نیز اکنون از adapter سرویس تغذیه می‌شود.
- `StudyOSStudyServicesV165.testCenter.commands` مسیر نوشتن محدود را ارائه می‌کند.
- UI افزودن درس/منبع/فصل/آزمون از فرمان‌های مشترک استفاده می‌کند.
- `renameExam` در API پشتیبانی می‌شود؛ API عمومی برای حذف یا کاهش بازهٔ سؤال هنوز وجود ندارد.
- فرمان‌های نوشتنی تا زمان lazy-load شدن Test Center fail-closed هستند.

## موارد محافظت‌شده

کلیدهای `pasokhBargDigitalV2` و `pasokhBargStudyOS_v2`؛ allowlist دوکلیدی؛ `cloud-sync.js`؛ `manifest.webmanifest`؛ `config.toml`؛ کل پوشهٔ `supabase/`.

## QA انجام‌نشده

مرورگر واقعی، Lighthouse، PWA نصب‌شدهٔ آفلاین و دستگاه فیزیکی انجام نشده‌اند. چک‌لیست دستی v165 برای مرحلهٔ QA نهایی ثبت شده است.

## انتشار

هیچ Preview/Deploy/Push/Commit انجام نشده و GitHub `main` دست‌نخورده است. سورس مرجع برای مرحلهٔ بعد همین بستهٔ کامل v165 است.

## مرحلهٔ پیشنهادی بعدی

v166 — تکمیل پوشش مصرف‌کننده‌های Test Center و طراحی امن عملیات مخرب: حذف درس/منبع/فصل/آزمون و تغییر بازهٔ سؤال با سازگاری Review و daily records. پیش از هر تغییری، قرارداد تراکنش چندمخزنی و بازیابی failure مشخص شود.
