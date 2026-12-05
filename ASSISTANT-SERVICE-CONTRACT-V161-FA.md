# قرارداد سرویس Study Assistant — v161

## ۱. مالکیت
- رابط و event handlerها: `assistant-module-v161.js`.
- تاریخچه، اعتبارسنجی، رضایت و شبکه: `StudyOSStudyServicesV161.assistant` در هسته.
- خلاصهٔ عملکرد: adapter خواندنی `StudyOSV93.assistantContextV161.buildPerformanceSummary`.
- ذخیرهٔ تاریخچه: فقط `localStorage` همین دستگاه.
- endpoint و سیاست دسترسی نهایی: Edge Function موجود `study-ai`.

## ۲. API عمومی کلاینت

| متد | رفتار |
|---|---|
| `getHistorySnapshot()` | بازگرداندن snapshot cloneشده از حداکثر ۸۰ پیام آخر |
| `getPerformanceSummary()` | ساخت متن خلاصه از اطلاعات آزمون فعلی؛ بدون تغییر داده |
| `getStatus()` | `{ busy, historyCount }` |
| `clearHistory()` | لغو/بی‌اعتبارسازی درخواست فعال و حذف `studyOS_AI_CHAT_DEVICE_V93` |
| `sendMessage(input)` | اعتبارسنجی و درخواست به Edge Function فعلی |

ورودی `sendMessage`:

```js
{
  message: string,
  file: File | null,
  consent: true,
  guardianApproval: true,
  identifiersRemoved: boolean
}
```

`identifiersRemoved` فقط وقتی فایل وجود دارد لازم است و معنایش تأیید کاربر مبنی بر پاک‌سازی دستی فایل است؛ سامانه ادعای پاک‌سازی خودکار PDF یا فایل‌های دیگر ندارد.

## ۳. تاریخچه
- کلید دقیق: `studyOS_AI_CHAT_DEVICE_V93`.
- سقف نگهداری: ۸۰ پیام آخر.
- حداکثر ۱۲ پیام قبلی در body درخواست ارسال می‌شود؛ پیام جاری جداگانه در فیلد `message` است.
- نام فایل اصلی در تاریخچهٔ محلی ذخیره می‌شود، اما نام remote با الگوی `report.<extension>` ساخته می‌شود.
- هیچ تغییری به `cloud-sync.js` یا `DATA_KEYS` داده نشده است.

## ۴. کنترل‌های پیش از شبکه
ترتیب منطقی gateها:
1. ورودی باید متن یا فایل داشته باشد.
2. رضایت آگاهانهٔ کاربر لازم است.
3. تأیید سرپرست در رابط لازم است.
4. اگر فایل پیوست است، تأیید حذف شناسه‌های شخصی لازم است.
5. نوع/پسوند، MIME و حجم فایل بررسی می‌شوند.
6. URL باید HTTPS باشد؛ HTTP فقط برای localhost توسعه‌ای مجاز است.
7. access token معتبر و کلید عمومی پیکربندی‌شده باید موجود باشند.
8. اجازهٔ واقعی سرپرست و quota همچنان فقط در سمت سرور تعیین می‌شوند.

## ۵. فایل‌های مجاز

| پسوند | MIME |
|---|---|
| `.pdf` | `application/pdf` |
| `.txt` | `text/plain` |
| `.csv` | `text/csv` (همچنین MIME قدیمی `application/vnd.ms-excel`) |
| `.xlsx` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `.json` | `application/json` |

حداکثر اندازه: `4.5 * 1024 * 1024` بایت. فایل‌های بزرگ‌تر، پسوند ناشناخته، MIME ناسازگار یا size نامعتبر رد می‌شوند.

## ۶. درخواست موجود (بدون تغییر قرارداد)
- Method: `POST`
- Path: `/functions/v1/study-ai`
- Headers: `Content-Type: application/json`, `apikey: <publishable project key>`, `Authorization: Bearer <user access token>`
- Body:

```js
{
  action: 'chat',
  message: string,
  history: [{ role: 'user' | 'assistant', content: string }],
  file: null | { filename, mimeType, base64 },
  studentContext: string,
  guardianApproval: true,
  fileIdentifiersRemoved: boolean
}
```

پاسخ مصرفی رابط: `text` و در صورت وجود `quota`.

## ۷. شکست و لغو
- `clearHistory()` شمارهٔ درخواست را افزایش می‌دهد و AbortController فعال را لغو می‌کند.
- پاسخ درخواست قدیمی پس از clear مجاز نیست تاریخچه را دوباره پر کند.
- خطای ارسال پیام کمکی را به‌عنوان پیام محلی ثبت می‌کند؛ متن draft و فایل انتخابی نیز در فرم باقی می‌مانند.
- در صورت موفقیت، فایل فعال و متن draft از فرم پاک می‌شوند.

## ۸. ممنوعیت‌های تغییر تا مرحلهٔ جداگانه
- تاریخچه به cloud منتقل نشود.
- چک‌باکس مرورگر را مدرک کافی برای guardian approval ندان.
- `OPENAI_API_KEY` یا service-role key به frontend منتقل نشود.
- schema، Edge Function، allowlist، quota یا auth بدون بررسی و مجوز جداگانه تغییر نکند.
