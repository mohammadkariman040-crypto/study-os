# قرارداد سرویس مرکز آزمون — v165

## مالکیت و مرزها

- مالک انحصاری DB آزمون: `answer-sheet-core-v146.js`.
- کلید ذخیره‌سازی آزمون: `pasokhBargDigitalV2`.
- مصرف‌کنندهٔ بیرونی: `StudyOSStudyServicesV165.testCenter`.
- مصرف‌کننده اجازهٔ دریافت یا تغییر reference زندهٔ DB را ندارد.
- مسیر خواندن از snapshotهای جداشده استفاده می‌کند؛ مسیر نوشتن از command adapter مالک داده عبور می‌کند.

## API خواندنی

API موجود v164 حفظ شده است و در v165 نیز ادامه دارد:

- `getSnapshot()` → `{ version, subjects, books, dailyRows }`
- `getDatabase()` → snapshot سازگار با مدل قدیمی `{ subjects, books, dailyTestLog }`
- `getSubjects()`، `getBooks(subjectId?)`، `getExam(examId)`، `getQuestion(examId, questionNo)`، `getDailyRows(from?, to?)`
- `subscribe(listener)` → callback همراه `source` و snapshot؛ تابع برگشتی برای لغو subscription.

## API نوشتنی

فرمان‌ها زیر `testCenter.commands` قرار دارند و همه نتیجه‌ای با `ok` و `code` برمی‌گردانند:

- `createSubject({name})`
- `createBook({name, subjectId})`
- `createChapter({name, bookId})`
- `createExam({name?, chapterId, subjectId?, start, end, perQuestion?})`
- `renameExam({examId, name})`
- `invoke(name, input)` برای delegation کنترل‌شده؛ فرمان ناشناخته با `unsupported-command` رد می‌شود.

### کدهای نتیجهٔ رایج

`created`، `updated`، `no-change`، `invalid-input`، `invalid-name`، `duplicate-name`، `subject-not-found`، `book-not-found`، `chapter-not-found`، `exam-not-found`، `subject-mismatch`، `id-collision`، `storage-failed`، `storage-unavailable`، `test-center-not-loaded`، `unsupported-command` و `command-failed`.

### رفتار تراکنش

۱. DB فعلی خوانده و از آن draft جدا ساخته می‌شود.
۲. اعتبارسنجی و تغییر فقط روی draft انجام می‌شود.
۳. draft به مالک داده تحویل داده و persist اجرا می‌شود.
۴. اگر persist موفق باشد، event محلی و refresh صادر می‌شوند.
۵. اگر persist شکست بخورد، مرجع DB حافظه‌ای به وضعیت قبلی برمی‌گردد و هیچ event موفقیتی صادر نمی‌شود.

## محدودیت‌های ایمنی فعلی

حذف آبجکت‌ها، کاهش بازهٔ سؤال، تغییر پاسخ/کلید از بیرون و تغییر نتیجه‌های تاریخی در این قرارداد ارائه نشده‌اند. این عملیات‌ها باید همراه با مدیریت metadata مرور و daily-test طراحی شوند تا پیوندهای orphan باقی نمانند.

## سازگاری

`StudyOSStudyServicesV151` تا `StudyOSStudyServicesV165` همچنان facade مشترک را نگه می‌دارند. `StudyOSV93.getExamDB()` نیز به‌عنوان adapter قدیمی باقی می‌ماند؛ `catalog.getExamDB()` اکنون از snapshot سرویس تغذیه می‌شود.
