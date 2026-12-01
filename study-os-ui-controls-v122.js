/* Preserved inline controller: study-os-v60-prism-controls */

(()=>{
 const root=document.documentElement;
 const $=id=>document.getElementById(id);
 const keys={mode:'pasokhBargPrismModeV60',strength:'pasokhBargPrismStrengthV60',speed:'pasokhBargPrismSpeedV60'};
 const mode=$('osPrismMode'),strength=$('osPrismStrength'),speed=$('osPrismSpeed');
 const modeBtn=$('osPrismSettingsToggle'),panel=$('osPrismSettings');
 if(!mode||!strength||!speed||!modeBtn||!panel)return;
 const read=(key,fallback)=>{try{const v=localStorage.getItem(key);return v===null?fallback:v}catch(e){return fallback}};
 const setOutput=(el,value)=>{const o=$(el);if(o)o.textContent=value};
 function apply(){
   const m=['spectrum','aurora','wave','pulse','static'].includes(mode.value)?mode.value:'spectrum';
   const st=Math.max(10,Math.min(100,Number(strength.value)||78));
   const sp=Math.max(4,Math.min(60,Number(speed.value)||18));
   root.dataset.prismModeV60=m;
   root.style.setProperty('--prism-strength-v60',String(st/100));
   root.style.setProperty('--prism-speed-v60',sp+'s');
   setOutput('osPrismStrengthValue',new Intl.NumberFormat('en-US').format(st)+'٪');
   setOutput('osPrismSpeedValue',new Intl.NumberFormat('en-US').format(sp)+'ث');
   try{localStorage.setItem(keys.mode,m);localStorage.setItem(keys.strength,String(st));localStorage.setItem(keys.speed,String(sp))}catch(e){}
 }
 mode.value=read(keys.mode,'spectrum');strength.value=read(keys.strength,'78');speed.value=read(keys.speed,'18');apply();
 [mode,strength,speed].forEach(el=>el.addEventListener('input',apply));
 function close(){panel.hidden=true;modeBtn.setAttribute('aria-expanded','false')}
 modeBtn.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;modeBtn.setAttribute('aria-expanded',String(open));if(open)mode.focus()});
 document.addEventListener('pointerdown',ev=>{if(panel.hidden)return;if(!panel.contains(ev.target)&&!modeBtn.contains(ev.target))close()});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!panel.hidden){close();modeBtn.focus()}});
})();

;
/* Preserved inline controller: study-os-v61-hover-rgb-settings */

