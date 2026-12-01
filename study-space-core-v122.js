
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const panel=$('sPanel');
const STORAGE='pasokhBargStudyOS_v2';
const OLD_STORAGE='pasokhBargStudyOS_v1';
const EXAM_STORAGE='pasokhBargDigitalV2';
const DAYS=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const DAY_LABELS_EN=['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const COLORS=['#a99af6','#74c8ee','#62d3a6','#e8bf76','#dc91bc','#7e9ce5','#e58c78'];
const PLAN_KINDS=[['study','مطالعه'],['test','تست‌زنی'],['review','مرور'],['analysis','تحلیل آزمون'],['language','زبان'],['other','کار دیگر']];
const TASK_PRESETS=[['study','مطالعه'],['test','تست‌زنی'],['review','مرور'],['analysis','تحلیل آزمون'],['language','زبان'],['summary','جمع‌بندی'],['book','مطالعه کتاب'],['other','کار دیگر']];
const $safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/\d/g,d=>'0123456789'[+d]);
const makeId=()=>window.crypto?.randomUUID?.()||('id'+Date.now().toString(36)+Math.random().toString(36).slice(2,9));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dateObj=s=>{const [y,m,d]=String(s||today()).split('-').map(Number);return new Date(y,m-1,d,12,0,0)};
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(s,n)=>{const d=dateObj(s);d.setDate(d.getDate()+n);return dateKey(d)};
const weekStart=s=>{const d=dateObj(s);d.setDate(d.getDate()-((d.getDay()+1)%7));return dateKey(d)};
const dayName=s=>DAY_LABELS_EN[(dateObj(s).getDay()+1)%7];
const dateLabel=s=>dateObj(s).toLocaleDateString('en-US-u-ca-persian-nu-latn',{day:'numeric',month:'short'});
const dateFull=s=>dateObj(s).toLocaleDateString('en-US-u-ca-persian-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const fmt=sec=>{sec=Math.max(0,Math.floor(Number(sec)||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60,two=n=>fa(n).padStart(2,'0');return h?`${fa(h)}:${two(m)}:${two(s)}`:`${two(m)}:${two(s)}`};
const minuteText=m=>m>=60?`${fa(Math.floor(m/60))} ساعت${m%60?` و ${fa(m%60)} دقیقه`:''}`:`${fa(m)} دقیقه`;
const startOfWeekDates=s=>Array.from({length:7},(_,i)=>addDays(weekStart(s),i));
const timeOptions=()=>Array.from({length:35},(_,i)=>{let mins=6*60+i*30;return `${String(Math.floor(mins/60)).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`});
function stableIdentityCanonical(value, omitRootId){
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(x=>stableIdentityCanonical(x,false)).join(',')+']';
 return '{'+Object.keys(value).filter(k=>!(omitRootId&&k==='id')).sort().map(k=>JSON.stringify(k)+':'+stableIdentityCanonical(value[k],false)).join(',')+'}';
}
function stableIdentityHash(value,scope,index){
 const input=String(scope)+'|'+String(index)+'|'+stableIdentityCanonical(value,true);let hash=2166136261;
 for(let i=0;i<input.length;i++){hash^=input.charCodeAt(i);hash=Math.imul(hash,16777619);}
 return (hash>>>0).toString(36);
}
function stableRepairId(prefix,scope,index,item,used){
 const base=prefix+'-legacy-'+stableIdentityHash(item,scope,index);let id=base,suffix=1;
 while(used.has(id))id=base+'-'+suffix++;
 return id;
}
function normalizeIdCollection(items,prefix){
 const used=new Set();
 return items.map((item,index)=>{
  if(!item||typeof item!=='object'||Array.isArray(item))return item;
  const next={...item};let id=next.id==null||next.id===''?prefix+'-'+index:String(next.id);
  if(used.has(id))id=stableRepairId(prefix,'collection',index,item,used);
  next.id=id;used.add(id);return next;
 });
}
const defaultData=()=>({version:3,plans:{},tasks:{},sessions:[],reviewed:{},settings:{stopwatch:null,selectedGoal:3600,alarmEnabled:true},legacy:{}});
function normalizeData(raw){
 const d=raw&&typeof raw==='object'?raw:defaultData();
 d.version=3;d.plans=d.plans&&typeof d.plans==='object'?d.plans:{};d.tasks=d.tasks&&typeof d.tasks==='object'?d.tasks:{};
 d.sessions=Array.isArray(d.sessions)?d.sessions:[];d.reviewed=d.reviewed&&typeof d.reviewed==='object'?d.reviewed:{};d.settings=d.settings&&typeof d.settings==='object'?d.settings:{};d.legacy=d.legacy&&typeof d.legacy==='object'?d.legacy:{};d.reviewSchedule=d.reviewSchedule&&typeof d.reviewSchedule==='object'?d.reviewSchedule:{};d.goals=d.goals&&typeof d.goals==='object'?d.goals:{};d.externalTests=normalizeIdCollection(Array.isArray(d.externalTests)?d.externalTests:[],'external-test');d.externalReviewItems=normalizeIdCollection(Array.isArray(d.externalReviewItems)?d.externalReviewItems:[],'external-review');d.calendarEvents=normalizeIdCollection(Array.isArray(d.calendarEvents)?d.calendarEvents:[],'calendar-event');d.recurringClasses=normalizeIdCollection(Array.isArray(d.recurringClasses)?d.recurringClasses:[],'recurring-class');
 const taskIds=new Set();
 for(const [date,list] of Object.entries(d.tasks)){
  d.tasks[date]=Array.isArray(list)?list.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map((x,i)=>{
   const next={...x};let id=next.id==null||next.id===''?`task-${date}-${i}`:String(next.id);
   if(taskIds.has(id))id=stableRepairId('task',date,i,x,taskIds);
   next.id=id;taskIds.add(id);next.title=String(x.title||'کار روزانه');next.done=!!x.done;return next;
  }):[];
 }
 const planIds=new Set();
 for(const [date,list] of Object.entries(d.plans)){
  d.plans[date]=Array.isArray(list)?list.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map((x,i)=>{
   const next={...x};let id=next.id==null||next.id===''?`plan-${date}-${i}`:String(next.id);
   if(planIds.has(id))id=stableRepairId('plan',date,i,x,planIds);
   next.id=id;planIds.add(id);next.title=String(x.title||'مطالعه');next.kind=x.kind||'study';next.subject=x.subject||'عمومی';next.start=x.start||'08:00';next.minutes=Math.max(5,Number(x.minutes)||60);next.done=!!x.done;next.actualSeconds=Math.max(0,Number(x.actualSeconds)||0);return next;
  }):[];
 }
 const sessionIds=new Set(),sessionVariants=new Map();
 d.sessions=d.sessions.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map((x,i)=>{
  const next={...x};const originalId=next.id==null||next.id===''?`session-${i}`:String(next.id);
  next.id=originalId;next.date=x.date||today();next.subject=x.subject||'عمومی';next.duration=Math.max(0,Number(x.duration)||0);next.createdAt=x.createdAt||x.endAt||new Date().toISOString();
  if(next.duration<=0)return null;
  const fingerprint=stableIdentityCanonical(x,true);let variants=sessionVariants.get(originalId);
  if(!variants){variants=new Set();sessionVariants.set(originalId,variants);variants.add(fingerprint);sessionIds.add(originalId);return next;}
  if(variants.has(fingerprint))return null;
  next.id=stableRepairId('session','sessions',i,x,sessionIds);sessionIds.add(next.id);variants.add(fingerprint);return next;
 }).filter(Boolean);
 if(!d.settings.stopwatch&&d.settings.activeTimer){const old=d.settings.activeTimer;d.settings.stopwatch={id:makeId(),subject:old.subject||'زیست',targetSeconds:3600,accumulatedSeconds:0,startedAt:old.startedAt?new Date(old.startedAt).getTime():Date.now(),firstStartedAt:old.startedAt||new Date().toISOString(),running:true,alarmPlayed:false,planId:null,planTitle:''};}
 delete d.settings.activeTimer;
 return d;
}
function migrateOldData(){
 let raw=null,old=null;
 try{raw=localStorage.getItem(STORAGE);if(raw)old=JSON.parse(raw)}catch(e){if(raw)try{localStorage.setItem(STORAGE+'_corrupt_backup',raw)}catch(_){}}
 if(!old){try{const oldRaw=localStorage.getItem(OLD_STORAGE);if(oldRaw){try{localStorage.setItem(OLD_STORAGE+'_before_v47',oldRaw)}catch(e){}old=JSON.parse(oldRaw);}}catch(e){}}
 const d=normalizeData(old||defaultData());
 if(old&&!d.legacy.v47Migrated){
   d.legacy.weeklyPlan=old.weeklyPlan||{};d.legacy.mistakes=Array.isArray(old.mistakes)?old.mistakes:[];
   if(old.weekEntries&&typeof old.weekEntries==='object'){
     const currentWeek=startOfWeekDates(today());
     DAYS.forEach((day,i)=>{const list=Array.isArray(old.weekEntries[day])?old.weekEntries[day]:[];if(list.length&&!d.plans[currentWeek[i]])d.plans[currentWeek[i]]=list.map(x=>({id:makeId(),title:x.title||'مطالعه',kind:'study',subject:x.subject||'زیست',start:x.start||'08:00',minutes:Math.max(10,Number(x.minutes)||60),done:!!x.done,actualSeconds:0,priority:x.priority||'normal'}));});
   }
   d.legacy.v47Migrated=true;
 }
 return d;
}
let data=migrateOldData();
let activeTab='dash';
let selectedDate=data.settings.selectedDate||today();
let editingPlanId=null;
let dragPlanId=null;
let clockHandle=null;
let audioContext=null;
let alarmNeedsClick=false;
let customTaskOpen=false;
let customPlanOpen=false;
let taskVisibleLimitV61=100;
let saveStatusHandle=null;
function save(){
 const status=$('osSaveStatus');if(status){status.classList.remove('error');status.classList.add('saving');status.innerHTML='<i></i> در حال ذخیره'}
 try{localStorage.setItem(STORAGE,JSON.stringify(data));if(status){status.classList.remove('saving','error');status.innerHTML='<i></i> ذخیره شد'}return true}
 catch(e){if(status){status.classList.remove('saving');status.classList.add('error');status.innerHTML='<i></i> فضای ذخیره پر است'}return false}
}
function getExamDB(){try{return JSON.parse(localStorage.getItem(EXAM_STORAGE)||'{}')}catch(e){return {}}}
function getSubjects(){const db=getExamDB();const names=(Array.isArray(db.subjects)?db.subjects:[]).map(x=>x.name).filter(Boolean);const fallback=['زیست‌شناسی','شیمی','فیزیک','ریاضی','زمین‌شناسی','عمومی'];const list=[...new Set([...names,...fallback])];return list.length?list:fallback}
function makeSubjectSelect(id,value){const opts=getSubjects();const selected=opts.includes(value)?value:opts[0];return `<select id="${id}">${opts.map(x=>`<option value="${$safe(x)}" ${x===selected?'selected':''}>${$safe(x)}</option>`).join('')}</select>`}
function sessionsFor(date){return data.sessions.filter(s=>s.date===date)}
function tasksFor(date){data.tasks[date]=Array.isArray(data.tasks[date])?data.tasks[date]:[];return data.tasks[date]}
function plansFor(date){data.plans[date]=Array.isArray(data.plans[date])?data.plans[date]:[];return data.plans[date]}
function elapsed(t){if(!t)return 0;let n=Number(t.accumulatedSeconds)||0;if(t.running&&t.startedAt)n+=Math.max(0,Math.floor((Date.now()-Number(t.startedAt))/1000));return n}
function updateAlarmUI(){const b=$('swPlayAlarm');if(b)b.classList.toggle('hidden',!alarmNeedsClick);const m=$('swAlarmMessage');if(m)m.textContent=alarmNeedsClick?'برای پخش زنگ، یک بار روی دکمهٔ پخش صدا بزن.':'زمان هدف رسید.'}
function playChime(){
 return new Promise(resolve=>{
  try{
   const AC=window.AudioContext||window.webkitAudioContext;if(!AC){alarmNeedsClick=true;updateAlarmUI();resolve(false);return;}
   const prefs=window.StudyOSMediaV93?.prefs?.()||{};const volume=Math.max(0.025,Math.min(0.13,Number(prefs.alertVolume)||0.085));const mode=prefs.alertTone||'bright';
   audioContext=audioContext||new AC();
   const run=()=>{try{const now=audioContext.currentTime;const notes=mode==='soft'?[[523.25,0,.38],[659.25,.30,.42],[783.99,.64,.55]]:mode==='playful'?[[659.25,0,.18],[783.99,.19,.18],[987.77,.38,.3],[783.99,.75,.2],[987.77,.96,.34]]:[[587.33,0,.25],[739.99,.2,.25],[880,.4,.32],[739.99,.72,.24],[987.77,.96,.34]];notes.forEach(([f,dt,dur])=>{const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type=mode==='playful'?'triangle':'sine';osc.frequency.value=f;gain.gain.setValueAtTime(.0001,now+dt);gain.gain.exponentialRampToValueAtTime(volume,now+dt+.035);gain.gain.exponentialRampToValueAtTime(.0001,now+dt+dur);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now+dt);osc.stop(now+dt+dur+.02)});alarmNeedsClick=false;updateAlarmUI();window.StudyOSMediaV93?.duck?.(notes.reduce((m,n)=>Math.max(m,n[1]+n[2]),0)*1000+500);resolve(true)}catch(e){alarmNeedsClick=true;updateAlarmUI();resolve(false)}};
   if(audioContext.state==='suspended'){audioContext.resume().then(run).catch(()=>{alarmNeedsClick=true;updateAlarmUI();resolve(false)})}else run();
  }catch(e){alarmNeedsClick=true;updateAlarmUI();resolve(false)}
 });
}
function resumeAfterGoalPrompt(){
 const t=data.settings.stopwatch;if(!t||!t.autoPausedForGoal)return false;
 t.autoPausedForGoal=false;t.goalPromptUntil=null;t.running=true;t.startedAt=Date.now();
 window.__studyOSGoalPromptUntilV93=0;save();renderStopwatch();startClock();return true;
}
function keepGoalPaused(){
 const t=data.settings.stopwatch;if(!t||!t.autoPausedForGoal)return;
 t.autoPausedForGoal=false;t.goalPromptUntil=null;t.running=false;t.startedAt=null;
 window.__studyOSGoalPromptUntilV93=0;save();clearClock();renderStopwatch();
}
function notifyGoal(){
 const t=data.settings.stopwatch;if(!t||t.alarmPlayed||!t.targetSeconds||elapsed(t)<t.targetSeconds)return;
 t.accumulatedSeconds=elapsed(t);t.startedAt=null;t.running=false;t.alarmPlayed=true;t.autoPausedForGoal=true;t.goalPromptUntil=Date.now()+10000;
 window.__studyOSGoalPromptUntilV93=t.goalPromptUntil;save();
 playChime().then(ok=>{alarmNeedsClick=!ok;updateAlarmUI()});
 if(document.hidden&&'Notification'in window&&Notification.permission==='granted'){
  try{new Notification('زمان هدف مطالعه رسید',{body:`${t.subject} · ${minuteText(Math.round(t.targetSeconds/60))} · ۱۰ ثانیه برای تصمیم`})}catch(e){}
 }
 renderStopwatch();
}
function checkClock(){
 const t=data.settings.stopwatch;if(!t)return;
 if(t.autoPausedForGoal){
  const left=Math.max(0,Math.ceil((Number(t.goalPromptUntil||0)-Date.now())/1000));
  const rem=$('swRemaining');if(rem)rem.textContent=left?`هدف رسید · ${fa(left)} ثانیه برای تصمیم`:'در حال ادامهٔ زمان‌سنج';
  const alarm=$('swGoalPromptCountdown');if(alarm)alarm.textContent=left?`${fa(left)} ثانیه`:'ادامه…';
  if(left<=0)resumeAfterGoalPrompt();
  return;
 }
 const sec=elapsed(t);
 if(t.targetSeconds&&sec>=t.targetSeconds&&!t.alarmPlayed){notifyGoal();return;}
 const el=$('swElapsed');if(el)el.textContent=fmt(sec);
 const status=$('swStatus');if(status)status.textContent=t.running?'در حال اندازه‌گیری':'متوقف';
 const progress=$('swProgress');if(progress){const p=t.targetSeconds?Math.min(100,sec/t.targetSeconds*100):0;progress.style.background=`conic-gradient(var(--os-purple) ${p}%,var(--os-panel-2) ${p}% 100%)`;}
 const rem=$('swRemaining');if(rem&&t.targetSeconds)rem.textContent=sec<t.targetSeconds?`تا هدف ${fmt(t.targetSeconds-sec)}`:'هدف رسید؛ زمان‌سنج ادامه دارد';
 if(alarmNeedsClick){const b=$('swPlayAlarm');if(b)b.classList.remove('hidden');}
}
function startClock(){if(clockHandle)clearInterval(clockHandle);clockHandle=setInterval(checkClock,500);checkClock()}
function clearClock(){if(clockHandle){clearInterval(clockHandle);clockHandle=null}}
function startStopwatch(config={}){
 let t=data.settings.stopwatch;
 if(t&&t.running){if(config.planId&&t.planId!==config.planId){alert('اول جلسهٔ فعلی را ذخیره یا متوقف کن.');return}setTab('stopwatch');return}
 try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext=audioContext||new AC();if(audioContext.state==='suspended')audioContext.resume()}}catch(e){}
 if(!t){t={id:makeId(),subject:config.subject||$('swSubject')?.value||getSubjects()[0],targetSeconds:config.targetSeconds??Number(data.settings.selectedGoal??3600),accumulatedSeconds:0,startedAt:Date.now(),firstStartedAt:new Date().toISOString(),running:true,alarmPlayed:false,autoPausedForGoal:false,planId:config.planId||null,planTitle:config.planTitle||'',planWasDone:!!(config.planId&&planFind(config.planId)?.item.done),kind:config.kind||data.settings.sessionKind||'study'};data.settings.stopwatch=t;}
 else{
  if(config.planId&&t.planId!==config.planId){alert('یک جلسهٔ دیگر هنوز ذخیره نشده است. اول همان جلسه را تمام کن.');return;}
  t.autoPausedForGoal=false;t.goalPromptUntil=null;t.startedAt=Date.now();t.running=true;
 }
 window.__studyOSGoalPromptUntilV93=0;save();setTab('stopwatch');startClock();
}
function pauseStopwatch(){
 const t=data.settings.stopwatch;if(!t)return;
 if(t.autoPausedForGoal){keepGoalPaused();return;}
 if(!t.running)return;
 t.accumulatedSeconds=elapsed(t);t.startedAt=null;t.running=false;save();clearClock();renderStopwatch();
}
function finishStopwatch(){const t=data.settings.stopwatch;if(!t)return;const secs=elapsed(t);if(secs<5){if(!confirm('این جلسه خیلی کوتاه است. ذخیره شود؟'))return}
 const end=new Date(),start=new Date(t.firstStartedAt||end.getTime()-secs*1000);const session={id:makeId(),date:dateKey(start),subject:t.subject||'عمومی',duration:secs,createdAt:end.toISOString(),startAt:start.toISOString(),endAt:end.toISOString(),startTime:start.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),endTime:end.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),planId:t.planId||null,planTitle:t.planTitle||'',note:''};
 data.sessions.push(session);if(t.planId){const p=findPlan(t.planId);if(p){p.item.actualSeconds=(Number(p.item.actualSeconds)||0)+secs;if(p.item.doneBeforeSession===undefined)p.item.doneBeforeSession=!!t.planWasDone;p.item.done=true;p.item.doneBySession=true;}}
 data.settings.stopwatch=null;clearClock();selectedDate=session.date;data.settings.selectedDate=session.date;save();render();
}
function resetStopwatch(){const t=data.settings.stopwatch;if(!t)return;if(!confirm('جلسهٔ فعلی بدون ذخیره پاک شود؟'))return;data.settings.stopwatch=null;clearClock();alarmNeedsClick=false;save();renderStopwatch()}
function setTab(tab){activeTab=tab;document.querySelectorAll('#sTabs [data-tab]').forEach(b=>b.classList.toggle('activeTab',b.dataset.tab===tab));render()}
function saveSelectedDate(date){planVisibleLimitV60=80;selectedDate=date||today();data.settings.selectedDate=selectedDate;save()}
function metric(label,value,foot,glyph,glow){return `<div class="os-card metric" style="--metric-glow:${glow}"><div class="metric-label"><span>${glyph}</span>${label}</div><div class="metric-value">${value}</div><div class="metric-foot">${foot||''}</div></div>`}
function testRows(){
 const db=getExamDB(),rows=Array.isArray(db.dailyTestLog)?db.dailyTestLog:[],exams=new Map(),subjectNames=new Map();
 for(const subject of Array.isArray(db.subjects)?db.subjects:[])if(subject&&subject.id!=null)subjectNames.set(String(subject.id),subject.name||'سایر / عمومی');
 for(const b of Array.isArray(db.books)?db.books:[])for(const c of Array.isArray(b.chapters)?b.chapters:[])for(const e of Array.isArray(c.exams)?c.exams:[]){
  const subjectId=String(b.subject||e.subject||'other');
  exams.set(String(e.id),{subject:subjectNames.get(subjectId)||e.subject||'سایر',name:e.name});
 }
 const merged=new Map();
 for(const r of rows){
  const keys=Array.isArray(r.keys)?r.keys:[];if(!keys.length)continue;
  const bySubject={},bySubjectStatus={},statuses={correct:0,wrong:0,blank:0,answered:0,unknown:0};
  for(const key of keys){
   const id=String(key).split(':')[0],snap=r.studySnapshots?.[key],sub=snap?.subjectName||exams.get(id)?.subject||'سایر';
   const st=Object.prototype.hasOwnProperty.call(statuses,snap?.status)?snap.status:'unknown';
   bySubject[sub]=(bySubject[sub]||0)+1;bySubjectStatus[sub]=bySubjectStatus[sub]||{correct:0,wrong:0,blank:0,answered:0,unknown:0};bySubjectStatus[sub][st]++;statuses[st]++;
  }
  merged.set(r.date,{date:r.date,count:keys.length,bySubject,bySubjectStatus,statuses});
 }
 for(const x of Array.isArray(data.externalTests)?data.externalTests:[]){
  if(!x||!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date||'')))continue;
  const sub=String(x.subject||'سایر'),count=Math.max(0,Number(x.total)||0),st={correct:Math.max(0,Number(x.correct)||0),wrong:Math.max(0,Number(x.wrong)||0),blank:Math.max(0,Number(x.blank)||0),answered:0,unknown:0};
  if(!count)continue;
  let row=merged.get(x.date);if(!row){row={date:x.date,count:0,bySubject:{},bySubjectStatus:{},statuses:{correct:0,wrong:0,blank:0,answered:0,unknown:0}};merged.set(x.date,row)}
  row.count+=count;row.bySubject[sub]=(row.bySubject[sub]||0)+count;row.bySubjectStatus[sub]=row.bySubjectStatus[sub]||{correct:0,wrong:0,blank:0,answered:0,unknown:0};
  for(const key of Object.keys(st)){row.bySubjectStatus[sub][key]+=st[key];row.statuses[key]+=st[key]}
 }
 return [...merged.values()].filter(r=>r.count).sort((a,b)=>a.date.localeCompare(b.date));
}
function testsFor(date){return testRows().find(x=>x.date===date)||{date,count:0,bySubject:{},statuses:{correct:0,wrong:0,blank:0,answered:0,unknown:0}}}
function getTotals(from,to,subject='all'){
 const sessions=[],tasks=[],plans=[];
 for(const session of data.sessions||[])if(session.date>=from&&session.date<=to&&(subject==='all'||session.subject===subject))sessions.push(session);
 for(const [date,list] of Object.entries(data.tasks||{})){if(date<from||date>to||!Array.isArray(list))continue;for(const task of list)if(subject==='all'||task.subject===subject)tasks.push({...task,date});}
 for(const [date,list] of Object.entries(data.plans||{})){if(date<from||date>to||!Array.isArray(list))continue;for(const plan of list)if(subject==='all'||plan.subject===subject)plans.push({...plan,date});}
 const tests=testRows().filter(t=>t.date>=from&&t.date<=to).map(t=>{
  const bySubject=subject==='all'?t.bySubject:(t.bySubject[subject]?{[subject]:t.bySubject[subject]}:{});
  const bySubjectStatus=subject==='all'?t.bySubjectStatus:(t.bySubjectStatus[subject]?{[subject]:t.bySubjectStatus[subject]}:{});
  return {date:t.date,count:subject==='all'?t.count:(t.bySubject[subject]||0),bySubject,bySubjectStatus,statuses:subject==='all'?t.statuses:(t.bySubjectStatus[subject]||{correct:0,wrong:0,blank:0,answered:0,unknown:0})};
 }).filter(t=>t.count);
 return {sessions,tasks,plans,tests};
}
function donut(dataRows,totalLabel,centerLabel='سهم هر بخش',emptyText='داده‌ای برای نمایش نیست'){const total=dataRows.reduce((a,x)=>a+x.value,0);if(!total)return `<div class="empty-state">${emptyText}</div>`;let p=0,stops=[];dataRows.forEach((x,i)=>{const a=p/total*100;p+=x.value;const b=p/total*100;stops.push(`${COLORS[i%COLORS.length]} ${a}% ${b}%`)});return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops.join(',')})"><div class="donut-center"><b>${totalLabel}</b><span>${centerLabel}</span></div></div><div class="legend">${dataRows.map((x,i)=>`<div class="legend-row"><i class="legend-dot" style="background:${COLORS[i%COLORS.length]}"></i><span>${$safe(x.label)}</span><b>${Math.round(x.value/total*100)}٪</b></div>`).join('')}</div></div>`}
function bars(dataRows){if(!dataRows.some(x=>x.value>0))return '<div class="empty-state">برای این بازه هنوز مطالعه‌ای ثبت نشده.</div>';const max=Math.max(1,...dataRows.map(x=>x.value));return `<div class="bar-chart">${dataRows.map(x=>`<div class="bar-col" title="${$safe(x.label)} · ${minuteText(Math.round(x.value/60))}"><span class="bar-value">${x.value?fa(Math.round(x.value/60))+'د':''}</span><div class="bar-track"><div class="bar-fill" style="height:${Math.max(x.value?4:0,x.value/max*100)}%"></div></div><span class="bar-label">${$safe(x.short||x.label)}</span></div>`).join('')}</div>`}
function countBars(dataRows){if(!dataRows.some(x=>x.value>0))return '<div class="empty-state">برای این بازه تستی ثبت نشده.</div>';const max=Math.max(1,...dataRows.map(x=>x.value));return `<div class="bar-chart">${dataRows.map(x=>`<div class="bar-col" title="${$safe(x.label)} · ${fa(x.value)} تست"><span class="bar-value">${x.value?fa(x.value):''}</span><div class="bar-track"><div class="bar-fill" style="height:${Math.max(x.value?4:0,x.value/max*100)}%"></div></div><span class="bar-label">${$safe(x.short||x.label)}</span></div>`).join('')}</div>`}
function renderDash(){
 const date=selectedDate,week=startOfWeekDates(date),sessionsByDay=new Map(week.map(d=>[d,[]]));
 for(const session of data.sessions||[]){const bucket=sessionsByDay.get(session.date);if(bucket)bucket.push(session)}
 const logs=sessionsByDay.get(date)||[],active=data.settings.stopwatch,live=active&&active.firstStartedAt&&dateKey(new Date(active.firstStartedAt))===date?elapsed(active):0,sec=logs.reduce((a,x)=>a+x.duration,0)+live,tasks=tasksFor(date),done=tasks.filter(x=>x.done).length,plans=plansFor(date),planMin=plans.reduce((a,x)=>a+x.minutes,0),tests=testsFor(date);
 const weekSessions=[];for(const bucket of sessionsByDay.values())for(const session of bucket)weekSessions.push(session);const weekTotal=weekSessions.reduce((a,x)=>a+x.duration,0);const subj={};weekSessions.forEach(s=>subj[s.subject]=(subj[s.subject]||0)+s.duration);
 const weekBars=week.map(d=>({label:dayName(d),short:dayName(d).slice(0,2),value:(sessionsByDay.get(d)||[]).reduce((a,s)=>a+s.duration,0)}));
 const subjectRows=Object.entries(subj).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));
 panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">OVERVIEW</span><h2>امروز</h2><p>${dateFull(date)}</p></div><div class="quick-row"><input type="date" id="dashDate" value="${date}" aria-label="انتخاب روز" style="width:auto"><button class="os-btn primary" id="dashStart">شروع مطالعه</button></div></div>
 <div class="os-brand-ribbon-v95 os-brand-ribbon-v118" aria-label="Study OS — Learn, Plan, Achieve"><div class="os-brand-banner-v118"><img src="study-os-four-drops.svg?v=120" alt="" width="86" height="86" decoding="async"/><div><strong>Study OS</strong><span>LEARN · PLAN · ACHIEVE</span></div></div></div>
 <div class="metric-grid">${metric('زمان مطالعه',fmt(sec),'امروز','◷','#74c8ee')}${metric('جلسه‌ها',fa(logs.length+(live?1:0)),live?'یک جلسه در حال ثبت است':'امروز','▤','#a99af6')}${metric('تست‌ها',fa(tests.count),`درست ${fa(tests.statuses.correct)} · غلط ${fa(tests.statuses.wrong)} · نزده ${fa(tests.statuses.blank)}`,'✓','#62d3a6')}${metric('کارهای انجام‌شده',`${fa(done)} از ${fa(tasks.length)}`,'چک‌لیست امروز','☷','#e8bf76')}</div>
 <div class="split-grid"><section class="os-card"><div class="section-head"><h3>مطالعه در هفته</h3><small>${minuteText(Math.round(weekTotal/60))}</small></div>${bars(weekBars)}</section><section class="os-card"><div class="section-head"><h3>تقسیم زمان بین درس‌ها</h3><small>۷ روز اخیر</small></div>${donut(subjectRows,fmt(weekTotal),'زمان مطالعه','هنوز زمان مطالعه‌ای ثبت نشده.')}</section></div>
 <div class="split-grid"><section class="os-card"><div class="section-head"><h3>برنامهٔ امروز</h3><button class="os-btn subtle" data-go="planner">برنامه</button></div>${plans.length?plans.slice().sort((a,b)=>a.start.localeCompare(b.start)).map(p=>`<div class="session-row"><span>${p.timeFlexible?'بدون ساعت':$safe(p.start)} · ${$safe(p.title)}</span><strong>${p.done?'✓':minuteText(p.minutes)}</strong></div>`).join(''):'<div class="empty-state">برای امروز برنامه‌ای ثبت نشده.</div>'}</section><section class="os-card"><div class="section-head"><h3>کارهای امروز</h3><button class="os-btn subtle" data-go="tasks">چک‌لیست</button></div>${tasks.length?tasks.slice(0,5).map(t=>`<div class="session-row"><span>${$safe(t.title)}</span><strong>${t.done?'✓':'○'}</strong></div>`).join(''):'<div class="empty-state">فهرست امروز خالی است.</div>'}</section></div>
 <section class="os-card" style="margin-top:14px"><div class="section-head"><h3>جلسه‌های امروز</h3><small>${fa(logs.length)} جلسه</small></div>${logs.length?logs.slice().reverse().map(s=>`<div class="session-row"><span>${$safe(s.subject)} · ${$safe(s.startTime||'')} تا ${$safe(s.endTime||'')}</span><strong>${fmt(s.duration)}</strong></div>`).join(''):'<div class="empty-state">هنوز جلسه‌ای ثبت نشده.</div>'}</section>`;
 $('dashDate').onchange=e=>{saveSelectedDate(e.target.value);renderDash()};$('dashStart').onclick=()=>{startStopwatch({subject:getSubjects()[0],targetSeconds:data.settings.selectedGoal??3600});};panel.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>setTab(b.dataset.go));
}
function planFind(id){for(const [date,list] of Object.entries(data.plans)){const item=list.find(x=>x.id===id);if(item)return {date,item}}return null}
function planDateTotal(date){return plansFor(date).reduce((a,p)=>a+p.minutes,0)}
function movePlanToTime(id,targetDate,startMinutes){
 const found=planFind(id);if(!found||!targetDate)return;
 const item=found.item,begin=Math.max(360,Math.min(1380,Math.round(startMinutes/30)*30)),finish=begin+item.minutes;
 const destination=plansFor(targetDate),overlap=destination.some(p=>p.id!==id&&begin<(Number(p.start.slice(0,2))*60+Number(p.start.slice(3))+p.minutes)&&finish>(Number(p.start.slice(0,2))*60+Number(p.start.slice(3))));
 if(overlap&&!confirm('این ساعت با برنامهٔ دیگری تداخل دارد. با همین ساعت جابه‌جا شود؟'))return;
 if(found.date!==targetDate){data.plans[found.date]=data.plans[found.date].filter(p=>p.id!==id);if(!data.plans[found.date].length)delete data.plans[found.date];destination.push(item)}
 item.start=`${String(Math.floor(begin/60)).padStart(2,'0')}:${String(begin%60).padStart(2,'0')}`;
 save();dragPlanId=null;renderPlanner();
}
function openPlanEditor(item=null){editingPlanId=item?.id||null;customPlanOpen=true;renderPlanner();if(item){$('planKind').value=item.kind||'study';$('planSubject').value=item.subject||getSubjects()[0];$('planStart').value=item.start||'08:00';$('planDuration').value=String(item.minutes||60);if($('planFlexible')){$('planFlexible').checked=!!item.timeFlexible;$('planStart').disabled=!!item.timeFlexible;}if(item.kind==='other'){$('planCustomTitle').classList.remove('hidden');$('planCustomTitle').value=item.title||''}}}
function closePlanEditor(){editingPlanId=null;customPlanOpen=false;renderPlanner()}
let planVisibleLimitV60=80;
function renderPlanner(){
 const dates=startOfWeekDates(selectedDate),start=dates[0],end=dates[6],selected=plansFor(selectedDate).slice().sort((a,b)=>(!!a.timeFlexible)-(!!b.timeFlexible)||String(a.start||'23:59').localeCompare(String(b.start||'23:59'))),selectedVisible=selected.slice(0,planVisibleLimitV60);
 const daysMarkup=dates.map(d=>{const list=plansFor(d),done=list.filter(x=>x.done).length;return `<button class="week-day ${d===selectedDate?'selected':''} ${d===today()?'today':''}" data-pick-date="${d}" data-drop-date="${d}"><span class="day-name">${dayName(d)}</span><strong class="day-number">${dateLabel(d).split(' ')[0]}</strong><span class="day-meta">${fa(done)}/${fa(list.length)}</span></button>`}).join('');
 const timeOpts=timeOptions().map(t=>`<option value="${t}" ${t==='08:00'?'selected':''}>${t}</option>`).join('');
 const itemMarkup=selectedVisible.map(p=>`<article class="plan-item ${p.done?'done':''}" draggable="true" data-plan-id="${p.id}"><div class="plan-time">${p.timeFlexible?'بدون ساعت':$safe(p.start)}<br><small>${fa(p.minutes)}د</small></div><div class="plan-main"><input class="plan-check" type="checkbox" data-plan-done="${p.id}" ${p.done?'checked':''} aria-label="انجام شد"><div><div class="plan-title">${$safe(p.title)}</div><div class="plan-meta">${$safe(p.subject)} · ${$safe(p.kind==='test'?'تست‌زنی':p.kind==='review'?'مرور':p.kind==='analysis'?'تحلیل آزمون':p.kind==='language'?'زبان':'مطالعه')}${p.actualSeconds?` · واقعی ${fmt(p.actualSeconds)}`:''}</div></div></div><div class="plan-actions"><button class="os-btn subtle" data-plan-start="${p.id}" title="شروع این فعالیت">▶</button><button class="os-btn subtle" data-plan-edit="${p.id}" title="ویرایش">✎</button><button class="os-btn danger" data-plan-delete="${p.id}" title="حذف">×</button><span class="move-grip" title="برای جابه‌جایی بکش">⠿</span></div></article>`).join('');
 const timelineMarkup=''; // Flexible task order replaces the rigid time-of-day chart; skip unused timeline work for large days.
 const editor=`<div class="plan-editor ${customPlanOpen?'':'hidden'}" id="planEditor"><div class="section-head"><h3>${editingPlanId?'ویرایش فعالیت':'افزودن فعالیت'}</h3><button class="os-btn subtle" id="planClose">×</button></div><div class="plan-form"><div class="control"><label>کار</label><select id="planKind">${PLAN_KINDS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><input id="planCustomTitle" class="hidden" placeholder="عنوان کار"></div><div class="control"><label>درس</label>${makeSubjectSelect('planSubject',getSubjects()[0])}</div><div class="control"><label>شروع (اختیاری)</label><select id="planStart">${timeOpts}</select><label class="v93-checkline"><input type="checkbox" id="planFlexible"> زمان انعطاف‌پذیر؛ بدون ساعت ثابت</label></div><div class="control"><label>مدت</label><select id="planDuration">${[25,45,60,75,90,120,150,180].map(x=>`<option value="${x}" ${x===60?'selected':''}>${minuteText(x)}</option>`).join('')}</select></div><div class="form-actions"><button class="os-btn primary" id="planSave">ذخیره</button><button class="os-btn subtle" id="planCancel">لغو</button></div></div></div>`;
 panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">WEEKLY PLAN</span><h2>برنامه هفتگی</h2><p>${dateLabel(start)} تا ${dateLabel(end)}</p></div><div class="week-nav"><button class="os-btn subtle" id="weekPrev">‹</button><span class="week-label">${dateLabel(start)} – ${dateLabel(end)}</span><button class="os-btn subtle" id="weekNext">›</button><button class="os-btn subtle" id="weekToday">امروز</button></div></div>
 <div class="week-days">${daysMarkup}</div><div class="planner-toolbar"><div><b>${dateFull(selectedDate)}</b><small class="muted"> · ${minuteText(planDateTotal(selectedDate))} برنامه</small></div><div class="quick-row"><button class="os-btn subtle" id="copyNextWeek">تکرار هفته بعد</button><button class="os-btn primary" id="planAdd">＋ فعالیت</button></div></div>
 ${editor}<section class="os-card v93-plan-note" style="margin-bottom:14px"><div class="section-head"><h3>ترتیب روز</h3><small>فعالیت‌های ساعت‌دار و بدون ساعت ثابت کنار هم مدیریت می‌شوند.</small></div><p>برنامه به ترتیب انتخاب و اولویت تو نمایش داده می‌شود؛ تعیین ساعت برای هیچ فعالیتی اجباری نیست.</p></section><section class="os-card" data-drop-date="${selectedDate}"><div class="section-head"><h3>فعالیت‌های این روز</h3><small>${fa(selected.filter(x=>x.done).length)} از ${fa(selected.length)} انجام‌شده</small></div><div class="plan-list" id="planList">${itemMarkup||'<div class="empty-state">برای این روز برنامه‌ای نداری. با «فعالیت» یک مورد اضافه کن.</div>'}</div>${selected.length>selectedVisible.length?`<button type="button" class="os-btn subtle plan-more-v60" id="planShowMoreV60">نمایش ${fa(Math.min(80,selected.length-selectedVisible.length))} فعالیت دیگر · ${fa(selectedVisible.length)} از ${fa(selected.length)}</button>`:''}</section>`;
 $('weekPrev').onclick=()=>{saveSelectedDate(addDays(selectedDate,-7));renderPlanner()};$('weekNext').onclick=()=>{saveSelectedDate(addDays(selectedDate,7));renderPlanner()};$('weekToday').onclick=()=>{saveSelectedDate(today());renderPlanner()};
 panel.querySelectorAll('[data-pick-date]').forEach(b=>{b.onclick=()=>{saveSelectedDate(b.dataset.pickDate);renderPlanner()};b.addEventListener('dragover',ev=>{ev.preventDefault();b.classList.add('drop-target')});b.addEventListener('dragleave',()=>b.classList.remove('drop-target'));b.addEventListener('drop',ev=>{ev.preventDefault();b.classList.remove('drop-target');movePlan(dragPlanId,b.dataset.dropDate,null)})});
 $('planAdd').onclick=()=>openPlanEditor();if($('planShowMoreV60'))$('planShowMoreV60').onclick=()=>{planVisibleLimitV60+=80;renderPlanner()};if($('planClose'))$('planClose').onclick=closePlanEditor;if($('planCancel'))$('planCancel').onclick=closePlanEditor;
 if($('planKind'))$('planKind').onchange=()=>{$('planCustomTitle').classList.toggle('hidden',$('planKind').value!=='other')};if($('planFlexible'))$('planFlexible').onchange=()=>{$('planStart').disabled=$('planFlexible').checked};
 if($('planSave'))$('planSave').onclick=()=>{const kind=$('planKind').value,subject=$('planSubject').value,startTime=$('planStart').value,timeFlexible=!!$('planFlexible')?.checked,minutes=Number($('planDuration').value),title=kind==='other'?$('planCustomTitle').value.trim():({'study':'مطالعه','test':'تست‌زنی','review':'مرور','analysis':'تحلیل آزمون','language':'زبان'}[kind]);if(!title){$('planCustomTitle').focus();return}const begin=Number(startTime.slice(0,2))*60+Number(startTime.slice(3)),finish=begin+minutes;const overlap=!timeFlexible&&plansFor(selectedDate).some(p=>!p.timeFlexible&&p.id!==editingPlanId&&begin<(Number(p.start.slice(0,2))*60+Number(p.start.slice(3))+p.minutes)&&finish>(Number(p.start.slice(0,2))*60+Number(p.start.slice(3))));if(overlap&&!confirm('این زمان با فعالیت دیگری تداخل دارد. با همین زمان ذخیره شود؟'))return;
  const list=plansFor(selectedDate);if(editingPlanId){const found=planFind(editingPlanId);if(found){found.item.title=title;found.item.kind=kind;found.item.subject=subject;found.item.start=startTime;found.item.timeFlexible=timeFlexible;found.item.minutes=minutes;}}else list.push({id:makeId(),title,kind,subject,start:startTime,timeFlexible,minutes,done:false,actualSeconds:0,createdAt:new Date().toISOString()});save();customPlanOpen=false;editingPlanId=null;renderPlanner()};
 panel.querySelectorAll('[data-plan-done]').forEach(c=>c.onchange=()=>{const found=planFind(c.dataset.planDone);if(found){found.item.done=c.checked;found.item.doneBySession=false;found.item.completedAt=c.checked?new Date().toISOString():null;save();renderPlanner()}});
 panel.querySelectorAll('[data-plan-delete]').forEach(b=>b.onclick=()=>{if(!confirm('این فعالیت حذف شود؟'))return;const f=planFind(b.dataset.planDelete);if(f){data.plans[f.date]=data.plans[f.date].filter(x=>x.id!==b.dataset.planDelete);save();renderPlanner()}});
 panel.querySelectorAll('[data-plan-edit]').forEach(b=>b.onclick=()=>{const f=planFind(b.dataset.planEdit);if(f)openPlanEditor(f.item)});
 panel.querySelectorAll('[data-plan-start]').forEach(b=>b.onclick=()=>{const f=planFind(b.dataset.planStart);if(!f)return;startStopwatch({subject:f.item.subject,targetSeconds:f.item.minutes*60,planId:f.item.id,planTitle:f.item.title})});
 panel.querySelectorAll('[data-plan-id]').forEach(el=>{el.addEventListener('dragstart',ev=>{dragPlanId=el.dataset.planId;el.classList.add('dragging');ev.dataTransfer.setData('text/plain',dragPlanId);ev.dataTransfer.effectAllowed='move'});el.addEventListener('dragend',()=>{dragPlanId=null;el.classList.remove('dragging');panel.querySelectorAll('.drop-before').forEach(x=>x.classList.remove('drop-before'))});el.addEventListener('dragover',ev=>{ev.preventDefault();if(dragPlanId!==el.dataset.planId)el.classList.add('drop-before')});el.addEventListener('dragleave',()=>el.classList.remove('drop-before'));el.addEventListener('drop',ev=>{ev.preventDefault();el.classList.remove('drop-before');movePlan(dragPlanId,selectedDate,el.dataset.planId)})});
 const selectedCard=panel.querySelector('.os-card[data-drop-date]');if(selectedCard){selectedCard.addEventListener('dragover',ev=>ev.preventDefault());selectedCard.addEventListener('drop',ev=>{ev.preventDefault();if(dragPlanId)movePlan(dragPlanId,selectedDate,null)})}
 panel.querySelectorAll('[data-timeline-edit]').forEach(b=>b.onclick=()=>{const f=planFind(b.dataset.timelineEdit);if(f)openPlanEditor(f.item)});
 const track=panel.querySelector('.timeline-track');if(track){track.addEventListener('dragover',ev=>{ev.preventDefault();track.querySelectorAll('.drop-time').forEach(x=>x.classList.remove('drop-time'));const row=ev.target.closest('[data-drop-time]');if(row)row.classList.add('drop-time')});track.addEventListener('dragleave',ev=>{if(!track.contains(ev.relatedTarget))track.querySelectorAll('.drop-time').forEach(x=>x.classList.remove('drop-time'))});track.addEventListener('drop',ev=>{ev.preventDefault();const id=dragPlanId||ev.dataTransfer?.getData('text/plain');if(!id)return;const rect=track.getBoundingClientRect(),offset=Math.max(0,Math.min(rect.height-26,ev.clientY-rect.top)),mins=360+Math.round(offset/26)*30;track.querySelectorAll('.drop-time').forEach(x=>x.classList.remove('drop-time'));movePlanToTime(id,selectedDate,mins)})}
 $('copyNextWeek').onclick=()=>{const current=startOfWeekDates(selectedDate);let count=0;current.forEach(d=>{const dest=addDays(d,7);if((data.plans[d]||[]).length){if(data.plans[dest]?.length)return;data.plans[dest]=(data.plans[d]||[]).map(p=>({...p,id:makeId(),done:false,actualSeconds:0,createdAt:new Date().toISOString()}));count+=data.plans[dest].length}});if(!count){alert('هفته بعد برنامه‌ای کپی نشد؛ شاید مقصد از قبل پر باشد.');return}save();saveSelectedDate(addDays(selectedDate,7));renderPlanner()};
}
function movePlan(id,targetDate,beforeId){if(!id||!targetDate)return;const found=planFind(id);if(!found)return;const [item]=data.plans[found.date].splice(data.plans[found.date].findIndex(x=>x.id===id),1);if(!data.plans[found.date].length)delete data.plans[found.date];const list=plansFor(targetDate);if(beforeId){const idx=list.findIndex(x=>x.id===beforeId);list.splice(idx<0?list.length:idx,0,item)}else list.push(item);selectedDate=targetDate;data.settings.selectedDate=targetDate;save();dragPlanId=null;renderPlanner()}
function renderTasks(){const list=tasksFor(selectedDate),done=list.filter(x=>x.done).length,visibleTasks=list.slice(0,taskVisibleLimitV61);const subject=data.settings.taskSubject||getSubjects()[0];const templates={full:[['study','مطالعه'],['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور'],['language','زبان']],light:[['study','مطالعه'],['review','مرور'],['language','زبان']],exam:[['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور']]};panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">DAILY CHECKLIST</span><h2>کارهای امروز</h2><p>${dateFull(selectedDate)}</p></div><input type="date" id="taskDate" value="${selectedDate}" style="width:auto"></div><section class="os-card"><div class="section-head"><h3>افزودن سریع</h3><small>${fa(done)} از ${fa(list.length)} انجام‌شده</small></div><div class="control" style="max-width:240px"><label>درس</label>${makeSubjectSelect('taskSubject',subject)}</div><div class="task-template-row"><button class="quick-chip" data-task-template="full">روز مطالعاتی</button><button class="quick-chip" data-task-template="light">روز سبک</button><button class="quick-chip" data-task-template="exam">روز آزمون</button><button class="quick-chip" data-copy-yesterday>کپی دیروز</button></div><div class="task-actions"><button class="os-btn subtle" data-mark-all>${done===list.length&&list.length?'برداشتن تیک‌ها':'تیک همه کارها'}</button><button class="os-btn danger" data-clear-done>پاک‌کردن انجام‌شده‌ها</button></div><div class="task-presets">${TASK_PRESETS.map(([v,l])=>`<button class="quick-chip" data-task-add="${v}">＋ ${l}</button>`).join('')}</div><div class="${customTaskOpen?'':'hidden'}" id="customTaskArea"><div class="quick-row"><input id="customTaskTitle" placeholder="نام کار دلخواه" style="flex:1;min-width:180px"><button class="os-btn primary" id="customTaskSave">افزودن</button></div></div><button class="os-btn subtle" id="taskCustomToggle">＋ کار دلخواه</button><div class="task-progress"><span style="width:${list.length?done/list.length*100:0}%"></span></div><div class="plan-list">${visibleTasks.length?visibleTasks.map(t=>`<div class="task-row ${t.done?'done':''}"><input type="checkbox" data-task-done="${t.id}" ${t.done?'checked':''}><span class="task-name">${$safe(t.title)}</span><small>${$safe(t.subject||'')}</small><button class="os-btn subtle" data-task-start="${t.id}" title="شروع این کار">▶</button><button class="os-btn danger" data-task-delete="${t.id}" title="حذف">×</button></div>`).join(''):(list.length?'<div class="empty-state">برای نمایش، فهرست را دوباره بارگذاری کن.</div>':'<div class="empty-state">برای امروز کاری ثبت نشده. از گزینه‌های بالا شروع کن.</div>')}</div>${list.length>visibleTasks.length?`<button type="button" class="os-btn subtle task-more-v61" id="taskShowMoreV61">نمایش ${fa(Math.min(100,list.length-visibleTasks.length))} کار دیگر · ${fa(visibleTasks.length)} از ${fa(list.length)}</button>`:''}</section>`;
 $('taskDate').onchange=e=>{taskVisibleLimitV61=100;saveSelectedDate(e.target.value);renderTasks()};if($('taskShowMoreV61'))$('taskShowMoreV61').onclick=()=>{taskVisibleLimitV61+=100;renderTasks()};$('taskSubject').onchange=()=>{data.settings.taskSubject=$('taskSubject').value;save()};panel.querySelectorAll('[data-task-template]').forEach(b=>b.onclick=()=>{const arr=templates[b.dataset.taskTemplate]||[],names={study:'مطالعه',test:'تست‌زنی',analysis:'تحلیل آزمون',review:'مرور',language:'زبان انگلیسی'};let added=0;arr.forEach(([kind])=>{const title=names[kind];if(!tasksFor(selectedDate).some(t=>t.kind===kind&&t.subject===$('taskSubject').value)){tasksFor(selectedDate).push({id:makeId(),title,subject:$('taskSubject').value,kind,done:false,createdAt:new Date().toISOString()});added++}});if(!added){alert('این فهرست از قبل برای امروز ساخته شده است.');return}taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();renderTasks()});if(panel.querySelector('[data-copy-yesterday]'))panel.querySelector('[data-copy-yesterday]').onclick=()=>{const source=tasksFor(addDays(selectedDate,-1)),target=tasksFor(selectedDate);let added=0;source.forEach(t=>{if(!target.some(x=>x.title===t.title&&x.subject===t.subject)){target.push({...t,id:makeId(),done:false,completedAt:null,createdAt:new Date().toISOString()});added++}});if(!added){alert('کار تازه‌ای برای کپی‌کردن پیدا نشد.');return}taskVisibleLimitV61=Math.max(taskVisibleLimitV61,target.length);save();renderTasks()};panel.querySelector('[data-mark-all]').onclick=()=>{const mark=!(list.length&&done===list.length);list.forEach(t=>{t.done=mark;t.completedAt=mark?new Date().toISOString():null});save();renderTasks()};panel.querySelector('[data-clear-done]').onclick=()=>{if(!confirm('کارهای انجام‌شدهٔ این روز پاک شوند؟'))return;data.tasks[selectedDate]=tasksFor(selectedDate).filter(t=>!t.done);save();renderTasks()};panel.querySelectorAll('[data-task-add]').forEach(b=>b.onclick=()=>{const kind=b.dataset.taskAdd,subject=$('taskSubject').value;if(tasksFor(selectedDate).some(t=>t.kind===kind&&t.subject===subject&&!t.done)){alert('این کار برای امروز از قبل در فهرست هست.');return}const names={study:'مطالعه',test:'تست‌زنی',review:'مرور',analysis:'تحلیل آزمون',language:'زبان انگلیسی',summary:'جمع‌بندی',book:'مطالعه کتاب',other:'کار دیگر'};tasksFor(selectedDate).push({id:makeId(),title:names[kind],subject,kind,done:false,createdAt:new Date().toISOString()});taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();renderTasks()});
 $('taskCustomToggle').onclick=()=>{customTaskOpen=!customTaskOpen;renderTasks();if(customTaskOpen)$('customTaskTitle')?.focus()};if($('customTaskSave'))$('customTaskSave').onclick=()=>{const title=$('customTaskTitle').value.trim();if(!title)return;$('customTaskTitle').value='';tasksFor(selectedDate).push({id:makeId(),title,subject:$('taskSubject').value,kind:'custom',done:false,createdAt:new Date().toISOString()});taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();customTaskOpen=false;renderTasks()};
 panel.querySelectorAll('[data-task-done]').forEach(c=>c.onchange=()=>{const t=tasksFor(selectedDate).find(x=>x.id===c.dataset.taskDone);if(t){t.done=c.checked;t.completedAt=c.checked?new Date().toISOString():null;save();renderTasks()}});panel.querySelectorAll('[data-task-delete]').forEach(b=>b.onclick=()=>{data.tasks[selectedDate]=tasksFor(selectedDate).filter(x=>x.id!==b.dataset.taskDelete);save();renderTasks()});panel.querySelectorAll('[data-task-start]').forEach(b=>b.onclick=()=>{const t=tasksFor(selectedDate).find(x=>x.id===b.dataset.taskStart);if(t)startStopwatch({subject:t.subject||getSubjects()[0],targetSeconds:Number(data.settings.selectedGoal??3600),planTitle:t.title})});
}
function renderStopwatch(){const t=data.settings.stopwatch,goal=Number(t?.targetSeconds??data.settings.selectedGoal??3600),secs=elapsed(t),logs=data.sessions.slice().sort((a,b)=>(b.createdAt||b.endAt||'').localeCompare(a.createdAt||a.endAt||'')).slice(0,5);const subject=t?.subject||getSubjects()[0];const alarm=goal&&secs>=goal?`<div class="alarm-banner"><span id="swAlarmMessage">${alarmNeedsClick?'برای پخش زنگ، یک بار روی دکمهٔ پخش صدا بزن.':'زمان هدف رسید.'}</span><button class="os-btn subtle ${alarmNeedsClick?'':'hidden'}" id="swPlayAlarm">پخش صدا</button></div>`:'';
 panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">FOCUS SESSION</span><h2>زمان‌سنج مطالعه</h2><p>زمان را رو به جلو اندازه بگیر؛ با رسیدن به هدف، زنگ می‌زند.</p></div><div class="quick-row"><button class="os-btn subtle" id="swSoundTest">آزمایش صدا</button><button class="os-btn subtle" id="swNotification">اعلان پایان</button></div></div><div class="stopwatch-layout"><section class="os-card stopwatch-face"><div class="sw-clock" id="swElapsed">${fmt(secs)}</div><div class="sw-subject">${$safe(subject)}${t?.planTitle?` · ${$safe(t.planTitle)}`:''}</div><div class="sw-target" id="swRemaining">${goal?`تا هدف ${fmt(Math.max(0,goal-secs))}`:'بدون زمان هدف'}</div><div class="sw-controls">${!t?'<button class="os-btn primary" id="swStart">شروع</button>':(t.running?'<button class="os-btn subtle" id="swPause">مکث</button>':'<button class="os-btn primary" id="swResume">ادامه</button>')}<button class="os-btn primary" id="swFinish" ${t?'':'disabled'}>پایان و ذخیره</button><button class="os-btn danger" id="swReset" ${t?'':'disabled'}>لغو</button></div><div id="swStatus" class="muted" style="font-size:.7rem">${t?.running?'در حال اندازه‌گیری':t?'متوقف':'آماده'}</div>${alarm}</section><section class="os-card"><div class="section-head"><h3>تنظیم زمان‌سنج</h3><small>هدف اختیاری</small></div><div class="control"><label>درس</label>${makeSubjectSelect('swSubject',subject)}</div><div style="margin-top:17px"><label>زنگ بعد از</label><div class="quick-row" id="goalChoices">${[0,25,45,60,90,120].map(m=>`<button class="quick-chip ${goal===m*60?'active':''}" data-goal="${m*60}" ${t?'disabled':''}>${m?fa(m)+' دقیقه':'بدون هدف'}</button>`).join('')}</div></div><div class="muted" style="font-size:.68rem;margin-top:14px;line-height:1.8">زمان‌سنج هنگام بسته‌بودن مرورگر صدا پخش نمی‌کند؛ با بازکردن دوباره، زمان سپری‌شده را از روی ساعت واقعی محاسبه می‌کند.</div></section></div><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>جلسه‌های اخیر</h3><button class="os-btn subtle" data-go="reports">همه گزارش‌ها</button></div>${logs.length?logs.map(s=>`<div class="session-row"><span>${$safe(s.date)} · ${$safe(s.subject)}</span><strong>${fmt(s.duration)}</strong></div>`).join(''):'<div class="empty-state">هنوز جلسه‌ای ذخیره نشده.</div>'}</section>`;
 if(!t)$('swStart').onclick=()=>startStopwatch({subject:$('swSubject').value,targetSeconds:Number(data.settings.selectedGoal??3600)});if(t?.running)$('swPause').onclick=pauseStopwatch;if(t&&!t.running)$('swResume').onclick=()=>startStopwatch();if(t)$('swFinish').onclick=finishStopwatch;if(t)$('swReset').onclick=resetStopwatch;
 $('swSoundTest').onclick=()=>playChime().then(ok=>{if(!ok)alert('مرورگر اجازهٔ پخش صدا نداد. یک بار دیگر آزمایش کن یا از دکمهٔ پخش زنگ استفاده کن.')});if($('swPlayAlarm'))$('swPlayAlarm').onclick=()=>playChime().then(ok=>{alarmNeedsClick=!ok;updateAlarmUI()});$('swNotification').onclick=()=>{if(!('Notification'in window)){alert('این مرورگر اعلان را پشتیبانی نمی‌کند.');return}Notification.requestPermission().then(p=>alert(p==='granted'?'اعلان پایان فعال شد.':'اجازهٔ اعلان داده نشد.')).catch(()=>alert('فعال‌سازی اعلان ممکن نشد.'))};panel.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{if(data.settings.stopwatch){alert('برای تغییر هدف، جلسه را اول ذخیره یا لغو کن.');return}data.settings.selectedGoal=Number(b.dataset.goal);save();renderStopwatch()});if(t&&$('swSubject'))$('swSubject').disabled=true;if(!t&&$('swSubject'))$('swSubject').onchange=()=>{};if(t&&t.running)startClock();else if(!t)clearClock();
}

