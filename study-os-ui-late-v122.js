/* Preserved inline controller: study-os-v84-theme-portal-sync */

(()=>{
  const study=document.getElementById('studyOS');
  const portal=document.getElementById('studyNavPortalV67');
  if(!study||!portal)return;
  const keys=['--shell-bg','--shell-card','--shell-ink','--shell-muted','--shell-line','--shell-accent','--shell-accent-soft','--os-bg','--os-panel','--os-panel-2','--os-text','--os-muted','--os-line','--os-purple','--os-blue','--os-pink'];
  const sync=()=>{
    const cs=getComputedStyle(study);
    for(const key of keys){const value=cs.getPropertyValue(key).trim();if(value)portal.style.setProperty(key,value);}
    portal.classList.toggle('sos-nav-dark',study.classList.contains('darkish'));
  };
  sync();
  try{new MutationObserver(sync).observe(study,{attributes:true,attributeFilter:['class','style']});}catch(e){}
  document.getElementById('themeMode')?.addEventListener('click',()=>requestAnimationFrame(sync));
})();

;
/* Preserved inline controller: study-os-v89-device-profile-picker-move */

(()=>{
 const profile=window.StudyOSDeviceProfileV85;
 const picker=document.getElementById('deviceProfilePickerV85');
 if(!picker)return;
 const toggle=picker.querySelector('.device-profile-toggle-v85');
 const menu=picker.querySelector('.device-profile-menu-v85');
 if(!toggle||!menu)return;
 const setExpanded=value=>toggle.setAttribute('aria-expanded',String(!!value));
 const close=()=>{menu.hidden=true;setExpanded(false)};
 const open=()=>{menu.hidden=false;setExpanded(true)};
 toggle.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();menu.hidden?open():close();});
 menu.addEventListener('click',ev=>{
  const option=ev.target.closest('[data-device-profile-v85]');
  if(!option)return;
  const mode=option.getAttribute('data-device-profile-v85');
  if(profile&&typeof profile.setMode==='function')profile.setMode(mode);
  close();
  try{window.dispatchEvent(new Event('resize'));}catch(e){}
 });
 document.addEventListener('click',ev=>{if(!picker.contains(ev.target))close();});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!menu.hidden){close();toggle.focus();}});
 window.addEventListener('orientationchange',close,{passive:true});
 document.getElementById('deviceProfileReselectV90')?.addEventListener('click',ev=>{
  ev.preventDefault();
  if(profile&&typeof profile.reopenPicker==='function')profile.reopenPicker();
  close();
  requestAnimationFrame(()=>toggle.click());
 });
 const answerActions=document.querySelector('.answer-app-actions-v63');
 const studyActions=document.querySelector('#studyOS .os-top-actions');
 const answerAnchor=document.getElementById('themeToggle');
 const studyAnchor=document.getElementById('osPrismSettings');
 let lastInStudy=null;
 function placeInActiveHeader(){
  const inStudy=document.body.classList.contains('study-os-active-v63');
  const target=inStudy?studyActions:answerActions;
  const anchor=inStudy?studyAnchor:answerAnchor;
  if(!target)return;
  if(lastInStudy!==inStudy || picker.parentElement!==target){
   close();
   target.insertBefore(picker,anchor&&anchor.parentElement===target?anchor:null);
   lastInStudy=inStudy;
  }
 }
 placeInActiveHeader();
 try{new MutationObserver(placeInActiveHeader).observe(document.body,{attributes:true,attributeFilter:['class']});}catch(e){}
 if(profile&&typeof profile.refresh==='function')profile.refresh();
})();

;