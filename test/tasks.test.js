const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { provision, unusedPort } = require('./support/mysql');

test('isolated LoopDesk database and HTTP workflow', async t => {
  const stop = await provision();
  let server, db;
  t.after(async () => {
    try {
      if (server?.listening) await server.shutdown();
      if (db) await db.close();
    } finally { await stop(); }
  });
  const settings = require('../config/settings');
  assert.throws(()=>settings({...process.env,DB_NAME:'production'}),/Unsafe/);
  assert.throws(()=>settings({...process.env,DB_HOST:'db.example.org'}),/Unsafe/);
  assert.throws(()=>settings({...process.env,JWT_SECRET:process.env.JWT_REFRESH_SECRET}),/distinct/);
  const port = await unusedPort();
  const origin = process.env.APP_ORIGIN = 'http://127.0.0.1:'+port;
  db = require('../utils/sequelizeDB');
  const migrate = require('../scripts/migrate');
  const migration = require('../migrations/20261226000100-loopdesk-tasks');
  server = require('../server');
  const { Task, TaskEvent } = require('../models/tasks');
  const { ChatGroup, GroupMember, UserChatting, GroupMessage } = require('../models/relations/relationModels');
  await migrate();
  await migrate();
  server.listen(port,'127.0.0.1');
  await once(server,'listening');
  const users = [];
  async function http(actor, path, body, expected=200, key=randomUUID(), site=origin) {
    const res = await fetch(origin+path, {method:body?'POST':'GET',headers:{
      'content-type':'application/json',Cookie:users[actor]||'',Origin:site,'Idempotency-Key':key
    },body:body && JSON.stringify(body)});
    const json=await res.json();
    if (Array.isArray(expected)) assert.ok(expected.includes(res.status),JSON.stringify(json));
    else assert.equal(res.status,expected,path+' '+JSON.stringify(json));
    if (path==='/signup') users[actor]=res.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
    return json;
  }
  const api=(actor,path='',...args)=>http(actor,'/api/v1/tasks'+path,...args);
  for (const name of ['Dev','Mira','Sam','Jo']) {
    await http(users.length,'/signup',{name,email:name+'@example.test',phone:'1234567890',password:randomUUID()},201);
  }
  await http(0,'/chat/messages/2',{message:'Direct source'},201);
  const group = await ChatGroup.create({groupName:'Demo',createdBy:1});
  for (const userId of [1,2,3]) await GroupMember.create({groupId:group.groupId,userId,joinedAt:new Date('2020-01-01')});
  await http(0,'/groups/1/messages',{message:'Group source'},201);
  await GroupMember.create({groupId:1,userId:4,joinedAt:new Date('2099-01-01')});
  const direct={kind:'direct',messageId:1,conversationId:'direct:1:2'};
  const groupSource={kind:'group',messageId:1,conversationId:'group:1'};
  const body={source:direct,title:'  Deliver docs  ',ownerId:2,deadline:{at:'2099-01-05T16:00:00+05:30',zone:'Asia/Kolkata'}};
  const options=source=>'/eligible?'+new URLSearchParams(source);
  const pending='?role=owner&bucket=pending';
  await t.test('authentication, origin, visibility, date validation and collisions', async ()=>{
    await api(9,pending,null,401);
    await api(0,'',body,403,randomUUID(),'https://untrusted.example');
    assert.deepEqual((await api(0,options(direct))).data.map(p=>p.userId),[2]);
    assert.deepEqual((await api(0,options(groupSource))).data.map(p=>p.userId),[2,3]);
    await api(2,options(direct),null,404);
    await api(3,options(groupSource),null,404);
    await api(0,'',{...body,ownerId:1},422);
    await api(0,'',{...body,ownerId:3},404);
    await api(0,'',{...body,source:{...direct,conversationId:'direct:1:3'}},404);
    await api(0,'',{...body,source:groupSource,ownerId:4},404);
    await api(0,'',{...body,requesterId:3},422);
    await api(0,'',{...body,title:'  '},422);
    for(const at of ['2020-01-01T00:00:00Z','2099-02-30T00:00:00Z','2099-03-08T02:30:00-05:00']){
      await api(0,'',{...body,deadline:{at,zone:'America/New_York'}},422);
    }
    assert.equal(await Task.count(),0);
  });
  await t.test('concurrent proposal replay, reload, private detail and owner acceptance',async ()=>{
    const key=randomUUID();
    const [a,b]=await Promise.all([api(0,'',body,201,key),api(0,'',body,201,key)]);
    assert.deepEqual(a.data,b.data);
    assert.equal(await Task.count(),1);
    assert.equal(await TaskEvent.count(),1);
    await api(0,'',{...body,title:'Other'},409,key);
    const url='/'+a.data.taskId;
    const view=(await api(1,url)).data;
    assert.equal(view.title,'Deliver docs');
    assert.equal(view.sourceExcerpt,'Direct source');
    assert.equal(view.deadline.at,'2099-01-05T16:00:00.000+05:30');
    assert.equal((await api(1,pending)).data.items.length,1);
    await api(2,url,null,404);
    const accept={action:'accept',expectedVersion:1};
    await api(0,url+'/actions',accept,403);
    const k=randomUUID();
    await api(1,url+'/actions',accept,201,k);
    await api(1,url+'/actions',accept,201,k);
    await api(1,url+'/actions',accept,409);
    const accepted=(await api(0,url)).data;
    assert.equal(accepted.state,'ACTIVE');
    assert.equal(accepted.latestOwnerEvent.action,'accept');
    assert.equal(await TaskEvent.count(),2);
    const events=(await api(0,url+'/events')).data.items;
    assert.deepEqual(events.map(e=>e.action),['create','accept']);
    assert.ok(events.every(e=>!('requestKey' in e) && !('payload' in e)));
  });
  await t.test('group source, decline, expiry, private access and revocation',async ()=>{
    const key=randomUUID();
    const input={...body,source:groupSource};
    const first=(await api(0,'',input,201,key)).data;
    const second=(await api(0,'',input,201)).data;
    const url='/'+first.taskId;
    assert.equal((await api(1,url)).data.sourceExcerpt,'Group source');
    await api(2,url,null,404);
    const page=(await api(1,pending+'&limit=1')).data;
    const more=(await api(1,pending+'&limit=1&cursor='+page.nextCursor)).data;
    assert.notEqual(page.items[0].taskId,more.items[0].taskId);
    await api(1,url+'/actions',{action:'decline',expectedVersion:1},201);
    await Task.update({dueAt:new Date('2020-01-01')},{where:{taskId:second.taskId}});
    assert.equal((await api(1,'/'+second.taskId)).data.state,'EXPIRED');
    await api(1,'/'+second.taskId+'/actions',{action:'accept',expectedVersion:1},409);
    assert.equal((await api(1,'?role=owner&bucket=closed')).data.items.length,2);
    assert.equal((await api(1,'?role=owner&bucket=overdue')).data.items.length,0);
    await GroupMember.destroy({where:{groupId:1,userId:2}});
    await api(0,url,null,404);
    await api(1,url+'/events',null,404);
    await api(0,'',input,404,key);
    assert.equal((await api(0,'?role=requester&bucket=closed')).data.items.length,0);
  });
  if (process.env.LOOPDESK_BROWSER_CHECK === '1') {
    await require('./support/browser')(origin,users);
  }
  await require('./followUps')(t,{api,direct,groupSource,body});
  await t.test('database constraint and rollback preserve both message tables',async ()=>{
    const task=await Task.findOne({where:{directMessageId:1}});
    await assert.rejects(task.update({groupMessageId:1}),e=>e.original?.code==='ER_CHECK_CONSTRAINT_VIOLATED');
    await migration.down(db.getQueryInterface());
    assert.equal(await UserChatting.count(),1);
    assert.equal(await GroupMessage.count(),1);
    await migrate();
    assert.equal(await Task.count(),0);
  });
});
