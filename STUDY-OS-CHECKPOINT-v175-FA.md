# نقطهٔ ادامهٔ Study OS — v175

## هویت نسخه
`Study OS v175 — Responsive & Accessibility Experience`

مبنا، بستهٔ کامل v174 و درخت ۴۴۰ فایلی آن است. این نسخه یک مرحلهٔ presentation/accessibility است و schema یا منطق ذخیره‌سازی را تغییر نمی‌دهد.

## کارهای انجام‌شده
- اصلاح دوگانگی ناوبری: ریل قدیمی دیگر فضای صفحه را رزرو یا ناوبری تکراری نمایش نمی‌دهد؛ ناوبری افقی v169 اصلی باقی مانده است.
- بازیابی عرض محتوای اصلی و استفاده از ابعاد منطقی برای RTL/LTR.
- تعریف واکنش‌گرایی در breakpointهای موبایل/تبلت/دسکتاپ، landscape کم‌ارتفاع و اندازه‌های فشرده.
- هدف لمسی حداقل ۴۴px برای کنترل‌های اصلی، Safe Area و جلوگیری از zoom فرم در لمس.
- focus-visible، forced-colors، reduced-motion، مدیریت متن طولانی، جدول و نواحی اسکرول.
- حفظ کشوی ویژهٔ مرکز آزمون.
- App Shell نسخهٔ 175.0.0، alias جدید V175 و ثبت CSS در preload و Service Worker.

## فایل‌های کلیدی
- `study-os-responsive-v175.css`
- `study-os-app-shell-v161.js`
- `index.html`
- `sw.js`
- `tests/v175-responsive-accessibility.test.cjs`
- `VERSION.txt`

## نتایج نهایی
- ۴۹۶ آزمون؛ ۴۹۳ موفق، صفر ناموفق، ۳ ردشدهٔ تاریخی.
- ۵۹ JS اصلی، ۶۵ فایل آزمون، ۶۸ CSS؛ بدون خطا.
- ۹۶ ورودی یکتا در Service Worker، بدون مسیر تکراری/مفقود.
- ۸۹ ارجاع محلی HTML، بدون فایل مفقود.
- ۲ فایل جدید کد/آزمون، ۲۸ فایل اصلاح‌شده، صفر حذف؛ پس از اضافه‌شدن ۷ سند تحویل، مجموع فایل‌های پروژه ۴۴۹ است.
- فایل‌های حیاتی پاسخ‌برگ، cloud sync، study core، manifest و کل پوشهٔ Supabase با v174 یکسان‌اند.

## محدودیت QA
اجرای واقعی اپ در Chromium به علت `ERR_BLOCKED_BY_ADMINISTRATOR` مسدود شد. تست fixture پوسته در ۷ viewport موفق بود، اما browser end-to-end خود اپ، Lighthouse، دستگاه واقعی، PWA offline و sync دو دستگاه هنوز اجرا نشده‌اند.

## وضعیت انتشار
هیچ Preview/Deploy/Commit/Push انجام نشده و `main` تغییر نکرده است.

## مرحلهٔ بعد
v176 — بهینه‌سازی عملکرد و وزن بارگذاری اولیه، بر پایهٔ اندازه‌گیری دارایی‌ها و تأیید عدم شکستن lazy loading، PWA و مسیرهای بخش‌ها.
