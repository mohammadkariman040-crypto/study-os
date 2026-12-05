# Study OS — نقطهٔ ادامه v161

## وضعیت
- نسخهٔ توسعه: `Study OS v161 — Study Assistant Lazy Module + Assistant Service`.
- مبنا: نسخهٔ کامل v160.
- این نسخه فقط پیش‌نمایش توسعه است؛ در `main` ادغام یا در سایت اصلی منتشر نشده است.

## خروجی‌ها
- Full Preview ZIP: `/mnt/data/Study-OS-v161-assistant-lazy-preview.zip`
- Changes-only ZIP: `/mnt/data/Study-OS-v161-step14-changes-only.zip`
- Patch: `/mnt/data/Study-OS-v161-step14.patch`
- مستندات: `ARCHITECTURE-V161-STEP14-FA.md`, `ASSISTANT-SERVICE-CONTRACT-V161-FA.md`, `MANUAL-TEST-CHECKLIST-V161-FA.md`, `V161-TEST-RESULTS-FA.txt`, `V161-TEST-FAILURE-NAMES.txt`, `V161-ASSISTANT-CSS-STATS.json`.

## کارهای انجام‌شده
- رابط دستیار به `assistant-module-v161.js` و استایل route به `assistant-module-v161.css` منتقل شده است.
- app shell v161 route `#/study-assistant` را ثبت می‌کند و CSS قبل از JS فقط هنگام ورود بارگیری می‌شود.
- سرویس `StudyOSStudyServicesV161.assistant` در هسته، تاریخچه، رضایت‌ها، فایل، احراز نشست، ارسال و لغو درخواست را مدیریت می‌کند.
- تاریخچه با کلید قبلی `studyOS_AI_CHAT_DEVICE_V93` فقط محلی می‌ماند؛ هیچ داده‌ای به cloud-sync اضافه نشده است.
- قرارداد درخواست `/functions/v1/study-ai` بدون تغییر حفظ شده است.
- فهرست offline service worker شامل CSS/JS ماژول دستیار است، در حالی که HTML startup آن‌ها را لود نمی‌کند.
- فرم در زمان خطای ارسال، متن draft، فایل و تأیید حذف شناسه‌ها را نگه می‌دارد.

## نتایج آزمون نهایی
- Full suite: 349 total, 304 passed, 42 failed, 3 skipped.
- v160 baseline: 337 total, 292 passed, 42 failed, 3 skipped.
- 42 نام شکست فعلی دقیقاً با 42 شکست از قبل شناخته‌شدهٔ v160 یکسان است؛ هیچ شکست جدید و هیچ شکست baseline مفقود نیست.
- آزمون اختصاصی v161: 12/12.
- 45 فایل JavaScript ریشه با `node --check`.
- 60 فایل CSS ریشه با PostCSS parse.
- Service Worker: 73 دارایی یکتا، بدون مسیر گمشده یا تکراری.

## فایل‌ها/قراردادهای ثابت
- `cloud-sync.js`, `supabase/functions/study-ai/index.ts`, `supabase/config.toml`, `manifest.webmanifest` byte-identical با v160 هستند.
- history key و body/headers مربوط به Edge Function تغییر نکرده‌اند.
- schema و secrets تغییر نکرده‌اند.
- `main` محافظت شده؛ merge/deploy انجام نشود مگر با مجوز روشن.

## محدودیت‌های صریح
- browser real-run، Netlify Deploy Preview، Lighthouse/Web Vitals، موبایل/تبلت فیزیکی و PWA offline واقعی اجرا نشده‌اند.
- آزمون‌های فعلی unit/static هستند و نمایش واقعی/cascade باید در مرورگر بازبینی شود.
- مرحلهٔ بعد: اجرای چک‌لیست دستی v161 روی Deploy Preview و رفع ایرادهای واقعی UI/شبکه، پیش از هرگونه انتشار.
