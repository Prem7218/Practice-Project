const db = require('./sequelizeDB');
const { port, mode } = require('../config/settings')();

module.exports = async server => {
  await db.authenticate();
  // Schema changes are explicit, never run on app startup.
  await db.query('SELECT taskId FROM Task LIMIT 0');
  await db.query('SELECT eventId FROM TaskEvent LIMIT 0');
  server.listen(port, mode === 'production' ? '0.0.0.0' : '127.0.0.1',
    () => console.log('LoopDesk listening on port', port));
};
