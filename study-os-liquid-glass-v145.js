/* v144 Liquid Glass: on by default, persistent opt-out in Settings. */
(()=>{"use strict";
const KEY="studyOS.liquidGlass.v145",CLS="study-liquid-glass-v144",root=document.documentElement;
const read=()=>{try{return localStorage.getItem(KEY)!=="off"}catch(_){return true}};
const apply=on=>{root.classList.toggle(CLS,!!on);document.querySelectorAll("[data-v144-liquid-toggle]").forEach(b=>{b.setAttribute("aria-pressed",on?"true":"false");b.setAttribute("aria-label",on?"غیرفعال‌کردن ظاهر شیشه‌ای":"فعال‌کردن ظاهر شیشه‌ای");const s=b.querySelector("[data-v144-liquid-state]");if(s)s.textContent=on?"روشن":"خاموش"})};
const card=()=>{const grid=document.querySelector("#sPanel .v108-settings-grid");if(!grid||grid.querySelector("[data-v144-liquid-card]"))return;
const el=document.createElement("section");el.className="v108-settings-card v144-liquid-setting-card";el.setAttribute("data-v144-liquid-card","");
el.innerHTML='<span class="v108-settings-icon" aria-hidden="true">◈</span><div><b>Liquid Glass</b><small>ظاهر شیشه‌ای و شفاف در سراسر Study OS</small></div><button type="button" class="v144-liquid-toggle" data-v144-liquid-toggle aria-pressed="true"><span data-v144-liquid-state>روشن</span></button><small class="v144-liquid-description">شفافیت چندلایه، محوشدگی متعادل، عمق بصری و انعکاس‌های ظریف؛ بدون تغییر در داده‌ها یا چیدمان بخش‌ها.</small>';
grid.insertBefore(el,grid.firstChild);apply(read())};
const start=()=>{apply(read());card();const p=document.getElementById("sPanel");if(p&&"MutationObserver"in window)new MutationObserver(card).observe(p,{childList:true,subtree:true});
document.addEventListener("click",e=>{const b=e.target&&e.target.closest?e.target.closest("[data-v144-liquid-toggle]"):null;if(!b)return;const on=!root.classList.contains(CLS);try{localStorage.setItem(KEY,on?"on":"off")}catch(_){}apply(on)})};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();