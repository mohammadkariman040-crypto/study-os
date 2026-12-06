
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
   next.id=id;taskIds.add(id);next.title=String(x.title||'کار روزانه');next.done=!!x.done;next.actualSeconds=Math.max(0,Number(x.actualSeconds)||0);next.studySessionCount=Math.max(0,Number(x.studySessionCount)||0);next.lastStudiedAt=x.lastStudiedAt||null;return next;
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
let customPlanOpen=false;
let saveStatusHandle=null;
function emitStudyCoreEvent(name,detail={}){
 try{if(typeof window.dispatchEvent==='function'&&typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('studyos:study:'+String(name),{detail}));}catch(_){}
}
function save(){
 const status=$('osSaveStatus');if(status){status.classList.remove('error');status.classList.add('saving');status.innerHTML='<i></i> در حال ذخیره'}
 try{localStorage.setItem(STORAGE,JSON.stringify(data));if(status){status.classList.remove('saving','error');status.innerHTML='<i></i> ذخیره شد'}emitStudyCoreEvent('data-saved',{key:STORAGE,at:Date.now()});return true}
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
 if(!t){t={id:makeId(),subject:config.subject||$('swSubject')?.value||getSubjects()[0],targetSeconds:config.targetSeconds??Number(data.settings.selectedGoal??3600),accumulatedSeconds:0,startedAt:Date.now(),firstStartedAt:new Date().toISOString(),running:true,alarmPlayed:false,autoPausedForGoal:false,planId:config.planId||null,planTitle:config.planTitle||'',taskId:config.taskId||null,taskDate:config.taskId?String(config.taskDate||selectedDate):null,planWasDone:!!(config.planId&&planFind(config.planId)?.item.done),kind:config.kind||data.settings.sessionKind||'study'};data.settings.stopwatch=t;}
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
function testRows(testCenterDB){
 const db=testCenterDB||getTestCenterDBSnapshotV164(),rows=Array.isArray(db.dailyTestLog)?db.dailyTestLog:[],exams=new Map(),subjectNames=new Map();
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
function getTotals(from,to,subject='all',testCenterDB){
 const sessions=[],tasks=[],plans=[];
 for(const session of data.sessions||[])if(session.date>=from&&session.date<=to&&(subject==='all'||session.subject===subject))sessions.push(session);
 for(const [date,list] of Object.entries(data.tasks||{})){if(date<from||date>to||!Array.isArray(list))continue;for(const task of list)if(subject==='all'||task.subject===subject)tasks.push({...task,date});}
 for(const [date,list] of Object.entries(data.plans||{})){if(date<from||date>to||!Array.isArray(list))continue;for(const plan of list)if(subject==='all'||plan.subject===subject)plans.push({...plan,date});}
 const tests=testRows(testCenterDB).filter(t=>t.date>=from&&t.date<=to).map(t=>{
  const bySubject=subject==='all'?t.bySubject:(t.bySubject[subject]?{[subject]:t.bySubject[subject]}:{});
  const bySubjectStatus=subject==='all'?t.bySubjectStatus:(t.bySubjectStatus[subject]?{[subject]:t.bySubjectStatus[subject]}:{});
  return {date:t.date,count:subject==='all'?t.count:(t.bySubject[subject]||0),bySubject,bySubjectStatus,statuses:subject==='all'?t.statuses:(t.bySubjectStatus[subject]||{correct:0,wrong:0,blank:0,answered:0,unknown:0})};
 }).filter(t=>t.count);
 return {sessions,tasks,plans,tests};
}
// v172: read-only question analytics. Daily snapshots are the historical source of truth;
// chapter attribution is added only when the current Test Center hierarchy resolves the exam.
function questionAnalyticsV172(from,to,subject='all',testCenterDB,externalTests=data.externalTests){
 const db=testCenterDB||getTestCenterDBSnapshotV164(),allowed=new Set(['correct','wrong','blank','answered','unknown']);
 const subjectNames=new Map();
 for(const item of Array.isArray(db.subjects)?db.subjects:[])if(item&&item.id!=null)subjectNames.set(String(item.id),String(item.name||'سایر / عمومی'));
 const examLocations=new Map();
 for(const book of Array.isArray(db.books)?db.books:[]){
  const subjectId=String(book?.subject||'other'),subjectName=subjectNames.get(subjectId)||String(book?.subjectName||'سایر / عمومی');
  for(const chapter of Array.isArray(book?.chapters)?book.chapters:[])for(const exam of Array.isArray(chapter?.exams)?chapter.exams:[]){
   if(exam?.id==null)continue;
   const examSubjectId=String(book.subject||exam.subject||'other');
   examLocations.set(String(exam.id),{subjectId:examSubjectId,subjectName:subjectNames.get(examSubjectId)||subjectName,bookId:String(book.id||book.name||''),bookName:String(book.name||'بدون منبع'),chapterId:String(chapter?.id||chapter?.name||''),chapterName:String(chapter?.name||'بدون فصل'),examName:String(exam.name||'آزمون')});
  }
 }
 const totals={attempts:0,correct:0,wrong:0,blank:0,answered:0,unknown:0,uniqueQuestions:0,days:0};
 const chapterMap=new Map(),unmappedMap=new Map(),uniqueQuestions=new Set(),activeDays=new Set();
 const addStatus=(target,status)=>{target.attempts++;target[status]++;};
 const makeGroup=fields=>({...fields,attempts:0,correct:0,wrong:0,blank:0,answered:0,unknown:0,questionKeys:new Set(),dates:new Set(),exams:new Set()});
 const inRange=date=>/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))&&(!from||date>=from)&&(!to||date<=to);
 const addUnmapped=(key,fields,status,questionKey,date)=>{
  let group=unmappedMap.get(key);if(!group){group=makeGroup(fields);unmappedMap.set(key,group)}
  addStatus(group,status);if(questionKey)group.questionKeys.add(questionKey);if(date)group.dates.add(date);
 };
 for(const row of Array.isArray(db.dailyTestLog)?db.dailyTestLog:[]){
  const date=String(row?.date||'');if(!inRange(date))continue;
  const keys=Array.isArray(row.keys)?[...new Set(row.keys.map(String))]:[];
  for(const key of keys){
   const separator=key.lastIndexOf(':');if(separator<=0)continue;
   const examId=key.slice(0,separator),questionNo=key.slice(separator+1),snapshot=row.studySnapshots&&row.studySnapshots[key];
   const location=examLocations.get(examId),name=String(snapshot?.subjectName||location?.subjectName||'سایر / عمومی');
   if(subject!=='all'&&name!==String(subject))continue;
   const status=allowed.has(snapshot?.status)?snapshot.status:'unknown';
   const questionKey=`${examId}:${questionNo}`;activeDays.add(date);uniqueQuestions.add(questionKey);addStatus(totals,status);
   if(location){
    const groupSubjectId=String(snapshot?.subjectId||location.subjectId||name),groupKey=JSON.stringify([groupSubjectId,location.bookId,location.chapterId]);
    let group=chapterMap.get(groupKey);if(!group) {group=makeGroup({subjectId:groupSubjectId,subject:name,bookId:location.bookId,book:location.bookName,chapterId:location.chapterId,chapter:location.chapterName});chapterMap.set(groupKey,group)}
    addStatus(group,status);group.questionKeys.add(questionKey);group.dates.add(date);group.exams.add(location.examName);
   }else{
    addUnmapped(JSON.stringify(['answer-sheet',name]),{subject:name,source:'answer-sheet',label:'آزمون بدون فصل قابل‌شناسایی'},status,questionKey,date);
   }
  }
 }
 // Externally entered tests have no question/chapter identity; retain their subject totals
 // separately instead of assigning them to a guessed topic.
 for(const item of Array.isArray(externalTests)?externalTests:[]){
  const date=String(item?.date||'');if(!inRange(date))continue;
  const name=String(item?.subject||'سایر');if(subject!=='all'&&name!==String(subject))continue;
  const baseCount=Math.max(0,Math.floor(Number(item?.total)||0));
  const values={correct:Math.max(0,Math.floor(Number(item?.correct)||0)),wrong:Math.max(0,Math.floor(Number(item?.wrong)||0)),blank:Math.max(0,Math.floor(Number(item?.blank)||0))};
  const known=values.correct+values.wrong+values.blank,count=Math.max(baseCount,known);if(!count)continue;
  const key=JSON.stringify(['external',name]);let group=unmappedMap.get(key);
  if(!group){group=makeGroup({subject:name,source:'external',label:'آزمون ثبت‌شده خارج از پاسخ‌برگ'});unmappedMap.set(key,group)}
  group.attempts+=count;group.correct+=values.correct;group.wrong+=values.wrong;group.blank+=values.blank;group.unknown+=Math.max(0,count-known);group.dates.add(date);
  totals.attempts+=count;totals.correct+=values.correct;totals.wrong+=values.wrong;totals.blank+=values.blank;totals.unknown+=Math.max(0,count-known);activeDays.add(date);
 }
 const finalize=group=>{
  const {questionKeys,dates,exams,...plain}=group,graded=plain.correct+plain.wrong;
  return {...plain,uniqueQuestions:questionKeys.size,days:dates.size,examCount:exams.size,graded,accuracy:graded?Math.round(plain.correct/graded*100):null};
 };
 const chapters=[...chapterMap.values()].map(finalize).sort((a,b)=>(b.wrong+b.blank)-(a.wrong+a.blank)||(a.accuracy??101)-(b.accuracy??101)||b.attempts-a.attempts||a.chapter.localeCompare(b.chapter,'fa'));
 const unclassified=[...unmappedMap.values()].map(finalize).sort((a,b)=>b.attempts-a.attempts||a.subject.localeCompare(b.subject,'fa'));
 totals.uniqueQuestions=uniqueQuestions.size;totals.days=activeDays.size;totals.graded=totals.correct+totals.wrong;totals.accuracy=totals.graded?Math.round(totals.correct/totals.graded*100):null;
 return {from:String(from||''),to:String(to||''),subject:String(subject||'all'),totals,chapters,unclassified};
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
// v157: Planning UI is route-lazy; the core keeps only a compatibility bridge.
let planVisibleLimitV60=80; // legacy reset token; the isolated module owns its own view limit.
function renderPlanner(){
 const module=window.StudyOSPlanningModuleV157;
 if(module&&typeof module.render==='function'){module.render();return}
 if(panel)panel.innerHTML='<section class="os-card" role="status" aria-live="polite"><div class="muted">در حال بارگذاری برنامه‌ریزی…</div></section>';
 const shell=window.StudyOSAppShellV148;
 if(shell&&typeof shell.loadModule==='function')shell.loadModule('planning').then(()=>{if(activeTab==='planner')window.StudyOSPlanningModuleV157?.render?.()}).catch(error=>console.error('Unable to load the Planning module.',error));
}
function movePlan(id,targetDate,beforeId){if(!id||!targetDate)return;const found=planFind(id);if(!found)return;const [item]=data.plans[found.date].splice(data.plans[found.date].findIndex(x=>x.id===id),1);if(!data.plans[found.date].length)delete data.plans[found.date];const list=plansFor(targetDate);if(beforeId){const idx=list.findIndex(x=>x.id===beforeId);list.splice(idx<0?list.length:idx,0,item)}else list.push(item);selectedDate=targetDate;data.settings.selectedDate=targetDate;save();dragPlanId=null;renderPlanner()}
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
function renderReports(){
 const module=window.StudyOSReportsModuleV172||window.StudyOSReportsModuleV153;
 if(module&&typeof module.render==='function')return module.render();
 if(panel)panel.innerHTML='<section class="os-card" role="status">در حال آماده‌سازی بخش گزارش‌ها…</section>';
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
function renderCalendar(){
 const module=window.StudyOSCalendarModuleV160;
 if(module&&typeof module.render==='function'){module.render();return}
 if(panel)panel.innerHTML='<section class="os-card" role="status" aria-live="polite"><div class="muted">در حال بارگذاری تقویم…</div></section>';
 const shell=window.StudyOSAppShellV148;
 if(shell&&typeof shell.loadModule==='function')shell.loadModule('calendar').then(()=>{if(activeTab==='calendar'&&shell.getCurrentModule?.()?.id==='calendar')window.StudyOSCalendarModuleV160?.render?.()}).catch(error=>{console.error('Unable to load the Calendar module.',error);if(activeTab==='calendar'&&panel)panel.innerHTML='<section class="os-card" role="alert">بارگذاری تقویم انجام نشد. اتصال را بررسی و دوباره وارد تقویم شو.</section>'});
}
function render(){if(activeTab==='dash')renderDash();else if(activeTab==='planner')renderPlanner();else if(activeTab==='tasks')renderTasks();else if(activeTab==='stopwatch')renderStopwatch();else if(activeTab==='reports')renderReports();else if(activeTab==='review')renderReview();else if(activeTab==='calendar')renderCalendar();else if(['manual','assistant','admin'].includes(activeTab))window.StudyOSV93?.renderTab(activeTab)}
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
 const module=window.StudyOSTasksModuleV158;
 if(module&&typeof module.render==='function'){module.render();return}
 if(panel)panel.innerHTML='<section class="os-card" role="status" aria-live="polite"><div class="muted">در حال بارگذاری کارها…</div></section>';
 const shell=window.StudyOSAppShellV148;
 if(shell&&typeof shell.loadModule==='function'){
  shell.loadModule('tasks').then(()=>{if(activeTab==='tasks')window.StudyOSTasksModuleV158?.render?.()}).catch(error=>{
   console.error('Unable to load the Tasks module.',error);
   if(activeTab==='tasks'&&panel)panel.innerHTML='<section class="os-card" role="alert">بارگذاری بخش کارها انجام نشد. اتصال را بررسی و دوباره تلاش کن.</section>';
  });
 }
}

// v157: weekly summary and planning shortcuts now live in planning-module-v157.js.

function finishStopwatch(){
  const t=data.settings.stopwatch;if(!t)return;
  const secs=elapsed(t);if(secs<5&&!confirm('این جلسه خیلی کوتاه است. ذخیره شود؟'))return;
  const end=new Date();const rawStart=t.firstStartedAt?new Date(t.firstStartedAt):new Date(end.getTime()-secs*1000);
  const start=Number.isNaN(rawStart.getTime())?new Date(end.getTime()-secs*1000):rawStart;
  const session={id:makeId(),date:dateKey(start),subject:t.subject||'عمومی',kind:t.kind||'study',duration:secs,createdAt:end.toISOString(),startAt:start.toISOString(),endAt:end.toISOString(),startTime:start.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),endTime:end.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),planId:t.planId||null,planTitle:t.planTitle||'',taskId:t.taskId||null,taskDate:t.taskId?String(t.taskDate||dateKey(start)):null,note:''};
  if(t.taskId)applyTaskStudySessionV181(t.taskId,t.taskDate||dateKey(start),secs,end.toISOString(),data.tasks);
  data.sessions.push(session);
  if(t.planId){const p=planFind(t.planId);if(p){p.item.actualSeconds=(Number(p.item.actualSeconds)||0)+secs;if(p.item.doneBeforeSession===undefined)p.item.doneBeforeSession=!!t.planWasDone;p.item.done=true;p.item.doneBySession=true;p.item.completedAt=end.toISOString();}}
  data.settings.stopwatch=null;clearClock();selectedDate=session.date;data.settings.selectedDate=session.date;save();render();
}
function renderStopwatch(){
 // The timer renderer is an independent module. Its business logic and persistence
 // remain in this core until a later, separately tested migration.
 if(activeTab!=='stopwatch')return;
 const appShell=window.StudyOSAppShellV148;
 const current=appShell?.getCurrentModule?.();
 if(appShell?.navigate&&current?.id!=='timer'){
  appShell.navigate('timer',{source:'study-core-timer'});
  return;
 }
 const timerModule=window.StudyOSTimerModuleV152;
 if(timerModule&&typeof timerModule.render==='function'){
  timerModule.render();
  return;
 }
 if(panel)panel.innerHTML='<section class="os-card" role="status" aria-live="polite"><div class="muted">در حال بارگذاری زمان‌سنج…</div></section>';
 const load=appShell?.loadModule?.('timer');
 if(load&&typeof load.then==='function'){
  load.then(()=>{
   if(activeTab==='stopwatch'&&appShell.getCurrentModule?.()?.id==='timer')window.StudyOSTimerModuleV152?.render?.();
  }).catch(error=>{
   if(activeTab==='stopwatch'&&panel)panel.innerHTML='<section class="os-card" role="alert"><b>زمان‌سنج بارگذاری نشد.</b><p class="muted">اتصال را بررسی کن و دوباره وارد این بخش شو.</p></section>';
   console.error('Study OS timer module failed to load:',error);
  });
 }
}

