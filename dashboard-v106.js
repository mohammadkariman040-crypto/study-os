/* Study OS v106 — Neon workspace dashboard. Extends the v105 core without replacing its data model. */
(() => {
  "use strict";
  if (window.__studyOSDashboardV106) return;
  window.__studyOSDashboardV106 = true;
  const $ = (id, root) => (root || document).getElementById(id);
  const one = (selector, root) => (root || document).querySelector(selector);
  const all = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const API = window.StudyOSV93;
  const STUDY_KEY = "pasokhBargStudyOS_v2";
  const EXAM_KEY = "pasokhBargDigitalV2";
  const LANG_KEY = "studyOSLanguageV98";
  const NOTE_KEY = "studyOSQuickNoteV106";
  let route = "home", scheduled = false, clockTimer = 0, statsTimer = 0;

  const fa = () => (document.documentElement.lang || "fa").toLowerCase().startsWith("fa");
  const tr = (persian, english) => fa() ? persian : english;
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const study = () => API && API.data ? API.data : {};
  const exam = () => API && typeof API.getExamDB === "function" ? API.getExamDB() : {};
  const today = () => API && typeof API.today === "function" ? API.today() : new Date().toISOString().slice(0,10);
  const selectedTab = () => one("#sTabs [data-tab].activeTab")?.dataset.tab || "dash";
  const nav = [
    {id:"home",tab:"dash",icon:"⌂",fa:"خانه",en:"Home",group:"main"},
    {id:"library",icon:"▤",fa:"کتابخانه",en:"Library",group:"main"},
    {id:"test",icon:"▣",fa:"مرکز آزمون",en:"Test Center",group:"main"},
    {id:"planner",tab:"planner",icon:"▦",fa:"برنامه‌ریزی",en:"Planner",group:"study"},
    {id:"calendar",tab:"calendar",icon:"▣",fa:"تقویم",en:"Calendar",group:"study"},
    {id:"tasks",tab:"tasks",icon:"☷",fa:"کارها",en:"Tasks",group:"study"},
    {id:"stopwatch",tab:"stopwatch",icon:"◷",fa:"زمان‌سنج",en:"Timer",group:"study"},
    {id:"review",tab:"review",icon:"✦",fa:"مرور",en:"Review",group:"study"},
    {id:"manual",tab:"manual",icon:"＋",fa:"ثبت آزمون",en:"Register Test",group:"tools"},
    {id:"assistant",tab:"assistant",icon:"✧",fa:"هوش مصنوعی",en:"AI Assistant",group:"tools"},
    {id:"music",icon:"♫",fa:"موسیقی",en:"Music",group:"tools"},
    {id:"cloud",icon:"☁",fa:"فضای ابری",en:"Cloud",group:"tools"},
    {id:"reports",tab:"reports",icon:"▥",fa:"گزارش‌ها",en:"Reports",group:"tools"},
    {id:"admin",tab:"admin",icon:"⬡",fa:"مدیریت",en:"Admin",group:"tools"}
  ];
  const quoteSet = [
    ["آینده از آنِ کسانی است که به زیبایی رؤیاهایشان ایمان دارند.","The future belongs to those who believe in the beauty of their dreams.","Eleanor Roosevelt"],
    ["آرام و پیوسته پیش برو؛ مسیر از قدم‌های کوچک ساخته می‌شود.","Move steadily. Every meaningful path is built one small step at a time.","Study OS"],
    ["کنجکاوی را زنده نگه دار؛ دانستن از پرسیدن آغاز می‌شود.","Keep curiosity alive. Understanding begins with a good question.","Study OS"],
    ["هر روز فرصتی تازه برای ساختن چیزی ارزشمند است.","Every day is another chance to build something worthwhile.","Study OS"],
    ["به مسیرت وفادار بمان، حتی وقتی پیشرفت آرام به نظر می‌رسد.","Stay with the process, even when progress feels quiet.","Study OS"],
    ["تمرکز یعنی انتخاب چیزی که اکنون اهمیت دارد.","Focus is choosing what matters now.","Study OS"],
    ["یادگیری مسابقه نیست؛ ساختن توانایی است.","Learning is not a race. It is the craft of building capability.","Study OS"]
  ];
  const fmtTime = value => {
    const n = Math.max(0, Math.floor(Number(value) || 0)), h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60);
    return h ? (fa() ? h+" ساعت "+String(m).padStart(2,"0")+" دقیقه" : h+"h "+String(m).padStart(2,"0")+"m") : (fa() ? m+" دقیقه" : m+" min");
  };
  const dateLabel = value => {
    const d = value ? new Date(value+"T12:00:00") : new Date();
    return new Intl.DateTimeFormat(fa() ? "fa-IR-u-ca-persian" : "en-US", {weekday:"long",year:"numeric",month:"short",day:"numeric"}).format(d);
  };
  const getStats = () => {
    const d = study(), key = today(), sessions = Array.isArray(d.sessions) ? d.sessions : [];
    const todaySessions = sessions.filter(x => x && x.date === key);
    const active = d.settings && d.settings.stopwatch;
    let live = 0;
    if (active) {
      live = Number(active.accumulatedSeconds) || 0;
      if (active.running && active.startedAt) live += Math.max(0, Math.floor((Date.now() - Number(active.startedAt)) / 1000));
    }
    const seconds = todaySessions.reduce((sum,x)=>sum+(Number(x.duration)||0),0) + live;
    const plans = Array.isArray(d.plans && d.plans[key]) ? d.plans[key] : [];
    const tasks = Array.isArray(d.tasks && d.tasks[key]) ? d.tasks[key] : [];
    let tested = 0;
    try {
      const rows = API && Array.isArray(API.testRows) ? API.testRows : [];
      const row = rows.find(x=>x.date===key);
      tested = Number(row && row.count) || 0;
    } catch (_) {}
    const target = Math.max(900, Number(d.settings && d.settings.selectedGoal) || 3600);
    const bookDb = exam(), books = Array.isArray(bookDb.books) ? bookDb.books : [];
    return {
      seconds, tested, plans, tasks, target, progress:Math.min(100,Math.round(seconds/target*100)),
      books:books.length,
      chapters:books.reduce((sum,b)=>sum+(Array.isArray(b.chapters)?b.chapters.length:0),0),
      exams:books.reduce((sum,b)=>sum+(Array.isArray(b.chapters)?b.chapters.reduce((n,c)=>n+(Array.isArray(c.exams)?c.exams.length:0),0):0),0)
    };
  };
  const setActive = id => all("#v106Rail [data-v106-route]").forEach(b=>b.classList.toggle("active",b.dataset.v106Route===id));
  const setPageTheme = id => {
    const root = $("studyOS");
    if (root) root.dataset.v106Section = id || "home";
    document.body.dataset.v106Route = id || "home";
  };
  const hideWorkspace = () => $("sClose") && $("sClose").click();

  function go(id) {
    setActive(id); setPageTheme(id);
    if (id === "home") { route="home"; API?.setTab("dash"); queue(); return; }
    if (id === "library") { route="library"; renderLibrary(); return; }
    if (id === "test") { route="test"; hideWorkspace(); return; }
    if (id === "cloud") { route="cloud"; $("sosCloudPill")?.click(); return; }
    if (id === "music") { route="music"; $("v93MusicNavButton")?.click(); return; }
    if (id === "reports" || id === "planner" || id === "tasks" || id === "stopwatch" || id === "review" || id === "calendar" || id === "manual" || id === "assistant" || id === "admin") {
      route="native";
      API?.setTab(id);
      setPageTheme(id);
    }
  }

  function buildRail() {
    if ($("v106Rail")) return;
    const rail = document.createElement("aside");
    rail.id = "v106Rail";
    rail.className = "v106-rail";
    rail.setAttribute("aria-label",tr("ناوبری اصلی Study OS","Study OS primary navigation"));
    const groupLabels = {main:tr("فضای کار","WORKSPACE"),study:tr("مطالعه و برنامه","STUDY"),tools:tr("ابزارها","TOOLS")};
    const groups = ["main","study","tools"].map(group => {
      return '<section class="v106-nav-group"><small>'+groupLabels[group]+'</small>'+nav.filter(x=>x.group===group).map(x=>{
        return '<button type="button" data-v106-route="'+x.id+'" class="'+(x.id==="home"?"active":"")+'" title="'+(fa()?x.fa:x.en)+'"><i>'+x.icon+'</i><span>'+ (fa()?x.fa:x.en) +'</span></button>';
      }).join("")+'</section>';
    }).join("");
    rail.innerHTML = '<div class="v106-rail-brand"><img src="study-os-mark.svg" alt="" width="42" height="42"><span><b>Study OS</b><small>LEARN · PLAN · ACHIEVE</small></span></div><div class="v106-rail-scroll">'+groups+'</div><div class="v106-rail-foot"><span class="v106-online-dot"></span><span>'+tr("فضای کار آماده است","Workspace ready")+'</span></div>';
    document.body.appendChild(rail);
    rail.addEventListener("click",event=>{
      const button=event.target.closest("[data-v106-route]");
      if(button)go(button.dataset.v106Route);
    });
  }

  function buildTopbar() {
    const top=one("#studyOS .os-topbar"), brand=one("#studyOS .os-brand"), actions=one("#studyOS .os-top-actions");
    if(!top||!brand||!actions||$("v106Search"))return;
    const search=document.createElement("div");
    search.id="v106Search"; search.className="v106-search";
    search.innerHTML='<span aria-hidden="true">⌕</span><input id="v106SearchInput" type="search" autocomplete="off" placeholder="'+tr("جست‌وجو در همه‌جا…","Search anywhere…")+'" aria-label="'+tr("جست‌وجو","Search")+'"><kbd>↵</kbd>';
    brand.insertAdjacentElement("afterend",search);
    const notice=document.createElement("button");
    notice.type="button"; notice.id="v106Notifications"; notice.className="os-icon-btn v106-top-action";
    notice.textContent="♧"; notice.title=tr("نمای کلی امروز","Today at a glance"); notice.setAttribute("aria-label",notice.title);
    const profile=document.createElement("button");
    profile.type="button"; profile.id="v106Profile"; profile.className="os-icon-btn v106-profile";
    profile.innerHTML='<img src="study-os-mark.svg" alt="" width="25" height="25">';
    profile.title=tr("تنظیمات و پشتیبان","Settings and backup"); profile.setAttribute("aria-label",profile.title);
    const close=$("sClose");
    actions.insertBefore(notice,close||null);
    actions.insertBefore(profile,close||null);
    notice.addEventListener("click",openNotifications);
    profile.addEventListener("click",openProfile);
    $("v106SearchInput").addEventListener("keydown",event=>{
      if(event.key==="Enter"){event.preventDefault();searchRoute(event.currentTarget.value);}
    });
  }

  function searchRoute(raw) {
    const q=String(raw||"").trim().toLowerCase(); if(!q)return;
    const entries=[
      ["test",["test","آزمون","پاسخ‌برگ","تست‌زنی","کنکور"]],
      ["library",["library","book","کتابخانه","کتاب","منبع","فصل"]],
      ["planner",["planner","plan","برنامه","برنامه‌ریزی"]],
      ["tasks",["task","کار","چک‌لیست"]],
      ["stopwatch",["timer","stopwatch","زمان‌سنج","تایمر"]],
      ["calendar",["calendar","تقویم"]],
      ["review",["review","مرور","اشتباه"]],
      ["manual",["register","ثبت آزمون","آزمون بیرونی"]],
      ["assistant",["assistant","ai","هوش مصنوعی","دستیار"]],
      ["music",["music","موسیقی"]],
      ["cloud",["cloud","فضای ابری","همگام‌سازی"]],
      ["reports",["report","گزارش"]],
      ["admin",["admin","مدیریت"]]
    ];
    const hit=entries.find(x=>x[1].some(term=>q.includes(term)));
    go(hit?hit[0]:"library");
  }

  function mountDashboard() {
    const panel=$("sPanel");
    if(!panel||!document.body.classList.contains("study-os-active-v63")||route!=="home"||selectedTab()!=="dash")return;
    if(one(".v106-dashboard",panel))return;
    const s=getStats(),hour=new Date().getHours();
    const greeting=hour<12?tr("صبح بخیر","Good morning"):hour<17?tr("روز بخیر","Good afternoon"):tr("عصر بخیر","Good evening");
    const quote=quoteSet[(new Date().getDate()+new Date().getMonth())%quoteSet.length];
    const plan=s.plans.slice().sort((a,b)=>String(a.start||"23:59").localeCompare(String(b.start||"23:59"))).slice(0,4);
    const tasks=s.tasks.slice(0,4);
    const planRows=plan.length?plan.map(p=>'<div class="v106-item-row"><span class="v106-item-state '+(p.done?"done":"")+'">'+(p.done?"✓":"○")+'</span><span class="v106-item-copy"><b>'+esc(p.title||tr("فعالیت مطالعه","Study session"))+'</b><small>'+esc(p.timeFlexible?tr("بدون ساعت","Flexible"):p.start||"")+' · '+esc(p.subject||tr("عمومی","General"))+'</small></span><strong>'+esc(p.minutes||0)+' '+tr("دقیقه","min")+'</strong></div>').join(""):'<div class="v106-empty">'+tr("برای امروز هنوز برنامه‌ای ثبت نشده است.","No plan has been added for today yet.")+'</div>';
    const taskRows=tasks.length?tasks.map(x=>'<div class="v106-item-row"><span class="v106-item-state '+(x.done?"done":"")+'">'+(x.done?"✓":"○")+'</span><span class="v106-item-copy"><b>'+esc(x.title||tr("کار جدید","New task"))+'</b><small>'+esc(x.subject||tr("عمومی","General"))+'</small></span><strong>'+(x.done?tr("تمام شد","Done"):tr("در انتظار","Pending"))+'</strong></div>').join(""):'<div class="v106-empty">'+tr("فهرست کارهای امروز خالی است.","Your task list is clear.")+'</div>';
    const cards=[
      ["test","assets-v106/tile-test-center.svg",tr("مرکز آزمون","Test Center"),tr("پاسخ‌برگ و آزمون‌ها","Answer sheet & exams"),"blue"],
      ["library","assets-v106/tile-library.svg",tr("کتابخانه","Library"),tr("منابع و فصل‌های تو","Your books & chapters"),"violet"],
      ["stopwatch","assets-v106/tile-timer.svg",tr("زمان‌سنج","Timer"),tr("تمرکز و زمان مطالعه","Focus & study time"),"cyan"],
      ["planner","assets-v106/tile-planner.svg",tr("برنامه‌ریزی","Planner"),tr("نقشه‌ی روز و هفته","Plan your day & week"),"amber"],
      ["calendar","assets-v106/tile-calendar.svg",tr("تقویم","Calendar"),tr("تقویم شمسی و رویدادها","Persian dates & events"),"mint"],
      ["tasks","assets-v106/tile-tasks.svg",tr("کارها","Tasks"),tr("پیگیری و انجام کارها","Track what matters"),"indigo"]
    ];
    const statLabels=[
      [fmtTime(s.seconds),tr("زمان مطالعه امروز","Study time today"),"◷","cyan"],
      [String(s.tested),tr("تست‌های امروز","Tests today"),"✓","green"],
      [String(s.plans.length),tr("فعالیت‌های برنامه","Planned sessions"),"▦","amber"],
      [String(s.tasks.filter(x=>x.done).length)+" / "+String(s.tasks.length),tr("کارهای انجام‌شده","Tasks done"),"☷","purple"]
    ];
    panel.innerHTML=
      '<section class="v106-dashboard" aria-label="Study OS dashboard">'+
        '<section class="v106-hero">'+
          '<div class="v106-hero-art"></div><div class="v106-hero-shade"></div>'+
          '<div class="v106-hero-copy"><span class="v106-kicker">'+tr("هر روز، یک قدم به آینده‌ی دلخواهت نزدیک‌تر","A NEW DAY. ONE STEP CLOSER TO YOUR FUTURE")+'</span>'+
            '<h1>'+greeting+' <i>✦</i></h1><p>'+tr("هر روز، فرصتی تازه برای ساختن آینده‌ای است که می‌خواهی.","A new day, a new step towards the future you imagine.")+'</p>'+
            '<blockquote><b>“</b><span>'+quote[fa()?0:1]+'</span><small>— '+quote[2]+'</small></blockquote>'+
            '<div class="v106-hero-actions"><span class="v106-date-chip">'+esc(dateLabel(today()))+'</span><button type="button" data-v106-route="test" class="v106-start-button">'+tr("شروع آزمون","Start a test")+' ↗</button></div>'+
          '</div>'+
          '<div class="v106-hero-emblem"><img src="study-os-mark.svg" alt="Study OS" width="100" height="100"></div>'+
          '<div class="v106-clock"><small>'+tr("زمان محلی","LOCAL TIME")+'</small><b id="v106Clock">--:--</b><span id="v106Date">'+esc(dateLabel(today()))+'</span><i>'+tr("تقویم شمسی و میلادی","Persian & Gregorian")+'</i></div>'+
        '</section>'+
        '<section class="v106-modules">'+cards.map(c=>'<button type="button" data-v106-route="'+c[0]+'" class="v106-module '+c[4]+'"><span class="v106-module-art"><img src="'+c[1]+'" alt="" loading="eager"></span><span class="v106-module-info"><b>'+c[2]+'</b><small>'+c[3]+'</small></span><span class="v106-module-arrow">↗</span></button>').join("")+'</section>'+
        '<section class="v106-dashboard-lower">'+
          '<article class="v106-panel v106-progress"><header><span class="v106-panel-icon">▥</span><div><h2>'+tr("پیشرفت تو","Your progress")+'</h2><small>'+tr("هدف روزانه","DAILY TARGET")+'</small></div></header>'+
            '<div class="v106-progress-content"><div class="v106-ring" style="--v106-progress:'+s.progress+'%"><div><b>'+s.progress+'%</b><small>'+tr("از هدف","of goal")+'</small></div></div><div class="v106-stat-list">'+statLabels.map(x=>'<div><i class="'+x[3]+'">'+x[2]+'</i><span>'+x[1]+'</span><b>'+esc(x[0])+'</b></div>').join("")+'</div></div>'+
            '<footer><span>'+tr("هدف","Goal")+': '+fmtTime(s.target)+'</span><span>'+fmtTime(s.seconds)+' / '+fmtTime(s.target)+'</span></footer>'+
          '</article>'+
          '<article class="v106-panel v106-today"><header><span class="v106-panel-icon">▦</span><div><h2>'+tr("برنامه امروز","Today’s plan")+'</h2><small>'+s.plans.length+' '+tr("فعالیت برنامه‌ریزی‌شده","planned activities")+'</small></div><button type="button" data-v106-route="planner">'+tr("مشاهده همه","View all")+' ↗</button></header>'+
            '<div class="v106-today-grid"><div class="v106-plan-list">'+planRows+'</div><div class="v106-plant"><img src="assets-v106/plan-plant.svg" alt=""><b>'+tr("رشد پیوسته","Steady growth")+'</b><small>'+tr("قدم‌های کوچک، پیشرفت‌های بزرگ می‌سازند.","Small steps make meaningful progress.")+'</small></div></div>'+
            '<footer><span>'+tr("کارهای امروز","Today’s tasks")+'</span><b>'+s.tasks.filter(x=>x.done).length+' / '+s.tasks.length+'</b><button type="button" data-v106-route="tasks">'+tr("باز کردن فهرست","Open checklist")+' ↗</button></footer>'+
            '<div class="v106-task-list">'+taskRows+'</div>'+
          '</article>'+
          '<article class="v106-panel v106-inspiration"><header><span class="v106-panel-icon">☼</span><h2>'+tr("انگیزه امروز","Daily inspiration")+'</h2></header><div class="v106-inspiration-art"><img src="assets-v106/daily-motivation.svg" alt=""><div>'+tr("قدم‌های کوچک، تغییرهای بزرگ می‌سازند.","Small steps make big changes.")+'</div></div><footer><span>'+tr("ادامه بده؛ مسیر در حال ساخته‌شدن است.","Keep going. Your path is taking shape.")+'</span></footer></article>'+
        '</section>'+
        '<footer class="v106-quick-access"><b>'+tr("دسترسی سریع","Quick access")+'</b><button type="button" data-v106-quick="notes">▤ '+tr("یادداشت‌ها","Notes")+'</button><button type="button" data-v106-quick="calculator">▦ '+tr("ماشین‌حساب","Calculator")+'</button><button type="button" data-v106-quick="focus">✧ '+tr("حالت تمرکز","Focus mode")+'</button><button type="button" data-v106-quick="fullscreen">⛶ '+tr("تمام‌صفحه","Fullscreen")+'</button><span><i></i>'+tr("فضای کار آماده است","Workspace ready")+'</span></footer>'+
      '</section>';
    bindDashboard();
    updateClock();
  }

  function updateClock() {
    const clock=$("v106Clock"), day=$("v106Date"); if(!clock||!day)return;
    const now=new Date();
    clock.textContent=new Intl.DateTimeFormat(fa()?"fa-IR":"en-GB",{hour:"2-digit",minute:"2-digit",hour12:false}).format(now);
    day.textContent=dateLabel(today());
  }
  function bindDashboard() {
    all("[data-v106-route]",$("sPanel")).forEach(button=>button.addEventListener("click",()=>go(button.dataset.v106Route)));
    all("[data-v106-quick]",$("sPanel")).forEach(button=>button.addEventListener("click",()=>quickAction(button.dataset.v106Quick)));
  }

  function renderLibrary() {
    const panel=$("sPanel"); if(!panel)return;
    const db=exam(), books=Array.isArray(db.books)?db.books:[], subjects=Array.isArray(db.subjects)?db.subjects:[];
    const subjectName=id=>subjects.find(x=>String(x.id)===String(id))?.name||tr("عمومی","General");
    const bookCards=books.map(book=>{
      const chapters=Array.isArray(book.chapters)?book.chapters:[];
      return '<article class="v106-book"><div class="v106-book-icon">▤</div><div class="v106-book-head"><b>'+esc(book.name||tr("منبع بدون نام","Untitled resource"))+'</b><small>'+esc(subjectName(book.subject))+' · '+chapters.length+' '+tr("فصل","chapters")+'</small></div><details><summary>'+tr("نمایش فصل‌ها","Show chapters")+'</summary><div>'+chapters.map(ch=>'<p><span>'+esc(ch.name||tr("فصل","Chapter"))+'</span><small>'+(Array.isArray(ch.exams)?ch.exams.length:0)+' '+tr("آزمون","tests")+'</small></p>').join("")+'</div></details></article>';
    }).join("");
    route="library"; setActive("library"); setPageTheme("library");
    panel.innerHTML='<section class="v106-library"><header><div><small>'+tr("فضای مطالعه","STUDY SPACE")+'</small><h1>'+tr("کتابخانه‌ی تو","Your library")+'</h1><p>'+tr("منابع، فصل‌ها و آزمون‌ها؛ در یک فضای آرام و منظم.","Your books, chapters and tests in one calm, organized space.")+'</p></div><img src="study-os-mark.svg" alt="" width="70" height="70"></header><div class="v106-library-metrics"><div><b>'+books.length+'</b><small>'+tr("منبع","Books")+'</small></div><div><b>'+books.reduce((n,b)=>n+(b.chapters||[]).length,0)+'</b><small>'+tr("فصل","Chapters")+'</small></div><div><b>'+books.reduce((n,b)=>n+(b.chapters||[]).reduce((m,c)=>m+(c.exams||[]).length,0),0)+'</b><small>'+tr("آزمون","Tests")+'</small></div></div><div class="v106-library-toolbar"><input id="v106LibrarySearch" type="search" placeholder="'+tr("جست‌وجوی منبع یا فصل…","Search books or chapters…")+'"><button type="button" class="v106-primary" data-v106-route="test">'+tr("ورود به مرکز آزمون","Open Test Center")+' ↗</button><button type="button" class="v106-secondary" data-v106-route="manual">'+tr("ثبت آزمون بیرونی","Register external test")+' +</button></div><div class="v106-books-grid" id="v106BooksGrid">'+(bookCards||'<div class="v106-library-empty"><img src="study-os-mark.svg" alt="" width="74"><b>'+tr("کتابخانه هنوز خالی است.","Your library is waiting for its first book.")+'</b><p>'+tr("برای افزودن منابع، از مرکز آزمون یک درس، منبع و فصل بساز.","Create a subject, book and chapter in the Test Center to get started.")+'</p></div>')+'</div></section>';
    all("[data-v106-route]",panel).forEach(button=>button.addEventListener("click",()=>go(button.dataset.v106Route)));
    $("v106LibrarySearch")?.addEventListener("input",event=>{
      const q=event.target.value.trim().toLowerCase();
      all(".v106-book",$("v106BooksGrid")).forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(q));
    });
  }

  function quickAction(action) {
    if(action==="focus") { $("studyOS")?.classList.toggle("v106-focus-mode"); toast(tr("حالت تمرکز تغییر کرد.","Focus mode toggled.")); }
    if(action==="fullscreen") {
      if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(()=>{});
      else document.exitFullscreen?.();
    }
    if(action==="notes") openNotes();
    if(action==="calculator") openCalculator();
  }
  function modal(title,body,footer) {
    $("v106Modal")?.remove();
    const el=document.createElement("div");el.id="v106Modal";el.className="v106-modal";
    el.innerHTML='<div class="v106-modal-backdrop" data-v106-close></div><section class="v106-modal-card" role="dialog" aria-modal="true"><header><b>'+title+'</b><button type="button" data-v106-close aria-label="'+tr("بستن","Close")+'">×</button></header><div class="v106-modal-body">'+body+'</div>'+(footer?'<footer>'+footer+'</footer>':"")+'</section>';
    document.body.appendChild(el);
    el.addEventListener("click",event=>{if(event.target.closest("[data-v106-close]"))el.remove();});
    el.querySelector("[data-v106-close]")?.focus();
    return el;
  }
  function openNotes() {
    let saved="";try{saved=localStorage.getItem(NOTE_KEY)||"";}catch(_){}
    const box=modal(tr("یادداشت سریع","Quick notes"),'<textarea id="v106Note" rows="8" placeholder="'+tr("ایده‌ها و نکته‌هایت را اینجا بنویس…","Capture a thought or reminder…")+'">'+esc(saved)+'</textarea>','<button type="button" id="v106NoteSave" class="v106-primary">'+tr("ذخیره یادداشت","Save note")+'</button>');
    $("v106NoteSave").onclick=()=>{try{localStorage.setItem(NOTE_KEY,$("v106Note").value);}catch(_){}box.remove();toast(tr("یادداشت روی این دستگاه ذخیره شد.","Note saved on this device."));};
  }
  function openCalculator() {
    const box=modal(tr("ماشین‌حساب","Calculator"),'<div class="v106-calc"><label>'+tr("عدد اول","First number")+'<input id="v106A" type="number" step="any" value="0"></label><label>'+tr("عملگر","Operator")+'<select id="v106Op"><option value="+">+</option><option value="-">−</option><option value="*">×</option><option value="/">÷</option></select></label><label>'+tr("عدد دوم","Second number")+'<input id="v106B" type="number" step="any" value="0"></label><output id="v106Result">0</output></div>','<button type="button" id="v106CalcRun" class="v106-primary">'+tr("محاسبه","Calculate")+'</button>');
    const run=()=>{const a=Number($("v106A").value),b=Number($("v106B").value),op=$("v106Op").value;const v=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:(b===0?NaN:a/b);$("v106Result").textContent=Number.isFinite(v)?String(Number(v.toPrecision(10))):tr("تعریف‌نشده","Undefined");};
    $("v106CalcRun").onclick=run;["v106A","v106B","v106Op"].forEach(id=>$(id)?.addEventListener("input",run));
  }
  function openNotifications() {
    const s=getStats(), pending=s.tasks.filter(x=>!x.done).length;
    const rows=[
      [tr("برنامه امروز","Today’s plan"),s.plans.length+" "+tr("فعالیت","activities")],
      [tr("کارهای باز","Open tasks"),pending+" "+tr("کار","tasks")],
      [tr("آزمون امروز","Tests today"),String(s.tested)],
      [tr("زمان مطالعه","Study time"),fmtTime(s.seconds)]
    ];
    modal(tr("نمای کلی امروز","Today at a glance"),'<div class="v106-notices">'+rows.map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("")+'</div>');
  }
  function openProfile() {
    const box=modal(tr("تنظیمات Study OS","Study OS settings"),'<div class="v106-profile-actions"><button type="button" id="v106Theme">◐ '+tr("تغییر پوسته","Toggle theme")+'</button><button type="button" id="v106Font">Aa '+tr("قلم و نوشتار","Typography")+'</button><button type="button" id="v106Export">↓ '+tr("پشتیبان کامل","Full backup")+'</button><button type="button" id="v106Restore">↥ '+tr("بازیابی پشتیبان","Restore backup")+'</button></div>');
    $("v106Theme").onclick=()=>{$("themeMode")?.click();box.remove();};
    $("v106Font").onclick=()=>{$("osFontToggle")?.click();box.remove();};
    $("v106Export").onclick=()=>{$("sExport")?.click();box.remove();};
    $("v106Restore").onclick=()=>{$("sRestore")?.click();box.remove();};
  }
  function toast(message) {
    let el=$("v106Toast");if(!el){el=document.createElement("div");el.id="v106Toast";el.className="v106-toast";document.body.appendChild(el);}
    el.textContent=message;el.classList.add("show");clearTimeout(el._hide);el._hide=setTimeout(()=>el.classList.remove("show"),2200);
  }

  function refreshView() {
    if(!document.body.classList.contains("study-os-active-v63"))return;
    if(route==="home" && selectedTab()==="dash") {
      if(!one(".v106-dashboard",$("sPanel")))mountDashboard();
    } else if(route==="library" && !one(".v106-library",$("sPanel")))renderLibrary();
  }
  function queue() {
    if(scheduled)return;scheduled=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{scheduled=false;refreshView();}));
  }
  function onTabClick() {
    const active=selectedTab();
    if(active==="dash"){route="home";setActive("home");setPageTheme("home");}
    else {
      const match=nav.find(x=>x.tab===active);
      if(match){route="native";setActive(match.id);setPageTheme(match.id);}
    }
  }
  function observe() {
    const panel=$("sPanel");
    if(panel)new MutationObserver(queue).observe(panel,{childList:true});
    document.addEventListener("click",event=>{
      if(event.target.closest("#sTabs [data-tab]"))setTimeout(onTabClick,0);
    },true);
    document.addEventListener("studyos:language-changed",()=>{
      buildRailRefresh();
      if($("v106SearchInput")){
        $("v106SearchInput").placeholder=tr("جست‌وجو در همه‌جا…","Search anywhere…");
        $("v106SearchInput").setAttribute("aria-label",tr("جست‌وجو","Search"));
      }
      const notice=$("v106Notifications"), profile=$("v106Profile");
      if(notice){notice.title=tr("نمای کلی امروز","Today at a glance");notice.setAttribute("aria-label",notice.title);}
      if(profile){profile.title=tr("تنظیمات و پشتیبان","Settings and backup");profile.setAttribute("aria-label",profile.title);}
      if(route==="home") { const p=$("sPanel");if(p)p.innerHTML="";queue(); }
      else if(route==="library")renderLibrary();
    });
    window.addEventListener("storage",event=>{if(event.key===STUDY_KEY||event.key===EXAM_KEY)queue();});
    document.addEventListener("study-os-external-tests-updated",queue);
    document.addEventListener("study-os-cloud-sync-complete",queue);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)queue();});
  }
  function buildRailRefresh(){ $("v106Rail")?.remove();buildRail();setActive(route==="native"?nav.find(x=>x.tab===selectedTab())?.id||route:route); }
  function boot() {
    buildTopbar();buildRail();observe();
    // Re-opening the study workspace from the launcher always returns to the dashboard.
    document.addEventListener("click",event=>{
      if(!event.target.closest("#studyOSBtn"))return;
      setTimeout(()=>{
        if(document.body.classList.contains("study-os-active-v63")){
          route="home";setActive("home");setPageTheme("home");
          API?.setTab("dash");queue();
        }
      },0);
    },true);
    if(clockTimer)clearInterval(clockTimer);
    clockTimer=setInterval(()=>{updateClock();},15000);
    if(statsTimer)clearInterval(statsTimer);
    statsTimer=setInterval(()=>{if(route==="home" && document.body.classList.contains("study-os-active-v63")){const p=$("sPanel");if(p&&one(".v106-dashboard",p)){p.innerHTML="";mountDashboard();}}},60000);
    const start=()=>{
      if(API)API.setTab("dash");
      route="home";setActive("home");setPageTheme("home");
      const launch=$("studyOSBtn");
      if(launch && !document.body.classList.contains("study-os-active-v63"))launch.click();
      else queue();
    };
    if(document.readyState==="complete")setTimeout(start,120);
    else window.addEventListener("load",()=>setTimeout(start,120),{once:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
  window.StudyOSDashboardV106={go,refresh:queue,getStats:getStats};
})();