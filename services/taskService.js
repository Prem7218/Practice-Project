const { isDeepStrictEqual } = require('node:util');
const { QueryTypes, Op } = require('sequelize');
const db = require('../utils/sequelizeDB');
const { AuthCheck } = require('../models/relations/relationModels');
const { Task, TaskEvent } = require('../models/tasks');
const { TaskError, valid, visible, exact, positive, parseSource, deadline, sourceAccess } = require('./taskPolicy');

const taskTime = require('./taskTime');
const { parseAction, actions, transition } = require('./taskTransitions');
function sourceOf(task) {
  return task.directMessageId
    ? {kind:'direct', messageId:task.directMessageId}
    : {kind:'group', messageId:task.groupMessageId};
}
async function authorize(task, actorId, transaction) {
  visible(task && [task.ownerId,task.requesterId].includes(actorId));
  return sourceAccess(sourceOf(task),task.requesterId,task.ownerId,transaction);
}
function receipt(event) {
  const { eventId, taskId, action, version, createdAt } = event;
  return { eventId, taskId, action, version, createdAt };
}
function conflict(code,message) { throw new TaskError(409,code,message); }
function parseCommand(taskId, body) {
  if (taskId) return parseAction(taskId,body);
  exact(body,['source','ownerId','title','deadline']);
  valid(positive(body.ownerId) && typeof body.title === 'string' &&
    body.title.trim() && Array.from(body.title.trim()).length <= 120);
  return { action:'create', source:parseSource(body.source), ownerId:body.ownerId,
    title:body.title.trim(), deadline:deadline(body.deadline) };
}

async function write(actorId, requestKey, taskId, body) {
  const payload = parseCommand(taskId,body);
  const { action } = payload;
  const execute = async transaction => {
    let task;
    if (taskId) {
      task = await Task.findByPk(taskId,{transaction,lock:transaction.LOCK.UPDATE});
      await authorize(task, actorId, transaction);
    } else {
      valid(actorId !== payload.ownerId,'Choose another participant.');
      await sourceAccess(payload.source, actorId, payload.ownerId, transaction);
    }
    const prior = await TaskEvent.findOne({where:{actorId,requestKey},transaction});
    if (prior) {
      const { outcome, ...original } = prior.payload;
      if (!isDeepStrictEqual(original,payload)) conflict('KEY_REUSED','Start a new request.');
      return receipt(prior);
    }
    const now = await taskTime.now(transaction);
    const outcome = {};
    if (!taskId) {
      const dueAt = new Date(payload.deadline.at);
      valid(dueAt > now,'Choose a future deadline.');
      const link = payload.source.kind === 'group' ? 'groupMessageId' : 'directMessageId';
      task = await Task.create({
        requesterId:actorId, ownerId:payload.ownerId, title:payload.title, state:'PENDING',
        [link]:payload.source.messageId, dueAt, dueZone:payload.deadline.zone,
        version:1, createdAt:now, updatedAt:now
      },{transaction});
    } else {
      const changes = transition(task,actorId,payload,now);
      if (['propose','approve','reject'].includes(action)) {
        outcome.previousDeadline = {at:zonedDeadline(task.dueAt,task.dueZone),zone:task.dueZone};
      }
      if (task.proposedDueAt && ['approve','reject','complete'].includes(action)) {
        outcome.deadline = {at:zonedDeadline(task.proposedDueAt,task.proposedZone),zone:task.proposedZone};
      }
      await task.update({...changes,version:task.version+1,updatedAt:now},{transaction});
    }
    const event = await TaskEvent.create({taskId:task.taskId,version:task.version,actorId,
      requestKey,action,payload:{...payload,outcome},createdAt:now},{transaction});
    return receipt(event);
  };
  try { return await db.transaction(execute); }
  catch (error) {
    // Concurrent creates can both see an unused key. Roll back the loser before replay.
    if (!['ER_DUP_ENTRY','ER_LOCK_DEADLOCK'].includes(error.original?.code)) throw error;
    return db.transaction(execute);
  }
}