(()=>{
 const root=document.documentElement, $=id=>document.getElementById(id), surface=$('studyOS');
 const palette=$('osPrismPaletteV61'),hover=$('osPrismHoverV61'),lift=$('osPrismLiftV61');
 const strength=$('osPrismStrength'),speed=$('osPrismSpeed'),mode=$('osPrismMode');
 if(!surface||!palette||!hover||!lift||!strength||!speed||!mode)return;
 const keys={palette:'pasokhBargPrismPaletteV61',hover:'pasokhBargPrismHoverV61',lift:'pasokhBargPrismLiftV61'};
 const colors={
  spectrum:['#54dfe0','#5c9cff','#a77cff','#ed82bf','#f1c278'],
  ocean:['#48dfd0','#43b8eb','#4b88ff','#788af2','#83d7ee'],
  nebula:['#69bcf4','#7c80ff','#a66bf0','#df83ce','#f1a1bd'],
  sunset:['#f5bd68','#ef8d77','#e77db2','#a786ee','#6eaeef'],
  mint:['#70dfb9','#55cbd0','#64a8f2','#8d99ef','#b4e2de']
 };
 const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};
 const fa=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
 function applyPalette(){
  const name=colors[palette.value]?palette.value:'spectrum';
  root.dataset.prismPaletteV61=name;
  colors[name].forEach((c,i)=>surface.style.setProperty(`--prism-c${i+1}-v61`,c));
  try{localStorage.setItem(keys.palette,name)}catch(e){}
 }
 function applyHover(){
  const value=['off','soft','vivid'].includes(hover.value)?hover.value:'soft';
  const px=Math.max(0,Math.min(6,Number(lift.value)||0));
  const liftPx=value==='off'?0:px;
  const boost=value==='vivid'?.32:value==='soft'?.16:0;
  const halo=value==='vivid'?.24:value==='soft'?.12:0;
  const scale=value==='vivid'?'1.004':value==='soft'?'1.002':'1';
  root.dataset.prismHoverV61=value;
  surface.style.setProperty('--prism-hover-lift-v61',liftPx+'px');
  surface.style.setProperty('--prism-hover-boost-v61',String(boost));
  surface.style.setProperty('--prism-hover-halo-v61',String(halo));
  surface.style.setProperty('--prism-hover-scale-v61',scale);
  lift.disabled=value==='off';
  const output=$('osPrismLiftValueV61');if(output)output.textContent=fa(px)+'px';
  try{localStorage.setItem(keys.hover,value);localStorage.setItem(keys.lift,String(px))}catch(e){}
 }
 function updatePreset(){
  const current={mode:mode.value,palette:palette.value,strength:Number(strength.value),speed:Number(speed.value),hover:hover.value,lift:Number(lift.value)};
  const defs={calm:{mode:'aurora',palette:'ocean',strength:50,speed:30,hover:'soft',lift:1.5},balanced:{mode:'spectrum',palette:'spectrum',strength:75,speed:18,hover:'soft',lift:3},vivid:{mode:'wave',palette:'nebula',strength:95,speed:10,hover:'vivid',lift:4.5}};
  let active='';
  for(const [name,d] of Object.entries(defs))if(Object.keys(d).every(k=>current[k]===d[k])){active=name;break}
  document.querySelectorAll('[data-prism-preset-v61]').forEach(b=>b.classList.toggle('active',b.dataset.prismPresetV61===active));
 }
 function dispatchInput(el){el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
 function setPreset(name){
  const d={
   calm:{mode:'aurora',palette:'ocean',strength:50,speed:30,hover:'soft',lift:1.5},
   balanced:{mode:'spectrum',palette:'spectrum',strength:75,speed:18,hover:'soft',lift:3},
   vivid:{mode:'wave',palette:'nebula',strength:95,speed:10,hover:'vivid',lift:4.5}
  }[name];
  if(!d)return;
  mode.value=d.mode;strength.value=d.strength;speed.value=d.speed;palette.value=d.palette;hover.value=d.hover;lift.value=d.lift;
  [mode,strength,speed].forEach(dispatchInput);applyPalette();applyHover();updatePreset();
 }
 palette.value=read(keys.palette,'spectrum');hover.value=read(keys.hover,'soft');lift.value=read(keys.lift,'3');
 applyPalette();applyHover();updatePreset();
 palette.addEventListener('input',()=>{applyPalette();updatePreset()});
 hover.addEventListener('input',()=>{applyHover();updatePreset()});
 lift.addEventListener('input',()=>{applyHover();updatePreset()});
 [mode,strength,speed].forEach(el=>el.addEventListener('input',updatePreset));
 document.querySelectorAll('[data-prism-preset-v61]').forEach(b=>b.addEventListener('click',()=>setPreset(b.dataset.prismPresetV61)));
})();

;
/* Preserved inline controller: study-os-v66-guard */

(()=>{
  const study=document.getElementById('studyOS');
  if(!study)return;
  // Keep the entrance class only for its visual transition. A persistent transform
  // would make fixed descendants behave like they were attached to the scrolling panel.
  const finish=()=>study.classList.remove('study-transition-in-v63');
  if(study.classList.contains('study-transition-in-v63'))setTimeout(finish,420);
  // Recover gracefully if a browser restored the drawer as open.
  if(study.classList.contains('nav-open')){
    const toggle=document.getElementById('osNavToggle');
    toggle?.setAttribute('aria-expanded','true');
  }
})();

;
/* Preserved inline controller: study-os-v67-viewport-portal */

(()=>{
 const $=id=>document.getElementById(id),study=$('studyOS'),body=document.body,root=document.documentElement;
 if(!study||!body)return;
 root.id='studyOsPrismRootV67';
 let portal=$('studyNavPortalV67');
 if(!portal){portal=document.createElement('div');portal.id='studyNavPortalV67';body.appendChild(portal);}
 ['osNavBackdrop','osNavToggle','sTabs'].forEach(id=>{const node=$(id);if(node&&node.parentElement!==portal)portal.appendChild(node)});
 const sync=()=>{
  const navOpen=study.classList.contains('nav-open');
  const topHidden=study.classList.contains('os-topbar-hidden-v65');
  if(body.classList.contains('study-nav-open-v67')!==navOpen)body.classList.toggle('study-nav-open-v67',navOpen);
  if(body.classList.contains('study-topbar-hidden-v67')!==topHidden)body.classList.toggle('study-topbar-hidden-v67',topHidden);
 };
 sync();
 new MutationObserver(sync).observe(study,{attributes:true,attributeFilter:['class']});
 const toggle=$('osNavToggle'),close=$('osNavClose'),rail=$('sTabs');
 const nearOn=()=>body.classList.add('study-nav-edge-near-v67');
 const nearOff=()=>body.classList.remove('study-nav-edge-near-v67');
 toggle?.addEventListener('focus',nearOn);toggle?.addEventListener('blur',nearOff);
 document.addEventListener('pointermove',ev=>{
  if(!body.classList.contains('study-os-active-v63')||!matchMedia('(hover:hover) and (pointer:fine)').matches||study.classList.contains('nav-open'))return;
  if(ev.clientX>=innerWidth-22)nearOn();else if(ev.clientX<innerWidth-84)nearOff();
 },{passive:true});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&study.classList.contains('nav-open')){study.classList.remove('nav-open');body.classList.remove('study-nav-open-v67');toggle?.setAttribute('aria-expanded','false');toggle?.focus()}});
 // The existing event handlers remain attached after moving the controls into the viewport portal.
})();

