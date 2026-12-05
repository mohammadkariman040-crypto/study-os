# نقطهٔ ادامهٔ Study OS — v157

## نسخهٔ مبنا
`Study OS v157 — Planning Lazy Module` بر پایهٔ نسخهٔ تمیز v156.

## خروجی‌ها
- بستهٔ کامل: `Study-OS-v157-planning-lazy-preview.zip`
- Changes-only: `Study-OS-v157-step10-changes-only.zip`
- Patch: `Study-OS-v157-step10.patch`
- مستندات: `ARCHITECTURE-V157-STEP10-FA.md`, `MANUAL-TEST-CHECKLIST-V157-FA.md`, `V157-TEST-RESULTS-FA.txt`, `V157-TEST-FAILURE-NAMES.txt`.

## تغییرات مهم
- `planning-module-v157.js` رندر و تعاملات برنامه‌ریزی را به‌صورت مستقل نگه می‌دارد.
- `study-os-app-shell-v157.js` route `#/planning` و alias قدیمی `planner` را ثبت کرده و اسکریپت را فقط هنگام ورود به برنامه‌ریزی بارگذاری می‌کند.
- فایل Planning در HTML/preload اولیه حضور ندارد؛ در Service Worker برای استفادهٔ آفلاین پس از نصب precache شده.
- `renderPlanner()` در core به bridge تبدیل شده است؛ reconciliation نسخهٔ V58 پیش از نمایش در core باقی است.
- `StudyOSStudyServicesV157` alias سازگار سرویس v156 است؛ `catalog.getPlannerSubject()` ترجیح ذخیره‌شدهٔ درس برنامه‌ریزی را بدون افشای کل داده برمی‌گرداند.
- عملیات UI از فرمان‌های typed Plans در facade استفاده می‌کنند؛ تغییر مستقیم `localStorage` یا data از ماژول انجام نمی‌شود.
- منطق ذخیره، rollback، Plan↔Task mirror، Timer/session و sync در core محفوظ است.
- قالب ارقام/ساعت با رفتار قبلی و روزهای هفته با ترتیب شنبه‌محور هماهنگ است.

## اندازه‌گیری
- Core v156: 165,154 bytes raw / 44,609 gzip -9.
- Core v157: 150,657 bytes raw / 41,347 gzip -9.
- کاهش core: 14,497 bytes خام (حدود 8.78%).
- planning module: 20,334 bytes raw / 6,109 gzip -9؛ فقط هنگام ورود به مسیر بارگیری می‌شود.

## تست‌ها
- تست‌های مختص v157: 7/7 موفق.
- کل: 317؛ موفق 272؛ شکست 42؛ ردشده 3.
- v156 baseline: کل 310؛ موفق 265؛ شکست 42؛ ردشده 3.
- نام تمام 42 تست شکست‌خورده در دو نسخه دقیقاً یکی است؛ regression تازه‌ای دیده نشده.
- 38 فایل JS سطح ریشه با `node --check` موفق.

## موارد تأییدنشده
تست مرورگر، Netlify Deploy Preview، Lighthouse/Web Vitals، موبایل/تبلت واقعی و PWA offline واقعی اجرا نشده‌اند. CSS برنامه‌ریزی هنوز سراسری است.

## وضعیت انتشار
هیچ merge، push ادغامی یا production deploy در `main` انجام نشده؛ `main` protected باقی بماند.

## گام بعد
v158: استخراج renderer بخش Tasks به فایل مستقل و lazy-load روی `#/tasks`؛ با حفظ رفتارهای template، اولویت، کپی دیروز، تکمیل گروهی، پاک‌سازی، ترتیب، mirror ارتباطی با Plan، Timer و persistence.
