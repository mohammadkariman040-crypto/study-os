# نقطهٔ ادامهٔ Study OS — v158

## نسخهٔ مبنا و وضعیت
نسخهٔ جاری توسعه `Study OS v158 — Tasks Lazy Module` بر پایهٔ نسخهٔ تمیز v157 است. هیچ merge یا انتشار به `main` انجام نشده و `main` باید protected بماند.

## فایل‌های خروجی
- بستهٔ کامل: `Study-OS-v158-tasks-lazy-preview.zip`
- Changes-only: `Study-OS-v158-step11-changes-only.zip`
- Patch: `Study-OS-v158-step11.patch`
- مستندات: `ARCHITECTURE-V158-STEP11-FA.md`, `MANUAL-TEST-CHECKLIST-V158-FA.md`, `V158-TEST-RESULTS-FA.txt`, `V158-TEST-FAILURE-NAMES.txt`.

## تغییرات کد
- `tasks-module-v158.js` رابط کاربری کارها و کنترل‌های آن را مدیریت می‌کند.
- `study-os-app-shell-v158.js` ماژول را روی مسیر `#/tasks` به‌صورت on-demand بارگذاری می‌کند؛ aliasهای سازگار نسخه‌های قبلی حفظ شده‌اند.
- `renderTasks()` در core به bridge تبدیل شده؛ reconciliation V58 پیش از رندر در core باقی مانده است.
- ماژول از facade سرویس مشترک استفاده می‌کند: ساخت، ویرایش/تکمیل، حذف، اولویت، قالب، کپی دیروز، تکمیل گروهی، پاک‌سازی و مرتب‌سازی.
- `catalog.getTaskSubject()` و `catalog.setTaskSubject()` ترجیح درس کارها را می‌خوانند/ذخیره می‌کنند. قالب مرور در رجیستری هسته افزوده شده است.
- شروع تایمر از Task، metadata برنامهٔ پیوندخورده را منتقل می‌کند.
- `sw.js` به `study-os-shell-v158` ارتقا یافته و Tasks module در precache قرار دارد، اما در HTML/preload اولیه نیست.
- هیچ storage key، schema، Auth/Supabase یا cloud-sync contract تغییر نکرده است.

## اندازه‌ها
- Core v157: 150,657 raw / 41,420 gzip -9.
- Core v158: 132,819 raw / 37,368 gzip -9.
- کاهش: 17,838 raw (11.84٪)، 4,052 gzip (9.78٪).
- ماژول Tasks: 18,183 raw / 5,380 gzip -9.
- CSS Tasks هنوز سراسری است و در این مرحله lazy نشده است.

## تست‌ها
- v158 dedicated: 7/7 pass.
- v158 full suite: 324 total, 279 pass, 42 fail, 3 skipped.
- v157 baseline: 317 total, 272 pass, 42 fail, 3 skipped.
- نام هر 42 شکست در دو نسخه دقیقاً یکی است؛ هیچ شکست تازه یا ناپدیدشده‌ای وجود ندارد.
- 40 فایل JS سطح ریشه با `node --check` موفق.
- ZIP کامل و Changes-only هر دو با `unzip -t` موفق بودند. Patch با dry-run و اعمال واقعی روی نسخهٔ تمیز v157 موفق شد؛ درخت نهایی 268 فایل داشت و تمام فایل‌ها با پروژهٔ v158 byte-for-byte تطابق داشتند.

## موارد تأییدنشده
تست مرورگر واقعی، Netlify Deploy Preview، Lighthouse/Web Vitals، موبایل/تبلت، visual cascade و PWA offline واقعی اجرا نشده‌اند. این موارد پیش از انتشار نهایی الزامی‌اند.

## اعتبارسنجی بسته‌ها
- Full ZIP: 4,885,424 bytes.
- Changes-only ZIP: 121,029 bytes.
- Patch: 114,513 bytes.
- SHA256 full ZIP: `f4044389486273f118ce3f3ba0710c1c0c3bcdd52d2b8da9e3a82caa315d9815`.
- SHA256 changes ZIP: `321cbfc11541e7a6753c61624a5ded16fbe05dd8bc62f366dee85c862b9203c6`.
- SHA256 patch: `3e17b36dabf032a093511121ce7b03dbb29b6e63d95c0321386ad61d5a846194`.

## گام بعد
v159: انتقال CSS اختصاصی Tasks به فایل CSS مستقل و بارگذاری route-level با حفظ cascade. سپس مرور وابستگی‌های Calendar و Study Assistant برای انتخاب گام بعدی. `main` protected بماند و بدون تأیید صریح deploy/merge نشود.
