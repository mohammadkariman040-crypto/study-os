
(() => {
const STORE='pasokhBargDigitalV2';
let answerPipDocument=null;
window.__syncAnswerPipTheme=()=>{if(!answerPipDocument)return;const dark=document.documentElement.classList.contains('dark');answerPipDocument.documentElement.classList.toggle('dark',dark);answerPipDocument.documentElement.style.colorScheme=dark?'dark':'light';};
const $=id=>(answerPipDocument?.getElementById(id))||document.getElementById(id);
const fa=n=>String(n).replace(/\d/g,d=>'0123456789'[+d]);
const DEFAULT_SUBJECTS=[{id:'bio',name:'زیست‌شناسی'},{id:'chem',name:'شیمی'},{id:'physics',name:'فیزیک'},{id:'math',name:'ریاضی'},{id:'earth',name:'زمین‌شناسی'},{id:'other',name:'سایر / عمومی'}];
let db=normalizeDB(loadDB()), activeId=null, filter='all', timerHandle=null, remaining=0, running=false, autoStart=false, timerExamId=null, negativeMarking=true, editingExamId=null, timerAudioContext=null, activeSubtestId=null, editingSubtestId=null, shuffleEnabled=false, shuffleOrder=[], historyVisible=false;
let currentQuestionNumberV58=null;
let currentKeyQuestionNumberV70=null;
let liveCorrectMode=false;
try{liveCorrectMode=localStorage.getItem("pasokhBargLiveCorrectMode")==="true"}catch(e){}
function loadDB(){let raw=null;try{raw=localStorage.getItem(STORE);const parsed=raw?JSON.parse(raw):{books:[]};if(parsed&&Array.isArray(parsed.books))return parsed;if(raw)try{localStorage.setItem(STORE+'_invalid_backup',raw)}catch(_){}return {books:[],dailyTestLog:[]}}catch(e){if(raw)try{localStorage.setItem(STORE+'_corrupt_backup',raw)}catch(_){}return {books:[],dailyTestLog:[]}}}
function normalizeDB(data){
 if(!data||!Array.isArray(data.books))data={books:[]};
 if(!Array.isArray(data.subjects))data.subjects=DEFAULT_SUBJECTS.map(x=>({...x}));
 if(!Array.isArray(data.dailyTestLog))data.dailyTestLog=[];
 const dayRows=new Map();
 for(const source of data.dailyTestLog){if(!source||!source.date)continue;const date=String(source.date),prev=dayRows.get(date)||{date,keys:[],manualKeys:[],autoAnswerKeys:[],excludedKeys:[],studySnapshots:{}};const merge=(a,b)=>[...new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].map(String))],legacyManualKeys=!Array.isArray(source.manualKeys)&&!Array.isArray(source.autoAnswerKeys)?source.keys:[];dayRows.set(date,{...prev,...source,date,keys:merge(prev.keys,source.keys),manualKeys:merge(merge(prev.manualKeys,source.manualKeys),legacyManualKeys),autoAnswerKeys:merge(prev.autoAnswerKeys,source.autoAnswerKeys),excludedKeys:merge(prev.excludedKeys,source.excludedKeys),studySnapshots:{...(prev.studySnapshots||{}),...(source.studySnapshots||{})}})}
 data.dailyTestLog=[...dayRows.values()];
 for(const b of data.books){
  if(!Array.isArray(b.chapters))b.chapters=[];
  if(!b.subject){const subjects=b.chapters.flatMap(c=>(c.exams||[]).map(e=>e.subject)).filter(Boolean);b.subject=subjects[0]||(/زیست|biology/i.test(b.name)?'bio':/شیمی|chem/i.test(b.name)?'chem':/فیزیک|physics/i.test(b.name)?'physics':/ریاضی|math/i.test(b.name)?'math':/زمین/i.test(b.name)?'earth':'other');}
  for(const c of b.chapters)if(!Array.isArray(c.exams))c.exams=[];
 }
 return data;
}
function persist(){try{localStorage.setItem(STORE,JSON.stringify(db));return true}catch(e){console.warn('ذخیره‌سازی مرورگر در دسترس نیست:',e);showCategoryMessage('اطلاعات فعلاً در همین صفحه ثبت شد، اما مرورگر اجازهٔ ذخیرهٔ دائمی نمی‌دهد. از خروجی پشتیبان استفاده کن.',true);return false}}

function localDateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function dailyTestRow(date=localDateKey()){db.dailyTestLog=Array.isArray(db.dailyTestLog)?db.dailyTestLog:[];let row=db.dailyTestLog.find(x=>x.date===date);if(!row){row={date,keys:[],manualKeys:[],excludedKeys:[]};db.dailyTestLog.push(row);}if(!Array.isArray(row.keys))row.keys=[];if(!Array.isArray(row.manualKeys))row.manualKeys=[];if(!Array.isArray(row.excludedKeys))row.excludedKeys=[];return row;}
function dailyTestKeys(date=localDateKey()){return dailyTestRow(date).keys;}
function captureDailyTestSnapshots(date=localDateKey(),onlyExamId=null){
 const row=(db.dailyTestLog||[]).find(x=>x.date===date);if(!row)return;
 row.studySnapshots=row.studySnapshots&&typeof row.studySnapshots==='object'?row.studySnapshots:{};
 for(const key of row.keys||[]){const [examId,questionNo]=String(key).split(':');if(onlyExamId&&examId!==onlyExamId)continue;
  const found=activeExamById(examId);if(!found)continue;const q=(found.exam.questions||[]).find(x=>x.n===Number(questionNo));if(!q)continue;
  let status='unknown';if((found.exam.resultsApplied||(liveCorrectMode&&row.keys.includes(key)))&&q.key!=null){status=q.answer==null?'blank':q.answer===q.key?'correct':'wrong';}else if(q.answer!=null)status='answered';
  const subjectId=found.book.subject||found.exam.subject||'other';
  row.studySnapshots[key]={subjectId,subjectName:subjectName(subjectId),examName:found.exam.name||'آزمون',question:Number(questionNo),status,updatedAt:new Date().toISOString()};
 }
}
function isDailyTestMarked(examId,questionNum,date=localDateKey()){const row=(db.dailyTestLog||[]).find(x=>x.date===date);return !!row?.keys?.includes(String(examId)+':'+String(questionNum));}
function dailyTestAutoMarksV146(row){
 const auto=new Set(),answerKeys=Array.isArray(row.autoAnswerKeys)?row.autoAnswerKeys:[],manualKeys=Array.isArray(row.manualKeys)?row.manualKeys:[],excluded=new Set(Array.isArray(row.excludedKeys)?row.excludedKeys.map(String):[]);
 const examIds=new Set([...answerKeys,...manualKeys].map(key=>String(key).split(':')[0]));
 for(const examId of examIds){
  const prefix=String(examId)+':';
  const baseMarks=new Set([...answerKeys,...manualKeys].map(String).filter(key=>key.startsWith(prefix)&&!excluded.has(key)).map(key=>Number(key.slice(prefix.length))).filter(Number.isFinite));
  for(const key of answerKeys){const value=String(key);if(value.startsWith(prefix)&&!excluded.has(value))auto.add(value);}
  if(!baseMarks.size)continue;
  const sorted=[...baseMarks].sort((a,b)=>a-b),min=sorted[0],max=sorted[sorted.length-1];
  for(let question=min;question<=max;question++){
   const key=prefix+question;if(baseMarks.has(question)||excluded.has(key))continue;
   const left=[question-1,question-2].some(value=>baseMarks.has(value));
   const right=[question+1,question+2].some(value=>baseMarks.has(value));
   if(left&&right)auto.add(key);
  }
  // The same inferred-mark set drives both the visual state and manual overrides.
  for(let i=0;i<sorted.length-1;i++){
   const a=sorted[i],b=sorted[i+1];
   if(b-a===4)for(let question=a+1;question<b;question++){const key=prefix+question;if(!excluded.has(key))auto.add(key);}
  }
 }
 return auto;
}
function syncDailyTestAutoMarks(date=localDateKey()){
 const row=dailyTestRow(date),auto=dailyTestAutoMarksV146(row),excluded=new Set(row.excludedKeys||[]);
 const next=[...new Set([...auto,...row.manualKeys].map(String).filter(key=>!excluded.has(key)))],nextSet=new Set(next);
 let changed=next.length!==row.keys.length||next.some(key=>!row.keys.includes(key));
 if(changed)row.keys=next;
 row.studySnapshots=row.studySnapshots&&typeof row.studySnapshots==='object'?row.studySnapshots:{};
 for(const key of Object.keys(row.studySnapshots))if(!nextSet.has(key)){delete row.studySnapshots[key];changed=true;}
 if(changed)persist();
 return auto;
}
function clearExamAutoMarks(examId,date=localDateKey()){
 const row=(db.dailyTestLog||[]).find(x=>x.date===date);if(!row)return false;
 const prefix=String(examId)+':',before=Array.isArray(row.autoAnswerKeys)?row.autoAnswerKeys:[];
 const removed=new Set(before.filter(key=>String(key).startsWith(prefix)).map(String));
 row.autoAnswerKeys=before.filter(key=>!String(key).startsWith(prefix));
 row.excludedKeys=(Array.isArray(row.excludedKeys)?row.excludedKeys:[]).filter(key=>!removed.has(String(key)));
 const changed=removed.size>0;
 if(changed)syncDailyTestAutoMarks(date);
 return changed;
}
function pruneStudySpaceReviewMetadataV146(examIds=[],questionKeys=[]){
 const api=window.StudyOSV93,study=api?.data;if(!study)return false;
 const prefixes=[...(examIds instanceof Set?examIds:Array.from(examIds||[]))].map(id=>String(id)+':'),exact=new Set(Array.from(questionKeys||[]).map(String));
 const shouldRemove=key=>exact.has(String(key))||prefixes.some(prefix=>String(key).startsWith(prefix));
 let changed=false;
 for(const field of ['reviewSchedule','reviewed']){
  const records=study[field];if(!records||typeof records!=='object')continue;
  for(const key of Object.keys(records))if(shouldRemove(key)){delete records[key];changed=true;}
 }
 if(changed){
  try{api.save?.();if(document.body.classList.contains('study-os-active-v63'))api.render?.();}
  catch(error){console.warn('Study OS review metadata cleanup failed:',error);}
 }
 return changed;
}
function removeExamDailyTestData(examIds){
 const ids=new Set((examIds instanceof Set?[...examIds]:Array.from(examIds||[])).map(String));
 if(!ids.size)return false;
 const belongs=key=>{const value=String(key||'');for(const id of ids)if(value.startsWith(id+':'))return true;return false;};
 let changed=false;
 for(const row of db.dailyTestLog||[]){
  for(const field of ['keys','manualKeys','autoAnswerKeys','excludedKeys']){
   if(!Array.isArray(row[field]))continue;
   const next=row[field].filter(key=>!belongs(key));
   if(next.length!==row[field].length){row[field]=next;changed=true;}
  }
  if(row.studySnapshots&&typeof row.studySnapshots==='object'){
   for(const key of Object.keys(row.studySnapshots))if(belongs(key)){delete row.studySnapshots[key];changed=true;}
  }
 }
 return pruneStudySpaceReviewMetadataV146(ids)||changed;
}
function removeExamQuestionDailyTestDataV146(examId,questionNumbers){
 const id=String(examId),numbers=new Set(Array.from(questionNumbers||[]).map(Number).filter(Number.isFinite));
 if(!numbers.size)return false;
 const prefix=id+':',belongs=key=>{const value=String(key||'');return value.startsWith(prefix)&&numbers.has(Number(value.slice(prefix.length)));};
 const removedKeys=[...numbers].map(number=>prefix+number);
 let changed=false;
 for(const row of db.dailyTestLog||[]){
  for(const field of ['keys','manualKeys','autoAnswerKeys','excludedKeys']){
   if(!Array.isArray(row[field]))continue;
   const next=row[field].filter(key=>!belongs(key));
   if(next.length!==row[field].length){row[field]=next;changed=true;}
  }
  if(row.studySnapshots&&typeof row.studySnapshots==='object'){
   for(const key of Object.keys(row.studySnapshots))if(belongs(key)){delete row.studySnapshots[key];changed=true;}
  }
 }
 return pruneStudySpaceReviewMetadataV146([],removedKeys)||changed;
}
function toggleDailyTest(examId,questionNum){
 syncDailyTestAutoMarks();
 const row=dailyTestRow(),key=String(examId)+':'+String(questionNum),auto=dailyTestAutoMarksV146(row),marked=row.keys.includes(key);
 if(marked){
  row.manualKeys=row.manualKeys.filter(value=>value!==key);
  if(auto.has(key)&&!row.excludedKeys.includes(key))row.excludedKeys.push(key);
 }else{
  row.excludedKeys=row.excludedKeys.filter(value=>value!==key);
  if(!auto.has(key)&&!row.manualKeys.includes(key))row.manualKeys.push(key);
 }
 syncDailyTestAutoMarks();captureDailyTestSnapshots();persist();renderDailyTests();renderExam();renderKey();renderStats();
}
function renderDailyTests(){syncDailyTestAutoMarks();const countEl=$('dailyTestCount'),historyEl=$('dailyTestHistory'),recordEl=$('dailyTestRecord');if(!countEl||!historyEl)return;db.dailyTestLog=Array.isArray(db.dailyTestLog)?db.dailyTestLog:[];const today=localDateKey(),studyData=(()=>{try{return JSON.parse(localStorage.getItem('pasokhBargStudyOS_v2')||'{}')}catch{return {}}})(),external=Array.isArray(studyData.externalTests)?studyData.externalTests:[],extByDate={};external.forEach(x=>{if(x&&/^\d{4}-\d{2}-\d{2}$/.test(String(x.date||'')))extByDate[x.date]=(extByDate[x.date]||0)+Math.max(0,Number(x.total)||0)});const baseByDate=Object.fromEntries(db.dailyTestLog.map(x=>[x.date,Array.isArray(x.keys)?x.keys.length:0]));const todayCount=(baseByDate[today]||0)+(extByDate[today]||0);countEl.textContent=fa(todayCount);const dates=[...new Set([...Object.keys(baseByDate),...Object.keys(extByDate)])];const maxCount=Math.max(0,...dates.map(d=>(baseByDate[d]||0)+(extByDate[d]||0)));if(recordEl)recordEl.textContent=fa(maxCount);const rows=dates.map(date=>({date,count:(baseByDate[date]||0)+(extByDate[date]||0)})).filter(x=>x.count).sort((a,b)=>b.date.localeCompare(a.date));historyEl.innerHTML=rows.map(x=>`<div class="daily-test-history-row"><span>${new Date(x.date+'T12:00:00').toLocaleDateString('en-US-u-ca-persian-nu-latn')}</span><strong>${fa(x.count)} تست</strong></div>`).join('')||'<div class="muted" style="padding:6px 0">هنوز رکوردی نیست</div>'; }
let v93DailyCountRefreshGuard=false;
document.addEventListener('study-os-external-tests-updated',()=>{if(v93DailyCountRefreshGuard)return;v93DailyCountRefreshGuard=true;try{renderDailyTests()}catch(e){console.warn('daily test counter refresh',e)}finally{v93DailyCountRefreshGuard=false}});
function uid(){return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function selectedBook(){return db.books.find(b=>b.id===$('bookSelect').value)}
function selectedChapter(){const b=selectedBook();return b?.chapters.find(c=>c.id===$('chapterSelect').value)}
function activeExam(){for(const b of db.books)for(const c of b.chapters){const e=c.exams.find(x=>x.id===activeId);if(e)return {book:b,chapter:c,exam:e}}return null}
function timePerQuestion(seconds){return Math.max(1,Number(seconds)||60)}
function subjectName(s){return db.subjects.find(x=>x.id===s)?.name||({bio:'زیست‌شناسی',earth:'زمین‌شناسی',chem:'شیمی',physics:'فیزیک',math:'ریاضی'})[s]||s}
function stopTimer(){if(timerHandle)clearInterval(timerHandle);timerHandle=null;running=false}
function renderSelectors(preserve=true){
 const oldB=preserve?$('bookSelect').value:'', oldC=preserve?$('chapterSelect').value:'', subject=preserve?$('subjectFilter').value:'';
 $('subjectFilter').innerHTML='<option value="">انتخاب درس…</option>'+db.subjects.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
 if(subject&&db.subjects.some(x=>x.id===subject))$('subjectFilter').value=subject;else $('subjectFilter').value='';
 const currentSubject=$('subjectFilter').value;
 const books=currentSubject?db.books.filter(b=>(b.subject||'other')===currentSubject):[];
 $('bookSelect').innerHTML='<option value="">'+(currentSubject?'انتخاب منبع…':'ابتدا درس را انتخاب کن')+'</option>'+(books.length?books.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join(''):'');
 if(oldB&&books.some(b=>b.id===oldB))$('bookSelect').value=oldB;else $('bookSelect').value='';
 const b=selectedBook();$('chapterSelect').innerHTML='<option value="">'+(b?'انتخاب فصل…':'ابتدا منبع را انتخاب کن')+'</option>'+(b&&b.chapters.length?b.chapters.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''):'');
 if(b&&oldC&&b.chapters.some(c=>c.id===oldC))$('chapterSelect').value=oldC;else $('chapterSelect').value='';
 renderExamList();
}
function renderExamList(){
 const c=selectedChapter(), el=$('examList');
 if(!c||!c.exams.length){el.innerHTML='<div class="muted">هنوز آزمونی در این فصل نیست.</div>';return}
 el.innerHTML=c.exams.map(e=>`<div class="tree-item ${e.id===activeId?'active':''}" draggable="true" data-drag-exam="${e.id}"><span class="drag-handle" title="برای تغییر ترتیب بکش" aria-label="دستگیره جابه‌جایی">⠿</span><button class="secondary exam-open-v63" data-open="${e.id}" type="button"><span class="exam-open-name-v63">${esc(e.name)}</span><span class="badge exam-count-v63">${fa(e.end-e.start+1)} سؤال</span></button><button class="secondary" type="button" data-edit-exam="${e.id}" title="ویرایش آزمون">ویرایش</button><button class="delete-category" type="button" data-delete-exam="${e.id}" title="حذف آزمون">حذف</button></div>`).join('');
 let draggedExamId=null;
 el.querySelectorAll('[data-drag-exam]').forEach(item=>{
  item.addEventListener('dragstart',ev=>{draggedExamId=item.dataset.dragExam;item.classList.add('dragging');ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',draggedExamId)});
  item.addEventListener('dragover',ev=>{if(!draggedExamId||draggedExamId===item.dataset.dragExam)return;ev.preventDefault();ev.dataTransfer.dropEffect='move';item.classList.add('drag-over')});
  item.addEventListener('dragleave',()=>item.classList.remove('drag-over'));
  item.addEventListener('drop',ev=>{ev.preventDefault();item.classList.remove('drag-over');const fromId=draggedExamId||ev.dataTransfer.getData('text/plain'),toId=item.dataset.dragExam;if(!fromId||fromId===toId)return;const from=c.exams.findIndex(x=>x.id===fromId),to=c.exams.findIndex(x=>x.id===toId);if(from<0||to<0)return;const [moved]=c.exams.splice(from,1);c.exams.splice(to,0,moved);persist();renderExamList()});
  item.addEventListener('dragend',()=>{draggedExamId=null;el.querySelectorAll('.dragging,.drag-over').forEach(x=>x.classList.remove('dragging','drag-over'))});
 });
 el.querySelectorAll('[data-open]').forEach(btn=>btn.onclick=()=>openExam(btn.dataset.open));
 el.querySelectorAll('[data-delete-exam]').forEach(btn=>btn.onclick=()=>deleteExamById(btn.dataset.deleteExam));
 el.querySelectorAll('[data-edit-exam]').forEach(btn=>btn.onclick=()=>startEditExam(btn.dataset.editExam));
}
function openExam(id){renderDailyTests();
 stopTimer();activeId=id;currentQuestionNumberV58=null;currentKeyQuestionNumberV70=null;filter='all';shuffleEnabled=false;shuffleOrder=[];$('shuffleQuestions').textContent='🔀 ترتیب تصادفی: خاموش';const found=activeExamById(id);if(!found)return;
 const e=found.exam;activeSubtestId=null;editingSubtestId=null;remaining=e.remaining==null?e.duration:e.remaining;timerExamId=id;
 $('subjectFilter').value=found.book.subject||e.subject||'';renderSelectors();$('bookSelect').value=found.book.id;$('bookSelect').dispatchEvent(new Event('change'));$('chapterSelect').value=found.chapter.id;
 $('welcome').classList.add('hidden');$('examArea').classList.remove('hidden');
 $('activeExamTitle').textContent=e.name;
 $('activeExamMeta').textContent=`${found.book.name} ← ${found.chapter.name} • ${subjectName(e.subject)} • سؤال ${e.start} تا ${e.end}`;
 $('examNotes').value=e.notes||'';historyVisible=false;$('historyPanel').classList.add('hidden');$('fullExamMode').classList.add('hidden');$('subtestManager').classList.add('hidden');renderSubtests();
 renderSelectors();renderExam();renderKey();renderStats();renderTimer();
 if(autoStart)startTimer();
}
function activeExamById(id){for(const b of db.books)for(const c of b.chapters){const exam=c.exams.find(e=>e.id===id);if(exam)return {book:b,chapter:c,exam}}return null}
function scopedQuestions(e){if(!activeSubtestId)return e.questions;const st=(e.subtests||[]).find(x=>x.id===activeSubtestId);return st?e.questions.filter(q=>st.questionNums.includes(q.n)):e.questions;}
function scopedDuration(e){return scopedQuestions(e).length*timePerQuestion(e.perQuestion||60);}
function parseQuestionRanges(raw,e){const nums=new Set(),ascii=String(raw||'').replace(/[۰-۹]/g,d=>'0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]).replace(/[٠-٩]/g,d=>'0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]);for(const part of ascii.split(/[،,\s]+/).filter(Boolean)){const m=part.match(/^(\d+)(?:[-–](\d+))?$/);if(!m)return null;let a=+m[1],b=m[2]?+m[2]:a;if(a>b)[a,b]=[b,a];if(a<e.start||b>e.end)return null;for(let n=a;n<=b;n++)nums.add(n)}return [...nums].sort((a,b)=>a-b);}
function renderSubtests(){const e=activeExam()?.exam, list=$('subtestList');if(!e||!list)return;const groups=e.subtests||[];list.innerHTML=groups.length?groups.map(st=>`<div class="tree-item"><button class="secondary" data-run-subtest="${st.id}" style="flex:1;text-align:right">${esc(st.name)} <span class="badge">${fa(st.questionNums.length)} سؤال</span></button><button class="secondary" data-edit-subtest="${st.id}" type="button">ویرایش</button><button class="delete-category" data-delete-subtest="${st.id}" type="button">حذف</button></div>`).join(''):'<div class="muted"></div>';list.querySelectorAll('[data-run-subtest]').forEach(b=>b.onclick=()=>startSubtest(b.dataset.runSubtest));list.querySelectorAll('[data-edit-subtest]').forEach(b=>b.onclick=()=>editSubtest(b.dataset.editSubtest));list.querySelectorAll('[data-delete-subtest]').forEach(b=>b.onclick=()=>deleteSubtest(b.dataset.deleteSubtest));}
function startSubtest(id){const e=activeExam()?.exam;if(!e)return;const st=(e.subtests||[]).find(x=>x.id===id);if(!st)return;stopTimer();activeSubtestId=id;currentQuestionNumberV58=null;currentKeyQuestionNumberV70=null;filter='all';remaining=e.subtestRemaining?.[id]??scopedDuration(e);$('fullExamMode').classList.remove('hidden');$('activeExamTitle').textContent=e.name+' — '+st.name;renderExam();renderKey();renderStats();renderTimer();}
function fullExamMode(){const e=activeExam()?.exam;if(!e)return;stopTimer();activeSubtestId=null;currentQuestionNumberV58=null;currentKeyQuestionNumberV70=null;filter='all';remaining=e.remaining==null?e.duration:e.remaining;$('fullExamMode').classList.add('hidden');$('activeExamTitle').textContent=e.name;renderExam();renderKey();renderStats();renderTimer();}
function editSubtest(id){const e=activeExam()?.exam,st=(e?.subtests||[]).find(x=>x.id===id);if(!st)return;editingSubtestId=id;$('subtestName').value=st.name;$('subtestQuestions').value=st.questionNums.join(', ');$('saveSubtest').textContent='ذخیره تغییرات';$('cancelSubtestEdit').classList.remove('hidden');}
function cancelSubtestEdit(){editingSubtestId=null;$('subtestName').value='';$('subtestQuestions').value='';$('saveSubtest').textContent='افزودن بخش';$('cancelSubtestEdit').classList.add('hidden');}
function saveSubtest(){const e=activeExam()?.exam;if(!e)return;const name=$('subtestName').value.trim(),nums=parseQuestionRanges($('subtestQuestions').value,e);if(!name)return alert('نام بخش را وارد کن.');if(!nums?.length)return alert('شماره سؤال‌ها معتبر نیست؛ از شماره‌های همین آزمون و قالب ۱-۱۰، ۱۵ استفاده کن.');e.subtests=e.subtests||[];const duplicate=e.subtests.find(x=>x.name.trim().toLowerCase()===name.toLowerCase()&&x.id!==editingSubtestId);if(duplicate)return alert('بخشی با این نام از قبل وجود دارد.');if(editingSubtestId){const st=e.subtests.find(x=>x.id===editingSubtestId);if(st){st.name=name;st.questionNums=nums;}}else e.subtests.push({id:uid(),name,questionNums:nums});persist();cancelSubtestEdit();renderSubtests();}
function deleteSubtest(id){const e=activeExam()?.exam,st=(e?.subtests||[]).find(x=>x.id===id);if(!st||!confirm('بخش «'+st.name+'» حذف شود؟ پاسخ‌های آزمون اصلی حفظ می‌شوند.'))return;e.subtests=e.subtests.filter(x=>x.id!==id);if(activeSubtestId===id)fullExamMode();persist();renderSubtests();}
function renderStats(){
 const x=activeExam();if(!x)return;const e=x.exam, qs=scopedQuestions(e), answers=qs.filter(q=>q.answer!=null).length, blank=qs.length-answers;
 $('answeredStat').textContent=fa(answers);$('blankStat').textContent=fa(blank);
 const progressPercent=qs.length?Math.round(answers/qs.length*100):0,progress=$('examProgress');
 if(progress){progress.setAttribute('aria-valuenow',String(progressPercent));const fill=$('examProgressFill'),label=$('examProgressLabel');if(fill)fill.style.width=progressPercent+'%';if(label)label.textContent=answers===0?'برای شروع، یک سؤال کافی است.':answers===qs.length?'همهٔ سؤال‌ها پاسخ داده شدند؛ حالا می‌توانی نتیجه را بررسی کنی.':`${fa(answers)} از ${fa(qs.length)} سؤال را پیش بردی.`;}
 const keyed=qs.filter(q=>q.key!=null);
 if(keyed.length){const correct=qs.filter(q=>q.key!=null&&q.answer===q.key).length;const wrong=qs.filter(q=>q.key!=null&&q.answer!=null&&q.answer!==q.key).length;
 // Percentage is standard +3/-1 scaled by 4, out of all keyed questions.
 const pct=((correct-(negativeMarking?wrong/3:0))/qs.length*100);
 $('correctStat').textContent=fa(correct);$('percentStat').textContent=(Math.round(pct*10)/10).toLocaleString('en-US')+'٪';
 }else{$('correctStat').textContent='—';$('percentStat').textContent='—'}
}
 function renderHistory(){const e=activeExam()?.exam;if(!e)return;const el=$('historyContent');if(!el)return;const hist=e.history||[];el.innerHTML=hist.length?hist.map((h,i)=>`<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)"><div style="min-width:0;flex:1"><strong>${esc(h.scope||'جلسه')}</strong> • ${new Date(h.date).toLocaleString('en-US-u-ca-persian-nu-latn')}<br>درست: ${fa(h.correct)} | غلط: ${fa(h.wrong)} | نزده: ${fa(h.blank)} | درصد: ${fa(h.percent)}٪</div><button type="button" class="secondary historyDelete" data-history-index="${i}" style="flex-shrink:0">🗑 حذف</button></div>`).join(''):'تاریخچه خالی است.';}
function updateCurrentQuestionV58(n,focus=false,doc=document){
 const box=(doc&&doc.getElementById?doc.getElementById('questions'):null)||$('questions');if(!box)return;
 const cards=[...box.querySelectorAll('[data-q-card]')];
 if(!cards.length){currentQuestionNumberV58=null;return;}
 let active=cards.find(c=>Number(c.dataset.qCard)===Number(n));
 if(!active)active=cards[0];
 currentQuestionNumberV58=Number(active.dataset.qCard);
 // The keyboard-current outline is meaningful on a computer, not on touch-only layouts.
 const showKeyboardMarker=document.documentElement.dataset.sosDevice==='desktop';
 cards.forEach(c=>{const on=showKeyboardMarker&&c===active;c.classList.toggle('kbd-current-v58',on);if(on)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current')});
 if(focus){try{active.focus({preventScroll:true});active.scrollIntoView({behavior:showKeyboardMarker?'smooth':'auto',block:'nearest',inline:'nearest'})}catch(e){active.focus()}}
}
function moveCurrentQuestionV58(step,focus=true,doc=document){
 const box=(doc&&doc.getElementById?doc.getElementById('questions'):null)||$('questions');if(!box)return;
 const cards=[...box.querySelectorAll('[data-q-card]')];if(!cards.length)return;
 let idx=cards.findIndex(c=>Number(c.dataset.qCard)===Number(currentQuestionNumberV58));if(idx<0)idx=0;
 const next=Math.max(0,Math.min(cards.length-1,idx+step));updateCurrentQuestionV58(Number(cards[next].dataset.qCard),focus,doc);
}
function updateCurrentKeyQuestionV70(n,focus=false,doc=document){
 const grid=(doc&&doc.getElementById?doc.getElementById('answerKey'):null)||$('answerKey');if(!grid)return;
 const cards=[...grid.querySelectorAll('[data-key-card]')];if(!cards.length){currentKeyQuestionNumberV70=null;return;}
 let active=cards.find(card=>Number(card.dataset.keyCard)===Number(n));if(!active)active=cards[0];
 currentKeyQuestionNumberV70=Number(active.dataset.keyCard);
 const showKeyboardMarker=document.documentElement.dataset.sosDevice==='desktop';
 cards.forEach(card=>{const on=showKeyboardMarker&&card===active;card.classList.toggle('key-current-v70',on);if(on)card.setAttribute('aria-current','true');else card.removeAttribute('aria-current')});
 if(focus){const q=getQ(currentKeyQuestionNumberV70);const chosen=q?.key||1;const btn=active.querySelector(`[data-key-a="${chosen}"]`)||active.querySelector('[data-key-a]');try{btn?.focus({preventScroll:true});active.scrollIntoView({behavior:showKeyboardMarker?'smooth':'auto',block:'nearest',inline:'nearest'});}catch(e){btn?.focus();}}
}
function moveCurrentKeyQuestionV70(step,focus=true,doc=document){
 const grid=(doc&&doc.getElementById?doc.getElementById('answerKey'):null)||$('answerKey');if(!grid)return;
 const cards=[...grid.querySelectorAll('[data-key-card]')];if(!cards.length)return;
 let idx=cards.findIndex(card=>Number(card.dataset.keyCard)===Number(currentKeyQuestionNumberV70));if(idx<0)idx=0;
 const next=Math.max(0,Math.min(cards.length-1,idx+step));updateCurrentKeyQuestionV70(Number(cards[next].dataset.keyCard),focus,doc);
}
function handleAnswerKeyShortcutsV70(ev,eventDoc,target){
 const grid=target?.closest?.('#answerKey');if(!grid)return false;
 if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.repeat)return true;
 const rawKey=String(ev.key||'').toLowerCase(),code=String(ev.code||'');
 const digitMap={'1':'1','2':'2','3':'3','4':'4','۱':'1','۲':'2','۳':'3','۴':'4','١':'1','٢':'2','٣':'3','٤':'4'};
 let option=digitMap[rawKey]||'';if(!option){const match=code.match(/^(?:Digit|Numpad)([1-4])$/);if(match)option=match[1];}
 const cards=[...grid.querySelectorAll('[data-key-card]')];if(!cards.length)return true;
 const focusedCard=target.closest('[data-key-card]');
 if(focusedCard)currentKeyQuestionNumberV70=Number(focusedCard.dataset.keyCard);
 if(!cards.some(card=>Number(card.dataset.keyCard)===Number(currentKeyQuestionNumberV70)))updateCurrentKeyQuestionV70(Number(cards[0].dataset.keyCard),false,eventDoc);
 const n=Number(currentKeyQuestionNumberV70),q=getQ(n);if(!q)return true;
 if(rawKey==='delete'||code==='Delete'||rawKey==='backspace'||code==='Backspace'){
  ev.preventDefault();
  if(q.key!=null){q.key=null;persist();refreshKeyCardV93(n,eventDoc);refreshQuestionCardV93(n,eventDoc);if(filter==='wrong')renderExam();renderStats();captureDailyTestSnapshots();updateCurrentKeyQuestionV70(n,true,eventDoc);}
  return true;
 }
 if(option){
  ev.preventDefault();const idx=cards.findIndex(card=>Number(card.dataset.keyCard)===n);const next=idx>=0&&cards[idx+1]?Number(cards[idx+1].dataset.keyCard):n;
  q.key=q.key===Number(option)?null:Number(option);persist();refreshKeyCardV93(n,eventDoc);
  if(activeExam()?.exam&&(activeExam().exam.resultsApplied||liveCorrectMode)){refreshQuestionCardV93(n,eventDoc);if(filter==='wrong')renderExam();renderStats();captureDailyTestSnapshots();}
  const after=[...grid.querySelectorAll('[data-key-card]')];const targetN=after.some(card=>Number(card.dataset.keyCard)===next)?next:n;
  updateCurrentKeyQuestionV70(targetN,true,eventDoc);return true;
 }
 const isImportant=rawKey==='i'||code==='KeyI',isReview=rawKey==='o'||code==='KeyO';
 if(isImportant||isReview){ev.preventDefault();toggleQuestionFlagV74(n,isImportant?'important':'marked','key',eventDoc);return true;}
 const isSpace=rawKey===' '||code==='Space',isLeft=rawKey==='arrowleft'||code==='ArrowLeft',isRight=rawKey==='arrowright'||code==='ArrowRight',isUp=rawKey==='arrowup'||code==='ArrowUp',isDown=rawKey==='arrowdown'||code==='ArrowDown';
 if(isSpace||isLeft||isRight||isUp||isDown){
  ev.preventDefault();let offset=1;if(isRight)offset=-1;
  if(isUp||isDown){const cols=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);offset=isDown?cols:-cols;}
  moveCurrentKeyQuestionV70(offset,true,eventDoc);return true;
 }
 return true;
}
function handleTestShortcutsV58(ev){
 // Keyboard navigation is reserved for the desktop profile. Touch layouts use direct, visible controls.
 if(document.documentElement.dataset.sosDevice!=='desktop')return;
 const eventDoc=(ev.currentTarget&&ev.currentTarget.nodeType===9)?ev.currentTarget:document;
 const x=activeExam();
 if(!x||$('examArea')?.classList.contains('hidden')||$('studyOS')?.style.display==='block')return;
 if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.repeat)return;
 const target=ev.target;
 if(handleAnswerKeyShortcutsV70(ev,eventDoc,target))return;
 if(target?.closest?.('input,textarea,select,[contenteditable="true"],[contenteditable=""]'))return;
 const inQuestion=!!target?.closest?.('[data-q-card]');
 if(!inQuestion&&target?.closest?.('button,a,summary,[role="button"]'))return;
 const box=(eventDoc.getElementById&&eventDoc.getElementById('questions'))||$('questions');if(!box)return;
 const cards=[...box.querySelectorAll('[data-q-card]')];if(!cards.length)return;
 if(!cards.some(c=>Number(c.dataset.qCard)===Number(currentQuestionNumberV58)))updateCurrentQuestionV58(Number(cards[0].dataset.qCard),false,eventDoc);
 const rawKey=String(ev.key||'').toLowerCase(),code=String(ev.code||'');
 const digitMap={'1':'1','2':'2','3':'3','4':'4','۱':'1','۲':'2','۳':'3','۴':'4','١':'1','٢':'2','٣':'3','٤':'4'};
 let option=digitMap[rawKey]||'';if(!option){const m=code.match(/^(?:Digit|Numpad)([1-4])$/);if(m)option=m[1];}
 const n=Number(currentQuestionNumberV58),q=getQ(n);
 if(rawKey==='delete'||code==='Delete'||rawKey==='backspace'||code==='Backspace'){ev.preventDefault();clearQuestionAnswerV74(n,eventDoc);return;}
 if(option){if(!q)return;ev.preventDefault();const answerButton=box.querySelector(`[data-q="${n}"][data-a="${option}"]`);if(answerButton)answerButton.click();return;}
 const isImportantKey=rawKey==='i'||code==='KeyI',isReviewKey=rawKey==='o'||code==='KeyO';
 if(isImportantKey||isReviewKey){if(!q)return;ev.preventDefault();toggleQuestionFlagV74(n,isImportantKey?'important':'marked','exam',eventDoc);return;}
 const isSpace=rawKey===' '||code==='Space',isLeft=rawKey==='arrowleft'||code==='ArrowLeft',isRight=rawKey==='arrowright'||code==='ArrowRight',isUp=rawKey==='arrowup'||code==='ArrowUp',isDown=rawKey==='arrowdown'||code==='ArrowDown';
 if(isSpace||isLeft||isRight||isUp||isDown){
  ev.preventDefault();let offset=1;if(isRight)offset=-1;
  if(isDown||isUp){const cols=Math.max(1,getComputedStyle(box).gridTemplateColumns.split(' ').filter(Boolean).length);offset=(isDown?cols:-cols);}
  moveCurrentQuestionV58(offset,true,eventDoc);
 }
}

