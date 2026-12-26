import { setupChanges, deadlineLabel, changeLabels } from './taskChanges.js';
const byId = id => document.getElementById(id);
const proposal = byId('proposal');
const form = byId('proposalForm');
const owner = byId('taskOwner');
const zone = byId('taskZone');
const due = byId('taskDue');
const offset = byId('taskOffset');
const submit = byId('submitProposal');
const status = byId('proposalStatus');
const work = byId('workPanel');
const list = byId('workList');
const notice = byId('workStatus');
const bucket = byId('workBucket');
const role = byId('workRole');
const more = byId('moreWork');
let source, lastAttempt, cursor;
let request = 0, pickerRequest = 0;
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
for (const name of new Set([localZone,'UTC',...Intl.supportedValuesOf('timeZone')])) {
  zone.add(new Option(name,name));
}
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => button.closest('dialog').close();
}

async function api(path, body, key) {
  const res = await fetch('/api/v1/tasks'+path, body ? {
    method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify(body)
  } : {});
  const result = await res.json();
  if (!res.ok) {
    const error = new Error(result.error?.message || 'Unable to load work.');
    error.status = res.status;
    error.retryAt = result.error?.retryAt;
    throw error;
  }
  if (result.data?.counts) result.data.serverNow = result.serverNow;
  return result.data;
}

function failure(e) {
  return e.status ? e.message : 'Connection lost. Retry to check the result.';
}

// Sample both sides of a local clock transition, then round-trip each possible instant.
function times(wall=due.value,zoneName=zone.value) {
  if (!wall) return [];
  const fmt = new Intl.DateTimeFormat('sv-SE',{timeZone:zoneName,year:'numeric',month:'2-digit',
    day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'});
  const base = Date.parse(wall+'Z');
  const options = new Set();
  for (const delta of [-86400000,0,86400000]) {
    const name = fmt.formatToParts(base+delta).find(p=>p.type==='timeZoneName').value;
    const suffix = name.slice(3).replace('−','-') || '+00:00';
    const at = wall+':00'+suffix;
    const instant = Date.parse(at);
    if (!Number.isFinite(instant)) continue;
    const parts = Object.fromEntries(fmt.formatToParts(instant).map(p=>[p.type,p.value]));
    if ([parts.year,parts.month,parts.day].join('-')+'T'+parts.hour+':'+parts.minute === wall) options.add(at);
  }
  return [...options];
}
function refreshOffsets() {
  const choices = times();
  offset.replaceChildren();
  if (choices.length>1) offset.add(new Option('Select an offset',''));
  for (const at of choices) offset.add(new Option('UTC'+at.slice(-6),at));
  byId('offsetLabel').hidden = choices.length<2;
  due.setCustomValidity(due.value && !choices.length ? 'This time does not exist in the selected zone.' : '');
  preview();
}
function preview() {
  const at = offset.value;
  const text = byId('proposalPreview');
  text.textContent = !at ? 'Select a valid deadline and offset.' :
    Date.parse(at)<=Date.now() ? 'Choose a future deadline.' :
    (owner.selectedOptions[0]?.text || 'Choose an owner')+' · '+due.value.replace('T',' ')+
    ' '+zone.value+' (UTC'+at.slice(-6)+') · Your time: '+new Date(at).toLocaleString();
  submit.disabled = !owner.value || !at || Date.parse(at)<=Date.now();
}
zone.onchange = due.oninput = refreshOffsets;
owner.onchange = offset.onchange = preview;
proposal.onclose = () => {
  pickerRequest++;
  form.reset();
  byId('taskSource').textContent = '';
  owner.replaceChildren();
  lastAttempt = null;
};

export async function propose(user,message) {
  const current = ++pickerRequest;
  source = {kind:user.group?'group':'direct',messageId:Number(message.messageId),
    conversationId:user.group ? 'group:'+user.id : user.directConversationId};
  byId('taskSource').textContent = user.name+' · '+message.text.slice(0,240);
  byId('taskTitle').value = message.text.trim().slice(0,120);
  owner.replaceChildren();
  const tomorrow = new Date(Date.now()+86400000);
  due.value = new Date(+tomorrow-tomorrow.getTimezoneOffset()*60000).toISOString().slice(0,16);
  zone.value = localZone;
  refreshOffsets();
  status.textContent = 'Checking access…';
  proposal.showModal();
  try {
    const choices = await api('/eligible?'+new URLSearchParams(source));
    if (current!==pickerRequest || !proposal.open) return;
    if (choices.length>1) owner.add(new Option('Choose an owner',''));
    for (const person of choices) owner.add(new Option(person.name,person.userId));
    status.textContent = choices.length?'':'No other eligible participants.';
    preview();
  } catch(e) {
    if (current!==pickerRequest) return;
    byId('taskSource').textContent = '';
    byId('taskTitle').value = '';
    status.textContent = failure(e)+' Close and reopen to retry.';
  }
}

function freeze(value) {
  for (const element of form.elements) element.disabled=value;
}
proposal.oncancel = event => { if (form.dataset.saving) event.preventDefault(); };
form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled || form.dataset.saving) return;
  const body = {source,ownerId:Number(owner.value),title:byId('taskTitle').value.trim(),
    deadline:{at:offset.value,zone:zone.value}};
  const serialized = JSON.stringify(body);
  if (lastAttempt?.serialized !== serialized) lastAttempt={serialized,key:crypto.randomUUID()};
  form.dataset.saving='yes';
  freeze(true);
  status.textContent='Saving…';
  try {
    await api('',body,lastAttempt.key);
    proposal.close();
    openWork('requester','Proposal sent. Waiting for acceptance.');
  } catch(e) {
    if ([401,404].includes(e.status)) {
      proposal.close();
      openWork('requester',failure(e));
    } else status.textContent=failure(e);
  } finally {
    delete form.dataset.saving;
    freeze(false);
  }
};

