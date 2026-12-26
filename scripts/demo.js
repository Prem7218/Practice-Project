// Start a disposable, loopback-only demo without reading application credentials.
const { randomBytes, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { provision, unusedPort } = require('../test/support/mysql');

// A historical fixture makes the first follow-up available immediately.
async function seedOverdue(db) {
  const { UserChatting } = require('../models/relations/relationModels');
  const { Task, TaskEvent } = require('../models/tasks');
  const ago = hours => new Date(Date.now()-hours*3600000);
  const title='Share API documentation';
  const dueAt=ago(3);
  await db.transaction(async transaction => {
    const message = await UserChatting.create({senderId:2,receiverId:1,
      message:'I can share the API documentation by tomorrow afternoon.',createdAt:ago(30)},{transaction});
    const createdAt=ago(29);
    const updatedAt=ago(28);
    const {taskId} = await Task.create({requesterId:1,ownerId:2,directMessageId:message.messageId,
      title,dueAt,dueZone:'UTC',state:'ACTIVE',version:2,createdAt,updatedAt},{transaction});
    const source={kind:'direct',conversationId:'direct:1:2',messageId:message.messageId};
    await TaskEvent.bulkCreate([
      {taskId,actorId:1,requestKey:randomUUID(),action:'create',version:1,createdAt,
        payload:{action:'create',source,title,ownerId:2,deadline:{at:dueAt.toISOString(),zone:'UTC'}}},
      {taskId,actorId:2,requestKey:randomUUID(),action:'accept',version:2,createdAt:updatedAt,
        payload:{action:'accept',taskId,expectedVersion:1}}
    ],{transaction});
  });
}

async function demo() {
  const stop = await provision();
  let db, server, closing;
  function close() {
    return closing ||= (async () => {
      try {
        if (server?.listening) await server.shutdown();
        if (db) await db.close();
      } finally { await stop(); }
    })();
  }
  try {
    const port = await unusedPort();
    process.env.PORT = String(port);
    const origin = process.env.APP_ORIGIN = 'http://127.0.0.1:'+port;
    db = require('../utils/sequelizeDB');
    await require('./migrate')();
    server = require('../server');
    await require('../utils/startServer')(server);
    if (!server.listening) await once(server,'listening');
    const password = randomBytes(12).toString('hex');
    async function post(path,body,cookie='') {
      const response = await fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/json',
        Origin:origin,Cookie:cookie},body:JSON.stringify(body)});
      await response.text();
      if (!response.ok) throw new Error('Demo fixture failed: '+path);
      return response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
    }
    const accounts=[];
    for(const name of ['Dev','Mira']) {
      accounts.push(await post('/signup',{name,email:name.toLowerCase()+'@example.test',phone:'1234567890',password}));
    }
    await seedOverdue(db);
    await post('/chat/messages/1',{message:'I can send the updated demo slides tomorrow.'},accounts[1]);
    if (process.argv.includes('--check')) {
      const response=await fetch(origin+'/api/v1/tasks?role=requester&bucket=overdue',{headers:{Cookie:accounts[0]}});
      const {data}=await response.json();
      if (data?.counts.overdue!==1 || !data.items[0].availableActions.includes('followUp')) {
        throw new Error('Expected a ready follow-up.');
      }
      console.log('Demo startup, seed and overdue eligibility passed.');
      await close();
      return;
    }
    console.log('Open '+origin+' in two separate browser profiles.');
    console.log('Demo accounts: dev@example.test and mira@example.test');
    console.log('As Dev, open Work > Waiting on others > Overdue > Follow up.');
    console.log('Temporary password for this session only:',password);
    console.log('Press Ctrl+C to stop and discard the demo.');
    process.once('SIGINT',close);
    process.once('SIGTERM',close);
  } catch (error) {
    await close();
    throw error;
  }
}
demo().catch(error => {
  console.error('Demo failed:', error.original?.code || error.message);
  process.exitCode=1;
});