function syncLiveCorrectButton(){
 const btn=$("toggleLiveCorrect");if(!btn)return;
 btn.setAttribute("aria-pressed",String(liveCorrectMode));
 btn.classList.toggle("good",liveCorrectMode);
 btn.textContent="صحیح لحظه‌ای: "+(liveCorrectMode?"روشن":"خاموش");
}
function setLiveCorrectMode(on){
 liveCorrectMode=!!on;
 try{localStorage.setItem("pasokhBargLiveCorrectMode",String(liveCorrectMode))}catch(e){}
 syncLiveCorrectButton();
 captureDailyTestSnapshots(localDateKey(),activeExam()?.exam?.id||null);
 renderExam();renderKey();renderStats();
}
function questionVisualStateV74(q,e){
 const dailyMarked=isDailyTestMarked(e.id,q.n);
 const hasAttempt=q.answer!=null;
 const hasKey=q.key!=null;
 // Saved-key mode reveals every available answer. Live mode reveals answers only
 // for daily-ticked questions, including questions that have not been answered.
 const revealCorrect=hasKey&&(e.resultsApplied===true||(liveCorrectMode&&dailyMarked));
 const isWrong=!!(revealCorrect&&hasAttempt&&q.answer!==q.key);
 return {
  dailyMarked,hasAttempt,unanswered:!hasAttempt,
  revealCorrect,isWrong,
  answeredUngraded:hasAttempt&&!revealCorrect,
  correctState:revealCorrect&&hasAttempt&&!isWrong
 };
}
function questionMatchesFilterV93(q,exam,mode=filter){if(!q||!exam)return false;if(mode==='wrong')return q.key!=null&&q.answer!=null&&q.answer!==q.key;if(mode==='blank')return q.answer==null;if(mode==='important')return !!q.important;return true;}
function refreshQuestionCardV93(questionNumber,doc=document){
 const exam=activeExam()?.exam,q=exam?.questions?.find(item=>Number(item.n)===Number(questionNumber));
 const box=(doc&&doc.getElementById?doc.getElementById('questions'):null)||$('questions');
 const card=box?.querySelector(`[data-q-card="${Number(questionNumber)}"]`);
 if(!q||!exam||!card)return false;
 const visual=questionVisualStateV74(q,exam);
 card.classList.toggle('important',!!q.important);
 card.classList.toggle('wrong',!!visual.isWrong);
 card.classList.toggle('unanswered',!!visual.unanswered);
 card.classList.toggle('answered-ungraded',!!visual.answeredUngraded);
 card.classList.toggle('answer-correct-state',!!visual.correctState);
 card.classList.toggle('marked-for-review',!!q.marked);
 card.querySelectorAll('[data-a]').forEach(opt=>{
  const option=Number(opt.dataset.a);
  opt.classList.toggle('selected',q.answer===option);
  opt.classList.toggle('answer-correct',!!visual.revealCorrect&&q.key===option);
  opt.classList.toggle('answer-wrong',!!visual.revealCorrect&&visual.isWrong&&q.answer===option);
 });
 const mark=card.querySelector(`[data-daily-mark="${Number(questionNumber)}"]`);
 if(mark){mark.classList.toggle('active',!!visual.dailyMarked);mark.textContent=visual.dailyMarked?'✓':'○';mark.setAttribute('aria-pressed',String(!!visual.dailyMarked));const label=visual.dailyMarked?'لغو ثبت تست روزانه':'ثبت تست روزانه';mark.setAttribute('aria-label',label);mark.title=label;}
 return true;
}
function refreshKeyCardV93(questionNumber,doc=document){
 const exam=activeExam()?.exam,q=exam?.questions?.find(item=>Number(item.n)===Number(questionNumber));
 const grid=(doc&&doc.getElementById?doc.getElementById('answerKey'):null)||$('answerKey');
 const card=grid?.querySelector(`[data-key-card="${Number(questionNumber)}"]`);
 if(!q||!exam||!card)return false;
 const visual=questionVisualStateV74(q,exam);
 card.classList.toggle('important',!!q.important);
 card.classList.toggle('wrong',!!visual.isWrong);
 card.classList.toggle('unanswered',!!visual.unanswered);
 card.classList.toggle('answered-ungraded',!!visual.answeredUngraded);
 card.classList.toggle('answer-correct-state',!!visual.correctState);
 card.classList.toggle('marked-for-review',!!q.marked);
 card.querySelectorAll('[data-key-a]').forEach(opt=>opt.classList.toggle('selected',q.key===Number(opt.dataset.keyA)));
 return true;
}
function toggleQuestionFlagV74(questionNumber,flag,source='exam',doc=document){
 const q=getQ(Number(questionNumber));if(!q)return;
 q[flag]=!q[flag];
 persist();
 // The current question and its key tile are refreshed in place; only a filter whose membership changed needs a full list rebuild.
 if(flag==='important'&&filter==='important')renderExam();
 else refreshQuestionCardV93(Number(questionNumber),doc);
 refreshKeyCardV93(Number(questionNumber),doc);
 renderStats();
 const desktopFocus=document.documentElement.dataset.sosDevice==='desktop';
 if(source==='key')updateCurrentKeyQuestionV70(Number(questionNumber),desktopFocus,doc);
 else updateCurrentQuestionV58(Number(questionNumber),desktopFocus,doc);
}
function clearQuestionAnswerV74(questionNumber,doc=document){
 const x=activeExam();if(!x)return false;
 const q=(x.exam.questions||[]).find(item=>Number(item.n)===Number(questionNumber));
 const desktopFocus=document.documentElement.dataset.sosDevice==='desktop';
 if(!q||q.answer==null){updateCurrentQuestionV58(Number(questionNumber),desktopFocus,doc);return false;}
 q.answer=null;
 const row=dailyTestRow(),key=`${x.exam.id}:${q.n}`;
 row.autoAnswerKeys=Array.isArray(row.autoAnswerKeys)?row.autoAnswerKeys:[];
 row.autoAnswerKeys=row.autoAnswerKeys.filter(k=>k!==key);
 row.excludedKeys=Array.isArray(row.excludedKeys)?row.excludedKeys.filter(k=>k!==key):[];
 syncDailyTestAutoMarks();captureDailyTestSnapshots();persist();
 const liveCard=doc.querySelector(`[data-q-card="${Number(questionNumber)}"]`),liveExam=activeExam()?.exam;
 if(liveCard&&liveExam){const visual=questionVisualStateV74(q,liveExam);liveCard.classList.toggle('wrong',!!visual.isWrong);liveCard.classList.toggle('unanswered',!!visual.unanswered);liveCard.classList.toggle('answered-ungraded',!!visual.answeredUngraded);liveCard.classList.toggle('answer-correct-state',!!visual.correctState);liveCard.querySelectorAll('[data-a]').forEach(opt=>{const n=Number(opt.dataset.a);opt.classList.toggle('selected',q.answer===n);opt.classList.toggle('answer-correct',!!visual.revealCorrect&&q.key===n);opt.classList.toggle('answer-wrong',!!visual.revealCorrect&&visual.isWrong&&q.answer===n);});}
 refreshKeyCardV93(Number(questionNumber),doc);if(filter==='wrong')renderExam();renderStats();renderDailyTests();
 updateCurrentQuestionV58(Number(questionNumber),desktopFocus,doc);
 return true;
}
function renderExam(){
 const x=activeExam();if(!x)return;const e=x.exam, box=$('questions');
 let list=scopedQuestions(e).filter(q=>filter==='all'||(filter==='wrong'&&q.key!=null&&q.answer!=null&&q.answer!==q.key)||(filter==='blank'&&q.answer==null)||(filter==='important'&&q.important));
 if(shuffleEnabled){const rank=new Map(shuffleOrder.map((n,i)=>[n,i]));list=[...list].sort((a,b)=>(rank.get(a.n)??999999)-(rank.get(b.n)??999999));}
 if(!list.length){box.innerHTML='<div class="empty">در این نما سؤالی برای نمایش وجود ندارد.</div>';return;}
 box.innerHTML=list.map(q=>{
  const state=questionVisualStateV74(q,e);
  return `<article class="question ${q.important?'important':''} ${state.isWrong?'wrong':''} ${state.unanswered?'unanswered':''} ${state.answeredUngraded?'answered-ungraded':''} ${state.correctState?'answer-correct-state':''} ${q.marked?'marked-for-review':''}" data-q-card="${q.n}" tabindex="0">
   <div class="q-head"><span class="q-number">${fa(q.n)}</span><button type="button" class="daily-test-mark ${state.dailyMarked?'active':''}" data-daily-mark="${q.n}" aria-pressed="${state.dailyMarked?'true':'false'}" title="${state.dailyMarked?'لغو ثبت تست روزانه':'ثبت تست روزانه'}" aria-label="${state.dailyMarked?'لغو ثبت تست روزانه':'ثبت تست روزانه'}">${state.dailyMarked?'✓':'○'}</button></div>
   <div class="options">${[1,2,3,4].map(n=>{
    const correctClass=state.revealCorrect&&q.key===n?'answer-correct':'';
    const wrongClass=state.revealCorrect&&state.isWrong&&q.answer===n?'answer-wrong':'';
    return `<button class="opt ${q.answer===n?'selected':''} ${correctClass} ${wrongClass}" data-q="${q.n}" data-a="${n}" aria-label="سؤال ${q.n} گزینه ${n}">${n}</button>`;
   }).join('')}</div>
  </article>`;
 }).join('');
 box.querySelectorAll('[data-q-card]').forEach(card=>{
  const activate=()=>updateCurrentQuestionV58(+card.dataset.qCard,false);
  card.addEventListener('focusin',activate);card.addEventListener('pointerdown',activate);
 });
 updateCurrentQuestionV58(currentQuestionNumberV58,false);
 if(document.documentElement.dataset.sosDevice==='desktop')box.setAttribute('aria-keyshortcuts','1 2 3 4 Space ArrowLeft ArrowRight ArrowUp ArrowDown Delete Backspace I O');else box.removeAttribute('aria-keyshortcuts');
 box.removeAttribute('title');
 box.querySelectorAll('[data-a]').forEach(btn=>btn.onclick=()=>{
  const questionNumber=+btn.dataset.q;
  const beforeCards=[...box.querySelectorAll('[data-q-card]')];
  const beforeIndex=beforeCards.findIndex(card=>Number(card.dataset.qCard)===questionNumber);
  const nextNumber=beforeIndex>=0&&beforeCards[beforeIndex+1]?Number(beforeCards[beforeIndex+1].dataset.qCard):null;
  currentQuestionNumberV58=questionNumber;
  const q=getQ(questionNumber);if(!q)return;
  const wasVisibleInFilter=questionMatchesFilterV93(q,activeExam()?.exam,filter);
  q.answer=q.answer===+btn.dataset.a?null:+btn.dataset.a;
  const row=dailyTestRow(),key=`${activeExam().exam.id}:${q.n}`;
  row.autoAnswerKeys=Array.isArray(row.autoAnswerKeys)?row.autoAnswerKeys:[];
  if(q.answer!=null&&!row.autoAnswerKeys.includes(key))row.autoAnswerKeys.push(key);
  else if(q.answer==null)row.autoAnswerKeys=row.autoAnswerKeys.filter(k=>k!==key);
  row.excludedKeys=Array.isArray(row.excludedKeys)?row.excludedKeys.filter(k=>k!==key):[];
  syncDailyTestAutoMarks();captureDailyTestSnapshots();persist();
  const liveCard=box.querySelector(`[data-q-card="${questionNumber}"]`),liveExam=activeExam()?.exam;
  if(liveCard&&liveExam){const visual=questionVisualStateV74(q,liveExam);liveCard.classList.toggle('wrong',!!visual.isWrong);liveCard.classList.toggle('unanswered',!!visual.unanswered);liveCard.classList.toggle('answered-ungraded',!!visual.answeredUngraded);liveCard.classList.toggle('answer-correct-state',!!visual.correctState);liveCard.querySelectorAll('[data-a]').forEach(opt=>{const n=Number(opt.dataset.a);opt.classList.toggle('selected',q.answer===n);opt.classList.toggle('answer-correct',!!visual.revealCorrect&&q.key===n);opt.classList.toggle('answer-wrong',!!visual.revealCorrect&&visual.isWrong&&q.answer===n);});}
  refreshKeyCardV93(questionNumber);renderStats();renderDailyTests();
  // Only this question's visual state and its matching key tile are refreshed in place.
  const remainsVisibleInFilter=questionMatchesFilterV93(q,activeExam()?.exam,filter);
  if(wasVisibleInFilter!==remainsVisibleInFilter)renderExam();
  if(!window.__suppressAnswerAutoAdvanceV66){
   const afterCards=[...$('questions').querySelectorAll('[data-q-card]')];
   let target=nextNumber!=null&&afterCards.some(card=>Number(card.dataset.qCard)===nextNumber)?nextNumber:null;
   if(target==null&&afterCards.length){
    const sameStillVisible=afterCards.some(card=>Number(card.dataset.qCard)===questionNumber);
    target=sameStillVisible?questionNumber:Number(afterCards[Math.min(Math.max(beforeIndex,0),afterCards.length-1)].dataset.qCard);
   }
   if(target!=null)updateCurrentQuestionV58(target,document.documentElement.dataset.sosDevice==='desktop');
  }
  if(autoStart&&!running&&remaining>0)startTimer();
 });
 box.querySelectorAll('[data-daily-mark]').forEach(btn=>btn.onclick=()=>toggleDailyTest(activeExam().exam.id,+btn.dataset.dailyMark));
 box.querySelectorAll('.q-number').forEach(num=>num.addEventListener('click',ev=>{
  ev.stopPropagation();const card=num.closest('[data-q-card]');if(!card)return;
  currentQuestionNumberV58=+card.dataset.qCard;toggleQuestionFlagV74(currentQuestionNumberV58,'marked','exam');
 }));
 box.querySelectorAll('[data-q-card]').forEach(card=>card.addEventListener('dblclick',ev=>{
  if(ev.target.closest('button, input, select, textarea, summary, a'))return;
  currentQuestionNumberV58=+card.dataset.qCard;toggleQuestionFlagV74(currentQuestionNumberV58,'important','exam');
 }));
 box.querySelectorAll('[data-clear]').forEach(btn=>btn.onclick=()=>clearQuestionAnswerV74(+btn.dataset.clear));
}

