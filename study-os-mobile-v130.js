/* Study OS v130 — native-feeling mobile navigation with cloud access. */
(() => {
"use strict";
if(window.__studyOSMobileV130)return;window.__studyOSMobileV128=true;
const app=window.StudyOSDashboardV106;if(!app||typeof app.go!=="function")return;
const fa=()=>((document.documentElement.lang||"fa").toLowerCase().startsWith("fa"));
const items=[
{id:"home",icon:"⌂",fa:"خانه",en:"Home",df:"نمای کلی و وضعیت امروز",de:"Overview and today's progress"},
{id:"test",icon:"▣",fa:"مرکز آزمون",en:"Test center",df:"آزمون و پاسخ‌برگ",de:"Tests and answer sheets"},
{id:"planner",icon:"▦",fa:"برنامه‌ریزی",en:"Planner",df:"برنامه مطالعه",de:"Study plans"},
{id:"library",icon:"▤",fa:"کتابخانه",en:"Library",df:"کتاب‌ها و منابع",de:"Books and resources"},
{id:"review",icon:"✦",fa:"مرور",en:"Review",df:"مرور و یادگیری",de:"Review and learning"},
{id:"calendar",icon:"▧",fa:"تقویم",en:"Calendar",df:"روزها و برنامه‌ها",de:"Dates and schedule"},
{id:"tasks",icon:"☷",fa:"کارها",en:"Tasks",df:"فهرست کارها",de:"Your task list"},
{id:"stopwatch",icon:"◷",fa:"زمان‌سنج",en:"Timer",df:"زمان مطالعه",de:"Study timer"},
{id:"reports",icon:"▥",fa:"گزارش‌ها",en:"Reports",df:"پیشرفت و آمار",de:"Progress and insights"},
{id:"assistant",icon:"✧",fa:"دستیار هوشمند",en:"AI assistant",df:"کمک و راهنمایی",de:"Help and guidance"},
{id:"settings",icon:"⚙",fa:"تنظیمات",en:"Settings",df:"ظاهر و پشتیبانی",de:"Appearance and support"},
{id:"cloud",icon:"☁",fa:"فضای ابری",en:"Cloud space",df:"همگام‌سازی و حساب کاربری",de:"Sync and account"}];
const $=id=>document.getElementById(id), title=x=>fa()?x.fa:x.en;let focusBefore=null;
function render(q){const grid=$("v128MobileGrid");if(!grid)return;const needle=String(q||"").trim().toLocaleLowerCase();const shown=items.filter(x=>!needle||[x.fa,x.en,x.df,x.de].join(" ").toLocaleLowerCase().includes(needle));grid.innerHTML=shown.map(x=>'<button type="button" class="v128-mobile-destination" data-v128-route="'+x.id+'"><span class="v128-mobile-destination-icon" aria-hidden="true">'+x.icon+'</span><span class="v128-mobile-destination-copy"><b>'+title(x)+'</b><small>'+(fa()?x.df:x.de)+'</small></span><span class="v128-mobile-destination-arrow" aria-hidden="true">↗</span></button>').join("");grid.querySelectorAll("[data-v128-route]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.v128Route;close();if(id==="cloud"){const pill=$("sosCloudPill");if(pill)pill.click();else app.go(id);}else app.go(id);}));$("v128MobileEmpty").hidden=shown.length>0;}
function close(){const layer=$("v128MobileNav");if(!layer)return;layer.hidden=true;document.body.classList.remove("v128-mobile-nav-open");if(focusBefore?.focus)focusBefore.focus();}
function open(){const layer=$("v128MobileNav");if(!layer)return;focusBefore=document.activeElement;layer.hidden=false;document.body.classList.add("v128-mobile-nav-open");const input=$("v128MobileSearch");if(input){input.value="";render("");requestAnimationFrame(()=>input.focus());}}
function boot(){if($("v128MobileNav"))return;
const fab=document.createElement("button");fab.type="button";fab.id="v128MobileLauncher";fab.className="v128-mobile-launcher";fab.setAttribute("aria-label",fa()?"بازکردن ناوبری":"Open navigation");fab.setAttribute("aria-controls","v128MobileNav");fab.innerHTML='<span aria-hidden="true">⌘</span><small>'+(fa()?"بخش‌ها":"Explore")+'</small>';
const layer=document.createElement("div");layer.id="v128MobileNav";layer.className="v128-mobile-nav";layer.hidden=true;
layer.innerHTML='<div class="v128-mobile-scrim" data-v128-close></div><section class="v128-mobile-sheet" role="dialog" aria-modal="true" aria-labelledby="v128MobileTitle"><div class="v128-mobile-sheet-handle"></div><header class="v128-mobile-sheet-head"><div><small class="v128-mobile-eyebrow">'+(fa()?"فضای مطالعه":"YOUR WORKSPACE")+'</small><h2 id="v128MobileTitle">'+(fa()?"کجا می‌خواهی بروی؟":"Where would you like to go?")+'</h2></div><button type="button" class="v128-mobile-close" data-v128-close aria-label="'+(fa()?"بستن":"Close")+'">×</button></header><label class="v128-mobile-search"><span aria-hidden="true">⌕</span><input id="v128MobileSearch" type="search" autocomplete="off" placeholder="'+(fa()?"جست‌وجوی بخش‌ها…":"Find a section…")+'" aria-label="'+(fa()?"جست‌وجوی بخش‌ها":"Find a section")+'"></label><div id="v128MobileGrid" class="v128-mobile-grid"></div><p id="v128MobileEmpty" class="v128-mobile-empty" hidden>'+(fa()?"بخشی پیدا نشد":"No matching section")+'</p><footer class="v128-mobile-sheet-foot"><img src="study-os-four-drops.svg?v=120" alt="" width="23" height="23"><span>Study OS</span><small>'+(fa()?"همه‌چیز در دسترس، بدون شلوغی":"Everything within reach")+'</small></footer></section>';
document.body.append(fab,layer);fab.addEventListener("click",open);layer.addEventListener("click",e=>{if(e.target.closest("[data-v128-close]"))close();});$("v128MobileSearch").addEventListener("input",e=>render(e.target.value));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!layer.hidden)close();if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"&&matchMedia("(max-width:900px)").matches){e.preventDefault();open();}});
document.addEventListener("studyos:language-changed",()=>{fab.setAttribute("aria-label",fa()?"بازکردن ناوبری":"Open navigation");fab.querySelector("small").textContent=fa()?"بخش‌ها":"Explore";if(!layer.hidden){$("v128MobileTitle").textContent=fa()?"کجا می‌خواهی بروی؟":"Where would you like to go?";$("v128MobileSearch").placeholder=fa()?"جست‌وجوی بخش‌ها…":"Find a section…";render($("v128MobileSearch").value);}});
render("");}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();