# گزارش معماری Study OS — v159

## خلاصهٔ مرحله
در v159 استایل‌های اختصاصی ماژول «کارها» از CSS سراسری جدا شده‌اند. فایل `tasks-module-v159.css` فقط هنگام ورود به مسیر `#/tasks` و پیش از اجرای renderer فعلی کارها بارگذاری می‌شود. فایل JavaScript کارها (`tasks-module-v158.js`) و منطق داده/فرمان‌های v156 بدون بازنویسی باقی مانده‌اند.

## تغییرات اصلی
- فایل route-level جدید: `tasks-module-v159.css`.
- ۳۹ قاعده و ۴۰ selector اختصاصی از چهار stylesheet فعال استخراج شد:
  - `spatial-ui-v1.base-v155.css` → `spatial-ui-v1.base-v159.css`
  - `study-os-inline-theme-v124.base-v155.css` → `study-os-inline-theme-v124.base-v159.css`
  - `ui-quality-v5.base-v155.css` → `ui-quality-v5.base-v159.css`
  - `ui-quality-v8.base-v155.css` → `ui-quality-v8.base-v159.css`
- نسخه‌های `base-v155` برای rollback و مقایسه باقی مانده‌اند؛ index فقط نسخه‌های اصلاح‌شدهٔ `base-v159` را مصرف می‌کند.
- `study-os-app-shell-v159.js` به manifest مسیر Tasks، stylesheet جدید را پیش از `tasks-module-v158.js` اضافه می‌کند. loader فعلی بارگذاری هم‌زمان را deduplicate می‌کند.
- HTML اولیه نه فایل Tasks CSS را لینک می‌کند و نه preload می‌کند.
- Service Worker به `study-os-shell-v159` ارتقا یافته و CSS جدید را در precache نگه می‌دارد تا پس از نصب PWA در اولین ورود آفلاین موجود باشد.

## محدودهٔ استخراج و قواعد مشترک
Selectorهای `task-v51-*`, `task-presets`, `task-more-v61`, `task-filter-v56`, `task-filter-count-v56` و `priority-dot` به فایل مسیر منتقل شدند. قواعد مشترک یا چندبخشی در پوسته باقی ماندند؛ از جمله:
- `.task-row`, `.home-task` و ظاهر سطوح Plan/Home
- `.task-progress` عمومی که در خلاصه‌های دیگر هم استفاده می‌شود
- `.plan-item` و drag/drop برنامه‌ها
- دکمه‌ها، کارت‌ها، فیلدها، نوار ناوبری و نشانگرهای عمومی
- selectorهای غیر Tasks در ruleهای ترکیبی گزارش‌ها/برنامه‌ریزی

در چهار فایل base جدید هیچ selector مختص Tasks باقی نمانده است. تست v159 تمام stylesheetهای سراسری فعال در index را بررسی می‌کند، نه فقط چهار فایل تغییرکرده.

## اندازه‌ها
- مجموع چهار base stylesheet پیش از استخراج: 153,981 بایت خام.
- مجموع چهار base stylesheet جدید: 150,597 بایت خام.
- کاهش خام در فایل‌های سراسری: 3,384 بایت.
- فایل جدید `tasks-module-v159.css`: 3,970 بایت خام.
- بنابراین CSS اختصاصی هنگام ورود به Tasks جداگانه دریافت می‌شود؛ این ارقام، اندازهٔ خام فایل هستند و معیار انتقال فشرده‌شده، سرعت واقعی یا Web Vitals نیستند.

## سازگاری و حفظ داده
- renderer جاوااسکریپت Tasks و قرارداد `StudyOSStudyServicesV156` دست نخورده‌اند.
- عملیات برنامه↔کار، همگام‌سازی، ذخیره‌سازی، اولویت، قالب‌ها، کپی، مرتب‌سازی و شروع تایمر تغییر رفتاری ندارند.
- هیچ storage key، schema، auth، Supabase یا cloud-sync contract تغییر نکرده است.
- `cloud-sync.js`, `study-os-v93.js` و `study-space-core-v122.js` در این مرحله بازنویسی نشده‌اند.
- aliasهای App Shell نسخه‌های قبلی حفظ شده‌اند؛ `StudyOSAppShellV159` نیز افزوده شده است.

## کنترل کیفیت
- سه تست اختصاصی v159: 3/3 موفق.
- مجموعه کامل: 327 تست؛ 282 موفق، 42 شکست قدیمی، 3 ردشده.
- خط مبنای v158: 324 تست؛ 279 موفق، همان 42 شکست، 3 ردشده.
- multiset نام تست‌های ناموفق دقیقاً یکسان است؛ هیچ شکست تازه‌ای اضافه یا شکست قدیمی حذف نشده است.
- 41 فایل JavaScript سطح ریشه با `node --check` بررسی می‌شوند؛ نتیجه در `V159-TEST-RESULTS-FA.txt` ثبت شده است.
- stylesheetهای فعال با PostCSS parse می‌شوند؛ integrity بسته و تطابق Patch جداگانه بررسی می‌شود.

## محدودیت‌های اعلام‌شده
- مرورگر واقعی، Deploy Preview، Lighthouse/Web Vitals، موبایل/تبلت واقعی، visual cascade و PWA offline واقعی در این محیط آزمایش نشده‌اند.
- CSS Tasks اکنون route-level است، اما ظاهر نهایی پس از بارگذاری روی مرورگر واقعی باید بازبینی شود؛ این مرحله release gate است.
- هیچ merge، deploy یا انتشار به `main` انجام نشده است. شاخهٔ اصلی باید protected بماند.

## گام بعد
نقشهٔ وابستگی Calendar و Study Assistant در `CALENDAR-ASSISTANT-DEPENDENCY-MAP-V159-FA.md` ثبت شده است. گزینهٔ کم‌ریسک‌تر برای v160، جداسازی renderer تقویم پس از افزودن فرمان‌های Calendar به facade است. داده‌های تقویم، seed غیرمخرب و زمان‌بند یادآوری باید در سرویس/هسته بمانند؛ AI Assistant به علت رضایت، احراز هویت، فایل‌های پیوست و Edge Function حساس‌تر است و پس از تعریف boundary امن آن جدا شود.
