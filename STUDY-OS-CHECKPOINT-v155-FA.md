# نقطهٔ ادامهٔ پروژه Study OS — v155

## نسخهٔ فعلی
`Study OS v155 — Review CSS Lazy Asset` بر پایهٔ v154.

## فایل‌ها
- بسته کامل: `/mnt/data/Study-OS-v155-review-css-lazy-preview.zip`
- بسته تغییرات: `/mnt/data/Study-OS-v155-step8-changes-only.zip`
- patch: `/mnt/data/Study-OS-v155-step8.patch`
- این checkpoint: `STUDY-OS-CHECKPOINT-v155-FA.md`
- معماری: `ARCHITECTURE-V155-STEP8-FA.md`
- نقشهٔ Planning/Tasks: `PLANNING-TASKS-DEPENDENCY-MAP-V155-FA.md`
- چک‌لیست: `MANUAL-TEST-CHECKLIST-V155-FA.md`
- نتیجهٔ تست‌ها: `V155-TEST-RESULTS-FA.txt`

## تغییر v155
- ۲۹۰ قاعده و ۶۴۳ selector اختصاصی مرور از ۱۴ فایل CSS سراسری و ۳ بلوک inline جدا شدند.
- `review-module-v155.css` با حجم خام ۶۴٬۱۷۹ بایت ساخته شد؛ ۶۱٬۷۴۴ بایت محتوای selector-specific از stylesheetهای global خارج شده است.
- ۱۴ فایل global با نسخه‌های `*.base-v155.css?v=155` جایگزین شدند؛ فایل‌های قدیمی حذف نشده‌اند.
- App Shell نسخهٔ v155، CSS مرور را فقط هنگام ورود به `#/review` و پیش از اسکریپت Review بارگذاری می‌کند.
- Service Worker cache به v155 ارتقا یافته؛ CSS ماژول برای آفلاین پس از نصب precache شده است، اما در HTML/preload شروع صفحه وجود ندارد.
- ۶۶ asset path یکتا در shell؛ duplicateها پاک‌سازی شده‌اند.
- آیکون مرور و marker «برای مرور» در Test Center global مانده‌اند.
- هیچ تغییر در داده، core، localStorage schema/keys، auth/Supabase یا cloud-sync انجام نشده است.

## تست‌ها
- ۲۹۵ کل، ۲۵۰ pass، ۴۲ fail، ۳ skipped.
- baseline v154: ۲۹۱ کل، ۲۴۶ pass، ۴۲ fail، ۳ skipped.
- اسامی ۴۲ تست شکست‌خورده دقیقاً برابر baseline است.
- ۳۵ فایل JS و ۱۵ فایل CSS از نظر نحوی/parse تأیید شدند.
- مرورگر واقعی، Deploy Preview، دستگاه‌ها، Lighthouse و آفلاین واقعی اجرا نشده‌اند.

## نکات باقی‌مانده
- باید cascade و ظاهر Review در مرورگر واقعی بازبینی شود؛ CSS route-level در پایان ورود اضافه می‌شود.
- CSS Timer/Reports/Review هنوز کاملاً همه در سطح فایل/باندل مستقل route-level تفکیک نشده است؛ این milestone فقط CSS Review را انجام داد.
- Planning و Tasks rendererها هنوز در `study-space-core-v122.js` هستند.

## گام بعدی v156
تکمیل mutation API در `StudyOSStudyServices` برای Plans و Tasks، با حفظ تمام منطق V58 و اتصال Timer؛ سپس rendererهای Planning/Tasks به‌صورت مرحله‌ای lazy شوند. نقشهٔ کامل در `PLANNING-TASKS-DEPENDENCY-MAP-V155-FA.md` است.

## قواعد انتشار
- `main` protected بماند.
- هیچ merge یا production deploy بدون تأیید صریح کاربر انجام نشود.
- قبل از انتشار واقعی، مرورگر/موبایل/تبلت، navigation, Test Center, Review, Timer, Reports, Plan↔Task, cloud sync, PWA offline و Lighthouse باید آزمایش شوند.
