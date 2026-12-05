/* Study OS — reversible Persian/English interface + multilingual typography. */
(()=>{
  'use strict';
  if(window.__studyOsSpatialUiV98)return;
  window.__studyOsSpatialUiV98=true;

  const $=id=>document.getElementById(id);
  const FONT_KEY='studyOSFontFamilyV97';
  const LANG_KEY='studyOSLanguageV98';
  const originalText=new WeakMap(), renderedText=new WeakMap(), originalAttrs=new WeakMap(), renderedAttrs=new WeakMap();
  let currentLanguage=(()=>{try{return localStorage.getItem(LANG_KEY)==='en'?'en':'fa'}catch(e){return 'fa'}})();
  const FONTS={
    'Manrope':{family:"'Manrope','Vazirmatn',Tahoma,sans-serif",label:'Manrope'},
    'Inter':{family:"'Inter','Vazirmatn',Tahoma,sans-serif",label:'Inter'},
    'Plus Jakarta Sans':{family:"'Plus Jakarta Sans','Vazirmatn',Tahoma,sans-serif",label:'Plus Jakarta Sans'},
    'Space Grotesk':{family:"'Space Grotesk','Vazirmatn',Tahoma,sans-serif",label:'Space Grotesk'},
    'DM Sans':{family:"'DM Sans','Vazirmatn',Tahoma,sans-serif",label:'DM Sans'},
    'Outfit':{family:"'Outfit','Vazirmatn',Tahoma,sans-serif",label:'Outfit'},
    'Vazirmatn':{family:"'Vazirmatn','Inter',Tahoma,sans-serif",label:'Vazirmatn'},
    'Readex Pro':{family:"'Readex Pro','Inter',Tahoma,sans-serif",label:'Readex Pro'},
    'Cairo':{family:"'Cairo','Inter',Tahoma,sans-serif",label:'Cairo'},
    'Amiri':{family:"'Amiri','Vazirmatn',serif",label:'Amiri'},
    'Estedad':{family:"'Estedad','Inter',Tahoma,sans-serif",label:'Estedad'},
    'Noto Sans Arabic':{family:"'Noto Sans Arabic','Inter',Tahoma,sans-serif",label:'Noto Sans Arabic'},
    'Noto Naskh Arabic':{family:"'Noto Naskh Arabic','Inter',serif",label:'Noto Naskh Arabic'},
    'IBM Plex Sans Arabic':{family:"'IBM Plex Sans Arabic','Inter',Tahoma,sans-serif",label:'IBM Plex Sans Arabic'}
  };
  const FONT_GROUPS={
    fa:['Vazirmatn','Estedad','Noto Sans Arabic','Noto Naskh Arabic','IBM Plex Sans Arabic','Readex Pro','Cairo','Amiri'],
    en:['Manrope','Inter','Plus Jakarta Sans','Space Grotesk','DM Sans','Outfit']
  };
  const EN={
    'پاسخ‌برگ دیجیتال کنکور':'Digital Exam Answer Sheet','کتاب‌ها و آزمون‌ها':'Books & Tests','آزمون‌های این فصل':'Tests in this chapter','تست امروز':'Tests today','رکورد روزانه:':'Daily record:','نام درس جدید؛ مثلاً عربی':'New subject name · e.g. Arabic','افزودن درس':'Add subject','منبع جدید؛ مثلاً خیلی سبز زیست':'New source name','افزودن منبع':'Add source','فصل جدید؛ مثلاً':'New chapter name','انتخاب درس…':'Select a subject…','انتخاب منبع…':'Select a source…','ابتدا درس را انتخاب کن':'Select a subject first','ابتدا منبع را انتخاب کن':'Select a source first','هنوز آزمونی در این فصل نیست.':'No tests in this chapter yet.','خروجی پشتیبان':'Export backup','بازیابی پشتیبان':'Restore backup','تاریخچهٔ تست روزانه':'Daily test history','یک درس و فصل انتخاب کن، بعد آزمونت را بساز.':'Choose a subject and chapter, then create a test.','بازگرداندن پنل':'Restore panel','جمع‌کردن پنل':'Collapse panel','نمایش کتاب‌ها و آزمون‌ها':'Show books & tests','حذف آزمون':'Delete test','مدیریت بخش‌های آزمون':'Manage test sections','بازگشت به آزمون کامل':'Back to full test','تقسیم آزمون به بخش‌ها':'Split test into sections','نام بخش':'Section name','شماره سؤال‌ها':'Question numbers','افزودن بخش':'Add section','لغو ویرایش':'Cancel edit','پاسخ‌داده‌شده':'Answered','درست (با کلید)':'Correct (with key)','درصد (با کلید)':'Score (with key)','زمان آزمون':'TEST TIMER','مدت پیشنهادی براساس تعداد سؤال‌ها':'Suggested duration based on question count','شروع / ادامه':'Start / Resume','توقف':'Pause','بازنشانی':'Reset','شروع خودکار: خاموش':'Auto-start: off','افزودن یک دقیقه به زمان آزمون':'Add one minute','کم کردن یک دقیقه از زمان آزمون':'Subtract one minute','تاریخچهٔ جلسات':'Session history','ترتیب تصادفی: خاموش':'Shuffle: off','جلسات ثبت‌شده':'Saved sessions','پاسخ‌برگ':'Answer sheet','برای شروع یا توقف زمان یک بار کلیک کن؛ برای بازنشانی دابل‌کلیک کن':'Click to start or pause · double-click to reset','کلیک: شروع/توقف • دابل‌کلیک: بازنشانی':'Click: start/pause · double-click: reset','تمام‌صفحه':'Fullscreen','کوچک‌کردن پنل':'Collapse panel','همهٔ سؤال‌ها':'All questions','غلط‌ها':'Incorrect','نزده‌ها':'Unanswered','مهم‌ها ⭐':'Important ⭐','پاک‌کردن پاسخ‌ها':'Clear answers','کلید پاسخ برای محاسبهٔ نتیجه':'ANSWER KEY','ذخیرهٔ کلید پاسخ':'Save answer key','لغو اعمال پاسخ‌ها':'Undo answer-key grading','صحیح لحظه‌ای: خاموش':'Live answer check: off','پاک‌کردن کلید':'Clear answer key','نمره منفی: روشن':'Negative marking: on','خروجی CSV آزمون':'Export test CSV','یادداشت آزمون':'TEST NOTES','نکته‌ها، علت اشتباه‌ها یا برنامهٔ مرور...':'Notes, mistakes or review plan...','ذخیرهٔ یادداشت':'Save notes','ویرایش آزمون':'Edit test','حذف آزمون':'Delete test','برای تغییر ترتیب بکش':'Drag to reorder','دستگیره جابه‌جایی':'Reorder handle','هنوز رکوردی نیست':'No records yet','انتخاب نوع دستگاه':'Choose device type','عمومی':'General','بدون ساعت':'No time','کپی دیروز':'Copy yesterday','تغییر اولویت':'Change priority','چیدمان این دستگاه':'This device layout','تشخیص خودکار':'Auto detect','سیستم / کامپیوتر':'Desktop','تبلت':'Tablet','گوشی':'Phone','انتخاب چیدمان دستگاه':'Choose device layout','انتخاب فقط روی همین دستگاه ذخیره می‌شود.':'Saved on this device only.',
    'آزمایش صدا':'Test sound','فعال‌کردن اعلان':'Enable notifications','علامت‌دار':'Flagged','🔀 ترتیب تصادفی: خاموش':'Shuffle: off','زمان پیشنهادی:':'Suggested time:','پایان‌یافته':'Finished','متوقف':'Paused','یک جلسه در حال ثبت است':'Session in progress','هنوز زمان مطالعه‌ای ثبت نشده.':'No study time logged yet.','برنامهٔ امروز':'TODAY’S PLAN','برای امروز برنامه‌ای ثبت نشده.':'No plan added for today.','چک‌لیست':'Checklist','برای امروز کاری ثبت نشده.':'No tasks added for today.','تا هدف':'Until goal','در حال اندازه‌گیری':'Running','هنوز جلسه‌ای ذخیره نشده.':'No saved sessions yet.','جلسه‌ای در این بازه ثبت نشده.':'No sessions in this range.','تهیه‌شده با Study OS':'Prepared with Study OS','پیش‌نمایش آماده است؛ برای ذخیره، «چاپ / ذخیره به PDF» را بزن.':'Preview ready. Choose Print / Save as PDF to export.','هفت گزارش روزانهٔ جداگانه':'Seven separate daily reports','بازکردن گزارش':'Open report','انجام‌نشده':'Not completed','انجام‌شده':'Completed','فهرست را دوباره بارگذاری کن.':'Reload the list to display items.','برای امروز کاری ثبت نشده. از گزینه‌های بالا شروع کن.':'No tasks for today. Start with one of the options above.','یک بار روی دکمهٔ پخش صدا بزن.':'Tap Play sound once.','زمان هدف رسید':'Goal reached','هنگام بسته‌بودن کامل مرورگر، صدای زنگ قابل تضمین نیست؛ با بازگشت به صفحه، زمان دوباره محاسبه می‌شود.':'Audio may not play while the browser is closed. Time is recalculated when you return.','مرورگر اجازهٔ پخش صدا نداد. یک بار دیگر آزمایش کن.':'The browser blocked audio. Try again.','این مرورگر اعلان را پشتیبانی نمی‌کند.':'This browser does not support notifications.','اعلان فعال شد.':'Notifications enabled.','اجازهٔ اعلان داده نشد.':'Notification permission denied.','فعال‌سازی اعلان ممکن نشد.':'Could not enable notifications.','هنوز سؤالی به صف مرور اضافه نشده':'Your review queue is empty','فیلترها را کمی بازتر کن یا عبارت جست‌وجو را تغییر بده.':'Broaden the filters or change your search.','در پاسخ‌برگ، سؤال‌ها را مهم یا علامت‌دار کن؛ برای ثبت غلط و نزده هم کلید پاسخ آزمون را اعمال کن.':'Mark questions as important or flagged in the answer sheet. Apply the answer key to record incorrect and blank answers.','بدون مرور فوری':'Nothing due now','مطابق برنامه':'On schedule','بازهٔ تمرکز':'Focus period','به هدف این بازه رسیدی':'You reached this period’s goal','ثانیه':'sec','سؤال در این نمایش':'questions in this view','برای این روز برنامه‌ای ثبت نشده است.':'No plan saved for this day.','کاری برای این روز ثبت نشده است.':'No tasks saved for this day.','تستی برای این روز ثبت نشده است.':'No tests saved for this day.','جلسه‌ای برای این روز ثبت نشده است.':'No sessions saved for this day.','خلاصهٔ عملکرد روز':'DAILY PERFORMANCE','جزئیات آزمون‌ها به تفکیک درس':'TEST DETAILS BY SUBJECT','جلسه‌های ثبت‌شده':'SAVED SESSIONS','برنامهٔ روز':'DAILY PLAN','چک‌لیست کارها':'TASK CHECKLIST','گزارش روزانهٔ Study OS':'Study OS Daily Report','گزارش مستقل یک روز':'Single-day report','در پاسخ‌برگ، سؤال‌ها را مهم یا علامت‌دار کن':'Mark questions as important or flagged in the answer sheet',
    'محیط مطالعه':'Study Space','محیط مطالعه · LEARN · PLAN · ACHIEVE':'LEARN · PLAN · ACHIEVE','ذخیره شد':'Saved','ذخیره در حال انجام':'Saving','ذخیره نشد':'Save failed',
    'بخش‌ها':'WORKSPACE','خانه':'Home','برنامه':'Planner','کارها':'Tasks','زمان‌سنج':'Timer','گزارش':'Insights','مرور':'Review','بازگشت به آزمون‌ها':'Back to exams',
    'حالت تاریک':'Dark mode','حالت روشن':'Light mode','تغییر پوسته':'Toggle theme','تنظیم نور':'Light settings','تنظیم نور رنگی':'Light settings','تغییر نورپردازی':'Lighting','خاموش کردن نورپردازی':'Turn lighting off','روشن کردن نورپردازی':'Turn lighting on','حرکت رنگ‌ها: روشن':'Ambient motion: on','حرکت نور: روشن':'Ambient motion: on','حرکت نور: خاموش':'Ambient motion: off',
    'نورپردازی':'LIGHTING','آرام':'Calm','متعادل':'Balanced','زنده':'Vivid','حرکت':'Motion','چرخش طیف':'Spectrum','شفق':'Aurora','موج':'Wave','تنفسی':'Pulse','ثابت':'Static','رنگ':'Palette','طیف رنگین‌کمانی':'Spectrum','اقیانوسی':'Ocean','شفق قطبی':'Aurora','سحابی':'Nebula','غروب':'Sunset','نعنایی':'Mint','یخی':'Ice','رز':'Rose','زمردی':'Emerald','کهربایی':'Amber','سایبر':'Cyber','مونوکروم':'Monochrome','سفارشی':'Custom','شدت':'Intensity','سرعت':'Speed','لبه':'Edge','هاله':'Glow','رنگ‌های دلخواه':'Custom colors','واکنش':'Hover response','خاموش':'Off','نرم':'Soft','درخشان':'Bright','بالاآمدن':'Lift','تغییر چیدمان این دستگاه':'Change this device layout',
    'خلاصهٔ روز':'DAILY OVERVIEW','خلاصه روز':'DAILY OVERVIEW','امروز':'Today','کارهای امروزت؛ بعد فقط قدم بعدی را شروع کن.':'A clear view of today. Take the next step.','تمرکز امروز':'TODAY’S FOCUS','در حال مطالعه':'Studying now','آمادهٔ شروع':'Ready to focus','آماده':'Ready','ساعت':'hr','دقیقه':'min','از':'of','هدف روزانه':'daily goal','قدم بعدی':'UP NEXT','شروع این کار':'Start session','شروع این فعالیت':'Start session','برنامهٔ بعدی مشخص نیست':'No next session','یک فعالیت کوتاه اضافه کن تا شروع ساده‌تر شود.':'Add a short session to get started.','افزودن برنامه':'Add plan',
    'تست‌های امروز':'Tests today','تست امروز':'Tests today','درست':'Correct','غلط':'Incorrect','نزده':'Blank','کارهای انجام‌شده':'Tasks completed','چک‌لیست امروز':'Today’s checklist','جلسه‌های مطالعه':'Study sessions','ثبت امروز':'Logged today','مرورهای رسیده':'Reviews due','از سؤال‌های خود آزمون‌ها':'From your own tests','شروع سریع':'QUICK START','بدون پرکردن فرم':'One tap, no form','ریتم این هفته':'THIS WEEK','روز فعال':'active days','تقسیم زمان درس‌ها':'Study time by subject','نتیجهٔ تست امروز':'Today’s test results','نتیجه تست امروز':'Today’s test results','یک یادآوری کوچک':'A small reminder','مرور سؤال‌ها':'Review questions','فهرست امروز خالی است.':'Your list is empty today.','فهرست امروز خالی است؛ از چند گزینهٔ بالا شروع کن.':'Your list is empty today. Choose a quick action above.',
    'برنامه هفتگی':'WEEKLY PLAN','تکرار هفته بعد':'Repeat next week','فعالیت':'Session','افزودن فعالیت':'Add session','افزودن فعالیت':'Add session','ترتیب روز':'DAILY ORDER','فعالیت‌های ساعت‌دار و بدون ساعت ثابت کنار هم مدیریت می‌شوند.':'Flexible sessions, with or without a set time.','برنامه به ترتیب انتخاب و اولویت تو نمایش داده می‌شود؛ تعیین ساعت برای هیچ فعالیتی اجباری نیست.':'Your sessions are shown in your chosen order. Times are optional.','فعالیت‌های این روز':'TODAY’S SESSIONS','برای این روز برنامه‌ای نداری. با «فعالیت» یک مورد اضافه کن.':'No sessions yet. Add one to get started.','بدون ساعت':'Flexible','بدون ساعت ثابت':'No fixed time','انجام شد':'Completed','ویرایش':'Edit','حذف':'Delete','برای جابه‌جایی بکش':'Drag to reorder','کار':'Task','درس':'Subject','شروع (اختیاری)':'Start (optional)','زمان انعطاف‌پذیر؛ بدون ساعت ثابت':'Flexible time · no fixed hour','مدت':'Duration','ذخیره':'Save','لغو':'Cancel','تکرار':'Repeat','امروز':'Today','هفته بعد':'Next week','انتخاب درس…':'Select a subject…','سایر / عمومی':'Other / General',
    'کارهای امروز':'TODAY’S TASKS','افزودن سریع':'QUICK ADD','روز مطالعاتی':'Full study day','روز سبک':'Light day','روز آزمون':'Test day','کپی دیروز':'Copy yesterday','برداشتن تیک‌ها':'Uncheck all','تیک همه کارها':'Complete all','پاک‌کردن انجام‌شده‌ها':'Clear completed','نام کار دلخواه':'Custom task name','کار دلخواه':'Custom task','افزودن':'Add','نمایش':'Show','کار دیگر':'Other task','مطالعه کتاب':'Read','زبان انگلیسی':'English','تست کوتاه':'Quick test','بررسی غلط‌ها':'Review mistakes',
    'تمرکز':'FOCUS','زمان واقعی را ثبت کن؛ با رسیدن به هدف، زنگ می‌زند.':'Track focused time and get an alert at your goal.','شروع':'Start','مکث':'Pause','ادامه':'Resume','پایان و ذخیره':'Finish & save','تنظیم زمان‌سنج':'TIMER SETTINGS','هدف اختیاری':'Optional goal','زنگ بعد از':'Alert after','بدون هدف':'No goal','زمان هدف رسید.':'Goal reached.','پخش صدا':'Play sound','هنوز جلسه‌ای ذخیره نشده.':'No sessions saved yet.','جلسه‌های اخیر':'RECENT SESSIONS','هنگام بسته‌بودن کامل مرورگر، صدای زنگ قابل تضمین نیست؛ با بازگشت به صفحه، زمان دوباره محاسبه می‌شود.':'Audio alerts may not play while the browser is closed. Time is recalculated when you return.',
    'گزارش و نمودار':'INSIGHTS & ANALYTICS','گزارش‌ها':'Insights','زمان مطالعه، برنامه، کارها و تست‌های ثبت‌شده':'Study time, plans, tasks and test activity','از':'From','تا':'To','همه درس‌ها':'All subjects','۷ روز':'7 days','۳۰ روز':'30 days','این ماه':'This month','همه':'All','زمان مطالعه':'Study time','جلسه‌ها':'Sessions','تست‌ها':'Tests','زمان برنامه':'Planned time','در بازه':'In range','ثبت‌شده در پاسخ‌برگ':'Logged in answer sheet','فعالیت‌های برنامه‌ریزی‌شده':'Planned sessions','زمان مطالعه در روزها':'Daily study time','برنامه در برابر مطالعه':'Planned vs. actual','واقعی در برابر برنامه':'Actual vs. planned','سهم هر درس از زمان':'Time by subject','نوع فعالیت':'Activity type','تفکیک زمان جلسه‌ها':'Session breakdown','تعداد تست در روزها':'Daily test count','نتیجه تست‌ها':'Test results','تعداد تست به تفکیک درس':'Tests by subject','گزارش روزانه':'DAILY SUMMARY','روز':'Day','مطالعه':'Study','جلسه':'Session','کارها':'Tasks','تست':'Tests','پاسخ‌داده':'Answered','پاسخ‌داده بدون تصحیح':'Answered · ungraded','نامشخص':'Unknown','خروجی گزارش':'EXPORT','بازه و بخش‌ها را انتخاب کن':'Choose a date range and sections','خلاصه روزانه':'Daily summary','خروجی Excel':'Export Excel','خروجی CSV':'Export CSV','PDF روزانه / گزارش تجمیعی بازه':'Daily PDF / range report','۷ فایل PDF روزانه جداگانه':'7 daily PDF files','پشتیبان کامل':'Full backup','حداقل یک بخش برای خروجی انتخاب کن.':'Select at least one section to export.',
    'صف مرور':'Review queue','هنوز سؤالی به صف مرور اضافه نشده':'No questions in your review queue yet','فیلترها را کمی بازتر کن یا عبارت جست‌وجو را تغییر بده.':'Broaden the filters or change your search.','همه':'All','باقی‌مانده':'Open','انجام‌شده':'Completed','مهم':'Important','علامت‌دار':'Flagged','فصل':'Chapter','منبع':'Source','سؤال':'Question','سؤالات':'Questions','نوبت بعد':'Next review','معوق':'Overdue','بدون مرور فوری':'Nothing due','زمان‌بندی شده':'Scheduled','افزودن به برنامه':'Add to plan','بستن':'Close','لغو':'Cancel','بازگشت':'Back','جست‌وجو':'Search','فیلتر':'Filter','پاک‌کردن':'Clear','انتخاب تاریخ':'Choose date',
    'ذخیره نشد':'Save failed','این کار از فهرست امروز حذف شود؟':'Remove this task from today’s list?','تعداد':'Count','انجام نشده':'Not completed','انجام‌شده':'Completed','انجام‌نشده':'Not completed','این فعالیت حذف شود؟':'Delete this session?','این زمان با فعالیت دیگری تداخل دارد. با همین زمان ذخیره شود؟':'This time overlaps another session. Save anyway?','اطلاعات انتخاب‌شده جایگزین اطلاعات فعلی شود؟ قبل از جایگزینی یک پشتیبان موقت ساخته شده است.':'Replace the selected data? A temporary backup has been created.','بازیابی انجام شد. صفحه دوباره بارگذاری می‌شود.':'Restore complete. The page will reload.','فایل پشتیبان معتبر یا قابل‌شناسایی نیست.':'This backup file is invalid or unsupported.','پشتیبان موقت ساخته نشد؛ بازیابی لغو شد تا اطلاعات فعلی امن بماند.':'Could not create a temporary backup. Restore was cancelled to protect current data.',
    'زیست‌شناسی':'Biology','شیمی':'Chemistry','فیزیک':'Physics','ریاضی':'Mathematics','زمین‌شناسی':'Geology','تست‌زنی':'Practice tests','تحلیل آزمون':'Test analysis','جمع‌بندی':'Summary','مطالعه کتاب':'Reading','مطالعه':'Study','زبان':'Language','کار دیگر':'Other',
    'سؤال برای مرور داری':'questions due for review','رفتن به مرور':'Open review','باز کردن مرور سؤال‌ها':'Open review','باز کردن محیط مطالعه':'Open Study Space','بازکردن فهرست بخش‌ها':'Open navigation','بستن فهرست':'Close navigation','فهرست بخش‌ها':'Navigation','تغییر پوسته':'Toggle theme','بازگردانی پشتیبان':'Restore backup','بازیابی پشتیبان':'Restore backup','تغییر چیدمان این دستگاه':'Device layout'
  };
  Object.assign(EN,{
    'عمومی':'General','بدون ساعت':'No time','کپی دیروز':'Copy yesterday','تغییر اولویت':'Change priority','چیدمان این دستگاه':'This device layout','تشخیص خودکار':'Auto detect','سیستم / کامپیوتر':'Desktop','تبلت':'Tablet','گوشی':'Phone','انتخاب فقط روی همین دستگاه ذخیره می‌شود.':'Saved on this device only.',
    '+ افزودن درس':'Add subject','+ افزودن منبع':'Add source','+ افزودن فصل':'Add chapter','افزودن فصل':'Add chapter','آزمون جدید':'New test','نام آزمون':'Test name','از سؤال':'From question','تا سؤال':'To question','زمان هر تست':'Time per question','۱ دقیقه':'1 min','۱ دقیقه و ۱۰ ثانیه':'1 min 10 sec','۱ دقیقه و ۱۵ ثانیه':'1 min 15 sec','۱ دقیقه و ۲۰ ثانیه':'1 min 20 sec','۱ دقیقه و ۳۰ ثانیه':'1 min 30 sec','۲ دقیقه':'2 min','ساخت آزمون':'Create test','انصراف از ویرایش':'Cancel editing','☰ نمایش کتاب‌ها و آزمون‌ها':'☰ Show books & tests','🌙 حالت تاریک':'🌙 Dark mode','☀️ حالت روشن':'☀️ Light mode','⏱ زمان آزمون':'⏱ Test timer','＋۱':'+1','−۱':'−1','📊 تاریخچهٔ جلسات':'📊 Session history','🔀 ترتیب تصادفی: خاموش':'🔀 Shuffle: off','۱۸ث':'18 sec'
  });

  Object.assign(EN,{
    'آزمون':'Exam','فعال':'Active',
    'وضع همگام‌سازی:':'Sync status:','نشانی پروژه و کلید عمومی را کامل وارد کن.':'Enter the project URL and public key.',
    'نشست منقضی شده؛ دوباره وارد شو.':'Your session expired. Please sign in again.',
    'ورود کامل نشد؛ پاسخ سرویس نشست معتبر نداشت.':'Sign-in failed because the authentication service returned an invalid session.',
    'ایمیل را وارد کن و برای گذرواژه حداقل ۸ نویسه در نظر بگیر.':'Enter your email and use a password with at least 8 characters.',
    'ایمیل و گذرواژه را وارد کن.':'Enter your email and password.',
    'شناسهٔ امن دستگاه ذخیره نشد؛ فضای ذخیره‌سازی مرورگر را بررسی کن.':'The secure device ID could not be saved. Check browser storage.',
    'تبلت':'Tablet','موبایل':'Phone','کامپیوتر':'Computer','دستگاه':'Device',
    'در انتظار تأیید حساب':'Awaiting account approval',
    'دسترسی این دستگاه لغو شده؛ از یک دستگاه مجاز دیگر آن را دوباره فعال کن.':'This device access was revoked. Reactivate it from another approved device.',
    'داخل سامانه':'In Study OS','دسترسی این دستگاه برداشته شده':'This device has been removed',
    'دستگاه‌های ثبت‌شده:':'Registered devices:','از ۳':'of 3','هنوز دستگاهی ثبت نشده است.':'No devices have been registered yet.',
    '· همین دستگاه':'· This device','دسترسی لغو شده':'Access revoked','آنلاین':'Online','آفلاین':'Offline',
    'پس‌زمینه':'Background','بدون فعالیت':'Idle','خروج دستگاه':'Sign out device','اجازهٔ اتصال دوباره':'Allow reconnection',
    'هر سه جایگاه دستگاه پر است؛ ابتدا یک دستگاه فعال را خارج کن.':'All three device slots are in use. Remove an active device first.',
    'فعال‌سازی دستگاه انجام نشد.':'The device could not be reactivated.',
    'فعال‌سازی مجدد دستگاه انجام نشد:':'Device reactivation failed:',
    'دسترسی دستگاه انتخاب‌شده لغو شد.':'Access to the selected device was revoked.',
    'لغو دستگاه انجام نشد:':'Could not revoke the device:',
    'دریافت حساب‌ها انجام نشد:':'Could not load accounts:',
    'درخواستی ثبت نشده است.':'There are no pending requests.',
    'در انتظار تأیید':'Pending approval','رد شده':'Rejected','دستگاه‌ها:':'Devices:',
    'از ۳ · آنلاین:':'of 3 · online:',
    'دسترسی لغوشده':'Access revoked','قطع اتصال':'Disconnect','فعال‌سازی دوباره':'Reactivate',
    'تأیید حساب':'Approve account','رد درخواست':'Reject request','دسترسی این دستگاه لغو شود؟':'Revoke access to this device?',
    'قطع دستگاه انجام نشد:':'Could not disconnect the device:',
    'دسترسی این دستگاه دوباره فعال شود؟':'Restore access to this device?',
    'دسترسی دستگاه دوباره فعال شد.':'Device access was restored.',
    'درخواست این حساب رد شود؟':'Reject this account request?',
    'حساب تأیید شد.':'Account approved.','درخواست حساب رد شد.':'Account request rejected.',
    'تغییر وضعیت حساب انجام نشد:':'Could not update the account:',
    'ابتدا وارد حساب شو.':'Sign in first.','پاسخ ذخیره‌سازی ابری خالی بود.':'The cloud save returned an empty response.',
    'خواندن اطلاعات محلی ممکن نیست؛ دریافت نسخهٔ ابری برای حفظ داده‌ها متوقف شد.':'Local data could not be read. Cloud restore was stopped to protect your data.',
    'فضای مرورگر برای تهیهٔ نسخهٔ پشتیبان کافی نیست؛ همگام‌سازی متوقف شد.':'There is not enough browser storage for a backup. Sync was stopped.',
    'همگام است':'In sync','اطلاعات آموزشی همگام شدند؛ تنظیمات ظاهری و صدای این دستگاه محلی باقی می‌مانند.':'Learning data is synced. Display and sound preferences remain on this device.',
    'همگام شد؛ وضعیت محلی ذخیره نشد':'Synced, but local sync status was not saved',
    'رکورد ابری در دسترس نیست؛ نسخهٔ محلی حفظ و برای بازیابی ارسال می‌شود.':'The cloud record is unavailable. The local copy is preserved and will be offered for recovery.',
    'در حال هماهنگ‌سازی…':'Syncing…','تغییر تازه در صف ارسال':'A new change is queued for upload',
    'فقط روی این دستگاه':'This device only','آفلاین؛ اطلاعات محلی محفوظ است':'Offline · local data is safe',
    'در حال بررسی…':'Checking…','خطا در همگام‌سازی؛ تلاش دوباره زمان‌بندی شد':'Sync error · a retry has been scheduled',
    'همگام‌سازی انجام نشد:':'Sync failed:','؛ اطلاعات محلی محفوظ است و دوباره تلاش می‌کنیم.':'; local data is safe and we will retry.',
    'دریافت تغییر دستگاه دیگر…':'Receiving changes from another device…','دریافت زنده انجام نشد:':'Live update failed:',
    'در انتظار همگام‌سازی مجدد':'Waiting to sync again','اتصال زندهٔ دستگاه‌ها برقرار شد':'Live device connection established',
    'وضعیت دستگاه‌ها زنده است؛ داده‌ها پیوسته بررسی می‌شوند':'Device status is live; data is checked continuously',
    'کانال زنده موقتاً قطع شد؛ همگام‌سازی پشتیبان ادامه دارد.':'The live channel disconnected temporarily. Backup sync is continuing.',
    'همگام‌سازی پشتیبان فعال است':'Backup sync is active',
    'درخواست حساب رد شده':'Account request rejected','در انتظار تأیید مدیر':'Awaiting administrator approval',
    'درخواست ساخت حساب تأیید نشده است. برای پیگیری با مدیر Study OS تماس بگیر.':'Your account request has not been approved. Contact the Study OS administrator for help.',
    '/ مرورشده':'/ reviewed',
    'زمان هدف مطالعه رسید':'Study timer goal reached','ثانیه برای تصمیم':'seconds to decide',
    'ورود تأیید شد؛ دستگاه به فضای مشترک حساب متصل شد.':'Signed in. This device is connected to the account workspace.',
    'اتصال حساب و دستگاه بررسی شد؛ همگام‌سازی خودکار فعال است.':'Account and device verified. Automatic sync is active.',
    'دسترسی این دستگاه لغو شده':'This device access has been revoked','ظرفیت سه دستگاه تکمیل است':'All three device slots are in use',
    'اتصال حساب نیاز به بررسی دارد':'The account connection needs attention',
    'شروع همگام‌سازی انجام نشد:':'Sync could not start:',
    '؛ داده‌های محلی دست‌نخورده باقی ماندند و اتصال دوباره تلاش می‌شود.':'; your local data was not changed and the connection will be retried.',
    'در حال ارسال تغییر…':'Uploading changes…','آفلاین؛ ذخیرهٔ محلی':'Offline · saved locally',
    'درخواست رد شده':'Request rejected','حساب متصل':'Account connected',
    'از حساب ابری خارج شدی؛ اطلاعات محلی این دستگاه پاک نشده است.':'You signed out of the cloud account. Local data on this device was not deleted.',
    'نشانی پروژه باید با https:// شروع شود.':'The project URL must start with https://',
    'کلید عمومی پروژه کامل به نظر نمی‌رسد.':'The public project key appears incomplete.',
    'تنظیمات پروژه ذخیره شد. حالا با همان حساب در همهٔ دستگاه‌ها وارد شو.':'Project settings saved. Now sign in with the same account on every device.',
    'ورود انجام نشد:':'Sign-in failed:','ثبت درخواست انجام نشد:':'Request submission failed:',
    'آفلاین؛ تغییرات روی همین دستگاه محفوظ‌اند':'Offline · changes are safe on this device',
    'اینترنت وصل شد؛ اتصال حساب، دستگاه و تغییرات معوق دوباره بررسی می‌شوند.':'Internet restored. Account, device and pending changes are being checked again.',
    'نصب Study OS':'Install Study OS','Study OS به صفحهٔ اصلی اضافه شد.':'Study OS was added to the home screen.',
    'تأیید ایمیل کامل نشد:':'Email confirmation failed:',
    'همگام‌سازی Study OS':'Study OS sync','همگام‌سازی ابری':'Cloud sync',
    'فقط روی این دستگاه':'This device only','بستن':'Close',
    'آزمون‌ها، پاسخ‌ها، شمارش تست، برنامه‌ها، کارها، مرورها و جلسه‌های مطالعه بین دستگاه‌ها همگام می‌شوند. هر حساب حداکثر سه دستگاه دارد؛ مدیر اصلی وضعیت اتصال و بخش فعال دستگاه‌ها را می‌بیند. تم، نورپردازی، چیدمان و موسیقی محلی می‌مانند.':'Tests, answers, test counts, plans, tasks, reviews and study sessions sync across devices. Each account can register up to three devices. The primary administrator can see device connection status and active sections. Theme, lighting, layout and music stay local.',
    'نشانی پروژهٔ Supabase':'Supabase project URL','کلید عمومی (anon / publishable)':'Public key (anon / publishable)',
    'ذخیرهٔ تنظیمات پروژه':'Save project settings','افزودن به صفحهٔ اصلی':'Add to home screen',
    'ایمیل حساب':'Account email','گذرواژه':'Password','ورود':'Sign in',
    'درخواست ساخت حساب':'Request an account',
    'ساخت حساب پس از ثبت درخواست و تأیید مدیر اصلی فعال می‌شود.':'Account creation is completed after submitting a request and receiving primary administrator approval.',
    'همگام‌سازی همین حالا':'Sync now','خروج از حساب':'Sign out',
    'دستگاه‌های این حساب · حداکثر ۳':'Devices on this account · maximum 3',
    'مدیریت حساب‌ها و درخواست‌ها':'Account and request management',
    'به‌روزرسانی فهرست':'Refresh list',
    'هنوز به فضای ابری وصل نشده‌ای.':'Cloud is not connected yet.',
    'فقط کلید عمومی پروژه را وارد کن؛ کلید service_role محرمانه است و نباید در برنامه قرار بگیرد.':'Only enter the public project key. The service_role key is private and must never be placed in the app.',
    'هر حساب حداکثر سه دستگاه ثبت‌شده دارد. ساخت حساب با درخواست انجام می‌شود و فعال‌شدن فضای ابری به تأیید مدیر اصلی وابسته است. تغییرات هنگام آفلاین روی دستگاه می‌مانند و پس از برگشت اتصال دوباره ارسال می‌شوند.':'Each account can register up to three devices. Accounts are created by request and require primary administrator approval. Offline changes stay on the device and are sent when the connection returns.',
    'مرکز مدیریت Study OS':'Study OS Admin Center',
    'مدیریت حساب‌ها، درخواست‌های عضویت و اتصال دستگاه‌ها':'Manage accounts, membership requests and device connections',
    'به‌روزرسانی':'Refresh','حساب‌ها':'Accounts','در انتظار بررسی':'Pending review',
    'دستگاه‌های فعال':'Active devices','بخش مدیریت':'Management sections',
    'حساب‌ها و درخواست‌ها':'Accounts & requests','دستگاه‌ها':'Devices',
    'جست‌وجو':'Search','ایمیل، نام دستگاه یا بخش فعال':'Email, device name or active section',
    'وضعیت حساب':'Account status','همهٔ حساب‌ها':'All accounts','تأییدشده':'Approved','ردشده':'Rejected',
    'وضعیت دستگاه':'Device status','همهٔ دستگاه‌ها':'All devices',
    'با این جست‌وجو یا فیلتر حسابی پیدا نشد.':'No accounts match this search or filter.',
    'هنوز حسابی ثبت نشده است.':'No accounts have been registered yet.',
    'مدیر اصلی':'Primary administrator','مدیر آموزشی':'Learning manager','کاربر':'User',
    'دستگاه‌های آنلاین:':'Online devices:','کل دستگاه‌های ثبت‌شده:':'Total registered devices:',
    'با این جست‌وجو یا فیلتر دستگاهی پیدا نشد.':'No devices match this search or filter.',
    'بخش فعال:':'Active section:','وضعیت فعالیت:':'Activity status:',
    'قطع دسترسی دستگاه':'Revoke device access','بازگرداندن دسترسی':'Restore access',
    'قلم و نوشتار':'Typography','فونت رابط':'Interface font',
    'فقط روی این دستگاه ذخیره می‌شود':'Saved on this device',
    'بازنشانی':'Reset','نمونهٔ فارسی':'Persian sample','نمونهٔ انگلیسی':'English sample'
  });

  Object.assign(EN,{
    'این دستگاه از مدیریت حساب خارج شده است. همگام‌سازی سرور نیز این دستگاه را نمی‌پذیرد؛ برای ادامه باید دوباره تأیید شود.':'This device has been removed from account management. The sync server will also reject it until it is approved again.',
    'دسترسی دستگاه دوباره مجاز شد. برای اتصال دوباره، همان دستگاه را یک بار بارگذاری مجدد کن.':'Device access was restored. Reload that device to reconnect.',
    'دریافت اطلاعات مدیریت انجام نشد:':'Could not load management information:',
    'دستگاهی با این جست‌وجو یا فیلتر پیدا نشد.':'No devices match this search or filter.',
    'نسخهٔ امن محلی پیش از همگام‌سازی ساخته نشد؛ برای جلوگیری از جایگزینی بدون پشتیبان، دریافت دادهٔ ابری متوقف شد.':'A safe local backup could not be created. Cloud restore was stopped to avoid replacing data without a backup.',
    'داده‌ها به ابر رسیدند، اما وضعیت محلی همگام‌سازی به‌دلیل کمبود فضای مرورگر ثبت نشد. یک پشتیبان دانلود کن.':'Data reached the cloud, but local sync status could not be saved because browser storage is full. Download a backup.',
    'همگام‌سازی هم‌زمان چند دستگاه بیش از حد تکرار شد؛ چند ثانیه بعد دوباره تلاش می‌کنیم.':'Too many overlapping syncs from multiple devices. We will retry in a few seconds.',
    'داده به ابر ارسال شد، اما فضای کافی برای ثبت مبنای همگام‌سازی در این مرورگر نیست. یک پشتیبان دانلود کن.':'Data was uploaded, but this browser has insufficient space to record the sync baseline. Download a backup.',
    'کانال زنده هنوز فعال نشده؛ همگام‌سازی پشتیبان ادامه دارد. اگر این وضعیت ماند، SQL فعال‌سازی Realtime را اجرا کن.':'The live channel is not active yet; backup sync is continuing. If this persists, enable Realtime for the device table.',
    'این حساب هم‌اکنون سه دستگاه ثبت‌شده دارد. از فهرست زیر یکی از دستگاه‌های قبلی را خارج کن تا این دستگاه جایگزین شود.':'This account already has three registered devices. Remove one of the existing devices below to make room for this one.',
    'دریافت اطلاعات مدیریت انجام نشد:':'Could not load management information:',
    'مرکز مدیریت Study OS':'Study OS Admin Center',
    'برنامهٔ مطالعه':'Study plan','عملکرد':'Performance','تقویم':'Calendar','تنظیمات':'Settings','زبان':'Language',
    'نام درس':'Subject name','نام منبع':'Source name','عنوان آزمون':'Test title','نام آزمون':'Test name',
    'تاریخ شروع':'Start date','تاریخ پایان':'End date','تاریخ':'Date','ساعت شروع':'Start time','ساعت پایان':'End time',
    'ذخیره تغییرات':'Save changes','تأیید':'Confirm','رد کردن':'Reject','بله':'Yes','خیر':'No',
    'بارگذاری مجدد':'Reload','بستن پنجره':'Close window','باز کردن':'Open','ادامه دادن':'Continue',
    'دانلود':'Download','بارگذاری':'Upload','چاپ':'Print','خروجی':'Export','ورودی':'Import',
    'پشتیبان':'Backup','فایل':'File','راهنما':'Help','درباره':'About','نسخه':'Version',
    'وضعیت':'Status','موفق':'Success','ناموفق':'Failed','خطا':'Error','هشدار':'Warning',
    'در حال بارگذاری':'Loading','در حال ذخیره':'Saving','در حال پردازش':'Processing',
    'هیچ موردی یافت نشد':'No results found','موردی برای نمایش وجود ندارد':'Nothing to display',
    'انتخاب همه':'Select all','پاک کردن همه':'Clear all','حذف انتخاب‌شده‌ها':'Delete selected',
    'بازگشت به بالا':'Back to top','مرحلهٔ بعد':'Next step','مرحلهٔ قبل':'Previous step',
    'مدیریت کاربران':'User management','مدیریت دستگاه‌ها':'Device management',
    'مدیریت دسترسی':'Access management','سطح دسترسی':'Access level','نقش کاربر':'User role',
    'مدیر':'Administrator','مدیر آموزشی':'Learning manager','دانش‌آموز':'Student',
    'در انتظار':'Pending','تأیید شده':'Approved','رد شده':'Rejected','مسدود':'Blocked',
    'فعال‌سازی':'Enable','غیرفعال‌سازی':'Disable','قطع دسترسی':'Revoke access',
    'بازگرداندن دسترسی':'Restore access','آخرین فعالیت':'Last activity',
    'آخرین ورود':'Last sign-in','تاریخ ایجاد':'Created date','شناسه':'ID',
    'نام دستگاه':'Device name','نوع دستگاه':'Device type','بخش فعلی':'Current section',
    'همگام‌سازی':'Sync','همگام‌سازی ابری':'Cloud sync','اتصال ابری':'Cloud connection',
    'اتصال برقرار است':'Connected','اتصال قطع است':'Disconnected','اتصال برقرار نشد':'Connection failed',
    'ذخیره محلی':'Local save','ذخیره ابری':'Cloud save','همگام‌سازی خودکار':'Automatic sync',
    'تلاش دوباره':'Retry','تلاش مجدد':'Try again','به‌روزرسانی فهرست':'Refresh list',
    'بدون داده':'No data','داده‌ای وجود ندارد':'No data available','تغییرات ذخیره شد':'Changes saved',
    'تغییرات ذخیره نشد':'Changes were not saved','عملیات انجام شد':'Operation completed',
    'عملیات انجام نشد':'Operation failed','درخواست ثبت شد':'Request submitted',
    'درخواست در حال بررسی است':'Your request is under review',
    'برای ادامه وارد حساب شو':'Sign in to continue','از حساب خارج شو':'Sign out',
    'نام کاربری':'Username','گذرواژهٔ جدید':'New password','تکرار گذرواژه':'Confirm password',
    'گذرواژه را فراموش کرده‌ام':'Forgot password','ایجاد حساب':'Create account',
    'ثبت‌نام':'Sign up','ثبت درخواست':'Submit request','ورود به حساب':'Sign in',
    'ایمیل معتبر نیست':'Invalid email address','گذرواژه کوتاه است':'Password is too short',
    'فیلد الزامی است':'This field is required','مقدار واردشده معتبر نیست':'The entered value is invalid',
    'به‌روزرسانی شد':'Updated','حذف شد':'Deleted','افزوده شد':'Added','ویرایش شد':'Edited'
  });

  Object.assign(EN,{
    'کل':'Total','زمان':'Time','پایان':'Finish','🗑 حذف':'🗑 Delete','دلخواه':'Custom',
    'نوع کار':'Task type','حرکت نور':'Light movement','بدون ثبت':'Not saved','· برنامه':'· Plan',
    '＋ فعالیت':'＋ Session','روز مرور':'Review day','+ تست ۶۰':'+ 60-question test','از تاریخ':'From date',
    'تا تاریخ':'To date','عنوان کار':'Task title','+ مرور ۲۵':'+ 25-question review','بدون تایپ':'No typing',
    'برای مرور':'For review','انتخاب روز':'Choose day','روز معمولی':'Regular day','تنظیم سریع':'Quick settings',
    'عقب‌افتاده':'Overdue','همهٔ منابع':'All sources','فضای مطالعه':'Study space',
    'شروع مطالعه':'Start studying','اعلان پایان':'End notification','+ مطالعه ۴۵':'+ 45-minute study',
    'همهٔ درس‌ها':'All subjects','کتاب / منبع':'Book / source','همهٔ فصل‌ها':'All chapters',
    'فیلتر کارها':'Filter tasks','از انجام‌شده':'Completed','همه گزارش‌ها':'All reports',
    'مطالعه واقعی':'Actual study','فعالیت مرتبط':'Related activity','چک‌لیست ساده':'Simple checklist',
    'حرکت نور رنگی':'Ambient lighting movement','شروع زمان‌سنج':'Start timer','قبلاً مرورشده':'Previously reviewed',
    'مطالعه در هفته':'Study this week','جلسه‌های امروز':'Today’s sessions','سؤال‌های رسیده':'Due questions',
    'نورپردازی: روشن':'Lighting: on','مثلاً آزمون اول':'e.g. First test','زمان‌سنج مطالعه':'Study timer',
    'مثلاً انعقاد خون':'e.g. Blood clotting','براساس کلید پاسخ':'Based on the answer key',
    'کپی کارهای دیروز':'Copy yesterday’s tasks','پاک‌کردن فیلترها':'Clear filters',
    'دارای سابقهٔ مرور':'Previously reviewed','نمایش همهٔ مرورها':'Show all reviews',
    'کپی برنامه به فردا':'Copy plan to tomorrow','نیازمند توجه زودتر':'Needs earlier attention',
    'یک فهرست آماده بساز':'Create a ready-made list','فردا هم همین برنامه':'Repeat this plan tomorrow',
    'امروز یا عقب‌افتاده':'Due today or overdue','مرور؛ از ضعف تا تسلط':'Review · from weak points to mastery',
    'نمایش سؤال دیگر · از':'Show another question · of','تقسیم زمان بین درس‌ها':'Time split by subject',
    'نمایش جلسهٔ دیگر · از':'Show another session · of','مرورهای زمان‌بندی‌شده':'Scheduled reviews',
    'هنوز جلسه‌ای ثبت نشده.':'No sessions have been recorded yet.',
    'برنامه در برابر عملکرد':'Plan vs. performance','فعالیت برنامه‌ریزی‌شده':'Planned activity',
    'پیدا کردن دقیق سؤال‌ها':'Find exact questions','فیلترها با هم کار می‌کنند':'Filters work together',
    'ثبت یا لغو شمارش تست روزانه':'Add or remove the daily test count',
    'درست: | غلط: | نزده: | درصد: ٪':'Correct: | Incorrect: | Blank: | Score: %',
    'مرور هوشمند · پیوند با آزمون‌ها':'Smart review · linked to your tests',
    '＋ برنامه‌ریزی مرورهای این فهرست':'＋ Schedule reviews for this list',
    'ذخیره‌سازی مرورگر در دسترس نیست:':'Browser storage is unavailable:',
    'مرتب‌شده بر اساس درس، منبع و فصل':'Organized by subject, source and chapter',
    'برای مرتب‌کردن، هر کار را بکش و جابه‌جا کن.':'Drag each task to change its order.',
    'زمان را رو به جلو اندازه بگیر؛ با رسیدن به هدف، زنگ می‌زند.':'Track elapsed time and get an alert when you reach your goal.',
    'نمایش پاسخ درست برای سؤال‌های تیک‌خورده، حتی اگر هنوز پاسخ نداده باشی':'Show the correct answer for checked questions, even if you have not answered them yet.',
    'سؤال‌های مهم، علامت‌دار، غلط و نزده؛ مرتب‌شده بر اساس درس، منبع و فصل.':'Important, flagged, incorrect and unanswered questions, organized by subject, source and chapter.',
    'زمان‌سنج هنگام بسته‌بودن مرورگر صدا پخش نمی‌کند؛ با بازکردن دوباره، زمان سپری‌شده را از روی ساعت واقعی محاسبه می‌کند.':'The timer cannot play sound while the browser is closed. When reopened, it calculates elapsed time using the actual clock.',
    'هر روز را جداگانه باز کن و در پنجرهٔ چاپ Chrome گزینهٔ «ذخیره به‌صورت PDF» را بزن. بازکردن تک‌به‌تک، از مسدودشدن هفت پنجره توسط مرورگر جلوگیری می‌کند.':'Open each day separately and choose “Save as PDF” in Chrome’s print dialog. Opening them one by one prevents the browser from blocking seven windows.',
    'اینترنت قطع است':'No internet connection','اینترنت وصل است':'Internet connected','وضعیت اتصال':'Connection status',
    'مقدار هدف':'Target value','مقدار واقعی':'Actual value','تعداد سؤال':'Question count','تعداد تست':'Test count',
    'نمودار هفتگی':'Weekly chart','نمای ماهانه':'Monthly view','نمای هفتگی':'Weekly view',
    'نمای روزانه':'Daily view','انتخاب بازه':'Choose range','انتخاب درس':'Choose subject',
    'افزودن کار':'Add task','افزودن جلسه':'Add session','ویرایش کار':'Edit task',
    'ویرایش جلسه':'Edit session','حذف کار':'Delete task','حذف جلسه':'Delete session',
    'ذخیره برنامه':'Save plan','ذخیره کار':'Save task','ذخیره جلسه':'Save session',
    'یادداشت':'Note','یادداشت‌ها':'Notes','یادداشت شخصی':'Personal note',
    'نام فصل':'Chapter name','نام کتاب':'Book name','نام آزمون':'Test name',
    'شروع سؤال':'First question','پایان سؤال':'Last question','تعداد سؤال‌ها':'Number of questions',
    'سؤال‌های درست':'Correct questions','سؤال‌های غلط':'Incorrect questions',
    'سؤال‌های نزده':'Unanswered questions','درصد پاسخ‌گویی':'Answer percentage',
    'زمان صرف‌شده':'Time spent','میانگین زمان':'Average time','بیشترین رکورد':'Personal best',
    'ثبت رکورد':'Record result','پاک‌کردن رکورد':'Clear record','تاریخچه':'History',
    'روزهای گذشته':'Previous days','روزهای آینده':'Upcoming days','این هفته':'This week',
    'هفتهٔ گذشته':'Last week','ماه گذشته':'Last month','ماه جاری':'Current month',
    'وضعیت مرور':'Review status','وضعیت کار':'Task status','اولویت':'Priority',
    'اولویت بالا':'High priority','اولویت متوسط':'Medium priority','اولویت پایین':'Low priority',
    'انتخاب اولویت':'Choose priority','انتخاب نوع':'Choose type','بدون اولویت':'No priority',
    'در حال انجام':'In progress','در صف':'Queued','متوقف‌شده':'Paused',
    'اتمام جلسه':'End session','ادامه جلسه':'Resume session','شروع جلسه':'Start session',
    'شروع آزمون':'Start test','پایان آزمون':'Finish test','ثبت آزمون':'Save test',
    'نتیجه آزمون':'Test result','نتیجهٔ آزمون':'Test result','نتایج آزمون':'Test results',
    'پاسخ‌های ثبت‌شده':'Saved answers','پاسخ درست':'Correct answer','پاسخ کاربر':'Your answer',
    'کلید پاسخ':'Answer key','اعمال کلید پاسخ':'Apply answer key','لغو تصحیح':'Undo grading',
    'نمره منفی':'Negative marking','بدون نمره منفی':'No negative marking',
    'ترتیب تصادفی':'Shuffle order','سؤال‌های مهم':'Important questions','سؤال‌های علامت‌دار':'Flagged questions',
    'سؤال‌های غلط':'Incorrect questions','سؤال‌های نزده':'Unanswered questions',
    'صفحهٔ بعد':'Next page','صفحهٔ قبل':'Previous page','صفحه بعد':'Next page',
    'صفحه قبل':'Previous page','شماره صفحه':'Page number','شماره سؤال':'Question number',
    'بازگشت به فهرست':'Back to list','بازگشت به خانه':'Back home',
    'آمار کلی':'Overall statistics','میانگین روزانه':'Daily average','مجموع زمان':'Total time',
    'مجموع تست‌ها':'Total tests','روزهای مطالعه':'Study days','روزهای فعال':'Active days',
    'تعداد جلسات':'Session count','مدت جلسه':'Session duration','مدت مطالعه':'Study duration',
    'مدت برنامه':'Planned duration','مدت واقعی':'Actual duration','درصد پیشرفت':'Progress percentage',
    'پیشرفت امروز':'Today’s progress','پیشرفت هفتگی':'Weekly progress','پیشرفت ماهانه':'Monthly progress'
  });

  Object.assign(EN,{
    'ارتقا به مدیر آموزشی':'Promote to learning manager',
    'برداشتن نقش مدیر آموزشی':'Remove learning manager role',
    'این حساب به مدیر آموزشی ارتقا پیدا کند؟':'Promote this account to learning manager?',
    'نقش مدیر آموزشی از این حساب برداشته شود؟':'Remove the learning manager role from this account?',
    'نقش مدیر آموزشی فعال شد.':'Learning manager role enabled.',
    'نقش حساب به کاربر عادی تغییر کرد.':'Account role changed to standard user.',
    'تغییر نقش حساب انجام نشد:':'Could not change account role:',
    'Only user or manager roles are allowed':'فقط نقش کاربر عادی یا مدیر آموزشی مجاز است.',
    'Primary administrator roles cannot be changed here':'نقش مدیر اصلی از این بخش قابل تغییر نیست.',
    'Approve the account before changing its role':'پیش از تغییر نقش، حساب را تأیید کن.'
  });

  const entries=Object.entries(EN).sort((a,b)=>b[0].length-a[0].length);
  Object.assign(EN,{
    'تغییر زبان به فارسی':'Switch to Persian','تغییر زبان به انگلیسی':'Switch to English',
    'Only user or manager roles are allowed':'فقط نقش کاربر عادی یا مدیر آموزشی مجاز است.',
    'Primary administrator roles cannot be changed here':'نقش مدیر اصلی از این بخش قابل تغییر نیست.',
    'Approve the account before changing its role':'پیش از تغییر نقش، حساب را تأیید کن.',
    'Invalid JSON body':'بدنهٔ درخواست معتبر نیست.','Manager email is required':'ایمیل مدیر آموزشی لازم است.',
    'This account is not an approved manager. Ask the primary admin to invite it as a manager first.':'این حساب مدیر آموزشی تأییدشده نیست.',
    'Grant not found or not owned by caller':'مجوز پیدا نشد یا متعلق به این حساب نیست.',
    'No active owner consent exists for this data':'برای مشاهدهٔ این داده‌ها رضایت فعالی از صاحب حساب وجود ندارد.',
    'Owner has no cloud data yet':'صاحب حساب هنوز داده‌ای در فضای ابری ندارد.',
    'The requested account operation could not be completed':'عملیات درخواستی مدیریت حساب انجام نشد.',
    'Unknown action':'درخواست مدیریت ناشناخته است.','Method not allowed':'این روش درخواست پشتیبانی نمی‌شود.',
    'Origin is not allowed':'این مبدأ اجازهٔ دسترسی ندارد.'
  });



  // Additional coverage for legacy navigation, account controls and calendar labels.
  Object.assign(EN, {
    'یکشنبه':'Sunday','دوشنبه':'Monday','سه‌شنبه':'Tuesday','چهارشنبه':'Wednesday','پنجشنبه':'Thursday',
    'کلاس هفتگی':'Weekly class','رویداد':'Event',
    'ورود دوباره لازم است':'Sign-in required',
    'نشست ابری دیگر معتبر نیست. اطلاعات آموزشی این دستگاه پاک نشده‌اند؛ برای ادامهٔ همگام‌سازی با همان حساب دوباره وارد شو.':'The cloud session is no longer valid. Your study data on this device has not been deleted. Sign in again with the same account to resume syncing.',
    'نشست منقضی شده است.':'Your session has expired.',
    'تعلیق‌شده':'Suspended','دسترسی تعلیق‌شده':'Access suspended',
    'تأیید دوباره حساب':'Reapprove account','تعلیق دسترسی حساب':'Suspend account access',
    'درخواست عضویت این حساب رد شود؟':'Reject this account request?',
    'دسترسی این حساب قطع شود؟ اطلاعات آزمون و مطالعه حذف نمی‌شوند و بعداً می‌توانی دسترسی را بازگردانی.':'Suspend access for this account? Exam and study data will be kept, and you can restore access later.',
    'دسترسی این حساب دوباره فعال شود؟':'Restore this account’s access?',
    'دسترسی حساب قطع شد؛ اطلاعات آموزشی حفظ شده‌اند.':'Account access suspended. Study data has been preserved.',
    'دسترسی حساب بازگردانده شد.':'Account access restored.',
    'برای همگام‌سازی دوباره وارد شو':'Sign in again to resume syncing',
    'دسترسی حساب تعلیق شده':'Account access is suspended',
    'نمای کلی':'Overview','برنامه‌ریزی':'Planning','جلسه و مرور':'Sessions & review',
    'پیگیری عملکرد':'Performance tracking','ابزارهای پیشرفته':'Advanced tools',
    'ابزارها و بخش‌های بیشتر':'More tools and sections','بیشتر':'More','بخش‌های بیشتر':'More sections',
    'موسیقی تمرکز':'Focus music',
    'موسیقی تمرکز در صورت فعال بودن ماژول رسانه در این بخش نمایش داده می‌شود.':'Focus music will appear here when the media module is enabled.',
    'کتاب‌ها':'Books','دریافت نسخهٔ پشتیبان':'Download backup','بازیابی نسخهٔ پشتیبان':'Restore backup',
    'تنظیمات ظاهری فقط روی همین دستگاه اعمال می‌شوند.':'Appearance settings apply only on this device.',
    'حساب و همگام‌سازی':'Account & sync','وضع همگام‌سازی':'Sync status','وضع حساب و همگام‌سازی':'Account & sync status',
    'بازکردن موسیقی تمرکز':'Open focus music','عنوان فعالیت را وارد کن.':'Enter an activity title.',
    'فونت ·':'Font ·'
  });

  const FA=Object.fromEntries(Object.entries(EN).map(([fa,en])=>[en,fa]));
  Object.assign(FA,{'Study timer goal reached':'زمان هدف مطالعه رسید','seconds to decide':'ثانیه برای تصمیم','Show more ·':'نمایش موارد بیشتر ·'});
  Object.assign(FA,{
    'Only an approved Study OS admin can manage account approvals and device access':'فقط مدیر تأییدشدهٔ Study OS می‌تواند حساب‌ها و دسترسی دستگاه‌ها را مدیریت کند.',
    'An approved manager role is required':'برای این عملیات، نقش مدیر تأییدشده لازم است.',
    'Supabase server credentials are not configured':'اعتبارهای سرور Supabase تنظیم نشده‌اند.',
    'Authentication required':'ورود به حساب لازم است.','Invalid session':'نشست ورود معتبر نیست؛ دوباره وارد شو.',
    'Account permissions could not be verified':'امکان بررسی مجوزهای حساب وجود ندارد.',
    'Account profile has not been created yet':'هنوز برای این حساب پرونده‌ای ساخته نشده است.',
    'A different account id is required':'شناسهٔ یک حساب دیگر لازم است.','Account not found':'حساب پیدا نشد.',
    'Active device not found':'دستگاه فعال پیدا نشد.',
    'The account already has three active devices':'این حساب در حال حاضر سه دستگاه فعال دارد.',
    'Revoked device could not be restored':'دسترسی این دستگاه بازگردانده نشد.',
    'Direct invitations are disabled. Users must request an account and await primary-admin approval.':'دعوت مستقیم غیرفعال است؛ کاربران باید درخواست حساب ثبت کنند و منتظر تأیید مدیر اصلی بمانند.',
    'Manager email is required':'ایمیل مدیر آموزشی لازم است.',
    'This account is not an approved manager. Ask the primary admin to invite it as a manager first.':'این حساب مدیر آموزشی تأییدشده نیست.',
    'Grant not found or not owned by caller':'مجوز پیدا نشد یا متعلق به این حساب نیست.',
    'No active owner consent exists for this data':'برای مشاهدهٔ این داده‌ها رضایت فعالی از صاحب حساب وجود ندارد.',
    'Owner has no cloud data yet':'صاحب حساب هنوز داده‌ای در فضای ابری ندارد.',
    'The requested account operation could not be completed':'عملیات درخواستی مدیریت حساب انجام نشد.',
    'Unknown action':'درخواست مدیریت ناشناخته است.','Method not allowed':'این روش درخواست پشتیبانی نمی‌شود.',
    'Origin is not allowed':'این مبدأ اجازهٔ دسترسی ندارد.'
  });

  const digits={'۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9','٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9'};
  function localize(s){
    let t=String(s??'');
    const trimmed=t.trim();
    const dictionary=currentLanguage==='en'?EN:FA;
    if(dictionary[trimmed])return t.replace(trimmed,dictionary[trimmed]);
    const pairs=Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length);
    if(currentLanguage==='en'){
      for(const [from,to] of pairs){if((from.includes(' ')||from.length>=12)&&t.includes(from))t=t.split(from).join(to);}
      t=t.replace(/[۰-۹٠-٩]/g,d=>digits[d]||d).replace(/٪/g,'%').replace(/٫/g,'.').replace(/،/g,',');
      t=t.replace(/^(\d+) از (\d+) انجام‌شده$/,'$1 of $2 completed')
         .replace(/^از (.+) هدف روزانه$/,'of $1 daily goal')
         .replace(/^(\d+) روز فعال · میانگین (.+)$/,'$1 active days · average $2')
         .replace(/^تعداد (\d+) کار انجام‌شده حذف شوند؟$/,'Delete $1 completed tasks?')
         .replace(/^نمایش (\d+) از (\d+) کار$/,'Showing $1 of $2 tasks')
         .replace(/^نمایش (\d+) (.+) دیگر · (\d+) از (\d+)$/,'Show $1 more · $3 of $4')
         .replace(/(\d+(?:\.\d+)?)\s*ساعت/g,'$1 hr')
         .replace(/(\d+(?:\.\d+)?)\s*دقیقه/g,'$1 min')
         .replace(/(\d+(?:\.\d+)?)\s*ث(?![\u0600-\u06ff])/g,'$1 sec')
         .replace(/(\d+)\s*تست/g,'$1 tests')
         .replace(/(\d+)\s*جلسه/g,'$1 sessions')
         .replace(/(\d+)\s*سؤال/g,'$1 questions')
         .replace(/(\d+)\s*روز/g,'$1 days')
         .replace(/(\d+(?:\.\d+)?\s*(?:hr|min|sec))\s+و\s+(\d+(?:\.\d+)?\s*(?:hr|min|sec))/g,'$1 and $2')
         .replace(/درست:\s*(\d+)/g,'Correct: $1')
         .replace(/غلط:\s*(\d+)/g,'Incorrect: $1')
         .replace(/نزده:\s*(\d+)/g,'Blank: $1')
         .replace(/درصد:\s*(\d+)/g,'Score: $1');
    }else{
      for(const [from,to] of pairs){if((from.includes(' ')||from.length>=14)&&t.includes(from))t=t.split(from).join(to);}
    }
    return t;
  }
  function translate(s){return localize(s);}
  function translateNode(node){
    if(!node||node.nodeType!==Node.TEXT_NODE||!node.nodeValue.trim())return;
    const parent=node.parentElement;
    if(parent?.closest('script,style,textarea,input,code,pre,[data-no-translate],[data-user-content],.user-content,.custom-content,[contenteditable="true"]'))return;
    if(parent?.closest('select')){
      if(parent.tagName!=='OPTION')return;
      const optionText=parent.textContent.trim();
      if(!EN[optionText]&&!FA[optionText])return;
    }
    const live=node.nodeValue,previous=renderedText.get(node);
    if(!originalText.has(node)||(previous!==undefined&&live!==previous))originalText.set(node,live);
    const source=originalText.get(node),next=localize(source);
    if(next!==live){node.nodeValue=next;renderedText.set(node,next);}else renderedText.set(node,live);
  }
  function translateElement(el){
    if(!(el instanceof Element))return;
    let original=originalAttrs.get(el)||{},rendered=renderedAttrs.get(el)||{};
    for(const attr of ['aria-label','title','placeholder','data-tip','aria-description','alt']){
      const live=el.getAttribute(attr);
      if(!Object.prototype.hasOwnProperty.call(rendered,attr)||live!==rendered[attr])original[attr]=live;
      const source=original[attr];
      if(source!==null&&source!==undefined){
        if(attr==='value' && !['BUTTON','INPUT'].includes(el.tagName))continue;
        if(attr==='value' && el.tagName==='INPUT' && !['button','submit','reset'].includes((el.type||'').toLowerCase()))continue;
        const next=localize(source);
        if(next!==live)el.setAttribute(attr,next);
        rendered[attr]=next;
      }else rendered[attr]=live;
    }
    originalAttrs.set(el,original);renderedAttrs.set(el,rendered);
  }
  function setLanguage(language){
    currentLanguage=language==='en'?'en':'fa';
    try{localStorage.setItem(LANG_KEY,currentLanguage)}catch(e){}
    document.documentElement.lang=currentLanguage;
    document.documentElement.dir=currentLanguage==='fa'?'rtl':'ltr';
    if(document.title)document.title=currentLanguage==='fa'?'Study OS — محیط مطالعه':'Study OS — Spatial Edition';
    const navLabel=$('sTabs');if(navLabel)navLabel.setAttribute('data-nav-label',currentLanguage==='fa'?'فضای مطالعه':'Study Space');
    scan(document.body);
    if(typeof updateLanguageButtons==='function')updateLanguageButtons();
    if(typeof renderFontPanel==='function')renderFontPanel();
    document.dispatchEvent(new CustomEvent('studyos:language-changed',{detail:{language:currentLanguage}}));
  }
  function scan(root){
    if(!root)return;
    if(root.nodeType===Node.TEXT_NODE){translateNode(root);return;}
    if(root.nodeType===Node.ELEMENT_NODE){translateElement(root);root.querySelectorAll?.('*').forEach(translateElement);}
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let n;while((n=walker.nextNode()))translateNode(n);
  }
  document.documentElement.lang=currentLanguage;document.documentElement.dir=currentLanguage==='fa'?'rtl':'ltr';
  if(document.title)document.title=currentLanguage==='fa'?'Study OS — محیط مطالعه':'Study OS — Spatial Edition';
    const navLabel=$('sTabs');if(navLabel)navLabel.setAttribute('data-nav-label',currentLanguage==='fa'?'فضای مطالعه':'Study Space');
  scan(document.body);
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='characterData')translateNode(record.target);
      else if(record.type==='attributes')translateElement(record.target);
      record.addedNodes?.forEach(n=>scan(n));
    }
  });
  if(document.body)observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','placeholder','data-tip','aria-description','alt','value']});

  // A language switch is present in both workspaces, and controls one global locale.
  const languageButton=$('osLanguageToggleV98')||null;
  const fontTrigger=$('osFontToggle');
  let studyLanguageButton=languageButton;
  if(fontTrigger&&!studyLanguageButton){
    studyLanguageButton=document.createElement('button');
    studyLanguageButton.type='button';studyLanguageButton.id='osLanguageToggleV98';
    studyLanguageButton.className=fontTrigger.className;
    fontTrigger.parentElement.insertBefore(studyLanguageButton,fontTrigger);
  }
  const answerActionsForLanguage=document.querySelector('.answer-app-actions-v63');
  let answerLanguageButton=$('answerLanguageToggleV98');
  if(answerActionsForLanguage&&!answerLanguageButton){
    answerLanguageButton=document.createElement('button');
    answerLanguageButton.type='button';answerLanguageButton.id='answerLanguageToggleV98';
    answerLanguageButton.className='secondary answer-language-toggle-v99';
    const theme=$('themeToggle');answerActionsForLanguage.insertBefore(answerLanguageButton,theme||null);
  }
  function updateLanguageButtons(){
    [studyLanguageButton,answerLanguageButton].filter(Boolean).forEach(function(button){
      button.textContent=currentLanguage==='fa'?'EN':'فا';
      button.title=currentLanguage==='fa'?'Switch to English':'تغییر زبان به فارسی';
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',currentLanguage==='en'?'true':'false');
    });
  }
  [studyLanguageButton,answerLanguageButton].filter(Boolean).forEach(function(button){
    button.addEventListener('click',function(){setLanguage(currentLanguage==='fa'?'en':'fa');});
  });
  updateLanguageButtons();

  // Typography is shared visually across both workspaces, but saved per device.
  const fontButton=$('osFontToggle');
  const answerActionsForFont=document.querySelector('.answer-app-actions-v63');
  let answerFontButton=$('answerFontToggleV99');
  if(answerActionsForFont&&!answerFontButton){
    answerFontButton=document.createElement('button');
    answerFontButton.type='button';answerFontButton.id='answerFontToggleV99';
    answerFontButton.className='secondary answer-font-toggle-v99';answerFontButton.textContent='Aa';
    answerFontButton.title='Typography';answerFontButton.setAttribute('aria-label','Typography');
    const theme=$('themeToggle');answerActionsForFont.insertBefore(answerFontButton,theme||null);
  }
  const fontControls=[fontButton,answerFontButton].filter(Boolean);
  let fontPanel=$('osFontPanelV97');
  let activeFontControl=fontControls[0]||null;
  const saved=(()=>{try{return localStorage.getItem(FONT_KEY)||'Manrope'}catch(e){return 'Manrope'}})();
  const FONT_WEIGHT_AXES={
    'DM Sans':'400;500;600;700;800','Readex Pro':'400;500;600;700','Cairo':'400;500;600;700;800',
    'Amiri':'400;700','Inter':'400;500;600;700;800','Manrope':'400;500;600;700;800',
    'Outfit':'400;500;600;700;800','Plus Jakarta Sans':'400;500;600;700;800','Space Grotesk':'400;500;600;700',
    'Vazirmatn':'400;500;600;700;800','Estedad':'400;500;600;700;800',
    'Noto Sans Arabic':'400;500;600;700;800','Noto Naskh Arabic':'400;500;600;700','IBM Plex Sans Arabic':'400;500;600;700'
  };
  const INTER_FALLBACK_FONTS=new Set(['Vazirmatn','Readex Pro','Cairo','Estedad','Noto Sans Arabic','Noto Naskh Arabic','IBM Plex Sans Arabic']);
  function loadFont(name){
    const chosen=FONTS[name]?name:'Manrope';
    const requestedFonts=new Set(['Vazirmatn',chosen]);
    if(INTER_FALLBACK_FONTS.has(chosen))requestedFonts.add('Inter');
    const familyParams=[...requestedFonts].map(function(font){
      const family=encodeURIComponent(font).replace(/%20/g,'+');
      return 'family='+family+':wght@'+FONT_WEIGHT_AXES[font];
    });
    const fontHref='https://fonts.googleapis.com/css2?'+familyParams.join('&')+'&display=swap';
    let fontLink=$('studyOsFontCatalogV97');
    if(!fontLink){
      fontLink=document.createElement('link');fontLink.id='studyOsFontCatalogV97';fontLink.rel='stylesheet';
      document.head.appendChild(fontLink);
    }
    if(fontLink.getAttribute('href')!==fontHref)fontLink.href=fontHref;
    document.documentElement.style.setProperty('--study-font',FONTS[chosen].family);
    document.body.style.setProperty('--study-font',FONTS[chosen].family);
    $('studyOS')?.style.setProperty('--study-font',FONTS[chosen].family);
    document.documentElement.dataset.studyFont=chosen;
    try{localStorage.setItem(FONT_KEY,chosen)}catch(e){}
    fontControls.forEach(button=>{button.title=(currentLanguage==='fa'?'فونت · ':'Font · ')+chosen;button.setAttribute('aria-label',button.title);});
    const select=$('osFontChoiceV97');if(select&&select.value!==chosen)select.value=chosen;
    renderFontPreview();
  }
  function renderFontPreview(){
    const preview=$('osFontPreviewV97');if(!preview)return;
    const selected=FONTS[$('osFontChoiceV97')?.value]||FONTS[saved]||FONTS.Manrope;
    preview.style.fontFamily=selected.family;
    preview.innerHTML='<div lang="fa" dir="rtl">محیط مطالعه؛ آرام، روشن و متمرکز</div><div lang="en" dir="ltr">A calmer, clearer way to focus.</div>';
  }
  function renderFontPanel(){
    if(!fontPanel)return;
    const current=(FONTS[$('osFontChoiceV97')?.value]?$('osFontChoiceV97').value:(FONTS[saved]?saved:'Manrope'));
    const fa=currentLanguage==='fa';
    fontPanel.dir=fa?'rtl':'ltr';
    fontPanel.innerHTML=
      '<div class="font-panel-head"><span>'+(fa?'فونت و نوشتار':'Typography')+'</span><span aria-hidden="true">Aa</span></div>'+
      '<label for="osFontChoiceV97">'+(fa?'انتخاب خانوادهٔ قلم':'Choose a font family')+
      '<select id="osFontChoiceV97">'+
      '<optgroup label="'+(fa?'فونت‌های فارسی':'Persian fonts')+'">'+FONT_GROUPS.fa.map(function(name){return '<option value="'+name+'"'+(name===current?' selected':'')+'>'+name+'</option>';}).join('')+'</optgroup>'+
      '<optgroup label="'+(fa?'فونت‌های لاتین':'Latin fonts')+'">'+FONT_GROUPS.en.map(function(name){return '<option value="'+name+'"'+(name===current?' selected':'')+'>'+name+'</option>';}).join('')+'</optgroup>'+
      '</select></label>'+
      '<div class="font-preview" id="osFontPreviewV97"></div>'+
      '<div class="font-panel-footer"><span class="font-panel-note">'+(fa?'انتخاب فونت فقط روی همین دستگاه ذخیره می‌شود.':'Your font choice is saved on this device only.')+'</span>'+
      '<button type="button" id="osFontResetV97">'+(fa?'بازگشت به پیش‌فرض':'Reset to default')+'</button></div>';
    $('osFontChoiceV97').addEventListener('change',function(event){loadFont(event.target.value);});
    $('osFontResetV97').addEventListener('click',function(){loadFont('Manrope');});
    renderFontPreview();
  }
  function positionFontPanel(){
    if((!fontButton&&!answerFontButton)||!fontPanel)return;
    const trigger=activeFontControl||fontButton||answerFontButton;
    if(!trigger)return;
    const r=trigger.getBoundingClientRect(),w=Math.min(330,innerWidth-24);
    let left=Math.max(12,Math.min(innerWidth-w-12,r.right-w));
    let top=r.bottom+10;
    if(top+fontPanel.offsetHeight>innerHeight-12)top=Math.max(12,r.top-fontPanel.offsetHeight-10);
    fontPanel.style.left=left+'px';fontPanel.style.top=top+'px';
  }
  function setFontPanel(open,trigger){
    if(!fontPanel)return;
    if(trigger)activeFontControl=trigger;
    fontPanel.hidden=!open;
    fontControls.forEach(button=>button.setAttribute('aria-expanded',String(!!open)));
    if(open){positionFontPanel();fontPanel.querySelector('select')?.focus();}
  }
  function createFontPanel(){
    if(fontPanel||!fontControls.length)return;
    fontPanel=document.createElement('section');fontPanel.id='osFontPanelV97';fontPanel.hidden=true;
    fontPanel.setAttribute('aria-label','Typography settings');
    document.body.appendChild(fontPanel);
    renderFontPanel();
    fontControls.forEach(button=>button.addEventListener('click',function(event){
      event.stopPropagation();setFontPanel(fontPanel.hidden,button);
    }));
    document.addEventListener('pointerdown',function(event){
      if(fontPanel.hidden)return;
      if(!fontPanel.contains(event.target)&&!fontControls.some(button=>button.contains(event.target)))setFontPanel(false);
    },true);
    document.addEventListener('keydown',function(event){
      if(event.key==='Escape'&&!fontPanel.hidden){setFontPanel(false);activeFontControl?.focus();}
    });
    window.addEventListener('resize',function(){if(!fontPanel.hidden)positionFontPanel();});
    window.addEventListener('scroll',function(){if(!fontPanel.hidden)positionFontPanel();},true);
  }
  createFontPanel();loadFont(saved);
  if(fontButton){fontButton.textContent='Aa';fontButton.setAttribute('aria-expanded','false');}
  if(answerFontButton)answerFontButton.setAttribute('aria-expanded','false');
  const nativeAlert=window.alert.bind(window);
  const nativeConfirm=window.confirm.bind(window);
  window.alert=function(message){return nativeAlert(localize(message));};
  window.confirm=function(message){return nativeConfirm(localize(message));};
  const nativePrompt=window.prompt.bind(window);
  window.prompt=function(message,defaultValue){return nativePrompt(localize(message),defaultValue);};
  window.StudyOSSetFontFamilyV97=loadFont;
  window.StudyOSSetLanguageV98=setLanguage;

  // Native notifications must follow the selected UI language too.
  if(typeof window.Notification==='function'){
    const NativeNotification=window.Notification;
    function StudyOSLocalizedNotification(title,options){
      const localized=options?Object.assign({},options,{body:localize(options.body||'')}):options;
      return new NativeNotification(localize(title),localized);
    }
    Object.setPrototypeOf(StudyOSLocalizedNotification,NativeNotification);
    StudyOSLocalizedNotification.prototype=NativeNotification.prototype;
    window.Notification=StudyOSLocalizedNotification;
  }

  window.StudyOSTranslateTextV99=localize;
})();
