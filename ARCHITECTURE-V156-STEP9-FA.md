# Study OS v156 — فرمان‌های تراکنشی برنامه‌ریزی و کارها

## هدف مرحله
در v156 لایهٔ سرویس مشترک برنامه‌ها و کارها از حالت عمدتاً خواندنی خارج شد و فرمان‌های نوع‌دار برای تغییر داده اضافه شد. این مرحله هنوز renderer برنامه‌ریزی و کارها را جدا نمی‌کند؛ ابتدا API امن و قابل‌آزمایش ایجاد می‌کند تا جداسازی UI در گام‌های بعدی به تغییر مستقیم `data` وابسته نباشد.

## تغییرات معماری
- هستهٔ موجود `study-space-core-v122.js` همچنان مالک یگانهٔ داده‌ها، ذخیره‌سازی و قوانین پیوند است.
- `window.StudyOSStudyServicesV156` به‌عنوان alias جدید سرویس عرضه می‌شود؛ aliasهای `V151` تا `V155` و API قدیمی `StudyOSV93` حفظ شده‌اند.
- قرارداد اصلی `study-services-v1` و `version: 1` عمداً ثابت مانده است؛ API جدید additive است و شکل API قبلی حذف نشده است.
- هر فرمان نتیجهٔ استانداردی از جنس `{ ok, code, value? }` برمی‌گرداند.
- تغییرات در حافظه ابتدا snapshot می‌شوند؛ اگر `save()` ناموفق باشد، دادهٔ درون‌حافظه‌ای به snapshot قبلی برگردانده می‌شود. در این حالت رویداد دامنه‌ای موفقیت صادر نمی‌شود.
- پس از ذخیرهٔ موفق، رویدادهای `studyos:study:plans-changed` یا `studyos:study:tasks-changed` با جزئیات عملیات منتشر می‌شوند. رویداد عمومی `data-saved` نیز فقط از مسیر ذخیره‌سازی موفق هسته ارسال می‌شود.

## فرمان‌های Plans
- `plans.create({ date, title, kind, subject, start, timeFlexible, minutes })`
- `plans.update(id, patch)` — فقط فیلدهای مجاز عنوان، نوع، درس، ساعت، انعطاف زمان و مدت.
- `plans.remove(id)` — برنامه حذف می‌شود، اما کارِ mirror به یک کار مستقل تبدیل می‌شود تا دادهٔ چک‌لیست بی‌دلیل حذف نشود.
- `plans.setDone(id, boolean, options?)` — از `setPlanTaskStateV58` استفاده می‌کند تا وضعیت برنامه و task mirror هماهنگ بماند.
- `plans.moveTo(id, targetDate, beforeId?)` — فرمان تراکنشی جدید؛ برنامه و فقط taskهای پیوندخورده را با هم منتقل می‌کند، تاریخ انتخابی را نیز به‌روز می‌کند و UI را مستقیماً render نمی‌کند.
- `plans.reorder(date, ids)` — ترتیب را با حفظ مواردی که در فهرست ارسالی نیستند تغییر می‌دهد.
- `plans.copyDate(sourceDate, targetDate)` — فقط مقصد خالی را می‌پذیرد؛ شناسه‌ها تازه می‌شوند، وضعیت انجام/زمان واقعی reset می‌شود و mirror جدید ساخته می‌شود.
- سازگاری: `plans.move(id, date, beforeId?)` با رفتار و خروجی boolean قبلی حفظ شده است. کد تازه باید برای عملیات تراکنشی از `moveTo` استفاده کند.

## فرمان‌های Tasks
- `tasks.create({ date, title, subject, kind, priority? })` — ساخت task مستقل. ارسال `planId` پذیرفته نیست؛ پیوند task برنامه از مسیر فرمان Plan و قواعد V58 مدیریت می‌شود.
- `tasks.update(id, patch, date?)` — عنوان/درس/نوع/اولویت را تغییر می‌دهد؛ اگر task به برنامه متصل باشد، فیلدهای مشترک در برنامه نیز به‌روز می‌شوند.
- `tasks.remove(id, date?)` — task mirror را حذف می‌کند و `taskMirrorHidden` برنامه را فعال می‌کند تا reconciliation آن را دوباره نسازد.
- `tasks.setDone(id, done, date?)`, `tasks.setPriority(id, priority, date?)`, `tasks.cyclePriority(id, date?)`.
- `tasks.markAll(date, done)`, `tasks.clearDone(date)` — تکمیل گروهی به برنامه‌های پیوندخورده منتقل می‌شود؛ حذف کارهای انجام‌شده mirrorها را مخفی می‌کند، نه برنامه‌های اصلی را.
- `tasks.copyDate(sourceDate, targetDate)` — از ایجاد task تکراری بر پایهٔ عنوان و درس جلوگیری می‌کند و ارتباط `planId` را به روز مقصد منتقل نمی‌کند.
- `tasks.applyTemplate(date, template, subject)` — قالب‌های `full`, `light`, `exam` را با جلوگیری از تکرار فعال اعمال می‌کند.
- `tasks.reorder(date, ids)`.

