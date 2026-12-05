# قرارداد سرویس مرکز آزمون — v167

## Facade عمومی
مصرف‌کننده‌های داخلی می‌توانند از `StudyOSStudyServicesV167.testCenter.commands` استفاده کنند. فراخوانی پیش از بارگذاری lazy مرکز آزمون با `test-center-not-loaded` رد می‌شود.

## فرمان‌های نشست
| فرمان | ورودی اصلی | نتیجه |
|---|---|---|
| `setAnswer` | examId, questionNumber, answer, date | ثبت پاسخ و به‌روزرسانی نشان خودکار روزانه |
| `clearAnswer` | examId, questionNumber, date | پاک‌کردن پاسخ و نشان خودکار همان سؤال |
| `setAnswerKey` | examId, questionNumber, key, date | ثبت/پاک‌کردن کلید |
| `setQuestionFlag` | examId, questionNumber, flag, value/toggle | تغییر `important` یا `marked` |
| `setQuestionNote` | examId, questionNumber, note | ثبت/پاک‌کردن یادداشت سؤال |
| `setExamNotes` | examId, notes | ثبت/پاک‌کردن یادداشت آزمون |
| `toggleDailyMark` | examId, questionNumber, date | تغییر نشان روزانه با حفظ تفاوت manual/auto/excluded |
| `reconcileDailyMarks` | date, liveCorrect | بازسازی نشان‌های استنباط‌شده و snapshotهای روز موجود |
| `refreshDailySnapshots` | examId, date, liveCorrect | تازه‌سازی snapshotهای یک آزمون در روز موجود |
| `clearAnswers` | examId, date | پاک‌کردن پاسخ‌ها و نشان‌های خودکار همان آزمون |
| `clearAnswerKey` | examId, date | پاک‌کردن کلیدها و لغو اعمال نتیجه |
| `setResultsApplied` | examId, applied, date | اعمال/لغو نمایش نتیجه |
| `recordResult` | examId, subtestId?, date, now?, negativeMarking? | ثبت نتیجه با کنترل تکراری و محاسبهٔ نمره |
| `deleteHistoryEntry` | examId, index, expectedDate? | حذف با محافظت در برابر index کهنه |
| `setSubtest` | examId, subtestId?, name, questionNums | ساخت/ویرایش زیرآزمون |
| `deleteSubtest` | examId, subtestId | حذف زیرآزمون و زمان وابسته |
| `setTimerRemaining` | examId, subtestId?, remaining | ذخیرهٔ زمان باقی‌مانده |
| `adjustTimer` | examId, subtestId?, delta | تنظیم زمان بدون مخلوط‌کردن زمان زیرآزمون و کل آزمون |

## قواعد اعتبارسنجی
- پاسخ و کلید فقط `null` یا عدد صحیح ۱ تا ۴ هستند.
- شمارهٔ سؤال باید متعلق به همان آزمون باشد.
- تاریخ با قالب ISO محلی `YYYY-MM-DD` اعتبارسنجی می‌شود.
- یادداشت سؤال تا ۴۰۰۰ و یادداشت آزمون تا ۱۲۰۰۰ نویسه پذیرفته می‌شوند؛ نویسه‌های کنترلی ممنوع‌اند.
- فرمان‌ها فیلد ناشناخته را رد می‌کنند.
- تاریخچه در محدودهٔ ظرفیت فعلی حفظ می‌شود و نتیجهٔ تکراری برای تاریخ/دامنه/آمار یکسان دوباره اضافه نمی‌شود.
- زیرآزمون فقط می‌تواند به سؤال‌های موجود همان آزمون ارجاع بدهد.
- تغییر زمان، حد و مرز عددی دارد و زمان کل آزمون و زیرآزمون مستقل باقی می‌ماند.

## اعلان‌ها و ذخیره
- ذخیرهٔ timer هر ثانیه به event refresh عمومی تبدیل نمی‌شود.
- reconcile و snapshot refresh فقط در صورت تغییر واقعی ذخیره می‌شوند.
- در نبود ردیف روزانه، این دو فرمان ردیف خالی ایجاد نمی‌کنند.
- اعلان تغییر داده پس از ذخیرهٔ موفق فرستاده می‌شود.

## سازگاری
کلیدهای ذخیره‌سازی، ساختار nested کتاب/فصل/آزمون/سؤال و allowlist ابری تغییر نکرده‌اند. APIهای نسخه‌های قبل حفظ شده‌اند.
