# گزارش تغییرات Study OS v174

## افزوده‌شده
- `assistant-module-v174.js` و `assistant-module-v174.css`: رابط جدید دستیار مطالعه.
- `music-module-v174.js`: صفحهٔ موسیقی و کنترل Media API قبلی.
- `cloud-space-module-v174.js`: صفحهٔ دسترسی به فضای ابری.
- `management-module-v174.js`: صفحهٔ دسترسی به کنسول مدیریت.
- `service-modules-v174.css`: stylesheet مشترک سه صفحهٔ Music / Cloud / Management.
- `tests/v174-tools-services.test.cjs`: ۹ آزمون اختصاصی مسیرها، سرویس‌ها و ماندگاری پخش‌کننده.

## تغییرکرده
- App Shell و `index.html` برای نسخهٔ ۱۷۴ و بارگذاری تنبل چهار مسیر.
- Dashboard برای فعال‌کردن topbar Cloud/Management و routeهای جدید، بدون حذف دسترسی Quick Access موسیقی.
- `study-os-v93.js` برای API خواندن و کنترل Media service روی تنظیمات محلی موجود.
- `sw.js` برای cache کردن دارایی‌های جدید و استفاده از نسخهٔ App Shell v174.
- تست‌های قدیمی مسیر/نسخه/ناوبری به قراردادهای فعلی به‌روزرسانی شدند.
- `VERSION.txt` به v174 ارتقا یافته است.

## مرزهای تغییر
هیچ فایل اجرایی در `supabase/` تغییر نکرده است. `cloud-sync.js`، هستهٔ Study Space، هستهٔ Test Center، manifest و storage keys ثابت مانده‌اند. هیچ نقش یا دسترسی مدیریتی سمت کلاینت اضافه نشده است.

## آمار اختلاف با v173
- افزوده‌شده: ۷ فایل اجرایی/آزمون + ۸ مستند نسخه.
- تغییرکرده: ۳۰ فایل.
- حذف‌شده: صفر.
- تغییرات اجرایی محصول در شش فایل جدید و ۳۰ فایل موجود اعمال شده‌اند؛ فایل‌های مستندات برای handoff و قابلیت بازبینی اضافه شده‌اند.
