# چک‌لیست آزمایش دستی v155

## Review CSS و ناوبری
- [ ] بارگذاری اولیه صفحه نباید request stylesheet `review-module-v155.css` داشته باشد.
- [ ] با ورود به `#/review` ابتدا CSS مرور و سپس JS ماژول بارگذاری شود.
- [ ] رفت‌وآمد بین Review و Home/Timer/Reports باعث بارگذاری تکراری CSS نشود.
- [ ] refresh در `#/review` و ورود مستقیم به URL درست کار کند.
- [ ] browser back/forward route را درست عوض کند.
- [ ] آیکون Review در ناوبری و marker «برای مرور» در Test Center همچنان ظاهر شوند.
- [ ] ترتیب typography، رنگ‌ها، spacing، tree، cards، فیلترها و modalها با v154 مقایسه شود.
- [ ] حالت RTL فارسی و LTR انگلیسی بررسی شود.
- [ ] موبایل 360/390/430px، تبلت portrait/landscape و دسکتاپ بررسی شوند.
- [ ] `prefers-reduced-motion` و حالت کم‌قدرت/دسترس‌پذیری حفظ شود.

## Regression ماژول‌های قبلی
- [ ] Test Center باز شود؛ علامت Review روی سؤال همچنان موجود باشد.
- [ ] Library با همان اطلاعات و انتخاب آزمون کار کند.
- [ ] Timer start/pause/resume/finish/reset و Refresh با جلسهٔ فعال بررسی شود.
- [ ] Reports فیلترها، نمودارها، حذف جلسه و CSV/Excel/PDF را حفظ کند.
- [ ] Home/dashboard ارقام برنامه و کارها را درست نمایش دهد.

## Planning/Tasks — برای طراحی مرحلهٔ v156
- [ ] تکمیل برنامه از checkbox برنامه، checkbox کار، Timer target و پایان جلسه با هم سازگار باشد.
- [ ] حذف یک Task mirror نباید برنامهٔ اصلی را حذف کند.
- [ ] clear completed و `taskMirrorHidden` مطابق رفتار قبلی باشد.
- [ ] انتقال Plan به روز دیگر باید Task mirror را هم منتقل کند.
- [ ] حذف جلسه باید وضعیت plan/task متصل به `planId` را درست بازبینی کند.
- [ ] کپی برنامه به فردا و کپی کارهای دیروز duplicate نسازد.

## PWA/Offline/Release
- [ ] Service Worker v155 نصب و فعال شود.
- [ ] بعد از نصب و سپس قطع شبکه، ورود اول به Review فایل CSS و JS را از cache بخواند.
- [ ] به‌روزرسانی از v154 به v155 داده‌ها را حفظ کند.
- [ ] Cloud sync و اتصال چنددستگاهی بدون تغییر قرارداد باقی بماند.
- [ ] Lighthouse/Web Vitals روی mobile و desktop ثبت شود.
- [ ] فقط پس از تأیید همه موارد، انتشار main با موافقت کاربر انجام شود.

یادداشت: هیچ‌یک از این تست‌های دستی در زمان ساخت v155 اجرا نشده‌اند؛ این چک‌لیست برای Deploy Preview/دستگاه واقعی است.