function button(label,handler) {
  const el=document.createElement('button');
  el.className='work-button';
  el.textContent=label;
  el.onclick=handler;
  return el;
}
const counters = [...document.querySelectorAll('#workCounts button')];
const thread = byId('privateThread');
const threadStatus = byId('threadStatus');
const events = byId('threadEvents');
const formFollow = byId('followForm');
const note = byId('followNote');
const back = byId('returnToWork');
let navigate, timer, activeThread, refreshThreadTimer;
let loaded = [], restore = null;
const changeDialog=byId('taskChange');
const showChange=setupChanges({api,times,failure,load,zone});
const activityLabels={create:'Proposed the task',accept:'Accepted',decline:'Declined',
  block:'Reported a blocker',unblock:'Cleared the blocker',complete:'Completed the task',
  propose:'Requested an extension',approve:'Approved the extension',reject:'Rejected the extension',
  followUp:'Private follow-up'};
export function registerSourceNavigation(fn) { navigate = fn; }
const dateText = value => new Date(value).toLocaleString(undefined,{
  dateStyle:'medium',timeStyle:'medium'
});
function textElement(tag,text,style='') {
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=style;
  return el;
}
function availability(task) {
  if (task.proposedDeadline) return 'Follow-ups paused during deadline review.';
  if (task.overdue && task.lastFollowUpAt && role.value==='requester' && !task.availableActions.includes('followUp')) {
    return 'Next follow-up · '+dateText(task.nextEligibleAt)+' '+localZone;
  }
  return '';
}
function card(task) {
  const article=document.createElement('article');
  article.dataset.taskId=task.taskId;
  article.dataset.overdue=task.overdue;
  const state=task.overdue ? (task.state==='BLOCKED'?'Blocked · Overdue':'Overdue') : task.state;
  article.append(textElement('span',state,'work-state'),textElement('h3',task.title),
    textElement('p',task.requester.name+' → '+task.owner.name+' · Due '+dateText(task.deadline.at)+' '+localZone));
  if (task.latestOwnerEvent) {
    const latest=task.latestOwnerEvent;
    article.append(textElement('p',task.owner.name+' · '+activityLabels[latest.action]+' · '+dateText(latest.createdAt)));
    if (latest.action==='complete' && latest.note) article.append(textElement('blockquote',latest.note));
  }
  if (task.blocker) {
    article.append(textElement('blockquote',task.blocker.note,'blocker-note'));
  }
  if (task.proposedDeadline) {
    article.append(textElement('blockquote','Requested deadline · '+deadlineLabel(task.proposedDeadline),'review-note'));
  }
  if (task.lastFollowUpAt) article.append(textElement('p','Last follow-up · '+dateText(task.lastFollowUpAt)));
  if (availability(task)) article.append(textElement('p',availability(task),'work-next'));
  const excerpt=document.createElement('blockquote');
  excerpt.hidden=true;
  const reveal=button('Source',async()=>{
    try {
      const detail=await api('/'+task.taskId);
      if (!article.isConnected) return;
      const jump=button('Open in chat',async()=>{
        jump.disabled=true;
        try {
          const current=await api('/'+task.taskId);
          if (!article.isConnected) return;
          const focusSource=await navigate(current.source);
          if (!article.isConnected || !work.open) return;
          restore={taskId:task.taskId,scroll:work.scrollTop,pages:Math.ceil(loaded.length/25)};
          back.hidden=false;
          work.close();
          focusSource();
        } catch(e) {
          if (e.status) load(failure(e));
          else notice.textContent=e.message;
        } finally { jump.disabled=false; }
      });
      excerpt.replaceChildren(textElement('p',detail.sourceExcerpt),jump);
      excerpt.hidden=false;
      jump.focus();
    } catch(e) { load(failure(e)); }
  });
  article.append(reveal,excerpt);
  for (const action of task.availableActions.filter(a=>['accept','decline'].includes(a))) {
    const key=crypto.randomUUID();
    const control=button(action==='accept'?'Accept':'Decline',async()=>{
      const controls=article.querySelectorAll('button');
      controls.forEach(b=>b.disabled=true);
      try {
        await api('/'+task.taskId+'/actions',{action,expectedVersion:task.version},key);
        load(action==='accept'?'Accepted. Find it under Open.':'Declined.');
      } catch(e) {
        if ([401,403,404,409].includes(e.status)) load(failure(e));
        else {
          notice.textContent=failure(e);
          controls.forEach(b=>b.disabled=false);
        }
      }
    });
    article.append(control);
  }
  const activity=button('Private activity',()=>openThread(task));
  activity.classList.add('activity');
  article.append(activity);
  for (const action of ['block','unblock','propose','review','complete']) {
    if (!task.availableActions.includes(action==='review'?'reject':action)) continue;
    const control=button(changeLabels[action],()=>{
      clearTimeout(timer);
      request++;
      showChange(task,action);
    });
    control.dataset.action=action;
    if (action==='review' || action==='complete') control.classList.add('primary');
    article.append(control);
  }
  if (task.availableActions.includes('followUp')) {
    const follow=button('Follow up',()=>openThread(task,true));
    follow.classList.add('primary','follow');
    article.append(follow);
  }
  return article;
}

