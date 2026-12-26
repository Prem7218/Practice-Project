const db = require('../utils/sequelizeDB');
const migration = require('../migrations/20261226000100-loopdesk-tasks');

async function migrate() {
  const tables = Object.values(require('../models/relations/relationModels'));
  const qi = db.getQueryInterface();
  const names = new Set((await qi.showAllTables()).map(n => n.toLowerCase()));
  const present = tables.filter(m => names.has(m.tableName.toLowerCase()));
  if (names.size === 0) {
    for (const model of tables) await model.sync();
  } else if (present.length !== tables.length) {
    throw new Error('Expected an empty database or all six chat tables. Check the target and restore incomplete schema first.');
  }
  for (const model of tables) {
    const columns = await qi.describeTable(model.tableName);
    for (const key of Object.keys(model.rawAttributes)) {
      if (!Object.hasOwn(columns,key)) throw new Error('Missing baseline column ' + model.tableName + '.' + key);
    }
  }
  if (names.has('task') !== names.has('taskevent')) throw new Error('Partial task migration. Inspect schema before retry.');
  if (!names.has('task')) await migration.up(qi);
  for (const model of Object.values(require('../models/tasks'))) {
    await model.findOne({raw:true});
  }
}

module.exports = migrate;
if (require.main === module) {
  migrate().then(() => console.log('LoopDesk schema ready.'))
    .catch(e => { console.error(e.original?.code || e.message); process.exitCode = 1; })
    .finally(() => db.close());
}
