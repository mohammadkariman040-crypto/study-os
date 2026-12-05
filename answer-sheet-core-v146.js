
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
function notifyTestCenterDataChangedV164(source='local'){try{if(typeof window.dispatchEvent==='function'&&typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('studyos:test-center:data-changed',{detail:{source,at:Date.now()}}));}catch(_){}}
function persist(options={}){try{localStorage.setItem(STORE,JSON.stringify(db));if(!options?.silent)notifyTestCenterDataChangedV164('local');return true}catch(e){console.warn('ذخیره‌سازی مرورگر در دسترس نیست:',e);showCategoryMessage('اطلاعات فعلاً در همین صفحه ثبت شد، اما مرورگر اجازهٔ ذخیرهٔ دائمی نمی‌دهد. از خروجی پشتیبان استفاده کن.',true);return false}}

function localDateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function dailyTestRow(date=localDateKey()){db.dailyTestLog=Array.isArray(db.dailyTestLog)?db.dailyTestLog:[];let row=db.dailyTestLog.find(x=>x.date===date);if(!row){row={date,keys:[],manualKeys:[],excludedKeys:[]};db.dailyTestLog.push(row);}if(!Array.isArray(row.keys))row.keys=[];if(!Array.isArray(row.manualKeys))row.manualKeys=[];if(!Array.isArray(row.excludedKeys))row.excludedKeys=[];return row;}
function dailyTestKeys(date=localDateKey()){return dailyTestRow(date).keys;}
function captureDailyTestSnapshots(date=localDateKey(),onlyExamId=null){
 const input={date,liveCorrect:liveCorrectMode};
 if(onlyExamId!=null&&onlyExamId!=='')input.examId=String(onlyExamId);
 const method=onlyExamId!=null&&onlyExamId!==''?'refreshDailySnapshots':'reconcileDailyMarks';
 const result=invokeTestCenterSessionV167(method,input);
 if(!result?.ok&&result?.code!=='test-center-not-loaded')console.warn('به‌روزرسانی وضعیت تست‌های روزانه انجام نشد:',result?.code||'unknown');
 return result;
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
 const result=invokeTestCenterSessionV167('reconcileDailyMarks',{date,liveCorrect:liveCorrectMode});
 if(!result?.ok&&result?.code!=='test-center-not-loaded'&&result?.code!=='no-change')console.warn('بازسازی نشان‌های تست روزانه انجام نشد:',result?.code||'unknown');
 return new Set(result?.value?.autoKeys||[]);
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
 const command=invokeTestCenterSessionV167('toggleDailyMark',{examId:String(examId),questionNumber:Number(questionNum),date:localDateKey(),liveCorrect:liveCorrectMode});
 if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'ثبت تست روزانه انجام نشد.'),true);return;}
 renderDailyTests();renderExam();renderKey();renderStats();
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
function saveSubtest(){const e=activeExam()?.exam;if(!e)return;const name=$('subtestName').value.trim(),nums=parseQuestionRanges($('subtestQuestions').value,e);if(!name)return alert('نام بخش را وارد کن.');if(!nums?.length)return alert('شماره سؤال‌ها معتبر نیست؛ از شماره‌های همین آزمون و قالب ۱-۱۰، ۱۵ استفاده کن.');const input={examId:String(e.id),name,questionNums:nums};if(editingSubtestId)input.subtestId=editingSubtestId;const result=invokeTestCenterSessionV167('setSubtest',input);if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'ذخیرهٔ بخش آزمون انجام نشد.'));cancelSubtestEdit();renderSubtests();}
function deleteSubtest(id){const e=activeExam()?.exam,st=(e?.subtests||[]).find(x=>x.id===id);if(!st||!confirm('بخش «'+st.name+'» حذف شود؟ پاسخ‌های آزمون اصلی حفظ می‌شوند.'))return;const result=invokeTestCenterSessionV167('deleteSubtest',{examId:String(e.id),subtestId:String(id)});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف بخش آزمون انجام نشد.'));if(activeSubtestId===id)fullExamMode();renderSubtests();}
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
  if(q.key!=null){const command=invokeTestCenterSessionV167('setAnswerKey',{examId:String(activeExam().exam.id),questionNumber:n,key:null,date:localDateKey(),liveCorrect:liveCorrectMode});if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'پاک‌کردن کلید انجام نشد.'),true);return true;}refreshKeyCardV93(n,eventDoc);refreshQuestionCardV93(n,eventDoc);if(filter==='wrong')renderExam();renderStats();updateCurrentKeyQuestionV70(n,true,eventDoc);}
  return true;
 }
 if(option){
  ev.preventDefault();const idx=cards.findIndex(card=>Number(card.dataset.keyCard)===n);const next=idx>=0&&cards[idx+1]?Number(cards[idx+1].dataset.keyCard):n;
  const nextKey=q.key===Number(option)?null:Number(option);const command=invokeTestCenterSessionV167('setAnswerKey',{examId:String(activeExam().exam.id),questionNumber:n,key:nextKey,date:localDateKey(),liveCorrect:liveCorrectMode});if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'ثبت کلید انجام نشد.'),true);return true;}refreshKeyCardV93(n,eventDoc);
  if(activeExam()?.exam&&(activeExam().exam.resultsApplied||liveCorrectMode)){refreshQuestionCardV93(n,eventDoc);if(filter==='wrong')renderExam();renderStats();}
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
 const previous=liveCorrectMode;liveCorrectMode=!!on;
 const active=activeExam()?.exam;
 try{localStorage.setItem("pasokhBargLiveCorrectMode",String(liveCorrectMode))}catch(e){}
 syncLiveCorrectButton();
 const saved=active?captureDailyTestSnapshots(localDateKey(),active.id):invokeTestCenterSessionV167('reconcileDailyMarks',{date:localDateKey(),liveCorrect:liveCorrectMode});
 if(!saved?.ok&&saved?.code!=='no-change'){liveCorrectMode=previous;try{localStorage.setItem("pasokhBargLiveCorrectMode",String(previous))}catch(e){}syncLiveCorrectButton();showCategoryMessage(explainTestCenterCommandErrorV165(saved,'به‌روزرسانی وضعیت پاسخ‌ها انجام نشد.'),true);return;}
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
 const current=activeExam();if(!current)return;
 const result=invokeTestCenterSessionV167('setQuestionFlag',{examId:String(current.exam.id),questionNumber:Number(questionNumber),flag,toggle:true});if(!result?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(result,'تغییر وضعیت سؤال انجام نشد.'),true);return;}
 const q=getQ(Number(questionNumber));if(!q)return;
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
 const command=invokeTestCenterSessionV167('clearAnswer',{examId:String(x.exam.id),questionNumber:Number(questionNumber),date:localDateKey(),liveCorrect:liveCorrectMode});
 if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'پاک‌کردن پاسخ انجام نشد.'),true);return false;}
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
   <div class="q-head"><span class="q-number">${fa(q.n)}</span><button type="button" class="question-note-edit ${q.note?'has-note':''}" data-question-note="${q.n}" aria-pressed="${q.note?'true':'false'}" title="${q.note?'ویرایش یادداشت سؤال':'افزودن یادداشت سؤال'}" aria-label="${q.note?'ویرایش یادداشت سؤال':'افزودن یادداشت سؤال'}">✎</button><button type="button" class="daily-test-mark ${state.dailyMarked?'active':''}" data-daily-mark="${q.n}" aria-pressed="${state.dailyMarked?'true':'false'}" title="${state.dailyMarked?'لغو ثبت تست روزانه':'ثبت تست روزانه'}" aria-label="${state.dailyMarked?'لغو ثبت تست روزانه':'ثبت تست روزانه'}">${state.dailyMarked?'✓':'○'}</button></div>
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
  const nextAnswer=q.answer===+btn.dataset.a?null:+btn.dataset.a;
  const command=invokeTestCenterSessionV167('setAnswer',{examId:String(activeExam().exam.id),questionNumber,answer:nextAnswer,date:localDateKey(),liveCorrect:liveCorrectMode});
  if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'ثبت پاسخ انجام نشد.'),true);return;}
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
 box.querySelectorAll('[data-question-note]').forEach(btn=>btn.onclick=()=>editQuestionNoteV167(Number(btn.dataset.questionNote)));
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

