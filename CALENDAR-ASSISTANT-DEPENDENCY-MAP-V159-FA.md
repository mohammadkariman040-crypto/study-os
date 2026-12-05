# نقشهٔ وابستگی Calendar و Study Assistant — مبنای v159

این سند از کد موجود v158/v159 تهیه شده است. هدف، انتخاب ترتیب جداسازی امن است؛ در این مرحله هیچ منطق Calendar یا AI تغییر نکرده است.

## 1) Calendar — وابستگی‌ها و مرز پیشنهادی

### مالکیت داده
- `calendarEvents` و `recurringClasses` داخل شیء دادهٔ مشترک `StudyOSV93.data` قرار دارند.
- کلید ذخیره‌سازی همان `pasokhBargStudyOS_v2` است.
- `cloud-sync.js` همین کلید را در `DATA_KEYS` نگه می‌دارد؛ بنابراین رویدادهای تقویم و کلاس‌های هفتگی همراه سایر داده‌های آموزشی در blob اصلی همگام می‌شوند.
- `study-admin` نیز بخش‌های تقویم و کلاس‌ها را از snapshot همین blob برای شمارش/خلاصه می‌خواند.

### منطق فعلی که نباید همراه renderer جابه‌جا یا حذف شود
- `initData()` آرایه‌های `externalTests`, `externalReviewItems`, `calendarEvents`, `recurringClasses` و `legacy` را تضمین می‌کند.
- `seedCalendar()` نسخهٔ seed را بررسی می‌کند و فقط رویدادهای seed گم‌شده را اضافه می‌کند؛ رویداد موجود را پاک یا overwrite نمی‌کند. version فعلی seed برابر 4 است.
- توابع تاریخ شمسی/میلادی (`jalaliParts`, `jalaliToGregorian`, `dateIsoFromJalali`, `weekdayFromISO`, `daysInJalaliMonth`, `addJDays`) مبنای نمایش و نگاشت تاریخ‌اند.
- `maybeNotify()` از `calendarEvents` و `recurringClasses` استفاده می‌کند و ledger جداگانهٔ محلی `studyOSCalendarReminderLedgerV93` را می‌خواند/می‌نویسد.
- `install()` یادآورها را هنگام شروع اجرا می‌کند، سپس هر 60 ثانیه و هنگام بازگشت به تب فعال مرورگر بررسی می‌کند. این رفتار باید مستقل از بازبودن UI تقویم ادامه داشته باشد.

### renderer و عملیات فعلی
- `renderTab('calendar')`، تابع `renderCalendar()` را اجرا می‌کند.
- وضعیت انتخاب ماه/روز (`selectedCalendarMonth`, `selectedCalendarDay`) در حافظهٔ ماژول v93 نگهداری می‌شود.
- renderer ماه شمسی، روزهای دارای رویداد/کلاس، منابع آزمون، فهرست رویداد روز، کلاس‌های هفتگی و فرم افزودن رویداد را تولید می‌کند.
- handlerها در حال حاضر مستقیماً `API.data.calendarEvents` و `API.data.recurringClasses` را mutate می‌کنند و سپس `API.save()` را فراخوانی می‌کنند.

### سرویس‌های لازم پیش از lazy extraction
یک facade جدید باید snapshotهای read-only و فرمان‌های معتبر بدهد:
- `calendar.getEvents(range/date)` و `calendar.getRecurringClasses()`
- `calendar.createEvent(input)` و `calendar.removeEvent(id)`
- `calendar.createClass(input)` و `calendar.removeClass(id)`
- اعتبارسنجی تاریخ، weekday، reminderDays، رشته‌ها و رنگ
- ذخیرهٔ تراکنشی با rollback در صورت شکست persistence و انتشار event فقط پس از ذخیرهٔ موفق
- دسترسی به توابع تاریخ شمسی از یک utility مشترک، نه کپی‌کردن الگوریتم در renderer

### مواردی که باید global باقی بمانند
- data normalization و seed غیرمخرب
- reminder scheduler و ledger
- ساخت رویدادهای آینده برای reminderها
- قرارداد sync و کلید `pasokhBargStudyOS_v2`
- adapter قدیمی `StudyOSV93.renderTab()` برای `manual`, `assistant`, `admin` و سازگاری نسخه‌های قبلی تا زمان انتقال مستقل آن‌ها

## 2) Study Assistant — وابستگی‌ها و حساسیت‌ها