// V53 Review Hub: a single source of truth, grouped by subject > book > chapter.
function reviewItems(testCenterDB){
  const db=testCenterDB||getTestCenterDBSnapshotV164(),items=[],counted=new Set();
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
 const db=getTestCenterDBSnapshotV164(),now=today(),counted=new Set();let count=0;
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
function renderReview(){
 if(activeTab!=='review')return;
 const appShell=window.StudyOSAppShellV148;
 const current=appShell?.getCurrentModule?.();
 if(appShell?.navigate&&current?.id!=='review'){appShell.navigate('review',{source:'study-core-review'});return;}
 const module=window.StudyOSReviewModuleV172||window.StudyOSReviewModuleV154;
 if(module&&typeof module.render==='function'){module.render();return;}
 if(panel)panel.innerHTML='<section class="os-card" role="status" aria-live="polite"><div class="muted">در حال بارگذاری بخش مرور…</div></section>';
 const load=appShell?.loadModule?.('review');
 if(load&&typeof load.then==='function'){
  load.then(()=>{if(activeTab==='review'&&appShell.getCurrentModule?.()?.id==='review')(window.StudyOSReviewModuleV172||window.StudyOSReviewModuleV154)?.render?.();}).catch(error=>{
   if(activeTab==='review'&&panel)panel.innerHTML='<section class="os-card" role="alert"><b>بخش مرور بارگذاری نشد.</b><p class="muted">اتصال را بررسی کن و دوباره وارد این بخش شو.</p></section>';
   console.error('Study OS Review module failed to load:',error);
  });
 }
}


// v158: Task rendering and its view-only filters are owned by tasks-module-v158.js.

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
 const current=data.settings.stopwatch;
 if(current&&(next.taskId||next.planId)&&(String(current.taskId||'')!==String(next.taskId||'')||String(current.planId||'')!==String(next.planId||''))){alert('یک جلسهٔ دیگر باز است؛ ابتدا همان جلسه را ذخیره یا لغو کن.');return;}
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



const legacyStudyApi=window.StudyOSV93={
 get data(){return data},save,setTab,render,getExamDB,getSubjects,makeId,fa,fmt,dateFull,today,addDays,plansFor,planFind,startStopwatch,
 getTestCenterMetadataSnapshot(){return {reviewSchedule:cloneStudyServiceValue(data.reviewSchedule||{}),reviewed:cloneStudyServiceValue(data.reviewed||{}),plans:cloneStudyServiceValue(data.plans||{})}},
 replaceTestCenterMetadata(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['reviewSchedule','reviewed','plans'].includes(key)))return false;
  const nextSchedule=value.reviewSchedule,nextReviewed=value.reviewed,nextPlans=value.plans;if(!nextSchedule||typeof nextSchedule!=='object'||Array.isArray(nextSchedule)||!nextReviewed||typeof nextReviewed!=='object'||Array.isArray(nextReviewed)||!nextPlans||typeof nextPlans!=='object'||Array.isArray(nextPlans))return false;
  const previousSchedule=data.reviewSchedule,previousReviewed=data.reviewed,previousPlans=data.plans;
  data.reviewSchedule=cloneStudyServiceValue(nextSchedule);data.reviewed=cloneStudyServiceValue(nextReviewed);data.plans=cloneStudyServiceValue(nextPlans);
  if(save())return true;data.reviewSchedule=previousSchedule;data.reviewed=previousReviewed;data.plans=previousPlans;return false;
 },
 get selectedDate(){return selectedDate},setSelectedDate(value){saveSelectedDate(value)},get reportRange(){return getReportRange()},get testRows(){return testRows()},playChime,
 renderTab:null,renderCalendar:(...args)=>renderCalendar(...args)
};
// v151: a stable service boundary for independently loaded Study OS modules.
// The existing v93 API remains available unchanged as a compatibility adapter.
function cloneStudyServiceValue(value){
 if(value==null||typeof value!=='object')return value;
 try{if(typeof structuredClone==='function')return structuredClone(value)}catch(_){}
 try{return JSON.parse(JSON.stringify(value))}catch(_){return value}
}
// v164: the Test Center remains the owner of its storage. Cross-module readers
// receive a detached snapshot through this single adapter, never the live DB.
function getTestCenterDBSnapshotV164(){
 const source=getExamDB();
 const snapshot=cloneStudyServiceValue(source&&typeof source==='object'&&!Array.isArray(source)?source:{});
 if(!Array.isArray(snapshot.subjects))snapshot.subjects=[];
 if(!Array.isArray(snapshot.books))snapshot.books=[];
 if(!Array.isArray(snapshot.dailyTestLog))snapshot.dailyTestLog=[];
 return snapshot;
}
function findTestCenterExamV164(db,examId){
 const target=String(examId??'');if(!target)return null;
 for(const book of Array.isArray(db.books)?db.books:[])for(const chapter of Array.isArray(book?.chapters)?book.chapters:[])for(const exam of Array.isArray(chapter?.exams)?chapter.exams:[]){if(String(exam?.id??'')===target)return {book,chapter,exam};}
 return null;
}
const studyServiceEventPrefix='studyos:study:';
function invokeTestCenterCommandV165(name,input){
 const api=window.StudyOSTestCenterCommandsV165;
 if(!api)return {ok:false,code:'test-center-not-loaded'};
 if(typeof api[name]!=='function')return {ok:false,code:'unsupported-command'};
 try{return api[name](cloneStudyServiceValue(input))}catch(error){console.warn('Test Center command failed:',error);return {ok:false,code:'command-failed'}}
}
function invokeTestCenterCommandV166(name,input){
 const api=window.StudyOSTestCenterCommandsV166;
 if(!api)return {ok:false,code:'test-center-not-loaded'};
 if(typeof api[name]!=='function')return {ok:false,code:'unsupported-command'};
 try{return api[name](cloneStudyServiceValue(input))}catch(error){console.warn('Test Center command failed:',error);return {ok:false,code:'command-failed'}}
}
const testCenterServiceV164=Object.freeze({
 version:1,
 contract:'test-center-read-v1',
 getSnapshot(){
  const db=getTestCenterDBSnapshotV164();
  return {version:1,subjects:db.subjects,books:db.books,dailyRows:db.dailyTestLog};
 },
 getDatabase(){return getTestCenterDBSnapshotV164()},
 getSubjects(){return getTestCenterDBSnapshotV164().subjects.map(item=>({id:item?.id==null?'':String(item.id),name:String(item?.name||'سایر / عمومی')})).filter(item=>item.id)},
 getBooks(subjectId){
  const db=getTestCenterDBSnapshotV164(),books=db.books;
  return books.filter(book=>subjectId==null||String(book?.subject||'other')===String(subjectId));
 },
 getExam(examId){
  const found=findTestCenterExamV164(getTestCenterDBSnapshotV164(),examId);
  return found?{book:found.book,chapter:found.chapter,exam:found.exam}:null;
 },
 getQuestion(examId,questionNo){
  const found=findTestCenterExamV164(getTestCenterDBSnapshotV164(),examId);if(!found)return null;
  const number=Number(questionNo);if(!Number.isFinite(number))return null;
  const question=(Array.isArray(found.exam.questions)?found.exam.questions:[]).find(item=>Number(item?.n)===number);
  return question?{book:found.book,chapter:found.chapter,exam:{id:found.exam.id,name:found.exam.name,subject:found.exam.subject},question}:null;
 },
 getDailyRows(from,to){
  const rows=getTestCenterDBSnapshotV164().dailyTestLog;
  const valid=value=>value==null||/^\d{4}-\d{2}-\d{2}$/.test(String(value));
  if(!valid(from)||!valid(to))return [];
  return rows.filter(row=>row&&/^\d{4}-\d{2}-\d{2}$/.test(String(row.date||''))&&(from==null||row.date>=String(from))&&(to==null||row.date<=String(to))).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 },
 subscribe(listener){
  if(typeof listener!=='function')throw new TypeError('Test Center subscriber must be a function');
  const handler=event=>{try{listener({source:String(event?.detail?.source||'unknown'),snapshot:testCenterServiceV164.getSnapshot()})}catch(error){console.warn('Test Center subscriber failed:',error)}};
  window.addEventListener('studyos:test-center:data-changed',handler);
  return ()=>window.removeEventListener('studyos:test-center:data-changed',handler);
 },
 // Commands are delegated to the Test Center owner. They fail closed until its lazy route is loaded.
 commands:Object.freeze({
  invoke:invokeTestCenterCommandV165,
  createSubject(input){return invokeTestCenterCommandV165('createSubject',input)},
  createBook(input){return invokeTestCenterCommandV165('createBook',input)},
  createChapter(input){return invokeTestCenterCommandV165('createChapter',input)},
  createExam(input){return invokeTestCenterCommandV165('createExam',input)},
  renameExam(input){return invokeTestCenterCommandV165('renameExam',input)},
 })
});
const testCenterServiceV166=Object.freeze({
 ...testCenterServiceV164,
 contract:'test-center-command-v2',
 commands:Object.freeze({
  invoke:invokeTestCenterCommandV166,
  createSubject(input){return invokeTestCenterCommandV166('createSubject',input)},
  createBook(input){return invokeTestCenterCommandV166('createBook',input)},
  createChapter(input){return invokeTestCenterCommandV166('createChapter',input)},
  createExam(input){return invokeTestCenterCommandV166('createExam',input)},
  renameExam(input){return invokeTestCenterCommandV166('renameExam',input)},
  updateExam(input){return invokeTestCenterCommandV166('updateExam',input)},
  deleteExam(input){return invokeTestCenterCommandV166('deleteExam',input)},
  deleteChapter(input){return invokeTestCenterCommandV166('deleteChapter',input)},
  deleteBook(input){return invokeTestCenterCommandV166('deleteBook',input)},
  deleteSubject(input){return invokeTestCenterCommandV166('deleteSubject',input)}
 })
});
function invokeTestCenterCommandV167(name,input){
 const api=window.StudyOSTestCenterCommandsV167;
 if(!api)return {ok:false,code:'test-center-not-loaded'};
 if(typeof api[name]!=='function')return {ok:false,code:'unsupported-command'};
 try{return api[name](cloneStudyServiceValue(input))}catch(error){console.warn('Test Center session command failed:',error);return {ok:false,code:'command-failed'}}
}
const testCenterServiceV167=Object.freeze({
 ...testCenterServiceV166,
 contract:'test-center-session-command-v3',
 commands:Object.freeze({
  ...testCenterServiceV166.commands,
  invoke:invokeTestCenterCommandV167,
  setAnswer(input){return invokeTestCenterCommandV167('setAnswer',input)},
  clearAnswer(input){return invokeTestCenterCommandV167('clearAnswer',input)},
  setAnswerKey(input){return invokeTestCenterCommandV167('setAnswerKey',input)},
  setQuestionFlag(input){return invokeTestCenterCommandV167('setQuestionFlag',input)},
  setQuestionNote(input){return invokeTestCenterCommandV167('setQuestionNote',input)},
  setExamNotes(input){return invokeTestCenterCommandV167('setExamNotes',input)},
  toggleDailyMark(input){return invokeTestCenterCommandV167('toggleDailyMark',input)},
  reconcileDailyMarks(input){return invokeTestCenterCommandV167('reconcileDailyMarks',input)},
  refreshDailySnapshots(input){return invokeTestCenterCommandV167('refreshDailySnapshots',input)},
  clearAnswers(input){return invokeTestCenterCommandV167('clearAnswers',input)},
  clearAnswerKey(input){return invokeTestCenterCommandV167('clearAnswerKey',input)},
  setResultsApplied(input){return invokeTestCenterCommandV167('setResultsApplied',input)},
  recordResult(input){return invokeTestCenterCommandV167('recordResult',input)},
  deleteHistoryEntry(input){return invokeTestCenterCommandV167('deleteHistoryEntry',input)},
  setSubtest(input){return invokeTestCenterCommandV167('setSubtest',input)},
  deleteSubtest(input){return invokeTestCenterCommandV167('deleteSubtest',input)},
  setTimerRemaining(input){return invokeTestCenterCommandV167('setTimerRemaining',input)},
  adjustTimer(input){return invokeTestCenterCommandV167('adjustTimer',input)}
 })
});
// v156: typed, core-owned mutation commands for the shared Plans/Tasks domain.
// These commands intentionally keep the existing data model and V58 link rules.
const PLAN_KIND_KEYS_V156=new Set(['study','test','review','analysis','language','other']);
const TASK_KIND_KEYS_V156=new Set(['study','test','review','analysis','language','summary','book','other','custom']);
const TASK_PRIORITY_KEYS_V156=new Set(['normal','high','later']);
const PLAN_TITLES_V156={study:'مطالعه',test:'تست‌زنی',review:'مرور',analysis:'تحلیل آزمون',language:'زبان'};
const TASK_TEMPLATES_V156={
 full:[['study','مطالعه'],['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور'],['language','زبان انگلیسی']],
 light:[['study','مطالعه'],['review','مرور'],['language','زبان انگلیسی']],
 exam:[['test','تست‌زنی'],['analysis','تحلیل آزمون'],['review','مرور']],
 review:[['review','مرور'],['test','تست کوتاه'],['analysis','بررسی غلط‌ها']]
};
function serviceResultV156(ok,code,value){
 const result={ok:!!ok,code:String(code|| (ok?'ok':'invalid-input'))};
 if(value!==undefined)result.value=cloneStudyServiceValue(value);
 return Object.freeze(result);
}
function validStudyDateV156(value){
 const date=String(value||'');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const parsed=new Date(date+'T12:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;
}
function applyTaskStudySessionV181(taskId,taskDate,duration,at,buckets){const id=String(taskId||'');const seconds=Math.max(0,Math.floor(Number(duration)||0));if(!id||!seconds||!buckets||typeof buckets!=='object')return null;const preferred=String(taskDate||'');let foundDate=preferred;let list=Array.isArray(buckets[preferred])?buckets[preferred]:[];let task=list.find(item=>item&&String(item.id)===id);if(!task){foundDate='';for(const [date,rows] of Object.entries(buckets)){if(!Array.isArray(rows))continue;const match=rows.find(item=>item&&String(item.id)===id);if(match){task=match;foundDate=date;break;}}}if(!task)return null;const stamp=String(at||new Date().toISOString());task.actualSeconds=Math.max(0,Number(task.actualSeconds)||0)+seconds;task.studySessionCount=Math.max(0,Number(task.studySessionCount)||0)+1;task.lastStudiedAt=stamp;if(!task.done){task.done=true;task.completedAt=stamp;}return {id, date:foundDate, actualSeconds:task.actualSeconds, studySessionCount:task.studySessionCount, done:!!task.done};}
function findTaskV156(id,date){
 const key=String(id||'');if(!key)return null;
 const entries=date?[[String(date),data.tasks[String(date)]||[]]]:Object.entries(data.tasks||{});
 for(const [day,list] of entries){const item=(Array.isArray(list)?list:[]).find(task=>task&&String(task.id)===key);if(item)return {date:day,item};}
 return null;
}
function restoreStudyDataV156(snapshot){
 for(const key of Object.keys(data))if(!Object.prototype.hasOwnProperty.call(snapshot,key))delete data[key];
 for(const [key,value] of Object.entries(snapshot))data[key]=cloneStudyServiceValue(value);
}
function mutateStudyDomainV156(domain,action,detail,mutator){
 const before=cloneStudyServiceValue(data),previousDate=selectedDate;
 let outcome;
 try{outcome=mutator();}
 catch(error){restoreStudyDataV156(before);selectedDate=previousDate;console.error('Study OS '+domain+' command failed:',error);return serviceResultV156(false,'command-error');}
 if(!outcome||outcome.changed!==true)return serviceResultV156(false,outcome?.code||'no-change',outcome?.value);
 if(!save()){
  restoreStudyDataV156(before);selectedDate=previousDate;
  return serviceResultV156(false,'persistence-failed');
 }
 emitStudyCoreEvent(domain+'-changed',{action,...(detail||{})});
 return serviceResultV156(true,outcome.code||action,outcome.value);
}
function normalizePlanInputV156(input,partial=false){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false};
 const allowed=new Set(['title','kind','subject','start','timeFlexible','minutes']);
 if(Object.keys(input).some(key=>!allowed.has(key)))return {ok:false};
 const next={};
 if(!partial||Object.prototype.hasOwnProperty.call(input,'kind')){
  const kind=String(input.kind||'study');if(!PLAN_KIND_KEYS_V156.has(kind))return {ok:false};next.kind=kind;
 }
 if(!partial||Object.prototype.hasOwnProperty.call(input,'title')){
  const title=String(input.title??(PLAN_TITLES_V156[next.kind||'study']||'')).trim();if(!title||title.length>180)return {ok:false};next.title=title;
 }
 if(!partial||Object.prototype.hasOwnProperty.call(input,'subject')){
  const subject=String(input.subject??(getSubjects()[0]||'عمومی')).trim();if(!subject||subject.length>100)return {ok:false};next.subject=subject;
 }
 if(!partial||Object.prototype.hasOwnProperty.call(input,'start')){
  const start=String(input.start||'08:00');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start))return {ok:false};next.start=start;
 }
 if(!partial||Object.prototype.hasOwnProperty.call(input,'timeFlexible')){if(input.timeFlexible!==undefined&&typeof input.timeFlexible!=='boolean')return {ok:false};next.timeFlexible=input.timeFlexible===true;}
 if(!partial||Object.prototype.hasOwnProperty.call(input,'minutes')){
  const minutes=Number(input.minutes??60);if(!Number.isFinite(minutes)||minutes<5||minutes>1440)return {ok:false};next.minutes=Math.round(minutes);
 }
 return {ok:true,value:next};
}
function normalizeTaskInputV156(input,partial=false){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false};
 const allowed=new Set(['title','subject','kind','priority']);
 if(Object.keys(input).some(key=>!allowed.has(key)))return {ok:false};
 const next={};
 if(!partial||Object.prototype.hasOwnProperty.call(input,'title')){const title=String(input.title??'').trim();if(!title||title.length>180)return {ok:false};next.title=title;}
 if(!partial||Object.prototype.hasOwnProperty.call(input,'subject')){const subject=String(input.subject??(getSubjects()[0]||'عمومی')).trim();if(!subject||subject.length>100)return {ok:false};next.subject=subject;}
 if(!partial||Object.prototype.hasOwnProperty.call(input,'kind')){const kind=String(input.kind||'custom');if(!TASK_KIND_KEYS_V156.has(kind))return {ok:false};next.kind=kind;}
 if(Object.prototype.hasOwnProperty.call(input,'priority')){const priority=String(input.priority);if(!TASK_PRIORITY_KEYS_V156.has(priority))return {ok:false};next.priority=priority;}
 return {ok:true,value:next};
}
function movePlanDataV156(id,targetDate,beforeId){
 const found=planFind(id);if(!found||!validStudyDateV156(targetDate))return null;
 const fromDate=found.date,toDate=String(targetDate),item=found.item;
 const source=Array.isArray(data.plans[fromDate])?data.plans[fromDate]:[];
 const sourceIndex=source.findIndex(entry=>entry.id===item.id);if(sourceIndex<0)return null;
 const linkedTasks=fromDate===toDate?[]:(Array.isArray(data.tasks[fromDate])?data.tasks[fromDate]:[]).filter(task=>task.planId===id);
 source.splice(sourceIndex,1);if(!source.length)delete data.plans[fromDate];
 const destination=plansFor(toDate);
 if(beforeId){const at=destination.findIndex(entry=>entry.id===beforeId);destination.splice(at<0?destination.length:at,0,item);}else destination.push(item);
 if(fromDate!==toDate&&linkedTasks.length){data.tasks[fromDate]=(data.tasks[fromDate]||[]).filter(task=>task.planId!==id);if(!data.tasks[fromDate].length)delete data.tasks[fromDate];tasksFor(toDate).push(...linkedTasks);}
 selectedDate=toDate;data.settings.selectedDate=toDate;
 return item;
}
// v161: Assistant history and requests remain device-local and use the existing authenticated Edge Function.
const AI_HISTORY_KEY_V161='studyOS_AI_CHAT_DEVICE_V93';
const AI_FILE_LIMIT_V161=4.5*1024*1024;
const AI_FILE_TYPES_V161=Object.freeze({
 pdf:'application/pdf',txt:'text/plain',csv:'text/csv',
 xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',json:'application/json'
});
function assistantStorageV161(){try{return window.localStorage||null}catch(_){return null}}
function readAssistantHistoryV161(){
 try{
  const storage=assistantStorageV161(),parsed=JSON.parse(storage?.getItem(AI_HISTORY_KEY_V161)||'[]');
  if(!Array.isArray(parsed))return [];
  return parsed.slice(-80).filter(item=>item&&typeof item==='object').map(item=>({
   role:item.role==='assistant'?'assistant':'user',text:String(item.text??''),time:String(item.time??''),filename:String(item.filename??'')
  }));
 }catch(_){return []}
}
function readAssistantLocalJsonV161(key){try{return JSON.parse(assistantStorageV161()?.getItem(key)||'null')}catch(_){return null}}
function assistantMimeForNameV161(name){const ext=String(name||'').toLowerCase().split('.').pop();return AI_FILE_TYPES_V161[ext]||'application/octet-stream'}
function assistantFileToBase64V161(file){
 return file.arrayBuffer().then(buffer=>{
  const bytes=new Uint8Array(buffer);let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  const encode=window.btoa|| (typeof btoa==='function'?btoa:null);
  if(!encode)throw new Error('رمزگذاری فایل در این مرورگر پشتیبانی نمی‌شود.');
  return encode(binary);
 });
}
function createAssistantServiceV161(){
 let history=readAssistantHistoryV161(),busy=false,requestSequence=0,activeController=null;
 const persist=()=>{try{assistantStorageV161()?.setItem(AI_HISTORY_KEY_V161,JSON.stringify(history.slice(-80)));return true}catch(_){return false}};
 const append=(item)=>{history.push(item);history=history.slice(-80);persist()};
 const nowLabel=()=>new Date().toLocaleString('fa-IR');
 const summary=()=>{
  try{const build=window.StudyOSV93?.assistantContextV161?.buildPerformanceSummary;return typeof build==='function'?String(build()):'هنوز خلاصهٔ عملکرد در دسترس نیست.'}
  catch(_){return 'خلاصهٔ عملکرد در دسترس نیست.'}
 };
 const result=(ok,code,value)=>serviceResultV156(ok,code,value);
 return Object.freeze({
  version:1,historyKey:AI_HISTORY_KEY_V161,historyLimit:80,fileLimitBytes:AI_FILE_LIMIT_V161,
  getHistorySnapshot(){return cloneStudyServiceValue(history.slice(-80))},
  getPerformanceSummary:summary,
  getStatus(){return Object.freeze({busy,historyCount:history.length})},
  clearHistory(){
   requestSequence++;try{activeController?.abort?.()}catch(_){}activeController=null;busy=false;history=[];
   try{const storage=assistantStorageV161();if(!storage)return result(false,'storage-unavailable');storage.removeItem(AI_HISTORY_KEY_V161);return result(true,'cleared',{count:0})}
   catch(_){return result(false,'storage-failed')}
  },
  async sendMessage(input={}){
   if(busy)return result(false,'busy');
   if(!input||typeof input!=='object'||Array.isArray(input))return result(false,'invalid-input');
   const message=String(input.message??'').trim(),file=input.file||null;
   if(!message&&!file)return result(false,'message-required');
   if(input.consent!==true)return result(false,'consent-required');
   if(input.guardianApproval!==true)return result(false,'guardian-required');
   if(file&&input.identifiersRemoved!==true)return result(false,'redaction-required');
   let fileName='',fileMime='';
   if(file){
    fileName=String(file.name||'');const ext=fileName.toLowerCase().split('.').pop()||'';fileMime=String(file.type||assistantMimeForNameV161(fileName));
    if(!Object.prototype.hasOwnProperty.call(AI_FILE_TYPES_V161,ext)||typeof file.arrayBuffer!=='function')return result(false,'unsupported-file');
    const fileSize=Number(file.size);if(!Number.isFinite(fileSize)||fileSize<0)return result(false,'invalid-file-size');if(fileSize>AI_FILE_LIMIT_V161)return result(false,'file-too-large');
    const expected=AI_FILE_TYPES_V161[ext];if(fileMime!==expected&&!(ext==='csv'&&fileMime==='application/vnd.ms-excel'))return result(false,'file-type-mismatch');
   }
   const savedConfig=readAssistantLocalJsonV161('studyOSCloudConfigV79'),session=readAssistantLocalJsonV161('studyOSCloudSessionV79');
   const baseUrl=String(savedConfig?.url||'').trim(),publicKey=String(savedConfig?.key||'').trim(),accessToken=String(session?.access_token||'').trim();
   if(!baseUrl||!publicKey||!accessToken)return result(false,'authentication-required');
   let endpoint='';
   try{
    const parsed=new URL(baseUrl);const localHost=['localhost','127.0.0.1','[::1]'].includes(parsed.hostname);
    if(parsed.protocol!=='https:'&&!(localHost&&parsed.protocol==='http:'))return result(false,'invalid-endpoint');
    endpoint=parsed.href.replace(/\/$/,'')+'/functions/v1/study-ai';
   }catch(_){return result(false,'invalid-endpoint')}
   const studentContext=summary();
   const userText=message||'این فایل را بررسی کن و گزارش دقیق عملکرد آموزشی ارائه بده.\n'+studentContext;
   if(userText.length>12000)return result(false,'message-too-long');
   busy=true;const sequence=++requestSequence;
   const userMessage={role:'user',text:userText,time:nowLabel(),filename:fileName};append(userMessage);
   try{
    let attachment=null;
    if(file){const safeRemoteName='report.'+fileName.toLowerCase().split('.').pop();attachment={filename:safeRemoteName,mimeType:fileMime,base64:await assistantFileToBase64V161(file)};}
    if(sequence!==requestSequence)return result(false,'cancelled');
    const priorHistory=history.slice(-13,-1).map(item=>({role:item.role==='assistant'?'assistant':'user',content:item.text}));
    const controller=typeof window.AbortController==='function'?new window.AbortController():null;activeController=controller;
    const request=window.fetch|| (typeof fetch==='function'?fetch:null);
    if(typeof request!=='function')throw new Error('درخواست شبکه در این مرورگر در دسترس نیست.');
    const response=await request(endpoint,{
     method:'POST',headers:{'Content-Type':'application/json','apikey':publicKey,'Authorization':'Bearer '+accessToken},
     body:JSON.stringify({action:'chat',message:userText,history:priorHistory,file:attachment,studentContext,guardianApproval:true,fileIdentifiersRemoved:file?true:false}),
     ...(controller?{signal:controller.signal}:{})
    });
    const payload=await response.json().catch(()=>({}));
    if(sequence!==requestSequence)return result(false,'cancelled');
    if(!response.ok)throw new Error(payload.error||'خطای سرور ('+response.status+')');
    const answer=String(payload.text||'پاسخی دریافت نشد.');append({role:'assistant',text:answer,time:nowLabel()});
    return result(true,'sent',{text:answer,quota:payload.quota||null});
   }catch(error){
    if(sequence!==requestSequence)return result(false,'cancelled');
    const detail=String(error?.message||'خطای ناشناخته');
    append({role:'assistant',text:'اتصال کامل نشد: '+detail+'\n\nمطمئن شو Edge Function نسخهٔ study-ai روی Supabase منتشر و کلید OPENAI_API_KEY در Secrets تنظیم شده است.',time:nowLabel()});
    return result(false,'request-failed',{message:detail});
   }finally{
    if(sequence===requestSequence){busy=false;activeController=null;}
   }
  }
 });
}
const assistantServiceV161=createAssistantServiceV161();
// v160: Calendar commands are core-owned; the route module receives snapshots and validated operations only.
function calendarDateToolsV160(){return window.StudyOSV93?.calendarDateTools||null;}
function normalizeCalendarEventV160(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false};
 const allowed=new Set(['title','date','note','reminderDays']);
 if(Object.keys(input).some(key=>!allowed.has(key)))return {ok:false};
 const title=String(input.title??'').trim(),date=String(input.date||''),note=String(input.note??'').trim(),reminderDays=Number(input.reminderDays??1);
 if(!title||title.length>180||!validStudyDateV156(date)||note.length>4000||!Number.isInteger(reminderDays)||reminderDays<0||reminderDays>30)return {ok:false};
 const tools=calendarDateToolsV160();if(!tools||typeof tools.jalaliParts!=='function'||typeof tools.jalaliKey!=='function')return {ok:false,code:'date-tools-unavailable'};
 let jalaliDate='';try{const [y,m,d]=date.split('-').map(Number);jalaliDate=tools.jalaliKey(tools.jalaliParts(new Date(y,m-1,d,12)));}catch(_){return {ok:false};}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(jalaliDate))return {ok:false};
 return {ok:true,value:{title,date,jalaliDate,note,reminderDays}};
}
function normalizeCalendarClassV160(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return {ok:false};
 const allowed=new Set(['title','subject','weekday','time','color']);if(Object.keys(input).some(key=>!allowed.has(key)))return {ok:false};
 const title=String(input.title??'').trim(),subject=String(input.subject??'').trim(),weekday=Number(input.weekday),time=String(input.time||''),color=String(input.color||'#79b9ef');
 if(!title||title.length>180||subject.length>120||!Number.isInteger(weekday)||weekday<0||weekday>6||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))return {ok:false};
 return {ok:true,value:{title,subject,weekday,time,color}};
}
const studyServicesV151=Object.freeze({
 version:1,
 contract:'study-services-v1',
 state:Object.freeze({
  getLiveData(){return data},
  getSnapshot(){return cloneStudyServiceValue(data)},
  getSelectedDate(){return selectedDate}
 }),
 dates:Object.freeze({
  today,
  addDays,
  dateFull,
  dateLabel,
  setSelectedDate(value){saveSelectedDate(value);return selectedDate}
 }),
 testCenter:testCenterServiceV164,
 catalog:Object.freeze({
  getExamDB(){return testCenterServiceV164.getDatabase()},
  getSubjects(){return getSubjects().slice()},
  getPlannerSubject(){return data.settings.plannerSubject||getSubjects()[0]||''},
  getTaskSubject(){return data.settings.taskSubject||getSubjects()[0]||''},
  setTaskSubject(value){
   const subject=String(value??'').trim();
   if(!subject||subject.length>100||!getSubjects().includes(subject))return serviceResultV156(false,'invalid-subject');
   return mutateStudyDomainV156('settings','task-subject-changed',{subject},()=>{
    if(data.settings.taskSubject===subject)return {changed:false,code:'no-change'};
    data.settings.taskSubject=subject;return {changed:true,code:'updated',value:subject};
   });
  }
 }),
 plans:Object.freeze({
  forDate(date){const key=date||selectedDate;return cloneStudyServiceValue(Array.isArray(data.plans[key])?data.plans[key]:[])},
  find(id){return cloneStudyServiceValue(planFind(id))},
  create(input){
   const date=String(input?.date||selectedDate);if(!validStudyDateV156(date))return serviceResultV156(false,'invalid-date');
   const planInput={...input};delete planInput.date;const normalized=normalizePlanInputV156(planInput,false);if(!normalized.ok)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('plans','created',{date},()=>{
    const item={id:makeId(),...normalized.value,done:false,actualSeconds:0,createdAt:new Date().toISOString()};
    plansFor(date).push(item);setPlanTaskStateV58(item.id,false,{source:'manual'});
    return {changed:true,code:'created',value:item};
   });
  },
  update(id,patch){
   const found=planFind(id);if(!found)return serviceResultV156(false,'not-found');
   const normalized=normalizePlanInputV156(patch,true);if(!normalized.ok||!Object.keys(normalized.value).length)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('plans','updated',{id:String(id),date:found.date},()=>{
    Object.assign(found.item,normalized.value);
    const mirror=tasksFor(found.date).find(task=>task.planId===String(id));
    if(mirror){mirror.title=found.item.title;mirror.subject=found.item.subject;mirror.kind=found.item.kind;}
    return {changed:true,code:'updated',value:found.item};
   });
  },
  remove(id){
   const found=planFind(id);if(!found)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('plans','deleted',{id:String(id),date:found.date},()=>{
    data.plans[found.date]=data.plans[found.date].filter(item=>item.id!==String(id));if(!data.plans[found.date].length)delete data.plans[found.date];
    for(const list of Object.values(data.tasks||{}))for(const task of Array.isArray(list)?list:[])if(task.planId===String(id))delete task.planId;
    return {changed:true,code:'deleted',value:{id:String(id),date:found.date}};
   });
  },
  setDone(id,done,options={}){
   if(typeof done!=='boolean')return serviceResultV156(false,'invalid-input');
   options=options&&typeof options==='object'?options:{};
   if(options.source!=null&&!['manual','session'].includes(options.source))return serviceResultV156(false,'invalid-input');
   if(options.at!=null&&!Number.isFinite(Date.parse(options.at)))return serviceResultV156(false,'invalid-input');
   const found=planFind(id);if(!found)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('plans','completion-changed',{id:String(id),date:found.date,done},()=>{
    const changed=setPlanTaskStateV58(String(id),done,{source:options.source||'manual',wasDone:!!options.wasDone,at:options.at});
    return changed?{changed:true,code:'updated',value:planFind(id)?.item}:{changed:false,code:'not-found'};
   });
  },
  // Backward-compatible legacy operation: preserve its original boolean result and UI refresh behavior.
  move(id,date,beforeId){const exists=!!planFind(id);if(exists)movePlan(id,date,beforeId||null);return exists},
  // Transactional command for newly isolated modules; unlike legacy move(), this does not render a UI.
  moveTo(id,date,beforeId){
   const found=planFind(id);if(!found)return serviceResultV156(false,'not-found');
   if(!validStudyDateV156(date))return serviceResultV156(false,'invalid-date');
   return mutateStudyDomainV156('plans','moved',{id:String(id),fromDate:found.date,date:String(date)},()=>{
    const moved=movePlanDataV156(String(id),String(date),beforeId||null);
    return moved?{changed:true,code:'moved',value:moved}:{changed:false,code:'not-found'};
   });
  },
  reorder(date,ids){
   if(!validStudyDateV156(date))return serviceResultV156(false,'invalid-date');if(!Array.isArray(ids))return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('plans','reordered',{date:String(date)},()=>{
    const list=Array.isArray(data.plans[date])?data.plans[date]:[];if(!list.length)return {changed:false,code:'not-found'};
    const byId=new Map(list.map(item=>[String(item.id),item])),ordered=[],used=new Set();
    for(const id of ids){const key=String(id);if(byId.has(key)&&!used.has(key)){ordered.push(byId.get(key));used.add(key);}}
    for(const item of list)if(!used.has(String(item.id)))ordered.push(item);
    if(ordered.every((item,index)=>item===list[index]))return {changed:false,code:'no-change'};
    data.plans[date]=ordered;return {changed:true,code:'reordered',value:ordered};
   });
  },
  copyDate(sourceDate,targetDate){
   if(!validStudyDateV156(sourceDate)||!validStudyDateV156(targetDate))return serviceResultV156(false,'invalid-date');if(sourceDate===targetDate)return serviceResultV156(false,'same-date');
   const source=Array.isArray(data.plans[sourceDate])?data.plans[sourceDate]:[];if(!source.length)return serviceResultV156(false,'empty-source');
   if((data.plans[targetDate]||[]).length)return serviceResultV156(false,'destination-not-empty');
   return mutateStudyDomainV156('plans','copied',{sourceDate:String(sourceDate),targetDate:String(targetDate)},()=>{
    const copied=source.map(original=>{const item={...cloneStudyServiceValue(original),id:makeId(),done:false,actualSeconds:0,createdAt:new Date().toISOString(),taskMirrorHidden:false};delete item.completedAt;delete item.doneBySession;delete item.doneBeforeSession;return item;});
    data.plans[targetDate]=copied;for(const item of copied)setPlanTaskStateV58(item.id,false,{source:'manual'});
    return {changed:true,code:'copied',value:copied};
   });
  },
  selectDate(value){if(!validStudyDateV156(value))return selectedDate;saveSelectedDate(value);return selectedDate}
 }),
 tasks:Object.freeze({
  forDate(date){const key=date||selectedDate;return cloneStudyServiceValue(Array.isArray(data.tasks[key])?data.tasks[key]:[])},
  find(id,date){return cloneStudyServiceValue(findTaskV156(id,date))},
  create(input){
   const date=String(input?.date||selectedDate);if(!validStudyDateV156(date))return serviceResultV156(false,'invalid-date');
   if(input?.planId)return serviceResultV156(false,'use-plan-command');
   const taskInput={...input};delete taskInput.date;const normalized=normalizeTaskInputV156(taskInput,false);if(!normalized.ok)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('tasks','created',{date},()=>{
    const item={id:makeId(),...normalized.value,priority:normalized.value.priority||'normal',done:false,createdAt:new Date().toISOString()};tasksFor(date).push(item);
    return {changed:true,code:'created',value:item};
   });
  },
  update(id,patch,date){
   const found=findTaskV156(id,date);if(!found)return serviceResultV156(false,'not-found');
   const normalized=normalizeTaskInputV156(patch,true);if(!normalized.ok||!Object.keys(normalized.value).length)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('tasks','updated',{id:String(id),date:found.date},()=>{
    Object.assign(found.item,normalized.value);
    if(found.item.planId){const plan=planFind(found.item.planId);if(plan){if(normalized.value.title!==undefined)plan.item.title=found.item.title;if(normalized.value.subject!==undefined)plan.item.subject=found.item.subject;if(normalized.value.kind!==undefined)plan.item.kind=found.item.kind;}}
    return {changed:true,code:'updated',value:found.item};
   });
  },
  remove(id,date){
   const found=findTaskV156(id,date);if(!found)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('tasks','deleted',{id:String(id),date:found.date},()=>{
    if(found.item.planId){const plan=planFind(found.item.planId);if(plan)plan.item.taskMirrorHidden=true;}
    data.tasks[found.date]=data.tasks[found.date].filter(item=>item.id!==String(id));if(!data.tasks[found.date].length)delete data.tasks[found.date];
    return {changed:true,code:'deleted',value:{id:String(id),date:found.date}};
   });
  },
  setDone(id,done,date){
   if(typeof done!=='boolean')return serviceResultV156(false,'invalid-input');const found=findTaskV156(id,date);if(!found)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('tasks','completion-changed',{id:String(id),date:found.date,done},()=>{
    if(found.item.planId&&planFind(found.item.planId))setPlanTaskStateV58(found.item.planId,done,{source:'manual'});
    else{found.item.done=done;found.item.completedAt=done?new Date().toISOString():null;}
    return {changed:true,code:'updated',value:found.item};
   });
  },
  setPriority(id,priority,date){
   if(!TASK_PRIORITY_KEYS_V156.has(String(priority)))return serviceResultV156(false,'invalid-priority');const found=findTaskV156(id,date);if(!found)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('tasks','priority-changed',{id:String(id),date:found.date,priority:String(priority)},()=>{found.item.priority=String(priority);return {changed:true,code:'updated',value:found.item};});
  },
  cyclePriority(id,date){const found=findTaskV156(id,date);if(!found)return serviceResultV156(false,'not-found');const next=found.item.priority==='normal'?'high':found.item.priority==='high'?'later':'normal';return mutateStudyDomainV156('tasks','priority-changed',{id:String(id),date:found.date,priority:next},()=>{found.item.priority=next;return {changed:true,code:'updated',value:found.item};});},
  markAll(date,done){
   const key=String(date||selectedDate);if(!validStudyDateV156(key))return serviceResultV156(false,'invalid-date');if(typeof done!=='boolean')return serviceResultV156(false,'invalid-input');
   const list=Array.isArray(data.tasks[key])?data.tasks[key]:[];if(!list.length)return serviceResultV156(false,'empty-list');
   return mutateStudyDomainV156('tasks','marked-all',{date:key,done},()=>{
    const stamp=new Date().toISOString();for(const task of list){if(task.planId&&planFind(task.planId))setPlanTaskStateV58(task.planId,done,{source:'manual',at:stamp});else{task.done=done;task.completedAt=done?stamp:null;}}
    return {changed:true,code:'updated',value:list};
   });
  },
  clearDone(date){
   const key=String(date||selectedDate);if(!validStudyDateV156(key))return serviceResultV156(false,'invalid-date');const list=Array.isArray(data.tasks[key])?data.tasks[key]:[];const removed=list.filter(task=>task.done);if(!removed.length)return serviceResultV156(false,'no-completed-tasks');
   return mutateStudyDomainV156('tasks','cleared-completed',{date:key,count:removed.length},()=>{
    for(const task of removed)if(task.planId){const plan=planFind(task.planId);if(plan)plan.item.taskMirrorHidden=true;}
    data.tasks[key]=list.filter(task=>!task.done);if(!data.tasks[key].length)delete data.tasks[key];
    return {changed:true,code:'cleared',value:{count:removed.length}};
   });
  },
  copyDate(sourceDate,targetDate){
   if(!validStudyDateV156(sourceDate)||!validStudyDateV156(targetDate))return serviceResultV156(false,'invalid-date');if(sourceDate===targetDate)return serviceResultV156(false,'same-date');
   const source=Array.isArray(data.tasks[sourceDate])?data.tasks[sourceDate]:[];if(!source.length)return serviceResultV156(false,'empty-source');
   return mutateStudyDomainV156('tasks','copied',{sourceDate:String(sourceDate),targetDate:String(targetDate)},()=>{
    const target=tasksFor(targetDate),added=[];
    for(const original of source){if(target.some(item=>item.title===original.title&&item.subject===original.subject))continue;const copy={...cloneStudyServiceValue(original),id:makeId(),done:false,completedAt:null,priority:original.priority||'normal',actualSeconds:0,studySessionCount:0,lastStudiedAt:null,createdAt:new Date().toISOString()};delete copy.planId;delete copy.taskMirrorHidden;target.push(copy);added.push(copy);}
    return added.length?{changed:true,code:'copied',value:added}:{changed:false,code:'nothing-to-copy'};
   });
  },
  applyTemplate(date,template,subject){
   const key=String(date||selectedDate);if(!validStudyDateV156(key))return serviceResultV156(false,'invalid-date');const entries=TASK_TEMPLATES_V156[String(template)];if(!entries)return serviceResultV156(false,'invalid-template');
   const sub=String(subject||getSubjects()[0]||'عمومی').trim();if(!sub||sub.length>100)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('tasks','template-applied',{date:key,template:String(template),subject:sub},()=>{
    const list=tasksFor(key),added=[];for(const [kind,title] of entries){if(list.some(task=>task.kind===kind&&task.subject===sub&&!task.done))continue;const task={id:makeId(),title,subject:sub,kind,done:false,priority:'normal',createdAt:new Date().toISOString()};list.push(task);added.push(task);}
    return added.length?{changed:true,code:'created',value:added}:{changed:false,code:'template-already-present'};
   });
  },
  reorder(date,ids){
   const key=String(date||selectedDate);if(!validStudyDateV156(key))return serviceResultV156(false,'invalid-date');if(!Array.isArray(ids))return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('tasks','reordered',{date:key},()=>{
    const list=Array.isArray(data.tasks[key])?data.tasks[key]:[];if(!list.length)return {changed:false,code:'empty-list'};
    const byId=new Map(list.map(item=>[String(item.id),item])),ordered=[],used=new Set();for(const id of ids){const value=String(id);if(byId.has(value)&&!used.has(value)){ordered.push(byId.get(value));used.add(value);}}
    for(const item of list)if(!used.has(String(item.id)))ordered.push(item);if(ordered.every((item,index)=>item===list[index]))return {changed:false,code:'no-change'};
    data.tasks[key]=ordered;return {changed:true,code:'reordered',value:ordered};
   });
  }
 }),
 sessions:Object.freeze({
  forDate(date){return cloneStudyServiceValue(sessionsFor(date||selectedDate))},
  all(){return cloneStudyServiceValue(data.sessions)}
 }),
 timer:Object.freeze({
  getSnapshot(){const timer=data.settings.stopwatch;return timer?Object.assign(cloneStudyServiceValue(timer),{elapsedSeconds:elapsed(timer)}):null},
  getPreferences(){return {selectedGoal:Number(data.settings.selectedGoal??3600),sessionKind:data.settings.sessionKind||'study',alarmNeedsClick:!!alarmNeedsClick}},
  elapsed(timer){return elapsed(timer===undefined?data.settings.stopwatch:timer)},
  syncClock(){const timer=data.settings.stopwatch;if(timer&&(timer.running||timer.autoPausedForGoal)){if(!clockHandle)startClock()}else clearClock();return !!clockHandle},
  setSelectedGoal(value){if(data.settings.stopwatch)return false;const seconds=Number(value);if(!Number.isFinite(seconds)||seconds<0)return false;data.settings.selectedGoal=seconds;return save()},
  setSessionKind(value){if(data.settings.stopwatch)return false;const allowed=new Set(['study','test','review','analysis']);if(!allowed.has(value))return false;data.settings.sessionKind=value;return save()},
  start:startStopwatch,
  pause:pauseStopwatch,
  finish:finishStopwatch,
  reset:resetStopwatch,
  playChime,
  resumeAfterGoalPrompt,
  keepGoalPaused
 }),
 review:Object.freeze({
  getSnapshot(){const db=getTestCenterDBSnapshotV164();return {items:cloneStudyServiceValue(reviewItems(db)),subjects:cloneStudyServiceValue((Array.isArray(db.subjects)?db.subjects:[]).map(x=>({id:x.id,name:x.name}))),books:cloneStudyServiceValue((Array.isArray(db.books)?db.books:[]).map(x=>({id:x.id,name:x.name,subject:x.subject,chapters:(Array.isArray(x.chapters)?x.chapters:[]).map(c=>({id:c.id,name:c.name}))}))),today:today()}},
  rateQuestion(key,rating){rateReviewQuestionV53(String(key),String(rating));return true},
  scheduleSet(items){scheduleReviewSetV53(Array.isArray(items)?cloneStudyServiceValue(items):[]);return true},
  updateNavBadge(items){updateReviewNavBadgeV53(Array.isArray(items)?items:null)},
  openQuestion(id,question){
   const shell=window.StudyOSAppShellV148;
   const dispatch=()=>window.dispatchEvent(new CustomEvent('pasokh-open-exam',{detail:{id,question}}));
   if(!shell||typeof shell.loadModule!=='function'||typeof shell.navigate!=='function'){
    const root=$('studyOS');if(root)root.style.display='none';dispatch();return true;
   }
   let pending;
   try{
    pending=shell.loadModule('test-center');
    if(shell.navigate('test-center',{source:'review-open-question'})===false)return false;
   }catch(error){console.error('Unable to open the Test Center from Review.',error);return false;}
   Promise.resolve(pending).then(()=>{
    if(shell.getCurrentModule?.()?.id!=='test-center')return;
    const root=$('studyOS');if(root)root.style.display='none';
    dispatch();
   }).catch(error=>console.error('Unable to load the Test Center from Review.',error));
   return true;
  }
 }),
 reports:Object.freeze({
  getTestRows(){return cloneStudyServiceValue(testRows(getTestCenterDBSnapshotV164()))},
  getTotals(from,to,subject='all'){return cloneStudyServiceValue(getTotals(from,to,subject,getTestCenterDBSnapshotV164()))},
  getQuestionAnalytics(from,to,subject='all'){return cloneStudyServiceValue(questionAnalyticsV172(from,to,subject,getTestCenterDBSnapshotV164(),data.externalTests))},
  getRange(){return cloneStudyServiceValue(getReportRange())},
  getSubjects(){return getSubjects().slice()},
  deleteSession(id){const before=data.sessions.length;deleteSession(id);return data.sessions.length<before},
  exportCSV(){return exportCSV()},
  exportExcel(){return exportExcel()},
  printPDF(){return printPDF()},
  printSevenDailyPDFs(){return printSevenDailyPDFsV93()},
  exportBackup(){return fullBackup()}
 }),
 calendar:Object.freeze({
  getDateTools(){return calendarDateToolsV160()},
  getEvents(range){
   const rows=Array.isArray(data.calendarEvents)?data.calendarEvents:[];
   if(!range||typeof range!=='object')return cloneStudyServiceValue(rows);
   const from=range.from==null?'':String(range.from),to=range.to==null?'':String(range.to);
   if((from&&!validStudyDateV156(from))||(to&&!validStudyDateV156(to)))return [];
   return cloneStudyServiceValue(rows.filter(item=>{const date=String(item?.date||'');return (!from||date>=from)&&(!to||date<=to)}));
  },
  getRecurringClasses(){return cloneStudyServiceValue(Array.isArray(data.recurringClasses)?data.recurringClasses:[])},
  createEvent(input){
   const normalized=normalizeCalendarEventV160(input);if(!normalized.ok)return serviceResultV156(false,normalized.code||'invalid-input');
   return mutateStudyDomainV156('calendar','event-created',{date:normalized.value.date},()=>{
    const item={id:makeId(),source:'custom',kind:'custom',...normalized.value,budget:'',createdBy:'user'};
    if(!Array.isArray(data.calendarEvents))data.calendarEvents=[];data.calendarEvents.push(item);
    return {changed:true,code:'created',value:item};
   });
  },
  removeEvent(id){
   const key=String(id||'');if(!key)return serviceResultV156(false,'invalid-input');
   const index=(data.calendarEvents||[]).findIndex(item=>String(item?.id)===key);if(index<0)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('calendar','event-deleted',{id:key},()=>{const removed=data.calendarEvents.splice(index,1)[0];return {changed:true,code:'deleted',value:{id:key,date:removed?.date||''}}});
  },
  createClass(input){
   const normalized=normalizeCalendarClassV160(input);if(!normalized.ok)return serviceResultV156(false,'invalid-input');
   return mutateStudyDomainV156('calendar','class-created',{weekday:normalized.value.weekday},()=>{
    const item={id:makeId(),...normalized.value,active:true,createdAt:new Date().toISOString()};
    if(!Array.isArray(data.recurringClasses))data.recurringClasses=[];data.recurringClasses.push(item);
    return {changed:true,code:'created',value:item};
   });
  },
  removeClass(id){
   const key=String(id||'');if(!key)return serviceResultV156(false,'invalid-input');
   const index=(data.recurringClasses||[]).findIndex(item=>String(item?.id)===key);if(index<0)return serviceResultV156(false,'not-found');
   return mutateStudyDomainV156('calendar','class-deleted',{id:key},()=>{const removed=data.recurringClasses.splice(index,1)[0];return {changed:true,code:'deleted',value:{id:key}}});
  }
 }),
 assistant:assistantServiceV161,
 persistence:Object.freeze({save(){const ok=save();return ok}}),
 navigation:Object.freeze({setTab,render}),
 events:Object.freeze({
  on(name,handler){if(typeof handler!=='function')throw new TypeError('Study OS service event handler must be a function');const type=studyServiceEventPrefix+String(name);window.addEventListener(type,handler);return ()=>window.removeEventListener(type,handler)},
  emit(name,detail){emitStudyCoreEvent(name,detail)}
 }),
 compat:Object.freeze({legacy:legacyStudyApi})
});
const studyServicesV166=Object.freeze({...studyServicesV151,testCenter:testCenterServiceV166});
const studyServicesV167=Object.freeze({...studyServicesV151,testCenter:testCenterServiceV167});
window.StudyOSStudyServicesV151=studyServicesV151;
window.StudyOSStudyServicesV152=studyServicesV151;
window.StudyOSStudyServicesV153=studyServicesV151;
window.StudyOSStudyServicesV154=studyServicesV151;
window.StudyOSStudyServicesV155=studyServicesV151;
window.StudyOSStudyServicesV156=studyServicesV151;
window.StudyOSStudyServicesV157=studyServicesV151;
window.StudyOSStudyServicesV158=studyServicesV151;
window.StudyOSStudyServicesV159=studyServicesV151;
window.StudyOSStudyServicesV160=studyServicesV151;
window.StudyOSStudyServicesV161=studyServicesV151;
window.StudyOSStudyServicesV164=studyServicesV151;
window.StudyOSStudyServicesV165=studyServicesV151;
window.StudyOSStudyServicesV166=studyServicesV166;
window.StudyOSStudyServicesV167=studyServicesV167;
})();