;
/* Preserved inline controller: study-os-v84-portal-theme-sync */

(()=>{
  const study=document.getElementById('studyOS');
  const portal=document.getElementById('studyNavPortalV67');
  if(!study||!portal)return;
  const names=['--shell-bg','--shell-card','--shell-ink','--shell-muted','--shell-line','--shell-accent','--shell-accent-soft','--os-bg','--os-panel','--os-panel-2','--os-text','--os-muted','--os-line','--os-purple','--os-blue','--os-pink'];
  const sync=()=>{
    const cs=getComputedStyle(study);
    names.forEach(name=>{const value=cs.getPropertyValue(name).trim();if(value)portal.style.setProperty(name,value);});
    portal.classList.toggle('sos-nav-dark-v84',study.classList.contains('darkish'));
  };
  sync();
  new MutationObserver(sync).observe(study,{attributes:true,attributeFilter:['class','style']});
})();

;
/* Preserved inline controller: study-os-v73-prism-visibility-controller */

(()=>{
 const root=document.documentElement;
 const selector=[
  '#studyOS .os-card',
  '#studyOS .review-stat-v53',
  '#studyOS .review-subject-v53',
  '#studyOS .review-book-v53',
  '#studyOS .review-chapter-v53',
  '#studyOS .review-question-v53',
  '.rgb-test-surface-v63'
 ].join(',');
 const seen=new WeakSet();
 let sequence=0;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const io=('IntersectionObserver' in window)?new IntersectionObserver(entries=>{
  for(const entry of entries){
   const el=entry.target;
   if(entry.isIntersecting){
    el.classList.add('prism-visible-v73');
    if(!el.dataset.prismDelayV73){
     const speed=parseFloat(getComputedStyle(root).getPropertyValue('--prism-speed-v63'))||18;
     const delay=-((sequence++%7)/7)*speed;
     el.dataset.prismDelayV73='1';
     el.style.setProperty('--prism-delay-v73',delay.toFixed(2)+'s');
    }
   }else{
    el.classList.remove('prism-visible-v73');
   }
  }
 },{root:null,rootMargin:'110px 0px',threshold:0.01}):null;
 function collect(){
  document.querySelectorAll(selector).forEach(el=>{
   if(seen.has(el))return;
   seen.add(el);
   if(io)io.observe(el);else el.classList.add('prism-visible-v73');
  });
 }
 collect();
 const mo=new MutationObserver(()=>collect());
 mo.observe(document.body,{childList:true,subtree:true});
 // Resize/visibility changes can make a previously hidden workspace visible.
 document.addEventListener('click',()=>requestAnimationFrame(collect),true);
 document.addEventListener('transitionend',()=>requestAnimationFrame(collect),true);
 window.addEventListener('resize',()=>requestAnimationFrame(collect),{passive:true});
 if(reduce?.matches){
  // Respect the operating-system preference unless the user explicitly enabled
  // the site's motion control (ambient-motion-enabled is the explicit opt-in).
  const sync=()=>root.classList.contains('ambient-motion-enabled');
  reduce.addEventListener?.('change',()=>{if(!sync())root.classList.add('ambient-motion-off')});
 }
})();

;
/* Preserved inline controller: study-os-v63-atelier-controls */

