# نقطهٔ ادامهٔ پروژه Study OS — v169

## نسخهٔ جاری
`Study OS v169 — App Shell & Primary Navigation` بر پایهٔ ZIP کامل v168.

## هدف این مرحله
ساخت پوستهٔ ناوبری عمومی و پایدار، بدون بازنویسی Router، ماژول‌ها یا مخازن داده. v169 اولین تغییر اجرایی قابل‌مشاهده پس از Design System v168 است.

## تغییرات اصلی
- ناوبری ۱۳ مقصد عمومی را از Route Registry موجود (`StudyOSAppShellV148`) تغذیه می‌کند.
- Home، Test Center، Library، Timer، Planning، Calendar، Tasks، Review، Study Assistant، Reports، Cloud Space، Management و Settings در ردیف اصلی قرار دارند.
- Music از ردیف اصلی حذف شده و فقط یک ورودی Quick Access در هدر دارد.
- Manual Entry به‌عنوان مسیر داخلی حفظ شده و در ناوبری عمومی نمایش داده نمی‌شود.
- وضعیت فعال از رویدادهای `routechange` و `navigationreuse` و نیز تغییرات legacy tabها هماهنگ می‌شود.
- هدر دو ردیفه و ثابت است؛ نوار ناوبری در دسکتاپ و موبایل افقی و قابل پیمایش است.
- rail قدیمی و affordanceهای edge-dock/topbar-peek از دید کاربر پنهان شده‌اند؛ DOM/legacy API برای سازگاری حذف نشده است.
- وضعیت زبان از رویداد `studyos:language-changed` مجدداً روی عنوان‌ها اعمال می‌شود.
- CSS و JS جدید به Service Worker precache افزوده شده‌اند تا پوستهٔ ناوبری پس از دریافت اولیه در حالت آفلاین نیز در دسترس باشد. نام cache فعال برای حفظ سازگاری قبلی تغییر نکرده و نصب Service Worker فایل‌های جدید را در همان cache فعال ثبت می‌کند.

## وضعیت داده و سرویس‌ها
- `cloud-sync.js` نسبت به v168 بایت‌به‌بایت یکسان است.
- کل پوشهٔ `supabase/` نسبت به v168 بایت‌به‌بایت یکسان است.
- `manifest.webmanifest` و `study-space-core-v122.js` نسبت به v168 یکسان‌اند.
- کلیدهای `pasokhBargDigitalV2`، `pasokhBargStudyOS_v2` و `pasokhBargLiveCorrectMode` حفظ شده‌اند.
- هیچ جدول، schema، RLS، قرارداد Auth، Guardian Approval یا Cloud allowlist تغییر نکرده است.

## آزمون‌ها
- کل: ۴۴۵
- موفق: ۴۴۲
- ناموفق: ۰
- Skip: ۳ (مقایسه‌های تاریخی اختیاری v91)
- ۴۶ فایل JavaScript سطح پروژه و ۵۹ فایل آزمون از نظر نحوی معتبرند.
- ۶۱ فایل CSS با PostCSS parse شدند؛ خطا صفر.
- Service Worker: ۷۵ ورودی یکتا، فایل مفقود صفر.
- وابستگی‌های محلی HTML: مفقود صفر.

## QA انجام‌نشده
- مرورگر headless نتوانست صفحهٔ local server یا `file://` را به‌علت `ERR_BLOCKED_BY_ADMINISTRATOR` باز کند؛ بنابراین runtime visual QA انجام نشده است.
- Lighthouse، trace شبکه و تست گوشی/تبلت فیزیکی انجام نشده‌اند.
- تست PWA نصب‌شده و سناریوی offline/reconnect روی دستگاه واقعی باقی است.

## انتشار
هیچ Preview، Deploy یا Push انجام نشده و GitHub `main` دست‌نخورده است. انتشار نهایی فقط پس از پایان همهٔ مراحل و تأیید صریح کاربر انجام می‌شود.

## مرحلهٔ بعد
v170 — Home / Today Experience: بازطراحی صفحهٔ امروز، خلاصهٔ پیشرفت، برنامهٔ امروز، کارهای اولویت‌دار و اقدام بعدی؛ بدون ایجاد داشبورد موازی یا شکستن ارتباط آن با سرویس‌های فعلی.
