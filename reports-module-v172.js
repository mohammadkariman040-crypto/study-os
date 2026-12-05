/* Study OS v153 — on-demand Reports presentation module.
 * This module owns the reports UI and chart rendering only. Source records,
 * persistence, deletion, backup and export generation remain in the shared core.
 */
(() => {
  "use strict";
  if (window.StudyOSReportsModuleV172) return;
  const SERVICES = window.StudyOSStudyServicesV151 || window.StudyOSStudyServicesV153;
  const $ = id => document.getElementById(id);
  const panel = $("sPanel");
  const COLORS = ['#a99af6','#74c8ee','#62d3a6','#e8bf76','#dc91bc','#7e9ce5','#e58c78'];
  const $safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fa = value => String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  const today = () => SERVICES.dates.today();
  const addDays = (date, count) => SERVICES.dates.addDays(date, count);
  const getSubjects = () => SERVICES.catalog.getSubjects();
  const dateFull = value => SERVICES.dates.dateFull(value);
  const dateObj = value => { const [y,m,d] = String(value || today()).split('-').map(Number); return new Date(y,m-1,d,12,0,0); };
  const dateKey = value => `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
  const dateLabel = value => dateObj(value).toLocaleDateString('en-US-u-ca-persian-nu-latn',{day:'numeric',month:'short'});
  const weekStart = value => { const d=dateObj(value); d.setDate(d.getDate()-((d.getDay()+1)%7)); return dateKey(d); };
  const fmt = seconds => { seconds=Math.max(0,Math.floor(Number(seconds)||0)); const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60,two=n=>fa(n).padStart(2,'0'); return h?`${fa(h)}:${two(m)}:${two(s)}`:`${two(m)}:${two(s)}`; };
  const minuteText = minutes => minutes>=60?`${fa(Math.floor(minutes/60))} ساعت${minutes%60?` و ${fa(minutes%60)} دقیقه`:''}`:`${fa(minutes)} دقیقه`;
  const kindLabelV51 = kind => ({study:'مطالعه',test:'تست‌زنی',review:'مرور',analysis:'تحلیل آزمون',language:'زبان',summary:'جمع‌بندی',book:'مطالعه کتاب'})[kind]||'کار دیگر';
  function metric(label,value,foot,glyph,glow){return `<div class="os-card metric" style="--metric-glow:${glow}"><div class="metric-label"><span>${glyph}</span>${label}</div><div class="metric-value">${value}</div><div class="metric-foot">${foot||''}</div></div>`}
  function donut(dataRows,totalLabel,centerLabel='سهم هر بخش',emptyText='داده‌ای برای نمایش نیست'){const total=dataRows.reduce((a,x)=>a+x.value,0);if(!total)return `<div class="empty-state">${emptyText}</div>`;let p=0,stops=[];dataRows.forEach((x,i)=>{const a=p/total*100;p+=x.value;const b=p/total*100;stops.push(`${COLORS[i%COLORS.length]} ${a}% ${b}%`)});return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops.join(',')})"><div class="donut-center"><b>${totalLabel}</b><span>${centerLabel}</span></div></div><div class="legend">${dataRows.map((x,i)=>`<div class="legend-row"><i class="legend-dot" style="background:${COLORS[i%COLORS.length]}"></i><span>${$safe(x.label)}</span><b>${Math.round(x.value/total*100)}٪</b></div>`).join('')}</div></div>`}
  function bars(dataRows){if(!dataRows.some(x=>x.value>0))return '<div class="empty-state">برای این بازه هنوز مطالعه‌ای ثبت نشده.</div>';const max=Math.max(1,...dataRows.map(x=>x.value));return `<div class="bar-chart">${dataRows.map(x=>`<div class="bar-col" title="${$safe(x.label)} · ${minuteText(Math.round(x.value/60))}"><span class="bar-value">${x.value?fa(Math.round(x.value/60))+'د':''}</span><div class="bar-track"><div class="bar-fill" style="height:${Math.max(x.value?4:0,x.value/max*100)}%"></div></div><span class="bar-label">${$safe(x.short||x.label)}</span></div>`).join('')}</div>`}
  function countBars(dataRows){if(!dataRows.some(x=>x.value>0))return '<div class="empty-state">برای این بازه تستی ثبت نشده.</div>';const max=Math.max(1,...dataRows.map(x=>x.value));return `<div class="bar-chart">${dataRows.map(x=>`<div class="bar-col" title="${$safe(x.label)} · ${fa(x.value)} تست"><span class="bar-value">${x.value?fa(x.value):''}</span><div class="bar-track"><div class="bar-fill" style="height:${Math.max(x.value?4:0,x.value/max*100)}%"></div></div><span class="bar-label">${$safe(x.short||x.label)}</span></div>`).join('')}</div>`}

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

  function questionAnalyticsMarkup(result){
    const totals=result?.totals||{},chapters=Array.isArray(result?.chapters)?result.chapters:[],unclassified=Array.isArray(result?.unclassified)?result.unclassified:[];
    const n=value=>fa(Math.max(0,Number(value)||0));
    const accuracy=totals.accuracy==null?'—':`${n(totals.accuracy)}٪`;
    const topicRows=chapters.length?chapters.map(item=>{
      const pct=item.accuracy==null?null:Math.max(0,Math.min(100,Number(item.accuracy)||0));
      const status=pct==null?'کلید پاسخ کافی نیست':pct<60?'نیازمند توجه':pct<80?'قابل تقویت':'عملکرد خوب';
      return `<tr><td><b>${$safe(item.chapter||'بدون فصل')}</b><small>${$safe(item.subject||'')} · ${$safe(item.book||'')}</small></td><td>${n(item.attempts)}</td><td>${n(item.correct)}</td><td>${n(item.wrong)}</td><td>${n(item.blank)}</td><td>${n(item.answered)}</td><td>${n(item.unknown)}</td><td>${pct==null?'—':`${n(pct)}٪`}</td><td><span class="v172-topic-status ${pct==null?'unknown':pct<60?'attention':pct<80?'improve':'good'}">${status}</span></td></tr>`;
    }).join(''):'<tr><td colspan="9"><div class="empty-state">در این بازه هنوز سابقهٔ پاسخ‌برگِ قابل انتساب به فصل وجود ندارد.</div></td></tr>';
    const unknownRows=unclassified.length?`<div class="v172-unmapped-list">${unclassified.map(item=>`<div class="v172-unmapped-row"><span><b>${$safe(item.label||'آزمون بدون جزئیات فصل')}</b><small>${$safe(item.subject||'سایر')} · ${item.source==='external'?'ثبت بیرون از پاسخ‌برگ':'فصل آزمون در ساختار فعلی پیدا نشد'}</small></span><strong>${n(item.attempts)} تست</strong><span>درست ${n(item.correct)} · غلط ${n(item.wrong)} · نزده ${n(item.blank)} · پاسخ‌داده ${n(item.answered)} · نامشخص ${n(item.unknown)}</span></div>`).join('')}</div>`:'<p class="v172-muted">آزمون ثبت‌شدهٔ بدون جزئیات فصل در این بازه وجود ندارد.</p>';
    return `<section class="os-card v172-analytics" aria-labelledby="v172AnalyticsTitle"><div class="section-head"><div><h3 id="v172AnalyticsTitle">کارنامه و تحلیل مبحثی</h3><small>تحلیل از سوابق پاسخ‌برگ؛ فصل از جایگاه فعلی آزمون در کتابخانه خوانده می‌شود</small></div><button type="button" class="os-btn subtle" id="reportOpenReview">رفتن به مرور</button></div><div class="v172-analytics-kpis"><div><span>کل تست‌های ثبت‌شده</span><b>${n(totals.attempts)}</b><small>${n(totals.uniqueQuestions)} سؤال یکتا · ${n(totals.days)} روز</small></div><div><span>دقت پاسخ‌های تصحیح‌شده</span><b>${accuracy}</b><small>درست ÷ (درست + غلط)؛ نزده‌ها جدا هستند</small></div><div><span>غلط</span><b>${n(totals.wrong)}</b><small>در سوابق تصحیح‌شده</small></div><div><span>نزده</span><b>${n(totals.blank)}</b><small>نیازمند مرور یا تمرین</small></div></div><div class="v172-topic-heading"><div><h4>عملکرد به تفکیک فصل</h4><p>فصل‌ها بر اساس تعداد پاسخ غلط و نزده و سپس دقت مرتب شده‌اند.</p></div><span>${n(chapters.length)} فصل</span></div><div class="v172-topic-table-wrap"><table class="v172-topic-table"><thead><tr><th>درس / کتاب / فصل</th><th>تست</th><th>درست</th><th>غلط</th><th>نزده</th><th>پاسخ‌داده</th><th>نامشخص</th><th>دقت</th><th>وضعیت</th></tr></thead><tbody>${topicRows}</tbody></table></div><details class="v172-unmapped"><summary>آزمون‌های بدون جزئیات فصل <b>${n(unclassified.reduce((sum,item)=>sum+(Number(item.attempts)||0),0))} تست</b></summary>${unknownRows}<p class="v172-muted">این نتایج جدا نگه داشته شده‌اند؛ برای آزمون حذف‌شده یا فاقد اطلاعات فصل، فصل حدس زده نمی‌شود.</p></details></section>`;
  }

  function getReportRange(){
    let from=$('reportFrom')?.value||addDays(today(),-6),to=$('reportTo')?.value||today();
    const subject=$('reportSubject')?.value||'all';
    if(from>to){[from,to]=[to,from];if($('reportFrom'))$('reportFrom').value=from;if($('reportTo'))$('reportTo').value=to;}
    return {from,to,subject,...SERVICES.reports.getTotals(from,to,subject)};
  }
  function deleteSession(id){return SERVICES.reports.deleteSession(id);}

function renderReports(){
 const from=addDays(today(),-6),to=today();panel.innerHTML=`<div class="page-head"><div><span class="eyebrow">REPORTS & ANALYTICS</span><h2>گزارش و نمودار</h2><p>زمان مطالعه، برنامه، کارها و تست‌های ثبت‌شده</p></div></div><div class="filter-row"><div class="control"><label>از</label><input type="date" id="reportFrom" value="${from}"></div><div class="control"><label>تا</label><input type="date" id="reportTo" value="${to}"></div><div class="control"><label>درس</label><select id="reportSubject"><option value="all">همه درس‌ها</option>${getSubjects().map(x=>`<option value="${$safe(x)}">${$safe(x)}</option>`).join('')}</select></div><div class="quick-row"><button class="quick-chip active" data-period="7">۷ روز</button><button class="quick-chip" data-period="30">۳۰ روز</button><button class="quick-chip" data-period="month">این ماه</button><button class="quick-chip" data-period="all">همه</button></div></div><div id="reportBody"></div>`;
 const refresh=()=>{reportSessionsLimitV60=50;reportDailyLimitV60=100;const oldExportState=Object.fromEntries(['exSessions','exPlans','exTasks','exTests','exDaily'].map(k=>[k,$(k)?.checked]));const r=getReportRange(),rows=reportRows(r),total=r.sessions.reduce((a,x)=>a+x.duration,0),planned=r.plans.reduce((a,x)=>a+x.minutes,0),testTotal=r.tests.reduce((a,x)=>a+x.count,0),activeDays=new Set(),subjectTimeTotals={};r.sessions.forEach(x=>{activeDays.add(x.date);subjectTimeTotals[x.subject]=(subjectTimeTotals[x.subject]||0)+x.duration});r.plans.forEach(x=>activeDays.add(x.date));r.tasks.forEach(x=>activeDays.add(x.date));r.tests.forEach(x=>activeDays.add(x.date));const daysUsed=activeDays.size;const subRows=Object.entries(subjectTimeTotals).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));const testSubjects={};r.tests.forEach(t=>Object.entries(t.bySubject||{}).forEach(([sub,n])=>testSubjects[sub]=(testSubjects[sub]||0)+n));const testSubRows=Object.entries(testSubjects).sort((a,b)=>b[1]-a[1]).map(([label,value])=>({label,value}));const chartRows=rows.length>14?aggregateWeeklyRows(rows):rows;const dayBars=chartRows.map(x=>({label:x.label||dateLabel(x.date),short:x.short||dateObj(x.date).toLocaleDateString('en-US-u-ca-persian-nu-latn',{weekday:'narrow'}),value:x.study}));const testDayBars=chartRows.map(x=>({label:x.label||dateLabel(x.date),short:x.short||dateObj(x.date).toLocaleDateString('en-US-u-ca-persian-nu-latn',{weekday:'narrow'}),value:x.tests}));const kindTotals={};r.sessions.forEach(x=>{const k=x.kind||'study';kindTotals[k]=(kindTotals[k]||0)+(Number(x.duration)||0)});const kindRows=Object.entries(kindTotals).sort((a,b)=>b[1]-a[1]).map(([k,value])=>({label:kindLabelV51(k),value}));const statusTotals={correct:0,wrong:0,blank:0,answered:0,unknown:0};r.tests.forEach(t=>Object.keys(statusTotals).forEach(k=>statusTotals[k]+=t.statuses?.[k]||0));const outcomeRows=[['درست',statusTotals.correct],['غلط',statusTotals.wrong],['نزده',statusTotals.blank],['پاسخ‌داده بدون تصحیح',statusTotals.answered],['نامشخص',statusTotals.unknown]].filter(x=>x[1]>0).map(([label,value])=>({label,value}));const analyticsMarkup=questionAnalyticsMarkup(typeof SERVICES.reports.getQuestionAnalytics==='function'?SERVICES.reports.getQuestionAnalytics(r.from,r.to,r.subject):null);$('reportBody').innerHTML=`<div class="metric-grid">${metric('زمان مطالعه',fmt(total),`${fa(daysUsed)} روز فعال · میانگین ${minuteText(Math.round(total/60/Math.max(1,daysUsed)))}`,'◷','#74c8ee')}${metric('جلسه‌ها',fa(r.sessions.length),'در بازه','▤','#a99af6')}${metric('تست‌ها',fa(testTotal),'ثبت‌شده در پاسخ‌برگ','✓','#62d3a6')}${metric('زمان برنامه',minuteText(planned),'فعالیت‌های برنامه‌ریزی‌شده','▦','#e8bf76')}</div>${analyticsMarkup}<div class="split-grid"><section class="os-card"><div class="section-head"><h3>زمان مطالعه در روزها</h3><small>${minuteText(Math.round(total/60))}</small></div>${bars(dayBars)}</section><section class="os-card"><div class="section-head"><h3>برنامه در برابر مطالعه</h3><small>واقعی در برابر برنامه</small></div>${compareBars(chartRows.map(x=>({...x,value:x.study||0})))}</section><section class="os-card"><div class="section-head"><h3>سهم هر درس از زمان</h3><small>مطالعه</small></div>${donut(subRows,fmt(total),'زمان مطالعه','هنوز زمان مطالعه‌ای ثبت نشده.')}</section><section class="os-card"><div class="section-head"><h3>نوع فعالیت</h3><small>تفکیک زمان جلسه‌ها</small></div>${donut(kindRows,fmt(total),'زمان فعالیت','هنوز جلسه‌ای ثبت نشده.')}</section></div><section class="os-card"><div class="section-head"><h3>تعداد تست در روزها</h3><small>${fa(testTotal)} تست</small></div>${countBars(testDayBars)}</section><section class="os-card"><div class="section-head"><h3>نتیجه تست‌ها</h3><small>براساس کلید پاسخ</small></div>${donut(outcomeRows,fa(testTotal),'نتیجه تست','نتیجه‌ای برای نمایش نداریم.')}</section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>تعداد تست به تفکیک درس</h3><small>${fa(testTotal)} تست</small></div>${donut(testSubRows,fa(testTotal),'تعداد تست','هنوز تستی ثبت نشده.')}</section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>گزارش روزانه</h3><small>برنامه در برابر عملکرد</small></div><div class="report-table-wrap"><table><thead><tr><th>روز</th><th>مطالعه</th><th>برنامه</th><th>جلسه</th><th>کارها</th><th>تست</th><th>درست</th><th>غلط</th><th>نزده</th><th>پاسخ‌داده</th><th>نامشخص</th></tr></thead><tbody id="reportDailyRows"></tbody></table><button type="button" class="os-btn subtle report-more-v60" id="reportDailyMore" hidden></button></div></section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>جلسه‌های ثبت‌شده</h3><small>${fa(r.sessions.length)} جلسه</small></div><div id="reportSessionList"></div></section><section class="os-card" style="margin-top:14px"><div class="section-head"><h3>خروجی گزارش</h3><small>بازه و بخش‌ها را انتخاب کن</small></div><div class="export-fields"><label><input type="checkbox" id="exSessions" checked> جلسه‌ها</label><label><input type="checkbox" id="exPlans" checked> برنامه</label><label><input type="checkbox" id="exTasks" checked> کارها</label><label><input type="checkbox" id="exTests" checked> تست‌ها</label><label><input type="checkbox" id="exDaily" checked> خلاصه روزانه</label></div><div class="report-export"><button class="os-btn primary" id="exportExcel">خروجی Excel</button><button class="os-btn subtle" id="exportCSV">خروجی CSV</button><button class="os-btn subtle" id="exportPDF">PDF روزانه / گزارش تجمیعی بازه</button><button class="os-btn subtle" id="exportDailyWeekPDF">۷ فایل PDF روزانه جداگانه</button><button class="os-btn subtle" id="exportJSON">پشتیبان کامل</button></div></section>`;
 renderReportSessionList(r.sessions);renderReportDailyTable(rows);
 ['exSessions','exPlans','exTasks','exTests','exDaily'].forEach(k=>{if($(k))$(k).checked=oldExportState[k]??true});$('exportExcel').onclick=()=>SERVICES.reports.exportExcel();$('exportCSV').onclick=()=>SERVICES.reports.exportCSV();$('exportPDF').onclick=()=>SERVICES.reports.printPDF();$('exportDailyWeekPDF').onclick=()=>SERVICES.reports.printSevenDailyPDFs();$('exportJSON').onclick=()=>SERVICES.reports.exportBackup();$('reportOpenReview')?.addEventListener('click',()=>SERVICES.navigation?.setTab?.('review'));
 };$('reportFrom').onchange=refresh;$('reportTo').onchange=refresh;$('reportSubject').onchange=refresh;panel.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{let d=b.dataset.period;$('reportTo').value=today();$('reportFrom').value=d==='all'?'2020-01-01':d==='month'?`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-01`:addDays(today(),-(Number(d)-1));panel.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('active',x===b));refresh()});
 refresh();
}

  function render(){
    if(!SERVICES || !SERVICES.reports || !panel){
      if(panel) panel.innerHTML='<section class="os-card" role="alert">سرویس گزارش‌ها در دسترس نیست. صفحه را تازه‌سازی کن.</section>';
      return false;
    }
    renderReports();
    return true;
  }
  window.StudyOSReportsModuleV172=Object.freeze({version:'172.0.0',render});
})();
