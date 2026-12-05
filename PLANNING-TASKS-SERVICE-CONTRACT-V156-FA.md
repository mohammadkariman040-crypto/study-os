# قرارداد سرویس Planning / Tasks — v156

تمام فرمان‌ها از `window.StudyOSStudyServicesV156` در دسترس‌اند. aliasهای قبلی نیز به همان شیء سازگار اشاره می‌کنند.

## قالب نتیجه

- موفق: `{ ok: true, code: "created|updated|deleted|moved|reordered|copied|cleared", value: ... }`
- ناموفق: `{ ok: false, code: "invalid-input|invalid-date|not-found|persistence-failed|..." }`
- `value` همیشه snapshot است، نه reference مستقیم به دادهٔ هسته.

## Plans

| فرمان | ورودی | توضیح |
|---|---|---|
| `forDate(date?)` | تاریخ اختیاری | snapshot برنامه‌های روز؛ بدون ساخت bucket خالی |
| `find(id)` | شناسه | snapshot مکان و دادهٔ برنامه |
| `create(input)` | `{date,title,kind,subject,start,timeFlexible,minutes}` | ایجاد برنامه و mirror متناظر |
| `update(id, patch)` | patch مجاز | ویرایش برنامه و فیلدهای مشترک mirror |
| `remove(id)` | شناسه | حذف برنامه و مستقل‌کردن task mirror |
| `setDone(id, done, options?)` | boolean و options | هماهنگی وضعیت از طریق V58 |
| `move(id,date,beforeId?)` | ورودی قدیمی | سازگاری؛ خروجی boolean و رندر قدیمی حفظ شده |
| `moveTo(id,date,beforeId?)` | ورودی جدید | انتقال تراکنشی Plan و mirror، بدون render |
| `reorder(date, ids)` | تاریخ و آرایه شناسه‌ها | مرتب‌سازی پایدار |
| `copyDate(from,to)` | دو تاریخ | کپی در مقصد خالی با شناسه و mirror تازه |
| `selectDate(date)` | تاریخ | انتخاب تاریخ از API قبلی |

مقادیر `kind`: `study`, `test`, `review`, `analysis`, `language`, `other`.

## Tasks

| فرمان | ورودی | توضیح |
|---|---|---|
| `forDate(date?)` | تاریخ اختیاری | snapshot کارهای روز |
| `find(id,date?)` | شناسه و تاریخ اختیاری | جست‌وجو در یک روز یا تمام روزها |
| `create(input)` | `{date,title,subject,kind,priority?}` | ساخت task مستقل |
| `update(id,patch,date?)` | patch مجاز | ویرایش و انعکاس فیلدهای مشترک روی Plan مرتبط |
| `remove(id,date?)` | شناسه | حذف task و مخفی‌کردن mirror مرتبط |
| `setDone(id,done,date?)` | boolean | همگام‌سازی با برنامهٔ مرتبط |
| `setPriority(id,priority,date?)` | اولویت | `normal`, `high`, `later` |
| `cyclePriority(id,date?)` | شناسه | گردش اولویت با ترتیب normal → high → later → normal |
| `markAll(date,done)` | تاریخ و boolean | تکمیل/بازکردن گروهی |
| `clearDone(date)` | تاریخ | حذف کارهای تکمیل‌شده و حفظ Planها |
| `copyDate(from,to)` | دو تاریخ | کپی بدون planId و با جلوگیری از تکرار عنوان/درس |
| `applyTemplate(date,template,subject)` | `full`, `light`, `exam` | اعمال قالب روز |
| `reorder(date,ids)` | تاریخ و آرایه شناسه‌ها | مرتب‌سازی پایدار |

مقادیر `kind`: `study`, `test`, `review`, `analysis`, `language`, `summary`, `book`, `other`, `custom`.

## رویدادها
- `studyos:study:data-saved` پس از ذخیرهٔ موفق هسته.
- `studyos:study:plans-changed` پس از فرمان برنامهٔ موفق.
- `studyos:study:tasks-changed` پس از فرمان کار موفق.

در `detail` رویداد دامنه‌ای، `action` و اطلاعات عملیات مانند `date`, `id`, `sourceDate`, `targetDate`, `done` قرار می‌گیرند.

## اصول مصرف
- ماژول جدید نباید از `state.getLiveData()` برای mutation استفاده کند.
- به snapshotهای `forDate/find` دست‌کاری مستقیم نکنید؛ برای تغییر فقط فرمان‌های بالا را فراخوانی کنید.
- پس از فرمان موفق، ماژول می‌تواند از رویداد دامنه‌ای برای refresh استفاده کند.
- برنامه و task mirror یک موجودیت نمایشی دوگانه‌اند، نه دو store مستقل.
