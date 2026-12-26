const byId = id => document.getElementById(id);

export const changeLabels = {
  block:'Report blocker', unblock:'Clear blocker', complete:'Complete task',
  propose:'Request extension', review:'Review deadline'
};
const success = {
  block:'Blocker reported.', unblock:'Blocker cleared.',
  complete:'Task completed. Find it under Closed.',
  propose:'Extension requested. The agreed deadline is unchanged.',
  approve:'Deadline updated. Find the task under Open.',
  reject:'Extension rejected. The agreed deadline is unchanged.'
};

export function deadlineLabel(deadline) {
  const formatted = new Date(deadline.at).toLocaleString(undefined,{
    timeZone:deadline.zone,year:'numeric',month:'short',day:'numeric',
    hour:'numeric',minute:'2-digit',timeZoneName:'longOffset'
  });
  return formatted+' · '+deadline.zone;
}

export function setupChanges({api,times,failure,load,zone}) {
  const dialog=byId('taskChange');
  const form=byId('changeForm');
  const note=byId('changeNote');
  const time=byId('extensionTime');
  const region=byId('extensionZone');
  const offset=byId('extensionOffset');
  const submit=byId('saveChange');
  const reject=byId('rejectChange');
  const status=byId('changeStatus');
  const preview=byId('extensionPreview');
  const cancel=form.querySelector('[data-close]');
  for (const item of zone.options) region.add(new Option(item.text,item.value));
  let current, attempt, result, expiryTimer;

  function validateExtension() {
    const at=offset.value;
    const later=Date.parse(at)>Math.max(Date.now(),Date.parse(current.task.deadline.at));
    submit.disabled=!later;
    preview.textContent=later ? 'Requested · '+deadlineLabel({at,zone:region.value}) :
      !at && offset.options.length ? 'Choose one of the two possible offsets.' :
      !at ? 'Select an existing local time in this zone.' :
      'Choose a future time later than the agreed deadline.';
  }
  function refreshTimes() {
    const choices=times(time.value,region.value);
    offset.replaceChildren();
    if (choices.length>1) offset.add(new Option('Choose an offset',''));
    for (const at of choices) offset.add(new Option('UTC'+at.slice(-6),at));
    byId('extensionChoice').hidden=choices.length<2;
    validateExtension();
  }
  time.oninput=region.onchange=refreshTimes;
  offset.onchange=validateExtension;
  note.oninput=()=>note.setCustomValidity('');

  function watchExpiry() {
    if (!current || current.action!=='review') return;
    const remaining=Date.parse(current.task.proposedDeadline.at)-Date.now();
    if (remaining<=0 || !current.task.availableActions.includes('approve')) {
      submit.disabled=true;
      status.textContent='The requested time has passed. Reject this request to allow another.';
    } else expiryTimer=setTimeout(watchExpiry,Math.min(remaining,2147483647));
  }
  function freeze(busy) {
    for (const element of form.elements) element.disabled=busy;
    current.saving=busy;
  }
  dialog.oncancel=event=>{if (current?.saving) event.preventDefault();};
  dialog.onclose=()=>{
    clearTimeout(expiryTimer);
    current=null;
    attempt=null;
    form.reset();
    note.setCustomValidity('');
    for (const id of ['changeTitle','changeParties','agreedDeadline','requestedDeadline','changeExplanation',
      'changeStatus','extensionPreview']) byId(id).textContent='';
    load(result,false,!result);
  };

  form.onsubmit=async event=>{
    event.preventDefault();
    if (!current || current.saving || event.submitter?.disabled) return;
    const {task,action}=current;
    const decision=action==='review' ? (event.submitter===reject?'reject':'approve') : action;
    if (decision==='approve' && submit.disabled) return;
    const body={action:decision,expectedVersion:task.version};
    if (action==='block' || action==='complete') {
      if (action==='block' && !note.value.trim()) {
        note.setCustomValidity('Describe what is blocking this task.');
        note.reportValidity();
        return;
      }
      if (note.value.trim()) body.note=note.value.trim();
    }
    if (action==='propose') {
      validateExtension();
      if (submit.disabled) return;
      body.deadline={at:offset.value,zone:region.value};
    }
    const serialized=JSON.stringify(body);
    if (attempt?.serialized!==serialized) attempt={serialized,key:crypto.randomUUID()};
    freeze(true);
    status.textContent='Saving…';
    try {
      await api('/'+task.taskId+'/actions',body,attempt.key);
      result=success[decision];
      dialog.close();
    } catch (error) {
      freeze(false);
      if ([401,403,404].includes(error.status)) {
        result=failure(error);
        dialog.close();
      } else if (error.status===409) {
        clearTimeout(expiryTimer);
        submit.disabled=reject.disabled=true;
        result='Task refreshed. Review the latest activity.';
        status.textContent=failure(error)+' Close to refresh.';
        cancel.textContent='Close';
      } else {
        status.textContent=failure(error);
        if (action==='review') {
          clearTimeout(expiryTimer);
          watchExpiry();
        }
      }
    }
  };

  return function showChange(task,action) {
    current={task,action};
    result='';
    freeze(false);
    cancel.textContent='Cancel';
    byId('changeHeading').textContent=changeLabels[action];
    byId('changeTitle').textContent=task.title;
    byId('changeParties').textContent=task.requester.name+' → '+task.owner.name;
    byId('agreedDeadline').textContent=deadlineLabel(task.deadline);
    byId('proposedPanel').hidden=!task.proposedDeadline;
    if (task.proposedDeadline) byId('requestedDeadline').textContent=deadlineLabel(task.proposedDeadline);
    const explanations={
      block:'Describe what you need to continue. Only you and the requester can read this note.',
      unblock:'The task will return to active. Its deadline and any pending request will stay in place.',
      complete:'This closes the task permanently and stops follow-ups.'+
        (task.proposedDeadline?' The pending extension will also close.':''),
      propose:'Follow-ups pause while the requester reviews the new deadline. The current date stays agreed until approval.',
      review:'Approval changes the deadline. Rejection keeps the agreed date. Neither action clears a blocker or resets the cooldown.'
    };
    byId('changeExplanation').textContent=explanations[action];
    byId('changeNoteBox').hidden=!['block','complete'].includes(action);
    byId('changeLabel').textContent=action==='block'?'What is blocking this task?':'Completion note (optional)';
    note.required=action==='block';
    byId('extensionFields').hidden=action!=='propose';
    time.required=action==='propose';
    reject.hidden=action!=='review';
    submit.textContent=action==='review'?'Approve deadline':changeLabels[action];
    if (action==='propose') {
      if (![...region.options].some(o=>o.value===task.deadline.zone)) {
        region.add(new Option(task.deadline.zone,task.deadline.zone));
      }
      region.value=task.deadline.zone;
      const defaultDate=new Date(Math.max(Date.now(),Date.parse(task.deadline.at))+86400000);
      const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:region.value,
        year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
      }).formatToParts(defaultDate).map(p=>[p.type,p.value]));
      time.value=parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
      refreshTimes();
    }
    if (action==='review') watchExpiry();
    dialog.showModal();
    if (!byId('changeNoteBox').hidden) note.focus();
    if (action==='propose') time.focus();
  };
}
