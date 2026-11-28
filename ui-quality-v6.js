/* UI Quality v6 — safer task actions and inline validation. Additive UI layer only. */
(()=>{
  'use strict';
  if(window.__studyOsUiQualityV6)return;
  window.__studyOsUiQualityV6=true;

  const stop=(ev)=>{ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();};
  const addError=(inputId,errorId,text)=>{
    const input=document.getElementById(inputId);
    if(!input)return null;
    let error=document.getElementById(errorId);
    if(!error){
      error=document.createElement('small');
      error.id=errorId;
      error.className='ui-v6-inline-error';
      error.setAttribute('role','status');
      error.setAttribute('aria-live','polite');
      input.insertAdjacentElement('afterend',error);
      input.setAttribute('aria-describedby',errorId);
    }
    error.textContent=text||'';
    error.hidden=!text;
    input.setAttribute('aria-invalid',String(!!text));
    return {input,error};
  };

  function enhanceTaskTitle(){
    const input=document.getElementById('customTaskTitle');
    if(!input)return;
    input.setAttribute('aria-required','true');
    input.setAttribute('aria-describedby','customTaskTitleErrorV6');
    let error=document.getElementById('customTaskTitleErrorV6');
    if(!error){
      error=document.createElement('small');
      error.id='customTaskTitleErrorV6';error.className='ui-v6-inline-error';
      error.setAttribute('role','status');error.setAttribute('aria-live','polite');error.hidden=true;
      input.insertAdjacentElement('afterend',error);
    }
    // MutationObserver may re-run after an error is shown. Preserve the real
    // validation state instead of resetting aria-invalid on every DOM update.
    input.setAttribute('aria-invalid',String(!error.hidden&&!!error.textContent.trim()));
  }

  function enhancePlanTitle(){
    const input=document.getElementById('planCustomTitle');
    if(!input)return;
    input.setAttribute('aria-describedby','planCustomTitleErrorV6');
    let error=document.getElementById('planCustomTitleErrorV6');
    if(!error){
      error=document.createElement('small');
      error.id='planCustomTitleErrorV6';error.className='ui-v6-inline-error';
      error.setAttribute('role','status');error.setAttribute('aria-live','polite');error.hidden=true;
      input.insertAdjacentElement('afterend',error);
    }
    input.setAttribute('aria-invalid',String(!error.hidden&&!!error.textContent.trim()));
  }

  function sync(){enhanceTaskTitle();enhancePlanTitle();}
  sync();
  const observer=new MutationObserver(sync);
  if(document.body)observer.observe(document.body,{childList:true,subtree:true});

  document.addEventListener('click',(ev)=>{
    const taskSave=ev.target.closest('#customTaskSave');
    if(taskSave){
      const input=document.getElementById('customTaskTitle');
      if(input&&!input.value.trim()){
        const parts=addError('customTaskTitle','customTaskTitleErrorV6','عنوان کار را بنویس.');
        stop(ev);parts?.input.focus();return;
      }
      const e=document.getElementById('customTaskTitleErrorV6');if(e)e.hidden=true;
      input?.setAttribute('aria-invalid','false');
    }

    const planSave=ev.target.closest('#planSave');
    if(planSave&&document.getElementById('planKind')?.value==='other'){
      const input=document.getElementById('planCustomTitle');
      if(input&&!input.value.trim()){
        const parts=addError('planCustomTitle','planCustomTitleErrorV6','عنوان فعالیت را وارد کن.');
        stop(ev);parts?.input.focus();return;
      }
      const e=document.getElementById('planCustomTitleErrorV6');if(e)e.hidden=true;
      input?.setAttribute('aria-invalid','false');
    }

    const taskDelete=ev.target.closest('#taskV51List [data-task-delete]');
    if(taskDelete&&!confirm('این کار از فهرست امروز حذف شود؟')){stop(ev);return;}

    const clearDone=ev.target.closest('#taskV51List ~ * [data-clear-done], #sPanel [data-clear-done]');
    if(clearDone){
      const doneCount=document.querySelectorAll('#taskV51List [data-task-done]:checked').length;
      if(doneCount&&!confirm(`تعداد ${doneCount} کار انجام‌شده حذف شوند؟`)){stop(ev);return;}
    }
  },true);

  document.addEventListener('input',(ev)=>{
    if(ev.target?.id==='customTaskTitle'){
      const e=document.getElementById('customTaskTitleErrorV6');if(e)e.hidden=true;
      ev.target.setAttribute('aria-invalid','false');
    }
    if(ev.target?.id==='planCustomTitle'){
      const e=document.getElementById('planCustomTitleErrorV6');if(e)e.hidden=true;
      ev.target.setAttribute('aria-invalid','false');
    }
  },true);
  document.addEventListener('change',(ev)=>{
    if(ev.target?.id==='planKind'){
      const input=document.getElementById('planCustomTitle');
      if(input){const required=ev.target.value==='other';input.setAttribute('aria-required',String(required));if(!required){const e=document.getElementById('planCustomTitleErrorV6');if(e)e.hidden=true;input.setAttribute('aria-invalid','false');}}
    }
  },true);
})();
