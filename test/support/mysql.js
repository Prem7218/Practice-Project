// Provision a fresh server, not a schema on the developer's MySQL service.
const { spawn, execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, writeFileSync, rmSync, existsSync, readdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
const mysql = require('mysql2/promise');

function binary() {
  if (process.env.MYSQLD_BIN) return process.env.MYSQLD_BIN;
  if (process.platform !== 'win32') return '/usr/sbin/mysqld';
  const folder = path.join(process.env.ProgramFiles, 'MySQL');
  const name = readdirSync(folder).find(n => n.startsWith('MySQL Server '));
  return path.join(folder, name || '', 'bin', 'mysqld.exe');
}

async function unusedPort() {
  const socket = net.createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  socket.close();
  return port;
}

async function provision() {
  const bin = binary();
  if (!existsSync(bin)) throw new Error('Install MySQL Server or specify MYSQLD_BIN');
  const port = await unusedPort();
  const dir = mkdtempSync(path.join(tmpdir(), 'loopdesk-test-'));
  const secret = () => randomBytes(32).toString('hex');
  const database = 'loopdesk_test_' + secret().slice(0,16);
  const password = secret();
  const admin = secret();
  const init = path.join(dir, 'bootstrap.sql');
  const options = ['--no-defaults', '--datadir=' + path.join(dir,'data'),
    '--secure-file-priv=NULL', '--skip-log-bin', '--mysqlx=OFF'];
  if (process.platform !== 'win32') options.push('--socket=' + path.join(dir,'mysql.sock'));
  let child;
  const cleanup = async () => {
    if (child && child.exitCode === null && !child.signalCode) {
      const exit = once(child,'exit');
      child.kill();
      await exit;
    }
    rmSync(dir, {recursive:true, force:true, maxRetries:5});
  };
  try {
    execFileSync(bin, [...options,'--initialize-insecure'], {windowsHide:true, timeout:90000});
    writeFileSync(init, [
      "ALTER USER 'root'@'localhost' IDENTIFIED BY '" + admin + "';",
      'CREATE DATABASE ' + database + ' CHARACTER SET utf8mb4;',
      "CREATE USER 'loopdesk_test'@'127.0.0.1' IDENTIFIED BY '" + password + "';",
      "GRANT ALL ON " + database + ".* TO 'loopdesk_test'@'127.0.0.1';"
    ].join('\n')+'\n',{mode:0o600});
    if (process.platform === 'win32') options.push('--no-monitor');
    child = spawn(bin,[...options,'--port='+port,'--bind-address=127.0.0.1','--init-file='+init,
      '--pid-file='+path.join(dir,'test.pid')],{stdio:'ignore',windowsHide:true});
    for(let i=0; i<150; i++) {
      if(child.exitCode !== null) throw new Error('Temporary MySQL exited before readiness');
      try {
        const conn = await mysql.createConnection({host:'127.0.0.1',port,user:'loopdesk_test',
          password,database,allowPublicKeyRetrieval:true,connectTimeout:1000});
        await conn.end();
        Object.assign(process.env,{NODE_ENV:'test', DB_HOST:'127.0.0.1', DB_USER:'loopdesk_test',
          DB_NAME:database, DB_PORT:String(port), DB_PASS:password, JWT_SECRET:secret(),
          JWT_REFRESH_SECRET:secret(), PORT:'5000', APP_ORIGIN:'http://127.0.0.1:5000'});
        return cleanup;
      } catch (e) {
        if (i > 20) throw new Error('Temporary MySQL connection failed: ' + e.code);
        await delay(250);
      }
    }
    throw new Error('Temporary MySQL unavailable');
  } catch(error) {
    await cleanup();
    throw error;
  }
}
module.exports = { provision, unusedPort };