## اعتبارسنجی و خطاها
- تاریخ‌ها باید ISO `YYYY-MM-DD` معتبر باشند.
- عنوان و درس خالی یا بیش از حد مجاز پذیرفته نمی‌شود.
- نوع برنامه/کار و اولویت از مجموعه‌های مجاز بررسی می‌شوند.
- ساعت برنامه باید `HH:mm` معتبر باشد؛ مدت برنامه بین ۵ تا ۱۴۴۰ دقیقه است.
- `timeFlexible` باید boolean واقعی باشد؛ رشته‌هایی مانند `"false"` پذیرفته نمی‌شوند.
- وضعیت انجام باید boolean باشد و timestamp ارسالی برای تکمیل باید قابل‌تفسیر باشد.
- خطاهای معمول با `code`هایی مانند `invalid-input`, `invalid-date`, `not-found`, `destination-not-empty`, `invalid-priority`, `invalid-template`, `persistence-failed` اعلام می‌شوند.

## وابستگی‌های حفظ‌شده
- منطق `setPlanTaskStateV58`, `reconcilePlanTaskLinksV58`, `syncPlanChecklistFromTasksV58` و تکمیل خودکار برنامه توسط زمان‌سنج دست‌نخورده باقی مانده است.
- پیوند `planId`, mirror، `taskMirrorHidden`, `doneBySession`, `completedAt` و `actualSeconds` با همان schema قبلی نگهداری می‌شود.
- storage key اصلی `pasokhBargStudyOS_v2` و exam key `pasokhBargDigitalV2` تغییر نکرده‌اند.
- هیچ تغییر در schema، کلیدهای localStorage، auth، Supabase، cloud-sync contract یا داده‌های کاربر انجام نشده است.
- فایل‌های `cloud-sync.js` و `study-os-v93.js` بازنویسی نشده‌اند.

## نسخه و cache
- فایل Core با query نسخهٔ `v=156` از HTML و Service Worker بارگیری می‌شود.
- پوستهٔ مسیرها `study-os-app-shell-v156.js?v=156` است؛ global پایدار `StudyOSAppShellV148` و aliasهای قدیمی حفظ شده‌اند و `StudyOSAppShellV156` اضافه شده است.
- Service Worker cache فعال `study-os-shell-v156` است.

## نتیجهٔ آزمون‌ها
- تست‌های اختصاصی فرمان‌های Plan/Task: ۱۵ از ۱۵ موفق.
- کل مجموعه: ۳۱۰ تست؛ ۲۶۵ موفق، ۴۲ شکست قدیمی، ۳ skipped.
- خط مبنای v155: ۲۹۵ تست؛ ۲۵۰ موفق، همان ۴۲ شکست و ۳ skipped.
- multiset نام شکست‌ها دقیقاً با v155 برابر است؛ شکست جدیدی اضافه نشده و شکست قدیمی حذف نشده است.
- Node syntax check برای فایل‌های JavaScript سطح پروژه انجام می‌شود؛ تست مرورگر و دستگاه واقعی در این محیط اجرا نشده است.

## کارهای باقی‌مانده
- Renderer برنامه‌ریزی و کارها هنوز داخل core هستند و در v156 جدا نشده‌اند.
- قبل از جداکردن rendererها، تست دستی Plan↔Task، timer finish/reset، Dashboard checkbox، Reports، Calendar و Cloud Sync روی Deploy Preview لازم است.
- CSS برنامه‌ریزی و کارها هنوز route-level lazy نشده است.
- مرورگر واقعی، Netlify Deploy Preview، Lighthouse/Web Vitals، PWA آفلاین واقعی و دستگاه‌های موبایل/تبلت در این مرحله تست نشده‌اند.

## مسیر بعدی
v157: مهاجرت تدریجی renderer برنامه‌ریزی به ماژول مستقل با مصرف facade و فرمان‌های v156؛ سپس Tasks به‌عنوان ماژول جدا. هر دو باید از یک store و API مشترک استفاده کنند، نه دو منبع دادهٔ جدا.

## انتشار
هیچ merge یا انتشار در `main` انجام نشده است. شاخهٔ اصلی محافظت‌شده بماند و هیچ Deploy Production بدون تأیید صریح انجام نشود. آزمایش عملیاتی واقعی شرط لازم پیش از انتشار است.