function getReportRange(){let from=$('reportFrom')?.value||addDays(today(),-6),to=$('reportTo')?.value||today();const subject=$('reportSubject')?.value||'all';if(from>to){[from,to]=[to,from];if($('reportFrom'))$('reportFrom').value=from;if($('reportTo'))$('reportTo').value=to}return {from,to,subject,...getTotals(from,to,subject)}}
function reportRows(r){
 // One-pass aggregation: avoid filtering every source array again for every day.
 const inRange=date=>typeof date==='string'&&date>=r.from&&date<=r.to;
 const daily=new Map();
 const rowFor=date=>{
  let row=daily.get(date);
  if(!row){row={date,study:0,planned:0,sessions:0,tasksDone:0,tasks:0,tests:0,correct:0,wrong:0,blank:0,answered:0,unknown:0};daily.set(date,row)}
  return row;
 };
 for(const item of r.sessions||[]){if(inRange(item.date)){const row=rowFor(item.date);row.study+=Number(item.duration)||0;row.sessions++;}}
 for(const item of r.plans||[]){if(inRange(item.date)){const row=rowFor(item.date);row.planned+=Number(item.minutes)||0;}}
 for(const item of r.tasks||[]){if(inRange(item.date)){const row=rowFor(item.date);row.tasks++;if(item.done)row.tasksDone++;}}
 for(const item of r.tests||[]){if(inRange(item.date)){const row=rowFor(item.date),st=item.statuses||{};row.tests+=Number(item.count)||0;for(const key of ['correct','wrong','blank','answered','unknown'])row[key]+=Number(st[key])||0;}}
 const span=Math.max(0,Math.round((dateObj(r.to)-dateObj(r.from))/86400000));
 if(span<=180){for(let d=r.from;d<=r.to;d=addDays(d,1))rowFor(d);}
 return [...daily.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
function recalcPlanActual(){
 const totals=new Map();
 for(const session of data.sessions||[]){if(!session.planId)continue;totals.set(session.planId,(totals.get(session.planId)||0)+(Number(session.duration)||0));}
 for(const list of Object.values(data.plans||{}))for(const plan of list){
  plan.actualSeconds=totals.get(plan.id)||0;
  if(plan.doneBySession&&!plan.actualSeconds){plan.done=!!plan.doneBeforeSession;delete plan.doneBySession;delete plan.doneBeforeSession;}
  else if(plan.doneBySession)plan.done=true;
 }
}
function deleteSession(id){if(!confirm('این جلسه از گزارش حذف شود؟'))return;const keep={from:$('reportFrom')?.value,to:$('reportTo')?.value,subject:$('reportSubject')?.value,checks:['exSessions','exPlans','exTasks','exTests','exDaily'].map(k=>$(k)?.checked)};data.sessions=data.sessions.filter(s=>s.id!==id);recalcPlanActual();save();renderReports();if(keep.from&&$('reportFrom'))$('reportFrom').value=keep.from;if(keep.to&&$('reportTo'))$('reportTo').value=keep.to;if(keep.subject&&$('reportSubject'))$('reportSubject').value=keep.subject;['exSessions','exPlans','exTasks','exTests','exDaily'].forEach((k,i)=>{if($(k)&&keep.checks[i]!==undefined)$(k).checked=keep.checks[i]});$('reportFrom')?.dispatchEvent(new Event('change'))}
function aggregateWeeklyRows(rows){const map=new Map();rows.forEach(x=>{const key=weekStart(x.date);if(!map.has(key))map.set(key,{date:key,study:0,planned:0,tests:0});const item=map.get(key);item.study+=x.study;item.planned+=x.planned;item.tests+=x.tests});return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(x=>({...x,label:`${dateLabel(x.date)} تا ${dateLabel(addDays(x.date,6))}`,short:dateLabel(x.date)}))}
function compareBars(dataRows){if(!dataRows.some(x=>x.value>0||x.planned>0))return '<div class="empty-state">برای مقایسه، برنامه و زمان مطالعه ثبت کن.</div>';const max=Math.max(1,...dataRows.flatMap(x=>[x.value,x.planned*60]));return `<div class="paired-chart"><div class="paired-legend"><span><i class="plan-key"></i>برنامه</span><span><i class="actual-key"></i>مطالعه واقعی</span></div><div class="paired-bars">${dataRows.map(x=>`<div class="pair-col" title="${$safe(x.label)} · برنامه ${minuteText(x.planned)} · مطالعه ${minuteText(Math.round(x.value/60))}"><div class="pair-sticks"><i class="plan-stick" style="height:${Math.max(x.planned?3:0,x.planned*60/max*100)}%"></i><i class="actual-stick" style="height:${Math.max(x.value?3:0,x.value/max*100)}%"></i></div><span>${$safe(x.short||x.label)}</span></div>`).join('')}</div></div>`}
let reportSessionsLimitV60=50;
let reportDailyLimitV60=100;
let reportSessionsSourceV60=null;
let reportSessionsSortedV60=[];
let reportDailyRowsSourceV61=null;
let reportDailyRowsSortedV61=[];
function renderReportSessionList(sessions){
 const root=$('reportSessionList');if(!root)return;
 if(sessions!==reportSessionsSourceV60){reportSessionsSourceV60=sessions;reportSessionsSortedV60=(sessions||[]).slice().sort((a,b)=>(b.createdAt||b.endAt||'').localeCompare(a.createdAt||a.endAt||''));}
 const sorted=reportSessionsSortedV60;
 const visible=sorted.slice(0,reportSessionsLimitV60);
 root.innerHTML=visible.length?visible.map(item=>`<div class="session-row"><span>${$safe(item.date)} · ${$safe(item.subject)} · ${fmt(item.duration)}</span><button class="os-btn danger" data-delete-session="${$safe(item.id)}">حذف</button></div>`).join(''):'<div class="empty-state">جلسه‌ای در این بازه ثبت نشده.</div>';
 if(sorted.length>visible.length)root.insertAdjacentHTML('beforeend',`<button type="button" class="os-btn subtle report-more-v60" id="reportSessionsMore">نمایش ${fa(Math.min(50,sorted.length-visible.length))} جلسهٔ دیگر · ${fa(visible.length)} از ${fa(sorted.length)}</button>`);
 root.querySelectorAll('[data-delete-session]').forEach(button=>button.onclick=()=>deleteSession(button.dataset.deleteSession));
 const more=$('reportSessionsMore');if(more)more.onclick=()=>{reportSessionsLimitV60+=50;renderReportSessionList(sessions)};
}
function renderReportDailyTable(rows){
 const body=$('reportDailyRows');if(!body)return;
 if(rows!==reportDailyRowsSourceV61){reportDailyRowsSourceV61=rows;reportDailyRowsSortedV61=(rows||[]).slice().reverse()}
 const sorted=reportDailyRowsSortedV61,visible=sorted.slice(0,reportDailyLimitV60);
 body.innerHTML=visible.map(item=>`<tr><td>${dateLabel(item.date)}</td><td>${fmt(item.study)}</td><td>${minuteText(item.planned)}</td><td>${fa(item.sessions)}</td><td>${fa(item.tasksDone)}/${fa(item.tasks)}</td><td>${fa(item.tests)}</td><td>${fa(item.correct)}</td><td>${fa(item.wrong)}</td><td>${fa(item.blank)}</td><td>${fa(item.answered)}</td><td>${fa(item.unknown)}</td></tr>`).join('');
 const more=$('reportDailyMore');if(more){more.hidden=visible.length>=sorted.length;more.textContent=`نمایش ${fa(Math.min(100,sorted.length-visible.length))} روز دیگر · ${fa(visible.length)} از ${fa(sorted.length)}`;more.onclick=()=>{reportDailyLimitV60+=100;renderReportDailyTable(rows)}}
}
function renderReports(){
 const from=addDays(today(),-6),to=today();panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">REPORTS & ANALYTICS</span><h2>گزارش و نمودار</h2><p>زمان مطالعه، برنامه، کارها و تست‌های ثبت‌شده</p></div></div><div class="filter-row"><div class="control"><label>از</label><input type="date" id="reportFrom" value="${from}"></div><div class="control"><label>تا</label><input type="date" id="reportTo" value="${to}"></div><div class="control"><label>درس</label><select id="reportSubject"><option value="all">همه درس‌ها</option>${getSubjects().map(x=>`<option value="${$safe(x)}">${$safe(x)}</option>`).join('')}</select></div><div class="quick-row"><button class="quick-chip active" data-period="7">۷ روز</button><button class="quick-chip" data-period="30">۳۰ روز</button><button class="quick-chip" data-period="month">این ماه</button><button class="quick-chip" data-period="all">همه</button></div></div><div id="reportBody"></div>`;
 const refresh=()=>{reportSessionsLimitV60=50;reportDailyLimitV60=100;const oldExportState=Object.fromEntries(['exSessions','exPlans','exTasks','exTests','exDaily'].map(k=>[k,$(k)?.checked]));const r=getReportRange(),rows=reportRows(r),total=r.sessions.reduce((a,x)=>a+x.duration,0),planned=r.plans.reduce((a,x)=>a+x.minutes,0),testTotal=r.tests.reduce((a,x)=>a+x.count,0),activeDays=new Set(),subjectTimeTotals={};r.sessions.forEach(x=>{activeDays.add(x.date);subjectTimeTotals[x.subject]=(subjectTimeTotals[x.subject]||0)+x.duration});r.plans.forEach(x=>activeDays.add(x.date));r.tasks.forEach(x=>activeDays.add(x.date));r.tests.forEach(x=>activeDays.add(x.date));const daysUsed=activeDays.size;const subRows=Object.entries(subjectTimeTotals).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));const testSubjects={};r.tests.forEach(t=>Object.entries(t.bySubject||{}).forEach(([sub,n])=>testSubjects[sub]=(testSubjects[sub]||0)+n));const testSubRows=Object.entries(testSubjects).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));const chartRows=rows.length>14?aggregateWeeklyRows(rows):rows;const dayBars=chartRows.map(x=>({label:x.label||dateLabel(x.date),short:x.short||dateObj(x.date).toLocaleDateString('en-US-u-ca-persian-nu-latn',{weekday:'narrow'}),value:x.study}));const testDayBars=chartRows.map(x=>({label:x.label||dateLabel(x.date),short:x.short||dateObj(x.date).toLocaleDateString('en-US-u-ca-persian-nu-latn',{weekday:'narrow'}),value:x.tests}));const kindTotals={};r.sessions.forEach(x=>{const k=x.kind||'study';kindTotals[k]=(kindTotals[k]||0)+(Number(x.duration)||0)});const kindRows=Object.entries(kindTotals).sort((a,b)=>b[1]-a[1]).map(([k,value])=>({label:kindLabelV51(k),value}));const statusTotals={correct:0,wrong:0,blank:0,answered:0,unknown:0};r.tests.forEach(t=>Object.keys(statusTotals).forEach(k=>statusTotals[k]+=t.statuses?.[k]||0));const outcomeRows=[['درست',statusTotals.correct],['غلط',statusTotals.wrong],['نزده',statusTotals.blank],['پاسخ‌داده بدون تصحیح',statusTotals.answered],['نامشخص',statusTotals.unknown]].filter(x=>x[1]>0).map(([label,value])=>({label,value}));$('reportBody').innerHTML=`<div class="metric-grid">${metric('زمان مطالعه',fmt(total),`${fa(daysUsed)} روز فعال · میانگین ${minuteText(Math.round(total/60/Math.max(1,daysUsed)))}`,'◷','#74c8ee')}${metric('جلسه‌ها',fa(r.sessions.length),'در بازه','▤','#a99af6')}${metric('تست‌ها',fa(testTotal),'ثبت‌شده در پاسخ‌برگ','✓','#62d3a6')}${metric('زمان برنامه',minuteText(planned),'فعالیت‌های برنامه‌ریزی‌شده','▦','#e8bf76')}</div><div class="split-grid"><section class="os-card"><div class="section-head"><h3>زمان مطالعه در روزها</h3><small>${minuteText(Math.round(total/60))}</small></div>${bars(dayBars)}</section><section class="os-card"><div class="section-head"><h3>برنامه در برابر مطالعه</h3><small>واقعی در برابر برنامه</small></div>${compareBars(chartRows.map(x=>({...x,value:x.study||0})))}</section><section class="os-card"><div class="section-head"><h3>سهم هر درس از زمان</h3><small>مطالعه</small></div>${donut(subRows,fmt(total),'زمان مطالعه','هنوز زمان مطالعه‌ای ثبت نشده.')}</section><section class="os-card"><div class="section-head"><h3>نوع فعالیت</h3><small>تفکیک زمان جلسه‌ها</small></div>${donut(kindRows,fmt(total),'زمان فعالیت','هنوز جلسه‌ای ثبت نشده.')}</section></div><section class="os-card"><div class="section-head"><h3>تعداد تست در روزها</h3><small>${fa(testTotal)} تست</small></div>${countBars(testDayBars)}</section><section class="os-card"><div class="section-head"><h3>نتیجه تست‌ها</h3><small>براساس کلید پاسخ</small></div>${donut(outcomeRows,fa(testTotal),'نتیجه تست','نتیجه‌ای برای نمایش نداریم.')}</section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>تعداد تست به تفکیک درس</h3><small>${fa(testTotal)} تست</small></div>${donut(testSubRows,fa(testTotal),'تعداد تست','هنوز تستی ثبت نشده.')}</section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>گزارش روزانه</h3><small>برنامه در برابر عملکرد</small></div><div class="report-table-wrap"><table><thead><tr><th>روز</th><th>مطالعه</th><th>برنامه</th><th>جلسه</th><th>کارها</th><th>تست</th><th>درست</th><th>غلط</th><th>نزده</th><th>پاسخ‌داده</th><th>نامشخص</th></tr></thead><tbody id="reportDailyRows"></tbody></table><button type="button" class="os-btn subtle report-more-v60" id="reportDailyMore" hidden></button></div></section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>جلسه‌های ثبت‌شده</h3><small>${fa(r.sessions.length)} جلسه</small></div><div id="reportSessionList"></div></section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>خروجی گزارش</h3><small>بازه و بخش‌ها را انتخاب کن</small></div><div class="export-fields"><label><input type="checkbox" id="exSessions" checked> جلسه‌ها</label><label><input type="checkbox" id="exPlans" checked> برنامه</label><label><input type="checkbox" id="exTasks" checked> کارها</label><label><input type="checkbox" id="exTests" checked> تست‌ها</label><label><input type="checkbox" id="exDaily" checked> خلاصه روزانه</label></div><div class="report-export"><button class="os-btn primary" id="exportExcel">خروجی Excel</button><button class="os-btn subtle" id="exportCSV">خروجی CSV</button><button class="os-btn subtle" id="exportPDF">PDF روزانه / گزارش تجمیعی بازه</button><button class="os-btn subtle" id="exportDailyWeekPDF">۷ فایل PDF روزانه جداگانه</button><button class="os-btn subtle" id="exportJSON">پشتیبان کامل</button></div></section>`;
 renderReportSessionList(r.sessions);renderReportDailyTable(rows);
 ['exSessions','exPlans','exTasks','exTests','exDaily'].forEach(k=>{if($(k))$(k).checked=oldExportState[k]??true});$('exportExcel').onclick=exportExcel;$('exportCSV').onclick=exportCSV;$('exportPDF').onclick=printPDF;$('exportDailyWeekPDF').onclick=printSevenDailyPDFsV93;$('exportJSON').onclick=fullBackup;
 };$('reportFrom').onchange=refresh;$('reportTo').onchange=refresh;$('reportSubject').onchange=refresh;panel.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{let d=b.dataset.period;$('reportTo').value=today();$('reportFrom').value=d==='all'?'2020-01-01':d==='month'?`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-01`:addDays(today(),-(Number(d)-1));panel.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('active',x===b));refresh()});
 refresh();
}
function exportTables(range=null){const r=range||getReportRange(),sheets=[];if($('exSessions')?.checked)sheets.push({name:'جلسه‌ها',rows:[['تاریخ','درس','مدت (ثانیه)','شروع','پایان','نوع فعالیت','فعالیت مرتبط'],...r.sessions.map(s=>[s.date,s.subject,s.duration,s.startTime||'',s.endTime||'',kindLabelV51(s.kind),s.planTitle||''])]});if($('exPlans')?.checked)sheets.push({name:'برنامه',rows:[['تاریخ','فعالیت','درس','ساعت شروع','مدت دقیقه','انجام‌شده','زمان واقعی ثانیه'],...r.plans.map(p=>[p.date,p.title,p.subject,p.timeFlexible?'بدون ساعت ثابت':p.start,p.minutes,p.done?'بله':'خیر',p.actualSeconds||0])]});if($('exTasks')?.checked)sheets.push({name:'کارها',rows:[['تاریخ','کار','درس','انجام‌شده'],...r.tasks.map(t=>[t.date,t.title,t.subject||'',t.done?'بله':'خیر'])]});if($('exTests')?.checked)sheets.push({name:'تست‌ها',rows:[['تاریخ','درس','تعداد','درست','غلط','نزده','پاسخ‌داده','نامشخص'],...r.tests.flatMap(t=>Object.entries(t.bySubject).map(([sub,count])=>{const st=t.bySubjectStatus?.[sub]||{};return [t.date,sub,count,st.correct||0,st.wrong||0,st.blank||0,st.answered||0,st.unknown||0]}))]});if($('exDaily')?.checked){const rows=reportRows(r);sheets.push({name:'خلاصه روزانه',rows:[['تاریخ','مطالعه ثانیه','برنامه دقیقه','تعداد جلسه','کار انجام‌شده','کل کار','تست','درست','غلط','نزده','پاسخ‌داده','نامشخص'],...rows.map(x=>[x.date,x.study,x.planned,x.sessions,x.tasksDone,x.tasks,x.tests,x.correct,x.wrong,x.blank,x.answered,x.unknown])]})}return sheets}
function downloadFile(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function preflightLargeTabularExportV61(range,format){
 const testDetailRows=(range.tests||[]).reduce((total,row)=>total+Object.keys(row.bySubject||{}).length,0);
 const dailyRows=$('exDaily')?.checked?reportRows(range).length:0;
 const total=(range.sessions||[]).length+(range.plans||[]).length+(range.tasks||[]).length+testDetailRows+dailyRows;
 return total<=50000||confirm(`این خروجی ${fa(total)} ردیف دارد. ساخت فایل ${format} ممکن است حافظه و زمان بیشتری مصرف کند؛ با همهٔ داده‌ها ادامه می‌دهی؟`);
}
function exportCSV(){const range=getReportRange();if(!preflightLargeTabularExportV61(range,'CSV'))return;const sheets=exportTables(range);if(!sheets.length){alert('حداقل یک بخش برای خروجی انتخاب کن.');return}const rows=[['بخش','تاریخ','عنوان','درس','مقدار','وضعیت','جزئیات']];sheets.forEach(sh=>sh.rows.slice(1).forEach(r=>rows.push([sh.name,...r])));const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');downloadFile(csv,'study-report.csv','text/csv;charset=utf-8')}
function xmlEsc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;')}
function splitExcelSheetsV62(sheets,maxRows=60000){
 const out=[];
 for(const sheet of Array.isArray(sheets)?sheets:[]){
  const rows=Array.isArray(sheet.rows)?sheet.rows:[],header=rows.length?rows[0]:[],body=rows.slice(1);
  const parts=Math.max(1,Math.ceil(body.length/maxRows));
  for(let part=0;part<parts;part++){
   const suffix=parts>1?` ${part+1}`:'',maxBase=31-suffix.length;
   out.push({...sheet,name:String(sheet.name||'گزارش').slice(0,maxBase)+suffix,rows:[header,...body.slice(part*maxRows,(part+1)*maxRows)]});
  }
 }
 return out;
}
function exportExcel(){const range=getReportRange();if(!preflightLargeTabularExportV61(range,'Excel'))return;const sheets=splitExcelSheetsV62(exportTables(range));if(!sheets.length){alert('حداقل یک بخش برای خروجی انتخاب کن.');return}const xml=`<?xml version=\"1.0\"?><Workbook xmlns=\"urn:schemas-microsoft-com:office:spreadsheet\" xmlns:ss=\"urn:schemas-microsoft-com:office:spreadsheet\"><Styles><Style ss:ID=\"h\"><Font ss:Bold=\"1\"/><Interior ss:Color=\"#DDE3F5\" ss:Pattern=\"Solid\"/></Style></Styles>${sheets.map(sh=>`<Worksheet ss:Name=\"${xmlEsc(sh.name)}\"><Table>${sh.rows.map((row,i)=>`<Row>${row.map(v=>{const num=typeof v==='number'&&Number.isFinite(v);return `<Cell ${i===0?'ss:StyleID=\"h\"':''}><Data ss:Type=\"${num?'Number':'String'}\">${xmlEsc(v)}</Data></Cell>`}).join('')}</Row>`).join('')}</Table></Worksheet>`).join('')}</Workbook>`;downloadFile(xml,'study-report.xls','application/vnd.ms-excel')}
function printPDF(){
 const r=getReportRange(),allSheets=exportTables(r);
 if(!allSheets.length){alert('حداقل یک بخش برای گزارش انتخاب کن.');return}
 const dailySheet=allSheets.find(sh=>sh.name==='خلاصه روزانه')||null;
 const sheets=allSheets.filter(sh=>sh.name!=='خلاصه روزانه');
 const printRowCount=sheets.reduce((n,sh)=>n+Math.max(0,sh.rows.length-1),0)+(dailySheet?Math.max(0,dailySheet.rows.length-1):0);
 if(printRowCount>50000){alert(`این گزارش ${fa(printRowCount)} ردیف دارد و برای جلوگیری از هنگ‌کردن مرورگر در PDF یک‌جای آن را باز نمی‌کنیم. همهٔ داده‌ها را از Excel یا CSV دریافت کن (خروجی Excel به چند برگه تقسیم می‌شود)، یا بازهٔ PDF را کوچک‌تر کن.`);return}
 if(printRowCount>25000&&!confirm(`این گزارش ${fa(printRowCount)} ردیف دارد و ممکن است آماده‌سازی چاپ زمان‌بر باشد. ادامه می‌دهی؟`))return;
 const w=window.open('','_blank');if(!w){alert('مرورگر اجازه بازکردن پنجره گزارش را نداد.');return}
 const renderRows=rows=>{if(!Array.isArray(rows)||!rows.length)return '';return `<table><thead><tr>${(rows[0]||[]).map(v=>`<th>${$safe(v)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(row=>`<tr>${row.map(v=>`<td>${$safe(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`};
 const dailySummary=dailySheet?`<h2>خلاصهٔ روزانهٔ بازه</h2>${renderRows(dailySheet.rows)}`:'';
 const sections=sheets.map(sh=>`<h2>${$safe(sh.name)}</h2>${renderRows(sh.rows)}`).join('');
 const html=`<!doctype html><html lang="en" dir="ltr"><meta charset="utf-8"><title>Study OS Report</title><style>*{box-sizing:border-box}body{font:13px Manrope,Inter,"Segoe UI",Arial,sans-serif;padding:32px;color:#182235;background:#f8faff;direction:ltr;line-height:1.8}header{border-bottom:3px solid #6477c8;padding-bottom:14px;margin-bottom:18px}h1{font-size:24px;margin:0 0 8px}h2{font-size:17px;margin:24px 0 10px;color:#34446b;break-after:avoid}p{color:#596579}.summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}.summary div{padding:14px;border:1px solid #dce1eb;border-radius:12px;background:#fff}table{width:100%;border-collapse:collapse;margin-top:8px;page-break-inside:auto;background:#fff}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}td,th{border:1px solid #d6dbe5;padding:7px;text-align:left;vertical-align:top}th{background:#eef0f7;color:#26385f}.report-footer{margin-top:26px;color:#64748b;font-size:11px}.print-toolbar{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;margin:-18px -18px 22px;background:#182544;color:#fff;border-radius:12px}.print-toolbar button{border:0;border-radius:9px;padding:10px 16px;background:#fff;color:#182544;font:inherit;font-weight:700;cursor:pointer}@page{size:A4 landscape;margin:10mm}@media print{body{padding:0;background:#fff}.print-toolbar{display:none}.summary div{break-inside:avoid}}</style><header><h1>Study OS Report</h1><p>${r.from===r.to?'Daily report':'Period report'} · From ${$safe(r.from)} to ${$safe(r.to)}${r.subject!=='all'?' · '+$safe(r.subject):' · All subjects'}</p></header><div class="summary"><div>Study time: ${fmt(r.sessions.reduce((a,x)=>a+x.duration,0))}</div><div>Sessions: ${fa(r.sessions.length)}</div><div>Tests: ${fa(r.tests.reduce((a,x)=>a+x.count,0))}</div></div>${dailySummary}${sections}<div class="report-footer">Prepared with Study OS · ${new Date().toLocaleDateString('en-US-u-ca-persian-nu-latn')}</div><div class="print-toolbar"><span>Preview ready. Choose Print / Save as PDF.</span><button type="button" id="printNow">Print / Save as PDF</button></div><script>window.addEventListener('load',async()=>{try{if(document.fonts?.ready)await document.fonts.ready}catch(e){}document.getElementById('printNow')?.addEventListener('click',()=>window.print());});<\\/script></html>`;
 w.document.open();w.document.write(html);w.document.close();
}
function printSevenDailyPDFsV93(){
 const r=getReportRange();
 const fromDate=new Date(`${r.from}T12:00:00`),toDate=new Date(`${r.to}T12:00:00`);
 const selectedDays=Math.round((toDate-fromDate)/86400000)+1;
 if(!Number.isFinite(selectedDays)||selectedDays!==7){alert('برای دریافت هفت PDF روزانهٔ مستقل، بازهٔ گزارش را دقیقاً روی هفت روز تنظیم کن.');return;}
 const days=Array.from({length:7},(_,i)=>addDays(r.from,i));
 const old=document.getElementById('v93DailyPdfChooser');if(old)old.remove();
 const overlay=document.createElement('div');overlay.id='v93DailyPdfChooser';overlay.className='v93-media-overlay';
 overlay.innerHTML=`<div class="v93-media-dialog" role="dialog" aria-modal="true" aria-labelledby="v93DailyPdfTitle"><div class="v93-media-head"><div><small>SEPARATE DAILY PDFS</small><h2 id="v93DailyPdfTitle">هفت گزارش روزانهٔ جداگانه</h2></div><button class="v93-icon-action" id="v93DailyPdfClose" aria-label="بستن">×</button></div><p class="v93-muted-note">هر روز را جداگانه باز کن و در پنجرهٔ چاپ Chrome گزینهٔ «ذخیره به‌صورت PDF» را بزن. بازکردن تک‌به‌تک، از مسدودشدن هفت پنجره توسط مرورگر جلوگیری می‌کند.</p><div class="v93-pdf-day-list">${days.map((d,i)=>`<button class="os-btn subtle" data-pdf-day="${$safe(d)}">${fa(i+1)} · ${$safe(dateFull(d))} · بازکردن گزارش</button>`).join('')}</div></div>`;
 document.body.appendChild(overlay);overlay.querySelector('#v93DailyPdfClose').onclick=()=>overlay.remove();overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove()});
 overlay.querySelectorAll('[data-pdf-day]').forEach(btn=>btn.addEventListener('click',()=>openDailyPdfV93(btn.dataset.pdfDay)));
}
function openDailyPdfV93(day){
 const w=window.open('','_blank');if(!w){alert('مرورگر اجازهٔ بازکردن پنجره را نداد. برای این سایت Pop-ups را مجاز کن یا از گزارش روزانه همان تاریخ استفاده کن.');return;}
 const r=getTotals(day,day,'all'),rows=reportRows(r),totals={study:r.sessions.reduce((a,x)=>a+x.duration,0),sessions:r.sessions.length,tests:r.tests.reduce((a,x)=>a+x.count,0),tasks:r.tasks.length,done:r.tasks.filter(x=>x.done).length};
 const sessionsHtml=r.sessions.length?`<table><thead><tr><th>درس</th><th>نوع فعالیت</th><th>مدت</th><th>شروع</th><th>پایان</th><th>فعالیت مرتبط</th></tr></thead><tbody>${r.sessions.map(x=>`<tr><td>${$safe(x.subject||'—')}</td><td>${$safe(kindLabelV51(x.kind)||'مطالعه')}</td><td>${fmt(x.duration)}</td><td>${$safe(x.startTime||'—')}</td><td>${$safe(x.endTime||'—')}</td><td>${$safe(x.planTitle||'—')}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">جلسه‌ای برای این روز ثبت نشده است.</p>';
 const planRows=r.plans.length?`<table><thead><tr><th>فعالیت برنامه‌ریزی‌شده</th><th>درس</th><th>زمان</th><th>مدت</th><th>وضعیت</th></tr></thead><tbody>${r.plans.map(x=>`<tr><td>${$safe(x.title)}</td><td>${$safe(x.subject||'—')}</td><td>${x.timeFlexible?'بدون ساعت ثابت':$safe(x.start||'—')}</td><td>${minuteText(x.minutes)}</td><td>${x.done?'انجام‌شده':'انجام‌نشده'}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">برنامه‌ای برای این روز ثبت نشده است.</p>';
 const taskRows=r.tasks.length?`<table><thead><tr><th>کار</th><th>درس</th><th>وضعیت</th></tr></thead><tbody>${r.tasks.map(x=>`<tr><td>${$safe(x.title)}</td><td>${$safe(x.subject||'—')}</td><td>${x.done?'انجام‌شده':'انجام‌نشده'}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">کاری برای این روز ثبت نشده است.</p>';
 const testItems=r.tests.flatMap(t=>Object.entries(t.bySubject||{}).map(([subject,total])=>{const st=t.bySubjectStatus?.[subject]||{};return {subject,total,correct:st.correct||0,wrong:st.wrong||0,blank:st.blank||0,answered:st.answered||0,unknown:st.unknown||0}}));
 const testHtml=testItems.length?`<table><thead><tr><th>درس</th><th>کل</th><th>درست</th><th>غلط</th><th>نزده</th><th>پاسخ‌داده</th><th>نامشخص</th></tr></thead><tbody>${testItems.map(x=>`<tr><td>${$safe(x.subject)}</td><td>${fa(x.total)}</td><td>${fa(x.correct)}</td><td>${fa(x.wrong)}</td><td>${fa(x.blank)}</td><td>${fa(x.answered)}</td><td>${fa(x.unknown)}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">تستی برای این روز ثبت نشده است.</p>';
 const html=`<!doctype html><html lang="en" dir="ltr"><meta charset="utf-8"><title>Daily report ${$safe(day)}</title><style>*{box-sizing:border-box}body{font:12px Manrope,Inter,"Segoe UI",Arial,sans-serif;padding:26px;color:#17233c;background:#f6f8fc;direction:ltr;line-height:1.75}header{border-bottom:3px solid #6679c6;padding-bottom:14px;margin-bottom:18px}h1{font-size:23px;margin:0 0 6px}h2{font-size:15px;margin:22px 0 8px;color:#33436c}.sub,.empty{color:#65718a}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:16px 0}.metric{padding:11px;border:1px solid #dce2ee;border-radius:10px;background:white}.metric b{display:block;font-size:19px;margin-top:5px;color:#26395f}table{width:100%;border-collapse:collapse;margin-top:8px;background:white;page-break-inside:auto}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}td,th{border:1px solid #dce2ee;padding:7px;text-align:left;vertical-align:top}th{background:#edf0f8;color:#27385e}section{break-inside:auto;margin-top:14px}.report-footer{margin-top:26px;padding-top:10px;border-top:1px solid #dce2ee;color:#65718a;font-size:10px}@page{size:A4;margin:12mm}@media print{body{padding:0;background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}.metric,table{break-inside:avoid}h2{break-after:avoid}}</style><header><h1>Study OS Daily Report</h1><div class="sub">${$safe(dateFull(day))} · Generated on ${new Date().toLocaleString('en-US-u-ca-persian-nu-latn')}</div></header><div class="metrics"><div class="metric">Study time<b>${fmt(totals.study)}</b></div><div class="metric">Sessions<b>${fa(totals.sessions)}</b></div><div class="metric">Tests<b>${fa(totals.tests)}</b></div><div class="metric">Completed tasks<b>${fa(totals.done)} From ${fa(totals.tasks)}</b></div></div><section><h2>Daily performance</h2><table><thead><tr><th>Date</th><th>Study</th><th>Sessions</th><th>Tests</th><th>Correct</th><th>Incorrect</th><th>Blank</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${$safe(x.date)}</td><td>${fmt(x.study)}</td><td>${fa(x.sessions)}</td><td>${fa(x.tests)}</td><td>${fa(x.correct)}</td><td>${fa(x.wrong)}</td><td>${fa(x.blank)}</td></tr>`).join('')}</tbody></table></section><section><h2>Test details by subject</h2>${testHtml}</section><section><h2>Saved sessions</h2>${sessionsHtml}</section><section><h2>Daily plan</h2>${planRows}</section><section><h2>Task checklist</h2>${taskRows}</section><footer class="report-footer">Single-day report · Study OS · Data is drawn only from saved records for this date.</footer><script>window.onload=()=>setTimeout(()=>window.print(),450)<\/script></html>`;
 w.document.open();w.document.write(html);w.document.close();
}
function fullBackup(){const examDB=getExamDB();const pack={app:'PasokhBargStudyOS',version:49,exportedAt:new Date().toISOString(),examDB,studyData:data,theme:document.documentElement.classList.contains('dark')?'dark':'light'};downloadFile(JSON.stringify(pack,null,2),'pasokh-barg-full-backup.json','application/json')}
function restoreBackup(file){const reader=new FileReader();reader.onload=()=>{try{const p=JSON.parse(reader.result);if(!p||typeof p!=='object')throw Error('invalid');let nextStudy=null,nextExam=null;if(p.app==='PasokhBargStudyOS'){nextStudy=p.studyData;nextExam=p.examDB}else if(Array.isArray(p.sessions)&&p.tasks){nextStudy=p}else if(Array.isArray(p.books)){nextExam=p}else throw Error('format');if(nextStudy&&!Array.isArray(nextStudy.sessions))throw Error('study');if(nextExam&&!Array.isArray(nextExam.books))throw Error('exam');if(!nextStudy&&!nextExam)throw Error('empty backup');try{localStorage.setItem(STORAGE+'_before_restore',JSON.stringify(data));localStorage.setItem(EXAM_STORAGE+'_before_restore',localStorage.getItem(EXAM_STORAGE)||'{}')}catch(e){alert('پشتیبان موقت ساخته نشد؛ بازیابی لغو شد تا اطلاعات فعلی امن بماند.');return}if(!confirm('اطلاعات انتخاب‌شده جایگزین اطلاعات فعلی شود؟ قبل از جایگزینی یک پشتیبان موقت ساخته شده است.'))return;if(nextStudy)data=normalizeData(nextStudy);if(nextExam)localStorage.setItem(EXAM_STORAGE,JSON.stringify(nextExam));if(p.theme==='dark'||p.theme==='light')applyTheme(p.theme==='dark');if(p.localSettings&&typeof p.localSettings==='object'){const syncKeys=['pasokhBargDigitalV2','pasokhBargStudyOS_v2','pasokhBargLiveCorrectMode','pasokhBargTheme','pasokhBargSidebarCollapsed','pasokhBargAmbientMotion_v1','pasokhBargPrismModeV60','pasokhBargPrismStrengthV60','pasokhBargPrismSpeedV60','pasokhBargPrismPaletteV61','pasokhBargPrismHoverV61','pasokhBargPrismLiftV61','pasokhBargPrismPaletteV63','pasokhBargPrismCustomV63','pasokhBargPrismThicknessV63','pasokhBargPrismGlowV63','pasokhBargPrismPowerV65'];syncKeys.forEach(k=>{if(Object.prototype.hasOwnProperty.call(p.localSettings,k))localStorage.setItem(k,String(p.localSettings[k]));else localStorage.removeItem(k)})}save();alert('بازیابی انجام شد. صفحه دوباره بارگذاری می‌شود.');location.reload()}catch(e){alert('فایل پشتیبان معتبر یا قابل‌شناسایی نیست.')}finally{$('sRestoreFile').value=''}};reader.readAsText(file,'utf-8')}
function render(){if(activeTab==='dash')renderDash();else if(activeTab==='planner')renderPlanner();else if(activeTab==='tasks')renderTasks();else if(activeTab==='stopwatch')renderStopwatch();else if(activeTab==='reports')renderReports();else if(activeTab==='review')renderReview();else if(['calendar','manual','assistant','admin'].includes(activeTab))window.StudyOSV93?.renderTab(activeTab)}
const osRoot=$('studyOS');
function setNavOpen(open){
 osRoot.classList.toggle('nav-open',!!open);
 document.body.classList.toggle('study-nav-open-v67',!!open);
 $('osNavToggle').setAttribute('aria-expanded',String(!!open));
}
$('osNavToggle').onclick=()=>setNavOpen(!osRoot.classList.contains('nav-open'));
$('osNavClose').onclick=()=>setNavOpen(false);
$('osNavBackdrop').onclick=()=>setNavOpen(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&osRoot.classList.contains('nav-open')){setNavOpen(false);$('osNavToggle').focus();}});
function enterStudyOSV63(){clearTimeout(osRoot._transitionTimerV63);osRoot.classList.remove('study-transition-out-v63','study-transition-in-v63');osRoot.classList.add('study-transition-pre-v63');osRoot.style.display='block';document.body.classList.add('study-os-active-v63');document.documentElement.classList.remove('study-os-booting-v112');setNavOpen(false);render();requestAnimationFrame(()=>requestAnimationFrame(()=>{osRoot.classList.remove('study-transition-pre-v63');osRoot.classList.add('study-transition-in-v63');clearTimeout(osRoot._transitionInFinishV66);osRoot._transitionInFinishV66=setTimeout(()=>osRoot.classList.remove('study-transition-in-v63'),380)}));}
function leaveStudyOSV63(){clearTimeout(osRoot._transitionTimerV63);setNavOpen(false);osRoot.classList.remove('study-transition-in-v63','study-transition-pre-v63');osRoot.classList.add('study-transition-out-v63');document.body.classList.remove('study-os-active-v63');osRoot._transitionTimerV63=setTimeout(()=>{if(osRoot.classList.contains('study-transition-out-v63')){osRoot.style.display='none';osRoot.classList.remove('study-transition-out-v63')}if(window.__refreshExamAfterCloudV89)window.__refreshExamAfterCloudV89();},320);}
$('studyOSBtn').onclick=enterStudyOSV63; window.closeStudyOSV63=leaveStudyOSV63;
document.querySelectorAll('#sTabs [data-tab]').forEach(b=>b.onclick=()=>{setNavOpen(false);setTab(b.dataset.tab)});$('sExport').onclick=fullBackup;$('sRestore').onclick=()=>$('sRestoreFile').click();$('sRestoreFile').onchange=e=>{const f=e.target.files?.[0];if(f)restoreBackup(f)};
$('themeMode').onclick=()=>applyTheme(!document.documentElement.classList.contains('dark'));
function applyTheme(dark,persist=true){document.documentElement.classList.toggle('dark',!!dark);document.documentElement.style.colorScheme=dark?'dark':'light';$('studyOS').classList.toggle('darkish',!!dark);const t=$('themeToggle');if(t)t.textContent=dark?'☀️ حالت روشن':'🌙 حالت تاریک';const b=$('themeMode');if(b)b.textContent=dark?'☀':'◐';if(persist){try{localStorage.setItem('pasokhBargTheme',dark?'dark':'light')}catch(e){}}window.__syncAnswerPipTheme?.()}
window.StudyOSSetThemeMode=function(mode){const m=['system','light','dark'].includes(mode)?mode:'system';const dark=m==='system'?!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches):m==='dark';applyTheme(dark,m!=='system');if(m==='system'){try{localStorage.setItem('pasokhBargTheme','system')}catch(e){}}document.documentElement.dataset.themeMode=m;return m;};
const studyOSColorSchemeQuery=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
const syncStudyOSSystemTheme=()=>{let mode='system';try{mode=localStorage.getItem('pasokhBargTheme')||'system'}catch(e){}if(mode==='system')window.StudyOSSetThemeMode('system')};
if(studyOSColorSchemeQuery){if(studyOSColorSchemeQuery.addEventListener)studyOSColorSchemeQuery.addEventListener('change',syncStudyOSSystemTheme);else if(studyOSColorSchemeQuery.addListener)studyOSColorSchemeQuery.addListener(syncStudyOSSystemTheme);} 

// V56: a quiet, persistent switch for ambient colour movement only.
const AMBIENT_MOTION_KEY_V56='pasokhBargAmbientMotion_v1';
const systemPrefersReducedMotionV56=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let ambientMotionEnabledV56=true;
try{
  const savedMotion=localStorage.getItem(AMBIENT_MOTION_KEY_V56);
  ambientMotionEnabledV56=savedMotion===null?!systemPrefersReducedMotionV56:savedMotion==='on';
}catch(e){ambientMotionEnabledV56=!systemPrefersReducedMotionV56;}
function applyAmbientMotionV56(enabled,persist=true){
  ambientMotionEnabledV56=!!enabled;
  document.documentElement.classList.toggle('ambient-motion-off',!ambientMotionEnabledV56);
  document.documentElement.classList.toggle('ambient-motion-enabled',ambientMotionEnabledV56);
  document.documentElement.classList.toggle('ambient-motion-user-on',ambientMotionEnabledV56&&systemPrefersReducedMotionV56);
  const control=$('osMotionToggle');
  if(control){
    control.textContent=ambientMotionEnabledV56?'≈':'·';
    control.setAttribute('aria-pressed',String(ambientMotionEnabledV56));
    control.setAttribute('aria-label',ambientMotionEnabledV56?'حرکت رنگ‌ها: روشن':'حرکت رنگ‌ها: خاموش');
    control.title=`حرکت رنگ‌ها: ${ambientMotionEnabledV56?'روشن':'خاموش'}`;
    control.classList.toggle('is-on',ambientMotionEnabledV56);
    control.disabled=false;
  }
  if(persist){try{localStorage.setItem(AMBIENT_MOTION_KEY_V56,ambientMotionEnabledV56?'on':'off')}catch(e){}}
}
$('osMotionToggle').onclick=()=>applyAmbientMotionV56(!ambientMotionEnabledV56);
applyAmbientMotionV56(ambientMotionEnabledV56,false);
$('themeToggle').onclick=()=>window.StudyOSSetThemeMode(document.documentElement.classList.contains('dark')?'light':'dark');
try{const stored=localStorage.getItem('pasokhBargTheme');window.StudyOSSetThemeMode(stored==='dark'||stored==='light'?stored:'system')}catch(e){window.StudyOSSetThemeMode('system')}
// Existing global backup now includes both the exam answer sheet and Study OS history.
if($('exportAll'))$('exportAll').onclick=fullBackup;
if($('importBtn'))$('importBtn').onclick=()=>$('sRestoreFile').click();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkClock()});
window.addEventListener('beforeunload',()=>{const t=data.settings.stopwatch;if(t&&t.running){t.accumulatedSeconds=elapsed(t);t.startedAt=Date.now();save()}});
if(!data.settings.selectedDate) data.settings.selectedDate=today();
if(data.settings.stopwatch?.running)startClock();
if(data.settings.stopwatch&&data.settings.stopwatch.targetSeconds&&elapsed(data.settings.stopwatch)>=data.settings.stopwatch.targetSeconds&&!data.settings.stopwatch.alarmPlayed){alarmNeedsClick=true;}
save();

// ---------- Study OS v51: evidence-led, low-clutter workflow layer ----------
const normalizeDataV50 = normalizeData;
normalizeData = function(raw){
  const d = normalizeDataV50(raw);
  d.reviewSchedule = d.reviewSchedule && typeof d.reviewSchedule === 'object' ? d.reviewSchedule : {};
  d.goals = d.goals && typeof d.goals === 'object' ? d.goals : {};
  d.settings = d.settings && typeof d.settings === 'object' ? d.settings : {};
  return d;
};
data.reviewSchedule = data.reviewSchedule && typeof data.reviewSchedule === 'object' ? data.reviewSchedule : {};
data.goals = data.goals && typeof data.goals === 'object' ? data.goals : {};
data.studyOsVersion = 5;
let taskDragIdV51 = null;

function kindLabelV51(kind){return ({study:'مطالعه',test:'تست‌زنی',review:'مرور',analysis:'تحلیل آزمون',language:'زبان',summary:'جمع‌بندی',book:'مطالعه کتاب'})[kind]||'کار دیگر'}
function safeSubjectListV51(){return getSubjects().filter(Boolean).slice(0,8)}
function dayLearningTotalsV51(date){
  const sessions=sessionsFor(date),tests=testsFor(date),tasks=tasksFor(date),plans=plansFor(date);
  return {seconds:sessions.reduce((a,x)=>a+(Number(x.duration)||0),0),tests:tests.count,done:tasks.filter(x=>x.done).length,total:tasks.length,planDone:plans.filter(x=>x.done).length,planTotal:plans.length};
}
function renderDash(){
  const date=selectedDate,week=startOfWeekDates(date),sessionsByDay=new Map(week.map(d=>[d,[]])),active=data.settings.stopwatch;
  for(const session of data.sessions||[]){const bucket=sessionsByDay.get(session.date);if(bucket)bucket.push(session)}
  const logs=sessionsByDay.get(date)||[],live=active&&active.firstStartedAt&&dateKey(new Date(active.firstStartedAt))===date?elapsed(active):0;
  const sec=logs.reduce((a,x)=>a+(Number(x.duration)||0),0)+live;
  const tasks=tasksFor(date),done=tasks.filter(x=>x.done).length,plans=plansFor(date).slice().sort((a,b)=>(!!a.timeFlexible)-(!!b.timeFlexible)||String(a.start||'23:59').localeCompare(String(b.start||'23:59')));
  const planMin=plans.reduce((a,x)=>a+(Number(x.minutes)||0),0),testByDay=new Map(testRows().map(row=>[row.date,row])),tests=testByDay.get(date)||{date,count:0,bySubject:{},statuses:{correct:0,wrong:0,blank:0,answered:0,unknown:0}};
  const weekSessions=[];for(const bucket of sessionsByDay.values())weekSessions.push(...bucket);
  const weekTotal=weekSessions.reduce((a,x)=>a+(Number(x.duration)||0),0);
  const activeDays=week.filter(d=>(sessionsByDay.get(d)||[]).length||(testByDay.get(d)?.count||0)>0).length;
  const subj={};weekSessions.forEach(s=>subj[s.subject]=(subj[s.subject]||0)+(Number(s.duration)||0));
  const subjectRows=Object.entries(subj).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));
  const weekBars=week.map(d=>({label:dayName(d),short:dayName(d).slice(0,2),value:(sessionsByDay.get(d)||[]).reduce((a,s)=>a+(Number(s.duration)||0),0)}));
  const goalMinutes=Math.max(30,Math.min(600,Number(data.goals.dailyStudyMinutes)||180));
  const progress=Math.min(100,sec/(goalMinutes*60)*100);
  const known=tests.statuses.correct+tests.statuses.wrong+tests.statuses.blank;
  const rate=known?Math.round(tests.statuses.correct/known*100):null;
  const dueCount=countDueReviewItemsV61();
  const nextPlan=plans.find(p=>!p.done);
  const subjects=safeSubjectListV51();
  const taskRows=tasks.slice(0,5).map(t=>`<label class="home-task ${t.done?'is-done':''}"><input type="checkbox" data-home-task="${$safe(t.id)}" ${t.done?'checked':''}><span>${$safe(t.title)}</span><small>${$safe(t.subject||'')}</small></label>`).join('');
  panel.innerHTML=`
  <div class="home-head">
    <div><span class="eyebrow">خلاصهٔ روز</span><h2>${date===today()?'امروز':dateFull(date)}</h2><p>یک نگاه به کارهای امروزت؛ بعد فقط قدم بعدی را شروع کن.</p></div>
    <div class="home-head-actions"><input type="date" id="dashDate" value="${date}" aria-label="انتخاب روز"><button class="os-icon-btn" id="dashStart" title="شروع زمان‌سنج" aria-label="شروع زمان‌سنج">▶</button></div>
  </div>
  <div class="home-grid-main">
    <section class="os-card home-focus-card">
      <div class="home-card-top"><span class="home-kicker">تمرکز امروز</span><span class="home-live ${active?.running?'on':''}">${active?.running?'● در حال مطالعه':'● آمادهٔ شروع'}</span></div>
      <div class="home-focus-content">
        <div class="home-ring" style="--progress:${progress}%"><div><strong>${fa(Math.floor(sec/3600))}<small>ساعت</small></strong><span>${fa(Math.floor(sec%3600/60))} دقیقه</span></div></div>
        <div class="home-focus-copy"><strong>${fmt(sec)}</strong><span>از ${minuteText(goalMinutes)} هدف روزانه</span><div class="home-goal-choices">${[120,180,240,300].map(m=>`<button class="quick-chip ${goalMinutes===m?'active':''}" data-daily-goal="${m}">${fa(m/60)} ساعت</button>`).join('')}</div></div>
      </div>
      <div class="home-progress-line"><i style="width:${progress}%"></i></div>
      <div class="home-progress-foot"><span>${progress>=100?'به هدف امروز رسیدی':`${fa(Math.max(0,goalMinutes-Math.floor(sec/60)))} دقیقه تا هدف`}</span><span>${fa(Math.round(progress))}٪</span></div>
    </section>
    <section class="os-card home-next-card">
      <div class="section-head"><h3>قدم بعدی</h3><button class="os-btn subtle" data-go="planner">برنامه</button></div>
      ${nextPlan?`<div class="next-plan-time">${$safe(nextPlan.start)} <span>·</span> ${minuteText(nextPlan.minutes)}</div><div class="next-plan-title">${$safe(nextPlan.title)}</div><div class="next-plan-sub">${$safe(nextPlan.subject)} · ${kindLabelV51(nextPlan.kind)}</div><button class="os-btn primary home-next-start" data-start-plan="${$safe(nextPlan.id)}">شروع این کار <span>▶</span></button>`:'<div class="home-empty-next"><span>✦</span><b>برنامهٔ بعدی مشخص نیست</b><small>یک فعالیت کوتاه اضافه کن تا شروع ساده‌تر شود.</small><button class="os-btn primary" data-go="planner">افزودن برنامه</button></div>'}
    </section>
  </div>
  <div class="metric-grid home-metrics">
    ${metric('تست‌های امروز',fa(tests.count),`درست ${fa(tests.statuses.correct)} · غلط ${fa(tests.statuses.wrong)} · نزده ${fa(tests.statuses.blank)}`,'✓','#62d3a6')}
    ${metric('کارهای انجام‌شده',`${fa(done)} از ${fa(tasks.length)}`,'چک‌لیست امروز','☷','#e8bf76')}
    ${metric('جلسه‌های مطالعه',fa(logs.length+(live?1:0)),live?'یک جلسه در جریان':'ثبت امروز','◷','#74c8ee')}
    ${metric('مرورهای رسیده',fa(dueCount),'از سؤال‌های خود آزمون‌ها','↻','#bd9af2')}
  </div>
  <div class="home-subject-start os-card"><div class="section-head"><h3>شروع سریع</h3><small>بدون پرکردن فرم</small></div><div class="home-subject-chips">${subjects.map((s,i)=>`<button class="subject-start-chip" data-start-subject="${$safe(s)}"><i>${['◉','◇','△','□','✳','○','⌁','✦'][i%8]}</i>${$safe(s)}</button>`).join('')}</div></div>
  <div class="split-grid home-lower-grid">
    <section class="os-card"><div class="section-head"><h3>ریتم این هفته</h3><small>${fa(activeDays)} روز فعال · ${fmt(weekTotal)}</small></div>${bars(weekBars)}<div class="home-week-dots">${week.map(d=>{const activeDay=!!(sessionsFor(d).length||testsFor(d).count);return `<span class="${activeDay?'active':''} ${d===today()?'today':''}" title="${$safe(dayName(d))} · ${activeDay?'فعال':'بدون ثبت'}"></span>`}).join('')}</div></section>
    <section class="os-card"><div class="section-head"><h3>کارهای امروز</h3><button class="os-btn subtle" data-go="tasks">همه</button></div><div class="home-task-list">${taskRows||'<div class="empty-state">فهرست امروز خالی است.</div>'}</div><div class="home-task-foot"><span>${fa(done)} از ${fa(tasks.length)} انجام‌شده</span><div class="task-progress"><span style="width:${tasks.length?done/tasks.length*100:0}%"></span></div></div></section>
  </div>
  <div class="split-grid home-bottom-grid">
    <section class="os-card"><div class="section-head"><h3>تقسیم زمان درس‌ها</h3><small>۷ روز اخیر</small></div>${donut(subjectRows,fmt(weekTotal),'زمان مطالعه','هنوز زمان مطالعه‌ای ثبت نشده.')}</section>
    <section class="os-card"><div class="section-head"><h3>نتیجهٔ تست امروز</h3><small>${rate===null?'هنوز تصحیح نشده':`دقت پاسخ‌های تصحیح‌شده ${fa(rate)}٪`}</small></div>${donut([['درست',tests.statuses.correct],['غلط',tests.statuses.wrong],['نزده',tests.statuses.blank],['پاسخ‌داده',tests.statuses.answered],['نامشخص',tests.statuses.unknown]].filter(x=>x[1]>0).map(([label,value])=>({label,value})),fa(tests.count),'تست امروز','امروز هنوز تستی ثبت نشده.')}</section>
  </div>
  <div class="home-nudge"><span>✧</span><div><b>${dueCount?`${fa(dueCount)} سؤال برای مرور داری`:'یک یادآوری کوچک'}</b><small>${dueCount?'مرور را از سؤال‌های قبلی شروع کن؛ لازم نیست دوباره همهٔ فصل را بخوانی.':'بعد از مطالعه، چند سؤال را بدون نگاه‌کردن به پاسخ از حافظه جواب بده.'}</small></div><button class="os-btn subtle" data-go="review">${dueCount?'رفتن به مرور':'مرور سؤال‌ها'}</button></div>`;
  $('dashDate').onchange=e=>{saveSelectedDate(e.target.value);renderDash()};
  $('dashStart').onclick=()=>startStopwatch({subject:getSubjects()[0],targetSeconds:Number(data.settings.selectedGoal??3600),kind:'study'});
  panel.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>setTab(b.dataset.go));
  panel.querySelectorAll('[data-daily-goal]').forEach(b=>b.onclick=()=>{data.goals.dailyStudyMinutes=Number(b.dataset.dailyGoal);save();renderDash()});
  panel.querySelectorAll('[data-start-subject]').forEach(b=>b.onclick=()=>startStopwatch({subject:b.dataset.startSubject,targetSeconds:Number(data.settings.selectedGoal??3600),kind:'study'}));
  panel.querySelectorAll('[data-start-plan]').forEach(b=>b.onclick=()=>{const f=planFind(b.dataset.startPlan);if(f)startStopwatch({subject:f.item.subject,targetSeconds:f.item.minutes*60,planId:f.item.id,planTitle:f.item.title,kind:f.item.kind})});
  panel.querySelectorAll('[data-home-task]').forEach(c=>c.onchange=()=>{const t=tasksFor(date).find(x=>x.id===c.dataset.homeTask);if(t){t.done=c.checked;t.completedAt=c.checked?new Date().toISOString():null;save();renderDash()}});
  const reviewTile=panel.querySelector('.home-metrics .metric:last-child');
  if(reviewTile){reviewTile.classList.add('metric-link');reviewTile.setAttribute('role','button');reviewTile.setAttribute('tabindex','0');reviewTile.setAttribute('aria-label','باز کردن مرور سؤال‌ها');reviewTile.addEventListener('click',()=>setTab('review'));reviewTile.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setTab('review')}});}
  updateReviewNavBadgeV53();
}


function renderTasks(){
  const list=tasksFor(selectedDate),done=list.filter(x=>x.done).length,visibleTasks=list.slice(0,taskVisibleLimitV61),subject=data.settings.taskSubject||getSubjects()[0];
  const templates={full:[['study','مطالعه'],['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور'],['language','زبان']],light:[['study','مطالعه'],['review','مرور'],['language','زبان']],exam:[['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور']],review:[['review','مرور'],['test','تست کوتاه'],['analysis','بررسی غلط‌ها']]};
  const names={study:'مطالعه',test:'تست‌زنی',analysis:'تحلیل آزمون',review:'مرور',language:'زبان انگلیسی',summary:'جمع‌بندی',book:'مطالعه کتاب',other:'کار دیگر'};
  panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">چک‌لیست ساده</span><h2>کارهای امروز</h2><p>${dateFull(selectedDate)}</p></div><input type="date" id="taskDate" value="${selectedDate}" style="width:auto"></div>
  <section class="os-card"><div class="section-head"><h3>یک فهرست آماده بساز</h3><small>${fa(done)} از ${fa(list.length)} انجام‌شده</small></div>
  <div class="task-v51-top"><div class="control"><label>درس</label>${makeSubjectSelect('taskSubject',subject)}</div><div class="task-v51-templates"><button class="quick-chip" data-task-template="full">روز معمولی</button><button class="quick-chip" data-task-template="light">روز سبک</button><button class="quick-chip" data-task-template="exam">روز آزمون</button><button class="quick-chip" data-task-template="review">روز مرور</button><button class="quick-chip" data-copy-yesterday title="کپی کارهای دیروز">کپی دیروز</button></div></div>
  <div class="task-presets">${TASK_PRESETS.filter(([v])=>v!=='other').slice(0,7).map(([v,l])=>`<button class="quick-chip" data-task-add="${v}">＋ ${l}</button>`).join('')}</div>
  <div class="${customTaskOpen?'':'hidden'}" id="customTaskArea"><div class="quick-row"><input id="customTaskTitle" placeholder="نام کار دلخواه" style="flex:1;min-width:180px"><button class="os-btn primary" id="customTaskSave">افزودن</button></div></div><button class="os-btn subtle" id="taskCustomToggle">＋ کار دلخواه</button>
  <div class="task-v51-footer"><span>${fa(done)} از ${fa(list.length)} انجام‌شده</span><div class="task-progress"><span style="width:${list.length?done/list.length*100:0}%"></span></div><button class="os-btn subtle" data-mark-all>${done===list.length&&list.length?'برداشتن تیک‌ها':'تیک همه'}</button></div>
  <div class="task-v51-list" id="taskV51List">${visibleTasks.length?visibleTasks.map(t=>`<div class="task-v51-row ${t.done?'is-done':''}" draggable="true" data-task-id="${$safe(t.id)}"><input type="checkbox" data-task-done="${$safe(t.id)}" ${t.done?'checked':''} aria-label="انجام شد"><span class="task-v51-name">${$safe(t.title)}</span><small>${$safe(t.subject||'')}</small><button class="priority-dot ${t.priority==='high'?'high':t.priority==='later'?'later':''}" data-task-priority="${$safe(t.id)}" title="تغییر اولویت">${t.priority==='high'?'★':t.priority==='later'?'·':'☆'}</button><div class="task-v51-actions"><button class="os-btn subtle" data-task-start="${$safe(t.id)}" title="شروع" aria-label="شروع">▶</button><button class="os-btn danger" data-task-delete="${$safe(t.id)}" title="حذف" aria-label="حذف">×</button></div></div>`).join(''):'<div class="empty-state">فهرست امروز خالی است؛ از چند گزینهٔ بالا شروع کن.</div>'}</div>${list.length>visibleTasks.length?`<button type="button" class="os-btn subtle task-more-v61" id="taskShowMoreV61">نمایش ${fa(Math.min(100,list.length-visibleTasks.length))} کار دیگر · ${fa(visibleTasks.length)} از ${fa(list.length)}</button>`:''}
  <div class="task-v51-footer"><small>برای مرتب‌کردن، هر کار را بکش و جابه‌جا کن.</small><button class="os-btn subtle" data-clear-done>پاک‌کردن انجام‌شده‌ها</button></div></section>`;
  $('taskDate').onchange=e=>{taskVisibleLimitV61=100;saveSelectedDate(e.target.value);renderTasks()};if($('taskShowMoreV61'))$('taskShowMoreV61').onclick=()=>{taskVisibleLimitV61+=100;renderTasks()};
  $('taskSubject').onchange=()=>{data.settings.taskSubject=$('taskSubject').value;save()};
  panel.querySelectorAll('[data-task-template]').forEach(b=>b.onclick=()=>{const arr=templates[b.dataset.taskTemplate]||[];let added=0;arr.forEach(([kind,title])=>{if(!tasksFor(selectedDate).some(t=>t.kind===kind&&t.subject===$('taskSubject').value&&!t.done)){tasksFor(selectedDate).push({id:makeId(),title,subject:$('taskSubject').value,kind,done:false,priority:'normal',createdAt:new Date().toISOString()});added++}});if(added){taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();renderTasks()}else alert('این فهرست از قبل برای امروز ساخته شده است.')});
  panel.querySelector('[data-copy-yesterday]')?.addEventListener('click',()=>{const source=tasksFor(addDays(selectedDate,-1)),target=tasksFor(selectedDate);let added=0;source.forEach(t=>{if(!target.some(x=>x.title===t.title&&x.subject===t.subject)){const copy={...t,id:makeId(),done:false,priority:t.priority||'normal',completedAt:null,createdAt:new Date().toISOString()};delete copy.planId;target.push(copy);added++}});if(added){taskVisibleLimitV61=Math.max(taskVisibleLimitV61,target.length);save();renderTasks()}else alert('کار تازه‌ای برای کپی‌کردن پیدا نشد.')});
  panel.querySelectorAll('[data-task-add]').forEach(b=>b.onclick=()=>{const kind=b.dataset.taskAdd,sub=$('taskSubject').value,title=names[kind]||'کار دیگر';if(tasksFor(selectedDate).some(t=>t.kind===kind&&t.subject===sub&&!t.done)){alert('این کار برای امروز از قبل در فهرست هست.');return}tasksFor(selectedDate).push({id:makeId(),title,subject:sub,kind,done:false,priority:'normal',createdAt:new Date().toISOString()});taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();renderTasks()});
  $('taskCustomToggle').onclick=()=>{customTaskOpen=!customTaskOpen;renderTasks();if(customTaskOpen)$('customTaskTitle')?.focus()};
  if($('customTaskSave'))$('customTaskSave').onclick=()=>{const title=$('customTaskTitle').value.trim();if(!title)return;tasksFor(selectedDate).push({id:makeId(),title,subject:$('taskSubject').value,kind:'custom',done:false,priority:'normal',createdAt:new Date().toISOString()});taskVisibleLimitV61=Math.max(taskVisibleLimitV61,tasksFor(selectedDate).length);save();customTaskOpen=false;renderTasks()};
  panel.querySelector('[data-mark-all]').onclick=()=>{const mark=!(list.length&&done===list.length);list.forEach(t=>{t.done=mark;t.completedAt=mark?new Date().toISOString():null});save();renderTasks()};
  panel.querySelector('[data-clear-done]').onclick=()=>{const old=tasksFor(selectedDate);data.tasks[selectedDate]=old.filter(t=>!t.done);save();renderTasks()};
  panel.querySelectorAll('[data-task-done]').forEach(c=>c.onchange=()=>{const t=tasksFor(selectedDate).find(x=>x.id===c.dataset.taskDone);if(t){t.done=c.checked;t.completedAt=c.checked?new Date().toISOString():null;save();renderTasks()}});
  panel.querySelectorAll('[data-task-delete]').forEach(b=>b.onclick=()=>{data.tasks[selectedDate]=tasksFor(selectedDate).filter(x=>x.id!==b.dataset.taskDelete);save();renderTasks()});
  panel.querySelectorAll('[data-task-priority]').forEach(b=>b.onclick=()=>{const t=tasksFor(selectedDate).find(x=>x.id===b.dataset.taskPriority);if(!t)return;t.priority=t.priority==='normal'?'high':t.priority==='high'?'later':'normal';save();renderTasks()});
  panel.querySelectorAll('[data-task-start]').forEach(b=>b.onclick=()=>{const t=tasksFor(selectedDate).find(x=>x.id===b.dataset.taskStart);if(t){const linked=t.planId?planFind(t.planId)?.item:null;startStopwatch({subject:t.subject||getSubjects()[0],targetSeconds:linked?Number(linked.minutes||60)*60:Number(data.settings.selectedGoal??3600),planId:t.planId||null,planTitle:t.title,kind:t.kind||'study'})}});
  panel.querySelectorAll('[data-task-id]').forEach(el=>{el.addEventListener('dragstart',ev=>{taskDragIdV51=el.dataset.taskId;el.classList.add('dragging');ev.dataTransfer.setData('text/plain',taskDragIdV51)});el.addEventListener('dragend',()=>{taskDragIdV51=null;panel.querySelectorAll('.drop-before').forEach(x=>x.classList.remove('drop-before'))});el.addEventListener('dragover',ev=>{ev.preventDefault();if(taskDragIdV51!==el.dataset.taskId)el.classList.add('drop-before')});el.addEventListener('dragleave',()=>el.classList.remove('drop-before'));el.addEventListener('drop',ev=>{ev.preventDefault();el.classList.remove('drop-before');const a=tasksFor(selectedDate),from=a.findIndex(x=>x.id===taskDragIdV51),to=a.findIndex(x=>x.id===el.dataset.taskId);if(from<0||to<0||from===to)return;const [item]=a.splice(from,1);a.splice(to,0,item);save();renderTasks()})});
}

// Keep the time planner, but add a few high-value shortcuts and a compact weekly summary.
const renderPlannerV50 = renderPlanner;
renderPlanner = function(){
  renderPlannerV50();
  const dates=startOfWeekDates(selectedDate),weekPlans=dates.flatMap(d=>plansFor(d)),completed=weekPlans.filter(x=>x.done).length;
  const totalMin=weekPlans.reduce((a,x)=>a+(Number(x.minutes)||0),0);
  const toolbar=panel.querySelector('.planner-toolbar .quick-row');
  if(toolbar){
    toolbar.insertAdjacentHTML('afterbegin',`<button class="quick-chip" data-copy-tomorrow title="کپی برنامه به فردا">فردا هم همین برنامه</button>`);
    toolbar.insertAdjacentHTML('afterbegin',`<button class="quick-chip" data-quick-plan="study">+ مطالعه ۴۵</button><button class="quick-chip" data-quick-plan="test">+ تست ۶۰</button><button class="quick-chip" data-quick-plan="review">+ مرور ۲۵</button>`);
  }
  const days=panel.querySelector('.week-days');
  if(days&&!panel.querySelector('.planner-week-summary'))days.insertAdjacentHTML('afterend',`<div class="planner-week-summary"><span><b>${fa(weekPlans.length)}</b><small>فعالیت</small></span><span><b>${minuteText(totalMin)}</b><small>زمان برنامه</small></span><span><b>${fa(completed)} / ${fa(weekPlans.length)}</b><small>انجام‌شده</small></span></div>`);
  panel.querySelectorAll('[data-quick-plan]').forEach(b=>b.onclick=()=>{
    const kind=b.dataset.quickPlan,minutes=kind==='test'?60:kind==='review'?25:45,subject=data.settings.plannerSubject||getSubjects()[0];
    const list=plansFor(selectedDate);let candidate=7*60;
    if(selectedDate===today()){const now=new Date();candidate=Math.max(candidate,Math.ceil((now.getHours()*60+now.getMinutes()+10)/30)*30)}
    const fits=m=>!list.some(p=>{const s=Number(p.start.slice(0,2))*60+Number(p.start.slice(3));return m<s+p.minutes&&m+minutes>s});
    while(candidate+minutes<=22*60&&!fits(candidate))candidate+=30;
    if(candidate+minutes>22*60){alert('در این روز فضای خالی مناسبی پیدا نشد. ساعت را از فرم فعالیت انتخاب کن.');return}
    const start=`${String(Math.floor(candidate/60)).padStart(2,'0')}:${String(candidate%60).padStart(2,'0')}`;
    const title=kindLabelV51(kind);list.push({id:makeId(),title,kind,subject,start,minutes,done:false,actualSeconds:0,createdAt:new Date().toISOString()});save();renderPlanner();
  });
  panel.querySelector('[data-copy-tomorrow]')?.addEventListener('click',()=>{
    const next=addDays(selectedDate,1),source=plansFor(selectedDate),target=plansFor(next);let added=0;
    source.forEach(p=>{if(!target.some(x=>x.title===p.title&&x.subject===p.subject&&x.start===p.start)){target.push({...p,id:makeId(),done:false,actualSeconds:0,doneBySession:false,completedAt:null,createdAt:new Date().toISOString()});added++}});
    if(!added){alert('برنامهٔ تازه‌ای برای کپی‌کردن پیدا نشد.');return}saveSelectedDate(next);renderPlanner();
  });
};

// Keep session provenance: activity type is stored on each session for later analysis.
const startStopwatchV50 = startStopwatch;
startStopwatch = function(config={}){
  const linked=config.planId?planFind(config.planId)?.item:null;
  const kind=config.kind||linked?.kind||data.settings.sessionKind||'study';
  startStopwatchV50({...config,kind});
  if(data.settings.stopwatch){data.settings.stopwatch.kind=kind;save()}
};
function finishStopwatch(){
  const t=data.settings.stopwatch;if(!t)return;
  const secs=elapsed(t);if(secs<5&&!confirm('این جلسه خیلی کوتاه است. ذخیره شود؟'))return;
  const end=new Date();const rawStart=t.firstStartedAt?new Date(t.firstStartedAt):new Date(end.getTime()-secs*1000);
  const start=Number.isNaN(rawStart.getTime())?new Date(end.getTime()-secs*1000):rawStart;
  const session={id:makeId(),date:dateKey(start),subject:t.subject||'عمومی',kind:t.kind||'study',duration:secs,createdAt:end.toISOString(),startAt:start.toISOString(),endAt:end.toISOString(),startTime:start.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),endTime:end.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),planId:t.planId||null,planTitle:t.planTitle||'',note:''};
  data.sessions.push(session);
  if(t.planId){const p=planFind(t.planId);if(p){p.item.actualSeconds=(Number(p.item.actualSeconds)||0)+secs;if(p.item.doneBeforeSession===undefined)p.item.doneBeforeSession=!!t.planWasDone;p.item.done=true;p.item.doneBySession=true;p.item.completedAt=end.toISOString();}}
  data.settings.stopwatch=null;clearClock();selectedDate=session.date;data.settings.selectedDate=session.date;save();render();
}
function renderStopwatch(){
  const t=data.settings.stopwatch,goal=Number(t?.targetSeconds??data.settings.selectedGoal??3600),secs=elapsed(t),subject=t?.subject||getSubjects()[0],kind=t?.kind||data.settings.sessionKind||'study';
  const focusRoot=document.getElementById('studyOS'),focusMode=focusRoot?.classList.contains('v108-focus-active')===true;
  const focusText=document.documentElement.lang==='en'?(focusMode?'Exit focus':'Focus mode'):(focusMode?'خروج از تمرکز':'حالت تمرکز');
  const progress=goal?Math.min(100,secs/goal*100):0;
  const logs=data.sessions.slice().sort((a,b)=>(b.createdAt||b.endAt||'').localeCompare(a.createdAt||a.endAt||'')).slice(0,6);
  const goalPrompt=!!(t?.autoPausedForGoal&&Number(t.goalPromptUntil)>Date.now());
  const alarm=goal&&secs>=goal?`<div class="alarm-banner"><span id="swAlarmMessage">${alarmNeedsClick?'برای پخش زنگ، یک بار روی دکمهٔ پخش صدا بزن.':goalPrompt?'زمان هدف رسید؛ در این ۱۰ ثانیه می‌توانی مکث کنی، ذخیره کنی یا ادامه بدهی.':'زمان هدف رسید.'}</span>${alarmNeedsClick?'<button class="os-btn subtle" id="swPlayAlarm">پخش صدا</button>':''}${goalPrompt?`<div class="v93-goal-actions"><span id="swGoalPromptCountdown">${fa(Math.max(0,Math.ceil((Number(t.goalPromptUntil)-Date.now())/1000)))} ثانیه</span><button class="os-btn primary" id="swGoalResume">ادامه همین حالا</button><button class="os-btn subtle" id="swGoalPause">مکث</button></div>`:''}</div>`:'';
  panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">تمرکز</span><h2>زمان‌سنج</h2><p>زمان واقعی را ثبت کن؛ با رسیدن به هدف، زنگ می‌زند.</p></div><div class="quick-row v108-timer-actions"><button class="os-icon-btn" id="swSoundTest" title="آزمایش صدا" aria-label="آزمایش صدا">♫</button><button class="os-icon-btn" id="swNotification" title="فعال‌کردن اعلان" aria-label="فعال‌کردن اعلان">♧</button><button class="os-icon-btn v108-focus-action" id="v108FocusModeToggle" title="${focusText}" aria-label="${focusText}" aria-pressed="${focusMode}">${focusMode?"×":"⛶"}</button></div></div>
  <div class="stopwatch-v51-grid"><section class="os-card stopwatch-v51-face"><div class="sw-face-ring" style="--p:${progress}%"><div class="sw-face-inner"><span class="sw-status-dot ${t?.running?'on':''}"></span><strong id="swElapsed">${fmt(secs)}</strong><small>${t?.running?'در حال اندازه‌گیری':t?'متوقف':'آمادهٔ شروع'}</small></div></div><div class="sw-v51-subject">${$safe(subject)}${t?.planTitle?` · ${$safe(t.planTitle)}`:''}</div><div class="sw-target" id="swRemaining">${goal?(secs>=goal?'زمان هدف رسید':`تا هدف ${fmt(goal-secs)}`):'بدون زمان هدف'}</div><div class="sw-controls">${!t?'<button class="os-btn primary" id="swStart">شروع</button>':(t.running?'<button class="os-btn subtle" id="swPause">مکث</button>':goalPrompt?'<span class="v93-muted-note">زمان‌سنج موقتاً متوقف است.</span>':'<button class="os-btn primary" id="swResume">ادامه</button>')}<button class="os-btn primary" id="swFinish" ${t?'':'disabled'}>پایان و ذخیره</button><button class="os-btn subtle" id="swReset" ${t?'':'disabled'}>لغو</button></div>${alarm}</section>
  <section class="os-card stopwatch-v51-options"><div class="section-head"><h3>تنظیم سریع</h3><small>بدون تایپ</small></div><div class="control"><label>درس</label>${makeSubjectSelect('swSubject',subject)}</div><div class="sw-choice-block"><label>نوع کار</label><div class="sw-kind-choices">${[['study','مطالعه'],['test','تست'],['review','مرور'],['analysis','تحلیل']].map(([k,l])=>`<button class="quick-chip ${kind===k?'active':''}" data-session-kind="${k}" ${t?'disabled':''}>${l}</button>`).join('')}</div></div><div class="sw-choice-block"><label>زنگ بعد از</label><div class="sw-kind-choices">${[0,25,45,60,90,120].map(m=>`<button class="quick-chip ${goal===m*60?'active':''}" data-goal="${m*60}" ${t?'disabled':''}>${m?fa(m)+' دقیقه':'خاموش'}</button>`).join('')}</div></div><div class="sw-hint">هنگام بسته‌بودن کامل مرورگر، صدای زنگ قابل تضمین نیست؛ با بازگشت به صفحه، زمان دوباره محاسبه می‌شود.</div></section></div>
  <section class="os-card sw-recent"><div class="section-head"><h3>جلسه‌های اخیر</h3><button class="os-btn subtle" data-go="reports">گزارش‌ها</button></div>${logs.length?logs.map(s=>`<div class="session-row"><span>${$safe(s.date)} · ${$safe(s.subject)} · ${kindLabelV51(s.kind)}</span><strong>${fmt(s.duration)}</strong></div>`).join(''):'<div class="empty-state">هنوز جلسه‌ای ثبت نشده.</div>'}</section>`;
  if(!t)$('swStart').onclick=()=>startStopwatch({subject:$('swSubject').value,targetSeconds:Number(data.settings.selectedGoal??3600),kind:data.settings.sessionKind||'study'});
  if(t?.running)$('swPause').onclick=pauseStopwatch;if(t&&!t.running&&!goalPrompt)$('swResume').onclick=()=>startStopwatch({kind:t.kind});if(goalPrompt){$('swGoalResume').onclick=()=>resumeAfterGoalPrompt();$('swGoalPause').onclick=keepGoalPaused;}if(t)$('swFinish').onclick=finishStopwatch;if(t)$('swReset').onclick=resetStopwatch;
  $('swSoundTest').onclick=()=>playChime().then(ok=>{if(!ok)alert('مرورگر اجازهٔ پخش صدا نداد. یک بار دیگر آزمایش کن.')});
  $('v108FocusModeToggle').onclick=()=>{focusRoot?.classList.toggle('v108-focus-active');renderStopwatch();};
  if($('swPlayAlarm'))$('swPlayAlarm').onclick=()=>playChime().then(ok=>{alarmNeedsClick=!ok;updateAlarmUI()});
  $('swNotification').onclick=()=>{if(!('Notification'in window)){alert('این مرورگر اعلان را پشتیبانی نمی‌کند.');return}Notification.requestPermission().then(p=>alert(p==='granted'?'اعلان فعال شد.':'اجازهٔ اعلان داده نشد.')).catch(()=>alert('فعال‌سازی اعلان ممکن نشد.'))};
  panel.querySelectorAll('[data-session-kind]').forEach(b=>b.onclick=()=>{if(data.settings.stopwatch)return;data.settings.sessionKind=b.dataset.sessionKind;save();renderStopwatch()});
  panel.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{if(data.settings.stopwatch)return;data.settings.selectedGoal=Number(b.dataset.goal);save();renderStopwatch()});
  if(t&&$('swSubject'))$('swSubject').disabled=true;
  if(t&&(t.running||t.autoPausedForGoal))startClock();else if(!t||!t.running)clearClock();
  panel.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>setTab(b.dataset.go));
}

// V53 Review Hub: a single source of truth, grouped by subject > book > chapter.
let reviewUIV53={period:'due',subject:'all',book:'all',chapter:'all',search:'',causes:[]};
const REVIEW_CAUSES_V53=[
  {id:'wrong',label:'غلط',tag:'غلط'},
  {id:'blank',label:'نزده',tag:'نزده'},
  {id:'important',label:'مهم',tag:'مهم'},
  {id:'marked',label:'علامت‌دار',tag:'علامت‌دار'}
];
function reviewItems(){
  const db=getExamDB(),items=[],counted=new Set();
  for(const row of db.dailyTestLog||[])if(Array.isArray(row.keys))for(const key of row.keys)counted.add(String(key));
  const subjects=Array.isArray(db.subjects)?db.subjects:[];
  const subjectNames=new Map(),subjectIdsByName=new Map();
  for(const subject of subjects){if(!subject||subject.id==null)continue;subjectNames.set(String(subject.id),subject.name||'سایر / عمومی');const name=String(subject.name||'').trim();if(name&&!subjectIdsByName.has(name))subjectIdsByName.set(name,String(subject.id));}
  for(const b of (Array.isArray(db.books)?db.books:[])){
    for(const c of (Array.isArray(b.chapters)?b.chapters:[])){
      for(const e of (Array.isArray(c.exams)?c.exams:[])){
        for(const q of (Array.isArray(e.questions)?e.questions:[])){
          const key=`${e.id}:${q.n}`,tags=[],countedAttempt=counted.has(key);
          const isBlank=!!(e.resultsApplied&&q.key!=null&&q.answer==null&&(countedAttempt||q.marked));
          const isWrong=!!(e.resultsApplied&&q.key!=null&&q.answer!=null&&q.key!==q.answer);
          if(isWrong)tags.push('غلط');
          if(isBlank)tags.push('نزده');
          if(q.important)tags.push('مهم');
          if(q.marked)tags.push('علامت‌دار');
          if(!tags.length)continue;
          const subjectId=String(b.subject||e.subject||'other');
          const rec=data.reviewSchedule?.[key]||{};
          const due=/^\d{4}-\d{2}-\d{2}$/.test(String(rec.dueDate||''))?rec.dueDate:today();
          items.push({
            key,examId:e.id,exam:e.name||'آزمون',question:q.n,
            subjectId,subject:subjectNames.get(subjectId)||e.subjectName||'سایر / عمومی',
            bookId:String(b.id||b.name||''),book:b.name||'بدون منبع',
            chapterId:String(c.id||c.name||''),chapter:c.name||'بدون فصل',
            tags,isWrong,isBlank,isImportant:!!q.important,isMarked:!!q.marked,
            dueDate:due,step:Math.max(0,Number(rec.step)||0),
            intervalDays:Math.max(0,Number(rec.intervalDays)||0),
            lastRating:rec.lastRating||'',lastReviewedAt:rec.lastReviewedAt||data.reviewed?.[key]||null
          });
        }
      }
    }
  }
  for(const x of (Array.isArray(data.externalReviewItems)?data.externalReviewItems:[])){
    const key=String(x.key||`external:${x.id}:${x.question}`),rec=data.reviewSchedule?.[key]||{};
    const due=/^\d{4}-\d{2}-\d{2}$/.test(String(rec.dueDate||x.dueDate||''))?String(rec.dueDate||x.dueDate):today();
    const externalSubject=String(x.subject||'سایر'),matchedSubjectId=subjectIdsByName.get(externalSubject.trim());items.push({key,examId:null,external:true,source:x.source||'آزمون خارج از سامانه',exam:x.exam||x.source||'آزمون خارجی',question:Number(x.question)||0,subject:externalSubject,subjectId:String(matchedSubjectId??externalSubject),bookId:`external:${String(x.source||'unknown')}`,book:x.source||'آزمون خارجی',chapter:x.chapter||'بدون فصل',chapterId:String(x.chapter||'none'),tags:Array.isArray(x.tags)?x.tags:['مهم'],isWrong:false,isBlank:false,isImportant:true,isMarked:false,dueDate:due,step:Math.max(0,Number(rec.step)||0),intervalDays:Math.max(0,Number(rec.intervalDays)||0),lastRating:rec.lastRating||'',lastReviewedAt:rec.lastReviewedAt||data.reviewed?.[key]||null});
  }
  return items.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.subject.localeCompare(b.subject,'fa')||a.book.localeCompare(b.book,'fa')||a.chapter.localeCompare(b.chapter,'fa')||Number(a.question)-Number(b.question));
}
function countDueReviewItemsV61(){
 const db=getExamDB(),now=today(),counted=new Set();let count=0;
 for(const row of Array.isArray(db.dailyTestLog)?db.dailyTestLog:[])if(Array.isArray(row.keys))for(const key of row.keys)counted.add(String(key));
 for(const book of Array.isArray(db.books)?db.books:[])for(const chapter of Array.isArray(book.chapters)?book.chapters:[])for(const exam of Array.isArray(chapter.exams)?chapter.exams:[])for(const question of Array.isArray(exam.questions)?exam.questions:[]){
  const key=`${exam.id}:${question.n}`;
  const marked=!!question.marked,important=!!question.important;
  const blank=!!(exam.resultsApplied&&question.key!=null&&question.answer==null&&(counted.has(key)||marked));
  const wrong=!!(exam.resultsApplied&&question.key!=null&&question.answer!=null&&question.key!==question.answer);
  if(!marked&&!important&&!blank&&!wrong)continue;
  const due=data.reviewSchedule?.[key]?.dueDate;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(due||''))||due<=now)count++;
 }
 for(const item of Array.isArray(data.externalReviewItems)?data.externalReviewItems:[]){
  const key=String(item.key||`external:${item.id}:${item.question}`),scheduled=data.reviewSchedule?.[key]?.dueDate,due=/^\d{4}-\d{2}-\d{2}$/.test(String(scheduled||item.dueDate||''))?String(scheduled||item.dueDate):now;
  if(due<=now)count++;
 }
 return count;
}
function updateReviewNavBadgeV53(itemsOverride=null){
  const button=$('sTabs')?.querySelector('[data-tab="review"]');if(!button)return;
  const items=Array.isArray(itemsOverride)?itemsOverride:reviewItems();
  const count=Array.isArray(itemsOverride)?items.filter(x=>x.dueDate<=today()).length:countDueReviewItemsV61();
  let badge=button.querySelector('.review-rail-badge');
  if(count){if(!badge){badge=document.createElement('b');badge.className='review-rail-badge';button.appendChild(badge)}badge.textContent=count>99?'۹۹+':fa(count);badge.setAttribute('aria-label',`${fa(count)} مرور رسیده`)}
  else if(badge)badge.remove();
}
function rateReviewQuestionV53(key,rating){
  const old=data.reviewSchedule[key]||{step:0},step=Math.max(0,Number(old.step)||0);
  const good=[1,3,7,14,30,60,90],easy=[3,7,14,30,60,90,120];
  let interval=1,nextStep=0;
  if(rating==='good'){interval=good[Math.min(step,good.length-1)];nextStep=Math.min(step+1,good.length-1)}
  else if(rating==='easy'){interval=easy[Math.min(step,easy.length-1)];nextStep=Math.min(step+1,easy.length-1)}
  data.reviewSchedule[key]={...(old||{}),step:nextStep,intervalDays:interval,lastRating:rating,lastReviewedAt:new Date().toISOString(),dueDate:addDays(today(),interval)};
  data.reviewed[key]=new Date().toISOString();save();renderReview();
}
function reviewGroupsV53(items){
  const subjects=new Map();
  for(const item of items){
    if(!subjects.has(item.subjectId))subjects.set(item.subjectId,{id:item.subjectId,name:item.subject,books:new Map(),items:[]});
    const subject=subjects.get(item.subjectId);subject.items.push(item);
    if(!subject.books.has(item.bookId))subject.books.set(item.bookId,{id:item.bookId,name:item.book,chapters:new Map(),items:[]});
    const book=subject.books.get(item.bookId);book.items.push(item);
    if(!book.chapters.has(item.chapterId))book.chapters.set(item.chapterId,{id:item.chapterId,name:item.chapter,items:[]});
    book.chapters.get(item.chapterId).items.push(item);
  }
  return [...subjects.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa')).map(subject=>({...subject,books:[...subject.books.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa')).map(book=>({...book,chapters:[...book.chapters.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa'))}))}));
}
function reviewItemCardV53(x){
  const due=x.dueDate<=today(),late=x.dueDate<today();
  const dueLabel=late?`معوق · ${dateLabel(x.dueDate)}`:due?'مرور امروز':`نوبت بعد · ${dateLabel(x.dueDate)}`;
  const tags=x.tags.map(t=>`<span class="review-tag-v53 ${t==='غلط'?'wrong':t==='نزده'?'blank':t==='مهم'?'important':'marked'}">${$safe(t)}</span>`).join('');
  const next=`${x.step?`مرحله ${fa(x.step)}`:'اولین مرور'}${x.intervalDays?` · فاصله ${fa(x.intervalDays)} روز`:''}`;
  return `<article class="review-question-v53 ${due?'is-due':''}">
    <div class="review-q-index"><b>${fa(x.question)}</b><small>سؤال</small></div>
    <div class="review-q-info"><div class="review-tag-row-v53">${tags}</div><b>${$safe(x.exam)}</b><small>${$safe(x.book)} · ${$safe(x.chapter)}</small><span class="review-due-v53 ${late?'late':''}">${dueLabel} <i>·</i> ${next}</span></div>
    <div class="review-q-actions">${x.external?`<span class="review-scheduled-note">منبع: ${$safe(x.source||x.exam)}</span>`:`<button class="os-btn subtle" data-open-review="${$safe(x.examId)}" data-review-question="${$safe(x.question)}" title="باز کردن همین سؤال">بازکردن سؤال </button>`}
    ${due?`<div class="review-ratings-v53"><button class="rate-hard" data-rate-review="hard" data-review-key="${$safe(x.key)}" title="سخت بود؛ فردا دوباره مرور شود">سخت بود</button><button class="rate-good" data-rate-review="good" data-review-key="${$safe(x.key)}" title="یادم بود؛ فاصلهٔ معمولی">یادم بود</button><button class="rate-easy" data-rate-review="easy" data-review-key="${$safe(x.key)}" title="آسان بود؛ فاصلهٔ بیشتر">آسان بود</button></div>`:`<span class="review-scheduled-note">${x.lastReviewedAt?'آخرین مرور ثبت شده':'زمان‌بندی شده'}</span>`}</div>
  </article>`;
}
function scheduleReviewSetV53(rows){
  const candidates=rows.filter(x=>x.dueDate<=today());
  if(!candidates.length){alert('در این فهرست، سؤالِ رسیده برای مرور وجود ندارد.');return}
  const keys=candidates.map(x=>x.key).sort(),list=plansFor(selectedDate);
  const already=list.some(p=>p.kind==='review'&&Array.isArray(p.reviewKeys)&&keys.length===p.reviewKeys.length&&keys.every((k,i)=>k===p.reviewKeys.slice().sort()[i]));
  if(already){alert('این مجموعه قبلاً در برنامه ثبت شده است.');return}
  const mins=Math.min(120,Math.max(25,Math.ceil(keys.length/10)*25));
  let candidate=7*60;
  if(selectedDate===today()){const now=new Date();candidate=Math.max(candidate,Math.ceil((now.getHours()*60+now.getMinutes()+10)/30)*30)}
  const overlaps=m=>list.some(p=>{const st=String(p.start||'08:00'),a=Number(st.slice(0,2))*60+Number(st.slice(3,5)),b=a+Math.max(5,Number(p.minutes)||60);return m<b&&m+mins>a});
  while(candidate+mins<=22*60&&overlaps(candidate))candidate+=30;
  if(candidate+mins>22*60){alert('برای این روز جای خالی کافی پیدا نشد؛ یک زمان را در برنامه‌ریز انتخاب کن.');return}
  const subjects=[...new Set(candidates.map(x=>x.subject))],subject=subjects.length===1?subjects[0]:'چند درس';
  const chapters=[...new Set(candidates.map(x=>x.chapter))],name=chapters.length===1?chapters[0]:'چند فصل';
  const start=`${String(Math.floor(candidate/60)).padStart(2,'0')}:${String(candidate%60).padStart(2,'0')}`;
  list.push({id:makeId(),title:`مرور ${name} · ${fa(keys.length)} سؤال`,kind:'review',subject,start,minutes:mins,done:false,actualSeconds:0,createdAt:new Date().toISOString(),reviewKeys:keys});
  save();setTab('planner');
}
let reviewVisibleLimitV60=120;
function renderReview(){
  const all=reviewItems(),now=today(),due=all.filter(x=>x.dueDate<=now),overdue=all.filter(x=>x.dueDate<now),nextWeek=all.filter(x=>x.dueDate>now&&x.dueDate<=addDays(now,7)),reviewed=all.filter(x=>!!x.lastReviewedAt);
  const db=getExamDB(),subjects=Array.isArray(db.subjects)?db.subjects:[],books=Array.isArray(db.books)?db.books:[];
  const selectedSubject=reviewUIV53.subject,selectedBook=reviewUIV53.book;
  const subjectMap=new Map(subjects.filter(s=>s&&s.id!=null).map(s=>[String(s.id),{id:String(s.id),name:s.name||'درس'}]));
  all.forEach(item=>{if(!subjectMap.has(String(item.subjectId)))subjectMap.set(String(item.subjectId),{id:String(item.subjectId),name:item.subject||'درس'})});
  const subjectOptions=[...subjectMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa'));
  const bookMap=new Map(books.filter(b=>selectedSubject==='all'||String(b.subject||'')===selectedSubject).map(b=>[String(b.id||b.name||''),{id:String(b.id||b.name||''),name:b.name||'منبع'}]));
  all.filter(item=>selectedSubject==='all'||String(item.subjectId)===selectedSubject).forEach(item=>{if(!bookMap.has(String(item.bookId)))bookMap.set(String(item.bookId),{id:String(item.bookId),name:item.book||'منبع'})});
  const bookOptions=[...bookMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa'));
  let selectedBookRecord=books.find(b=>String(b.id||b.name||'')===selectedBook);
  if(selectedBook!=='all'&&!bookOptions.some(x=>x.id===selectedBook)){reviewUIV53.book='all';reviewUIV53.chapter='all';}
  selectedBookRecord=books.find(b=>String(b.id||b.name||'')===reviewUIV53.book);
  const chapterMap=new Map((selectedBookRecord?.chapters||[]).map(c=>[String(c.id||c.name||''),{id:String(c.id||c.name||''),name:c.name||'فصل'}]));
  all.filter(item=>(reviewUIV53.book==='all'||String(item.bookId)===reviewUIV53.book)&&(reviewUIV53.subject==='all'||String(item.subjectId)===reviewUIV53.subject)).forEach(item=>{if(!chapterMap.has(String(item.chapterId)))chapterMap.set(String(item.chapterId),{id:String(item.chapterId),name:item.chapter||'فصل'})});
  const chapterOptions=[...chapterMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa'));
  if(reviewUIV53.chapter!=='all'&&!chapterOptions.some(x=>x.id===reviewUIV53.chapter))reviewUIV53.chapter='all';
  const dueText=fa(due.length);
  panel.innerHTML=`
  <div class="review-hero-v53"><div class="review-hero-copy"><span class="review-overline-v53">مرور هوشمند · پیوند با آزمون‌ها</span><h2>مرور؛ از ضعف تا تسلط</h2><p>سؤال‌های مهم، علامت‌دار، غلط و نزده؛ مرتب‌شده بر اساس درس، منبع و فصل.</p><div class="review-hero-actions"><button class="os-btn primary" data-review-focus-due>شروع از مرورهای رسیده <b>${dueText}</b></button><button class="os-btn subtle" data-review-reset>پاک‌کردن فیلترها</button></div></div><div class="review-hero-orbit"><div><strong>${dueText}</strong><small>برای مرور</small></div><i>✧</i></div></div>
  <div class="review-stat-grid-v53">
    <div class="review-stat-v53"><span>سؤال‌های رسیده</span><b>${fa(due.length)}</b><small>امروز یا عقب‌افتاده</small></div>
    <div class="review-stat-v53"><span>عقب‌افتاده</span><b>${fa(overdue.length)}</b><small>نیازمند توجه زودتر</small></div>
    <div class="review-stat-v53"><span>در ۷ روز آینده</span><b>${fa(nextWeek.length)}</b><small>مرورهای زمان‌بندی‌شده</small></div>
    <div class="review-stat-v53"><span>قبلاً مرورشده</span><b>${fa(reviewed.length)}</b><small>دارای سابقهٔ مرور</small></div>
  </div>
  <section class="os-card review-controls-v53">
    <div class="section-head"><h3>پیدا کردن دقیق سؤال‌ها</h3><small>فیلترها با هم کار می‌کنند</small></div>
    <div class="review-select-grid-v53">
      <div class="control"><label for="reviewSubjectV53">درس</label><select id="reviewSubjectV53"><option value="all">همهٔ درس‌ها</option>${subjectOptions.map(x=>`<option value="${$safe(x.id)}" ${reviewUIV53.subject===x.id?'selected':''}>${$safe(x.name)}</option>`).join('')}</select></div>
      <div class="control"><label for="reviewBookV53">کتاب / منبع</label><select id="reviewBookV53"><option value="all">همهٔ منابع</option>${bookOptions.map(x=>`<option value="${$safe(x.id)}" ${reviewUIV53.book===x.id?'selected':''}>${$safe(x.name)}</option>`).join('')}</select></div>
      <div class="control"><label for="reviewChapterV53">فصل</label><select id="reviewChapterV53"><option value="all">همهٔ فصل‌ها</option>${chapterOptions.map(x=>`<option value="${$safe(x.id)}" ${reviewUIV53.chapter===x.id?'selected':''}>${$safe(x.name)}</option>`).join('')}</select></div>
      <div class="control review-search-v53"><label for="reviewSearchV53">جست‌وجو</label><input id="reviewSearchV53" type="search" value="${$safe(reviewUIV53.search)}" placeholder="نام آزمون، فصل یا شماره سؤال…"></div>
    </div>
    <div class="review-subfilters-v53"><div class="review-period-tabs-v53">${[['due','رسیده',due.length],['upcoming','آینده',all.filter(x=>x.dueDate>now).length],['all','همه',all.length],['reviewed','مرورشده',reviewed.length]].map(([id,label,n])=>`<button class="quick-chip ${reviewUIV53.period===id?'active':''}" data-review-period="${id}">${label} <b>${fa(n)}</b></button>`).join('')}</div>
    <div class="review-cause-tabs-v53">${REVIEW_CAUSES_V53.map(c=>{const n=all.filter(x=>x.tags.includes(c.tag)).length;return `<button class="quick-chip ${reviewUIV53.causes.includes(c.id)?'active':''}" data-review-cause="${c.id}" ${n?'':'disabled'}>${c.label} <small>${fa(n)}</small></button>`}).join('')}</div></div>
  </section>
  <div class="review-results-head-v53"><div><b id="reviewResultsCountV53"></b><small>مرتب‌شده بر اساس درس، منبع و فصل</small></div><button class="os-btn subtle" id="reviewPlanV53" data-review-plan>＋ برنامه‌ریزی مرورهای این فهرست</button></div>
  <div id="reviewResultsV53" class="review-groups-v53"></div>`;

  const $r=id=>$(id);
  const setState=(key,value)=>{reviewUIV53[key]=value;reviewVisibleLimitV60=120;renderReview()};
  $r('reviewSubjectV53').onchange=e=>{reviewUIV53.subject=e.target.value;reviewUIV53.book='all';reviewUIV53.chapter='all';reviewVisibleLimitV60=120;renderReview()};
  $r('reviewBookV53').onchange=e=>{reviewUIV53.book=e.target.value;reviewUIV53.chapter='all';reviewVisibleLimitV60=120;renderReview()};
  $r('reviewChapterV53').onchange=e=>setState('chapter',e.target.value);
  $r('reviewSearchV53').oninput=e=>{reviewUIV53.search=e.target.value;reviewVisibleLimitV60=120;drawReviewResultsV53(all)};
  panel.querySelectorAll('[data-review-period]').forEach(b=>b.onclick=()=>setState('period',b.dataset.reviewPeriod));
  panel.querySelectorAll('[data-review-cause]').forEach(b=>b.onclick=()=>{const id=b.dataset.reviewCause;reviewUIV53.causes=reviewUIV53.causes.includes(id)?reviewUIV53.causes.filter(x=>x!==id):[...reviewUIV53.causes,id];reviewVisibleLimitV60=120;drawReviewResultsV53(all);panel.querySelectorAll('[data-review-cause]').forEach(x=>x.classList.toggle('active',reviewUIV53.causes.includes(x.dataset.reviewCause))) });
  panel.querySelector('[data-review-reset]').onclick=()=>{reviewUIV53={period:'due',subject:'all',book:'all',chapter:'all',search:'',causes:[]};reviewVisibleLimitV60=120;renderReview()};
  panel.querySelector('[data-review-focus-due]').onclick=()=>{reviewVisibleLimitV60=120;reviewUIV53.period='due';reviewUIV53.search='';reviewUIV53.causes=[];reviewUIV53.subject='all';reviewUIV53.book='all';reviewUIV53.chapter='all';renderReview()};
  $r('reviewPlanV53').onclick=()=>scheduleReviewSetV53(getVisibleReviewItemsV53(all));
  drawReviewResultsV53(all);
  updateReviewNavBadgeV53(all);
}
function getVisibleReviewItemsV53(all){
  const s=reviewUIV53,now=today(),query=String(s.search||'').trim().toLocaleLowerCase('fa');
  return all.filter(x=>{
    if(s.period==='due'&&x.dueDate>now)return false;
    if(s.period==='upcoming'&&x.dueDate<=now)return false;
    if(s.period==='reviewed'&&!x.lastReviewedAt)return false;
    if(s.subject!=='all'&&x.subjectId!==s.subject)return false;
    if(s.book!=='all'&&x.bookId!==s.book)return false;
    if(s.chapter!=='all'&&x.chapterId!==s.chapter)return false;
    if(s.causes.length&&!s.causes.some(c=>c==='wrong'?x.isWrong:c==='blank'?x.isBlank:c==='important'?x.isImportant:x.isMarked))return false;
    if(query){const hay=[x.subject,x.book,x.chapter,x.exam,x.question,...x.tags].join(' ').toLocaleLowerCase('fa');if(!hay.includes(query))return false;}
    return true;
  });
}
function drawReviewResultsV53(all){
  const results=$('reviewResultsV53');if(!results)return;
  const rows=getVisibleReviewItemsV53(all),dueRows=rows.filter(x=>x.dueDate<=today());
  const visibleLimit=Math.max(1,Number(reviewVisibleLimitV60)||120),visibleRows=rows.slice(0,visibleLimit);
  $('reviewResultsCountV53').textContent=rows.length>visibleRows.length?`${fa(rows.length)} سؤال پیدا شد · نمایش ${fa(visibleRows.length)} مورد`:`${fa(rows.length)} سؤال پیدا شد`;
  const plan=$('reviewPlanV53');if(plan){plan.disabled=!dueRows.length;plan.title=dueRows.length?`برنامه‌ریزی ${fa(dueRows.length)} سؤال رسیده`:'در این فهرست مرور رسیده‌ای وجود ندارد';plan.innerHTML=`＋ برنامه‌ریزی ${fa(dueRows.length)} مرور`}
  if(!rows.length){results.innerHTML=`<div class="review-empty-v53"><span>✧</span><b>${all.length?'با این فیلترها سؤالی پیدا نشد':'هنوز سؤالی به صف مرور اضافه نشده'}</b><small>${all.length?'فیلترها را کمی بازتر کن یا عبارت جست‌وجو را تغییر بده.':'در پاسخ‌برگ، سؤال‌ها را مهم یا علامت‌دار کن؛ برای ثبت غلط و نزده هم کلید پاسخ آزمون را اعمال کن.'}</small><button class="os-btn subtle" data-review-reset-inline>نمایش همهٔ مرورها</button></div>`;results.querySelector('[data-review-reset-inline]').onclick=()=>{reviewUIV53={period:'all',subject:'all',book:'all',chapter:'all',search:'',causes:[]};reviewVisibleLimitV60=120;renderReview()};return;}
  const groups=reviewGroupsV53(visibleRows);
  results.innerHTML=groups.map(subject=>{
    const subjectDue=subject.items.filter(x=>x.dueDate<=today()).length;
    return `<details class="review-subject-v53" open><summary><span class="review-tree-mark">◈</span><span class="review-tree-name">${$safe(subject.name)}</span><span class="review-tree-count">${fa(subject.items.length)} سؤال در این نمایش</span><span class="review-tree-due">${subjectDue?`${fa(subjectDue)} رسیده`: 'بدون مرور فوری'}</span></summary><div class="review-books-v53">${subject.books.map(book=>{
      const bookDue=book.items.filter(x=>x.dueDate<=today()).length;
      const bookOpen=reviewUIV53.book===book.id||(reviewUIV53.subject!=='all'&&subject.books.length===1);
      return `<details class="review-book-v53" ${bookOpen?'open':''}><summary><span class="review-book-icon">▤</span><b>${$safe(book.name)}</b><small>${fa(book.items.length)} سؤال در این نمایش · ${fa(bookDue)} رسیده</small></summary><div class="review-chapters-v53">${book.chapters.map(ch=>{
        const chDue=ch.items.filter(x=>x.dueDate<=today()).length;
        const chWrong=ch.items.filter(x=>x.isWrong).length;
        const chDone=ch.items.filter(x=>x.lastReviewedAt).length;
        const chOpen=reviewUIV53.chapter===ch.id||(reviewUIV53.book!=='all'&&book.chapters.length===1);
        return `<details class="review-chapter-v53" ${chOpen?'open':''}><summary><span>${$safe(ch.name)}</span><small>${fa(ch.items.length)} سؤال در این نمایش</small><i>${chWrong?`غلط ${fa(chWrong)}`:' '} ${chDue?`· ${fa(chDue)} رسیده`:''}</i><em>${fa(chDone)}/${fa(ch.items.length)} مرورشده</em></summary><div class="review-chapter-items-v53">${ch.items.map(reviewItemCardV53).join('')}</div></details>`;
      }).join('')}</div></details>`;
    }).join('')}</div></details>`;
  }).join('')+(rows.length>visibleRows.length?`<div class="review-more-wrap-v60"><button type="button" class="os-btn subtle" data-review-show-more>نمایش ${fa(Math.min(120,rows.length-visibleRows.length))} سؤال دیگر · ${fa(visibleRows.length)} از ${fa(rows.length)}</button></div>`:'');
  results.querySelectorAll('[data-open-review]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.openReview,question=Number(b.dataset.reviewQuestion);
    $('studyOS').style.display='none';window.dispatchEvent(new CustomEvent('pasokh-open-exam',{detail:{id,question}}));
  });
  results.querySelectorAll('[data-rate-review]').forEach(b=>b.onclick=()=>rateReviewQuestionV53(b.dataset.reviewKey,b.dataset.rateReview));
  const more=results.querySelector('[data-review-show-more]');if(more)more.onclick=()=>{reviewVisibleLimitV60+=120;drawReviewResultsV53(all)};
}


// V56: compact task filters. They only hide/show rows; no task data is changed.
let taskFilterV56='all';
const renderTasksBaseV56=renderTasks;
renderTasks=function(){
  renderTasksBaseV56();
  const list=$('taskV51List');
  if(!list)return;
  const rows=[...list.querySelectorAll('.task-v51-row')];
  if(!rows.length)return;
  const counts={all:rows.length,open:0,done:0,high:0};
  rows.forEach(row=>{
    const isDone=row.classList.contains('is-done');
    const isHigh=!!row.querySelector('.priority-dot.high');
    if(isDone)counts.done++;else counts.open++;
    if(isHigh)counts.high++;
  });
  const filterBar=`<div class="task-filter-v56" role="group" aria-label="فیلتر کارها">
    <button type="button" class="quick-chip ${taskFilterV56==='all'?'active':''}" data-task-filter-v56="all" aria-pressed="${taskFilterV56==='all'}">همه <b>${fa(counts.all)}</b></button>
    <button type="button" class="quick-chip ${taskFilterV56==='open'?'active':''}" data-task-filter-v56="open" aria-pressed="${taskFilterV56==='open'}">باقی‌مانده <b>${fa(counts.open)}</b></button>
    <button type="button" class="quick-chip ${taskFilterV56==='done'?'active':''}" data-task-filter-v56="done" aria-pressed="${taskFilterV56==='done'}">انجام‌شده <b>${fa(counts.done)}</b></button>
    <button type="button" class="quick-chip ${taskFilterV56==='high'?'active':''}" data-task-filter-v56="high" aria-pressed="${taskFilterV56==='high'}">مهم <b>${fa(counts.high)}</b></button>
    <small class="task-filter-count-v56" aria-live="polite"></small>
  </div>`;
  list.insertAdjacentHTML('beforebegin',filterBar);
  const applyFilter=()=>{
    let visible=0;
    rows.forEach(row=>{
      const done=row.classList.contains('is-done');
      const high=!!row.querySelector('.priority-dot.high');
      const show=taskFilterV56==='all'||(taskFilterV56==='open'&&!done)||(taskFilterV56==='done'&&done)||(taskFilterV56==='high'&&high);
      row.classList.toggle('hidden',!show);
      if(show)visible++;
    });
    panel.querySelectorAll('[data-task-filter-v56]').forEach(button=>{
      const active=button.dataset.taskFilterV56===taskFilterV56;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    const count=panel.querySelector('.task-filter-count-v56');
    if(count)count.textContent=`نمایش ${fa(visible)} از ${fa(rows.length)} کار`;
  };
  panel.querySelectorAll('[data-task-filter-v56]').forEach(button=>button.onclick=()=>{
    taskFilterV56=button.dataset.taskFilterV56;
    applyFilter();
  });
  applyFilter();
};

// V56: quick expand/collapse for the existing subject → book → chapter review tree.
const renderReviewBaseV56=renderReview;
renderReview=function(){
  renderReviewBaseV56();
  const head=panel.querySelector('.review-results-head-v53');
  const results=$('reviewResultsV53');
  if(!head||!results||head.querySelector('.review-tree-tools-v56'))return;
  const planButton=head.querySelector('[data-review-plan]');
  const tools=document.createElement('div');
  tools.className='review-tree-tools-v56';
  tools.innerHTML='<button type="button" class="os-btn subtle" data-review-expand-v56 title="بازکردن همهٔ درس‌ها و فصل‌ها">بازکردن همه</button><button type="button" class="os-btn subtle" data-review-collapse-v56 title="بستن همهٔ درس‌ها و فصل‌ها">بستن همه</button>';
  if(planButton)head.insertBefore(tools,planButton);else head.appendChild(tools);
  tools.querySelector('[data-review-expand-v56]').onclick=()=>results.querySelectorAll('details').forEach(node=>node.open=true);
  tools.querySelector('[data-review-collapse-v56]').onclick=()=>results.querySelectorAll('details').forEach(node=>node.open=false);
};


// V58: the planner and daily checklist share one completion state.
function linkTextKeyV58(value){return String(value??'').normalize('NFKC').replace(/[\u200c\u200f\u202a-\u202e]/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('en-US')}
function setPlanTaskStateV58(planId,done,options={}){
 const found=planFind(planId);if(!found)return false;
 const p=found.item,stamp=options.at||new Date().toISOString(),value=!!done;
 p.done=value;p.completedAt=value?stamp:null;p.taskMirrorHidden=false;
 if(options.source==='session'){
  if(p.doneBeforeSession===undefined)p.doneBeforeSession=!!options.wasDone;
  p.doneBySession=true;
 }else{p.doneBySession=false;delete p.doneBeforeSession;}
 let task=tasksFor(found.date).find(t=>t.planId===planId);
 if(!task&&!p.taskMirrorHidden){
  task={id:makeId(),title:p.title,subject:p.subject,kind:p.kind,done:value,priority:'normal',planId,completedAt:value?stamp:null,createdAt:p.createdAt||stamp};
  tasksFor(found.date).push(task);
 }
 if(task){task.done=value;task.completedAt=value?stamp:null;task.title=p.title;task.subject=p.subject;task.kind=p.kind;}
 return true;
}
function reconcilePlanTaskLinksV58(date){
 if(!date)return false;
 const plans=plansFor(date),tasks=tasksFor(date);let changed=false;
 const validPlanIds=new Set(plans.map(p=>p.id));
 for(const t of tasks){if(t.planId&&!validPlanIds.has(t.planId)){delete t.planId;changed=true;}}
 for(const p of plans){
  if(p.taskMirrorHidden)continue;
  let task=tasks.find(t=>t.planId===p.id),newLink=false;
  if(!task){
   const title=linkTextKeyV58(p.title),subject=linkTextKeyV58(p.subject);
   task=tasks.find(t=>!t.planId&&!t.taskMirrorHidden&&linkTextKeyV58(t.title)===title&&linkTextKeyV58(t.subject)===subject);
   if(task){task.planId=p.id;newLink=true;changed=true;}
   else{const stamp=p.completedAt||p.createdAt||new Date().toISOString();task={id:makeId(),title:p.title,subject:p.subject,kind:p.kind,done:!!p.done,priority:'normal',planId:p.id,completedAt:p.done?(p.completedAt||stamp):null,createdAt:p.createdAt||stamp};tasks.push(task);newLink=true;changed=true;}
  }
  if(task){
   if(task.title!==p.title){task.title=p.title;changed=true;}
   if(task.subject!==p.subject){task.subject=p.subject;changed=true;}
   if(task.kind!==p.kind){task.kind=p.kind;changed=true;}
   if(newLink){const value=!!(p.done||task.done),stamp=p.completedAt||task.completedAt||new Date().toISOString();p.done=task.done=value;p.completedAt=task.completedAt=value?stamp:null;changed=true;}
   else if(!!p.done!==!!task.done){
    const pt=Date.parse(p.completedAt||'')||0,tt=Date.parse(task.completedAt||'')||0;
    const value=tt>pt?!!task.done:!!p.done,stamp=value?(tt>pt?task.completedAt:p.completedAt)||new Date().toISOString():null;
    p.done=task.done=value;p.completedAt=task.completedAt=stamp;changed=true;
   }
  }
 }
 if(changed)save();
 return changed;
}
function syncPlanChecklistFromTasksV58(date){
 let changed=false;
 for(const task of tasksFor(date)){
  if(!task.planId)continue;
  const found=planFind(task.planId);if(!found)continue;
  const p=found.item,value=!!task.done;
  if(!!p.done!==value||p.completedAt!==(task.completedAt||null)||p.doneBySession){
   p.done=value;p.completedAt=value?(task.completedAt||new Date().toISOString()):null;p.doneBySession=false;delete p.doneBeforeSession;changed=true;
  }
 }
 if(changed)save();
}
function completePlanAtTargetV58(timer){
 if(!timer?.planId)return;
 if(setPlanTaskStateV58(timer.planId,true,{source:'session',wasDone:!!timer.planWasDone,at:new Date().toISOString()})){
  timer.targetCompletionSyncedV58=true;save();
  if(activeTab==='dash'||activeTab==='planner'||activeTab==='tasks')render();
 }
}

// Synchronize old and new planner entries when their day is viewed.
const renderPlannerBeforeV58=renderPlanner;
renderPlanner=function(){reconcilePlanTaskLinksV58(selectedDate);renderPlannerBeforeV58()};
const renderTasksBeforeV58=renderTasks;
renderTasks=function(){reconcilePlanTaskLinksV58(selectedDate);renderTasksBeforeV58()};
const renderDashBeforeV58=renderDash;
renderDash=function(){reconcilePlanTaskLinksV58(selectedDate);renderDashBeforeV58()};

// Task-start uses the linked plan's duration and id when one exists.
const startStopwatchBeforeV58=startStopwatch;
startStopwatch=function(config={}){
 let next={...config};
 if(!next.planId&&next.planTitle){
  const match=plansFor(selectedDate).find(p=>linkTextKeyV58(p.title)===linkTextKeyV58(next.planTitle)&&linkTextKeyV58(p.subject)===linkTextKeyV58(next.subject));
  if(match)next.planId=match.id;
 }
 const linked=next.planId?planFind(next.planId)?.item:null;
 if(linked&&next.targetSeconds==null)next.targetSeconds=Number(linked.minutes||60)*60;
 startStopwatchBeforeV58(next);
};

// Countdown target is an objective completion signal for a linked planned activity.
const checkClockBeforeV58=checkClock;
checkClock=function(){
 checkClockBeforeV58();
 const timer=data.settings.stopwatch;
 if(timer&&timer.planId&&!timer.targetCompletionSyncedV58&&Number(timer.targetSeconds)>0&&elapsed(timer)>=Number(timer.targetSeconds))completePlanAtTargetV58(timer);
};

// A manually finished linked session also completes both views.
const pauseStopwatchBeforeV58=pauseStopwatch;
pauseStopwatch=function(){
 const before=data.settings.stopwatch,planId=before?.planId,target=Number(before?.targetSeconds)||0;
 pauseStopwatchBeforeV58();
 const after=data.settings.stopwatch;
 if(planId&&target>0&&after&&elapsed(after)>=target)completePlanAtTargetV58(after);
};
const finishStopwatchBeforeV58=finishStopwatch;
finishStopwatch=function(){
 const timer=data.settings.stopwatch,planId=timer?.planId,wasDone=!!timer?.planWasDone;
 finishStopwatchBeforeV58();
 if(planId){setPlanTaskStateV58(planId,true,{source:'session',wasDone,at:new Date().toISOString()});save();if(activeTab==='dash'||activeTab==='planner'||activeTab==='tasks')render();}
};
const resetStopwatchBeforeV58=resetStopwatch;
resetStopwatch=function(){
 const timer=data.settings.stopwatch,planId=timer?.planId,wasDone=!!timer?.planWasDone;
 resetStopwatchBeforeV58();
 if(planId&&!data.settings.stopwatch){
  setPlanTaskStateV58(planId,wasDone,{source:'manual'});
  const found=planFind(planId);if(found){found.item.doneBySession=false;delete found.item.doneBeforeSession;}
  save();if(activeTab==='dash'||activeTab==='planner'||activeTab==='tasks')render();
 }
};

// Moving a planned activity moves its checklist mirror with it.
const movePlanBeforeV58=movePlan;
movePlan=function(id,targetDate,beforeId){
 const found=planFind(id),fromDate=found?.date;
 const linked=fromDate&&fromDate!==targetDate?tasksFor(fromDate).filter(t=>t.planId===id):[];
 if(linked.length){data.tasks[fromDate]=tasksFor(fromDate).filter(t=>t.planId!==id);tasksFor(targetDate).push(...linked);}
 movePlanBeforeV58(id,targetDate,beforeId);
};

// Checkbox changes propagate before the original view handlers save and rerender.
document.addEventListener('change',ev=>{
 const planBox=ev.target?.closest?.('[data-plan-done]');
 if(planBox){const found=planFind(planBox.dataset.planDone);if(found)setPlanTaskStateV58(found.item.id,planBox.checked,{source:'manual'});return;}
 const taskBox=ev.target?.closest?.('[data-task-done],[data-home-task]');
 if(taskBox){const id=taskBox.dataset.taskDone||taskBox.dataset.homeTask;const task=tasksFor(selectedDate).find(t=>t.id===id);if(task?.planId)setPlanTaskStateV58(task.planId,taskBox.checked,{source:'manual'});}
},true);

// Deleting a checklist mirror hides only that mirror; the scheduled block remains intact.
document.addEventListener('click',ev=>{
 const del=ev.target?.closest?.('[data-task-delete]');
 if(del){const task=tasksFor(selectedDate).find(t=>t.id===del.dataset.taskDelete);if(task?.planId){const found=planFind(task.planId);if(found){found.item.taskMirrorHidden=true;save();}}}
 const clear=ev.target?.closest?.('[data-clear-done]');
 if(clear){for(const task of tasksFor(selectedDate).filter(t=>t.done&&t.planId)){const found=planFind(task.planId);if(found)found.item.taskMirrorHidden=true;}save();}
},true);
// Bulk checklist completion is mirrored after the native click handler updates the task rows.
document.addEventListener('click',ev=>{
 if(ev.target?.closest?.('[data-mark-all]'))syncPlanChecklistFromTasksV58(selectedDate);
});

// Recalculate task mirrors when a session is removed from history.
const deleteSessionBeforeV58=deleteSession;
deleteSession=function(id){
 const before=data.sessions.length;deleteSessionBeforeV58(id);
 if(data.sessions.length!==before){
  for(const [date,list] of Object.entries(data.plans||{}))for(const p of list){
   if(!p.doneBySession)continue;
   const task=tasksFor(date).find(t=>t.planId===p.id);
   if(task){task.done=!!p.done;task.completedAt=p.completedAt||null;}
  }
  save();
 }
};

function fullBackup(){
  const examDB=getExamDB();
  const syncKeys=['pasokhBargDigitalV2','pasokhBargStudyOS_v2','pasokhBargLiveCorrectMode','pasokhBargTheme','pasokhBargSidebarCollapsed','pasokhBargAmbientMotion_v1','pasokhBargPrismModeV60','pasokhBargPrismStrengthV60','pasokhBargPrismSpeedV60','pasokhBargPrismPaletteV61','pasokhBargPrismHoverV61','pasokhBargPrismLiftV61','pasokhBargPrismPaletteV63','pasokhBargPrismCustomV63','pasokhBargPrismThicknessV63','pasokhBargPrismGlowV63','pasokhBargPrismPowerV65'];
  const localSettings={};
  syncKeys.forEach(k=>{const v=localStorage.getItem(k);if(v!==null)localSettings[k]=v});
  const pack={app:'PasokhBargStudyOS',version:79,exportedAt:new Date().toISOString(),examDB,studyData:data,theme:document.documentElement.classList.contains('dark')?'dark':'light',localSettings};
  downloadFile(JSON.stringify(pack,null,2),'study-os-full-backup-v79.json','application/json');
}

// v68: The focus panel is a live, range-aware view over the existing planner, tasks and sessions.
const renderDashBeforeFocusV68 = renderDash;
function focusRangeConfigV68(){
 const mode=data.settings.focusRangeV68||'day';
 const anchor=selectedDate||today();
 let from=anchor,to=anchor;
 if(mode==='week')from=addDays(anchor,-6);
 else if(mode==='month')from=addDays(anchor,-29);
 else if(mode==='quarter')from=addDays(anchor,-89);
 else if(mode==='custom'){
  from=data.settings.focusFromV68||addDays(anchor,-6);
  to=data.settings.focusToV68||anchor;
  if(from>to)[from,to]=[to,from];
  let span=Math.round((dateObj(to)-dateObj(from))/86400000)+1;
  if(span>366)from=addDays(to,-365);
 }
 const days=Math.max(1,Math.min(366,Math.round((dateObj(to)-dateObj(from))/86400000)+1));
 return {mode,from,to,days,anchor};
}
let focusStatsCacheV68=null;
function focusRangeStatsV68(){
 const r=focusRangeConfigV68();
 const inRange=d=>d>=r.from&&d<=r.to;
 const sessions=(data.sessions||[]).filter(x=>inRange(x.date));
 let seconds=sessions.reduce((a,x)=>a+(Number(x.duration)||0),0);
 const timer=data.settings.stopwatch;
 const timerDate=timer?.firstStartedAt?dateKey(new Date(timer.firstStartedAt)):null;
 const liveSeconds=timer&&timerDate&&inRange(timerDate)?elapsed(timer):0;
 seconds+=liveSeconds;
 const plans=Object.entries(data.plans||{}).filter(([d])=>inRange(d)).flatMap(([date,list])=>(Array.isArray(list)?list:[]).map(x=>({...x,date})));
 const tasks=Object.entries(data.tasks||{}).filter(([d])=>inRange(d)).flatMap(([date,list])=>(Array.isArray(list)?list:[]).map(x=>({...x,date})));
 const tests=(typeof testRows==='function'?testRows():[]).filter(x=>inRange(x.date));
 const sessionSeconds=sessions.reduce((a,x)=>a+(Number(x.duration)||0),0);
 const planMinutes=plans.reduce((a,x)=>a+(Number(x.minutes)||0),0);
 const planDone=plans.filter(x=>x.done).length;
 const taskDone=tasks.filter(x=>x.done).length;
 const testCount=tests.reduce((a,x)=>a+(Number(x.count)||0),0);
 // Outstanding review count comes from the same review queue used by the Review tab.
 // Guard it so an optional focus metric can never stop the whole Study OS from opening.
 let reviewDue=0;
 try{
  const queue=typeof reviewItems==='function'?reviewItems():[];
  reviewDue=Array.isArray(queue)?queue.filter(item=>!item.reviewed).length:0;
 }catch(reviewError){reviewDue=0;}
 const goalMode=data.goals.focusGoalModeV68||'plan';
 const dailyGoal=Math.max(30,Math.min(960,Number(data.goals.focusDailyMinutesV68??data.goals.dailyStudyMinutes)||180));
 const goalMinutes=goalMode==='plan'&&planMinutes>0?planMinutes:dailyGoal*r.days;
 focusStatsCacheV68={...r,sessions,sessionSeconds,seconds,liveSeconds,plans,planMinutes,planDone,tasks,taskDone,tests,testCount,reviewDue,goalMode,dailyGoal,goalMinutes};
 focusStatsCacheV68.progress=goalMinutes>0?Math.min(100,seconds/(goalMinutes*60)*100):0;
 return focusStatsCacheV68;
}
function focusLiveStatsV68(){
 const base=focusStatsCacheV68||focusRangeStatsV68();
 const timer=data.settings.stopwatch;
 const timerDate=timer?.firstStartedAt?dateKey(new Date(timer.firstStartedAt)):null;
 const liveSeconds=timer&&timerDate&&timerDate>=base.from&&timerDate<=base.to?elapsed(timer):0;
 const seconds=base.sessionSeconds+liveSeconds;
 return {...base,liveSeconds,seconds,progress:base.goalMinutes>0?Math.min(100,seconds/(base.goalMinutes*60)*100):0};
}
function focusRangeLabelV68(s){
 if(s.mode==='day')return s.from===today()?'تمرکز امروز':`تمرکز ${dateLabel(s.from)}`;
 if(s.mode==='week')return 'تمرکز · ۷ روز';
 if(s.mode==='month')return 'تمرکز · ۳۰ روز';
 if(s.mode==='quarter')return 'تمرکز · ۹۰ روز';
 return 'تمرکز در بازه';
}
function focusRangeSummaryV68(s){
 const goalLabel=s.goalMode==='plan'&&s.planMinutes>0?'مطابق برنامه':`هدف ${minuteText(s.dailyGoal)} در روز`;
 const remaining=Math.max(0,s.goalMinutes-Math.floor(s.seconds/60));
 return {goalLabel,remaining};
}
function updateFocusNumbersV68(){
 const card=panel.querySelector('.home-focus-card');if(!card)return;
 const s=focusLiveStatsV68(),summary=focusRangeSummaryV68(s);
 const title=card.querySelector('.home-kicker');if(title)title.textContent=focusRangeLabelV68(s);
 const ring=card.querySelector('.home-ring');if(ring){ring.style.setProperty('--progress',s.progress+'%');const strong=ring.querySelector('strong');if(strong)strong.innerHTML=`${fa(Math.floor(s.seconds/3600))}<small>ساعت</small>`;const mins=ring.querySelector('span');if(mins)mins.textContent=`${fa(Math.floor(s.seconds%3600/60))} دقیقه`;}
 const big=card.querySelector('.home-focus-copy>strong');if(big)big.textContent=fmt(s.seconds);
 const copy=card.querySelector('.home-focus-copy>span');if(copy)copy.textContent=`${summary.goalLabel} · ${minuteText(s.goalMinutes)} در این بازه`;
 const bar=card.querySelector('.home-progress-line i');if(bar)bar.style.width=s.progress+'%';
 const foot=card.querySelectorAll('.home-progress-foot span');if(foot.length){foot[0].textContent=s.progress>=100?'به هدف این بازه رسیدی':`${fa(summary.remaining)} دقیقه تا هدف`;foot[1].textContent=`${fa(Math.round(s.progress))}٪`;}
 const stat=card.querySelector('[data-focus-sync-v68]');if(stat){const vals={plans:`${fa(s.planDone)} / ${fa(s.plans.length)}`,tasks:`${fa(s.taskDone)} / ${fa(s.tasks.length)}`,tests:fa(s.testCount),reviews:fa(s.reviewDue),sessions:fa(s.sessions.length+(s.liveSeconds?1:0))};Object.entries(vals).forEach(([k,v])=>{const el=stat.querySelector(`[data-focus-value="${k}"]`);if(el)el.textContent=v;});}
}
function renderFocusControlsV68(){
 const card=panel.querySelector('.home-focus-card');if(!card)return;
 const s=focusRangeStatsV68();
 const old=card.querySelector('.focus-tools-v68');if(old)old.remove();
 const tools=document.createElement('div');tools.className='focus-tools-v68';
 const rangeOptions=[['day','روز انتخابی'],['week','۷ روز اخیر'],['month','۳۰ روز اخیر'],['quarter','۹۰ روز اخیر'],['custom','بازه دلخواه']];
 tools.innerHTML=`<div class="focus-tool-head-v68"><select id="focusRangeV68" aria-label="بازهٔ تمرکز">${rangeOptions.map(([v,l])=>`<option value="${v}" ${s.mode===v?'selected':''}>${l}</option>`).join('')}</select><div class="focus-mode-v68"><button type="button" data-focus-mode-v68="plan" class="${s.goalMode==='plan'?'active':''}">برنامه</button><button type="button" data-focus-mode-v68="custom" class="${s.goalMode==='custom'?'active':''}">دلخواه</button></div></div>
 <div class="focus-custom-dates-v68" ${s.mode==='custom'?'':'hidden'}><input type="date" id="focusFromV68" value="${s.from}" aria-label="از تاریخ"><span>تا</span><input type="date" id="focusToV68" value="${s.to}" aria-label="تا تاریخ"></div>
 <div class="focus-goal-slider-v68" ${s.goalMode==='custom'?'':'hidden'}><input type="range" id="focusGoalSliderV68" min="30" max="960" step="15" value="${s.dailyGoal}" aria-label="هدف روزانهٔ مطالعه"><output id="focusGoalOutputV68">${minuteText(s.dailyGoal)}</output></div>
 <div class="focus-sync-v68" data-focus-sync-v68><button type="button" data-focus-go="planner"><span>برنامه</span><b data-focus-value="plans">${fa(s.planDone)} / ${fa(s.plans.length)}</b></button><button type="button" data-focus-go="tasks"><span>کارها</span><b data-focus-value="tasks">${fa(s.taskDone)} / ${fa(s.tasks.length)}</b></button><span><small>تست</small><b data-focus-value="tests">${fa(s.testCount)}</b></span><button type="button" data-focus-go="review"><span>مرور</span><b data-focus-value="reviews">${fa(s.reviewDue)}</b></button><span><small>جلسه</small><b data-focus-value="sessions">${fa(s.sessions.length+(s.liveSeconds?1:0))}</b></span></div>`;
 card.appendChild(tools);
 const range=tools.querySelector('#focusRangeV68');range.onchange=()=>{data.settings.focusRangeV68=range.value;if(range.value==='custom'){data.settings.focusFromV68=data.settings.focusFromV68||addDays(selectedDate,-6);data.settings.focusToV68=data.settings.focusToV68||selectedDate;}save();renderDash()};
 const from=tools.querySelector('#focusFromV68'),to=tools.querySelector('#focusToV68');
 const saveRange=()=>{if(from&&to&&from.value&&to.value){data.settings.focusFromV68=from.value;data.settings.focusToV68=to.value;save();renderDash()}};
 from?.addEventListener('change',saveRange);to?.addEventListener('change',saveRange);
 tools.querySelectorAll('[data-focus-mode-v68]').forEach(btn=>btn.onclick=()=>{data.goals.focusGoalModeV68=btn.dataset.focusModeV68;save();renderDash()});
 const slider=tools.querySelector('#focusGoalSliderV68'),output=tools.querySelector('#focusGoalOutputV68');
 slider?.addEventListener('input',()=>{if(output)output.textContent=minuteText(Number(slider.value))});
 slider?.addEventListener('change',()=>{const value=Math.max(30,Math.min(960,Number(slider.value)||180));data.goals.focusDailyMinutesV68=value;data.goals.dailyStudyMinutes=value;save();renderDash()});
 tools.querySelectorAll('[data-focus-go]').forEach(btn=>btn.onclick=()=>setTab(btn.dataset.focusGo));
 updateFocusNumbersV68();
}
renderDash=function(){
 renderDashBeforeFocusV68();
 // Optional focus controls must never prevent the base dashboard from rendering.
 try{renderFocusControlsV68();}
 catch(focusError){
  console.error('Focus panel enhancement was skipped:',focusError);
  panel.querySelector('.focus-tools-v68')?.remove();
 }
};
const checkClockBeforeFocusV68=checkClock;
checkClock=function(){checkClockBeforeFocusV68();if(activeTab==='dash')updateFocusNumbersV68();};
// V89 live-cloud bridge: refresh study data in place, preserving the active tab and scroll position.
let cloudStudyRefreshQueuedV89=false;
let cloudStudyDataPendingV92=false;
function refreshStudyAfterCloudV89(){
 if(cloudStudyRefreshQueuedV89)return;
 const active=document.activeElement;
 if(active&&active.matches&&active.matches('input,textarea,select,[contenteditable="true"]')){cloudStudyRefreshQueuedV89=true;return;}
 if(cloudStudyDataPendingV92){
  try{const raw=localStorage.getItem(STORAGE);data=normalizeData(raw?JSON.parse(raw):defaultData());cloudStudyDataPendingV92=false;}
  catch(err){console.warn('Cloud study data could not be parsed:',err);return;}
 }
 const root=$('studyOS');
 const visible=!!root&&getComputedStyle(root).display!=='none'&&document.body.classList.contains('study-os-active-v63');
 const panelScroll=panel?panel.scrollTop:0;
 if(visible){
  render();
  requestAnimationFrame(()=>{if(panel)panel.scrollTop=panelScroll;});
 }
 cloudStudyRefreshQueuedV89=false;
}
window.addEventListener('studyos:cloud-data-updated',ev=>{
 const keys=ev.detail?.changedKeys||[];if(!keys.includes(STORAGE))return;
 cloudStudyDataPendingV92=true;
 refreshStudyAfterCloudV89();
});
window.addEventListener('studyos:cloud-exam-updated',()=>refreshStudyAfterCloudV89());
document.addEventListener('focusout',()=>{if(cloudStudyRefreshQueuedV89)requestAnimationFrame(()=>{cloudStudyRefreshQueuedV89=false;refreshStudyAfterCloudV89()})},true);



window.StudyOSV93={
 get data(){return data},save,setTab,render,getExamDB,getSubjects,makeId,fa,fmt,dateFull,today,addDays,plansFor,planFind,startStopwatch,
 get selectedDate(){return selectedDate},setSelectedDate(value){saveSelectedDate(value)},get reportRange(){return getReportRange()},get testRows(){return testRows()},playChime,
 renderTab:null
};
})();
