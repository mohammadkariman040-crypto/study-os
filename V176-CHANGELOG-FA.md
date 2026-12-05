# تغییرات Study OS v176

## Performance Optimization & Cache Hygiene

- `index.html`: تمام ۱۹ اسکریپت خارجی با `defer` اجرا می‌شوند؛ ترتیب اجرایی قبلی حفظ شده است.
- `sw.js`: ۱۰ دارایی منسوخ از نصب آفلاین کنار گذاشته شدند؛ فایل‌ها در سورس حذف نشده‌اند.
- Service Worker: بازنشسته‌سازی cache پس از precache موفق انجام می‌شود تا نصب ناقص موجب حذف زودهنگام assetهای cache نشود.
- `VERSION.txt`: نسخهٔ پروژه به v176 به‌روزرسانی شد.
- تست‌های v162، v168، v170، v171 و v175 برای قرارداد جدید cache/version با حفظ هدف تاریخی‌شان تنظیم شدند.
- `tests/v176-performance-optimization.test.cjs`: هشت تست جدید برای script defer/order، cascade، cache retirement و route precache اضافه شد.

## داده‌ها و سرویس‌ها
هیچ تغییری در مدل داده، storage keys، پاسخ‌برگ، Cloud Sync، Supabase/Auth، نقش‌ها و تأیید حساب ایجاد نشد.

## آزمون
۵۰۲ کل؛ ۴۹۹ موفق؛ ۰ ناموفق؛ ۳ ردشدهٔ تاریخی.
