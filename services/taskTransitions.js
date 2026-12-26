const { TaskError, valid, exact, positive, deadline } = require('./taskPolicy');
const { timing } = require('./taskTime');

const ownerActions = ['accept','decline','block','unblock','complete','propose'];
const requesterActions = ['approve','reject','followUp'];
const clearProposal = { proposedDueAt:null, proposedZone:null };

function parseAction(taskId, body) {
  valid(positive(body?.expectedVersion));
  const {action, expectedVersion} = body;
  valid(ownerActions.includes(action) || requesterActions.includes(action));
  const fields = ['action','expectedVersion'];
  const command = {taskId,action,expectedVersion};
  if (action === 'propose') {
    exact(body,[...fields,'deadline']);
    command.deadline = deadline(body.deadline);
  } else if (action === 'block' || action === 'followUp' ||
             (action === 'complete' && Object.hasOwn(body,'note'))) {
    exact(body,[...fields,'note']);
    valid(typeof body.note === 'string' && body.note.trim() && Array.from(body.note.trim()).length <= 1000,
      'Enter a note of 1 to 1,000 characters.');
    command.note = body.note.trim();
  } else exact(body,fields);
  return command;
}

function actions(task, actorId, now) {
  if (task.state === 'PENDING') {
    return actorId === task.ownerId && now < task.dueAt ? ['accept','decline'] : [];
  }
  if (!['ACTIVE','BLOCKED'].includes(task.state)) return [];
  if (actorId === task.ownerId) {
    const result = [task.state === 'BLOCKED' ? 'unblock' : 'block','complete'];
    if (!task.proposedDueAt) result.push('propose');
    return result;
  }
  if (actorId !== task.requesterId) return [];
  if (task.proposedDueAt) return task.proposedDueAt > now ? ['approve','reject'] : ['reject'];
  return timing(task,now).ready ? ['followUp'] : [];
}

function conflict(code,message) { throw new TaskError(409,code,message); }

// Called on the locked, authorized snapshot. Keep command inputs separate from audit details.
function transition(task, actorId, command, now) {
  const {action, expectedVersion} = command;
  const allowedActor = ownerActions.includes(action) ? task.ownerId : task.requesterId;
  if (actorId !== allowedActor) throw new TaskError(403,'ACTION_FORBIDDEN','This action belongs to the other participant.');
  if (task.version !== expectedVersion) conflict('STALE_VERSION','This task changed. Review its latest details.');
  if (!actions(task,actorId,now).includes(action)) {
    if (action === 'propose' && task.proposedDueAt) conflict('PROPOSAL_EXISTS','A deadline request is already pending.');
    if (action === 'followUp') {
      const {overdue,nextEligibleAt} = timing(task,now);
      if (overdue && nextEligibleAt && now < nextEligibleAt) {
        const error = new TaskError(429,'COOLDOWN','A follow-up was already sent in the last 24 hours.');
        error.retryAt = nextEligibleAt;
        throw error;
      }
    }
    conflict('INVALID_STATE','This action is no longer available.');
  }

  switch (action) {
    case 'accept': return {state:'ACTIVE'};
    case 'decline': return {state:'DECLINED'};
    case 'followUp': return {lastFollowUpAt:now};
    case 'block': return {state:'BLOCKED'};
    case 'unblock': return {state:'ACTIVE'};
    case 'complete': return {state:'COMPLETED', ...clearProposal};
    case 'propose': {
      const proposedDueAt = new Date(command.deadline.at);
      valid(proposedDueAt > now && proposedDueAt > task.dueAt,
        'Choose a future time later than the current deadline.');
      return {proposedDueAt,proposedZone:command.deadline.zone};
    }
    case 'approve': return {dueAt:task.proposedDueAt,dueZone:task.proposedZone,...clearProposal};
    case 'reject': return clearProposal;
  }
}
module.exports = {parseAction,actions,transition};
