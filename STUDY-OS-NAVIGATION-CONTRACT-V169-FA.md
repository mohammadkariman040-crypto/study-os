# قرارداد ناوبری Study OS — v169

## API نمایشی
`window.StudyOSNavigationV169`

- `version`: نسخهٔ ناوبری (`169.0.0`)
- `routes`: فهرست ثابت ۱۳ مقصد عمومی
- `mount()`: نصب idempotent ناوبری روی global topbar
- `setActive(id, keepVisible?)`: به‌روزرسانی نشانگر مقصد فعال
- `updateLabels()`: به‌روزرسانی labelها با زبان فعلی

## رویدادها
- `StudyOSAppShellV148.on('routechange', detail)`
- `StudyOSAppShellV148.on('navigationreuse', detail)`
- `studyos:language-changed`

## رفتار مورد انتظار
- هیچ مقصد عمومی بیش از یک دکمه ندارد.
- Music فقط یک دکمهٔ Quick Access دارد و route اصلی باقی می‌ماند.
- Cloud و Management در ردیف اصلی قرار دارند.
- Manual Entry در فهرست عمومی ظاهر نمی‌شود.
- active marker و `aria-current="page"` با route هماهنگ‌اند.
- خطای load یک ماژول نباید ناوبری را قفل کند؛ Router و ماژول مسئول خطای خود هستند.
- ناوبری فقط با شناسه‌های ثابت داخلی کار می‌کند؛ هیچ دادهٔ ورودی کاربر به HTML ناامن تزریق نمی‌شود.