### تاریخچه و وضعیت
- تاریخچهٔ چت با کلید محلی دستگاه `studyOS_AI_CHAT_DEVICE_V93` ذخیره می‌شود؛ 80 پیام آخر نگه داشته می‌شوند.
- تاریخچهٔ دستیار عمداً device-local است و نباید به کلید cloud-sync داده‌های آموزشی اضافه شود.
- وضعیت فایل فعال (`activeAiFile`) و پرچم ارسال (`aiBusy`) در حافظهٔ closure ماژول v93 است.
- ترجیح‌های دستگاه/موسیقی در `studyOSDevicePrefsV93` جدا هستند و نباید با AI یا Calendar جابه‌جا شوند.

### دادهٔ زمینه و ارتباط با گزارش‌ها
- `buildPerformanceSummary()` از `API.testRows` و `data.externalTests` برای خلاصهٔ عملکرد آزمون استفاده می‌کند.
- داده‌های پاسخ‌برگ و آزمون‌های ثبت‌شده باید از API خواندنی/سرویس مشترک دریافت شوند؛ renderer نباید مالک داده یا منطق محاسبه باشد.
- دکمهٔ «تحلیل عملکرد آزمون‌ها» همین خلاصه را در ورودی چت قرار می‌دهد.

### احراز هویت و endpoint
- ارسال پیام به Edge Function موجود `functions/v1/study-ai` انجام می‌شود.
- آدرس و کلید عمومی پروژه از `studyOSCloudConfigV79` و نشست از `studyOSCloudSessionV79` خوانده می‌شوند؛ توکن نشست در هدر Authorization استفاده می‌شود.
- کلید محرمانهٔ مدل نباید به JavaScript مرورگر یا repository منتقل شود؛ Edge Function و Secrets سمت سرور مالک این بخش‌اند.
- این کد همچنین به deployment تابع `study-ai` و allowlist سروری guardian approval متکی است. قرارداد backend و کنترل مالکیت/اجازه نباید در refactor تغییر کند.

### کنترل‌های رضایت و فایل
- ارسال متن نیازمند رضایت آگاهانهٔ checkbox مربوط به پردازش AI است.
- تأیید سرپرست قانونی هم در UI لازم است و هم backend باید شناسهٔ کاربر را در allowlist خودش تأیید کند.
- فایل فقط پس از تأیید حذف شناسه‌های شخصی قابل ارسال است؛ پاک‌سازی خودکار PDF انجام نمی‌شود.
- فرمت‌های مجاز: PDF, TXT, CSV, XLSX, JSON؛ حد بالای فایل 4.5 MiB است.
- فایل برای درخواست base64 می‌شود و به همان Edge Function ارسال می‌شود.
- پیام‌ها و تاریخچهٔ محلی باید از داده‌های ابری/همگام‌شونده جدا بمانند.

### مرز پیشنهادی برای استخراج بعدی
- UI، انتخاب فایل، فهرست پیام‌ها و کنترل‌ها را می‌توان route-lazy کرد.
- فرمان `assistant.send()` باید کنترل رضایت، guardian approval، session و upload limits را در یک سرویس امن/قابل آزمون حفظ کند.
- `assistant.getHistorySnapshot()`, `assistant.clearHistory()`, `assistant.sendMessage()` و `assistant.getPerformanceSummary()` می‌توانند APIهای مشخص باشند.
- history key و backend contract بدون migration تغییر نکنند.
- هنگام route change، پاسخ دیرهنگام شبکه نباید UI صفحهٔ دیگری را overwrite کند؛ ارسال باید شناسهٔ درخواست و cancellation/route guard داشته باشد.

## 3) ترتیب پیشنهادی
1. **v160 Calendar:** ابتدا فرمان‌های facade و تست‌های داده/sync/seed، سپس renderer مستقل و route-level CSS.
2. **مرحلهٔ بعد Study Assistant:** تعریف contract صریح برای history محلی، consent، guardian approval، فایل، خلاصهٔ آموزشی و Edge Function؛ سپس UI lazy.
3. هیچ‌کدام نباید `study-os-v93.js` را به‌صورت یک‌جا حذف کنند؛ این فایل همچنین manual entry، admin، music، startup seeding/reminders و compatibility adapters را میزبانی می‌کند.

## 4) Release gates
- Calendar: seed idempotency، reminder dedup ledger، timezone/date mapping، create/delete رویداد و کلاس، cross-device sync، reminder پس از refresh و بدون بازبودن صفحهٔ تقویم.
- Assistant: checkbox consent، guardian allowlist سمت سرور، auth failure، upload MIME/size limit، redaction acknowledgement، local history retention، backend errors، navigation أثناء request و عدم ذخیرهٔ تاریخچه در cloud sync.
- تست مرورگر واقعی و Deploy Preview پیش از انتشار production الزامی‌اند.
