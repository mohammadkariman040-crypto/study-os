# نقطهٔ ادامهٔ پروژه — Study OS v164

تاریخ: ۴ دسامبر ۲۰۲۶
نسخهٔ پایه: v163 — Test Center Architecture Map
نسخهٔ فعلی: v164 — Test Center Read-Only Service Facade

## وضعیت

v164 تکمیل شده است. سرویس خواندنی نسخه‌دار مرکز آزمون در `study-space-core-v122.js` اضافه شده و Review/Reports از snapshot آن استفاده می‌کنند. هستهٔ `answer-sheet-core-v146.js` تنها مالک DB پاسخ‌برگ باقی مانده است و پس از ذخیرهٔ موفق محلی یا refresh ابری رویداد اختصاصی منتشر می‌کند.

## آزمون‌ها

- 382 آزمون کل
- 379 موفق
- 0 ناموفق
- 3 ردشدهٔ عمدی
- 45 فایل JS اصلی و 54 فایل تست بدون خطای syntax
- 60 فایل CSS بدون خطای PostCSS
- 73 ورودی یکتای precache بدون فایل مفقود

## قراردادهای حفاظت‌شده

- `pasokhBargDigitalV2`
- `pasokhBargStudyOS_v2`
- Cloud Sync `DATA_KEYS` فقط همین دو کلید
- `cloud-sync.js`، Supabase، `config.toml` و manifest عین v163
- APIهای قدیمی سازگاری بدون حذف

## فایل‌های مهم

- `TEST-CENTER-SERVICE-CONTRACT-V164-FA.md`
- `ARCHITECTURE-V164-STEP17-FA.md`
- `MANUAL-TEST-CHECKLIST-V164-FA.md`
- `V164-TEST-RESULTS-FA.txt`
- `V164-CHANGELOG-FA.md`

## محدودیت QA

تست‌ها فعلاً خودکار/ایستا بوده‌اند. مرورگر واقعی، Lighthouse، گوشی/تبلت فیزیکی و PWA آفلاین نصب‌شده هنوز بررسی نشده‌اند.

## ادامهٔ پیشنهادی: v165

- بررسی و مهاجرت مرحله‌ای مصرف‌کننده‌های باقیماندهٔ مرکز آزمون (به‌ویژه Library و مسیرهای قدیمی catalog).
- سپس طراحی command layer نوشتنی typed و مرکزی با نتیجهٔ قابل‌اعتماد، بدون تغییر مدل ذخیره‌سازی.
- اولویت با حفظ صحت پاسخ‌ها، کلیدها، تاریخچه، پشتیبان و sync است.

## انتشار

هیچ deploy، preview، commit، PR یا push انجام نشده است. GitHub `main` باید تا پایان یکپارچه‌سازی و اجازهٔ صریح کاربر دست‌نخورده بماند.