function summary(task, actorId, now, access, people, activity) {
  const pending = task.state === 'PENDING';
  const state = pending && task.dueAt <= now ? 'EXPIRED' : task.state;
  const {overdue, nextEligibleAt} = taskTime.timing(task,now);
  const availableActions = actions(task,actorId,now);
  const owner = people.get(task.ownerId);
  const requester = people.get(task.requesterId);
  const source = {...sourceOf(task),conversationId:access.conversationId};
  return { taskId:task.taskId, title:task.title, version:task.version, state, source, owner, requester,
    deadline:{at:zonedDeadline(task.dueAt,task.dueZone),zone:task.dueZone}, overdue,
    proposedDeadline:task.proposedDueAt ? {at:zonedDeadline(task.proposedDueAt,task.proposedZone),zone:task.proposedZone} : null,
    lastFollowUpAt:task.lastFollowUpAt, nextEligibleAt, latestOwnerEvent:activity?.latest || null,
    blocker:state==='BLOCKED' ? activity?.blocker || null : null,
    availableActions,
    createdAt:task.createdAt,updatedAt:task.updatedAt };
}
function zonedDeadline(date,zone) {
  const formatter = new Intl.DateTimeFormat('en-GB',{timeZone:zone,timeZoneName:'longOffset'});
  const suffix = formatter.formatToParts(date).find(p=>p.type==='timeZoneName').value.slice(3);
  if (!suffix || suffix==='+00:00') return date.toISOString();
  const minutes = (Number(suffix.slice(1,3))*60 + Number(suffix.slice(4))) * (suffix[0]==='-'?-1:1);
  return new Date(+date+minutes*60000).toISOString().slice(0,-1)+suffix;
}
async function loadPeople(tasks,transaction) {
  const ids = [...new Set(tasks.flatMap(t=>[t.requesterId,t.ownerId]))];
  const rows = await AuthCheck.findAll({where:{userId:ids},attributes:['userId','name'],raw:true,transaction});
  return new Map(rows.map(p=>[p.userId,p]));
}
function publicEvent(event) {
  const {deadline,note,outcome} = event.payload;
  return {...receipt(event),actorId:event.actorId,note,
    deadline:deadline || outcome?.deadline,previousDeadline:outcome?.previousDeadline};
}
async function ownerEvents(tasks,transaction) {
  const ids=tasks.filter(t=>t.version>=2).map(t=>t.taskId);
  if (!ids.length) return new Map();
  // An extension request can be newer than a still-active blocker.
  const versions=await db.query(`SELECT e.taskId, MAX(e.version) AS latest,
      MAX(CASE WHEN e.action='block' THEN e.version END) AS blocker
    FROM TaskEvent e JOIN Task t ON t.taskId=e.taskId AND e.actorId=t.ownerId
    WHERE e.taskId IN (:ids) GROUP BY e.taskId`,
    {transaction,type:QueryTypes.SELECT,replacements:{ids}});
  if (!versions.length) return new Map();
  const where = {[Op.or]:versions.map(({taskId,latest,blocker})=>({
    taskId,version:blocker ? [latest,blocker] : [latest]
  }))};
  const rows=await TaskEvent.findAll({where,transaction,order:[['version','ASC']]});
  const result=new Map();
  for (const row of rows) {
    const entry=result.get(row.taskId) || {};
    entry.latest=publicEvent(row);
    if (row.action==='block') entry.blocker=entry.latest;
    result.set(row.taskId,entry);
  }
  return result;
}
async function detail(actorId, taskId) {
  return db.transaction(async transaction => {
    const task = await Task.findByPk(taskId,{transaction,lock:transaction.LOCK.SHARE});
    const access = await authorize(task,actorId,transaction);
    const events=await ownerEvents([task],transaction);
    return {...summary(task,actorId,await taskTime.now(transaction),access,await loadPeople([task],transaction),events.get(task.taskId)),
      sourceExcerpt:access.excerpt};
  });
}

