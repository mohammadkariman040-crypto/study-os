# تغییرات Study OS v170

## افزوده‌شده
- ماژول `home-dashboard-v170.js` برای خانه/صفحهٔ امروز.
- stylesheet مستقل `study-os-home-v170.css` با scope مشخص و responsive layout.
- تست‌های اختصاصی `tests/v170-home-dashboard.test.cjs`.
- گزارش معماری، چک‌لیست دستی، static audit و checkpoint نسخهٔ v170.

## اصلاح‌شده
- `dashboard-v106.js`: renderer رسمی Home اضافه شد و در زمان mount/refresh اولویت دارد؛ fallback قدیمی حفظ شده است.
- `index.html`: cache query داشبورد به v170 به‌روزرسانی شد؛ ماژول و stylesheet خانه اضافه شدند.
- `sw.js`: ماژول و stylesheet جدید به precache افزوده شدند؛ cache فعال `study-os-shell-v167` تغییر نکرد.
- `VERSION.txt`: شناسهٔ نسخه به v170 تغییر کرد.
- تعدادی از تست‌های تاریخی که query داشبورد v150 را سخت‌کد کرده بودند، با query فعال v170 هماهنگ شدند؛ آزمون‌ها حذف یا skip اجباری نشده‌اند.
- آزمون تعداد precache به ۷۷ دارایی یکتا به‌روزرسانی شد.

## منطق خانه
- داده‌ها از سرویس‌های رسمی و snapshotهای خواندنی می‌آیند.
- تکمیل کار از `tasks.setDone` و شروع جلسه از `timer.start` انجام می‌شود.
- هدف روزانه با تنظیم فعلی focus هم‌راستا شد.
- زمان جلسهٔ فعال در مجموع زمان امروز و نمودار امروز لحاظ می‌شود.
- جلسهٔ متوقف‌نشده به‌صورت خودکار با جلسهٔ جدید جایگزین نمی‌شود.
- رویداد تغییر زبان از `document` دریافت می‌شود.

## محافظت‌شده
- Test Center، Cloud Sync، Supabase/Auth، storage keys، manifest و schemaها تغییر نکرده‌اند.
- هیچ تغییر Deploy، Preview، GitHub push یا commit انجام نشده است.