(()=>{
 const $=id=>document.getElementById(id),root=document.documentElement,study=$('studyOS');
 const panel=$('osPrismSettings'),studyBtn=$('osPrismSettingsToggle'),testBtn=$('answerPrismSettingsToggle'),motionBtn=$('osMotionToggle'),testMotionBtn=$('answerPrismMotionToggle');
 const mode=$('osPrismMode'),palette=$('osPrismPaletteV61'),strength=$('osPrismStrength'),speed=$('osPrismSpeed'),hover=$('osPrismHoverV61'),lift=$('osPrismLiftV61');
 const thickness=$('osPrismThicknessV63'),glow=$('osPrismGlowV63');
 if(!panel||!studyBtn||!testBtn||!mode||!palette||!strength||!speed||!hover||!lift)return;
 const storage={palette:'pasokhBargPrismPaletteV63',custom:'pasokhBargPrismCustomV63',thickness:'pasokhBargPrismThicknessV63',glow:'pasokhBargPrismGlowV63'};
 const palettes={
  spectrum:['#4bded8','#579bfa','#9278ed','#dd83c8','#f0b676'],
  ocean:['#39d9c4','#31b9e9','#507dff','#7c8df2','#a2ddf6'],
  aurora:['#9edb74','#48d2b2','#43b8d6','#8e91f4','#c79af2'],
  nebula:['#55b9f1','#7378ee','#a26deb','#dc80c7','#f0a0b7'],
  sunset:['#f5b45d','#ef856d','#e36fa4','#a27ae8','#6eaae8'],
  mint:['#73e2b6','#4fcbd0','#5daee5','#829bf1','#b2dbd2'],
  ice:['#a8f4f2','#7eddeb','#73b6f3','#a8a1f3','#d1c4fa'],
  rose:['#ff9dbb','#f07da5','#c97adb','#9f86f5','#7ba8f0'],
  emerald:['#7ee6a8','#45d6b5','#3bbcc6','#62a5d5','#96c0ed'],
  amber:['#ffd07a','#f4a65e','#e98773','#c47f9c','#9a91d9'],
  cyber:['#4de2ff','#527bff','#9a5cff','#f05ac9','#ff8d6e'],
  mono:['#cad5e4','#95a8c2','#8b9bb8','#c4badf','#d5c6c9']
 };
 const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};
 const write=(k,v)=>{try{localStorage.setItem(k,String(v))}catch(e){}};
 const fa=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(n);
 const ids=['osPrismCustom1V63','osPrismCustom2V63','osPrismCustom3V63','osPrismCustom4V63','osPrismCustom5V63'];
 const customInputs=ids.map($);
 let customColors=(()=>{try{const a=JSON.parse(read(storage.custom,'null'));return Array.isArray(a)&&a.length===5?a:['#4bded8','#579bfa','#9278ed','#dd83c8','#f0b676']}catch(e){return ['#4bded8','#579bfa','#9278ed','#dd83c8','#f0b676']}})();
 customInputs.forEach((el,i)=>{if(el)el.value=customColors[i]});
 function colorsNow(){return palette.value==='custom'?customColors:(palettes[palette.value]||palettes.spectrum)}
 function syncTheme(){
  if(!study)return;
  const cs=getComputedStyle(study);
  for(const [from,to] of [['--os-panel','--prism-ui-panel'],['--os-panel-2','--prism-ui-panel2'],['--os-text','--prism-ui-text'],['--os-muted','--prism-ui-muted'],['--os-line','--prism-ui-line']])panel.style.setProperty(to,cs.getPropertyValue(from).trim()||'');
 }
 function apply(){
  const colors=colorsNow(),st=Math.max(5,Math.min(100,Number(strength.value)||70)),sp=Math.max(4,Math.min(60,Number(speed.value)||18));
  const th=Math.max(.6,Math.min(2.8,Number(thickness?.value)||1.4)),gl=Math.max(0,Math.min(100,Number(glow?.value)||0));
  const hv=['off','soft','vivid'].includes(hover.value)?hover.value:'soft',px=Math.max(0,Math.min(6,Number(lift.value)||0));
  root.classList.add('rgb-v63-active');root.dataset.prismModeV60=['spectrum','aurora','wave','pulse','static'].includes(mode.value)?mode.value:'spectrum';
  colors.forEach((c,i)=>{root.style.setProperty(`--prism-c${i+1}-v63`,c);study?.style.setProperty(`--prism-c${i+1}-v63`,c)});
  root.style.setProperty('--prism-strength-v63',String(st/100));root.style.setProperty('--prism-speed-v63',sp+'s');root.style.setProperty('--prism-border-v63',th+'px');root.style.setProperty('--prism-glow-v63',String(gl/100));root.style.setProperty('--prism-lift-v63',px+'px');
  // Keep legacy hover variables in sync, while the v63 rules own the visual treatment.
  root.dataset.prismHoverV61=hv;study?.style.setProperty('--prism-hover-lift-v61',(hv==='off'?0:px)+'px');study?.style.setProperty('--prism-hover-boost-v61',String(gl/100));study?.style.setProperty('--prism-hover-halo-v61',String(gl/100));
  const outs=[['osPrismStrengthValue',fa(st)+'٪'],['osPrismSpeedValue',fa(sp)+'ث'],['osPrismLiftValueV61',fa(px)+'px'],['osPrismThicknessValueV63',fa(th)],['osPrismGlowValueV63',fa(gl)+'٪']];outs.forEach(([id,v])=>{const el=$(id);if(el)el.textContent=v});
  if(thickness)thickness.value=String(th);if(glow)glow.value=String(gl);
  const det=$('osPrismCustomDetailsV63');if(det)det.hidden=palette.value!=='custom';
  document.querySelectorAll('[data-prism-preset-v61]').forEach(b=>b.classList.toggle('active',false));
  write('pasokhBargPrismModeV60',mode.value);write('pasokhBargPrismStrengthV60',st);write('pasokhBargPrismSpeedV60',sp);write(storage.palette,palette.value);write(storage.custom,JSON.stringify(customColors));write(storage.thickness,th);write(storage.glow,gl);write('pasokhBargPrismHoverV61',hv);write('pasokhBargPrismLiftV61',px);
 }
 function syncMotion(){if(!motionBtn)return;const on=motionBtn.getAttribute('aria-pressed')==='true';if(testMotionBtn){testMotionBtn.setAttribute('aria-pressed',String(on));testMotionBtn.textContent=on?'≈':'·';testMotionBtn.title=on?'حرکت نور: روشن':'حرکت نور: خاموش';}}
 function placePanel(anchor){
  syncTheme();panel.style.position='fixed';panel.style.transformOrigin=anchor===testBtn?'top right':'top left';
  const r=anchor.getBoundingClientRect(),w=Math.min(330,innerWidth-20);let left=Math.max(10,Math.min(innerWidth-w-10,r.left));
  if(r.left>innerWidth*.52)left=Math.max(10,Math.min(innerWidth-w-10,r.right-w));
  panel.style.left=left+'px';panel.style.right='auto';
  const h=Math.min(panel.scrollHeight,innerHeight-90);let top=r.bottom+10;if(top+h>innerHeight-10)top=Math.max(10,r.top-h-10);panel.style.top=top+'px';
 }
 function syncButtons(open){studyBtn.setAttribute('aria-expanded',String(open));testBtn.setAttribute('aria-expanded',String(open));}
 function openPanel(anchor){panel.hidden=false;syncButtons(true);placePanel(anchor);}
 function closePanel(){panel.hidden=true;syncButtons(false);}
 // Re-parent the single panel so it remains available from both workspaces.
 if(panel.parentElement!==document.body)document.body.appendChild(panel);
 // The previous panel listener is retained for the Study OS button; mirror its state and placement.
 studyBtn.addEventListener('click',()=>requestAnimationFrame(()=>{const opened=!panel.hidden;syncButtons(opened);if(opened)placePanel(studyBtn)}));
 testBtn.addEventListener('click',()=>{const alreadyOpen=testBtn.getAttribute('aria-expanded')==='true';if(alreadyOpen)closePanel();else openPanel(testBtn)});
 document.addEventListener('pointerdown',ev=>{
  const t=ev.target;if(panel.contains(t)||studyBtn.contains(t)||testBtn.contains(t))return;
  if(!panel.hidden)closePanel();
 },true);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!panel.hidden){closePanel();testBtn.blur();studyBtn.blur()}});
 window.addEventListener('resize',()=>{if(!panel.hidden){const anchor=getComputedStyle(study).display!=='none'?studyBtn:testBtn;placePanel(anchor)}});
 const motionOn=()=>{motionBtn?.click();syncMotion()};testMotionBtn?.addEventListener('click',motionOn);motionBtn?.addEventListener('click',()=>requestAnimationFrame(syncMotion));syncMotion();
 // Load the extended palette/settings after the legacy controllers, then apply a single authoritative state.
 const savedPalette=read(storage.palette,read('pasokhBargPrismPaletteV61','spectrum'));
 if(palettes[savedPalette]||savedPalette==='custom')palette.value=savedPalette;
 if(thickness)thickness.value=read(storage.thickness,'1.4');if(glow)glow.value=read(storage.glow,'35');
 const savedHover=read('pasokhBargPrismHoverV61','soft');if(['off','soft','vivid'].includes(savedHover))hover.value=savedHover;
 const savedLift=read('pasokhBargPrismLiftV61','3');lift.value=savedLift;
 const savedMode=read('pasokhBargPrismModeV60','spectrum');if(['spectrum','aurora','wave','pulse','static'].includes(savedMode))mode.value=savedMode;
 const savedStrength=read('pasokhBargPrismStrengthV60','72');strength.value=savedStrength;
 const savedSpeed=read('pasokhBargPrismSpeedV60','18');speed.value=savedSpeed;
 apply();
 [mode,palette,strength,speed,hover,lift,thickness,glow].filter(Boolean).forEach(el=>{el.addEventListener('input',apply);el.addEventListener('change',apply)});
 customInputs.forEach((el,i)=>el?.addEventListener('input',()=>{customColors[i]=el.value;palette.value='custom';apply()}));
 // Make the selected motion state visible in the test header and preserve the user's motion choice.
 if(testMotionBtn){testMotionBtn.setAttribute('aria-pressed',motionBtn?.getAttribute('aria-pressed')||'true')}
 // Attach the same rounded edge system to the key test-taking surfaces.
 const markTestSurfaces=()=>{
  document.querySelectorAll('#sidebarPanel,main>section.card,#subtestManager').forEach(el=>el.classList.add('rgb-test-surface-v63'));
 };
 markTestSurfaces();
 const watch=document.getElementById('questions');if(watch)new MutationObserver(markTestSurfaces).observe(watch,{childList:true,subtree:true});
})();

