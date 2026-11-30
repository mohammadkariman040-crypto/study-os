/* Study OS v115 corrective controller. */
(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const removeLighting=()=>{
  ['osPrismPowerToggle','osMotionToggle','osPrismSettingsToggle','osPrismSettings','answerPrismPowerToggle','answerPrismMotionToggle','answerPrismSettingsToggle'].forEach(id=>$(id)?.remove());
  document.querySelectorAll('.answer-rgb-icon-v63,.answer-prism-power-v65,.answer-prism-motion-v65').forEach(el=>el.remove());
  document.documentElement.classList.remove('rgb-v63-active','ambient-motion-enabled','ambient-motion-user-on');
  document.documentElement.classList.add('prism-power-off-v65','ambient-motion-off');
  document.querySelectorAll('.rgb-test-surface-v63').forEach(el=>el.classList.remove('rgb-test-surface-v63'));
 };
 removeLighting();
 const root=$('studyOS');
 if(root){
  const bar=root.querySelector('.os-topbar'),peek=$('osTopbarPeekV65'),scrollers=[root,...root.querySelectorAll('.scontent,[data-scroll-container]')];
  const last=new WeakMap();let timer=0,hidden=false;
  const reveal=()=>{clearTimeout(timer);hidden=false;root.classList.remove('os-topbar-hidden-v114','os-topbar-hidden-v65');};
  const conceal=()=>{if(!document.body.classList.contains('study-os-active-v63')||!bar||bar.matches(':hover')||bar.contains(document.activeElement)||root.classList.contains('v108-focus-active'))return;hidden=true;root.classList.add('os-topbar-hidden-v114','os-topbar-hidden-v65');};
  const onScroll=el=>{const y=Number(el.scrollTop)||0,prev=last.has(el)?last.get(el):y,delta=y-prev;last.set(el,y);if(y<20||delta<-2)reveal();else if(delta>2){clearTimeout(timer);timer=setTimeout(conceal,140);}};
  scrollers.forEach(el=>{last.set(el,Number(el.scrollTop)||0);el.addEventListener('scroll',()=>onScroll(el),{passive:true});});
  const pageScroller=document.scrollingElement||document.documentElement;last.set(pageScroller,Number(pageScroller.scrollTop)||0);window.addEventListener('scroll',()=>onScroll(pageScroller),{passive:true});
  bar?.addEventListener('pointerenter',reveal);bar?.addEventListener('focusin',reveal);peek?.addEventListener('pointerenter',reveal);peek?.addEventListener('click',reveal);
  document.addEventListener('pointermove',ev=>{if(ev.clientY<8&&hidden)reveal();},{passive:true});
 }
 const applyLocale=()=>{const rtl=document.documentElement.dir==='rtl';const root=$('studyOS');if(root)root.dataset.layoutDirection=rtl?'rtl':'ltr';document.querySelectorAll('#studyOS,#studyOS .scontent,#studyOS .os-topbar,.v106-rail,.v106-modal-card,#answerWorkspace,.answer-app-header-wrap-v63,.answer-app-actions-v63,#sidebarPanel,#subtestManager,.answer-fullscreen-topbar-v75,.device-profile-menu-v85').forEach(el=>{el.dir=rtl?'rtl':'ltr';});const rail=document.querySelector('.v106-rail');if(rail&&matchMedia('(min-width:901px)').matches){rail.style.right='13px';rail.style.left='auto';}};
 document.addEventListener('studyos:language-changed',applyLocale);applyLocale();
 const observer=new MutationObserver(removeLighting);observer.observe(document.body,{childList:true,subtree:true});window.addEventListener('load',()=>setTimeout(()=>observer.disconnect(),3500),{once:true});
})();
