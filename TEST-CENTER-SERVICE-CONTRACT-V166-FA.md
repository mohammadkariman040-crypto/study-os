# قرارداد سرویس مرکز آزمون — v166

## ورودی عمومی

```js
window.StudyOSStudyServicesV166.testCenter
```

این نسخه snapshotها و فرمان‌های نوشتن را در یک facade نسخه‌دار در اختیار ماژول‌های دیگر می‌گذارد. `StudyOSStudyServicesV165` عمداً به‌عنوان نمای سازگاری قبلی باقی می‌ماند و فرمان‌های حذف/تغییر بازه را منتشر نمی‌کند.

## فرمان‌ها

| فرمان | ورودی مجاز | خروجی موفق |
|---|---|---|
| `createSubject` | `{ name }` | `{ id, name }` |
| `createBook` | `{ name, subjectId }` | `{ id, name, subject, chapters }` |
| `createChapter` | `{ name, bookId }` | `{ id, name, exams }` |
| `createExam` | `{ name, chapterId, subjectId, start, end, perQuestion }` | آزمون ساخته‌شده با شناسهٔ پایدار |
| `renameExam` | `{ examId, name }` | آزمون به‌روزشده |
| `updateExam` | `{ examId, name, chapterId, subjectId, start, end, perQuestion }` | آزمون و شماره‌سؤال‌های حذف‌شده |
| `deleteExam` | `{ examId }` | شناسه/نام آزمون و شمار رکوردهای پاک‌شده |
| `deleteChapter` | `{ chapterId }` | شناسهٔ فصل و آزمون‌های حذف‌شده |
| `deleteBook` | `{ bookId }` | شناسهٔ منبع و آزمون‌های حذف‌شده |
| `deleteSubject` | `{ subjectId }` | شناسهٔ درس و آزمون‌های حذف‌شده |

ورودی‌ها باید plain object باشند و هیچ کلید ناشناخته‌ای نداشته باشند. رشته‌ها و شناسه‌ها trim/اعتبارسنجی می‌شوند؛ بازهٔ آزمون از ۱ تا حداکثر ۵۰۰ سؤال و `perQuestion` از ۱ تا ۳۶۰۰ ثانیه محدود است. درس مقصد باید وجود داشته باشد و با منبع/فصل مقصد تطابق داشته باشد.

## کدهای خطا

- `test-center-not-loaded`
- `unsupported-command`
- `invalid-input`, `invalid-name`, `invalid-range`
- `subject-not-found`, `book-not-found`, `chapter-not-found`, `exam-not-found`
- `subject-mismatch`, `duplicate-name`, `id-collision`
- `storage-unavailable`, `storage-failed`
- `study-data-unavailable`, `study-storage-failed`, `rollback-failed`
- `command-failed`, `no-change`

## قرارداد دادهٔ مرتبط

کلیدهای اصلی و schema ثابت‌اند. حذف‌ها و تغییر بازه به‌صورت محدود این فیلدها را بازنویسی می‌کنند:

- DB آزمون: `dailyTestLog[].keys`, `manualKeys`, `autoAnswerKeys`, `excludedKeys`, `studySnapshots`
- Study OS: `reviewSchedule`, `reviewed`, `plans[].reviewKeys`

فیلدهای غیرمرتبط برنامه‌های مرور از جمله `done`, `minutes`, `title`, `date`, `kind` حفظ می‌شوند. تاریخچهٔ آزمون نیز جزو داده‌های سؤال-محور نیست و دست‌نخورده می‌ماند.

## ترتیب هماهنگ‌سازی

1. گرفتن snapshot از هر دو مخزن.
2. ساخت draftهای مستقل و اجرای mutation روی draft.
3. ذخیرهٔ DB مرکز آزمون با `silent:true`.
4. جایگزینی محدود metadata در Study OS و ذخیرهٔ آن.
5. در صورت شکست مرحلهٔ چهارم، تلاش برای rollback DB مرکز آزمون.
6. فقط پس از موفقیت هر دو مخزن، render و `studyos:test-center:data-changed` منتشر می‌شود.

`rollback-failed` علامت خطای جدی ذخیره‌سازی است؛ عملیات بعدی باید متوقف و قبل از ادامه از داده‌ها backup تهیه شود.