;
/* Preserved inline controller: study-os-v63-final-layout-fix */

(()=>{
 const launch=document.getElementById('studyOSBtn');
 const actions=document.querySelector('.answer-app-actions-v63');
 if(launch&&actions&&!launch.classList.contains('study-launch-inline-v63')){actions.appendChild(launch);launch.classList.add('study-launch-inline-v63');}
 // Only decorate elements that have a visible box; #answerWorkspace itself is a zero-size wrapper.
 const mark=()=>document.querySelectorAll('#sidebarPanel,#sidebarPanel .daily-test-panel,main>section.card,#subtestManager').forEach(el=>el.classList.add('rgb-test-surface-v63'));
 mark();['questions','answerKey'].forEach(id=>{const q=document.getElementById(id);if(q)new MutationObserver(mark).observe(q,{childList:true,subtree:true})});
})();

;
/* Preserved inline controller: study-os-v64-scroll-pause */

(()=>{
  const root=document.documentElement;
  let timer=0;
  const onScroll=()=>{
    root.classList.add('ui-is-scrolling');
    if(timer)clearTimeout(timer);
    timer=setTimeout(()=>{root.classList.remove('ui-is-scrolling');timer=0},150);
  };
  // Capture catches scrolling inside the sidebar, planner, question grid and the document.
  document.addEventListener('scroll',onScroll,{capture:true,passive:true});
  window.addEventListener('wheel',onScroll,{passive:true});
  window.addEventListener('touchmove',onScroll,{passive:true});
})();

