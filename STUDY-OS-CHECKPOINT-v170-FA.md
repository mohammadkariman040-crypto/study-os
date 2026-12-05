# نقطهٔ ادامهٔ پروژه — Study OS v170

## وضعیت
`Study OS v170 — Home / Today Experience` بر پایهٔ سورس کامل v169.

## خروجی‌ها
- Full source: `Study-OS-v170-home-today-experience.zip`
- Changes-only: `Study-OS-v170-step23-changes-only.zip`
- Patch: `Study-OS-v170-step23.patch`
- SHA256: `Study-OS-v170-SHA256SUMS.txt`

## آزمون
- کل: ۴۵۵
- موفق: ۴۵۲
- ناموفق: ۰
- Skip: ۳ آزمون مقایسهٔ تاریخی که به fixture نسخهٔ v91 وابسته‌اند و در بستهٔ جاری موجود نیست.
- ۴۷ فایل JavaScript ریشه، بدون خطای `node --check`.
- ۶۰ فایل آزمون CJS، بدون خطای `node --check`.
- ۶۲ فایل CSS، بدون خطای PostCSS.
- ۷۷ دارایی precache یکتا و موجود.
- ۸۷ ارجاع محلی HTML، بدون مورد مفقود.

## فایل‌های حساس
`cloud-sync.js`, `manifest.webmanifest`, `study-space-core-v122.js`, `supabase/config.toml` و کل درخت `supabase/` بایت‌به‌بایت با v169 یکسان هستند.

## Home v170
- Renderer جدید از `dashboard-v106.js` mount می‌شود؛ router جدید ساخته نشده است.
- داده‌های خانه از سرویس‌های dates/state/plans/tasks/sessions/timer/reports/review/calendar/catalog خوانده می‌شوند.
- تکمیل task و شروع timer از APIهای رسمی انجام می‌شوند.
- refresh زنده هر ۱۵ ثانیه فقط در زمان اتصال Home و قابل‌مشاهده بودن document اجرا می‌شود.
- رویداد زبان روی document دریافت می‌شود.
- هدر/ناوبری و routeهای قبلی حفظ شده‌اند.

## QA انجام‌نشده
Headless Chromium در محیط فعلی کامل اجرا نشد. تست مرورگر واقعی، Lighthouse، شبکه، موبایل/تبلت فیزیکی و PWA آفلاین نصب‌شده هنوز نیازمند بررسی‌اند.

## قدم بعدی
v171 — بازطراحی تجربهٔ مرکز آزمون: قبل از آزمون، حین پاسخ‌گویی، navigator سؤال‌ها، تمام‌صفحه، پنل جانبی، تایمر، ذخیره، وضعیت‌های پاسخ و پیوندهای مرور/گزارش. هیچ تغییر schema یا ذخیره‌سازی بدون آزمون مهاجرت و سازگاری انجام نشود.

## انتشار
هیچ Preview/Deploy/commit/push انجام نشده و `main` دست‌نخورده باقی مانده است.
