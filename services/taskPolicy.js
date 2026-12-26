const { Op } = require('sequelize');
const { AuthCheck, UserChatting, GroupMember, GroupMessage } = require('../models/relations/relationModels');

class TaskError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
function valid(condition, message = 'Check the proposal fields.') {
  if (!condition) throw new TaskError(422, 'VALIDATION', message);
}
function visible(condition) {
  if (!condition) throw new TaskError(404, 'NOT_FOUND', 'This item is unavailable.');
}
function exact(obj, keys) {
  valid(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k)));
}
function positive(n) { return Number.isInteger(n) && n > 0 && n <= 2147483647; }

function parseSource(value) {
  exact(value,['kind','conversationId','messageId']);
  const { kind, conversationId, messageId } = value;
  valid(['direct','group'].includes(kind) && positive(messageId) &&
    typeof conversationId === 'string' && conversationId.length > 0 && conversationId.length <= 40);
  return { kind, conversationId, messageId };
}

function deadline(value) {
  exact(value,['at','zone']);
  const { at, zone } = value;
  valid(typeof zone === 'string' && /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(zone) && zone.length <= 64);
  valid(typeof at === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?(Z|[+-]\d\d:\d\d)$/.test(at));
  const date = new Date(at);
  valid(Number.isFinite(+date) && date.getUTCFullYear() <= 9999);
  let parts;
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit',
      hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
    }).formatToParts(date).map(p => [p.type,p.value]));
  } catch { valid(false, 'Choose a valid time zone.'); }
  const {year,month,day,hour,minute,second} = parts;
  valid(at.slice(0,19) === year+'-'+month+'-'+day+'T'+hour+':'+minute+':'+second,
    'Check the time and UTC offset for this zone.');
  return { at, zone };
}

// Resolve the stored source before disclosing names. Lock both grants for writes.
async function sourceAccess(source, actorId, ownerId, transaction) {
  const direct = source.kind === 'direct';
  const Model = direct ? UserChatting : GroupMessage;
  const options = { transaction, lock:transaction.LOCK.SHARE };
  const row = await Model.findByPk(source.messageId, options);
  visible(row);
  let ids, conversationId;
  if (direct) {
    ids = [row.senderId,row.receiverId].sort((a,b) => a-b);
    conversationId = 'direct:' + ids.join(':');
  } else {
    conversationId = 'group:' + row.groupId;
    const where = { groupId:row.groupId, joinedAt:{[Op.lte]:row.createdAt} };
    if (ownerId) where.userId = [actorId,ownerId];
    const members = await GroupMember.findAll({ ...options, where,
      attributes:['userId'], order:[['userId','ASC']] });
    ids = members.map(m => m.userId);
  }
  visible(ids.includes(actorId) && (!ownerId || ids.includes(ownerId)) &&
    (!source.conversationId || source.conversationId === conversationId));
  return { ids, conversationId, excerpt:Array.from(row.message).slice(0,240).join('') };
}

async function eligible(source, actorId, transaction) {
  const { ids } = await sourceAccess(source,actorId,null,transaction);
  return AuthCheck.findAll({ where:{userId:ids.filter(id => id !== actorId)},
    attributes:['userId','name'], order:[['name','ASC']], transaction, raw:true });
}

module.exports = { TaskError, valid, visible, exact, positive, parseSource, deadline, sourceAccess, eligible };
