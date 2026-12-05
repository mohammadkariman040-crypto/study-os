# معماری v169 — App Shell & Primary Navigation

## اصل طراحی
پوستهٔ جدید فقط مسئول نمایش و هدایت است. Router موجود (`StudyOSAppShellV148`) منبع حقیقت routeها باقی می‌ماند و dashboard adapter مسئول اجرای مقصد است. ناوبری جدید مخزن داده، storage یا منطق ماژول‌ها را مالک نمی‌شود.

## مقصدهای اصلی

| شناسهٔ canonical | عنوان فارسی | legacy adapter |
|---|---|---|
| `home` | خانه | `home` |
| `test-center` | مرکز آزمون | `test` |
| `library` | کتابخانه | `library` |
| `timer` | زمان‌سنج | `stopwatch` |
| `planning` | برنامه‌ریزی | `planner` |
| `calendar` | تقویم | `calendar` |
| `tasks` | کارها | `tasks` |
| `review` | مرور | `review` |
| `study-assistant` | دستیار مطالعه | `assistant` |
| `reports` | گزارش‌ها | `reports` |
| `cloud-space` | فضای ابری | `cloud` |
| `management` | مدیریت | `admin` |
| `settings` | تنظیمات | `settings` |

`music` یک مقصد معتبر در Router است، اما فقط به شکل Quick Access در هدر نمایش داده می‌شود. `manual-entry` یک مقصد داخلی است و در ناوبری عمومی نیست.

## چرخهٔ هدایت
1. کاربر یکی از دکمه‌های ناوبری را انتخاب می‌کند.
2. `StudyOSNavigationV169` شناسهٔ canonical را به `StudyOSAppShellV148.navigate()` می‌دهد.
3. Router hash history و `routechange` را مدیریت می‌کند.
4. adapter قدیمی dashboard، مقصد را با منطق فعلی باز می‌کند.
5. ناوبری جدید با `routechange` / `navigationreuse` و legacy tab state، `aria-current` و active marker را هماهنگ می‌کند.

## پوستهٔ واکنش‌گرا
- هدر به دو ردیف تقسیم شده است: برند/جست‌وجو/اقدامات؛ سپس ناوبری اصلی.
- دسکتاپ: label و icon در یک ردیف، با پیمایش افقی در صورت کمبود عرض.
- موبایل/تبلت: همان مقصدها با scroll افقی، بدون تبدیل به rail شناور.
- اندازهٔ کنترل‌های ناوبری در موبایل حداقل ۴۴ پیکسل ارتفاع است.
- `prefers-reduced-motion` رعایت می‌شود.
- هدر ثابت و visible است؛ auto-hide و peek handle از تجربهٔ جاری کنار گذاشته شده‌اند.

## سازگاری
- `#sTabs`, `#osNavToggle`, `#osNavBackdrop` و portal قدیمی حذف نشده‌اند؛ CSS آن‌ها را از دید کاربر پنهان می‌کند تا API/handlerهای legacy به‌صورت ناگهانی از دست نروند.
- هیچ handler موجود Test Center، پاسخ‌برگ، تایمر، گزارش یا مرور بازنویسی نشده است.
- در ورود به Test Center، هدر عمومی خارج از workspace باقی می‌ماند؛ ماژول پاسخ‌برگ همچنان lazy-loaded است.

## آفلاین
دو فایل `study-os-navigation-v169.css/js` در `sw.js` به precache اضافه شده‌اند. شناسهٔ cache فعال و قرارداد ثبت Service Worker دست‌نخورده مانده؛ نصب به‌روزشدهٔ Service Worker فهرست جدید را دریافت می‌کند.

## مرزهای محافظت‌شده
`cloud-sync.js`، `manifest.webmanifest`، `study-space-core-v122.js`، `supabase/`، دو مخزن آموزشی و قراردادهای Auth/guardian/consent.
