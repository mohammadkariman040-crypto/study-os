# نقطهٔ ادامهٔ پروژه Study OS — v168

## نسخهٔ جاری
`Study OS v168 — UX Discovery + Design System Blueprint` بر پایهٔ ZIP کامل v167.

## مبنا و صحت
- ورودی: `Study-OS-v167-answer-sheet-command-service (1).zip`
- SHA-256 ورودی: `1f2b9b163451e97d8efffb96ecbeb2c5adebe45dbd9de6e8a2d33a98a746294f`
- سورس استخراج‌شده: 354 فایل، حدود 8.6 MiB.
- نسخهٔ marker قبلی در `VERSION.txt` اشتباهاً v164 بود؛ در v168 اصلاح شد.

## تغییرات اجرایی
فقط `VERSION.txt` تغییر کرد. هیچ HTML/CSS/JS، storage, sync, auth, Supabase, manifest یا service worker تغییر نکرد.

## آزمون‌ها
- `node --test tests/*.test.cjs`: 429 کل، 426 موفق، صفر ناموفق، 3 Skip تاریخی.
- 3 Skip به fixture اختیاری v91 وابسته‌اند.
- جزئیات اندازه‌گیری static در `V168-STATIC-AUDIT.json` قرار دارد.

## مبانی طراحی تثبیت‌شده
- ماز مرجع الهام برای الگوهای آموزشی است، نه قالبی برای clone یا کپی اختصاصی.
- هویت Study OS چهارقطره‌ای حفظ می‌شود.
- هدر ثابت و ناوبری اصلی در یک ردیف؛ بدون auto-hide.
- rail عمومی حذف؛ پنل راست فقط در Test Center و با hide واقعی.
- موسیقی در Quick Access؛ Cloud و Management در main navigation؛ Settings مرکز تم/فونت/glass/motion.
- اولویت اصلی: Test Center، پاسخ‌برگ، save status، review/report integration و responsive.
- Cloud Sync, Auth, guardian approval, local storage contracts و Supabase محافظت می‌شوند.

## گام بعدی
v169 — App Shell & Navigation Foundation: ساخت header پایدار و main navigation row، حفظ hash routes و deep links، mapping مقصدهای یکتا، quick access، و یکپارچه‌سازی تنظیمات؛ با آزمون تمام 15 مسیر و بدون تغییر داده.

## QA انجام‌نشده
- Lighthouse و trace شبکه واقعی
- runtime browser visual regression در تمام viewportها
- گوشی/تبلت فیزیکی و iOS Safari
- PWA install/offline/reconnect

## انتشار
هیچ preview/deploy/push انجام نشده و GitHub `main` دست‌نخورده است. فقط در پایان پروژه و پس از تأیید صریح کاربر منتشر شود.
