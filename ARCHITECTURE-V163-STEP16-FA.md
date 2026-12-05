# Study OS v163 — نقشه‌برداری معماری مرکز آزمون

## هدف
ثبت معماری واقعی، مالکیت داده، وابستگی‌های بین‌بخشی و قراردادهای رویدادی مرکز آزمون، پیش از هرگونه جابه‌جایی کد در v164.

## تغییرات این مرحله
- اضافه‌شدن `TEST-CENTER-DEPENDENCY-MAP-V163-FA.md` با نمودار مسیر بارگذاری، مخازن، رویدادها و ماتریس وابستگی ماژول‌ها.
- اضافه‌شدن `TEST-CENTER-SERVICE-CONTRACT-V163-FA.md` برای قرارداد داده و مرز سرویس پیشنهادی.
- اضافه‌شدن ۱۱ آزمون قراردادی در `tests/v163-test-center-architecture-contract.test.cjs`.
- هیچ فایل اجرایی محصول تغییر نکرده است؛ HTML، CSS، JavaScript اصلی، Service Worker، Manifest، cloud sync و Supabase بدون تغییر نسبت به v162 باقی مانده‌اند.

## یافته‌های اصلی
1. Test Center یک route حیاتی lazy-loaded با CSS و JS اختصاصی است.
2. مالک دادهٔ پاسخ‌برگ `pasokhBargDigitalV2` است.
3. مالک داده‌های برنامه/مرور/جلسه `pasokhBargStudyOS_v2` است.
4. Review و Reports read-modelهای ترکیبی از این دو مخزن دارند؛ import/export و deletion باید این دو حوزه را جدا ولی سازگار نگه دارد.
5. Cloud Sync فقط همین دو مخزن آموزشی را sync می‌کند.
6. Review از طریق رویداد، به آزمون و سؤال دقیق برمی‌گردد.
7. timer آزمون از stopwatch اصلی مستقل است.

## دامنهٔ اعتبارسنجی
- ۱۱ آزمون جدید معماری؛
- اجرای کل suite موجود؛
- بررسی syntax برای آزمون جدید و فایل‌های اجرایی بدون تغییر؛
- مقایسهٔ فایل‌های اجرایی با baseline v162؛
- عدم اجرای مرورگر واقعی یا دستگاه فیزیکی در این مرحله.

## مرز عدم تغییر
هیچ تغییر schema، کلید storage، قرارداد API، منطق sync، نقش/احراز هویت، Edge Function، migration، secret یا کد اجرایی انجام نشده است. هیچ commit/push/PR، Preview یا Deploy نیز انجام نشده است.

## مرحلهٔ بعد
v164: ساخت facade صریح و آزمون‌پذیر برای دامنهٔ Test Center، ابتدا read-only؛ سپس اتصال تدریجی Review/Reports به آن. تا زمان پوشش کافی، تغییر مستقیم `answer-sheet-core`، schema و Cloud Sync متوقف می‌ماند.