function getQ(n){return activeExam().exam.questions.find(q=>q.n===n)}
function renderKey(){
 const e=activeExam()?.exam;if(!e)return;
 const grid=$('answerKey');
 grid.innerHTML=scopedQuestions(e).map(q=>{
  const state=questionVisualStateV74(q,e);
  return `<article class="question answer-key-question-v70 ${q.important?'important':''} ${state.isWrong?'wrong':''} ${state.unanswered?'unanswered':''} ${state.answeredUngraded?'answered-ungraded':''} ${state.correctState?'answer-correct-state':''} ${q.marked?'marked-for-review':''}" data-key-card="${q.n}" tabindex="0"><div class="q-head"><span class="q-number">${fa(q.n)}</span></div><div class="options">${[1,2,3,4].map(n=>`<button type="button" class="opt key-opt ${q.key===n?'selected':''}" data-key-q="${q.n}" data-key-a="${n}" aria-label="ثبت کلید سؤال ${q.n} گزینه ${n}">${n}</button>`).join('')}</div></article>`;
 }).join('');
 if(document.documentElement.dataset.sosDevice==='desktop')grid.setAttribute('aria-keyshortcuts','1 2 3 4 Space ArrowLeft ArrowRight ArrowUp ArrowDown Delete Backspace I O');else grid.removeAttribute('aria-keyshortcuts');
 grid.querySelectorAll('[data-key-card]').forEach(card=>{
  const activate=()=>updateCurrentKeyQuestionV70(Number(card.dataset.keyCard),false);
  card.addEventListener('focusin',activate);card.addEventListener('pointerdown',activate);
 });
 grid.querySelectorAll('.q-number').forEach(num=>num.addEventListener('click',ev=>{
  ev.stopPropagation();const card=num.closest('[data-key-card]');if(!card)return;
  currentKeyQuestionNumberV70=Number(card.dataset.keyCard);
  toggleQuestionFlagV74(currentKeyQuestionNumberV70,'marked','key');
 }));
 grid.querySelectorAll('[data-key-card]').forEach(card=>card.addEventListener('dblclick',ev=>{
  if(ev.target.closest('button, input, select, textarea, summary, a'))return;
  currentKeyQuestionNumberV70=Number(card.dataset.keyCard);
  toggleQuestionFlagV74(currentKeyQuestionNumberV70,'important','key');
 }));
 grid.querySelectorAll('[data-key-q]').forEach(btn=>btn.onclick=()=>{
  const n=Number(btn.dataset.keyQ),q=getQ(n);if(!q)return;
  currentKeyQuestionNumberV70=n;const wasVisibleInFilter=questionMatchesFilterV93(q,e,filter);q.key=q.key===Number(btn.dataset.keyA)?null:Number(btn.dataset.keyA);
  persist();refreshKeyCardV93(n);
  if(e.resultsApplied||liveCorrectMode){refreshQuestionCardV93(n);if(wasVisibleInFilter!==questionMatchesFilterV93(q,e,filter))renderExam();renderStats();captureDailyTestSnapshots(localDateKey(),e.id);}
  updateCurrentKeyQuestionV70(n,document.documentElement.dataset.sosDevice==='desktop');
 });
 if(currentKeyQuestionNumberV70==null||!scopedQuestions(e).some(q=>q.n===Number(currentKeyQuestionNumberV70)))currentKeyQuestionNumberV70=scopedQuestions(e)[0]?.n??null;
 if(currentKeyQuestionNumberV70!=null)updateCurrentKeyQuestionV70(currentKeyQuestionNumberV70,false);
}

