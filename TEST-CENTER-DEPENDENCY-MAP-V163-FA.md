# نقشهٔ وابستگی مرکز آزمون — Study OS v163

تاریخ بررسی: ۱۴۰۵/۰۹/۱۳ — 2026-12-04
مبنای بررسی: سورس کامل v162؛ این سند توصیف رفتار فعلی کد است، نه طرح فرضی آینده.

## ۱. خلاصهٔ معماری

مرکز آزمون در حال حاضر یک ماژول مستقلِ ارائه و تعامل است، اما مالکیت دادهٔ آزمون را خودش حفظ می‌کند. پوستهٔ برنامه route و بارگذاری فایل‌های لازم را مدیریت می‌کند؛ مرکز آزمون مدل داده، ذخیره‌سازی محلی، پاسخ‌برگ، کلید، زمان باقی‌مانده و تاریخچهٔ جلسه‌های آزمون را کنترل می‌کند. سایر بخش‌ها از طریق read-modelها و event bridgeها به بخشی از داده‌های آن دسترسی دارند.

```mermaid
flowchart TD
  Router[App Shell / Route Registry] -->|بارگذاری CSS سپس JS| TC[Test Center Module]
  HTML[DOM میزبان در index.html] --> TC
  TC -->|localStorage: pasokhBargDigitalV2| ExamDB[(مخزن آزمون و پاسخ‌برگ)]
  TC -->|خواندن/پاک‌سازی metadata| StudyCore[Study Space Core]
  StudyCore -->|localStorage: pasokhBargStudyOS_v2| StudyDB[(برنامه، کارها، جلسه‌ها، مرور)]
  Cloud[Cloud Sync] <-->|فقط دو مخزن آموزشی| ExamDB
  Cloud <-->|فقط دو مخزن آموزشی| StudyDB
  TC -->|dailyTestLog + snapshots| ReadModels[Review / Reports / Dashboard]
  StudyDB -->|reviewSchedule / reviewed| ReadModels
  Manual[ثبت آزمون دستی] -->|externalTests / externalReviewItems| StudyDB
  ReadModels -->|بازکردن سؤال مشخص| Router
  Router --> TC
  ReadModels -->|ساخت برنامهٔ مرور با reviewKeys| StudyDB
```

## ۲. مسیر ورود و بارگذاری

1. شناسهٔ مسیر اصلی `test-center` و مسیر آن `/test-center` است. شناسهٔ قدیمی `test` نیز به همین مسیر نگاشت می‌شود.
2. در registry نسخهٔ 161، این مسیر با `critical: true` مشخص شده است.
3. فایل‌های مسیر عبارت‌اند از `study-os-test-center-v146.css?v=146` و `answer-sheet-core-v146.js?v=146`.
4. Loader پوسته ابتدا CSSها و سپس scriptها را به‌ترتیب بارگذاری می‌کند و promise بارگذاری هر ماژول را نگه می‌دارد تا از تزریق تکراری جلوگیری شود.
5. این دو فایل در Service Worker precache هم حضور دارند؛ lazy بودن بارگذاری صفحه‌ای به معنی حذف آن‌ها از cache آفلاین نیست.
6. markup پاسخ‌برگ و عناصر اصلی آن در `index.html` میزبانی می‌شود؛ منطق و اتصال event handlerها در ماژول JS مستقل است.

## ۳. مالکیت داده و تفکیک مخازن

### مخزن A — دادهٔ آزمون

کلید localStorage: `pasokhBargDigitalV2`
مالک اصلی: `answer-sheet-core-v146.js`
خواننده‌های دیگر: `study-space-core-v122.js`، داشبورد و Cloud Sync.

ساختار مفهومی:

```text
examDB
├── subjects[]
├── books[]
│   └── chapters[]
│       └── exams[]
│           ├── questions[]
│           ├── subtests[]
│           ├── subtestRemaining{}
│           ├── history[]
│           ├── duration / remaining / perQuestion
│           └── resultsApplied / notes
└── dailyTestLog[]
    ├── date
    ├── keys[]
    ├── manualKeys[]
    ├── autoAnswerKeys[]
    ├── excludedKeys[]
    └── studySnapshots{}
```

