// Optional end-to-end check against the in-process HTTP server and synthetic accounts.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

module.exports = async function checkBrowser(origin, users) {
  const bin = process.env.BROWSER_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const profile = mkdtempSync(path.join(tmpdir(),'loopdesk-browser-'));
  const child = spawn(bin,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
    '--no-default-browser-check','--disable-extensions','--user-data-dir='+profile,
    '--remote-debugging-port=0','about:blank'],{windowsHide:true,stdio:'ignore'});
  let ws, send;
  try {
    let port;
    for(let i=0;i<80&&!port;i++){
      await delay(100);
      try { port=readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]; }
      catch { /* browser still starting */ }
    }
    assert.ok(port,'Browser did not start');
    const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await once(ws,'open');
    const pending=new Map();
    let id=0;
    ws.onmessage=e=>{
      const msg=JSON.parse(e.data);
      if (msg.id) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
    };
    send=(method,params={})=>new Promise(resolve=>{
      pending.set(++id,resolve);
      ws.send(JSON.stringify({id,method,params}));
    });
    async function evaluate(expression) {
      const out=await send('Runtime.evaluate',{expression,returnByValue:true});
      if(out.exceptionDetails) throw new Error(out.result.description);
      return out.result.value;
    }
    async function wait(expression) {
      for(let i=0;i<60;i++){
        if(await evaluate(expression)) return;
        await delay(100);
      }
      throw new Error(expression+' timed out. '+await evaluate('document.body.innerText.slice(-400)'));
    }
    const click=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
    async function capture(name) {
      if (process.env.LOOPDESK_CAPTURE!=='1') return;
      // The runner uses a temporary profile and fictional accounts only.
      const output=path.resolve(__dirname,'../../codex-evidence/04-build');
      await delay(350);
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      require('node:fs').writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
    }
    async function visit(index,width) {
      await send('Page.navigate',{url:'about:blank'});
      await delay(100);
      await send('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:false});
      for(const cookie of users[index].split('; ')){
        const [name,value]=cookie.split('=');
        await send('Network.setCookie',{url:origin,name,value,httpOnly:true});
      }
      await send('Page.navigate',{url:origin+'/chat/chatWindow'});
      await wait('document.querySelectorAll(".user-item").length >= 3');
    }
    for(const [kind,peer,width] of [['user',2,1280],['group',3,360]]){
      await visit(0,width);
      await click('[data-id="'+kind+':'+(kind==='user'?peer:1)+'"]');
      await wait('document.querySelector(".task-trigger")');
      await click('.task-trigger');
      await wait('document.getElementById("taskOwner").options.length>0');
      await evaluate(`document.getElementById("taskOwner").value="${peer}";
        document.getElementById("taskOwner").dispatchEvent(new Event("change"));
        document.getElementById("taskTitle").value="Browser ${kind}"`);
      await wait('!document.getElementById("submitProposal").disabled');
      assert.equal(await evaluate('document.querySelector("#proposal").scrollWidth <= document.querySelector("#proposal").clientWidth'),true);
      await click('#submitProposal');
      await wait('document.querySelector("#workList").innerText.includes("Browser '+kind+'")');
      await visit(peer-1,width);
      await click('#openWork');
      await wait('document.querySelector("#workList").innerText.includes("Browser '+kind+'")');
      await click('#workList article button');
      await wait('document.querySelector("#workList blockquote").innerText.includes("source")');
      await click('#workList article button:nth-of-type(2)');
      await wait('document.querySelector("#workStatus").innerText.includes("Accepted")');
      await visit(peer-1,width);
      await click('#openWork');
      await evaluate('document.querySelector("#workBucket").value="open";document.querySelector("#workBucket").dispatchEvent(new Event("change"))');
      await wait('document.querySelector("#workList").innerText.includes("Browser '+kind+'")');
      const {Task,TaskEvent}=require('../../models/tasks');
      const task=await Task.findOne({where:{title:'Browser '+kind}});
      await task.update({dueAt:new Date(Date.now()-60000)});
      const {GroupMessage,GroupMember}=require('../../models/relations/relationModels');
      if (kind==='group') {
        await GroupMessage.bulkCreate(Array.from({length:51},(_,n)=>({
          groupId:1,senderId:1,message:'Older-page fixture '+n
        })));
      }
      const card='#workList article[data-task-id="'+task.taskId+'"]';
      const present=selector=>'!!document.querySelector('+JSON.stringify(selector)+')';
      async function overdue(index) {
        await visit(index,width);
        await click('#openWork');
        if(index===0) await evaluate('document.getElementById("workRole").value="requester"');
        await click('[data-bucket="overdue"]');
        await wait(present(card));
        assert.ok(await evaluate('document.querySelector("#workPanel").scrollWidth<=document.querySelector("#workPanel").clientWidth'));
      }
      await overdue(0);
      await click(card+' button');
      await wait(present(card+' blockquote button'));
      await click(card+' blockquote button');
      await wait('document.activeElement.matches("[data-message-id]")');
      assert.ok(await evaluate('document.activeElement.innerText.includes("'+(kind==='group'?'Group':'Direct')+' source")'));
      await click('#returnToWork');
      await wait(present(card+' .follow'));
      await click(card+' .follow');
      await wait('!document.getElementById("followForm").hidden');
      assert.ok(await evaluate('document.getElementById("threadAudience").innerText.includes("'+(kind==='group'?'Sam':'Mira')+'")'));
      await click('#cancelFollow');
      await wait('!document.getElementById("privateThread").open');
      await delay(120);
      assert.equal(await TaskEvent.count({where:{taskId:task.taskId,action:'followUp'}}),0);
      await click(card+' .follow');
      await wait('!document.getElementById("followForm").hidden');
      await evaluate('document.getElementById("followNote").value="Private check '+kind+'"');
      // Drop one real successful response after commit. Retrying must reuse the original key.
      await evaluate(`{
        const original = window.fetch;
        window.fetch = async (...args) => {
          const response=await original(...args);
          if (String(args[0]).endsWith('/actions') && response.ok) {
            window.fetch=original;
            throw new TypeError('Simulated loss');
          }
          return response;
        };
      }`);
      await click('#sendFollow');
      await wait('document.getElementById("threadStatus").innerText.includes("Connection lost")');
      assert.equal(await evaluate('document.getElementById("followNote").value'),'Private check '+kind);
      await click('#sendFollow');
      await wait('document.getElementById("threadStatus").innerText.includes("Next follow-up")');
      await click('#closeThread');
      await wait(present(card+' .work-next'));
      assert.equal(await evaluate(present(card+' .follow')),false);
      await overdue(peer-1);
      await click(card+' .activity');
      await wait('document.getElementById("threadEvents").innerText.includes("Private check '+kind+'")');
      assert.ok(await evaluate('document.getElementById("followForm").hidden'));
      assert.ok(await evaluate('document.querySelector("#privateThread").scrollWidth<=document.querySelector("#privateThread").clientWidth'));
      assert.equal(await TaskEvent.count({where:{taskId:task.taskId,action:'followUp'}}),1);
      if (kind==='group') {
        await click('#closeThread');
        await wait('!document.getElementById("privateThread").open');
        await delay(120);
        await evaluate(`{
          const original=window.fetch;
          window.fetch=(url,...rest)=>{
            if (!url.startsWith('/api/v1/tasks?')) return original(url,...rest);
            window.fetch=original;
            return new Promise((resolve,reject)=>{ window.failDashboard=()=>reject(new TypeError('offline')); });
          };
        }`);
        await click('[data-bucket="pending"]');
        await wait('document.getElementById("workStatus").innerText.includes("Loading")');
        await evaluate('window.failDashboard()');
        await wait('document.querySelector("#workList").innerText.includes("Retry")');
        await click('#workList button');
        await wait('document.getElementById("workStatus").innerText.includes("No pending")');
        await click('[data-bucket="overdue"]');
        await wait(present(card));
        await GroupMember.update({joinedAt:new Date('2099-01-01')},{where:{groupId:1,userId:peer}});
        await click(card+' .activity');
        await wait('document.getElementById("threadStatus").innerText.includes("unavailable")');
        assert.ok(await evaluate('!document.getElementById("privateThread").innerText.includes("Private check")'));
        await GroupMember.update({joinedAt:new Date('2020-01-01')},{where:{groupId:1,userId:peer}});
        await GroupMessage.destroy({where:{groupId:1,message:{[require('sequelize').Op.like]:'Older-page fixture %'}}});
        console.log('Verified older group source, loading, retry, empty and revoked states');
      }
      async function change(action,expected,note='',reject=false) {
        const selector=card+' [data-action="'+action+'"]';
        await wait(present(selector));
        await click(selector);
        await wait('document.getElementById("taskChange").open');
        assert.ok(await evaluate('document.querySelector("#taskChange").scrollWidth<=document.querySelector("#taskChange").clientWidth'));
        if (action==='block') {
          await evaluate('document.getElementById("changeNote").value="   "');
          await click('#saveChange');
          assert.ok(await evaluate('!document.getElementById("changeNote").validity.valid'));
        }
        if (note) await evaluate('document.getElementById("changeNote").value='+JSON.stringify(note)+
          ';document.getElementById("changeNote").dispatchEvent(new Event("input"))');
        if (action==='review') {
          assert.ok(await evaluate('document.querySelector("#requestedDeadline").innerText.length>0 && document.querySelector("#agreedDeadline").innerText!==document.querySelector("#requestedDeadline").innerText'));
          if (!reject && kind==='group') await capture('mobile-review');
        }
        await click(reject?'#rejectChange':'#saveChange');
        await wait('!document.getElementById("taskChange").open && document.getElementById("workStatus").innerText.includes('+JSON.stringify(expected)+')');
      }
      await overdue(peer-1);
      await change('block','Blocker reported','Needs access');
      await change('propose','Extension requested');
      await overdue(0);
      assert.ok(await evaluate('document.getElementById("workList").innerText.includes("Needs access")'));
      if (kind==='user') await capture('blocked-task');
      await change('review','Extension rejected','',true);
      assert.ok(await evaluate(present(card+' .work-next')));
      await overdue(peer-1);
      await change('propose','Extension requested');
      await overdue(0);
      await change('review','Deadline updated');
      assert.equal(await evaluate(present(card)),false);
      await visit(peer-1,width);
      await click('#openWork');
      await click('[data-bucket="open"]');
      await change('unblock','Blocker cleared');
      await change('complete','Task completed','Delivered the docs');
      assert.equal(await evaluate(present(card)),false);
      await visit(0,width);
      await click('#openWork');
      await evaluate('document.getElementById("workRole").value="requester";document.getElementById("workBucket").value="closed";document.getElementById("workBucket").dispatchEvent(new Event("change"))');
      await wait(present(card+' .activity'));
      await click(card+' .activity');
      await wait('document.getElementById("threadEvents").innerText.includes("Delivered the docs")');
      if (kind==='user') await capture('closed-history');
      for (const text of ['Reported a blocker','Needs access','Rejected the extension','Approved the extension','Cleared the blocker','Completed the task']) {
        assert.ok(await evaluate('document.getElementById("threadEvents").innerText.includes('+JSON.stringify(text)+')'),text);
      }
      console.log('Verified proposal through follow-up, blocker, rejection, approval, unblock, completion and reloaded history', kind, width);
    }
  } finally {
    if (ws?.readyState===1 && send) send('Browser.close');
    if (child.exitCode===null) {
      const timer=setTimeout(()=>child.kill(),3000);
      await once(child,'exit');
      clearTimeout(timer);
    }
    ws?.close();
    // On Windows the profile lock can outlive the main browser process.
    for (let attempt=0; ; attempt++) {
      await delay(500);
      try {
        rmSync(profile,{recursive:true,force:true,maxRetries:3});
        break;
      } catch(e) {
        if (attempt>=12 || !['ENOTEMPTY','EBUSY','EPERM'].includes(e.code)) throw e;
      }
    }
  }
};
