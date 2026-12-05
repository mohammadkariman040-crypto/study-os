# معماری v166 — عملیات امن حذف و تغییر بازه

## اجزای جدید/تغییریافته

- `answer-sheet-core-v146.js`: پیاده‌سازی هماهنگ‌ساز دو مخزن، حذف‌های آبشاری، تغییر بازه و اتصال UI به فرمان‌ها.
- `study-space-core-v122.js`: متدهای محدود snapshot/replace برای review metadata، facade جدید v166 و حفظ سطح سازگاری v165.
- `study-os-app-shell-v161.js`, `index.html`, `sw.js`: cache-busting نسخهٔ 166؛ route مرکز آزمون همچنان lazy است.
- `tests/v166-test-center-safe-mutations.test.cjs`: آزمون مستقیم mutation، حفظ داده و rollback.

## نمای داده

```text
StudyOSStudyServicesV166.testCenter.commands
                   |
                   v
     StudyOSTestCenterCommandsV166
                   |
           Test Center owner
              /        \
             v          v
  pasokhBargDigitalV2  pasokhBargStudyOS_v2
  exam + daily marks   review + reviewed + plans.reviewKeys
```

سرویس عمومی به DB زنده دسترسی نمی‌دهد. همهٔ فرمان‌ها در route مالک مرکز آزمون اجرا می‌شوند و تا زمان بارگذاری route با خطای fail-closed برمی‌گردند.

## ترتیب ذخیره و اعلان

برای جلوگیری از دیده‌شدن وضعیت نیمه‌کامل، ذخیرهٔ Test Center در ابتدا silent است. پس از ذخیرهٔ موفق metadata در Study OS، render و اعلان واحد تغییر داده ارسال می‌شود. در صورت شکست مخزن دوم، rollback مخزن اول اجرا می‌شود و اعلان موفقیت ارسال نمی‌شود.

این ترتیب، اتمیک بودن ACID بین دو کلید localStorage را تضمین نمی‌کند؛ یک الگوی rollback جبرانی است. حالت rollback ناموفق به‌صورت خطای مستقل آشکار می‌شود.

## پاک‌سازی پیوندها

کلیدهای سؤال به شکل `${examId}:${questionNo}` شناسایی می‌شوند. حذف آزمون‌های زیرشاخه‌ای از یک set شناسهٔ آزمون استفاده می‌کند؛ تغییر بازه از map شماره‌سؤال‌های حذف‌شده برای همان examId استفاده می‌کند. سایر آزمون‌ها و کلیدهای خارجی/نامرتبط حفظ می‌شوند.

برای برنامه‌های مرور فقط `reviewKeys` فیلتر می‌شود؛ برنامه و وضعیت `done` حذف نمی‌شوند. snapshotهای سؤال‌های باقی‌مانده هنگام تغییر نام/درس، اطلاعات جدید را دریافت می‌کنند.

## سازگاری نسخه‌ها

- نمای V164 خواندنی و V165 با فرمان‌های ساخت/تغییرنام قدیمی محفوظ است.
- نمای V166 سرویس جدید است و متدهای update/delete را اضافه می‌کند.
- storage keys، Cloud Sync allowlist، مدل داده و Supabase تغییر نمی‌کنند.