async function load(message='',append=false,background=false) {
  if (!work.open || thread.open || changeDialog.open) return;
  clearTimeout(timer);
  const current=++request;
  const query=new URLSearchParams({role:role.value,bucket:bucket.value});
  const pages=restore?.pages || (background ? Math.ceil(loaded.length/25) : 1);
  const focus=document.activeElement;
  const selected=restore?.taskId || focus.closest('article')?.dataset.taskId;
  const scroll=restore?.scroll ?? work.scrollTop;
  if (!append && !background) {
    loaded=[];
    list.replaceChildren();
    counters.forEach(b=>b.firstElementChild.textContent='–');
  }
  if (!background) notice.textContent='Loading…';
  more.hidden=true;
  try {
    let data, next=append?cursor:null, delay=60000;
    const rows=append?[...loaded]:[];
    for (let page=0;page<Math.max(1,pages);page++) {
      if (next) query.set('cursor',next);
      data=await api('?'+query);
      if (current!==request || !work.open || thread.open) return;
      rows.push(...data.items);
      if (data.refreshAt) delay=Math.min(delay,Math.max(100,Date.parse(data.refreshAt)-Date.parse(data.serverNow)+30));
      next=data.nextCursor;
      if (!next) break;
    }
    counters.forEach(b=>{
      b.firstElementChild.textContent=data.counts[b.dataset.bucket];
      b.setAttribute('aria-pressed',String(bucket.value===b.dataset.bucket));
    });
    if (!background || JSON.stringify(rows)!==JSON.stringify(loaded)) {
      const oldLength=loaded.length;
      loaded=rows;
      list.replaceChildren(...rows.map(card));
      const target=append?list.children[oldLength]:[...list.children].find(el=>el.dataset.taskId===selected);
      if (target) target.querySelector('button').focus({preventScroll:!append});
      if (restore || background) work.scrollTop=scroll;
      restore=null;
    }
    cursor=next;
    more.hidden=!cursor;
    notice.textContent=message || (loaded.length ? (bucket.value==='overdue'?'Oldest deadline first':'') :
      'No '+(bucket.value==='pending'?'pending invitations':bucket.value+' tasks')+' in this view.');
    timer=setTimeout(()=>load('',false,true),delay);
  } catch(e) {
    if (current!==request) return;
    loaded=[];
    counters.forEach(b=>b.firstElementChild.textContent='–');
    notice.textContent=failure(e);
    list.replaceChildren(button('Retry',()=>load()));
  }
}
function openWork(as,message) {
  back.hidden=true;
  restore=null;
  role.value=as;
  bucket.value='pending';
  work.showModal();
  load(message);
}
work.onclose=()=>{clearTimeout(timer);request++;loaded=[];list.replaceChildren();};
byId('openWork').onclick=()=>openWork('owner');
back.onclick=()=>{
  back.hidden=true;
  work.showModal();
  load();
};
role.onchange=bucket.onchange=()=>load();
for (const b of counters) b.onclick=()=>{bucket.value=b.dataset.bucket;load();};
more.onclick=()=>load('',true);
window.addEventListener('focus',()=>{if(work.open && !thread.open) load('',false,true);});

