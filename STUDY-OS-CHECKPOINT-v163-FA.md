# Study OS — نقطهٔ ادامه v163

## هویت نسخه
- نسخه: `Study OS v163 — Test Center Architecture Map`
- مبنا: سورس کامل v162.
- مسیر کاری: `work-v163-project/Study-OS-v163`.
- این بسته ادامهٔ خط توسعهٔ محلی است؛ مخزن GitHub قدیمی مبنا قرار نگرفته است.

## کارهای انجام‌شده
- معماری route و lazy-loading مرکز آزمون مستند شد.
- مالکیت دو مخزن `pasokhBargDigitalV2` و `pasokhBargStudyOS_v2` تفکیک شد.
- مدل Exam DB و Study DB، پیوندهای Review/Reports/Dashboard و ثبت آزمون دستی بررسی شد.
- پل Cloud Sync، رویدادهای remote apply، مسیر Review → Test Center و مستقل‌بودن دو زمان‌سنج مستند شد.
- ریسک import اختصاصی Test Center و metadata مرور مستقل ثبت شد.
- ۱۱ آزمون قراردادی جدید اضافه شد؛ فقط تست و مستندات تغییر کرده‌اند.

## اصول تثبیت‌شده برای v164
- دو کلید storage فعلی و allowlist ابری حفظ شوند.
- پاسخ‌ها و Questionهای اصلی همچنان فقط یک source of truth داشته باشند.
- Review metadata در مخزن Study OS بماند؛ `examId:questionNo` پایدار بماند.
- حذف و resize آزمون باید cleanup دقیق Review metadata را حفظ کند.
- import/export اختصاصی Test Center با backup کامل تفکیک شود.
- timer آزمون و stopwatch اصلی به یک state machine تبدیل نشوند.

## اعتبارسنجی
کل suite: 376 آزمون؛ 373 موفق؛ صفر ناموفق؛ 3 ردشدهٔ عمدی.
- JavaScript اصلی: 45/45؛ تست‌ها: 54/54؛ CSS: 60/60.
- Service Worker: 74 ورودی یکتا؛ بدون asset مفقود؛ Manifest فارسی/RTL.
- گزارش کامل در `V163-TEST-RESULTS-FA.txt` است.

## عدم انتشار
- بدون Preview / Deploy.
- بدون commit / push / merge / PR.
- `main` دست‌نخورده است.

## گام بعد
v164: facade رسمی و read-only برای Test Center، سپس مهاجرت تدریجی مصرف‌کننده‌ها؛ مالکیت storage و behavior در هستهٔ فعلی باقی بماند تا وقتی مسیر جدید کامل و آزموده شده باشد.
