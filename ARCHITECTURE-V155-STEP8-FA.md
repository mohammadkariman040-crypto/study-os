# Study OS v155 — مرحلهٔ هشتم معماری

## محدودهٔ این نسخه
v155 بر پایهٔ v154 ساخته شده و دو خروجی دارد:
1. جداکردن CSS مخصوص بخش مرور از CSS سراسری و بارگذاری آن فقط هنگام ورود به Review.
2. تهیهٔ نقشهٔ وابستگی Planning/Tasks برای طراحی مرحلهٔ بعد؛ renderer یا داده‌های آن دو بخش در v155 جابه‌جا نشده‌اند.

## جداسازی CSS مرور
- ۳۳ ورودی stylesheet بررسی شدند: ۳۰ منبع خارجی و ۳ بلوک inline در `index.html`.
- ۲۹۰ قاعده و ۶۴۳ انتخابگر Review-specific به `review-module-v155.css` منتقل شدند.
- حجم خام CSS منتقل‌شده: ۶۱٬۷۴۴ بایت؛ فایل نهایی مستقل Review با قواعد و wrapperهای نگه‌داشته‌شده ۶۴٬۱۷۹ بایت است.
- ۱۴ فایل CSS سراسری دارای تغییر، با نسخه‌های `*.base-v155.css?v=155` جایگزین شدند؛ فایل‌های اصلی قدیمی برای rollback نگه داشته شده‌اند.
- ۲۴۶ selector ترکیبی، به دو بخش Review و non-Review شکسته شدند تا ruleهای عمومی از بین نروند.
- آیکون Review در ناوبری اصلی و علامت «برای مرور» در Test Center عمداً global باقی ماندند.
- `study-os-app-shell-v155.js` فایل CSS مرور را پیش از `review-module-v154.js` و فقط با ورود به مسیر `#/review` بارگذاری می‌کند.
- `index.html` نه لینک stylesheet و نه preload اولیه برای `review-module-v155.css` ندارد.
- Service Worker به `study-os-shell-v155` ارتقا یافته و CSS مرور را برای استفادهٔ آفلاین پس از نصب precache می‌کند. این کار به معنی بارگذاری CSS مرور در شروع صفحه نیست.
- ورودی‌های CSS در Service Worker deduplicate شده‌اند؛ مجموعهٔ shell شامل ۶۶ asset path یکتا است.

## سازگاری
- routeها و aliasهای app shell حفظ شده‌اند.
- renderer جاوااسکریپت مرور همان `review-module-v154.js` است؛ در این نسخه CSS آن جدا شده است.
- CSSهای مشترک و selectorهایی که در صفحه‌های دیگر هم استفاده می‌شوند global باقی مانده‌اند.
- فایل‌های اصلی CSS حذف نشده‌اند تا rollback ساده باشد.
- schema، storage keys، auth، Supabase، cloud-sync contract و کد اصلی داده‌ها تغییر نکرده‌اند.

## محدودیت‌های صریح
- حجم‌ها raw byte هستند؛ کاهش انتقال gzip/Brotli یا بهبود Web Vitals اندازه‌گیری نشده است.
- CSS استخراج‌شده به انتهای بارگذاری route اضافه می‌شود؛ با وجود حفظ ترتیب داخلی قواعد و تست‌های ایستا، هم‌ارزی بصری در مرورگر واقعی هنوز تأیید نشده است.
- تست موبایل/تبلت، Deploy Preview، Lighthouse، PWA آفلاین و مرورگر واقعی در این محیط اجرا نشده‌اند.
- بخش‌های Planning و Tasks هنوز در `study-space-core-v122.js` هستند؛ نقشهٔ وابستگی آن‌ها در `PLANNING-TASKS-DEPENDENCY-MAP-V155-FA.md` مستند شده است.

## آزمون‌ها
- v155: ۲۹۵ تست؛ ۲۵۰ موفق، ۴۲ ناموفق قدیمی، ۳ skipped.
- v154 baseline: ۲۹۱ تست؛ ۲۴۶ موفق، همان ۴۲ ناموفق، ۳ skipped.
- multiset نام آزمون‌های شکست‌خورده عیناً برابر است؛ شکست جدیدی ایجاد نشده و شکست قدیمی نیز پنهان یا حذف نشده است.
- ۳۵ فایل JavaScript سطح ریشه با `node --check` / parse بررسی شدند.
- ۱۵ فایل CSS جدید/پایه با PostCSS parse شدند.

## گام بعدی پیشنهادی — v156
ابتدا facade مشترک را برای commandهای mutation برنامه و کارها کامل کنید، سپس renderer Planning و Tasks را پس از تست یکپارچگی پیوند Plan↔Task و Timer جدا کنید. از تغییر مستقیم cloud sync و storage schema پرهیز شود.