function editQuestionNoteV167(questionNumber){
 const active=activeExam(),question=active?.exam?.questions?.find(item=>Number(item.n)===Number(questionNumber));if(!active||!question)return;
 const note=window.prompt('یادداشت این سؤال را بنویس. برای پاک‌کردن، متن را خالی بگذار.',String(question.note||''));if(note===null)return;
 const result=invokeTestCenterSessionV167('setQuestionNote',{examId:String(active.exam.id),questionNumber:Number(questionNumber),note});
 if(!result?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(result,'ذخیرهٔ یادداشت سؤال انجام نشد.'),true);return;}
 const button=$('questions')?.querySelector(`[data-question-note="${Number(questionNumber)}"]`);if(button){const hasNote=String(note).length>0;button.classList.toggle('has-note',hasNote);button.setAttribute('aria-pressed',String(hasNote));button.title=hasNote?'ویرایش یادداشت سؤال':'افزودن یادداشت سؤال';button.setAttribute('aria-label',button.title);}
 showCategoryMessage(String(note).length?'یادداشت سؤال ذخیره شد.':'یادداشت سؤال پاک شد.');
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
  currentKeyQuestionNumberV70=n;const wasVisibleInFilter=questionMatchesFilterV93(q,e,filter);const nextKey=q.key===Number(btn.dataset.keyA)?null:Number(btn.dataset.keyA);
  const command=invokeTestCenterSessionV167('setAnswerKey',{examId:String(e.id),questionNumber:n,key:nextKey,date:localDateKey(),liveCorrect:liveCorrectMode});if(!command?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(command,'ثبت کلید انجام نشد.'),true);return;}refreshKeyCardV93(n);
  if(e.resultsApplied||liveCorrectMode){refreshQuestionCardV93(n);if(wasVisibleInFilter!==questionMatchesFilterV93(q,e,filter))renderExam();renderStats();}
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
function saveTimerRemaining(){const x=activeExam();if(!x)return {ok:false,code:'exam-not-found'};return invokeTestCenterSessionV167('setTimerRemaining',{examId:String(x.exam.id),subtestId:activeSubtestId||null,remaining:Math.max(0,Math.floor(remaining))})}
function startTimer(){const x=activeExam();if(!x||running||remaining<=0)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!timerAudioContext)timerAudioContext=new AC();if(timerAudioContext?.state==='suspended')timerAudioContext.resume()}catch(e){}running=true;timerExamId=x.exam.id;renderTimer();timerHandle=setInterval(()=>{if(!activeExam()||activeExam().exam.id!==timerExamId){stopTimer();return}remaining--;const saved=saveTimerRemaining();if(!saved?.ok){stopTimer();showCategoryMessage(explainTestCenterCommandErrorV165(saved,'ذخیرهٔ زمان آزمون انجام نشد.'),true);return}renderTimer();if(remaining<=0){stopTimer();renderTimer();playTimerEndChime();alert('زمان آزمون به پایان رسید.');}},1000)}
function resetTimer(){stopTimer();const e=activeExam()?.exam;if(!e)return;const previous=remaining;remaining=activeSubtestId?scopedDuration(e):e.duration;const saved=saveTimerRemaining();if(!saved?.ok){remaining=previous;showCategoryMessage(explainTestCenterCommandErrorV165(saved,'بازنشانی زمان انجام نشد.'),true);renderTimer();return}renderTimer()}
function adjustExamTime(delta){const x=activeExam();if(!x)return;const saved=invokeTestCenterSessionV167('adjustTimer',{examId:String(x.exam.id),subtestId:activeSubtestId||null,delta:Number(delta)});if(!saved?.ok){showCategoryMessage(explainTestCenterCommandErrorV165(saved,'تغییر زمان انجام نشد.'),true);return}remaining=Number(saved.value?.remaining??remaining);renderTimer()}
// v165: the interactive Test Center and external modules share the same validated command path.
function testCenterCommandsV166(){return window.StudyOSStudyServicesV166?.testCenter?.commands||null}
function testCenterCommandsV167(){return window.StudyOSStudyServicesV167?.testCenter?.commands||null}
function invokeTestCenterSessionV167(name,input){const commands=testCenterCommandsV167();if(!commands||typeof commands[name]!=='function')return {ok:false,code:'test-center-not-loaded'};try{return commands[name](input)}catch(error){console.warn('Test Center session command failed:',error);return {ok:false,code:'command-failed'}}}
function explainTestCenterCommandErrorV165(result,fallback){
 const messages={'duplicate-name':'این نام از قبل وجود دارد.','subject-not-found':'درس انتخاب‌شده پیدا نشد.','book-not-found':'منبع انتخاب‌شده پیدا نشد.','chapter-not-found':'فصل انتخاب‌شده پیدا نشد.','subject-mismatch':'درس و منبع با هم سازگار نیستند.','storage-failed':'ذخیره‌سازی مرورگر انجام نشد؛ تغییرات قبلی حفظ شدند.','study-storage-failed':'ذخیرهٔ اطلاعات مرور و برنامه‌های وابسته انجام نشد؛ تغییرات مرکز آزمون برگردانده شدند.','rollback-failed':'بازیابی کامل اطلاعات تأیید نشد؛ پیش از ادامه از داده‌ها پشتیبان بگیر.','study-data-unavailable':'اطلاعات مرور در دسترس نیست؛ برای جلوگیری از باقی‌ماندن رکوردهای یتیم، عملیات انجام نشد.','test-center-not-loaded':'مرکز آزمون هنوز بارگذاری نشده است.','id-collision':'شناسهٔ یکتا ساخته نشد؛ دوباره تلاش کن.','invalid-input':'اطلاعات واردشده معتبر نیست.','invalid-name':'نام واردشده معتبر نیست.','exam-not-found':'آزمون پیدا نشد.','subject-not-found':'درس پیدا نشد.','book-not-found':'منبع پیدا نشد.','chapter-not-found':'فصل پیدا نشد.','invalid-range':'بازهٔ سؤال معتبر نیست.','no-change':'تغییری برای ذخیره وجود نداشت.','invalid-date':'تاریخ ثبت معتبر نیست.','invalid-time':'زمان واردشده معتبر نیست.','invalid-answer':'گزینهٔ پاسخ باید بین ۱ تا ۴ باشد.','invalid-key':'گزینهٔ کلید باید بین ۱ تا ۴ باشد.','invalid-flag':'وضعیت سؤال معتبر نیست.','question-not-found':'سؤال پیدا نشد.','subtest-not-found':'بخش آزمون پیدا نشد.','duplicate-name':'این نام از قبل وجود دارد.','empty-scope':'برای ثبت نتیجه، سؤالی در این بخش وجود ندارد.','history-entry-not-found':'رکورد تاریخچه پیدا نشد.','history-entry-changed':'تاریخچه تغییر کرده است؛ دوباره فهرست را بررسی کن.'};
 return messages[result?.code]||fallback||'عملیات انجام نشد.';
}
function addNewSubject(pairedInput){
 const input=pairedInput||$('newSubjectName'),name=(input.value||'').trim();
 if(!name){alert('نام درس را وارد کن.');input.focus();return;}
 const result=testCenterCommandsV166()?.createSubject({name});if(!result?.ok){alert(explainTestCenterCommandErrorV165(result,'افزودن درس انجام نشد.'));input.focus();return;}
 const subject=result.value;input.value='';renderSelectors();$('subjectFilter').value=subject.id;renderSelectors();showCategoryMessage('درس «'+name+'» به فهرست اضافه شد.');input.focus();
}
function addNewBook(pairedInput){
 const input=pairedInput||$('bookName'),name=(input.value||'').trim(),subjectId=$('subjectFilter').value;
 if(!subjectId){alert('اول یک درس انتخاب کن.');return;}if(!name){alert('نام منبع را وارد کن.');input.focus();return;}
 const result=testCenterCommandsV166()?.createBook({name,subjectId});if(!result?.ok){alert(explainTestCenterCommandErrorV165(result,'افزودن منبع انجام نشد.'));input.focus();return;}
 const book=result.value;input.value='';renderSelectors();$('bookSelect').value=book.id;renderSelectors();showCategoryMessage('منبع «'+name+'» به درس انتخاب‌شده اضافه شد.');input.focus();
}
function addNewChapter(pairedInput){
 const input=pairedInput||$('chapterName'),name=(input.value||'').trim(),book=selectedBook();
 if(!book){alert('اول یک منبع انتخاب کن یا بساز.');return;}if(!name){alert('نام فصل را وارد کن.');input.focus();return;}
 const result=testCenterCommandsV166()?.createChapter({name,bookId:book.id});if(!result?.ok){alert(explainTestCenterCommandErrorV165(result,'افزودن فصل انجام نشد.'));input.focus();return;}
 const chapter=result.value;input.value='';renderSelectors();$('chapterSelect').value=chapter.id;renderExamList();showCategoryMessage('فصل «'+name+'» به منبع انتخاب‌شده اضافه شد.');input.focus();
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
 const exam=found.exam,oldQuestionNums=new Set((exam.questions||[]).map(q=>Number(q.n)));
 const newQuestionNums=new Set(Array.from({length:end-start+1},(_,i)=>start+i));
 const removedQuestionNums=[...oldQuestionNums].filter(n=>!newQuestionNums.has(n));
 if(removedQuestionNums.length&&!confirm('با تغییر بازه، '+removedQuestionNums.length+' سؤال خارج از بازه حذف می‌شود. پاسخ‌ها و یادداشت‌های آن سؤال‌ها، نشان‌های تست روزانه و زمان‌بندی مرور مرتبط نیز پاک می‌شوند؛ تاریخچهٔ جلسات آزمون حفظ می‌شود. ادامه می‌دهی؟'))return;
 const result=testCenterCommandsV166()?.updateExam({examId:exam.id,name:$('examName').value.trim()||'آزمون جدید',chapterId:targetChapter.id,subjectId:subject,start,end,perQuestion:timePerQuestion($('perQuestionTime').value)});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'تغییر آزمون انجام نشد.'));
 stopTimer();activeId=exam.id;remaining=result.value.remaining;editingExamId=null;
 $('createExam').textContent='ساخت آزمون';$('cancelEditExam').classList.add('hidden');
 renderSelectors();openExam(exam.id);showCategoryMessage('تغییرات آزمون به‌صورت امن ذخیره شد. پاسخ‌ها و یادداشت‌های سؤال‌های باقی‌مانده حفظ شدند.');$('examName').value='';
}
function deleteExamById(id){
 const found=activeExamById(id);if(!found)return;
 if(!confirm('آزمون «'+found.exam.name+'» و همهٔ پاسخ‌ها و یادداشت‌هایش حذف شود؟ نشان‌های تست روزانه و زمان‌بندی مرور همین آزمون نیز پاک می‌شود.'))return;
 const result=testCenterCommandsV166()?.deleteExam({examId:String(id)});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف آزمون انجام نشد.'));
 if(activeId===id){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 renderDailyTests();renderSelectors();showCategoryMessage('آزمون و پیوندهای مرور و تست روزانهٔ وابسته با موفقیت حذف شدند.');
}
function deleteSelectedSubject(){
 const id=$('subjectFilter').value,subject=db.subjects.find(x=>x.id===id);if(!subject)return alert('درسی برای حذف انتخاب نشده است.');
 const related=db.books.filter(b=>(b.subject||'other')===id),examCount=related.reduce((n,b)=>n+b.chapters.reduce((m,c)=>m+c.exams.length,0),0);
 const detail=related.length?' این کار '+related.length+' منبع و '+examCount+' آزمون وابسته به آن‌ها را هم حذف می‌کند.':'';
 if(!confirm('درس «'+subject.name+'» حذف شود؟'+detail+' سوابق روزانه و زمان‌بندی مرور آزمون‌های وابسته نیز پاک می‌شود.'))return;
 const result=testCenterCommandsV166()?.deleteSubject({subjectId:String(id)});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف درس انجام نشد.'));
 if((result.value?.examIds||[]).includes(activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 renderDailyTests();renderSelectors();showCategoryMessage('درس و موارد وابسته حذف شدند؛ سوابق و مرورهای مرتبط نیز پاک‌سازی شدند.');
}
function deleteSelectedBook(){
 const book=selectedBook();if(!book)return alert('منبعی برای حذف انتخاب نشده است.');
 const examCount=book.chapters.reduce((n,c)=>n+c.exams.length,0);
 if(!confirm('منبع «'+book.name+'» حذف شود؟ تمام فصل‌ها و '+examCount+' آزمون داخل آن نیز حذف می‌شوند. سوابق تست روزانه و مرورهای وابسته نیز پاک‌سازی می‌شوند.'))return;
 const result=testCenterCommandsV166()?.deleteBook({bookId:String(book.id)});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف منبع انجام نشد.'));
 if((result.value?.examIds||[]).includes(activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 renderDailyTests();renderSelectors();showCategoryMessage('منبع، فصل‌ها و آزمون‌های وابسته حذف شدند.');
}
function deleteSelectedChapter(){
 const book=selectedBook(),chapter=selectedChapter();if(!book||!chapter)return alert('فصلی برای حذف انتخاب نشده است.');
 if(!confirm('فصل «'+chapter.name+'» و تمام '+chapter.exams.length+' آزمون داخل آن حذف شوند؟ سوابق روزانه و مرورهای وابسته نیز پاک‌سازی می‌شوند.'))return;
 const result=testCenterCommandsV166()?.deleteChapter({chapterId:String(chapter.id)});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف فصل انجام نشد.'));
 if((result.value?.examIds||[]).includes(activeId)){stopTimer();activeId=null;$('examArea').classList.add('hidden');$('welcome').classList.remove('hidden');}
 renderDailyTests();renderSelectors();showCategoryMessage('فصل و آزمون‌های وابسته حذف شدند.');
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
// v165: validated write commands. The Test Center remains the sole owner of its DB;
// consumers receive narrow commands, never a mutable DB reference.
function createTestCenterCommandAdapterV165(bridge){
 const clone=value=>{if(value==null||typeof value!=='object')return value;try{return structuredClone(value)}catch(_){try{return JSON.parse(JSON.stringify(value))}catch(__){return value}}};
 const result=(ok,code,value)=>ok?{ok:true,code,value:clone(value)}:{ok:false,code};
 const validObject=(input,allowed)=>!!input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(key=>allowed.includes(key));
 const cleanName=(value,max=180)=>{const name=String(value??'').trim();return name&&name.length<=max&&!/[\u0000-\u001f\u007f]/.test(name)?name:''};
 const allExams=db=>(Array.isArray(db.books)?db.books:[]).flatMap(book=>(Array.isArray(book.chapters)?book.chapters:[]).flatMap(chapter=>(Array.isArray(chapter.exams)?chapter.exams:[])));
 function nextId(db,prefix=''){
  const used=new Set([...(db.subjects||[]),...(db.books||[]),...(db.books||[]).flatMap(book=>book.chapters||[]),...allExams(db)].map(item=>String(item?.id??'')));
  const value=String(prefix)+String(bridge.makeId()??'').trim();return value.length>0&&!used.has(value)?value:null;
 }
 function transact(mutator){
  const current=bridge.getDB();if(!current||typeof current!=='object')return result(false,'storage-unavailable');
  const before=clone(current),draft=clone(current);let outcome;
  try{outcome=mutator(draft)}catch(_){return result(false,'command-failed')}
  if(!outcome||outcome.ok===false)return outcome||result(false,'invalid-input');
  if(outcome.changed===false)return result(true,outcome.code||'no-change',outcome.value);
  bridge.replaceDB(draft);
  let saved=false;try{saved=bridge.persist()===true}catch(_){saved=false}
  if(!saved){bridge.replaceDB(current);return result(false,'storage-failed')}
  try{bridge.onCommit?.(outcome.code||'updated')}catch(_){/* persistence has already succeeded */}
  return result(true,outcome.code||'updated',outcome.value);
 }
 function findChapter(db,id){const key=String(id??'');if(!key)return null;for(const book of db.books||[])for(const chapter of book.chapters||[])if(String(chapter.id)===key)return {book,chapter};return null}
 function findExam(db,id){const key=String(id??'');if(!key)return null;for(const book of db.books||[])for(const chapter of book.chapters||[])for(const exam of chapter.exams||[])if(String(exam.id)===key)return {book,chapter,exam};return null}
 return Object.freeze({
  createSubject(input){
   if(!validObject(input,['name']))return result(false,'invalid-input');const name=cleanName(input.name,100);if(!name)return result(false,'invalid-name');
   return transact(db=>{if(!Array.isArray(db.subjects))db.subjects=[];if(db.subjects.some(item=>String(item?.name||'').trim().toLocaleLowerCase()===name.toLocaleLowerCase()))return result(false,'duplicate-name');const id=nextId(db,'subject_');if(!id)return result(false,'id-collision');const item={id,name};db.subjects.push(item);return {ok:true,changed:true,code:'created',value:item}});
  },
  createBook(input){
   if(!validObject(input,['name','subjectId']))return result(false,'invalid-input');const name=cleanName(input.name),subjectId=String(input.subjectId??'');if(!name||!subjectId)return result(false,'invalid-input');
   return transact(db=>{if(!(db.subjects||[]).some(item=>String(item.id)===subjectId))return result(false,'subject-not-found');if(!Array.isArray(db.books))db.books=[];if(db.books.some(book=>String(book.subject||'other')===subjectId&&String(book.name||'').trim().toLocaleLowerCase()===name.toLocaleLowerCase()))return result(false,'duplicate-name');const id=nextId(db);if(!id)return result(false,'id-collision');const item={id,name,subject:subjectId,chapters:[]};db.books.push(item);return {ok:true,changed:true,code:'created',value:item}});
  },
  createChapter(input){
   if(!validObject(input,['name','bookId']))return result(false,'invalid-input');const name=cleanName(input.name),bookId=String(input.bookId??'');if(!name||!bookId)return result(false,'invalid-input');
   return transact(db=>{const book=(db.books||[]).find(item=>String(item.id)===bookId);if(!book)return result(false,'book-not-found');if(!Array.isArray(book.chapters))book.chapters=[];if(book.chapters.some(item=>String(item.name||'').trim().toLocaleLowerCase()===name.toLocaleLowerCase()))return result(false,'duplicate-name');const id=nextId(db);if(!id)return result(false,'id-collision');const item={id,name,exams:[]};book.chapters.push(item);return {ok:true,changed:true,code:'created',value:item}});
  },
  createExam(input){
   if(!validObject(input,['name','chapterId','subjectId','start','end','perQuestion']))return result(false,'invalid-input');
   const name=cleanName(input.name||'آزمون جدید'),chapterId=String(input.chapterId??''),start=Number(input.start),end=Number(input.end),perQuestion=Number(input.perQuestion??60);
   if(!name||!chapterId||!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end-start>499||!Number.isInteger(perQuestion)||perQuestion<1||perQuestion>3600)return result(false,'invalid-input');
   return transact(db=>{const found=findChapter(db,chapterId);if(!found)return result(false,'chapter-not-found');const subjectId=String(input.subjectId??found.book.subject??'other');if(String(found.book.subject||'other')!==subjectId||!(db.subjects||[]).some(item=>String(item.id)===subjectId))return result(false,'subject-mismatch');if(!Array.isArray(found.chapter.exams))found.chapter.exams=[];const id=nextId(db);if(!id)return result(false,'id-collision');const duration=(end-start+1)*perQuestion;const exam={id,name,start,end,subject:subjectId,perQuestion,duration,remaining:duration,notes:'',questions:Array.from({length:end-start+1},(_,index)=>({n:start+index,answer:null,key:null,important:false,note:''}))};found.chapter.exams.push(exam);return {ok:true,changed:true,code:'created',value:exam}});
  },
  renameExam(input){
   if(!validObject(input,['examId','name']))return result(false,'invalid-input');const examId=String(input.examId??''),name=cleanName(input.name);if(!examId||!name)return result(false,'invalid-input');
   return transact(db=>{const found=findExam(db,examId);if(!found)return result(false,'exam-not-found');if(found.exam.name===name)return {ok:true,changed:false,code:'no-change',value:found.exam};found.exam.name=name;return {ok:true,changed:true,code:'updated',value:found.exam}});
  }
 });
}
window.StudyOSTestCenterCommandsV165=createTestCenterCommandAdapterV165({
 getDB:()=>db,replaceDB:value=>{db=normalizeDB(value)},makeId:uid,persist,
 onCommit:()=>{try{renderDailyTests();renderSelectors();if(activeId&&activeExam())renderExamList()}catch(_){}}
});

// v166: destructive operations are coordinated across the Test Center and Study OS review metadata.
// Both drafts are prepared first; the Test Center write is silent until review metadata also commits.
function createTestCenterMutationAdapterV166(bridge){
 const clone=value=>{if(value==null||typeof value!=='object')return value;try{return structuredClone(value)}catch(_){try{return JSON.parse(JSON.stringify(value))}catch(__){return value}}};
 const result=(ok,code,value)=>ok?{ok:true,code,value:clone(value)}:{ok:false,code};
 const validObject=(input,allowed)=>!!input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(key=>allowed.includes(key));
 const cleanName=value=>{const name=String(value??'').trim();return name&&name.length<=180&&!/[\u0000-\u001f\u007f]/.test(name)?name:''};
 function findExam(db,id){const key=String(id??'');if(!key)return null;for(const book of db.books||[])for(const chapter of book.chapters||[])for(const exam of chapter.exams||[])if(String(exam.id)===key)return {book,chapter,exam};return null}
 function findChapter(db,id){const key=String(id??'');if(!key)return null;for(const book of db.books||[])for(const chapter of book.chapters||[])if(String(chapter.id)===key)return {book,chapter};return null}
 function removeLinkedRecords(db,study,examIds,questionMap){
  const ids=new Set(Array.from(examIds||[]).map(String)),qmap=questionMap||new Map();
  const matches=key=>{const text=String(key??'');const cut=text.lastIndexOf(':');if(cut<1)return false;const id=text.slice(0,cut);if(!ids.has(id)&&!qmap.has(id))return false;if(ids.has(id))return true;const number=Number(text.slice(cut+1));return Number.isInteger(number)&&qmap.get(id).has(number)};
  let dailyRemoved=0,reviewRemoved=0;
  for(const row of Array.isArray(db.dailyTestLog)?db.dailyTestLog:[]){
   for(const field of ['keys','manualKeys','autoAnswerKeys','excludedKeys'])if(Array.isArray(row[field])){const before=row[field].length;row[field]=row[field].filter(key=>!matches(key));dailyRemoved+=before-row[field].length;}
   if(row.studySnapshots&&typeof row.studySnapshots==='object')for(const key of Object.keys(row.studySnapshots))if(matches(key)){delete row.studySnapshots[key];dailyRemoved++;}
  }
  for(const field of ['reviewSchedule','reviewed']){const records=study[field]&&typeof study[field]==='object'?study[field]:{};for(const key of Object.keys(records))if(matches(key)){delete records[key];reviewRemoved++;}}
  // Review plans retain their study task and completion state, but lose references to deleted questions.
  for(const [date,plans] of Object.entries(study.plans&&typeof study.plans==='object'?study.plans:{}))if(Array.isArray(plans))for(const plan of plans){
   if(!plan||!Array.isArray(plan.reviewKeys))continue;const before=plan.reviewKeys.length;plan.reviewKeys=plan.reviewKeys.filter(key=>!matches(key));reviewRemoved+=before-plan.reviewKeys.length;
  }
  return {dailyRemoved,reviewRemoved};
 }
 function transact(mutator){
  const current=bridge.getDB?.(),meta=bridge.getReviewMetadata?.();
  if(!current||typeof current!=='object')return result(false,'storage-unavailable');
  if(!meta||typeof meta!=='object'||!meta.reviewSchedule||!meta.reviewed)return result(false,'study-data-unavailable');
  const dbBefore=clone(current),dbDraft=clone(current),metaBefore=clone(meta),metaDraft=clone(meta);let outcome;
  try{outcome=mutator(dbDraft,metaDraft)}catch(error){return result(false,'command-failed')}
  if(!outcome||outcome.ok===false)return outcome||result(false,'invalid-input');
  if(outcome.changed===false){restoreObject(found.exam,examBefore);if(date){if(dayBeforeIndex>=0)db.dailyTestLog[dayBeforeIndex]=dayBefore;else db.dailyTestLog=db.dailyTestLog.filter(item=>String(item?.date||'')!==date)}return result(true,outcome.code||'no-change',outcome.value)}
  let dbSaved=false;
  try{bridge.replaceDB(dbDraft);dbSaved=bridge.persistDB({silent:true})===true}catch(_){dbSaved=false}
  if(!dbSaved){try{bridge.replaceDB(dbBefore)}catch(_){}return result(false,'storage-failed')}
  const metaChanged=JSON.stringify(metaBefore)!==JSON.stringify(metaDraft);
  if(metaChanged){
   let metaSaved=false;try{metaSaved=bridge.replaceReviewMetadata(metaDraft)===true}catch(_){metaSaved=false}
   if(!metaSaved){
    let dbRestored=false;try{bridge.replaceDB(dbBefore);dbRestored=bridge.persistDB({silent:true})===true}catch(_){dbRestored=false}
    return result(false,dbRestored?'study-storage-failed':'rollback-failed');
   }
  }
  try{bridge.onCommit?.(outcome.code||'updated',outcome.value)}catch(_){}
  try{bridge.notify?.('local')}catch(_){}
  return result(true,outcome.code||'updated',outcome.value);
 }
 function collectBookExamIds(book){return (book?.chapters||[]).flatMap(chapter=>(chapter?.exams||[]).map(exam=>String(exam.id)))}
 function removeExam(db,study,examId){const found=findExam(db,examId);if(!found)return null;found.chapter.exams=found.chapter.exams.filter(item=>String(item.id)!==String(examId));const cleaned=removeLinkedRecords(db,study,[examId]);return {examId:String(examId),name:String(found.exam.name||''),...cleaned}}
 function updateExam(input){
  if(!validObject(input,['examId','name','chapterId','subjectId','start','end','perQuestion']))return result(false,'invalid-input');
  const examId=String(input.examId??''),chapterId=String(input.chapterId??''),subjectId=String(input.subjectId??''),name=cleanName(input.name||'آزمون جدید'),start=Number(input.start),end=Number(input.end),perQuestion=Number(input.perQuestion??60);
  if(!examId||!chapterId||!subjectId||!name||!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end-start>499||!Number.isInteger(perQuestion)||perQuestion<1||perQuestion>3600)return result(false,'invalid-range');
  return transact((db,study)=>{
   const found=findExam(db,examId),target=findChapter(db,chapterId);if(!found)return result(false,'exam-not-found');if(!target)return result(false,'chapter-not-found');
   if(String(target.book.subject||'other')!==subjectId||!(db.subjects||[]).some(item=>String(item.id)===subjectId))return result(false,'subject-mismatch');
   const exam=found.exam,oldDuration=Number(exam.duration)||Math.max(1,Number(exam.end)-Number(exam.start)+1)*(Number(exam.perQuestion)||60),oldRemaining=exam.remaining==null?oldDuration:Math.max(0,Number(exam.remaining)||0);
   const subjectRecord=(db.subjects||[]).find(item=>String(item.id)===subjectId),subjectName=String(subjectRecord?.name||'سایر / عمومی');
   const previousQuestions=Array.isArray(exam.questions)?exam.questions:[],oldByNumber=new Map(previousQuestions.map(q=>[Number(q.n),q]));
   const nextNumbers=Array.from({length:end-start+1},(_,i)=>start+i),nextSet=new Set(nextNumbers);
   const removedNumbers=[...new Set([...oldByNumber.keys(),...Array.from({length:Math.max(0,Number(exam.end)-Number(exam.start)+1)},(_,i)=>Number(exam.start)+i)])].filter(n=>Number.isInteger(n)&&!nextSet.has(n));
   const questions=nextNumbers.map(n=>oldByNumber.get(n)||{n,answer:null,key:null,important:false,note:''});
   const questionMap=new Map();if(removedNumbers.length)questionMap.set(examId,new Set(removedNumbers));
   const cleaned=removeLinkedRecords(db,study,[],questionMap);
   // Retained daily snapshots follow the exam when it is renamed or moved to another subject.
   for(const row of Array.isArray(db.dailyTestLog)?db.dailyTestLog:[])if(row?.studySnapshots&&typeof row.studySnapshots==='object')for(const [key,snapshot] of Object.entries(row.studySnapshots)){
    const prefix=examId+':';if(!key.startsWith(prefix))continue;const number=Number(key.slice(prefix.length));if(!nextSet.has(number)||!snapshot||typeof snapshot!=='object')continue;
    row.studySnapshots[key]={...snapshot,subjectId,subjectName,examName:name,question:number};
   }
   const nextDuration=questions.length*perQuestion;
   exam.name=name;exam.start=start;exam.end=end;exam.subject=subjectId;exam.perQuestion=perQuestion;exam.duration=nextDuration;exam.remaining=Math.min(nextDuration,oldRemaining);exam.questions=questions;
   if(Array.isArray(exam.subtests)){
    const validSubtests=exam.subtests.map(st=>({...st,questionNums:[...new Set((Array.isArray(st.questionNums)?st.questionNums:[]).map(Number).filter(n=>nextSet.has(n)))]})).filter(st=>st.questionNums.length);
    const validIds=new Set(validSubtests.map(st=>String(st.id)));exam.subtests=validSubtests;
    if(exam.subtestRemaining&&typeof exam.subtestRemaining==='object'){
     const nextRemaining={};for(const st of validSubtests){if(Object.prototype.hasOwnProperty.call(exam.subtestRemaining,st.id)){const limit=st.questionNums.length*perQuestion;nextRemaining[st.id]=Math.min(limit,Math.max(0,Number(exam.subtestRemaining[st.id])||0));}}
     exam.subtestRemaining=nextRemaining;
    }
   }
   if(found.chapter!==target){found.chapter.exams=found.chapter.exams.filter(item=>String(item.id)!==examId);if(!Array.isArray(target.chapter.exams))target.chapter.exams=[];target.chapter.exams.push(exam);}
   return {ok:true,changed:true,code:'updated',value:{exam,removedQuestionNumbers:removedNumbers,dailyRecordsRemoved:cleaned.dailyRemoved,reviewRecordsRemoved:cleaned.reviewRemoved}};
  });
 }
 return Object.freeze({
  updateExam,
  deleteExam(input){if(!validObject(input,['examId']))return result(false,'invalid-input');const id=String(input.examId??'');if(!id)return result(false,'invalid-input');return transact((db,study)=>{const deleted=removeExam(db,study,id);return deleted?{ok:true,changed:true,code:'deleted',value:deleted}:result(false,'exam-not-found')})},
  deleteChapter(input){if(!validObject(input,['chapterId']))return result(false,'invalid-input');const id=String(input.chapterId??'');if(!id)return result(false,'invalid-input');return transact((db,study)=>{let found=null;for(const book of db.books||[]){const chapter=(book.chapters||[]).find(item=>String(item.id)===id);if(chapter){found={book,chapter};break;}}if(!found)return result(false,'chapter-not-found');const ids=(found.chapter.exams||[]).map(exam=>String(exam.id));const name=String(found.chapter.name||'');found.book.chapters=found.book.chapters.filter(chapter=>String(chapter.id)!==id);const cleaned=removeLinkedRecords(db,study,ids);return {ok:true,changed:true,code:'deleted',value:{chapterId:id,name,examIds:ids,...cleaned}}})},
  deleteBook(input){if(!validObject(input,['bookId']))return result(false,'invalid-input');const id=String(input.bookId??'');if(!id)return result(false,'invalid-input');return transact((db,study)=>{const book=(db.books||[]).find(item=>String(item.id)===id);if(!book)return result(false,'book-not-found');const ids=collectBookExamIds(book),name=String(book.name||'');db.books=db.books.filter(item=>String(item.id)!==id);const cleaned=removeLinkedRecords(db,study,ids);return {ok:true,changed:true,code:'deleted',value:{bookId:id,name,examIds:ids,...cleaned}}})},
  deleteSubject(input){if(!validObject(input,['subjectId']))return result(false,'invalid-input');const id=String(input.subjectId??'');if(!id)return result(false,'invalid-input');return transact((db,study)=>{const subject=(db.subjects||[]).find(item=>String(item.id)===id);if(!subject)return result(false,'subject-not-found');const books=(db.books||[]).filter(book=>String(book.subject||'other')===id),ids=books.flatMap(collectBookExamIds),name=String(subject.name||'');db.subjects=db.subjects.filter(item=>String(item.id)!==id);db.books=db.books.filter(book=>String(book.subject||'other')!==id);const cleaned=removeLinkedRecords(db,study,ids);return {ok:true,changed:true,code:'deleted',value:{subjectId:id,name,examIds:ids,...cleaned}}})}
 });
}
const testCenterMutationCommandsV166=createTestCenterMutationAdapterV166({
 getDB:()=>db,replaceDB:value=>{db=normalizeDB(value)},
 persistDB:options=>persist(options),
 getReviewMetadata:()=>window.StudyOSV93?.getTestCenterMetadataSnapshot?.()||null,
 replaceReviewMetadata:value=>window.StudyOSV93?.replaceTestCenterMetadata?.(value)===true,
 onCommit:()=>{try{renderDailyTests();renderSelectors();if(activeId&&activeExam())renderExamList()}catch(_){ }},
 notify:source=>notifyTestCenterDataChangedV164(source)
});
function createTestCenterSessionAdapterV167(bridge){
 const clone=value=>{if(value==null||typeof value!=='object')return value;try{return structuredClone(value)}catch(_){try{return JSON.parse(JSON.stringify(value))}catch(__){return value}}};
 const result=(ok,code,value)=>ok?{ok:true,code,value:clone(value)}:{ok:false,code};
 const validObject=(input,allowed)=>!!input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).every(key=>allowed.includes(key));
 const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(String(value||''))&&Number.isFinite(new Date(String(value)+'T12:00:00Z').getTime())&&new Date(String(value)+'T12:00:00Z').toISOString().slice(0,10)===String(value);
 function findExam(db,id){const key=String(id??'');if(!key)return null;for(const book of db.books||[])for(const chapter of book.chapters||[])for(const exam of chapter.exams||[])if(String(exam.id)===key)return {book,chapter,exam};return null}
 function findQuestion(found,number){const n=Number(number);if(!Number.isInteger(n))return null;return (found?.exam?.questions||[]).find(question=>Number(question.n)===n)||null}
 function cleanText(value,max){const text=String(value??'');return text.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)?text:null}
 function currentDate(input){const value=input==null?bridge.localDate?.():input;return validDate(value)?String(value):null}
 function getDayRow(db,date,create=false){if(!date)return null;if(!Array.isArray(db.dailyTestLog))db.dailyTestLog=[];let row=db.dailyTestLog.find(item=>String(item?.date||'')===date);if(!row){row={date,keys:[],manualKeys:[],autoAnswerKeys:[],excludedKeys:[],studySnapshots:{}};if(create)db.dailyTestLog.push(row)}if(row){for(const field of ['keys','manualKeys','autoAnswerKeys','excludedKeys'])if(!Array.isArray(row[field]))row[field]=[];if(!row.studySnapshots||typeof row.studySnapshots!=='object'||Array.isArray(row.studySnapshots))row.studySnapshots={}}return row}
 function dailyAutoMarks(row){
  const auto=new Set(),answerKeys=Array.isArray(row.autoAnswerKeys)?row.autoAnswerKeys:[],manualKeys=Array.isArray(row.manualKeys)?row.manualKeys:[],excluded=new Set(Array.isArray(row.excludedKeys)?row.excludedKeys.map(String):[]);
  const examIds=new Set([...answerKeys,...manualKeys].map(key=>String(key).split(':')[0]));
  for(const examId of examIds){const prefix=String(examId)+':';const base=new Set([...answerKeys,...manualKeys].map(String).filter(key=>key.startsWith(prefix)&&!excluded.has(key)).map(key=>Number(key.slice(prefix.length))).filter(Number.isFinite));for(const key of answerKeys){const value=String(key);if(value.startsWith(prefix)&&!excluded.has(value))auto.add(value)}if(!base.size)continue;const sorted=[...base].sort((a,b)=>a-b);for(let question=sorted[0];question<=sorted[sorted.length-1];question++){const key=prefix+question;if(base.has(question)||excluded.has(key))continue;const left=[question-1,question-2].some(value=>base.has(value)),right=[question+1,question+2].some(value=>base.has(value));if(left&&right)auto.add(key)}for(let i=0;i<sorted.length-1;i++){const a=sorted[i],b=sorted[i+1];if(b-a===4)for(let question=a+1;question<b;question++){const key=prefix+question;if(!excluded.has(key))auto.add(key)}}}
  return auto;
 }
 function syncDailyMarks(row){const auto=dailyAutoMarks(row),excluded=new Set(row.excludedKeys.map(String)),next=[...new Set([...auto,...row.manualKeys].map(String).filter(key=>!excluded.has(key)))],nextSet=new Set(next);let changed=next.length!==row.keys.length||next.some(key=>!row.keys.includes(key));if(changed)row.keys=next;for(const key of Object.keys(row.studySnapshots))if(!nextSet.has(key)){delete row.studySnapshots[key];changed=true}return {auto,changed};}
 function captureExamSnapshots(db,found,row,date,liveCorrect){if(!row||!found)return false;const exam=found.exam,prefix=String(exam.id)+':',subjectId=String(found.book.subject||exam.subject||'other'),subjectName=String((db.subjects||[]).find(item=>String(item.id)===subjectId)?.name||'سایر / عمومی');let changed=false;for(const key of row.keys){const text=String(key);if(!text.startsWith(prefix))continue;const number=Number(text.slice(prefix.length));const question=(exam.questions||[]).find(item=>Number(item.n)===number);if(!question)continue;let status='unknown';if((exam.resultsApplied===true||(liveCorrect&&row.keys.includes(text)))&&question.key!=null)status=question.answer==null?'blank':question.answer===question.key?'correct':'wrong';else if(question.answer!=null)status='answered';const previous=row.studySnapshots[text]||{},next={subjectId,subjectName,examName:String(exam.name||'آزمون'),question:number,status};const same=previous.subjectId===next.subjectId&&previous.subjectName===next.subjectName&&previous.examName===next.examName&&Number(previous.question)===next.question&&previous.status===next.status;if(!same||!previous.updatedAt){row.studySnapshots[text]={...next,updatedAt:new Date().toISOString()};changed=true;}}return changed;}
 function restoreObject(target,snapshot){for(const key of Object.keys(target))delete target[key];Object.assign(target,clone(snapshot));}
 function transactExam(input,allowed,mutator,withDay=false,shouldNotify=true,createDay=true){
  if(!validObject(input,allowed))return result(false,'invalid-input');const db=bridge.getDB?.();if(!db||typeof db!=='object')return result(false,'storage-unavailable');const examId=String(input.examId??'');const found=findExam(db,examId);if(!found)return result(false,'exam-not-found');
  const date=withDay?currentDate(input.date):null;if(withDay&&!date)return result(false,'invalid-date');const examBefore=clone(found.exam);const dayBeforeIndex=date?(db.dailyTestLog||[]).findIndex(row=>String(row?.date||'')===date):-1;const dayBefore=dayBeforeIndex>=0?clone(db.dailyTestLog[dayBeforeIndex]):null;let row=date?getDayRow(db,date,createDay):null;let outcome;
  try{outcome=mutator({db,found,row,date})}catch(error){restoreObject(found.exam,examBefore);if(date){if(dayBeforeIndex>=0)db.dailyTestLog[dayBeforeIndex]=dayBefore;else db.dailyTestLog=db.dailyTestLog.filter(item=>String(item?.date||'')!==date)}return result(false,'command-failed')}
  if(!outcome||outcome.ok===false){restoreObject(found.exam,examBefore);if(date){if(dayBeforeIndex>=0)db.dailyTestLog[dayBeforeIndex]=dayBefore;else db.dailyTestLog=db.dailyTestLog.filter(item=>String(item?.date||'')!==date)}return outcome||result(false,'invalid-input')}
  if(outcome.changed===false){restoreObject(found.exam,examBefore);if(date){if(dayBeforeIndex>=0)db.dailyTestLog[dayBeforeIndex]=dayBefore;else db.dailyTestLog=db.dailyTestLog.filter(item=>String(item?.date||'')!==date)}return result(true,outcome.code||'no-change',outcome.value)}
  let saved=false;try{saved=bridge.persistDB?.({silent:true})===true}catch(_){saved=false}
  if(!saved){restoreObject(found.exam,examBefore);if(date){if(dayBeforeIndex>=0)db.dailyTestLog[dayBeforeIndex]=dayBefore;else db.dailyTestLog=db.dailyTestLog.filter(item=>String(item?.date||'')!==date)}return result(false,'storage-failed')}
  if(shouldNotify)try{bridge.notify?.('local')}catch(_){}try{bridge.onCommit?.(outcome.code||'updated',outcome.value)}catch(_){}
  return result(true,outcome.code||'updated',outcome.value);
 }
 function transactDay(input,mutator){
  if(!validObject(input,['date','liveCorrect','examId']))return result(false,'invalid-input');const date=currentDate(input.date);if(!date)return result(false,'invalid-date');const db=bridge.getDB?.();if(!db||typeof db!=='object')return result(false,'storage-unavailable');if(!Array.isArray(db.dailyTestLog))db.dailyTestLog=[];const index=db.dailyTestLog.findIndex(item=>String(item?.date||'')===date);if(index<0)return result(true,'no-change',{date,autoKeys:[]});const row=db.dailyTestLog[index],before=clone(row);let outcome;
  try{outcome=mutator({db,row,date})}catch(_){restoreObject(row,before);return result(false,'command-failed')}
  if(!outcome||outcome.ok===false){restoreObject(row,before);return outcome||result(false,'invalid-input')}
  if(JSON.stringify(before)===JSON.stringify(row))return result(true,'no-change',{date,autoKeys:outcome.autoKeys||[]});
  let saved=false;try{saved=bridge.persistDB?.({silent:true})===true}catch(_){saved=false}if(!saved){restoreObject(row,before);return result(false,'storage-failed')}
  try{bridge.notify?.('local')}catch(_){}try{bridge.onCommit?.(outcome.code||'daily-updated',outcome.value)}catch(_){}return result(true,outcome.code||'daily-updated',outcome.value||{date,autoKeys:outcome.autoKeys||[]});
 }
 function reconcileDailyMarks(input){if(!validObject(input,['date','liveCorrect']))return result(false,'invalid-input');if(input.liveCorrect!==undefined&&typeof input.liveCorrect!=='boolean')return result(false,'invalid-input');return transactDay(input,({db,row,date})=>{const synced=syncDailyMarks(row);const examIds=new Set(row.keys.map(key=>String(key).split(':')[0]));let snapshotsChanged=false;for(const id of examIds){const found=findExam(db,id);if(found)snapshotsChanged=captureExamSnapshots(db,found,row,date,!!input.liveCorrect)||snapshotsChanged;}return {ok:true,changed:synced.changed||snapshotsChanged,code:'daily-marks-reconciled',autoKeys:[...synced.auto],value:{date,autoKeys:[...synced.auto]}};});}
 function refreshDailySnapshots(input){if(!validObject(input,['date','examId','liveCorrect'])||input.examId==null||input.examId===''||(input.liveCorrect!==undefined&&typeof input.liveCorrect!=='boolean'))return result(false,'invalid-input');return transactDay(input,({db,row,date})=>{const found=findExam(db,input.examId);if(!found)return result(false,'exam-not-found');const changed=captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed,code:'daily-snapshots-refreshed',value:{date,examId:String(input.examId)}};});}
 function validateQuestion(found,number){return findQuestion(found,number)}
 function setAnswer(input){if(!validObject(input,['examId','questionNumber','answer','date','liveCorrect']))return result(false,'invalid-input');const answer=input.answer==null?null:Number(input.answer);if(answer!==null&&(!Number.isInteger(answer)||answer<1||answer>4))return result(false,'invalid-answer');return transactExam(input,['examId','questionNumber','answer','date','liveCorrect'],({db,found,row,date})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');if((q.answer??null)===answer)return {ok:true,changed:false,code:'no-change',value:{questionNumber:Number(q.n),answer}};q.answer=answer;const key=String(found.exam.id)+':'+String(q.n);if(answer!=null&&!row.autoAnswerKeys.includes(key))row.autoAnswerKeys.push(key);else if(answer==null)row.autoAnswerKeys=row.autoAnswerKeys.filter(value=>String(value)!==key);row.excludedKeys=row.excludedKeys.filter(value=>String(value)!==key);syncDailyMarks(row);captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:'answer-updated',value:{questionNumber:Number(q.n),answer,marked:row.keys.includes(key)}}},true)}
 function clearAnswer(input){if(!validObject(input,['examId','questionNumber','date','liveCorrect']))return result(false,'invalid-input');return transactExam(input,['examId','questionNumber','date','liveCorrect'],({db,found,row,date})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');if(q.answer==null)return {ok:true,changed:false,code:'no-change',value:{questionNumber:Number(q.n)}};q.answer=null;const key=String(found.exam.id)+':'+String(q.n);row.autoAnswerKeys=row.autoAnswerKeys.filter(value=>String(value)!==key);row.excludedKeys=row.excludedKeys.filter(value=>String(value)!==key);syncDailyMarks(row);captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:'answer-cleared',value:{questionNumber:Number(q.n)}}},true)}
 function setAnswerKey(input){if(!validObject(input,['examId','questionNumber','key','date','liveCorrect']))return result(false,'invalid-input');const key=input.key==null?null:Number(input.key);if(key!==null&&(!Number.isInteger(key)||key<1||key>4))return result(false,'invalid-key');return transactExam(input,['examId','questionNumber','key','date','liveCorrect'],({db,found,row,date})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');if((q.key??null)===key)return {ok:true,changed:false,code:'no-change',value:{questionNumber:Number(q.n),key}};q.key=key;captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:'key-updated',value:{questionNumber:Number(q.n),key}}},true,true,false)}
 function setQuestionFlag(input){if(!validObject(input,['examId','questionNumber','flag','value','toggle']))return result(false,'invalid-input');if(!['important','marked'].includes(String(input.flag)))return result(false,'invalid-flag');if(input.value!==undefined&&typeof input.value!=='boolean')return result(false,'invalid-input');if(input.toggle!==undefined&&typeof input.toggle!=='boolean')return result(false,'invalid-input');return transactExam(input,['examId','questionNumber','flag','value','toggle'],({found})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');const field=String(input.flag),next=input.value!==undefined?input.value:input.toggle===false?!!q[field]:!q[field];if(!!q[field]===next)return {ok:true,changed:false,code:'no-change',value:{questionNumber:Number(q.n),flag:field,value:next}};q[field]=next;return {ok:true,changed:true,code:'flag-updated',value:{questionNumber:Number(q.n),flag:field,value:next}}})}
 function setQuestionNote(input){if(!validObject(input,['examId','questionNumber','note']))return result(false,'invalid-input');const note=cleanText(input.note,4000);if(note===null)return result(false,'invalid-note');return transactExam(input,['examId','questionNumber','note'],({found})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');if(String(q.note||'')===note)return {ok:true,changed:false,code:'no-change',value:{questionNumber:Number(q.n)}};q.note=note;return {ok:true,changed:true,code:'note-updated',value:{questionNumber:Number(q.n)}}})}
 function setExamNotes(input){if(!validObject(input,['examId','notes']))return result(false,'invalid-input');const notes=cleanText(input.notes,12000);if(notes===null)return result(false,'invalid-notes');return transactExam(input,['examId','notes'],({found})=>{if(String(found.exam.notes||'')===notes)return {ok:true,changed:false,code:'no-change'};found.exam.notes=notes;return {ok:true,changed:true,code:'notes-updated'}})}
 function toggleDailyMark(input){if(!validObject(input,['examId','questionNumber','date','liveCorrect']))return result(false,'invalid-input');return transactExam(input,['examId','questionNumber','date','liveCorrect'],({db,found,row,date})=>{const q=validateQuestion(found,input.questionNumber);if(!q)return result(false,'question-not-found');const key=String(found.exam.id)+':'+String(q.n),auto=dailyAutoMarks(row),marked=row.keys.includes(key);if(marked){row.manualKeys=row.manualKeys.filter(value=>String(value)!==key);if(auto.has(key)&&!row.excludedKeys.includes(key))row.excludedKeys.push(key)}else{row.excludedKeys=row.excludedKeys.filter(value=>String(value)!==key);if(!auto.has(key)&&!row.manualKeys.includes(key))row.manualKeys.push(key)}syncDailyMarks(row);captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:'daily-mark-toggled',value:{questionNumber:Number(q.n),marked:row.keys.includes(key)}}},true)}
 function clearAnswers(input){if(!validObject(input,['examId','date','liveCorrect']))return result(false,'invalid-input');return transactExam(input,['examId','date','liveCorrect'],({db,found,row,date})=>{const exam=found.exam;let changed=exam.resultsApplied===true;for(const q of exam.questions||[])if(q.answer!=null){q.answer=null;changed=true}const prefix=String(exam.id)+':',removed=new Set(row.autoAnswerKeys.filter(key=>String(key).startsWith(prefix)).map(String));if(removed.size)changed=true;row.autoAnswerKeys=row.autoAnswerKeys.filter(key=>!String(key).startsWith(prefix));row.excludedKeys=row.excludedKeys.filter(key=>!removed.has(String(key)));exam.resultsApplied=false;syncDailyMarks(row);captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return changed?{ok:true,changed:true,code:'answers-cleared',value:{examId:String(exam.id),removedAutoMarks:removed.size}}:{ok:true,changed:false,code:'no-change'}},true,true,false)}
 function clearAnswerKey(input){if(!validObject(input,['examId','date','liveCorrect']))return result(false,'invalid-input');return transactExam(input,['examId','date','liveCorrect'],({db,found,row,date})=>{let changed=found.exam.resultsApplied===true;for(const q of found.exam.questions||[])if(q.key!=null){q.key=null;changed=true}found.exam.resultsApplied=false;captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return changed?{ok:true,changed:true,code:'answer-key-cleared',value:{examId:String(found.exam.id)}}:{ok:true,changed:false,code:'no-change'}},true,true,false)}
 function setResultsApplied(input){if(!validObject(input,['examId','applied','date','liveCorrect'])||typeof input.applied!=='boolean')return result(false,'invalid-input');return transactExam(input,['examId','applied','date','liveCorrect'],({db,found,row,date})=>{if(found.exam.resultsApplied===input.applied)return {ok:true,changed:false,code:'no-change'};found.exam.resultsApplied=input.applied;captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:input.applied?'results-applied':'results-unapplied',value:{examId:String(found.exam.id),applied:input.applied}}},true,true,false)}
 function recordResult(input){if(!validObject(input,['examId','subtestId','negativeMarking','date','now','liveCorrect']))return result(false,'invalid-input');if(input.negativeMarking!==undefined&&typeof input.negativeMarking!=='boolean')return result(false,'invalid-input');const date=currentDate(input.date);if(!date)return result(false,'invalid-date');const now=input.now==null?new Date().toISOString():String(input.now);if(!Number.isFinite(new Date(now).getTime()))return result(false,'invalid-time');return transactExam(input,['examId','subtestId','negativeMarking','date','now','liveCorrect'],({db,found,row})=>{const exam=found.exam;let qs=Array.isArray(exam.questions)?exam.questions:[],scopeId='all',scope='آزمون کامل';if(input.subtestId){const st=(exam.subtests||[]).find(item=>String(item.id)===String(input.subtestId));if(!st)return result(false,'subtest-not-found');const nums=new Set((st.questionNums||[]).map(Number));qs=qs.filter(q=>nums.has(Number(q.n)));scopeId=String(st.id);scope=String(st.name||'بخش')}if(!qs.length)return result(false,'empty-scope');const correct=qs.filter(q=>q.key!=null&&q.answer===q.key).length,wrong=qs.filter(q=>q.key!=null&&q.answer!=null&&q.answer!==q.key).length,blank=qs.filter(q=>q.answer==null).length,percent=Math.round(((correct-((input.negativeMarking!==false)?wrong/3:0))/Math.max(1,qs.length))*1000)/10;exam.history=Array.isArray(exam.history)?exam.history:[];const dayKey=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?String(value||'').slice(0,10):`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};const duplicate=exam.history.some(h=>dayKey(h.date)===date&&(h.scopeId!=null?String(h.scopeId)===scopeId:String(h.scope||'آزمون کامل')===scope)&&Number(h.correct)===correct&&Number(h.wrong)===wrong&&Number(h.percent)===percent);const wasApplied=exam.resultsApplied===true;exam.resultsApplied=true;if(!duplicate){exam.history.unshift({date:now,scope,scopeId,total:qs.length,correct,wrong,blank,percent});exam.history=exam.history.slice(0,20)}captureExamSnapshots(db,found,row,date,!!input.liveCorrect);return {ok:true,changed:true,code:duplicate?'duplicate-result':'result-recorded',value:{duplicate,wasApplied,scopeId,scope,total:qs.length,correct,wrong,blank,percent,historyLength:exam.history.length}}},true,true,false)}
 function deleteHistoryEntry(input){if(!validObject(input,['examId','index','expectedDate']))return result(false,'invalid-input');const index=Number(input.index);if(!Number.isInteger(index)||index<0)return result(false,'invalid-input');return transactExam(input,['examId','index','expectedDate'],({found})=>{const history=Array.isArray(found.exam.history)?found.exam.history:[];if(index>=history.length)return result(false,'history-entry-not-found');const item=history[index];if(input.expectedDate!=null&&String(item.date||'')!==String(input.expectedDate))return result(false,'history-entry-changed');history.splice(index,1);found.exam.history=history;return {ok:true,changed:true,code:'history-entry-deleted',value:{index}}})}
 function setSubtest(input){if(!validObject(input,['examId','subtestId','name','questionNums']))return result(false,'invalid-input');const name=String(input.name??'').trim(),nums=Array.isArray(input.questionNums)?[...new Set(input.questionNums.map(Number))].sort((a,b)=>a-b):null;if(!name||name.length>120||/[\u0000-\u001f\u007f]/.test(name)||!nums?.length||nums.length>500||nums.some(n=>!Number.isInteger(n)))return result(false,'invalid-input');return transactExam(input,['examId','subtestId','name','questionNums'],({found})=>{const exam=found.exam,valid=new Set((exam.questions||[]).map(q=>Number(q.n)));if(nums.some(n=>!valid.has(n)))return result(false,'invalid-range');exam.subtests=Array.isArray(exam.subtests)?exam.subtests:[];const id=input.subtestId==null?'':String(input.subtestId),existing=id?exam.subtests.find(st=>String(st.id)===id):null;if(id&&!existing)return result(false,'subtest-not-found');if(exam.subtests.some(st=>String(st.name||'').trim().toLowerCase()===name.toLowerCase()&&String(st.id)!==id))return result(false,'duplicate-name');if(existing&&existing.name===name&&JSON.stringify(existing.questionNums||[])===JSON.stringify(nums))return {ok:true,changed:false,code:'no-change',value:existing};const subtest=existing||{id:String(bridge.createId?.()||('st-'+Date.now())),name,questionNums:[]};subtest.name=name;subtest.questionNums=nums;if(!existing)exam.subtests.push(subtest);const remain=exam.subtestRemaining&&typeof exam.subtestRemaining==='object'?exam.subtestRemaining:null;if(remain&&Object.prototype.hasOwnProperty.call(remain,subtest.id)){const max=nums.length*(Number(exam.perQuestion)||60);remain[subtest.id]=Math.min(max,Math.max(0,Number(remain[subtest.id])||0))}return {ok:true,changed:true,code:existing?'subtest-updated':'subtest-created',value:subtest}})}
 function deleteSubtest(input){if(!validObject(input,['examId','subtestId']))return result(false,'invalid-input');const id=String(input.subtestId??'');if(!id)return result(false,'invalid-input');return transactExam(input,['examId','subtestId'],({found})=>{const exam=found.exam,groups=Array.isArray(exam.subtests)?exam.subtests:[],index=groups.findIndex(st=>String(st.id)===id);if(index<0)return result(false,'subtest-not-found');const [deleted]=groups.splice(index,1);if(exam.subtestRemaining&&typeof exam.subtestRemaining==='object')delete exam.subtestRemaining[id];return {ok:true,changed:true,code:'subtest-deleted',value:{subtestId:id,name:String(deleted.name||'')}}})}
 function setTimerRemaining(input){if(!validObject(input,['examId','subtestId','remaining']))return result(false,'invalid-input');const seconds=Number(input.remaining);if(!Number.isInteger(seconds)||seconds<0||seconds>86400)return result(false,'invalid-time');return transactExam(input,['examId','subtestId','remaining'],({found})=>{const exam=found.exam;if(input.subtestId!=null&&input.subtestId!==''){const id=String(input.subtestId),st=(exam.subtests||[]).find(item=>String(item.id)===id);if(!st)return result(false,'subtest-not-found');const max=Math.max(1,(st.questionNums||[]).length*(Number(exam.perQuestion)||60));if(seconds>Math.max(max,Number(exam.subtestRemaining?.[id])||0)+3600)return result(false,'invalid-time');exam.subtestRemaining={...(exam.subtestRemaining||{}),[id]:seconds}}else{if(seconds>Math.max(Number(exam.duration)||0,1)+3600)return result(false,'invalid-time');exam.remaining=seconds}return {ok:true,changed:true,code:'timer-updated',value:{remaining:seconds,subtestId:input.subtestId==null?null:String(input.subtestId)}}},false,false,false)}
 function adjustTimer(input){if(!validObject(input,['examId','subtestId','delta']))return result(false,'invalid-input');const delta=Number(input.delta);if(!Number.isInteger(delta)||Math.abs(delta)>3600)return result(false,'invalid-time');return transactExam(input,['examId','subtestId','delta'],({found})=>{const exam=found.exam;if(input.subtestId!=null&&input.subtestId!==''){const id=String(input.subtestId),st=(exam.subtests||[]).find(item=>String(item.id)===id);if(!st)return result(false,'subtest-not-found');const nominal=Math.max(1,(st.questionNums||[]).length*(Number(exam.perQuestion)||60)),current=Number(exam.subtestRemaining?.[id]??nominal)||0,next=Math.max(0,Math.min(86400,current+delta));exam.subtestRemaining={...(exam.subtestRemaining||{}),[id]:next};return {ok:true,changed:next!==current,code:'timer-adjusted',value:{remaining:next,subtestId:id}}}const currentDuration=Math.max(60,Number(exam.duration)||60),nextDuration=Math.max(60,currentDuration+delta),actual=nextDuration-currentDuration,current=Number(exam.remaining??currentDuration)||0,nextRemaining=Math.max(0,Math.min(nextDuration,current+actual));if(nextDuration===currentDuration&&nextRemaining===current)return {ok:true,changed:false,code:'no-change'};exam.duration=nextDuration;exam.remaining=nextRemaining;return {ok:true,changed:true,code:'timer-adjusted',value:{duration:nextDuration,remaining:nextRemaining,subtestId:null}}},false,false,false)}
 return Object.freeze({setAnswer,clearAnswer,setAnswerKey,setQuestionFlag,setQuestionNote,setExamNotes,toggleDailyMark,reconcileDailyMarks,refreshDailySnapshots,clearAnswers,clearAnswerKey,setResultsApplied,recordResult,deleteHistoryEntry,setSubtest,deleteSubtest,setTimerRemaining,adjustTimer});
}

window.StudyOSTestCenterCommandsV166=Object.freeze({...window.StudyOSTestCenterCommandsV165,...testCenterMutationCommandsV166});
// v167: all remaining interactive answer-sheet writes use this owner-side command adapter.
const testCenterSessionCommandsV167=createTestCenterSessionAdapterV167({
 getDB:()=>db,
 persistDB:options=>persist(options),
 localDate:()=>localDateKey(),
 createId:()=>uid(),
 notify:source=>notifyTestCenterDataChangedV164(source)
});
window.StudyOSTestCenterCommandsV167=Object.freeze({...window.StudyOSTestCenterCommandsV166,...testCenterSessionCommandsV167});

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
 const subject=$('subjectFilter').value,per=timePerQuestion($('perQuestionTime').value);
 const result=testCenterCommandsV166()?.createExam({name:$('examName').value.trim()||'آزمون جدید',chapterId:c.id,subjectId:subject,start,end,perQuestion:per});
 if(!result?.ok){alert(explainTestCenterCommandErrorV165(result,'ساخت آزمون انجام نشد.'));return;}
 openExam(result.value.id);$('examName').value='';
};
$('toggleSubtests').onclick=()=>{$('subtestManager').classList.toggle('hidden');renderSubtests();};$('fullExamMode').onclick=fullExamMode;$('saveSubtest').onclick=saveSubtest;$('cancelSubtestEdit').onclick=cancelSubtestEdit;
$('cancelEditExam').onclick=cancelEditExam;
$('timerStart').onclick=startTimer;$('timerPause').onclick=()=>{stopTimer();const saved=saveTimerRemaining();if(!saved?.ok)showCategoryMessage(explainTestCenterCommandErrorV165(saved,'ذخیرهٔ زمان آزمون انجام نشد.'),true);renderTimer()};$('timerReset').onclick=resetTimer;
$('addMinute').onclick=()=>adjustExamTime(60);$('subtractMinute').onclick=()=>adjustExamTime(-60);
const fullscreenTimerBox=$('fullscreenTimer');let fullscreenTimerClickDelay=null;
function toggleFullscreenTimerRun(){if(running){stopTimer();const saved=saveTimerRemaining();if(!saved?.ok)showCategoryMessage(explainTestCenterCommandErrorV165(saved,'ذخیرهٔ زمان آزمون انجام نشد.'),true);renderTimer()}else startTimer()}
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
 $('historyContent').addEventListener('click',ev=>{const btn=ev.target.closest('.historyDelete');if(!btn)return;const e=activeExam()?.exam;if(!e)return;const idx=Number(btn.dataset.historyIndex),entry=(e.history||[])[idx];if(!Number.isInteger(idx)||!entry)return;if(!confirm('این نتیجهٔ آزمون از تاریخچه حذف شود؟'))return;const result=invokeTestCenterSessionV167('deleteHistoryEntry',{examId:String(e.id),index:idx,expectedDate:String(entry.date||'')});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'حذف نتیجه انجام نشد.'));renderHistory()});
 $('shuffleQuestions').onclick=()=>{shuffleEnabled=!shuffleEnabled;shuffleOrder=scopedQuestions(activeExam()?.exam||{questions:[]}).map(q=>q.n);for(let i=shuffleOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffleOrder[i],shuffleOrder[j]]=[shuffleOrder[j],shuffleOrder[i]]} $('shuffleQuestions').textContent='🔀 ترتیب تصادفی: '+(shuffleEnabled?'روشن':'خاموش');renderExam()};
 document.addEventListener('keydown',handleTestShortcutsV58);
$('toggleAuto').onclick=()=>{autoStart=!autoStart;$('toggleAuto').textContent='شروع خودکار: '+(autoStart?'روشن':'خاموش');if(autoStart&&!running&&remaining>0)startTimer()};
$('showAll').onclick=()=>{filter='all';renderExam()};$('showWrong').onclick=()=>{filter='wrong';renderExam()};$('showBlank').onclick=()=>{filter='blank';renderExam()};$('showImportant').onclick=()=>{filter='important';renderExam()};
$('toggleLiveCorrect').onclick=()=>setLiveCorrectMode(!liveCorrectMode);
syncLiveCorrectButton();
$('saveKey').onclick=()=>{
 const e=activeExam()?.exam;if(!e)return;
 const result=invokeTestCenterSessionV167('recordResult',{examId:String(e.id),subtestId:activeSubtestId||null,negativeMarking,date:localDateKey(),now:new Date().toISOString(),liveCorrect:liveCorrectMode});
 if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'ثبت نتیجه انجام نشد.'));
 renderKey();renderExam();renderStats();renderHistory();
 const value=result.value||{};
 alert(value.duplicate?'این نتیجه با همین درصد و تعداد درست و غلط، امروز قبلاً ثبت شده است؛ رکورد تکراری ساخته نشد.':(value.wasApplied?'نتیجهٔ جدید ثبت شد و تاریخچه به‌روز شد.':'کلید پاسخ ذخیره و نتیجه در تاریخچه ثبت شد.'));
};
$('undoApplyKey').onclick=()=>{const e=activeExam()?.exam;if(!e)return;if(!e.resultsApplied)return alert('نتیجه‌ای برای لغو کردن اعمال نشده است.');const result=invokeTestCenterSessionV167('setResultsApplied',{examId:String(e.id),applied:false,date:localDateKey(),liveCorrect:liveCorrectMode});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'لغو اعمال نتیجه انجام نشد.'));renderExam();renderKey();renderStats();alert('نمایش نتایج لغو شد؛ پاسخ‌های شما و کلید پاسخ حفظ شدند.')};
$('toggleNegative').onclick=()=>{negativeMarking=!negativeMarking;$('toggleNegative').textContent='نمره منفی: '+(negativeMarking?'روشن':'خاموش');renderStats()};
$('clearKey').onclick=()=>{const e=activeExam()?.exam;if(!e)return;const result=invokeTestCenterSessionV167('clearAnswerKey',{examId:String(e.id),date:localDateKey(),liveCorrect:liveCorrectMode});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'پاک‌کردن کلید انجام نشد.'));renderKey();renderExam();renderStats();renderHistory()};
$('clearAnswers').onclick=()=>{if(!confirm('همهٔ پاسخ‌های این آزمون پاک شوند؟'))return;const e=activeExam()?.exam;if(!e)return;const result=invokeTestCenterSessionV167('clearAnswers',{examId:String(e.id),date:localDateKey(),liveCorrect:liveCorrectMode});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'پاک‌کردن پاسخ‌ها انجام نشد.'));renderDailyTests();renderExam();renderKey();renderStats()};
$('saveNotes').onclick=()=>{const e=activeExam()?.exam;if(e){const result=invokeTestCenterSessionV167('setExamNotes',{examId:String(e.id),notes:$('examNotes').value});if(!result?.ok)return alert(explainTestCenterCommandErrorV165(result,'ذخیرهٔ یادداشت انجام نشد.'));alert('یادداشت ذخیره شد.')}};
$('deleteExam').onclick=()=>{const x=activeExam();if(!x)return;deleteExamById(activeId)};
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
window.addEventListener('beforeunload',()=>{const e=activeExam()?.exam;if(e){const saved=saveTimerRemaining();if(!saved?.ok)console.warn('Test Center timer state could not be saved during unload:',saved?.code)}});
// V89 live-cloud bridge: merge incoming exam data into the current in-memory DB without leaving the active screen.
let cloudExamRefreshQueuedV89=false;
let cloudExamDataPendingV92=false;
function refreshExamAfterCloudV89(){
 if(cloudExamRefreshQueuedV89)return;
 const active=document.activeElement;
 if(active&&active.matches&&active.matches('input,textarea,select,[contenteditable="true"]')){cloudExamRefreshQueuedV89=true;return;}
 if(cloudExamDataPendingV92){
  try{const raw=localStorage.getItem(STORE);db=normalizeDB(raw?JSON.parse(raw):{books:[],dailyTestLog:[]});cloudExamDataPendingV92=false;notifyTestCenterDataChangedV164('cloud');}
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