async function list(actorId, {role,bucket='open',limit='25',cursor}) {
  valid(['owner','requester'].includes(role) && ['pending','open','closed','overdue'].includes(bucket));
  valid(typeof limit === 'string' && /^[1-9]\d{0,2}$/.test(limit) && +limit<=100);
  const closed = bucket === 'closed';
  const sort = closed ? 'updatedAt' : 'dueAt';
  const direction = closed ? 'DESC' : 'ASC';
  const compare = closed ? '<' : '>';
  const prefix = [actorId,role,bucket].join('/');
  let after;
  if (cursor !== undefined) {
    try { after = JSON.parse(Buffer.from(cursor,'base64url').toString()); } catch { valid(false); }
    valid(after?.scope===prefix && typeof after.id==='string' && /^[0-9a-f-]{36}$/.test(after.id)
      && typeof after.time==='string' && Number.isFinite(Date.parse(after.time)));
  }
  return db.transaction(async transaction => {
    const now = await taskTime.now(transaction);
    const filters = {
      pending:"t.state='PENDING' AND t.dueAt > :now",
      closed:"t.state IN ('DECLINED','COMPLETED') OR (t.state='PENDING' AND t.dueAt <= :now)",
      open:"t.state IN ('ACTIVE','BLOCKED')",
      overdue:"t.state IN ('ACTIVE','BLOCKED') AND t.dueAt < :now"
    };
    // Apply source grants before pagination. Neither membership nor a numeric message ID alone suffices.
    // Sequelize raw replacements otherwise format dates in the machine's local timezone.
    const utc = value => new Date(value).toISOString().slice(0,23).replace('T',' ');
    const visibleTasks = `FROM Task t
      LEFT JOIN UserChatting d ON d.messageId=t.directMessageId
      LEFT JOIN GroupMessage g ON g.messageId=t.groupMessageId
      LEFT JOIN GroupMember a ON a.groupId=g.groupId AND a.userId=t.requesterId
      LEFT JOIN GroupMember b ON b.groupId=g.groupId AND b.userId=t.ownerId
      WHERE t.${role}Id=:actorId AND (
        (d.senderId=t.requesterId AND d.receiverId=t.ownerId) OR
        (d.receiverId=t.requesterId AND d.senderId=t.ownerId) OR
        (a.joinedAt<=g.createdAt AND b.joinedAt<=g.createdAt))`;
    const [totals] = await db.query(`SELECT
      COUNT(CASE WHEN ${filters.overdue} THEN 1 END) AS overdue,
      COUNT(CASE WHEN ${filters.pending} THEN 1 END) AS pending,
      COUNT(CASE WHEN ${filters.open} THEN 1 END) AS active,
      MIN(CASE WHEN ${filters.pending} THEN t.dueAt END) AS expiry,
      MIN(CASE WHEN ${filters.open} AND t.dueAt >= :now THEN t.dueAt END) AS upcoming
      ${visibleTasks}`,{transaction,type:QueryTypes.SELECT,replacements:{actorId,now:utc(now)}});
    const rows = await db.query(`SELECT t.*, g.groupId ${visibleTasks} AND (${filters[bucket]})
      ${after ? `AND (t.${sort},t.taskId) ${compare} (CAST(:time AS DATETIME(3)),:id)` : ''}
      ORDER BY t.${sort} ${direction},t.taskId ${direction} LIMIT :count`,
      {transaction,type:QueryTypes.SELECT,replacements:{actorId,now:utc(now),count:+limit+1,
        time:after && utc(after.time),id:after?.id}});
    const page = rows.slice(0,+limit);
    const people = await loadPeople(page,transaction);
    const events = await ownerEvents(page,transaction);
    const items = page.map(t => {
      const conversationId = t.groupId ? 'group:'+t.groupId :
        'direct:'+ [t.ownerId,t.requesterId].sort((a,b)=>a-b).join(':');
      return summary(t,actorId,now,{conversationId},people,events.get(t.taskId));
    });
    const last = page.at(-1);
    const nextCursor = rows.length > page.length ? Buffer.from(JSON.stringify({
      scope:prefix,time:last[sort],id:last.taskId
    })).toString('base64url') : null;
    const boundaries = [totals.expiry && +new Date(totals.expiry),
      totals.upcoming && +new Date(totals.upcoming)+1,
      ...page.map(task=>task.proposedDueAt && +task.proposedDueAt),
      ...items.map(item=>item.nextEligibleAt && +item.nextEligibleAt)].filter(t=>t>+now);
    return {items,nextCursor,counts:{overdue:Number(totals.overdue),pending:Number(totals.pending),open:Number(totals.active)},
      refreshAt:boundaries.length ? new Date(Math.min(...boundaries)) : null,asOf:now};
  });
}
async function history(actorId,taskId,{afterVersion='0',limit='25'}) {
  valid(typeof afterVersion==='string' && /^\d{1,9}$/.test(afterVersion) &&
    typeof limit==='string' && /^[1-9]\d{0,2}$/.test(limit) && +limit<=100);
  return db.transaction(async transaction => {
    const task=await Task.findByPk(taskId,{transaction,lock:transaction.LOCK.SHARE});
    await authorize(task,actorId,transaction);
    const events=await TaskEvent.findAll({where:{taskId,version:{[Op.gt]:+afterVersion}},
      order:[['version','ASC']],limit:+limit+1,transaction});
    const items=events.slice(0,+limit).map(publicEvent);
    return {items,nextAfterVersion:events.length>items.length ? items.at(-1).version : null};
  });
}
module.exports = {write,list,detail,history};
