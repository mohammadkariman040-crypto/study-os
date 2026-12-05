# ممیزی مسیرهای نوشتن پاسخ‌برگ — v167

## Handlerهای فعال و مقصد سرویس
| رفتار | فرمان |
|---|---|
| انتخاب پاسخ | `setAnswer` |
| پاک‌کردن یک پاسخ | `clearAnswer` |
| ثبت یا پاک‌کردن کلید | `setAnswerKey` |
| مهم‌کردن/علامت‌گذاری سؤال | `setQuestionFlag` |
| یادداشت سؤال | `setQuestionNote` |
| یادداشت آزمون | `setExamNotes` |
| نشان تست روزانه | `toggleDailyMark` |
| بازسازی نشان‌های خودکار در render | `reconcileDailyMarks` |
| تازه‌سازی snapshot در حالت صحیح لحظه‌ای | `refreshDailySnapshots` |
| پاک‌کردن همهٔ پاسخ‌ها/کلیدها | `clearAnswers` / `clearAnswerKey` |
| اعمال/لغو نتیجه | `setResultsApplied` |
| ثبت نتیجه | `recordResult` |
| حذف تاریخچه | `deleteHistoryEntry` |
| زیرآزمون | `setSubtest` / `deleteSubtest` |
| تایمر | `setTimerRemaining` / `adjustTimer` |
| ایجاد/ویرایش ساختار آزمون | سرویس مالک v165/v166 (`createExam` / `updateExam` و هم‌خانواده) |
| حذف سلسله‌مراتب | سرویس تراکنشی v166 |

## یافته‌ها
- تمام event handlerهای تعاملی قابل‌مشاهدهٔ v167 از facade سرویس عبور می‌کنند.
- تغییر حالت صحیح لحظه‌ای دیگر مستقیماً snapshotها را دستکاری نمی‌کند.
- بازسازی نشان‌های روزانه هنگام رندر دیگر مستقیم `persist()` را فراخوانی نمی‌کند.
- timer tick ذخیرهٔ محلی دارد اما event عمومی refresh ایجاد نمی‌کند.
- reset timer در شکست ذخیره مقدار نمایشی قبلی را برمی‌گرداند.
- کنترل یادداشت سؤال روی کارت وجود دارد و فرمان نوشتن آن `setQuestionNote` است.

## کد تاریخی/غیرفعال
چند helper قدیمی (`dailyTestRow`, `clearExamAutoMarks`, `removeExamDailyTestData`, `removeExamQuestionDailyTestDataV146`) برای سازگاری و آزمون تاریخی حفظ شده‌اند. جست‌وجوی call-site در کد فعال، مصرف‌کنندهٔ خارجی یا handler جاری برای آن‌ها پیدا نکرد؛ handlerهای فعال از facade استفاده می‌کنند.

## محدودیت ممیزی
این ممیزی ایستا و آزمون‌های خودکار است؛ جایگزین مشاهدهٔ runtime در مرورگر واقعی یا تست روی گوشی/تبلت فیزیکی نیست.