function renderTimer(){const e=activeExam()?.exam;if(!e)return;remaining=Math.max(0,remaining);$('timerDisplay').textContent=fmt(remaining);const ft=$('fullscreenTimerDisplay');if(ft)ft.textContent=fmt(remaining);const total=activeSubtestId?scopedDuration(e):e.duration;$('timerMode').textContent=`زمان پیشنهادی: ${fmt(total)} • ${running?'در حال اجرا':remaining===0?'پایان‌یافته':'متوقف'}`}
function fmt(sec){sec=Math.max(0,Math.floor(sec||0));return fa(Math.floor(sec/60)).padStart(2,'0')+':'+fa(sec%60).padStart(2,'0')}
function playTimerEndChime(){
 try{
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
  const ctx=timerAudioContext||(timerAudioContext=new AudioCtx());if(ctx.state==='suspended')ctx.resume();
  const prefs=window.StudyOSMediaV93?.prefs?.()||{};
  const volume=Math.max(.025,Math.min(.13,Number(prefs.alertVolume)||.085));
  const mode=prefs.alertTone||'bright';
  const notes=mode==='soft'?[[523.25,0,.38],[659.25,.30,.42],[783.99,.64,.55]]:mode==='playful'?[[659.25,0,.18],[783.99,.19,.18],[987.77,.38,.30],[783.99,.75,.20],[987.77,.96,.34]]:[[587.33,0,.25],[739.99,.20,.25],[880,.40,.32],[739.99,.72,.24],[987.77,.96,.34]];
  const now=ctx.currentTime;
  notes.forEach(([freq,delay,duration])=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=mode==='playful'?'triangle':'sine';osc.frequency.value=freq;
   gain.gain.setValueAtTime(.0001,now+delay);gain.gain.exponentialRampToValueAtTime(volume,now+delay+.035);gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(now+delay);osc.stop(now+delay+duration+.02);
  });
  window.StudyOSMediaV93?.duck?.(notes.reduce((m,n)=>Math.max(m,n[1]+n[2]),0)*1000+500);
 }catch(err){console.warn('پخش صدای پایان آزمون ممکن نشد:',err)}
}
function startTimer(){const x=activeExam();if(!x||running||remaining<=0)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!timerAudioContext)timerAudioContext=new AC();if(timerAudioContext?.state==='suspended')timerAudioContext.resume()}catch(e){}running=true;timerExamId=x.exam.id;renderTimer();timerHandle=setInterval(()=>{if(!activeExam()||activeExam().exam.id!==timerExamId){stopTimer();return}remaining--;const e=activeExam().exam;if(activeSubtestId)e.subtestRemaining={...(e.subtestRemaining||{}),[activeSubtestId]:remaining};else e.remaining=remaining;persist();renderTimer();if(remaining<=0){stopTimer();renderTimer();playTimerEndChime();alert('زمان آزمون به پایان رسید.');}},1000)}
function resetTimer(){stopTimer();const e=activeExam()?.exam;if(!e)return;remaining=activeSubtestId?scopedDuration(e):e.duration;if(activeSubtestId)e.subtestRemaining={...(e.subtestRemaining||{}),[activeSubtestId]:remaining};else e.remaining=remaining;persist();renderTimer()}
function adjustExamTime(delta){const x=activeExam();if(!x)return;const e=x.exam;const nextDuration=Math.max(60,(Number(e.duration)||0)+delta);const actualDelta=nextDuration-(Number(e.duration)||0);e.duration=nextDuration;remaining=Math.max(0,remaining+actualDelta);e.remaining=remaining;persist();renderTimer()}
// Reliable category creation: update the data once, persist, then refresh dependent selectors.
function addNewSubject(pairedInput){
 const input=pairedInput||$('newSubjectName'), name=(input.value||'').trim();
 if(!name){alert('نام درس را وارد کن.');input.focus();return;}
 if(db.subjects.some(x=>String(x.name).trim().toLocaleLowerCase()===name.toLocaleLowerCase())){alert('این درس از قبل وجود دارد.');input.focus();return;}
 const subject={id:'subject_'+uid(),name};
 db.subjects.push(subject);
 persist();
 input.value=''; renderSelectors(); $('subjectFilter').value=subject.id; renderSelectors(); showCategoryMessage('درس «'+name+'» به فهرست اضافه شد.'); input.focus();
}
function addNewBook(pairedInput){
 const input=pairedInput||$('bookName'), name=(input.value||'').trim(), subjectId=$('subjectFilter').value;
 if(!subjectId){alert('اول یک درس انتخاب کن.');return;}
 if(!name){alert('نام منبع را وارد کن.');input.focus();return;}
 if(db.books.some(b=>(b.subject||'other')===subjectId&&String(b.name).trim().toLocaleLowerCase()===name.toLocaleLowerCase())){alert('این منبع برای درس انتخاب‌شده از قبل وجود دارد.');input.focus();return;}
 const book={id:uid(),name,subject:subjectId,chapters:[]}; db.books.push(book);
 persist();
 input.value=''; renderSelectors(); $('bookSelect').value=book.id; renderSelectors(); showCategoryMessage('منبع «'+name+'» به درس انتخاب‌شده اضافه شد.'); input.focus();
}
function addNewChapter(pairedInput){
 const input=pairedInput||$('chapterName'), name=(input.value||'').trim(), book=selectedBook();
 if(!book){alert('اول یک منبع انتخاب کن یا بساز.');return;}
 if(!name){alert('نام فصل را وارد کن.');input.focus();return;}
 if(book.chapters.some(c=>String(c.name).trim().toLocaleLowerCase()===name.toLocaleLowerCase())){alert('این فصل در منبع انتخاب‌شده از قبل وجود دارد.');input.focus();return;}
 const chapter={id:uid(),name,exams:[]}; book.chapters.push(chapter);
 persist();
 input.value=''; renderSelectors(); $('chapterSelect').value=chapter.id; renderExamList(); showCategoryMessage('فصل «'+name+'» به منبع انتخاب‌شده اضافه شد.'); input.focus();
}
function startEditExam(id){
 const found=activeExamById(id);if(!found)return;
 const {book,chapter,exam}=found;
 editingExamId=id;
 // Select the exam's current destination before filling its details.
 $('subjectFilter').value=book.subject||exam.subject||'other';renderSelectors();
 $('bookSelect').value=book.id;renderSelectors();
 $('chapterSelect').value=chapter.id;renderExamList();
 $('examName').value=exam.name||'';$('startNum').value=exam.start;$('endNum').value=exam.end;
 $('perQuestionTime').value=String(exam.perQuestion||60);
 $('createExam').textContent='اعمال تغییرات';$('cancelEditExam').classList.remove('hidden');
 $('categoryStatus').textContent='حالت ویرایش فعال است؛ می‌توانی درس، منبع، فصل و مشخصات آزمون را تغییر بدهی.';
 $('categoryStatus').classList.remove('hidden');$('categoryStatus').style.color='#24549a';
 $('examName').focus();
}
function cancelEditExam(){
 editingExamId=null;$('createExam').textContent='ساخت آزمون';$('cancelEditExam').classList.add('hidden');
 $('examName').value='';$('startNum').value=1;$('endNum').value=20;$('perQuestionTime').value='60';
 showCategoryMessage('ویرایش آزمون لغو شد.');
}
function saveEditedExam(){
 const found=activeExamById(editingExamId);if(!found){cancelEditExam();return;}
 const targetBook=selectedBook(),targetChapter=selectedChapter();
 if(!targetBook||!targetChapter)return alert('برای انتقال آزمون، درس، منبع و فصل مقصد را انتخاب کن.');
 const start=+$('startNum').value,end=+$('endNum').value;
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end-start>499)return alert('بازهٔ شماره سؤال معتبر نیست (حداکثر ۵۰۰ سؤال).');
 const subject=$('subjectFilter').value;if(!db.subjects.some(x=>x.id===subject))return alert('درس مقصد معتبر نیست.');
 const exam=found.exam, oldQuestions=new Map((exam.questions||[]).map(q=>[q.n,q]));
 const per=timePerQuestion($('perQuestionTime').value),duration=(end-start+1)*per;
 const questions=Array.from({length:end-start+1},(_,i)=>{const n=start+i;return oldQuestions.get(n)||{n,answer:null,key:null,important:false,note:''}});
 const keptQuestionNums=new Set(questions.map(q=>Number(q.n)));
 const removedQuestionNums=[...oldQuestions.keys()].filter(n=>!keptQuestionNums.has(Number(n)));
 if(removedQuestionNums.length)removeExamQuestionDailyTestDataV146(exam.id,removedQuestionNums);
 const oldDuration=exam.duration||duration, oldRemaining=exam.remaining==null?oldDuration:exam.remaining;
 exam.name=$('examName').value.trim()||'آزمون جدید';exam.start=start;exam.end=end;exam.subject=subject;
 exam.perQuestion=per;exam.duration=duration;exam.remaining=Math.min(duration,Math.max(0,oldRemaining));exam.questions=questions;
 if(Array.isArray(exam.subtests)){
  exam.subtests=exam.subtests.map(st=>({...st,questionNums:[...new Set((Array.isArray(st.questionNums)?st.questionNums:[]).map(Number).filter(n=>keptQuestionNums.has(n)))]})).filter(st=>st.questionNums.length);
 }
 // Move the exam without changing its ID, so the open exam and all preserved answers remain linked.
 if(found.chapter!==targetChapter){found.chapter.exams=found.chapter.exams.filter(e=>e.id!==exam.id);targetChapter.exams.push(exam);}
 persist();stopTimer();activeId=exam.id;remaining=exam.remaining;editingExamId=null;
 $('createExam').textContent='ساخت آزمون';$('cancelEditExam').classList.add('hidden');
 renderSelectors();openExam(exam.id);showCategoryMessage('تغییرات آزمون ذخیره شد. پاسخ‌ها و یادداشت سؤال‌های باقی‌مانده حفظ شدند.');
 $('examName').value='';
}
function deleteExamById(id){
 const found=activeExamById(id);if(!found)return;
 if(!confirm('آزمون «'+found.exam.name+'» و همهٔ پاسخ‌ها و یادداشت‌هایش حذف شود؟'))return;
 if(activeId===id){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 found.chapter.exams=found.chapter.exams.filter(e=>e.id!==id);removeExamDailyTestData([id]);persist();renderDailyTests();renderSelectors();
}
function deleteSelectedSubject(){
 const id=$('subjectFilter').value, subject=db.subjects.find(x=>x.id===id);if(!subject)return alert('درسی برای حذف انتخاب نشده است.');
 const related=db.books.filter(b=>(b.subject||'other')===id), examCount=related.reduce((n,b)=>n+b.chapters.reduce((m,c)=>m+c.exams.length,0),0);
 const detail=related.length?' این کار '+related.length+' منبع و '+examCount+' آزمون وابسته به آن‌ها را هم حذف می‌کند.':'';
 if(!confirm('درس «'+subject.name+'» حذف شود؟'+detail))return;
 const removedIds=new Set(related.flatMap(b=>b.chapters.flatMap(c=>c.exams.map(e=>e.id))));
 if(removedIds.has(activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 db.subjects=db.subjects.filter(x=>x.id!==id);db.books=db.books.filter(b=>(b.subject||'other')!==id);removeExamDailyTestData(removedIds);
 persist();renderDailyTests();renderSelectors();showCategoryMessage('درس «'+subject.name+'» حذف شد.');
}
function deleteSelectedBook(){
 const book=selectedBook();if(!book)return alert('منبعی برای حذف انتخاب نشده است.');
 const examCount=book.chapters.reduce((n,c)=>n+c.exams.length,0);
 if(!confirm('منبع «'+book.name+'» حذف شود؟ تمام فصل‌ها و '+examCount+' آزمون داخل آن نیز حذف می‌شوند.'))return;
 const removedIds=new Set(book.chapters.flatMap(c=>c.exams.map(e=>e.id)));
 if(removedIds.has(activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 db.books=db.books.filter(b=>b.id!==book.id);removeExamDailyTestData(removedIds);persist();renderDailyTests();renderSelectors();showCategoryMessage('منبع «'+book.name+'» حذف شد.');
}
function deleteSelectedChapter(){
 const book=selectedBook(), chapter=selectedChapter();if(!book||!chapter)return alert('فصلی برای حذف انتخاب نشده است.');
 if(!confirm('فصل «'+chapter.name+'» و تمام '+chapter.exams.length+' آزمون داخل آن حذف شوند؟'))return;
 if(chapter.exams.some(e=>e.id===activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 const removedIds=new Set(chapter.exams.map(e=>e.id));book.chapters=book.chapters.filter(c=>c.id!==chapter.id);removeExamDailyTestData(removedIds);persist();renderDailyTests();renderSelectors();showCategoryMessage('فصل «'+chapter.name+'» حذف شد.');
}
function showCategoryMessage(message, isError=false){
 const status=$('categoryStatus');
 if(status){status.textContent=message;status.classList.remove('hidden');status.style.color=isError?'#b42318':'#18845b';}
}
function runCategoryAction(action){
 try { action(); }
 catch(err) {
  console.error('Category action failed:',err);
  showCategoryMessage('خطا در افزودن: '+(err?.message||String(err)),true);
 }
}
// Restore the same direct onclick wiring used by the earlier working version.
$('addSubject').onclick=()=>runCategoryAction(()=>addNewSubject($('newSubjectName')));
$('addBook').onclick=()=>runCategoryAction(()=>addNewBook($('bookName')));
$('addChapter').onclick=()=>runCategoryAction(()=>addNewChapter($('chapterName')));
$('deleteSubject').onclick=deleteSelectedSubject;$('deleteBook').onclick=deleteSelectedBook;$('deleteChapter').onclick=deleteSelectedChapter;
$('newSubjectName').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();$('addSubject').click()}};
$('bookName').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();$('addBook').click()}};
$('chapterName').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();$('addChapter').click()}};
$('subjectFilter').onchange=()=>{activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');renderSelectors()};
$('bookSelect').onchange=()=>{renderSelectors()};
$('chapterSelect').onchange=()=>renderExamList();
$('createExam').onclick=()=>{
 if(editingExamId){saveEditedExam();return;}
 const b=selectedBook(),c=selectedChapter();if(!b||!c)return alert('اول کتاب و فصل را بساز و انتخاب کن.');
 if(!db.subjects.some(x=>x.id===$('subjectFilter').value))return alert('اول درس آزمون را انتخاب کن.');
 const start=+$('startNum').value,end=+$('endNum').value;if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end-start>499)return alert('بازهٔ شماره سؤال معتبر نیست (حداکثر ۵۰۰ سؤال).');
 const subject=$('subjectFilter').value, per=timePerQuestion($('perQuestionTime').value), duration=(end-start+1)*per;
 const exam={id:uid(),name:$('examName').value.trim()||'آزمون جدید',start,end,subject,perQuestion:per,duration,remaining:duration,notes:'',questions:Array.from({length:end-start+1},(_,i)=>({n:start+i,answer:null,key:null,important:false,note:''}))};
 c.exams.push(exam);persist();openExam(exam.id);$('examName').value='';
};
$('toggleSubtests').onclick=()=>{$('subtestManager').classList.toggle('hidden');renderSubtests();};$('fullExamMode').onclick=fullExamMode;$('saveSubtest').onclick=saveSubtest;$('cancelSubtestEdit').onclick=cancelSubtestEdit;
$('cancelEditExam').onclick=cancelEditExam;
$('timerStart').onclick=startTimer;$('timerPause').onclick=()=>{stopTimer();const e=activeExam()?.exam;if(e){if(activeSubtestId)e.subtestRemaining={...(e.subtestRemaining||{}),[activeSubtestId]:remaining};else e.remaining=remaining;persist()}renderTimer()};$('timerReset').onclick=resetTimer;
$('addMinute').onclick=()=>adjustExamTime(60);$('subtractMinute').onclick=()=>adjustExamTime(-60);
const fullscreenTimerBox=$('fullscreenTimer');let fullscreenTimerClickDelay=null;
function toggleFullscreenTimerRun(){if(running){stopTimer();const e=activeExam()?.exam;if(e){e.remaining=remaining;persist()}renderTimer()}else startTimer()}
fullscreenTimerBox.addEventListener('click',()=>{if(fullscreenTimerClickDelay)clearTimeout(fullscreenTimerClickDelay);fullscreenTimerClickDelay=setTimeout(()=>{fullscreenTimerClickDelay=null;toggleFullscreenTimerRun()},260)});
fullscreenTimerBox.addEventListener('dblclick',ev=>{ev.preventDefault();if(fullscreenTimerClickDelay){clearTimeout(fullscreenTimerClickDelay);fullscreenTimerClickDelay=null}resetTimer()});
fullscreenTimerBox.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();toggleFullscreenTimerRun()}});
const answerFullscreenButton=$('toggleAnswerFullscreen');
function setAnswerFullscreen(on){const ws=$('answerWorkspace');if(!ws||!answerFullscreenButton)return;ws.classList.toggle('answer-fullscreen',on);answerFullscreenButton.setAttribute('aria-pressed',String(on));answerFullscreenButton.textContent='⛶';answerFullscreenButton.setAttribute('aria-label',on?'خروج از تمام‌صفحه':'تمام‌صفحه');answerFullscreenButton.title=on?'خروج از تمام‌صفحه':'تمام‌صفحه';if(on){renderTimer();}}
answerFullscreenButton.onclick=()=>setAnswerFullscreen(!$('answerWorkspace').classList.contains('answer-fullscreen'));
const answerDockButton=$('toggleAnswerDock'),restoreAnswerDock=$('restoreAnswerDock');
let answerPipWindow=null,answerPipPlaceholder=null,answerPipParent=null;
function setAnswerDock(on){
 const ws=$('answerWorkspace');if(!ws)return;
 if(on&&ws.classList.contains('answer-fullscreen'))setAnswerFullscreen(false);
 ws.classList.toggle('answer-mini-dock',on);
 answerDockButton.setAttribute('aria-pressed',String(on));
 answerDockButton.textContent=on?'▣':'▁';
 answerDockButton.title=on?'بازگرداندن اندازهٔ عادی':'کوچک‌کردن پنل';
 answerDockButton.setAttribute('aria-label',on?'بازگرداندن پنل':'کوچک‌کردن پنل');
 restoreAnswerDock.style.display=on?'inline-flex':'none';
}
async function openAnswerPictureInPicture(){
 const ws=$('answerWorkspace');
 if(!ws)return;
 if(!('documentPictureInPicture' in window)){
   setAnswerDock(true);
   alert('پنجرهٔ شناور بین تب‌ها در این مرورگر پشتیبانی نمی‌شود. از آخرین نسخهٔ Chrome یا Edge استفاده کن.');
   return;
 }
 try{
   if(answerPipWindow&&!answerPipWindow.closed){answerPipWindow.focus();return;}
   if(ws.classList.contains('answer-fullscreen'))setAnswerFullscreen(false);
   answerPipParent=ws.parentNode;
   answerPipPlaceholder=document.createComment('answer panel position');
   answerPipParent.insertBefore(answerPipPlaceholder,ws);
   answerPipWindow=await window.documentPictureInPicture.requestWindow({width:360,height:520});
   const pipDoc=answerPipWindow.document;
   pipDoc.documentElement.lang='fa';pipDoc.documentElement.dir='rtl';
   pipDoc.documentElement.className=document.documentElement.className;
   pipDoc.documentElement.style.colorScheme=document.documentElement.classList.contains('dark')?'dark':'light';
   pipDoc.title='پاسخ‌برگ شناور';
   [...document.querySelectorAll('style,link[rel="stylesheet"]')].forEach(node=>pipDoc.head.appendChild(node.cloneNode(true)));
   const pipBase=pipDoc.createElement('style');
   pipBase.textContent=':root{--pip-bg:#eef2f7;--pip-ink:#1d2a3a;--pip-panel:#f7f9fc}:root.dark{--pip-bg:#111827;--pip-ink:#e5edf7;--pip-panel:#111827;color-scheme:dark}:root:not(.dark){color-scheme:light}html,body{margin:0!important;padding:0!important;width:100%;min-width:0!important;background:var(--pip-bg)!important;color:var(--pip-ink)!important;font-family:inherit}body{padding:8px!important;box-sizing:border-box;overflow:auto}#answerWorkspace.answer-pip-window{background:var(--pip-panel)!important;color:var(--pip-ink)!important}';
   pipDoc.head.appendChild(pipBase);
   answerPipDocument=pipDoc;
   pipDoc.addEventListener('keydown',handleTestShortcutsV58);
   window.__syncAnswerPipTheme?.();
   ws.classList.remove('answer-mini-dock');
   ws.classList.add('answer-pip-window');
   pipDoc.body.appendChild(ws);
   answerDockButton.setAttribute('aria-pressed','true');
   answerDockButton.textContent='▣';
   restoreAnswerDock.style.display='inline-flex';
   answerPipWindow.addEventListener('pagehide',()=>{
     answerPipDocument=null;
     ws.classList.remove('answer-pip-window');
     if(answerPipPlaceholder?.parentNode)answerPipPlaceholder.parentNode.replaceChild(ws,answerPipPlaceholder);
     else if(answerPipParent)answerPipParent.appendChild(ws);
     answerPipPlaceholder=null;answerPipWindow=null;answerPipParent=null;
     answerDockButton.setAttribute('aria-pressed','false');
     answerDockButton.textContent='▁';
     restoreAnswerDock.style.display='none';
     renderExam();
   });
 }catch(err){
   answerPipDocument=null;
   if(answerPipPlaceholder?.parentNode){answerPipPlaceholder.remove();answerPipPlaceholder=null;}
   answerPipWindow=null;
   setAnswerDock(true);
   alert('باز کردن پنجرهٔ شناور ممکن نشد؛ پنل در همین صفحه کوچک شد.');
 }
}
answerDockButton.onclick=()=>{
 if(answerPipWindow&&!answerPipWindow.closed){answerPipWindow.focus();return;}
 openAnswerPictureInPicture();
};
restoreAnswerDock.onclick=()=>{
 if(answerPipWindow&&!answerPipWindow.closed){answerPipWindow.close();return;}
 setAnswerDock(false);
};
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('answerWorkspace')?.classList.contains('answer-fullscreen'))setAnswerFullscreen(false)});
 $('themeToggle').onclick=()=>{document.documentElement.classList.toggle('dark');const dark=document.documentElement.classList.contains('dark');$('themeToggle').textContent=dark?'☀️ حالت روشن':'🌙 حالت تاریک';try{localStorage.setItem('pasokhBargTheme',dark?'dark':'light')}catch(e){}};
 try{if(localStorage.getItem('pasokhBargTheme')==='dark'){document.documentElement.classList.add('dark');$('themeToggle').textContent='☀️ حالت روشن'}}catch(e){}
 $('toggleHistory').onclick=()=>{historyVisible=!historyVisible;$('historyPanel').classList.toggle('hidden',!historyVisible);if(historyVisible)renderHistory()};
 $('historyContent').addEventListener('click',ev=>{const btn=ev.target.closest('.historyDelete');if(!btn)return;const e=activeExam()?.exam;if(!e)return;const idx=Number(btn.dataset.historyIndex);if(!Number.isInteger(idx)||idx<0||idx>= (e.history||[]).length)return;if(!confirm('این نتیجهٔ آزمون از تاریخچه حذف شود؟'))return;e.history.splice(idx,1);persist();renderHistory()});
 $('shuffleQuestions').onclick=()=>{shuffleEnabled=!shuffleEnabled;shuffleOrder=scopedQuestions(activeExam()?.exam||{questions:[]}).map(q=>q.n);for(let i=shuffleOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffleOrder[i],shuffleOrder[j]]=[shuffleOrder[j],shuffleOrder[i]]} $('shuffleQuestions').textContent='🔀 ترتیب تصادفی: '+(shuffleEnabled?'روشن':'خاموش');renderExam()};
 document.addEventListener('keydown',handleTestShortcutsV58);
