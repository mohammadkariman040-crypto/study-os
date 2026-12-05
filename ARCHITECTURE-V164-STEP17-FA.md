# معماری v164 — سرویس خواندنی مرکز آزمون

## خلاصهٔ تغییر

در v164 یک adapter خواندنی نسخه‌دار به هستهٔ Study OS افزوده شد تا مصرف‌کننده‌های بین‌بخشی به‌جای خواندن مستقیم دادهٔ زندهٔ مرکز آزمون، snapshot مستقل بگیرند. این milestone عمداً نوشتن و انتقال مالکیت داده را انجام نمی‌دهد.

## جریان داده

```text
answer-sheet-core-v146.js
  ├─ مالک DB و persist
  ├─ localStorage: pasokhBargDigitalV2
  ├─ اطلاع از ذخیرهٔ موفق محلی ─┐
  └─ اطلاع از refresh ابری ─────┤
                               ▼
study-space-core-v122.js — testCenterServiceV164
  ├─ getSnapshot / getSubjects / getBooks
  ├─ getExam / getQuestion / getDailyRows
  └─ subscribe + detached snapshot
       ├─ Review.getSnapshot
       ├─ Reports.getTestRows
       └─ Reports.getTotals
              └─ Dashboard reports consumer
```

## جزئیات تغییر

1. تابع `getTestCenterDBSnapshotV164()` یک نسخهٔ جداشده از DB آزمون می‌سازد و آرایه‌های اصلی را در صورت نبود، به آرایهٔ خالی نرمال می‌کند.
2. سرویس `testCenterServiceV164` با قرارداد `test-center-read-v1` اضافه شد.
3. Review، Reports و آمار مصرف‌شده توسط Dashboard از snapshot adapter استفاده می‌کنند.
4. هستهٔ مرکز آزمون پس از persist موفق محلی یا refresh ابری، رویداد namespaced منتشر می‌کند.
5. query version در HTML، app shell و Service Worker به v164 تغییر کرد و cache فعال `study-os-shell-v164` است.
6. آزمون‌های وابسته به version/cache فعلی به نسل v164 به‌روزرسانی شدند.

## آنچه عمداً انجام نشد

- هیچ mutation API جدیدی در facade ارائه نشد.
- هیچ ساختار localStorage یا Cloud Sync بازنویسی نشد.
- هیچ migration داده یا تغییر Supabase انجام نشد.
- UI و CSS، رفتار پاسخ‌برگ یا مسیر تایمر آزمون بازطراحی نشد.
- مسیر مستقیم برخی مصرف‌کننده‌های قدیمی/کتابخانه هنوز به‌عنوان adapter سازگاری موجود است و باید در milestone بعدی جداگانه بررسی شود.

## آزمون و اعتبارسنجی

- Node test suite: 382 total / 379 pass / 0 fail / 3 skipped.
- Root JavaScript: 45 فایل، بدون خطای syntax.
- Test JavaScript: 54 فایل، بدون خطای syntax.
- CSS: 60 فایل، parse موفق.
- Service Worker precache: 73 URL یکتا، بدون مسیر محلی مفقود.
- `cloud-sync.js`, `manifest.webmanifest`, `config.toml` و تمام 11 فایل زیر `supabase/` نسبت به v163 بایت‌به‌بایت یکسان‌اند.

این نتایج آزمون خودکار و بررسی ایستا هستند؛ مرورگر واقعی، Lighthouse، دستگاه فیزیکی یا تست PWA نصب‌شده در این مرحله اجرا نشده‌اند.