;
/* Preserved inline controller: study-os-v85-device-profile */

(()=>{
  const root=document.documentElement;
  const MODE_KEY='studyOSDeviceModeManualV85';
  const CONFIRM_KEY='studyOSDeviceModeConfirmedV90';
  const validModes=['auto','desktop','tablet','phone'];
  const labels={auto:'تشخیص خودکار',desktop:'سیستم',tablet:'تبلت',phone:'گوشی'};
  const readMode=()=>{try{const v=localStorage.getItem(MODE_KEY);return validModes.includes(v)?v:'auto'}catch(e){return 'auto'}};
  const readConfirmed=()=>{try{return localStorage.getItem(CONFIRM_KEY)==='1'}catch(e){return false}};
  let selectedMode=readMode();
  let confirmed=readConfirmed()||selectedMode!=='auto';
  if(confirmed){try{localStorage.setItem(CONFIRM_KEY,'1')}catch(e){}}
  const ua=navigator.userAgent||'';
  const touch=(Number(navigator.maxTouchPoints||0)>0)||('ontouchstart' in window);
  const tabletModel=/(?:TB-[A-Z0-9]+|Lenovo\s*TB|iPad|Tablet)/i.test(ua);
  const ipadDesktop=/Macintosh/i.test(ua)&&touch;
  const mobileUA=/(?:Android.*Mobile|iPhone|iPod|Windows Phone|IEMobile)/i.test(ua);
  function detectedMode(){
    const sw=Math.max(1,Number((window.screen&&window.screen.width)||innerWidth||1));
    const sh=Math.max(1,Number((window.screen&&window.screen.height)||innerHeight||1));
    const short=Math.min(sw,sh),long=Math.max(sw,sh);
    const androidTablet=/Android/i.test(ua)&&!mobileUA&&touch&&short>=560&&long>=760;
    const dimensionTablet=/(?:Android|iPad|Tablet)/i.test(ua)&&!mobileUA&&touch&&short>=600&&long>=850;
    const isTablet=touch&&(tabletModel||ipadDesktop||(!mobileUA&&(androidTablet||dimensionTablet)));
    const isPhone=!isTablet&&(mobileUA||(touch&&short<600&&/(?:Android|iPhone|iPod|Mobile)/i.test(ua)));
    return isTablet?'tablet':isPhone?'phone':'desktop';
  }
  function applyProfile(mode, persist){
    if(validModes.includes(mode))selectedMode=mode;
    if(persist){
      try{if(selectedMode==='auto')localStorage.removeItem(MODE_KEY);else localStorage.setItem(MODE_KEY,selectedMode);localStorage.setItem(CONFIRM_KEY,'1')}catch(e){}
      confirmed=true;
    }
    const actual=selectedMode==='auto'?detectedMode():selectedMode;
    const isTablet=actual==='tablet',isPhone=actual==='phone',isDesktop=actual==='desktop';
    const portrait=window.matchMedia?window.matchMedia('(orientation: portrait)').matches:innerHeight>=innerWidth;
    const orientation=portrait?'portrait':'landscape';
    const classes=['sos-device-tablet','sos-device-phone','sos-device-desktop','sos-tablet-portrait','sos-tablet-landscape','sos-phone-portrait','sos-phone-landscape'];
    root.classList.toggle('sos-device-tablet',isTablet);
    root.classList.toggle('sos-device-phone',isPhone);
    root.classList.toggle('sos-device-desktop',isDesktop);
    root.classList.toggle('sos-tablet-portrait',isTablet&&portrait);
    root.classList.toggle('sos-tablet-landscape',isTablet&&!portrait);
    root.classList.toggle('sos-phone-portrait',isPhone&&portrait);
    root.classList.toggle('sos-phone-landscape',isPhone&&!portrait);
    root.dataset.sosDevice=actual;
    root.dataset.sosOrientation=orientation;
    root.dataset.sosMode=selectedMode;
    root.dataset.sosManual=selectedMode==='auto'?'false':'true';
    const picker=document.getElementById('deviceProfilePickerV85');
    if(picker){
      picker.dataset.deviceProfileLocked=confirmed?'true':'false';
      // Apply visibility directly to the single picker node so stronger
      // header-specific rules cannot keep it visible after it moves to Study OS.
      picker.style.setProperty('display',confirmed?'none':'inline-flex','important');
      picker.style.setProperty('visibility',confirmed?'hidden':'visible','important');
      picker.style.setProperty('pointer-events',confirmed?'none':'auto','important');
    }
    if(document.body){classes.forEach(c=>document.body.classList.toggle(c,root.classList.contains(c)));}
    document.querySelectorAll('.device-profile-menu-v85').forEach(menu=>{
      menu.querySelectorAll('[data-device-profile-v85]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.deviceProfileV85===selectedMode)));
    });
    const current=labels[selectedMode]||labels.auto;
    document.querySelectorAll('.device-profile-toggle-v85').forEach(toggle=>{
      toggle.title='چیدمان: '+current;
      toggle.setAttribute('aria-label','انتخاب چیدمان؛ وضعیت فعلی: '+current);
      toggle.dataset.currentMode=selectedMode;
    });
    try{document.dispatchEvent(new CustomEvent('studyos:deviceprofilechange',{detail:{mode:selectedMode,device:actual,orientation,manual:selectedMode!=='auto'}}));}catch(e){}
    return actual;
  }
  window.StudyOSDeviceProfileV85={
    getMode:()=>selectedMode,
    getDevice:()=>root.dataset.sosDevice,
    isConfirmed:()=>confirmed,
    setMode:mode=>applyProfile(mode,true),
    refresh:()=>applyProfile(selectedMode,false),
    reopenPicker:()=>{confirmed=false;try{localStorage.removeItem(CONFIRM_KEY)}catch(e){};applyProfile(selectedMode,false);}
  };
  applyProfile(selectedMode,false);
  let resizeQueued=false;
  const refreshSoon=()=>{if(resizeQueued)return;resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;applyProfile(selectedMode,false)});};
  window.addEventListener('resize',refreshSoon,{passive:true});
  window.addEventListener('orientationchange',()=>setTimeout(refreshSoon,180),{passive:true});
  document.addEventListener('DOMContentLoaded',refreshSoon,{once:true});
  window.addEventListener('pageshow',refreshSoon,{passive:true});
})();