هر سؤال حداقل با شمارهٔ پایدار `n` و ویژگی‌های پاسخ `answer`، کلید `key`، اهمیت `important`، علامت `marked` و یادداشت `note` نگهداری می‌شود. آزمون‌ها در سلسله‌مراتب درس ← منبع ← فصل ← آزمون قرار دارند. `normalizeDB` ردیف‌های هم‌تاریخ daily test را ادغام می‌کند و علامت‌های قدیمی را به `manualKeys` منتقل می‌کند تا با علامت‌های حاصل از پاسخ‌گویی مخلوط نشوند.

`dailyTestLog.keys` نمای نهایی سؤال‌های شمرده‌شده در آن روز است؛ `manualKeys`، `autoAnswerKeys` و `excludedKeys` منبع‌های جداگانهٔ محاسبهٔ آن‌اند. `studySnapshots` برای اتصال وضعیت سؤال در زمان ثبت (مثل correct / wrong / blank / answered / unknown) به گزارش‌ها استفاده می‌شود.

### مخزن B — دادهٔ محیط مطالعه

کلید localStorage: `pasokhBargStudyOS_v2`
مالک اصلی: `study-space-core-v122.js`
شامل برنامه‌ها، کارها، جلسه‌های مطالعه، تنظیمات زمان‌سنج اصلی، داده‌های مرور (`reviewSchedule` و `reviewed`)، آزمون‌های ثبت‌شدهٔ دستی (`externalTests`) و آیتم‌های مرور خارجی (`externalReviewItems`) است.

این مخزن مالک دادهٔ اصلی آزمون‌های پاسخ‌برگ نیست. هستهٔ مطالعه هنگام ساخت read-model برای مرور و گزارش، دادهٔ آزمون را از مخزن A می‌خواند؛ metadata مرور را در مخزن B نگه می‌دارد.

## ۴. ماتریس وابستگی ماژول‌ها

| بخش | داده‌ای که از مرکز آزمون می‌خواند | داده‌ای که می‌نویسد | مسیر اتصال |
|---|---|---|---|
| داشبورد | آمار تجمیعی تست‌ها | معمولاً هیچ دادهٔ آزمون مستقیمی | `reports.getTestRows()` / مدل آمار هسته |
| مرور | ساختار درس/کتاب/فصل/آزمون/سؤال، جواب و کلید، مهم/علامت‌دار، daily marks | زمان‌بندی مرور و زمان آخرین مرور در مخزن B | `review.getSnapshot()` و `reviewSchedule` |
| گزارش‌ها | `dailyTestLog`، snapshot وضعیت و نام درس؛ همچنین آزمون‌های دستی | حذف session فقط از مخزن B؛ خروجی‌ها | `reports.getTotals()` → `testRows()` |
| برنامه‌ریزی | وابستگی مستقیم به آزمون پاسخ‌برگ ندارد | برنامه‌ها؛ برنامهٔ مرور از Review با `reviewKeys` ساخته می‌شود | `plans` service |
| کارها | وابستگی مستقیم به سؤال/پاسخ‌برگ ندارد | کارها و mirror برنامه/کار | `tasks` service |
| زمان‌سنج اصلی | وابستگی مستقیم به شمارندهٔ آزمون ندارد | `settings.stopwatch` و `sessions[]` | `timer` service |
| ثبت آزمون دستی | از مدل آزمون داخلی استفاده نمی‌کند | `externalTests` و `externalReviewItems` در مخزن B | event `study-os-external-tests-updated` |
| فضای ابری | دو مخزن A و B را حمل می‌کند | اعمال snapshot همگام‌شده | allowlist و Storage hooks |
| تقویم / دستیار / موسیقی | اتصال مستقیم مشخصی به مدل سؤال پاسخ‌برگ ندارد | دامنه‌های خودشان یا تنظیمات محلی | facade/routeهای مستقل |

## ۵. جریان‌های بین‌بخشی مهم

### مرور ←→ مرکز آزمون