function lockDraft(busy) {
  for (const control of formFollow.elements) control.disabled=busy;
  byId('closeThread').disabled=busy;
}
async function openThread(task,compose=false) {
  clearTimeout(timer);
  request++;
  const session={task,compose,attempt:null};
  activeThread=session;
  byId('threadTitle').textContent=task.title;
  byId('threadAudience').textContent=compose?'Private message to '+task.owner.name:
    'Only '+task.requester.name+' and '+task.owner.name+' can see this activity.';
  events.replaceChildren();
  note.value=compose?'Could you share an update on “'+task.title+'”?':'';
  formFollow.hidden=true;
  thread.showModal();
  await refreshThread(session);
  if (session===activeThread && !formFollow.hidden) note.focus();
}
function clearThread() {
  clearTimeout(refreshThreadTimer);
  activeThread=null;
  note.value='';
  events.replaceChildren();
  byId('threadTitle').textContent='';
  byId('threadAudience').textContent='';
  threadStatus.replaceChildren();
  formFollow.hidden=true;
}
function threadFailure(session,e) {
  if (session!==activeThread) return;
  if ([401,403,404].includes(e.status)) {
    clearThread();
    loaded=[];
    list.replaceChildren();
    threadStatus.textContent='This task is unavailable or you no longer have access.';
    return;
  }
  threadStatus.textContent=failure(e);
  if (e.retryAt) threadStatus.append(' Next eligible · '+dateText(e.retryAt));
  if ([409,429].includes(e.status)) {
    byId('sendFollow').disabled=true;
    threadStatus.append(button('Review latest',()=>refreshThread(session)));
  } else if (formFollow.hidden) {
    threadStatus.append(button('Retry',()=>refreshThread(session)));
  }
}

