# قرارداد سرویس‌های v174

## Study Assistant
- مصرف‌کننده: `assistant-module-v174.js`.
- مالک سرویس: `StudyOSStudyServicesV161.assistant`.
- عملیات مصرفی: `sendMessage`, `getHistorySnapshot`, `clearHistory`, `getPerformanceSummary`.
- ورودی‌های sendMessage: پیام، فایل، consent، guardianApproval، identifiersRemoved.
- تاریخچه و داده‌های محلی تحت همان کلید `studyOS_AI_CHAT_DEVICE_V93` و همان سیاست پیشین سرویس نگه داشته می‌شوند.
- module جدید storage، fetch یا مدل دادهٔ جداگانه ندارد.

## Media / Music
- مصرف‌کننده: `music-module-v174.js`.
- مالک سرویس: `StudyOSMediaV93` در `study-os-v93.js`.
- APIهای جدید: `getSnapshot`, `selectPlaylist`, `play`, `pause`, `openExternally`, `setMusicVolume`, `setAlertTone`, `setAlertVolume`, `testAlert`.
- ذخیره‌سازی: همان `studyOSDevicePrefsV93` و `savePrefs()` محلی.
- APIهای قدیمی برای سازگاری حفظ می‌شوند. هیچ sync ابری برای صدای شخصی/فهرست موسیقی معرفی نشده است.

## Cloud Space
- مصرف‌کننده: `cloud-space-module-v174.js`.
- مالک سرویس: `StudyOSCloudV108`.
- عملیات: فراخوانی `openCloudPanel()` با اقدام صریح کاربر.
- authentication، recovery، sync و allowlist در سرویس قبلی باقی می‌مانند.

## Management
- مصرف‌کننده: `management-module-v174.js`.
- مالک سرویس: `StudyOSCloudV108` و کنسول مدیریت فعلی.
- عملیات: فراخوانی `openAdminConsole()` با اقدام صریح کاربر.
- هیچ assignment نقش، صدور token یا دورزدن authorization سمت کلاینت وجود ندارد؛ سیاست‌های مدیریت در سرویس/Edge Function سروری اجرا می‌شوند.

## مرزهای مشترک
- هیچ localStorage key یا schema جدیدی اضافه نشده است.
- `cloud-sync.js` و allowlist آن تغییر نکرده است.
- مسیرهای اصلی Test Center و Study Space در این نسخه تغییر نکرده‌اند.