- `reviewItems()` در هستهٔ مطالعه، آزمون‌ها و سؤال‌های پاسخ‌برگ را از مخزن A می‌خواند.
- سؤال‌های واجد شرایط شامل غلط، نزده، مهم و علامت‌دار هستند. سؤال‌های آزمون‌های خارجی نیز از `externalReviewItems` وارد همان مدل نمایشی می‌شوند.
- زمان‌بندی هر سؤال با کلید `examId:questionNumber` در `data.reviewSchedule` و `data.reviewed` مخزن B نگهداری می‌شود.
- حذف آزمون یا کوچک‌کردن بازهٔ سؤال باید هم daily-test record و هم metadata مرور متناظر را پاک کند؛ توابع فعلی `removeExamDailyTestData` و `removeExamQuestionDailyTestDataV146` این پاک‌سازی را انجام می‌دهند.
- بازکردن سؤال از Review ابتدا ماژول `test-center` را load/navigate می‌کند و بعد event با نام `pasokh-open-exam` و `{id, question}` می‌فرستد. مرکز آزمون آزمون را باز و همان سؤال را به دید می‌آورد.
- برنامه‌ریزی مجموعهٔ مرور از مسیر `scheduleReviewSetV53` یک plan با `kind: 'review'` و فهرست `reviewKeys` می‌سازد؛ دادهٔ آزمون کپی یا جابه‌جا نمی‌شود.

### گزارش‌ها ← مرکز آزمون + ثبت دستی

- `testRows()` در `study-space-core-v122.js` تعداد تست و وضعیت‌ها را از `dailyTestLog` مخزن A می‌سازد.
- همان تابع دادهٔ `externalTests` را از مخزن B به ردیف‌های روزانه اضافه می‌کند.
- Reports UI فقط از facade استفاده می‌کند؛ `getTotals()` داده‌های جلسه‌ها، کارها، برنامه‌ها و تست‌ها را تجمیع می‌کند.
- حذف session در گزارش، جلسهٔ مطالعه را حذف می‌کند؛ این عمل نباید آزمون یا پاسخ‌های آزمون را حذف کند.

### همگام‌سازی ابری

- `cloud-sync.js` فقط `pasokhBargDigitalV2` و `pasokhBargStudyOS_v2` را در `DATA_KEYS` قرار داده است.
- wrapperهای Storage، write/remove دو کلید را برای sync صف می‌کنند؛ کلیدهای session، device identity، تاریخچهٔ دستیار و ترجیحات محلی داخل allowlist نیستند.
- هنگام اعمال دادهٔ راه دور، Cloud Sync رویداد `studyos:cloud-data-updated` را با `changedKeys` می‌فرستد.
- مرکز آزمون فقط وقتی `pasokhBargDigitalV2` در `changedKeys` باشد، دادهٔ خود را دوباره می‌خواند. اگر کاربر در حال تایپ در input/textarea/select باشد refresh به focusout موکول می‌شود.
- بعد از refresh، پاسخ‌برگ، کلید، آمار و شمارنده بازسازی می‌شوند و تلاش می‌شود جای اسکرول و سؤال جاری حفظ شود.

### ثبت آزمون دستی

- ثبت دستی در `study-os-v93.js` رکورد را به `externalTests` مخزن B می‌افزاید؛ این رکورد، آزمون کامل با سؤال‌های قابل پاسخ‌گویی در پاسخ‌برگ نیست.
- event `study-os-external-tests-updated` باعث refresh شمارندهٔ روزانهٔ Test Center می‌شود.
- گزارش‌ها جمع آزمون‌های دستی و آزمون‌های ثبت‌شده در پاسخ‌برگ را از هم‌پوشانی ناخواسته در مدل روزانه ترکیب می‌کنند.

## ۶. دو زمان‌سنج مستقل

| مورد | زمان‌سنج آزمون | زمان‌سنج اصلی Study OS |
|---|---|---|
| پیاده‌سازی | `answer-sheet-core-v146.js` | `study-space-core-v122.js` + `timer-module-v152.js` |
| کاربرد | زمان باقی‌ماندهٔ آزمون یا زیرآزمون | ثبت مدت یک جلسهٔ مطالعه/تست/مرور/تحلیل |
| داده | `exam.remaining` و `exam.subtestRemaining` | `data.settings.stopwatch` |
| خروجی به گزارش | خیر؛ تاریخچهٔ نتیجه در `exam.history` است | بله؛ با پایان جلسه به `data.sessions[]` افزوده می‌شود |
| سرویس مشترک | ندارد | `StudyOSStudyServicesV151.timer` |

در v163 هیچ ادغامی بین این دو انجام نمی‌شود. هر اتصال احتمالی آینده باید با تصمیم محصولی جداگانه و بدون تغییر معنای رکوردهای قدیمی طراحی شود.

## ۷. رویدادها و قراردادهای اتصال