;
/* Preserved inline controller: study-os-v65-edge-dock-controller */

(()=>{
 const $=id=>document.getElementById(id),study=$('studyOS'),navToggle=$('osNavToggle');
 const powerButtons=[$('osPrismPowerToggle'),$('answerPrismPowerToggle')].filter(Boolean);
 const POWER_KEY='pasokhBargPrismPowerV65';
 const POWER_ICON_SVG='<svg data-power-icon-v90 aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>';
 const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch(e){return fallback}};
 const write=(key,value)=>{try{localStorage.setItem(key,value)}catch(e){}};
 let rgbOn=read(POWER_KEY,'on')!=='off';
 function renderPowerGlyph(btn){
  if(!btn)return;
  if(!btn.querySelector('[data-power-icon-v90]'))btn.innerHTML=POWER_ICON_SVG;
  btn.classList.add('power-svg-v90');
 }
 function setPower(on,persist=true){
  rgbOn=!!on;document.documentElement.classList.toggle('prism-power-off-v65',!rgbOn);
  powerButtons.forEach(btn=>{
   btn.setAttribute('aria-pressed',String(rgbOn));
   btn.setAttribute('aria-label',rgbOn?'نورپردازی: روشن':'نورپردازی: خاموش');
   btn.title=rgbOn?'خاموش کردن نورپردازی':'روشن کردن نورپردازی';
   renderPowerGlyph(btn);
  });
  if(persist)write(POWER_KEY,rgbOn?'on':'off');
 }
 powerButtons.forEach(btn=>btn.addEventListener('click',()=>setPower(!rgbOn)));
 window.addEventListener('resize',()=>powerButtons.forEach(renderPowerGlyph),{passive:true});
 setPower(rgbOn,false);
 if(!study)return;
 const canAutoHide=()=>window.matchMedia('(hover:hover) and (pointer:fine)').matches;
 let edgeTimer=0;
 document.addEventListener('pointermove',ev=>{
  if(!document.body.classList.contains('study-os-active-v63')||!canAutoHide()||study.classList.contains('nav-open'))return;
  if(ev.clientX>=window.innerWidth-18){
   clearTimeout(edgeTimer);
   study.classList.add('nav-edge-near-v65','nav-edge-near');
  }else if(ev.clientX<window.innerWidth-76){
   clearTimeout(edgeTimer);
   edgeTimer=setTimeout(()=>study.classList.remove('nav-edge-near-v65','nav-edge-near'),420);
  }
 },{passive:true});
 navToggle?.addEventListener('focus',()=>study.classList.add('nav-edge-near'));
 navToggle?.addEventListener('blur',()=>study.classList.remove('nav-edge-near'));
 const navObserver=new MutationObserver(()=>{
  if(!study.classList.contains('nav-open'))return;
  study.classList.remove('nav-edge-near','nav-edge-near-v65');
 });
 navObserver.observe(study,{attributes:true,attributeFilter:['class']});
})();

