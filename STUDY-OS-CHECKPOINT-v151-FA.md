# نقطهٔ ادامهٔ پروژه Study OS — v151

## نسخهٔ مرجع
آخرین نسخهٔ توسعه: **v151 — Shared Study Service Facade**، بر پایهٔ v150.

## فایل‌های اصلی تغییرکرده
- `study-space-core-v122.js`: facade جدید `window.StudyOSStudyServicesV151` و رویداد ذخیرهٔ موفق.
- `dashboard-v106.js`: استفادهٔ مقدماتی از facade جدید با fallback به `StudyOSV93`.
- `index.html`: cache-bust هسته به `?v=151`.
- `sw.js`: cache فعال `study-os-shell-v151` و نسخهٔ جدید هسته در offline shell.
- `tests/v151-study-services.test.cjs`: تست‌های قرارداد سرویس، snapshot، events، سازگاری و cache.

## سرویس‌های موجود
`state`, `dates`, `catalog`, `plans`, `tasks`, `sessions`, `timer`, `reports`, `persistence`, `navigation`, `events`, `compat`.

- Snapshot برای خواندن داده‌ها ارائه می‌شود.
- `state.getLiveData()` فقط پل سازگاری موقت است؛ ماژول جدید نباید برای خواندن عادی یا ویرایش داده از آن استفاده کند.
- `StudyOSV93` حذف نشده و قرارداد قدیمی همچنان برقرار است.
- رویداد `studyos:study:data-saved` تنها پس از ذخیرهٔ موفق منتشر می‌شود.
- کلیدهای storage، schema و قرارداد cloud-sync تغییر نکردند.

## نتایج تست
- تست اختصاصی v151: **۸ موفق**.
- کل: **۲۷۶ تست، ۲۳۱ موفق، ۴۲ شکست، ۳ ردشده**.
- مقایسه با baseline v150: همان ۴۲ تست شکست‌خورده؛ هیچ شکست تازه و هیچ شکست حل‌شده‌ای مشاهده نشد.
- ۲۸ فایل JavaScript سطح اصلی از نظر نحوی بررسی شدند و خطایی نداشتند.

## محدودیت‌ها
- هیچ مرورگر واقعی، Deploy Preview، Lighthouse، دستگاه یا PWA آفلاین آزمایش نشده است.
- v151 به‌تنهایی بارگذاری اولیه را سبک‌تر نمی‌کند؛ facade حدود ۳ کیلوبایت به core اضافه کرده است. مرحلهٔ بعد باید rendererهای بزرگ را از core خارج و lazy-load کند.
- هیچ merge یا انتشار روی `main` انجام نشده است.

## گام بعدی دقیق
ابتدا renderer زمان‌سنج را از core جدا کن و وابستگی‌هایش را فقط از facade/adapter بگیر؛ سپس در رجیستری `StudyOSAppShellV148` به عنوان asset ماژول timer ثبت کن تا فقط با ورود به `#/timer` بارگذاری شود. قبل از حذف کد قدیمی، تست‌های behavior و fallback را اضافه کن. گزارش‌ها و مرور را پس از آن به‌صورت جداگانه بررسی کن. `cloud-sync.js` و `study-os-v93.js` را در این مرحله بازنویسی نکن.
