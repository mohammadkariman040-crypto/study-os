# Design System Blueprint — Study OS v168

این سند قرارداد طراحی برای v169 به بعد است. JSON همراه (`design-tokens-v168.json`) نسخهٔ ماشین‌خوان tokenهاست. این tokenها هنوز به runtime اعمال نشده‌اند.

## ۱) هویت

- نشان اصلی: چهار قطرهٔ آبی، بنفش، کهربایی و فیروزه‌ای با هستهٔ روشن.
- رنگ‌های نشان برای هویت و emphasis استفاده می‌شوند؛ هر ماژول نباید به یک رنگ نئون/هالهٔ دائمی تبدیل شود.
- هر بخش accent ملایم و نقش مشخص دارد؛ رنگ وضعیت‌های موفق/هشدار/خطا از رنگ برند مستقل و قابل تشخیص باقی می‌ماند.

## ۲) سطوح و glass

- Canvas، surface، raised surface، border، muted text و accent به شکل semantic tokens تعریف شوند.
- در حالت روشن، سطح‌ها سفید/خاکستری روشن با خط‌های ظریف باشند؛ در حالت تاریک، سرمه‌ای عمیق با اختلاف روشنایی کافی بین لایه‌ها.
- blur فقط روی هدر/ناوبری/overlay و کنترل‌های شناورِ محدود مجاز است.
- کارت‌های داده‌ای نباید همهٔ blur و shadow یکسان داشته باشند؛ محتوای اصلی باید کنتراست بالا و سطح ثابت داشته باشد.
- Glass toggle در Settings باشد؛ حالت پیش‌فرض روشن و کنترل آن مستقل از تم باشد. خاموش‌کردن glass نباید layout، focus یا تعامل را خراب کند.

## ۳) تایپوگرافی

- فارسی: Vazirmatn با fallbackهای سیستم.
- انگلیسی: Inter با fallbackهای سیستم.
- اعداد و زمان‌ها از tabular numerals برای جلوگیری از پرش استفاده کنند؛ شناسه/کد و ورودی‌های فنی LTR باشند.
- متن اصلی کمتر از 14px نشود؛ توضیح ثانویه نباید برای فشردن صفحه ریز شود.
- ارتفاع خط متن عادی حدود 1.65 و در کنترل‌های فشرده حدود 1.35 باشد.

## ۴) فاصله و شکل

- grid چهارپیکسلی: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- کنترل 10px radius، کارت 16px، پنل 22px، overlay 26px و pill برای chipها.
- شعاع‌ها و فاصله‌ها در همهٔ بخش‌ها از tokenها بیایند؛ مقادیر تصادفی محلی کاهش یابند.

## ۵) تعامل و حرکت

- micro feedback: 120ms؛ transition عادی: 200ms؛ emphasis: 280ms.
- انیمیشن layout loop، glow چرخان دائمی و hover-lift در دستگاه touch به‌صورت پیش‌فرض ممنوع.
- focus-visible باید همیشه واضح باشد.
- `prefers-reduced-motion: reduce` باید animation و transition غیرضروری را حذف کند.
- کنترل تعاملی باید busy/disabled/success/error state مشخص داشته باشد.

## ۶) Responsive

- Phone: تا 599px
- Tablet portrait: 600–899px
- Tablet landscape / compact desktop: 900–1199px
- Desktop: از 1200px

نقاط شکست تنها راه تصمیم‌گیری نیستند؛ grid و flex باید براساس فضای در دسترس و اندازهٔ محتوا منعطف شوند. ارتفاع viewport و keyboard روی موبایل نیز در modal و fullscreen در نظر گرفته شود.

## ۷) الگوی ناوبری

- هدر عمومی ثابت و قابل مشاهده در همهٔ routeها، از جمله مرکز آزمون.
- مرکز آزمون هدر داخلی تکراری ندارد؛ عنوان/فرمان‌های مخصوص آزمون داخل خود فضای آزمون سامان‌دهی می‌شوند.
- افکت‌های نورپردازی و RGB از محیط پاسخ‌برگ حذف می‌شوند؛ تم و شفافیت عمومی از تنظیمات کنترل می‌شوند.
- ردیف ناوبری اصلی با یک مقصد برای هر قابلیت؛ duplicate entry ایجاد نشود.
- دسکتاپ: label + icon در یک ردیف.
- تبلت/موبایل: ردیف افقی با active marker و scroll affordance؛ آیکون به‌تنهایی تنها راه تشخیص مقصد نباشد.
- Music در Quick Access؛ کنترل پخش جمع‌وجور و بدون autoplay.
- Settings در منوی تنظیمات؛ theme, font, language, glass, motion, contrast در آن قرار می‌گیرند.
- rail/side navigation عمومی حذف شود. پنل سمت راست فقط برای Test Center مجاز است و hide آن باید فضای پنل را آزاد کند.

## ۸) اجزای مشترک

- AppHeader, MainNavigation, SectionHeader, Breadcrumb, StatusPill, Metric, DataCard, EmptyState, LoadingState, ErrorState, ConfirmDialog, Sheet/Drawer, Toast, SearchField, FilterBar, Table/Row, SegmentedControl, TimerDisplay, QuestionNavigator, SaveStatus.
- هر component باید حالت روشن/تاریک، RTL/LTR، keyboard focus، disabled و mobile adaptation داشته باشد.
- متن‌های دسترس‌پذیر در aria-label/title برای آیکون‌دکمه‌ها لازم است.

## ۹) بودجهٔ عملکرد

- هدف فاز performance: JS اولیه ≤140KiB gzip و CSS اولیه ≤80KiB gzip بر اساس trace واقعی route خانه؛ این مقدار هدف است نه نتیجهٔ فعلی.
- صفر درخواست تکراری غیرقابل‌توجیه.
- هر route فقط دارایی موردنیاز خود را load کند.
- فونت‌ها با subset یا فایل کم‌وزن، و تصاویر با ابعاد واقعی/فرمت مناسب ارائه شوند.
- تغییر cache و Service Worker در آخرین مرحلهٔ integration انجام شود، نه در حین redesign.