async function refreshThread(session,success='') {
  if (!session || session.saving || session.loading) return;
  session.loading=true;
  clearTimeout(refreshThreadTimer);
  threadStatus.textContent='Checking private activity…';
  const path='/'+session.task.taskId;
  try {
    const task=await api(path);
    if (session!==activeThread) return;
    const entries=[];
    let after=0;
    do {
      const data=await api(path+'/events?afterVersion='+after+'&limit=100');
      if (session!==activeThread) return;
      entries.push(...data.items);
      after=data.nextAfterVersion;
    } while (after);
    events.replaceChildren(...entries.map(entry=>{
      const person=entry.actorId===task.requester.userId?task.requester:task.owner;
      const line=textElement('div','','thread-entry');
      line.append(textElement('strong',person.name+' · '+activityLabels[entry.action]),
        textElement('small',dateText(entry.createdAt)+' '+localZone));
      if (entry.note) line.append(textElement('p',entry.note));
      if (entry.previousDeadline) line.append(textElement('p','Original · '+deadlineLabel(entry.previousDeadline)));
      if (entry.deadline) {
        const label={complete:'Pending request closed',reject:'Rejected date',propose:'Requested date'};
        line.append(textElement('p',(label[entry.action] || 'Agreed date')+' · '+deadlineLabel(entry.deadline)));
      }
      return line;
    }));
    events.scrollTop=events.scrollHeight;
    session.task=task;
    const allowed=task.availableActions.includes('followUp');
    formFollow.hidden=!session.compose;
    byId('sendFollow').disabled=!allowed;
    threadStatus.textContent=[success,availability(task) || (session.compose&&!allowed?'Sending is unavailable.':'')].filter(Boolean).join(' ');
    refreshThreadTimer=setTimeout(()=>refreshThread(session),60000);
  } catch(e) {
    byId('sendFollow').disabled=true;
    threadFailure(session,e);
    if (activeThread && !formFollow.hidden) threadStatus.append(button('Retry review',()=>refreshThread(session)));
  } finally { session.loading=false; }
}
note.oninput=()=>note.setCustomValidity('');
formFollow.onsubmit=async event=>{
  event.preventDefault();
  const session=activeThread;
  if (!session || session.saving || session.loading || byId('sendFollow').disabled) return;
  const text=note.value.trim();
  if (!text) {
    note.setCustomValidity('Write an update request first.');
    note.reportValidity();
    return;
  }
  const task=session.task;
  const body={action:'followUp',expectedVersion:task.version,note:text};
  const serialized=JSON.stringify(body);
  if (session.attempt?.serialized!==serialized) session.attempt={serialized,key:crypto.randomUUID()};
  session.saving=true;
  lockDraft(true);
  threadStatus.textContent='Sending privately…';
  try {
    await api('/'+task.taskId+'/actions',body,session.attempt.key);
    session.compose=false;
    session.saving=false;
    formFollow.hidden=true;
    note.value='';
    await refreshThread(session,'Sent privately.');
  } catch(e) {
    session.saving=false;
    lockDraft(false);
    threadFailure(session,e);
    return;
  }
  lockDraft(false);
};
thread.oncancel=e=>{if(activeThread?.saving) e.preventDefault();};
thread.onclose=()=>{clearThread();load('',false,true);};
window.addEventListener('focus',()=>{if(thread.open) refreshThread(activeThread);});
