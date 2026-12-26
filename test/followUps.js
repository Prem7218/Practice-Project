const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const time = require('../services/taskTime');
const { TaskEvent } = require('../models/tasks');
const { GroupMember,GroupMessage,UserChatting } = require('../models/relations/relationModels');

module.exports = async function checkFollowUps(t,{api,direct,groupSource,body}) {
  const due = Date.parse('2030-03-09T17:00:00.000Z');
  const day = 86400000;
  let instant = due-day;
  const clock = t.mock.method(time,'now',async()=>new Date(instant));
  const command = {action:'followUp',expectedVersion:2,note:'  Could you share the docs?  '};
  const list = '?role=requester&bucket=overdue';
  async function create(source,ownerId,at,zone) {
    const receipt = (await api(0,'',{...body,source,ownerId,deadline:{at,zone}},201)).data;
    const url = '/'+receipt.taskId;
    await api(ownerId-1,url+'/actions',{action:'accept',expectedVersion:1},201);
    return url;
  }
  // Sam is a current group member. Add a bystander eligible to see the source only.
  await GroupMember.update({joinedAt:new Date('2020-01-01')},{where:{groupId:1,userId:4}});
  const a = await create(direct,2,'2030-03-09T22:30:00+05:30','Asia/Kolkata');
  const b = await create(groupSource,3,'2030-03-09T12:00:00-05:00','America/New_York');
  const ids = [a.slice(1),b.slice(1)].sort();
  const tasks = async () => (await api(0,list)).data;
  await t.test('two zones, strict due boundary, counts and stable order',async()=>{
    for (const delta of [-1,0,1]) {
      instant=due+delta;
      const data=await tasks();
      const matches=data.items.filter(x=>ids.includes(x.taskId));
      assert.deepEqual(matches.map(x=>x.taskId),delta>0?ids:[]);
      assert.equal(data.counts.overdue,data.items.length);
      if (delta<=0) {
        await api(0,a+'/actions',command,409);
        assert.equal(Date.parse(data.refreshAt),due+1);
      } else {
        assert.deepEqual(matches[0].availableActions,['followUp']);
        assert.ok(matches.every(x=>Date.parse(x.deadline.at)===due));
      }
    }
    const page=(await api(0,list+'&limit=1')).data;
    const next=(await api(0,list+'&limit=1&cursor='+page.nextCursor)).data;
    assert.ok(page.items[0].taskId!==next.items[0].taskId);
  });
  const key=randomUUID();
  await t.test('private group note, replay and offline history without a chat post',async()=>{
    await api(2,b+'/actions',command,403);
    await api(3,b+'/actions',command,404);
    await api(0,b+'/actions',{...command,note:' '},422);
    await api(0,b+'/actions',{...command,note:'x'.repeat(1001)},422);
    const send=()=>api(0,b+'/actions',command,201,key);
    const [first,again]=await Promise.all([send(),send()]);
    assert.deepEqual(first.data,again.data);
    await api(0,b+'/actions',{...command,note:'Changed'},409,key);
    assert.equal((await api(3,b+'/events',null,404)).error.code,'NOT_FOUND');
    assert.equal((await api(3,'?role=owner&bucket=overdue')).data.counts.overdue,0);
    const owner=(await api(2,b+'/events?afterVersion=2')).data.items;
    assert.equal(owner.length,1);
    assert.equal(owner[0].note,command.note.trim());
    assert.equal(owner[0].createdAt,first.data.createdAt);
    assert.deepEqual((await api(0,b+'/events?afterVersion=2')).data.items,owner);
    assert.equal(await GroupMessage.count(),1);
    assert.equal(await UserChatting.count(),1);
  });
  await t.test('race different keys and honor a rolling 24 hours across US daylight saving time',async()=>{
    const race=await Promise.all([0,1].map(()=>api(0,a+'/actions',command,[201,409])));
    assert.equal(race.filter(r=>r.data).length,1);
    assert.equal(race.find(r=>r.error).error.code,'STALE_VERSION');
    const again={...command,expectedVersion:3};
    const eligible=instant+day;
    instant=eligible-1;
    const cooldown=await api(0,b+'/actions',again,429);
    assert.equal(cooldown.error.code,'COOLDOWN');
    assert.equal(Date.parse(cooldown.error.retryAt),eligible);
    const detail=(await api(0,b)).data;
    assert.deepEqual(detail.availableActions,[]);
    assert.equal(Date.parse(detail.nextEligibleAt),eligible);
    assert.equal(await TaskEvent.count({where:{taskId:a.slice(1),action:'followUp'}}),1);
    instant=eligible;
    assert.deepEqual((await api(0,b)).data.availableActions,['followUp']);
    await api(0,b+'/actions',again,201);
    assert.equal(await TaskEvent.count({where:{taskId:b.slice(1),action:'followUp'}}),2);
  });
  await t.test('pause during date review, reject completed work and revoke access even on replay',async()=>{
    instant+=day;
    await api(1,a+'/actions',{action:'block',expectedVersion:3,note:'Waiting for sign-off'},201);
    await api(1,a+'/actions',{action:'propose',expectedVersion:4,
      deadline:{at:new Date(instant+day).toISOString(),zone:'UTC'}},201);
    await api(0,a+'/actions',{...command,expectedVersion:5},409);
    await api(1,a+'/actions',{action:'complete',expectedVersion:5},201);
    await api(0,a+'/actions',{...command,expectedVersion:6},409);
    await GroupMember.destroy({where:{groupId:1,userId:3}});
    await api(0,b+'/actions',command,404,key);
    await api(0,b+'/events',null,404);
    assert.ok(!(await tasks()).items.some(x=>ids.includes(x.taskId)));
  });
  await require('./resolution')(t,{api,create,direct,groupSource,advance:ms=>{instant+=ms;},now:()=>instant});
  clock.mock.restore();
};
