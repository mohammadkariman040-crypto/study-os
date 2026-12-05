# تغییرات v164

- افزودن `testCenterServiceV164` با قرارداد `test-center-read-v1`.
- افزودن snapshot جداشده برای کاتالوگ، کتاب‌ها، آزمون‌ها، سؤال‌ها و رکوردهای روزانه.
- مهاجرت Review و Reports به مصرف snapshot adapter.
- افزودن رویداد `studyos:test-center:data-changed` با sourceهای `local` و `cloud`.
- انتشار رویداد محلی فقط پس از موفقیت `localStorage.setItem`.
- اطلاع‌رسانی refresh ابری پس از جایگزینی DB در حافظه.
- افزایش نسخهٔ Cache و query assetهای هسته به v164.
- به‌روزرسانی آزمون‌های وابسته به نسخهٔ جاری و افزودن تست‌های facade/event.
- بدون تغییر در schema، دو کلید ذخیره‌سازی، Cloud Sync، Supabase یا UI/CSS.
