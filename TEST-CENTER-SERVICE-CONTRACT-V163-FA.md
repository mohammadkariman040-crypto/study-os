# قرارداد دامنهٔ مرکز آزمون — v163

## وضعیت
این سند «قرارداد موجود» v162 را ثبت می‌کند. هنوز API عمومی جدیدی به برنامه اضافه نشده است. در v164 می‌توان یک adapter رسمی روی این رفتارها ساخت، اما نباید این قراردادهای ذخیره‌شده بدون migration و تست سازگاری تغییر کنند.

## مالکیت و ذخیره‌سازی

| مسئولیت | قرارداد فعلی |
|---|---|
| کلید آزمون | `pasokhBargDigitalV2` |
| فرمت | JSON با ریشهٔ `books` و `dailyTestLog` و `subjects` |
| نویسنده | `answer-sheet-core-v146.js` از طریق `persist()` |
| خوانندهٔ دامنه‌ای دیگر | `study-space-core-v122.js` از طریق `getExamDB()` |
| sync | `cloud-sync.js` از طریق allowlist ثابت دو کلید |
| نسخه‌گذاری schema | migration نرم در `normalizeDB()`؛ شناسهٔ storage فعلاً ثابت است |

## مدل رکوردها

### Subject / Book / Chapter

- درس: `id`, `name`
- منبع: `id`, `name`, `subject`, `chapters[]`
- فصل: `id`, `name`, `exams[]`

### Exam

فیلدهای مهم مشاهده‌شده: `id`, `name`, `subject`, `start`, `end`, `perQuestion`, `duration`, `remaining`, `subtests[]`, `subtestRemaining`, `questions[]`, `resultsApplied`, `history[]`, `notes`.

### Question

فیلدهای مهم: `n`, `answer`, `key`, `important`, `marked`, `note`.

### Daily Test Log

- `date`: کلید تاریخ محلی `YYYY-MM-DD`.
- `keys`: مجموعهٔ نهایی سؤال‌های شمرده‌شده، با قالب `examId:questionNo`.
- `manualKeys`: علامت‌های دستی.
- `autoAnswerKeys`: علامت‌های ایجادشده از پاسخ‌گویی.
- `excludedKeys`: استثناهایی که کاربر از علامت خودکار خارج کرده است.
- `studySnapshots`: snapshot وضعیت سؤال برای دسته‌بندی گزارش‌ها؛ نمونهٔ statusها `correct`, `wrong`, `blank`, `answered`, `unknown` هستند.

`normalizeDB` چند ردیف هم‌تاریخ را ادغام می‌کند. رکوردهای قدیمی که sourceهای جدید علامت را ندارند، به‌عنوان manual marks حفظ می‌شوند.

## رفتارهای الزامی پاسخ‌برگ

1. ساخت آزمون، ویرایش بازه، حذف آزمون، حذف منبع/فصل و حذف گروهی باید پیوند daily-test را سالم نگه دارد.
2. حذف آزمون/سؤال باید فقط کلیدها و metadata همان آزمون/سؤال را حذف کند.
3. پاک‌کردن پاسخ‌ها، پاسخ‌های آزمون جاری را پاک می‌کند؛ باید daily marks حاصل از پاسخ‌گویی همان آزمون را هم پاک کند، اما داده‌های دستی یا آزمون‌های دیگر را از دست ندهد.
4. ثبت کلید و اعمال نتیجه، `exam.history` را با جلوگیری از تکرار یک نتیجهٔ معین در همان روز و همان scope به‌روز می‌کند.
5. تغییر وضعیت نمایش نتیجه (`resultsApplied`) با پاک‌کردن خود پاسخ یا کلید یکی نیست.
6. آزمون بخش‌بندی‌شده، `questionNums` و `subtestRemaining` مستقل دارد، اما پاسخ و کلید همان Questionهای آزمون اصلی است.
7. واردکردن پشتیبان Test Center فقط مخزن A را جایگزین می‌کند؛ این کار معادل بازیابی پشتیبان کامل Study OS نیست.
8. ذخیره‌سازی ناموفق باید گزارش شود و نباید به‌عنوان ذخیرهٔ موفق تلقی شود.

## رویدادها

### مصرف رویدادها

- `studyos:cloud-data-updated`: فقط در صورت وجود `pasokhBargDigitalV2` در `detail.changedKeys`، دادهٔ محلی دوباره خوانده می‌شود.
- `study-os-external-tests-updated`: شمارندهٔ روزانه refresh می‌شود.
- `pasokh-open-exam`: `detail.id` و `detail.question` برای بازکردن آزمون و پیمایش به سؤال استفاده می‌شوند.

### انتشار رویداد

- پس از remote refresh در حالت نمایش محیط مطالعه، `studyos:cloud-exam-updated` منتشر می‌شود.
- save اصلی پاسخ‌برگ با `localStorage.setItem` انجام می‌شود و تحت Storage hooks فضای ابری شناسایی می‌شود؛ API جداگانه برای data-saved ندارد.

## رابط‌هایی که هنوز adapter رسمی نیستند

- `window.StudyOSV93.data`, `save()`, `render()` یک bridge سازگاری قدیمی است که برای پاک‌سازی metadata مرور از هستهٔ آزمون استفاده می‌شود.
- `getExamDB()` در study core یک read adapter مستقیم روی کلید آزمون است.
- `StudyOSStudyServicesV151.review` و `.reports` read/commands لازم را به ماژول‌های Review و Reports عرضه می‌کنند؛ اما هنوز `testCenter` domain اختصاصی در facade وجود ندارد.

## پیشنهاد مرز سرویس برای v164 (بدون پیاده‌سازی در v163)

یک interface پیشنهادی با read-only snapshotها و commandهای محدود:

```text
services.testCenter
  getSnapshot()
  getSubjects()
  getBooks(subjectId?)
  getExam(examId)
  getDailyRows(from?, to?)
  getQuestion(examId, questionNo)
  markQuestion(examId, questionNo, source)
  clearExamAnswers(examId)
  removeExam(examId)
  openQuestion(examId, questionNo)
  subscribe(listener)
```

شرایط:

- این interface در v164 فقط façade خواهد بود؛ مالکیت ذخیره‌سازی همچنان `answer-sheet-core` است.
- همهٔ readها clone/snapshot بدهند؛ object داخلی `db` به مصرف‌کننده نشت نکند.
- mutationها از همان commandهای هسته عبور کنند؛ هیچ ماژول دیگری `localStorage` را مستقیم ننویسد.
- `source` برای mark محدود و enum‌شده باشد؛ رفتار `manualKeys`, `autoAnswerKeys`, `excludedKeys` از بین نرود.
- خطای ذخیره‌سازی باید نتیجهٔ صریح داشته باشد.
- Review، Reports و Dashboard به تدریج از read adapter رسمی استفاده کنند.
- قرارداد sync و دو کلید فعلی در این migration حفظ شوند.

## خارج از دامنهٔ این قرارداد

- session stopwatch و ثبت زمان مطالعه؛
- timer countdown آزمون؛
- دادهٔ آزمون‌های دستی؛
- حساب کاربری، رضایت سرپرست، نقش‌های مدیریتی و schema ابری؛
- رنگ/پوسته، ترجیحات دستگاه و تاریخچهٔ دستیار.
