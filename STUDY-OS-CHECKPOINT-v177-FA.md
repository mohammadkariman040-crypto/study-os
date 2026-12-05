# نقطهٔ ادامهٔ Study OS — v177

## نسخه
`Study OS v177 — Final Integration & Quality Assurance (Release Candidate)`

## مبنا و تغییرات
- مبنا: سورس کامل v176.
- نسخهٔ v177 هیچ منطق اجرایی محصول را تغییر نداده است.
- `VERSION.txt` به v177 ارتقا یافته است.
- پنج تست نسخه‌ای قدیمی با marker v177 هماهنگ شده‌اند.
- ۱۷ تست یکپارچگی جدید در `tests/v177-final-integration.test.cjs` اضافه شده‌اند.
- مستندات Release Candidate، گزارش QA، ممیزی و manifest اضافه شده‌اند.

## نتیجهٔ کل suite
- ۵۲۱ آزمون؛ ۵۱۸ موفق؛ ۰ ناموفق؛ ۳ skipped تاریخی.
- تست‌های اختصاصی v177: ۱۷/۱۷ موفق.
- JavaScript ریشه: ۵۹ فایل، بدون خطای نحوی.
- JavaScript/CJS تست‌ها: ۶۷ فایل، بدون خطای نحوی.
- CSS: ۶۸ فایل، بدون خطای PostCSS.
- Service Worker: ۸۶ دارایی یکتا؛ بدون فایل مفقود یا مسیر تکراری.
- رجیستری: ۱۵ ماژول؛ ۱۳ مقصد ناوبری عمومی؛ Music در Quick Access؛ Manual Entry داخلی.

## فایل‌ها و قراردادهای محافظت‌شده
در مقایسه با سورس v175، موارد زیر بایت‌به‌بایت یکسان باقی مانده‌اند:
- `answer-sheet-core-v146.js`
- `cloud-sync.js`
- `manifest.webmanifest`
- `study-space-core-v122.js`
- `supabase/config.toml`
- `supabase/functions/study-ai/index.ts`
- تمام درخت `supabase/`

هیچ storage key، allowlist ابری، schema، Auth، Edge Function یا قرارداد تأیید سرپرست تغییر نکرده است.

## QA واقعی که اجرا نشده
- Chromium با `ERR_BLOCKED_BY_ADMINISTRATOR` نتوانست برنامه را باز کند.
- مرور واقعی UI، screenshot، Lighthouse و Web Vitals انجام نشده‌اند.
- نصب/اجرای PWA آفلاین روی مرورگر یا دستگاه واقعی اجرا نشده است؛ فقط شبیه‌سازی رفتار SW در Node انجام شده.
- گوشی، تبلت و همگام‌سازی واقعی چنددستگاهی آزمایش نشده‌اند.

## وضعیت انتشار
Release Candidate برای بازبینی است. تا قبل از اجرای QA مرورگر/دستگاه و تأیید کاربر هیچ Deploy، Commit، Push یا merge انجام نشود؛ `main` دست‌نخورده است.

## ادامه
پس از بازبینی کاربر، چک‌لیست دستی v177 روی مرورگر و دستگاه واقعی اجرا شود؛ ایرادهای واقعی به‌صورت patch مستقل اصلاح و سپس Release Candidate بازبسته‌بندی شود.
