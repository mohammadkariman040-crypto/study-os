# چک‌لیست مرجع QA و بازطراحی — v168

این چک‌لیست baseline و معیار مراحل بعد را ثبت می‌کند؛ موارد دستگاه/مرورگر تا اجرای واقعی تیک نمی‌خورند.

## Baseline
- [x] سورس کامل v167 استخراج شد.
- [x] SHA-256 ورودی با checksum ثبت‌شده منطبق است.
- [x] مجموعهٔ Node tests: 426 موفق، 0 ناموفق، 3 Skip.
- [x] `VERSION.txt` به v168 اصلاح شد.
- [x] Storage keys, Cloud Sync, Supabase و Service Worker بدون تغییر ماندند.

## Design System
- [x] هویت چهارقطره‌ای و پالت برند ثبت شد.
- [x] light/dark semantic surfaces تعریف شد.
- [x] typography، spacing، radius، elevation و motion tokens تعریف شد.
- [x] breakpoints و touch target تعریف شد.
- [x] performance budgets به‌عنوان هدف ثبت شد، نه نتیجهٔ اندازه‌گیری.

## Runtime QA — باز
- [ ] Chrome دسکتاپ، صفحهٔ خانه و همهٔ routeها
- [ ] موبایل 320/360/390/430، عمودی و افقی
- [ ] تبلت 768/844/1024، عمودی و افقی
- [ ] zoom 80/100/125/200 درصد
- [ ] keyboard، focus و screen reader
- [ ] Lighthouse و network waterfall
- [ ] دستگاه فیزیکی و iOS Safari
- [ ] PWA install، offline و reconnect

## حفاظت داده
- [x] در این مرحله هیچ داده یا قرارداد sync/auth تغییر نکرد.
- [ ] پس از تغییرات v169 به بعد، regression سناریوهای v168 اجرا شود.
