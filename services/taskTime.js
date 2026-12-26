const { QueryTypes } = require('sequelize');
const db = require('../utils/sequelizeDB');

// Read time after acquiring locks. The test suite substitutes this method in-process.
async function now(transaction) {
  const [row] = await db.query('SELECT UTC_TIMESTAMP(3) AS instant', { transaction,type:QueryTypes.SELECT });
  return new Date(row.instant);
}

function timing(task, instant) {
  const open = task.state === 'ACTIVE' || task.state === 'BLOCKED';
  const overdue = open && instant > task.dueAt;
  const nextEligibleAt = open && !task.proposedDueAt
    ? new Date(Math.max(+task.dueAt + 1, task.lastFollowUpAt ? +task.lastFollowUpAt + 86400000 : 0))
    : null;
  return { overdue, nextEligibleAt, ready:Boolean(overdue && nextEligibleAt && instant >= nextEligibleAt) };
}
module.exports = {now,timing};