;
/* Preserved inline controller: study-os-v114-topbar-direction-controller */

(()=>{
 const study=document.getElementById('studyOS');
 const bar=study?.querySelector('.os-topbar');
 const peek=document.getElementById('osTopbarPeekV65');
 const settings=document.getElementById('osPrismSettings');
 if(!study||!bar||!peek)return;
 study.classList.add('os-topbar-auto-v114');
 let hideTimer=0,lastTop=Math.max(0,Number(study.scrollTop)||0),direction=0;
 const active=()=>document.body.classList.contains('study-os-active-v63');
 const atTop=()=>Math.max(0,Number(study.scrollTop)||0);
 const protectedByFocus=()=>bar.matches(':hover')||bar.contains(document.activeElement)||
   !!(settings&&!settings.hidden)||study.classList.contains('v108-focus-active');
 const show=()=>{
  clearTimeout(hideTimer);
  study.classList.remove('os-topbar-hidden-v114','os-topbar-hidden-v65');
 };
 const hide=()=>{
  if(!active()||atTop()<20||direction!==1||protectedByFocus())return;
  study.classList.add('os-topbar-hidden-v114','os-topbar-hidden-v65');
 };
 const scheduleHide=(delay=260)=>{
  clearTimeout(hideTimer);
  if(!active()||atTop()<20||direction!==1||protectedByFocus())return;
  hideTimer=setTimeout(hide,delay);
 };
 const onScroll=()=>{
  const now=atTop(),delta=now-lastTop;
  if(now<20){direction=0;show();}
  else if(delta>1.5){direction=1;scheduleHide(260);}
  else if(delta<-1.5){direction=-1;show();}
  lastTop=now;
 };
 study.addEventListener('scroll',onScroll,{passive:true});
 bar.addEventListener('pointerenter',show);
 bar.addEventListener('pointerleave',()=>scheduleHide(620));
 bar.addEventListener('focusin',show);
 bar.addEventListener('focusout',()=>setTimeout(()=>scheduleHide(420),0));
 peek.addEventListener('pointerenter',show);
 peek.addEventListener('click',show);
 settings?.addEventListener('toggle',()=>{if(!settings.hidden)show();});
 document.addEventListener('pointermove',ev=>{
  if(active()&&ev.clientY<=10&&study.classList.contains('os-topbar-hidden-v114'))show();
 },{passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden')clearTimeout(hideTimer);
  else lastTop=atTop();
 });
 document.addEventListener('keydown',ev=>{if(bar.contains(ev.target))show();});
 window.addEventListener('resize',()=>{lastTop=atTop();},{passive:true});
})();

;