# ماتریس نهایی QA — Study OS v177

| حوزه | روش | وضعیت | نتیجه/محدودیت |
|---|---|---|---|
| رگرسیون کل پروژه | Node test runner | موفق | ۵۲۱ کل، ۵۱۸ موفق، ۰ ناموفق، ۳ تاریخی skipped |
| یکپارچگی ماژول/ناوبری | Node VM harness | موفق | ۱۷ از ۱۷ آزمون v177 |
| بارگذاری lazy ماژول | Node VM harness | موفق | ترتیب CSS→JS، dedupe، concurrency، retry و stale-route |
| Service Worker install/activate/fetch | Node VM harness | موفق | precache، retired-cache pruning، offline fallback و bypass |
| JavaScript syntax | `node --check` | موفق | ۵۹ root JS + ۶۷ test JS/CJS |
| CSS parsing | PostCSS | موفق | ۶۸ فایل، بدون خطا |
| HTML local references | static resolver | موفق | ارجاع‌های محلی بررسی و resolve شدند |
| PWA manifest | JSON + icon existence | موفق | فارسی/RTL و آیکون‌های محلی معتبر |
| protected data/backend files | byte comparison | موفق | هسته‌ها، sync، manifest و Supabase بدون تغییر |
| اجرای Chromium واقعی | Playwright + Chromium | مسدود | `ERR_BLOCKED_BY_ADMINISTRATOR` |
| Lighthouse / Web Vitals | مرورگر واقعی | اجرا نشده | نیازمند محیط مرورگر مجاز |
| PWA نصب‌شدهٔ آفلاین | دستگاه/مرورگر واقعی | اجرا نشده | شبیه‌سازی Node جایگزین نیست |
| موبایل/تبلت واقعی | دستگاه فیزیکی | اجرا نشده | نیازمند آزمون دستی |
| sync چنددستگاهی واقعی | دو دستگاه و حساب | اجرا نشده | نیازمند جلسهٔ عملی با حساب مجاز |

## تصمیم انتشار
**وضعیت: Release Candidate مشروط.** آزمون‌های خودکار/ایستا سبز هستند، ولی امضای نهایی انتشار تا اجرای مرورگر و دستگاه واقعی صادر نمی‌شود.