$('toggleAuto').onclick=()=>{autoStart=!autoStart;$('toggleAuto').textContent='شروع خودکار: '+(autoStart?'روشن':'خاموش');if(autoStart&&!running&&remaining>0)startTimer()};
$('showAll').onclick=()=>{filter='all';renderExam()};$('showWrong').onclick=()=>{filter='wrong';renderExam()};$('showBlank').onclick=()=>{filter='blank';renderExam()};$('showImportant').onclick=()=>{filter='important';renderExam()};
$('toggleLiveCorrect').onclick=()=>setLiveCorrectMode(!liveCorrectMode);
syncLiveCorrectButton();
$('saveKey').onclick=()=>{
 const e=activeExam()?.exam;if(!e)return;
 const wasApplied=e.resultsApplied===true;e.resultsApplied=true;
 const qs=scopedQuestions(e);
 const correct=qs.filter(q=>q.key!=null&&q.answer===q.key).length;
 const wrong=qs.filter(q=>q.key!=null&&q.answer!=null&&q.answer!==q.key).length;
 const blank=qs.filter(q=>q.answer==null).length;
 const percent=Math.round(((correct-(negativeMarking?wrong/3:0))/Math.max(1,qs.length))*1000)/10;
 const scopeId=activeSubtestId||'all';
 const scope=activeSubtestId?((e.subtests||[]).find(st=>st.id===activeSubtestId)?.name||'بخش'):'آزمون کامل';
 const today=localDateKey();
 e.history=Array.isArray(e.history)?e.history:[];
 const historyDateKey=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?String(value||'').slice(0,10):localDateKey(d)};
 const sameScope=h=>h.scopeId!=null?String(h.scopeId)===String(scopeId):String(h.scope||'آزمون کامل')===scope;
 const duplicate=e.history.some(h=>historyDateKey(h.date)===today&&sameScope(h)&&Number(h.correct)===correct&&Number(h.wrong)===wrong&&Number(h.percent)===percent);
 if(!duplicate){e.history.unshift({date:new Date().toISOString(),scope,scopeId,total:qs.length,correct,wrong,blank,percent});e.history=e.history.slice(0,20);}
 captureDailyTestSnapshots(today,e.id);persist();renderKey();renderExam();renderStats();renderHistory();
 alert(duplicate?'این نتیجه با همین درصد و تعداد درست و غلط، امروز قبلاً ثبت شده است؛ رکورد تکراری ساخته نشد.':(wasApplied?'نتیجهٔ جدید ثبت شد و تاریخچه به‌روز شد.':'کلید پاسخ ذخیره و نتیجه در تاریخچه ثبت شد.'));
};
$('undoApplyKey').onclick=()=>{const e=activeExam()?.exam;if(!e)return;if(!e.resultsApplied)return alert('نتیجه‌ای برای لغو کردن اعمال نشده است.');e.resultsApplied=false;captureDailyTestSnapshots(localDateKey(),e.id);persist();renderExam();renderKey();renderStats();alert('نمایش نتایج لغو شد؛ پاسخ‌های شما و کلید پاسخ حفظ شدند.')};
$('toggleNegative').onclick=()=>{negativeMarking=!negativeMarking;$('toggleNegative').textContent='نمره منفی: '+(negativeMarking?'روشن':'خاموش');renderStats()};
$('clearKey').onclick=()=>{const e=activeExam()?.exam;if(!e)return;e.questions.forEach(q=>q.key=null);e.resultsApplied=false;captureDailyTestSnapshots(localDateKey(),e.id);persist();renderKey();renderExam();renderStats();renderHistory()};
$('clearAnswers').onclick=()=>{if(!confirm('همهٔ پاسخ‌های این آزمون پاک شوند؟'))return;const e=activeExam()?.exam;if(!e)return;e.questions.forEach(q=>q.answer=null);e.resultsApplied=false;clearExamAutoMarks(e.id);captureDailyTestSnapshots(localDateKey(),e.id);persist();renderDailyTests();renderExam();renderKey();renderStats()};
$('saveNotes').onclick=()=>{const e=activeExam()?.exam;if(e){e.notes=$('examNotes').value;persist();alert('یادداشت ذخیره شد.')}};
$('deleteExam').onclick=()=>{const x=activeExam();if(!x)return;if(!confirm('این آزمون و پاسخ‌های ذخیره‌شده‌اش حذف شود؟'))return;stopTimer();x.chapter.exams=x.chapter.exams.filter(e=>e.id!==activeId);removeExamDailyTestData([activeId]);activeId=null;persist();renderDailyTests();$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');renderSelectors()};
$('exportCsv').onclick=()=>{
 const x=activeExam();if(!x)return;const e=x.exam;
 const rows=[['شماره سؤال','پاسخ شما','کلید','وضعیت','مهم','یادداشت']];
 e.questions.forEach(q=>rows.push([q.n,q.answer??'',q.key??'',q.key==null?'کلید ندارد':q.answer==null?'نزده':q.answer===q.key?'درست':'غلط',q.important?'بله':'خیر',q.note||'']));
 const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
 download(csv,(e.name||'آزمون')+'.csv','text/csv;charset=utf-8');
};
function download(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
$('exportAll').onclick=()=>download(JSON.stringify(db,null,2),'pasokh-barg-backup.json','application/json');
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!parsed||!Array.isArray(parsed.books))throw Error();if(!confirm('پشتیبان فعلی جایگزین همهٔ داده‌های این مرورگر شود؟'))return;db=normalizeDB(parsed);activeId=null;stopTimer();persist();renderSelectors();$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');alert('پشتیبان بازیابی شد.')}catch(e){alert('فایل پشتیبان معتبر نیست.')}finally{ev.target.value=''}};
window.addEventListener('beforeunload',()=>{const e=activeExam()?.exam;if(e){e.remaining=remaining;persist()}});
// V89 live-cloud bridge: merge incoming exam data into the current in-memory DB without leaving the active screen.
let cloudExamRefreshQueuedV89=false;
let cloudExamDataPendingV92=false;
function refreshExamAfterCloudV89(){
 if(cloudExamRefreshQueuedV89)return;
 const active=document.activeElement;
 if(active&&active.matches&&active.matches('input,textarea,select,[contenteditable="true"]')){cloudExamRefreshQueuedV89=true;return;}
 if(cloudExamDataPendingV92){
  try{const raw=localStorage.getItem(STORE);db=normalizeDB(raw?JSON.parse(raw):{books:[],dailyTestLog:[]});cloudExamDataPendingV92=false;}
  catch(err){console.warn('Cloud exam data could not be parsed:',err);return;}
 }
 const isExamVisible=!document.body.classList.contains('study-os-active-v63')&&!$('examArea').classList.contains('hidden')&&getComputedStyle($('examArea')).display!=='none';
 const qScroll=$('questions')?.scrollTop||0,keyScroll=$('answerKey')?.scrollTop||0,wsScroll=$('answerWorkspace')?.scrollTop||0;
 const keepQ=currentQuestionNumberV58,keepK=currentKeyQuestionNumberV70;
 if(isExamVisible&&activeId&&activeExam()){
  renderExam();renderKey();renderStats();renderDailyTests();if(historyVisible)renderHistory();
  currentQuestionNumberV58=keepQ;currentKeyQuestionNumberV70=keepK;
  requestAnimationFrame(()=>{if($('questions'))$('questions').scrollTop=qScroll;if($('answerKey'))$('answerKey').scrollTop=keyScroll;if($('answerWorkspace'))$('answerWorkspace').scrollTop=wsScroll;});
 }else if(!isExamVisible){
  renderSelectors();renderDailyTests();
  if(document.body.classList.contains('study-os-active-v63'))window.dispatchEvent(new CustomEvent('studyos:cloud-exam-updated'));
 }
 cloudExamRefreshQueuedV89=false;
}
window.__refreshExamAfterCloudV89=refreshExamAfterCloudV89;
window.addEventListener('studyos:cloud-data-updated',ev=>{
 const keys=ev.detail?.changedKeys||[];if(!keys.includes(STORE))return;
 cloudExamDataPendingV92=true;
 refreshExamAfterCloudV89();
});
document.addEventListener('focusout',()=>{if(cloudExamRefreshQueuedV89)requestAnimationFrame(()=>{cloudExamRefreshQueuedV89=false;refreshExamAfterCloudV89()})},true);

// v111: the answer-sheet library is an auto-revealing edge drawer, not a persistent column.
const mainLayout=document.querySelector('main');
const sidebarPanel=$('sidebarPanel');
const showSidebar=$('showSidebar');
let sidebarHideTimerV111=0;
function setSidebarHidden(hidden){
 const isHidden=!!hidden;
 mainLayout.classList.toggle('sidebar-hidden',isHidden);
 showSidebar.setAttribute('aria-expanded',String(!isHidden));
 showSidebar.classList.toggle('hidden',!isHidden);
 showSidebar.setAttribute('aria-label',isHidden?'نمایش کتاب‌ها و آزمون‌ها':'کتاب‌ها و آزمون‌ها');
 showSidebar.title=isHidden?'نمایش کتاب‌ها و آزمون‌ها':'کتاب‌ها و آزمون‌ها';
}
function revealSidebarV111(){
 if(sidebarHideTimerV111)clearTimeout(sidebarHideTimerV111);
 setSidebarHidden(false);
}
function scheduleSidebarHideV111(){
 if(!window.matchMedia||!window.matchMedia('(hover:hover) and (pointer:fine)').matches)return;
 if(sidebarHideTimerV111)clearTimeout(sidebarHideTimerV111);
 sidebarHideTimerV111=setTimeout(()=>{
  const focused=sidebarPanel.contains(document.activeElement)||showSidebar.contains(document.activeElement);
  const hovered=sidebarPanel.matches(':hover')||showSidebar.matches(':hover');
  if(!focused&&!hovered)setSidebarHidden(true);
 },700);
}
showSidebar.addEventListener('click',event=>{event.preventDefault();revealSidebarV111();});
showSidebar.addEventListener('pointerenter',revealSidebarV111);
showSidebar.addEventListener('focus',revealSidebarV111);
showSidebar.addEventListener('blur',scheduleSidebarHideV111);
showSidebar.addEventListener('pointerleave',scheduleSidebarHideV111);
sidebarPanel.addEventListener('pointerenter',revealSidebarV111);
sidebarPanel.addEventListener('pointerleave',scheduleSidebarHideV111);
sidebarPanel.addEventListener('focusin',revealSidebarV111);
sidebarPanel.addEventListener('focusout',scheduleSidebarHideV111);
document.addEventListener('pointerdown',event=>{
 const fine=window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches;
 if(fine||mainLayout.classList.contains('sidebar-hidden'))return;
 if(!sidebarPanel.contains(event.target)&&!showSidebar.contains(event.target))setSidebarHidden(true);
},true);
setSidebarHidden(true);

renderDailyTests();renderSelectors(false);
window.addEventListener('pasokh-open-exam',ev=>{
 const payload=ev.detail||{},id=(typeof payload==='object'?(payload.id||''):payload),question=typeof payload==='object'?Number(payload.question):NaN;
 if(!id)return;activeId=id;openExam(id);
 if(Number.isFinite(question)&&question>0)requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const target=Array.from(document.querySelectorAll('#questions [data-q-card]')).find(el=>Number(el.dataset.qCard)===question);
  if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('review-question-focus');setTimeout(()=>target.classList.remove('review-question-focus'),2400);}
 }));
});
})();
