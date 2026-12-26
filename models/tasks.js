const { DataTypes: T } = require('sequelize');
const db = require('../utils/sequelizeDB');
const { AuthCheck, UserChatting, GroupMessage } = require('./relations/relationModels');
const required = type => ({ type, allowNull:false });
const id = () => ({ type:T.UUID, primaryKey:true, defaultValue:T.UUIDV4 });
const Task = db.define('Task', {
  taskId:id(), requesterId:required(T.INTEGER), ownerId:required(T.INTEGER),
  directMessageId:T.INTEGER, groupMessageId:T.INTEGER,
  title:required(T.STRING(120)), state:required(T.STRING(16)),
  dueAt:required(T.DATE(3)), dueZone:required(T.STRING(64)),
  proposedDueAt:T.DATE(3), proposedZone:T.STRING(64), lastFollowUpAt:T.DATE(3),
  version:required(T.INTEGER), createdAt:required(T.DATE(3)), updatedAt:required(T.DATE(3))
}, { tableName:'Task', timestamps:false });

const TaskEvent = db.define('TaskEvent', {
  eventId:id(), taskId:required(T.UUID), actorId:required(T.INTEGER),
  version:required(T.INTEGER), requestKey:required(T.UUID),
  action:required(T.STRING(24)), payload:required(T.JSON), createdAt:required(T.DATE(3))
}, { tableName:'TaskEvent', timestamps:false });

for (const [as, model, foreignKey] of [
  ['requester',AuthCheck,'requesterId'], ['owner',AuthCheck,'ownerId'],
  ['directSource',UserChatting,'directMessageId'], ['groupSource',GroupMessage,'groupMessageId']
]) Task.belongsTo(model, { as, foreignKey, onDelete:'RESTRICT' });
Task.hasMany(TaskEvent,{as:'events',foreignKey:'taskId',onDelete:'RESTRICT'});
TaskEvent.belongsTo(Task,{foreignKey:'taskId',onDelete:'RESTRICT'});
TaskEvent.belongsTo(AuthCheck,{as:'actor',foreignKey:'actorId',onDelete:'RESTRICT'});
module.exports = { Task, TaskEvent };
