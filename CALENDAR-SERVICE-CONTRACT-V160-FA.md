# قرارداد سرویس تقویم — Study OS v160

سرویس زیر از طریق `window.StudyOSStudyServicesV160.calendar` در دسترس است. قرارداد کلی همچنان `study-services-v1` باقی می‌ماند.

## خواندن
- `getDateTools()` برمی‌گرداند: helperهای شمسی v93 (`parseJ`, `jalaliParts`, `jalaliKey`, `dateIsoFromJalali`, `weekdayFromISO`, `formatJalali`, `daysInJalaliMonth`, `shiftJalaliMonth`).
- `getEvents()` یک clone از `data.calendarEvents` می‌دهد.
- `getEvents({from,to})` رویدادها را با تاریخ میلادی ISO در بازهٔ بسته فیلتر می‌کند. تاریخ نامعتبر نتیجهٔ خالی می‌دهد.
- `getRecurringClasses()` یک clone از `data.recurringClasses` می‌دهد.

Snapshotها مستقل از دادهٔ اصلی‌اند؛ دست‌کاری آن‌ها دادهٔ ذخیره‌شده را تغییر نمی‌دهد.

## فرمان‌ها

### `createEvent({title,date,note?,reminderDays?})`
- `title`: اجباری، ۱ تا ۱۸۰ نویسه پس از trim.
- `date`: تاریخ میلادی معتبر `YYYY-MM-DD`.
- `note`: حداکثر ۴۰۰۰ نویسه.
- `reminderDays`: عدد صحیح ۰ تا ۳۰؛ پیش‌فرض ۱.
- `source`, `kind`, `id`, `jalaliDate` و metadata از بیرون پذیرفته نمی‌شوند؛ سرویس برای رویداد جدید `source:'custom'` و `kind:'custom'` می‌سازد و تاریخ شمسی را با helper اصلی تولید می‌کند.

### `removeEvent(id)`
شناسهٔ خالی/ناشناخته را رد می‌کند؛ رویداد متناظر را با ذخیرهٔ تراکنشی حذف می‌کند.

### `createClass({title,subject?,weekday,time?,color?})`
- `title`: اجباری، حداکثر ۱۸۰ نویسه.
- `subject`: حداکثر ۱۲۰ نویسه.
- `weekday`: عدد صحیح ۰ تا ۶ با قرارداد روزهای هفتهٔ فعلی تقویم.
- `time`: خالی یا `HH:MM` معتبر در ساعت ۲۴ساعته.
- `color`: hex سه یا شش رقمی؛ پیش‌فرض `#79b9ef`.
- رکورد جدید `active:true` و `createdAt` دریافت می‌کند.

### `removeClass(id)`
شناسهٔ خالی/ناشناخته را رد می‌کند و کلاس متناظر را حذف می‌کند.

## نتیجه و ذخیره‌سازی
فرمان‌ها نتیجه‌ای با شکل `{ok, code, value?}` برمی‌گردانند. در صورت شکست ذخیره‌سازی، تغییر حافظه rollback می‌شود و رویداد `studyos:study:calendar-changed` منتشر نمی‌شود. رویداد دامنه فقط پس از ذخیرهٔ موفق ارسال می‌شود.

## مالکیت داده
سرویس فقط از همان دادهٔ مشترک `pasokhBargStudyOS_v2` استفاده می‌کند. این API هیچ storage key یا schema جدیدی نمی‌سازد و مسئول seed و reminder نیست؛ آن وظایف در افزونهٔ همیشه‌فعال v93 باقی می‌مانند.
