# گزارش تغییرات Study OS v175

## تجربهٔ واکنش‌گرا و دسترس‌پذیری
- لایهٔ CSS مستقل `study-os-responsive-v175.css` اضافه شد.
- ناوبری افقی v169 به‌عنوان ناوبری canonical حفظ شد و ریل قدیمی بدون حذف کد سازگاری از نمایش خارج شد.
- فضای محتوای اصلی از حاشیهٔ رزروشدهٔ ریل قدیمی آزاد شد.
- پشتیبانی layout از RTL/LTR با logical properties، متن‌های طولانی، جدول‌ها و code blockها تقویت شد.
- breakpointهای ۹۰۰، ۶۰۰ و ۳۸۰ پیکسل، landscape کم‌ارتفاع، touch، reduced-motion، forced-colors، Safe Area و print اضافه شدند.
- اندازهٔ کنترل‌های مهم برای touch حداقل ۴۴×۴۴ است؛ اندازهٔ فونت فیلدهای ورودی در touch حداقل ۱۶px است.
- نشانگر focus-visible تقویت شد و کشوی ویژهٔ مرکز آزمون حفظ شد.

## نسخه‌بندی و آفلاین
- App Shell از 174.0.0 به 175.0.0 ارتقا یافت.
- `StudyOSAppShellV175` به‌عنوان alias جدید معرفی و aliasهای قبلی حفظ شدند.
- stylesheet جدید preload و به Service Worker precache اضافه شد.
- namespace کش ثابت `study-os-shell-v167` حفظ شده است تا سازگاری rollout فعلی دست‌نخورده بماند؛ فایل shell دارای query version جدید است.

## آزمون‌ها
- ۱۰ آزمون جدید برای responsive/accessibility.
- انتظارات آزمون‌های قبلی دربارهٔ آخرین لایهٔ CSS، نسخهٔ App Shell و تعداد assetهای precache به‌روزرسانی شدند.
- مجموعهٔ نهایی: ۴۹۶ کل، ۴۹۳ موفق، صفر ناموفق، ۳ ردشدهٔ تاریخی.

## حفاظت داده
هیچ تغییری در `answer-sheet-core-v146.js`، `cloud-sync.js`، `study-space-core-v122.js`، manifest یا درخت `supabase/` انجام نشد. Storage keys، sync allowlist، Auth و guardian approval contracts دست‌نخورده‌اند.

## محدودیت‌ها
بررسی واقعی اپ در Chromium به خطای محیطی `ERR_BLOCKED_BY_ADMINISTRATOR` برخورد کرد. تنها fixture پوسته در Chromium آزمایش شده است. Lighthouse، دستگاه فیزیکی، PWA offline و sync واقعی بین دو دستگاه انجام نشده‌اند.
