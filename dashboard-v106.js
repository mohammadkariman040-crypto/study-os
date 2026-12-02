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
    {id:"calendar",tab:"calendar",icon:"▧",fa:"تقویم",en:"Calendar",group:"study"},
    {id:"tasks",tab:"tasks",icon:"☷",fa:"کارها",en:"Tasks",group:"study"},
    {id:"stopwatch",tab:"stopwatch",icon:"◷",fa:"زمان‌سنج",en:"Timer",group:"study"},
    {id:"review",tab:"review",icon:"✦",fa:"مرور",en:"Review",group:"study"},
    {id:"settings",icon:"⚙",fa:"تنظیمات و پشتیبانی",en:"Settings & Support",group:"tools"},
    {id:"assistant",tab:"assistant",icon:"✧",fa:"هوش مصنوعی",en:"AI Assistant",group:"tools"},
    
    {id:"reports",tab:"reports",icon:"▥",fa:"گزارش‌ها",en:"Reports",group:"tools"},
    {id:"admin",icon:"⌘",fa:"مدیریت",en:"Management",group:"tools"},
    
  ];
  const quoteSet = [
    ["آینده را با قدم‌هایی می‌سازی که امروز برمی‌داری.","You build the future with the steps you take today.","Study OS"],
    ["آرام و پیوسته پیش برو؛ مسیر از قدم‌های کوچک ساخته می‌شود.","Move steadily. Every meaningful path is built one small step at a time.","Study OS"],
    ["کنجکاوی را زنده نگه دار؛ دانستن از پرسیدن آغاز می‌شود.","Keep curiosity alive. Understanding begins with a good question.","Study OS"],
    ["هر روز فرصتی تازه برای ساختن چیزی ارزشمند است.","Every day is another chance to build something worthwhile.","Study OS"],
    ["به مسیرت وفادار بمان، حتی وقتی پیشرفت آرام به نظر می‌رسد.","Stay with the process, even when progress feels quiet.","Study OS"],
    ["تمرکز یعنی انتخاب چیزی که اکنون اهمیت دارد.","Focus is choosing what matters now.","Study OS"],
    ["یادگیری مسابقه نیست؛ ساختن توانایی است.","Learning is not a race. It is the craft of building capability.","Study OS"],
    ["قرار نیست همه‌چیز را یک‌روزه حل کنی؛ فقط قدم بعدی را بردار.","You do not have to solve everything today. Take the next step.","Study OS"],
    ["هر پرسش خوب، دری به سوی فهم عمیق‌تر است.","Every good question opens a door to deeper understanding.","Study OS"],
    ["پیشرفت واقعی گاهی آرام است، اما بی‌اثر نیست.","Real progress can be quiet without being small.","Study OS"],
    ["به‌جای کامل‌بودن، روی بهترشدن تمرکز کن.","Choose improvement over perfection.","Study OS"],
    ["امروز را با یک کار مهم و روشن شروع کن.","Begin today with one clear, meaningful task.","Study OS"],
    ["استراحت بخشی از مسیر یادگیری است، نه نقطه مقابل آن.","Rest is part of learning, not the opposite of it.","Study OS"],
    ["دانش با تکرار، پرسش و ارتباط‌دادن ایده‌ها عمیق می‌شود.","Knowledge grows through practice, questions, and connections.","Study OS"],
    ["وقتی حواست پرت شد، مهربانانه به مسیر برگرد.","When your attention wanders, gently return to the path.","Study OS"],
    ["هر صفحه‌ای که می‌خوانی، می‌تواند چیزی را در نگاهت تغییر دهد.","A page can change the way you see the world.","Study OS"],
    ["شجاعت یادگیری یعنی از نفهمیدن نترسی.","The courage to learn is the courage to not know yet.","Study OS"],
    ["به کنجکاوی‌ات زمان بده؛ پاسخ‌های خوب عجله‌ای نیستند.","Give curiosity time. Good answers are rarely rushed.","Study OS"],
    ["کارهای کوچکِ انجام‌شده از برنامه‌های بزرگِ ناتمام جلوترند.","Small completed actions beat grand unfinished plans.","Study OS"],
    ["هر اشتباه می‌تواند نشانه‌ای برای اصلاح روش باشد.","Every mistake can point toward a better method.","Study OS"],
    ["ذهن با تمرین رشد می‌کند؛ توانایی‌ها ثابت و بسته نیستند.","The mind grows with practice; abilities are not fixed.","Study OS"],
    ["برای آینده‌ات کار کن، اما امروزت را هم زندگی کن.","Build your future without forgetting to live today.","Study OS"],
    ["یک شروع ساده، بهتر از منتظرماندن برای شرایط بی‌نقص است.","A simple start is better than waiting for perfect conditions.","Study OS"],
    ["وقتی هدف روشن باشد، قدم بعدی آسان‌تر پیدا می‌شود.","A clear purpose makes the next step easier to find.","Study OS"],
    ["عمق از توجه می‌آید، نه فقط از ساعت‌های طولانی.","Depth comes from attention, not just long hours.","Study OS"],
    ["به خودت فرصت بده تا چیزی را واقعاً بفهمی.","Give yourself time to truly understand something.","Study OS"],
    ["پشتکار یعنی پس از مکث، دوباره انتخاب کنی ادامه بدهی.","Persistence is choosing to continue after a pause.","Study OS"],
    ["هر روز لازم نیست فوق‌العاده باشد؛ کافی است معنادار باشد.","Not every day must be extraordinary; let it be meaningful.","Study OS"],
    ["با نظم، برای رؤیاهایت جا باز کن.","Make room for your dreams through steady habits.","Study OS"],
    ["امروز یک فرصت تازه برای یادگرفتن و ساختن است.","Today is another opportunity to learn and create.","Study OS"]
  ];
  const dailyQuote = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const day = Math.floor((now - start) / 86400000);
    return quoteSet[(day + now.getFullYear()) % quoteSet.length];
  };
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
  const hideWorkspace = () => window.closeStudyOSV63?.();

  function revealMoreThen(callback) {
    const panel = $("studyOSMorePanel"), toggle = $("studyOSMoreToggle");
    if (panel && !panel.classList.contains("open") && toggle) toggle.click();
    requestAnimationFrame(() => requestAnimationFrame(() => callback && callback()));
  }
  function go(id) {
    setActive(id); setPageTheme(id);
    if (id === "home") {
      if(!document.body.classList.contains("study-os-active-v63")) $("studyOSBtn")?.click();
      route="home"; API?.setTab("dash"); queue(); return;
    }
    if (id === "library") { if(!document.body.classList.contains("study-os-active-v63"))$("studyOSBtn")?.click();route="library"; renderLibrary(); return; }
    if (id === "settings") { if(!document.body.classList.contains("study-os-active-v63"))$("studyOSBtn")?.click();route="settings"; renderSettings(); return; }
    if (id === "admin") {
      route="admin"; setPageTheme("admin");
      const cloudAPI=window.StudyOSCloudV108;
      if (typeof cloudAPI?.openAdminConsole === "function") {
        cloudAPI.openAdminConsole();
      } else {
        // Safe fallback: reveal the cloud account panel, but never bypass admin authorization.
        const panel=$("sosCloudPanel"), pill=$("sosCloudPill");
        if(panel){panel.hidden=false;panel.scrollTop=0;pill?.setAttribute("aria-expanded","true");}
        else pill?.click();
        const note=$("sosCloudNote");
        if(note)note.textContent=tr("بخش مدیریت هنوز آماده نشده است؛ صفحه را یک‌بار تازه‌سازی کن.","Management is still initializing. Please refresh the page once.");
      }
      return;
    }
    if (id === "manual") { if(!document.body.classList.contains("study-os-active-v63"))$("studyOSBtn")?.click();route="native"; API?.setTab("manual"); setPageTheme("manual"); return; }
    if (id === "test") { route="test"; hideWorkspace(); return; }
    if (id === "cloud") {
      route="cloud"; setPageTheme("cloud");
      const cloudAPI=window.StudyOSCloudV108;
      if (typeof cloudAPI?.openCloudPanel === "function") {
        cloudAPI.openCloudPanel();
      } else {
        const panel=$("sosCloudPanel"),pill=$("sosCloudPill");
        if(panel){panel.hidden=false;panel.scrollTop=0;pill?.setAttribute("aria-expanded","true");}
        else pill?.click();
      }
      return;
    }
    if (id === "music") { route="music"; const media=window.StudyOSMediaV93; if(typeof media?.openPanel==="function" && media.openPanel())return; $("v93MusicNavButton")?.click(); return; }
    if (id === "reports" || id === "planner" || id === "tasks" || id === "stopwatch" || id === "review" || id === "calendar" || id === "manual" || id === "assistant") {
      if(!document.body.classList.contains("study-os-active-v63"))$("studyOSBtn")?.click();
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
        return '<button type="button" data-v106-route="'+x.id+'" class="'+(x.id==="home"?"active":"")+'" title="'+(fa()?x.fa:x.en)+'"><span>'+ (fa()?x.fa:x.en) +'</span></button>';
      }).join("")+'</section>';
    }).join("");
    rail.innerHTML = '<div class="v106-rail-brand"><img src="study-os-four-drops.svg?v=120" alt="" width="42" height="42"><span><b>Study OS</b><small>LEARN · PLAN · ACHIEVE</small></span></div><div class="v106-rail-scroll">'+groups+'</div><div class="v106-rail-foot"><span class="v106-online-dot"></span><span>'+tr("فضای کار آماده است","Workspace ready")+'</span></div>';
    document.body.appendChild(rail);
    const railBrand=one(".v106-rail-brand",rail);
    if(railBrand){railBrand.setAttribute("role","button");railBrand.setAttribute("tabindex","0");railBrand.setAttribute("aria-label",tr("بازگشت به خانه","Return home"));railBrand.addEventListener("click",()=>go("home"));railBrand.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();go("home");}});}
    rail.addEventListener("click",event=>{
      const button=event.target.closest("[data-v106-route]");
      if(button){go(button.dataset.v106Route);if(event.detail>0)button.blur();}
    });
  }

  function buildTopbar() {
    const top=one("#studyOS .os-topbar"), brand=one("#studyOS .os-brand"), actions=one("#studyOS .os-top-actions");
    if(!top||!brand||!actions)return;

    let search=$("v106Search");
    if(!search){
      search=document.createElement("div");
      search.id="v106Search"; search.className="v106-search";
      search.innerHTML='<span aria-hidden="true">⌕</span><input id="v106SearchInput" type="search" autocomplete="off" placeholder="'+tr("جست‌وجو در همه‌جا…","Search anywhere…")+'" aria-label="'+tr("جست‌وجو","Search")+'"><kbd>↵</kbd>';
      brand.insertAdjacentElement("afterend",search);
    }

    const close=$("sClose");
    const mount=(id,make)=>{
      let node=$(id);
      if(!node)node=make();
      if(node.parentElement!==actions)actions.insertBefore(node,close||null);
      return node;
    };
    const cloud=mount("v133Cloud",()=>{
      const node=document.createElement("button");
      node.type="button";node.id="v133Cloud";node.className="os-icon-btn v133-top-action v133-cloud-action";
      node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 18h9.6a4.4 4.4 0 0 0 .7-8.75 5.7 5.7 0 0 0-11.1 1.2A3.8 3.8 0 0 0 7.2 18Z"/></svg><span class="v138-action-label"></span>';
      return node;
    });
    cloud.title=tr("فضای ابری و همگام‌سازی","Cloud space & sync");
    cloud.setAttribute("aria-label",cloud.title);
    let cloudLabel=cloud.querySelector(".v138-action-label");
    if(!cloudLabel){cloudLabel=document.createElement("span");cloudLabel.className="v138-action-label";cloud.appendChild(cloudLabel);}
    cloudLabel.textContent=tr("فضای ابری","Cloud");
    cloud.onclick=()=>go("cloud");

    const management=mount("v133Management",()=>{
      const node=document.createElement("button");
      node.type="button";node.id="v133Management";node.className="os-icon-btn v133-top-action v133-management-action";
      node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 8h8M8 12h3M8 16h8M16 11v2"/></svg><span class="v138-action-label"></span>';
      return node;
    });
    management.title=tr("مدیریت سامانه","System management");
    management.setAttribute("aria-label",management.title);
    let managementLabel=management.querySelector(".v138-action-label");
    if(!managementLabel){managementLabel=document.createElement("span");managementLabel.className="v138-action-label";management.appendChild(managementLabel);}
    managementLabel.textContent=tr("مدیریت","Management");
    management.onclick=()=>go("admin");

    const music=mount("v139Music",()=>{
      const node=document.createElement("button");
      node.type="button";node.id="v139Music";node.className="os-icon-btn v133-top-action v139-music-action";
      node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg><span class="v138-action-label"></span>';
      return node;
    });
    music.title=tr("موسیقی","Music");
    music.setAttribute("aria-label",music.title);
    let musicLabel=music.querySelector(".v138-action-label");
    if(!musicLabel){musicLabel=document.createElement("span");musicLabel.className="v138-action-label";music.appendChild(musicLabel);}
    musicLabel.textContent=tr("موسیقی","Music");
    music.onclick=()=>go("music");

    const notice=mount("v106Notifications",()=>{
      const node=document.createElement("button");node.type="button";node.id="v106Notifications";node.className="os-icon-btn v106-top-action";node.textContent="♧";return node;
    });
    notice.title=tr("نمای کلی امروز","Today at a glance");notice.setAttribute("aria-label",notice.title);notice.onclick=openNotifications;

    const profile=mount("v106Profile",()=>{
      const node=document.createElement("button");node.type="button";node.id="v106Profile";node.className="os-icon-btn v106-profile";
      node.innerHTML='<img src="study-os-four-drops.svg?v=120" alt="" width="25" height="25">';return node;
    });
    profile.title=tr("تنظیمات و پشتیبانی","Settings and support");profile.setAttribute("aria-label",profile.title);profile.onclick=()=>go("settings");

    const clock=mount("v108ClockDock",()=>{
      const node=document.createElement("div");node.id="v108ClockDock";node.className="v108-clock-dock";
      node.innerHTML='<span>'+tr("زمان محلی","LOCAL TIME")+'</span><b id="v108Clock">--:--</b><small id="v108Date">--</small>';return node;
    });

    const brandMark=one("#studyOS .os-brand-mark-v95");
    if(brandMark){
      brandMark.setAttribute("role","button");brandMark.setAttribute("tabindex","0");
      brandMark.setAttribute("aria-label",tr("بازگشت به صفحه اصلی","Go to home"));
      brandMark.style.cursor="pointer";brandMark.onclick=()=>go("home");
      brandMark.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();go("home");}};
    }
    top.classList.add("v134-global-topbar");
    if(top.parentElement!==document.body||document.body.firstElementChild!==top)document.body.insertBefore(top,document.body.firstChild);
    mountExternalTestShortcut();
    const searchInput=$("v106SearchInput");
    if(searchInput)searchInput.onkeydown=event=>{if(event.key==="Enter"){event.preventDefault();searchRoute(event.currentTarget.value);}};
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
      ["assistant",["assistant","ai","هوش مصنوعی","دستیار"]],
      ["reports",["report","گزارش"]],
      ["cloud",["cloud","فضای ابری","همگام‌سازی"]],
      ["admin",["management","admin","مدیریت"]],
      ["settings",["settings","تنظیمات","پشتیبانی"]]
    ];
    const hit=entries.find(x=>x[1].some(term=>q.includes(term)));
    go(hit?hit[0]:"library");
  }

  function renderPlanRows(items) {
    const plan=items.slice().sort((a,b)=>String(a.start||"23:59").localeCompare(String(b.start||"23:59"))).slice(0,4);
    return plan.length?plan.map(p=>'<div class="v106-item-row"><span class="v106-item-state '+(p.done?"done":"")+'">'+(p.done?"✓":"○")+'</span><span class="v106-item-copy"><b>'+esc(p.title||tr("فعالیت مطالعه","Study session"))+'</b><small>'+esc(p.timeFlexible?tr("بدون ساعت","Flexible"):p.start||"")+' · '+esc(p.subject||tr("عمومی","General"))+'</small></span><strong>'+esc(p.minutes||0)+' '+tr("دقیقه","min")+'</strong></div>').join(""):'<div class="v106-empty">'+tr("برای امروز هنوز برنامه‌ای ثبت نشده است.","No plan has been added for today yet.")+'</div>';
  }
  function renderTaskRows(items) {
    const tasks=items.slice(0,4);
    return tasks.length?tasks.map(x=>'<div class="v106-item-row"><span class="v106-item-state '+(x.done?"done":"")+'">'+(x.done?"✓":"○")+'</span><span class="v106-item-copy"><b>'+esc(x.title||tr("کار جدید","New task"))+'</b><small>'+esc(x.subject||tr("عمومی","General"))+'</small></span><strong>'+(x.done?tr("تمام شد","Done"):tr("در انتظار","Pending"))+'</strong></div>').join(""):'<div class="v106-empty">'+tr("فهرست کارهای امروز خالی است.","Your task list is clear")+'</div>';
  }

  function mountDashboard() {
    const panel=$("sPanel");
    if(!panel||!document.body.classList.contains("study-os-active-v63")||route!=="home"||selectedTab()!=="dash")return;
    if(one(".v106-dashboard",panel))return;
    const s=getStats(),hour=new Date().getHours();
    const greeting=hour<12?tr("صبح بخیر","Good morning"):hour<17?tr("روز بخیر","Good afternoon"):tr("عصر بخیر","Good evening");
    const quote=dailyQuote();
    const planRows=renderPlanRows(s.plans);
    const taskRows=renderTaskRows(s.tasks);
    const moduleIcons={test:"▣",library:"▤",stopwatch:"◷",planner:"▦",calendar:"▧",tasks:"☷",review:"✦",assistant:"✧",reports:"▥"};
    const cards=[
      ["test","assets-v106/tile-test-center-v108.svg",tr("مرکز آزمون","Test Center"),tr("پاسخ‌برگ و آزمون‌ها","Answer sheet & exams"),"blue"],
      ["library","assets-v106/tile-library-v108.svg",tr("کتابخانه","Library"),tr("منابع و فصل‌های تو","Your books & chapters"),"violet"],
      ["stopwatch","assets-v106/tile-timer.svg",tr("زمان‌سنج","Timer"),tr("تمرکز و زمان مطالعه","Focus & study time"),"cyan"],
      ["planner","assets-v106/tile-planner.svg",tr("برنامه‌ریزی","Planner"),tr("نقشه‌ی روز و هفته","Plan your day & week"),"amber"],
      ["calendar","assets-v106/tile-calendar.svg",tr("تقویم","Calendar"),tr("تقویم شمسی و رویدادها","Persian dates & events"),"mint"],
      ["tasks","assets-v106/tile-tasks.svg",tr("کارها","Tasks"),tr("پیگیری و انجام کارها","Track what matters"),"indigo"],
      ["review","assets-v106/tile-review.svg",tr("مرور","Review"),tr("بازبینی و تثبیت یادگیری","Review and reinforce"),"violet"],
      ["assistant","assets-v106/tile-assistant.svg",tr("دستیار مطالعه","Study assistant"),tr("کمک برای فهم و یادگیری","Help with understanding & learning"),"violet"],
      ["reports","assets-v106/tile-reports.svg",tr("گزارش‌ها","Reports"),tr("تحلیل روند پیشرفت","Progress analytics"),"blue"]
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
            '<div class="v106-hero-actions"><span class="v106-date-chip">'+esc(dateLabel(today()))+'</span><button type="button" data-v106-route="test" class="v106-start-button">'+tr("شروع آزمون","Start a test")+' </button></div>'+
          '</div>'+
          '<div class="v106-hero-emblem"><img src="study-os-four-drops.svg?v=120" alt="Study OS" width="100" height="100"></div>'+
        '</section>'+
        '<section class="v106-modules">'+cards.map(c=>'<button type="button" data-v106-route="'+c[0]+'" class="v106-module '+c[4]+'"><span class="v106-module-art"><img class="v106-module-illustration" src="'+c[1]+'" alt="" loading="lazy" decoding="async"><span class="v109-module-emblem" aria-hidden="true">'+esc(moduleIcons[c[0]]||"◈")+'</span></span><span class="v106-module-info"><b>'+c[2]+'</b><small>'+c[3]+'</small></span></button>').join("")+'</section>'+
        '<section class="v106-dashboard-lower">'+
          '<article class="v106-panel v106-progress"><header><span class="v106-panel-icon">▥</span><div><h2>'+tr("پیشرفت تو","Your progress")+'</h2><small>'+tr("هدف روزانه","DAILY TARGET")+'</small></div></header>'+
            '<div class="v106-progress-content"><div class="v106-ring" style="--v106-progress:'+s.progress+'%"><div><b>'+s.progress+'%</b><small>'+tr("از هدف","of goal")+'</small></div></div><div class="v106-stat-list">'+statLabels.map(x=>'<div><i class="'+x[3]+'" aria-hidden="true">'+esc(x[2])+'</i><span>'+x[1]+'</span><b>'+esc(x[0])+'</b></div>').join("")+'</div></div>'+
            '<footer><span>'+tr("هدف","Goal")+': '+fmtTime(s.target)+'</span><span>'+fmtTime(s.seconds)+' / '+fmtTime(s.target)+'</span></footer>'+
          '</article>'+
          '<article class="v106-panel v106-today"><header><span class="v106-panel-icon">▦</span><div><h2>'+tr("برنامه امروز","Today’s plan")+'</h2><small>'+s.plans.length+' '+tr("فعالیت برنامه‌ریزی‌شده","planned activities")+'</small></div><button type="button" data-v106-route="planner">'+tr("مشاهده همه","View all")+' </button></header>'+
            '<div class="v106-today-grid"><div class="v106-plan-list">'+planRows+'</div><div class="v106-plant"><img src="assets-v106/plan-plant.svg" alt=""><b>'+tr("رشد پیوسته","Steady growth")+'</b><small>'+tr("قدم‌های کوچک، پیشرفت‌های بزرگ می‌سازند.","Small steps make meaningful progress.")+'</small></div></div>'+
            '<footer><span>'+tr("کارهای امروز","Today’s tasks")+'</span><b>'+s.tasks.filter(x=>x.done).length+' / '+s.tasks.length+'</b><button type="button" data-v106-route="tasks">'+tr("باز کردن فهرست","Open checklist")+' </button></footer>'+
            '<div class="v106-task-list">'+taskRows+'</div>'+
          '</article>'+
          '<article class="v106-panel v106-inspiration"><header><span class="v106-panel-icon">☼</span><div><h2>'+tr("انگیزه امروز","Daily inspiration")+'</h2><small>'+tr("یک پیام تازه برای امروز","A fresh thought for today")+'</small></div></header><div class="v106-inspiration-art"><img src="assets-v106/daily-motivation.svg" alt="" loading="lazy" decoding="async"><div>'+quote[fa()?0:1]+'</div><small class="v130-quote-author">— '+esc(quote[2])+'</small></div><footer><span>'+tr("هر روز، یک نگاه تازه","A new perspective every day")+'</span></footer></article>'+
        '</section>'+
        '<footer class="v106-quick-access"><b>'+tr("دسترسی سریع","Quick access")+'</b><button type="button" data-v106-quick="notes">▤ '+tr("یادداشت‌ها","Notes")+'</button><button type="button" data-v106-quick="focus">✧ '+tr("حالت تمرکز","Focus mode")+'</button><span><i></i>'+tr("فضای کار آماده است","Workspace ready")+'</span></footer>'+
      '</section>';
    bindDashboard();
    updateClock();
  }

  function refreshDashboard() {
    const panel=$("sPanel");
    if(!panel||route!=="home"||selectedTab()!=="dash")return;
    const root=one(".v106-dashboard",panel);
    if(!root){mountDashboard();return;}
    const s=getStats();
    const quote=dailyQuote();
    const inspiration=one(".v106-inspiration-art",root);
    const quoteText=inspiration&&one("div",inspiration);
    const quoteAuthor=inspiration&&one(".v130-quote-author",inspiration);
    if(quoteText)quoteText.textContent=quote[fa()?0:1];
    if(quoteAuthor)quoteAuthor.textContent="— "+quote[2];
    const ring=one(".v106-ring",root);
    if(ring){ring.style.setProperty("--v106-progress",s.progress+"%");const value=one("b",ring);if(value)value.textContent=s.progress+"%";}
    const statValues=[fmtTime(s.seconds),String(s.tested),String(s.plans.length),String(s.tasks.filter(x=>x.done).length)+" / "+String(s.tasks.length)];
    all(".v106-stat-list>div>b",root).forEach((el,i)=>{if(statValues[i]!=null)el.textContent=statValues[i];});
    const progressFooter=all(".v106-progress>footer>span",root);
    if(progressFooter[0])progressFooter[0].textContent=tr("هدف","Goal")+": "+fmtTime(s.target);
    if(progressFooter[1])progressFooter[1].textContent=fmtTime(s.seconds)+" / "+fmtTime(s.target);
    const planLabel=one(".v106-today>header>div>small",root);
    if(planLabel)planLabel.textContent=s.plans.length+" "+tr("فعالیت برنامه‌ریزی‌شده","planned activities");
    const taskCount=one(".v106-today>footer>b",root);
    if(taskCount)taskCount.textContent=s.tasks.filter(x=>x.done).length+" / "+s.tasks.length;
    const planList=one(".v106-plan-list",root);
    if(planList)planList.innerHTML=renderPlanRows(s.plans);
    const taskList=one(".v106-task-list",root);
    if(taskList)taskList.innerHTML=renderTaskRows(s.tasks);
  }

  function updateClock() {
    const clock=$("v108Clock"), day=$("v108Date");
    const legacyClock=$("v106Clock"), legacyDate=$("v106Date");
    const now=new Date(), time=new Intl.DateTimeFormat(fa()?"fa-IR":"en-GB",{hour:"2-digit",minute:"2-digit",hour12:false}).format(now), date=dateLabel(today());
    if(clock)clock.textContent=time; if(day)day.textContent=date;
    if(legacyClock)legacyClock.textContent=time; if(legacyDate)legacyDate.textContent=date;
  }
  function startLiveTimers() {
    if(document.hidden)return;
    if(!clockTimer)clockTimer=setInterval(()=>{if(!document.hidden)updateClock();},15000);
    if(!statsTimer)statsTimer=setInterval(()=>{if(!document.hidden&&route==="home"&&document.body.classList.contains("study-os-active-v63"))refreshDashboard();},60000);
  }
  function stopLiveTimers() {
    if(clockTimer){clearInterval(clockTimer);clockTimer=0;}
    if(statsTimer){clearInterval(statsTimer);statsTimer=0;}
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
      const chapterRows=chapters.map(chapter=>{
        const tests=Array.isArray(chapter.exams)?chapter.exams:[];
        const testButtons=tests.map(test=>{
          const questionCount=Array.isArray(test.questions)?test.questions.length:Math.max(0,(Number(test.end)||0)-(Number(test.start)||1)+1);
          return '<button type="button" class="v109-library-exam" data-v109-open-exam="'+esc(test.id)+'" title="'+tr("بازکردن این آزمون در مرکز آزمون","Open this test in Test Center")+'">'+
            '<span class="v109-library-exam-mark" aria-hidden="true">▤</span>'+
            '<span class="v109-library-exam-copy"><b>'+esc(test.name||tr("آزمون بدون نام","Untitled test"))+'</b><small>'+esc(fa(questionCount))+' '+tr("سؤال","questions")+(test.start!=null&&test.end!=null?' · '+esc(fa(test.start))+'–'+esc(fa(test.end)):'')+'</small></span>'+
            '</button>';
        }).join("");
        return '<details class="v109-library-chapter"><summary><span class="v109-library-chapter-mark" aria-hidden="true">▰</span><b>'+esc(chapter.name||tr("فصل","Chapter"))+'</b><small>'+esc(fa(tests.length))+' '+tr("آزمون","tests")+'</small></summary>'+
          '<div class="v109-library-exams">'+(testButtons||'<p class="v109-library-empty">'+tr("هنوز آزمونی در این فصل ثبت نشده است.","No tests in this chapter yet.")+'</p>')+'</div></details>';
      }).join("");
      return '<article class="v106-book"><div class="v106-book-icon"><img src="study-os-four-drops.svg?v=120" alt=""></div><div class="v106-book-head"><b>'+esc(book.name||tr("منبع بدون نام","Untitled resource"))+'</b><small>'+esc(subjectName(book.subject))+' · '+esc(fa(chapters.length))+' '+tr("فصل","chapters")+'</small></div>'+
        '<details class="v109-book-chapters"><summary>'+tr("نمایش فصل‌ها و آزمون‌ها","Show chapters and tests")+'</summary><div class="v109-library-chapters">'+(chapterRows||'<p class="v109-library-empty">'+tr("هنوز فصلی ثبت نشده است.","No chapters have been added yet.")+'</p>')+'</div></details></article>';
    }).join("");
    route="library"; setActive("library"); setPageTheme("library");
    panel.innerHTML='<section class="v106-library"><header><div><small>'+tr("فضای مطالعه","STUDY SPACE")+'</small><h1>'+tr("کتابخانه‌ی تو","Your library")+'</h1><p>'+tr("منابع، فصل‌ها و آزمون‌ها؛ در یک فضای آرام و منظم.","Your books, chapters and tests in one calm, organized space.")+'</p></div><img src="study-os-four-drops.svg?v=120" alt="" width="70" height="70"></header><div class="v106-library-metrics"><div><b>'+books.length+'</b><small>'+tr("منبع","Books")+'</small></div><div><b>'+books.reduce((n,b)=>n+(b.chapters||[]).length,0)+'</b><small>'+tr("فصل","Chapters")+'</small></div><div><b>'+books.reduce((n,b)=>n+(b.chapters||[]).reduce((m,c)=>m+(c.exams||[]).length,0),0)+'</b><small>'+tr("آزمون","Tests")+'</small></div></div><div class="v106-library-toolbar"><input id="v106LibrarySearch" type="search" placeholder="'+tr("جست‌وجوی منبع، فصل یا آزمون…","Search books, chapters or tests…")+'"><button type="button" class="v106-primary" data-v106-route="test">'+tr("ورود به مرکز آزمون","Open Test Center")+' </button></div><div class="v106-books-grid" id="v106BooksGrid">'+(bookCards||'<div class="v106-library-empty"><img src="study-os-four-drops.svg?v=120" alt="" width="74"><b>'+tr("کتابخانه هنوز خالی است.","Your library is waiting for its first book.")+'</b><p>'+tr("برای افزودن منابع، از مرکز آزمون یک درس، منبع و فصل بساز.","Create a subject, book and chapter in the Test Center to get started.")+'</p></div>')+'</div></section>';
    all("[data-v106-route]",panel).forEach(button=>button.addEventListener("click",()=>go(button.dataset.v106Route)));
    all("[data-v109-open-exam]",panel).forEach(button=>button.addEventListener("click",()=>{
      const id=button.dataset.v109OpenExam;
      if(!id)return;
      go("test");
      window.setTimeout(()=>window.dispatchEvent(new CustomEvent("pasokh-open-exam",{detail:{id}})),360);
    }));
    $("v106LibrarySearch")?.addEventListener("input",event=>{
      const q=event.target.value.trim().toLowerCase();
      all(".v106-book",$("v106BooksGrid")).forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(q));
    });
  }

  function quickAction(action) {
    if(action==="focus") { $("studyOS")?.classList.add("v108-focus-active"); go("stopwatch"); toast(tr("فضای تمرکز باز شد؛ جلسه را از زمان‌سنج شروع کن.","Focus workspace opened. Start your session from the timer.")); }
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
    const data=study(), legacy=data.legacy||(data.legacy={});
    if(typeof legacy.studyOSQuickNotesV127!=="string"){
      try{legacy.studyOSQuickNotesV127=localStorage.getItem(NOTE_KEY)||"";}catch(_){legacy.studyOSQuickNotesV127="";}
      if(API?.save)API.save();
    }
    const saved=legacy.studyOSQuickNotesV127;
    const box=modal(tr("یادداشت‌های سریع","Quick notes"),'<textarea id="v106Note" rows="8" placeholder="'+tr("ایده‌ها و نکته‌هایت را اینجا بنویس…","Capture a thought or reminder…")+'">'+esc(saved)+'</textarea><small class="v127-note-sync">'+tr("این یادداشت همراه داده‌های مطالعه در حساب ابری همگام می‌شود.","These notes sync with your study data across approved devices.")+'</small>','<button type="button" id="v106NoteSave" class="v106-primary">'+tr("ذخیره یادداشت","Save note")+'</button>');
    $("v106NoteSave").onclick=()=>{data.legacy.studyOSQuickNotesV127=$("v106Note").value;if(API?.save)API.save();try{localStorage.removeItem(NOTE_KEY);}catch(_){}box.remove();toast(tr("یادداشت ذخیره و برای همگام‌سازی آماده شد.","Note saved and queued for cloud sync."));};
  }
  function evaluateCalculatorExpression(inputExpression, degrees) {
    const source=String(inputExpression||"").trim();
    if(!source||source.length>180)throw new Error("Invalid expression");
    const tokens=[];let cursor=0;
    while(cursor<source.length){
      const tail=source.slice(cursor);
      if(/\s/.test(tail[0])){cursor++;continue;}
      const numberToken=/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i.exec(tail);
      if(numberToken){tokens.push(numberToken[0]);cursor+=numberToken[0].length;continue;}
      const nameToken=/^(?:asin|acos|atan|sqrt|sin|cos|tan|log|ln|abs|pi|π|e)/i.exec(tail);
      if(nameToken){tokens.push(nameToken[0]);cursor+=nameToken[0].length;continue;}
      if("()+-*/%^!".includes(tail[0])){tokens.push(tail[0]);cursor++;continue;}
      throw new Error("Invalid token");
    }
    // v115: implicit multiplication (2π, 2(3+4), (2+1)(4), 3sin(30)).
    for(let i=tokens.length-1;i>0;i--){
      const left=tokens[i-1],right=tokens[i];
      const leftEnds=/^(?:\d|\.|pi$|π$|e$|\)|!|%)$/i.test(left);
      const rightStarts=/^(?:\d|\.|pi$|π$|e$|\(|asin$|acos$|atan$|sqrt$|sin$|cos$|tan$|log$|ln$|abs$)/i.test(right);
      if(leftEnds&&rightStarts)tokens.splice(i,0,"*");
    }
    let position=0;
    const peek=()=>tokens[position];
    const take=expected=>{if(peek()===expected){position++;return true;}return false;};
    const finite=value=>{if(!Number.isFinite(value))throw new Error("Math range");return value;};
    const factorial=value=>{
      if(!Number.isInteger(value)||value<0||value>170)throw new Error("Factorial range");
      let result=1;for(let i=2;i<=value;i++)result*=i;return result;
    };
    function primary(){
      const token=peek();if(token===undefined)throw new Error("Unexpected end");position++;
      let value;
      if(token==="("){value=expression();if(!take(")"))throw new Error("Missing closing parenthesis");}
      else if(/^\d/.test(token)||/^\.\d/.test(token))value=Number(token);
      else if(token.toLowerCase()==="pi"||token==="π")value=Math.PI;
      else if(token.toLowerCase()==="e")value=Math.E;
      else if(/^(sqrt|sin|cos|tan|asin|acos|atan|log|ln|abs)$/i.test(token)){
        if(!take("("))throw new Error("Function needs parentheses");
        const arg=expression();if(!take(")"))throw new Error("Missing function parenthesis");
        const name=token.toLowerCase(),toRadians=degrees?Math.PI/180:1,fromRadians=degrees?180/Math.PI:1;
        if(name==="sqrt")value=Math.sqrt(arg);
        else if(name==="sin")value=Math.sin(arg*toRadians);
        else if(name==="cos")value=Math.cos(arg*toRadians);
        else if(name==="tan")value=Math.tan(arg*toRadians);
        else if(name==="asin")value=Math.asin(arg)*fromRadians;
        else if(name==="acos")value=Math.acos(arg)*fromRadians;
        else if(name==="atan")value=Math.atan(arg)*fromRadians;
        else if(name==="log")value=Math.log10(arg);
        else if(name==="ln")value=Math.log(arg);
        else value=Math.abs(arg);
      }else throw new Error("Unknown value");
      while(take("!"))value=factorial(value);
      while(take("%"))value=finite(value/100);
      return finite(value);
    }
    function unary(){if(take("+"))return unary();if(take("-"))return -unary();return power();}
    function power(){let value=primary();if(take("^"))value=finite(Math.pow(value,unary()));return value;}
    function term(){let value=unary();while(peek()==="*"||peek()==="/"){const op=tokens[position++],right=unary();if(op==="/"&&right===0)throw new Error("Division by zero");value=finite(op==="*"?value*right:value/right);}return value;}
    function expression(){let value=term();while(peek()==="+"||peek()==="-"){const op=tokens[position++],right=term();value=finite(op==="+"?value+right:value-right);}return value;}
    const result=expression();if(position!==tokens.length)throw new Error("Unexpected token");return finite(result);
  }

  function openCalculator() {
    const labels=[
      ["sin(","sin"],["cos(","cos"],["tan(","tan"],["sqrt(","√"],["log(","log"],["ln(","ln"],
      ["asin(","sin⁻¹"],["acos(","cos⁻¹"],["atan(","tan⁻¹"],["abs(","|x|"],["π","π"],["e","e"],
      ["(","("],[")",")"],["^","xʸ"],["!","!"],["%","%"],["/","÷"],
      ["7","7"],["8","8"],["9","9"],["*","×"],
      ["4","4"],["5","5"],["6","6"],["-","−"],
      ["1","1"],["2","2"],["3","3"],["+","+"],
      ["0","0"],[".","."],["00","00"],["=","="]
    ];
    const buttons=labels.map(([value,label])=>'<button type="button" class="v108-calc-key" data-calc-key="'+value.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+label+'</button>').join("");
    const box=modal(tr("ماشین‌حساب علمی","Scientific calculator"),
      '<div class="v108-calculator">'+
        '<div class="v108-calc-screen"><div class="v108-calc-screen-top"><span>'+tr("محاسبه","CALCULATOR")+'</span><button type="button" id="v108Angle" aria-pressed="true">DEG</button></div>'+
        '<input id="v108CalcExpression" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="'+tr("عبارت ریاضی","Math expression")+'" placeholder="0">'+
        '<output id="v108CalcResult" aria-live="polite">0</output></div>'+
        '<div class="v108-calc-toolbar"><button type="button" id="v108CalcClear">AC</button><button type="button" id="v108CalcDelete">DEL</button><span>'+tr("محاسبات علمی · پرانتز · توان","Scientific · parentheses · powers")+'</span></div>'+
        '<div class="v108-calc-grid">'+buttons+'</div>'+
        '<details class="v108-calc-history" id="v108CalcHistory"><summary>'+tr("تاریخچه محاسبات","Calculation history")+'</summary><div id="v108CalcHistoryRows"></div></details>'+
      '</div>');
    const input=$("v108CalcExpression"),output=$("v108CalcResult"),history=$("v108CalcHistoryRows");
    let degrees=true,historyRows=[];
    const update=()=>{output.dataset.error="false";if(!input.value.trim()){output.textContent="0";return;}try{const value=evaluateCalculatorExpression(input.value,degrees);output.textContent=Number(value.toPrecision(12)).toString();}catch(_){output.textContent="";}};
    const calculate=()=>{
      try{
        const value=evaluateCalculatorExpression(input.value,degrees),formatted=Number(value.toPrecision(12)).toString();
        output.textContent=formatted;output.dataset.error="false";historyRows.unshift({expression:input.value,result:formatted});historyRows=historyRows.slice(0,12);
        history.innerHTML=historyRows.map((item,index)=>'<button type="button" data-calc-history="'+index+'"><span>'+item.expression.replace(/</g,"&lt;").replace(/>/g,"&gt;")+'</span><b>'+item.result+'</b></button>').join("");
      }catch(error){output.textContent=error.message==="Division by zero"?tr("تقسیم بر صفر تعریف نشده است","Division by zero is undefined"):tr("عبارت ریاضی معتبر نیست","Invalid expression");output.dataset.error="true";}
    };
    box.querySelectorAll("[data-calc-key]").forEach(button=>button.addEventListener("click",()=>{
      const key=button.dataset.calcKey;if(key==="="){calculate();return;}
      const start=input.selectionStart??input.value.length,end=input.selectionEnd??input.value.length;
      input.setRangeText(key,start,end,"end");input.focus();update();
    }));
    $("v108CalcClear").onclick=()=>{input.value="";output.textContent="0";output.dataset.error="false";input.focus();};
    $("v108CalcDelete").onclick=()=>{const start=input.selectionStart??input.value.length,end=input.selectionEnd??input.value.length;if(start!==end)input.setRangeText("",start,end,"end");else if(start>0)input.setRangeText("",start-1,start,"end");input.focus();update();};
    $("v108Angle").onclick=()=>{degrees=!degrees;$("v108Angle").textContent=degrees?"DEG":"RAD";$("v108Angle").setAttribute("aria-pressed",String(degrees));update();};
    input.addEventListener("input",update);
    input.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();calculate();}else if(event.key==="Escape"){input.value="";update();}});
    history.addEventListener("click",event=>{const button=event.target.closest("[data-calc-history]");if(!button)return;const item=historyRows[Number(button.dataset.calcHistory)];if(item){input.value=item.expression;update();}});
    box.addEventListener("keydown",event=>{if(event.key==="Escape")box.remove();});
    input.focus();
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
  function renderSettings() {
    const panel=$("sPanel"); if(!panel)return;
    route="settings";setActive("settings");setPageTheme("settings");
    panel.innerHTML='<section class="v108-settings v106-library"><header><div><small>'+tr("مرکز تنظیمات","CONTROL CENTER")+'</small><h1>'+tr("تنظیمات و پشتیبانی","Settings & Support")+'</h1><p>'+tr("همه‌ی تنظیمات مهم، پشتیبان‌ها و راهنمای سامانه در یک جای مرتب.","Your preferences, backups and help in one organized place.")+'</p></div><img src="study-os-four-drops.svg?v=120" alt="" width="72" height="72"></header><div class="v108-settings-grid"><section class="v108-settings-card"><span class="v108-settings-icon">◐</span><div><b>'+tr("نمایش و ظاهر","Display & appearance")+'</b><small>'+tr("حالت روشن/تاریک و قلم نوشتار","Light/dark mode and typography")+'</small></div><button type="button" data-v108-setting="theme">'+tr("پوسته","Theme")+'</button><button type="button" data-v108-setting="font">'+tr("قلم و نوشتار","Typography")+'</button></section><section class="v108-settings-card"><span class="v108-settings-icon">文</span><div><b>'+tr("زبان سامانه","Workspace language")+'</b><small>'+tr("تغییر یکپارچه‌ی زبان و جهت نوشتار","Change the entire interface language and direction")+'</small></div><button type="button" data-v108-setting="language">'+tr("تغییر زبان","Change language")+'</button></section><section class="v108-settings-card"><span class="v108-settings-icon">↥</span><div><b>'+tr("پشتیبان و بازیابی","Backup & recovery")+'</b><small>'+tr("خروجی کامل اطلاعات و بازیابی امن","Export all records and safely restore a backup")+'</small></div><button type="button" data-v108-setting="export">'+tr("ساخت پشتیبان","Create backup")+'</button><button type="button" data-v108-setting="restore">'+tr("بازیابی پشتیبان","Restore backup")+'</button></section><section class="v108-settings-card"><span class="v108-settings-icon">☁</span><div><b>'+tr("حساب و فضای ابری","Account & cloud")+'</b><small>'+tr("ورود، وضعیت اتصال و همگام‌سازی دستگاه‌ها","Sign-in, connection and device sync")+'</small></div><button type="button" data-v108-setting="cloud">'+tr("بازکردن فضای ابری","Open cloud space")+'</button></section><section class="v108-settings-card"><span class="v108-settings-icon">ⓘ</span><div><b>'+tr("راهنما و پشتیبانی","Help & support")+'</b><small>'+tr("راهنمای استفاده، نگهداری داده و گزارش مشکل","Usage, data safety and issue reporting")+'</small></div><p>'+tr("اطلاعات آزمون و مطالعه روی همین دستگاه ذخیره می‌شود و همگام‌سازی ابری فقط با حساب تأییدشده فعال است. پیش از بازیابی، پشتیبان فعلی را دریافت کن.","Study records remain on this device; cloud sync requires an approved account. Export a backup before restoring.")+'</p></section></div></section>';
    all("[data-v108-setting]",panel).forEach(button=>button.addEventListener("click",()=>{
      const action=button.dataset.v108Setting;
      if(action==="theme")$("themeMode")?.click();
      if(action==="font")$("osFontToggle")?.click();
      if(action==="language"){const toggle=$("osLanguageToggleV98")||$("languageToggleV98");if(toggle)toggle.click();else toast(tr("کنترل زبان در این نسخه در دسترس نیست.","Language control is unavailable in this build."));}
      if(action==="export")$("sExport")?.click();
      if(action==="restore")$("sRestore")?.click();
      if(action==="cloud")$("sosCloudPill")?.click();
    }));
  }
  function openProfile() { go("settings"); }

  function mountExternalTestShortcut(){
    const sidebar=$("sidebarPanel");if(!sidebar||$("v108ExternalTestShortcut"))return;
    const button=document.createElement("button");button.type="button";button.id="v108ExternalTestShortcut";button.className="v108-external-test-shortcut";
    button.innerHTML='<span aria-hidden="true">＋</span><span>'+tr("ثبت آزمون خارجی","Register an external test")+'</span>';
    const daily=one("#dailyTestPanel",sidebar);if(daily)daily.insertAdjacentElement("afterend",button);else sidebar.prepend(button);
    button.addEventListener("click",()=>{
      if(document.body.classList.contains("study-os-active-v63")){go("manual");return;}
      $("studyOSBtn")?.click();setTimeout(()=>go("manual"),90);
    });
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
    else if(route==="settings" && !one(".v108-settings",$("sPanel")))renderSettings();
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
      const notice=$("v106Notifications"), profile=$("v106Profile"), cloud=$("v133Cloud"), management=$("v133Management");
      if(notice){notice.title=tr("نمای کلی امروز","Today at a glance");notice.setAttribute("aria-label",notice.title);}
      if(profile){profile.title=tr("تنظیمات و پشتیبانی","Settings and support");profile.setAttribute("aria-label",profile.title);}
      if(cloud){cloud.title=tr("فضای ابری و همگام‌سازی","Cloud space & sync");cloud.setAttribute("aria-label",cloud.title);}
      if(management){management.title=tr("مدیریت سامانه","System management");management.setAttribute("aria-label",management.title);}
      if(route==="home") { const p=$("sPanel");if(p)p.innerHTML="";queue(); }
      else if(route==="library")renderLibrary();
      else if(route==="settings")renderSettings();
    });
    window.addEventListener("storage",event=>{if(event.key===STUDY_KEY||event.key===EXAM_KEY)queue();});
    document.addEventListener("study-os-external-tests-updated",queue);
    document.addEventListener("study-os-cloud-sync-complete",queue);
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){stopLiveTimers();return;}
      updateClock();refreshDashboard();startLiveTimers();queue();
    });
  }
  function buildRailRefresh(){ $("v106Rail")?.remove();buildRail();setActive(route==="native"?nav.find(x=>x.tab===selectedTab())?.id||route:route); }
  function boot() {
    buildTopbar();buildRail();mountExternalTestShortcut();observe();updateClock();startLiveTimers();
    // v137: capture topbar actions at document level so later UI layers cannot swallow them.
    document.addEventListener("click",event=>{
      const button=event.target?.closest?.("#v133Cloud, #v133Management");
      if(!button)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      go(button.id==="v133Cloud"?"cloud":"admin");
    },true);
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
    const start=()=>{
      if(API)API.setTab("dash");
      route="home";setActive("home");setPageTheme("home");
      const launch=$("studyOSBtn");
      if(launch && !document.body.classList.contains("study-os-active-v63"))launch.click();
      else queue();
    };
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(start),{once:true});
    else requestAnimationFrame(start);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
  window.StudyOSDashboardV106={go,refresh:queue,getStats:getStats};
})();