| رویداد | تولیدکننده | مصرف‌کننده | هدف |
|---|---|---|---|
| `pasokh-open-exam` | facade مرور | هستهٔ مرکز آزمون | بازکردن آزمون و سؤال معین |
| `study-os-external-tests-updated` | ثبت آزمون دستی | شمارندهٔ روزانهٔ مرکز آزمون | به‌روزرسانی تعداد تست روز |
| `studyos:cloud-data-updated` | Cloud Sync | مرکز آزمون | اعمال تغییرات remote در مخزن آزمون |
| `studyos:cloud-exam-updated` | مرکز آزمون | مصرف‌کننده‌های محیط مطالعه | اعلان تازه‌شدن دادهٔ آزمون پس از sync |
| `studyos:study:data-saved` | هستهٔ مطالعه | مصرف‌کننده‌های مطالعه | اعلان ذخیرهٔ موفق مخزن B؛ جدا از ذخیرهٔ آزمون |
| `studyos:routechange` | App Shell | adapterهای ناوبری | تغییر بخش فعال |

## ۸. نقاط اتصال پرریسک که باید در v164 حفظ شوند

1. نام دو کلید localStorage و تفکیک مالکیت آن‌ها.
2. سلسله‌مراتب `books → chapters → exams → questions` و شناسه‌های آزمون/سؤال.
3. سازگاری `normalizeDB` با رکوردهای قدیمی و ادغام ردیف‌های هم‌تاریخ.
4. تفکیک علامت دستی، علامت خودکار حاصل از پاسخ و استثناهای دستی در `dailyTestLog`.
5. نگاشت `examId:questionNumber` بین دادهٔ آزمون و metadata مرور.
6. پاک‌سازی metadata مرور هنگام حذف آزمون/سؤال؛ و عدم حذف رکوردهای آزمون نامرتبط.
7. قرارداد رویدادهای Cloud Sync و به‌روزرسانی بدون از دست دادن ورودی فعال و جای اسکرول.
8. مسیر Review → App Shell → Test Center → سؤال مشخص.
9. read-model مشترک گزارش‌ها برای `dailyTestLog` و `externalTests`.
10. استقلال زمان‌سنج آزمون از stopwatch اصلی.
11. export/import اختصاصی Test Center با export پشتیبان کامل Study OS اشتباه گرفته نشود.
12. lazy-load بودن فایل‌های ماژول و حضور آن‌ها در precache آفلاین.

## ۹. یافته‌های فنی برای طراحی مرحلهٔ بعد

- هستهٔ آزمون هنوز API مستقلِ دامنه‌ای منتشر نمی‌کند؛ متغیرها و توابع آن داخل IIFE خصوصی هستند. ماژول‌های دیگر برای read-model از facade هستهٔ مطالعه استفاده می‌کنند و هستهٔ آزمون در چند نقطه به `window.StudyOSV93.data/save/render` سازگاری قدیمی متکی است.
- `study-space-core` مستقیماً `localStorage` را برای ساخت read-model آزمون می‌خواند؛ این خواندنِ فقط‌خواندنی، adapter است اما مرز مالکیت را ضمنی می‌کند.
- `cloud-sync.js` با wrapper کردن `Storage.prototype` تغییرات هر دو مخزن را تشخیص می‌دهد. تغییر مستقیم کلید یا نوشتن جایگزین در v164 می‌تواند sync چنددستگاهی را بشکند.
- Import داخلی مرکز آزمون فقط مخزن A را جایگزین می‌کند؛ زمان‌بندی مرور در مخزن B مستقل است. واردکردن داده با شناسه‌های جدید می‌تواند metadata قدیمی بدون سؤال متناظر باقی بگذارد. این مورد باید هنگام طراحی import/reconciliation بررسی شود؛ در v163 رفتار موجود عمداً تغییر نکرده است.
- پاسخ‌برگ، پنجرهٔ شناور Document Picture-in-Picture و پنل dock همگی به همان DOM و state داخلی هسته وابسته‌اند؛ جداسازی UI نباید به ساختن state موازی برای پاسخ‌ها منجر شود.

## ۱۰. تصمیم اجرایی

v163 فقط نقشه و قرارداد معماری را تثبیت می‌کند. در v164 نخست یک facade/adapter صریح برای read/writeهای بین‌بخشی طراحی و آزمایش می‌شود، اما تا وقتی پوشش آزمون، import/export و مسیرهای آفلاین کافی نباشد، مهاجرت schema، تغییر کلیدهای ذخیره‌سازی، بازنویسی sync یا جداسازی state پاسخ‌برگ انجام نمی‌شود.
