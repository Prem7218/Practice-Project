const path = require('node:path');
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env.loopdesk'), quiet: true });
}

function settings(env = process.env) {
  function required(name) {
    if (!env[name]?.trim()) throw new Error('Missing ' + name);
    return env[name];
  }
  function port(value) {
    if (!/^\d+$/.test(value) || +value < 1 || +value > 65535) throw new Error('Invalid port');
    return +value;
  }
  const mode = required('NODE_ENV');
  if (!['test','development','production'].includes(mode)) throw new Error('Invalid NODE_ENV');
  const host = required('DB_HOST');
  const database = required('DB_NAME');
  const username = required('DB_USER');
  const local = ['127.0.0.1','localhost','::1'].includes(host);
  if (mode === 'test' && (host !== '127.0.0.1' || !/^loopdesk_test_[a-f0-9]{16}$/.test(database)
      || username !== 'loopdesk_test' || !env.DB_PORT || +env.DB_PORT === 3306)) {
    throw new Error('Unsafe test database');
  }
  if (mode !== 'production' && !local) throw new Error('Development and tests require local MySQL');
  if (username.toLowerCase() === 'root') throw new Error('Use a dedicated database account');
  const origin = new URL(required('APP_ORIGIN'));
  if (origin.origin !== env.APP_ORIGIN || !(origin.protocol === 'https:' ||
      (mode !== 'production' && origin.protocol === 'http:' && ['localhost','127.0.0.1'].includes(origin.hostname)))) {
    throw new Error('Invalid APP_ORIGIN');
  }
  const secrets = [required('JWT_SECRET'), required('JWT_REFRESH_SECRET')];
  if (secrets.some(s => s.trim().length < 32) || secrets[0] === secrets[1]) {
    throw new Error('Use distinct JWT secrets of at least 32 characters');
  }
  return { mode, origin: origin.origin, port: port(env.PORT || '5000'),
    database: { host, database, username, password: required('DB_PASS'), port: port(env.DB_PORT || '3306'),
      dialect: 'mysql', logging: false, timezone: '+00:00',
      dialectOptions: local ? { allowPublicKeyRetrieval:true } :
        { ssl: { rejectUnauthorized: true, verifyIdentity: true } } } };
}
module.exports = settings;
