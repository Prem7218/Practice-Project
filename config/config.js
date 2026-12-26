const { mode, database } = require('./settings')();
module.exports = { [mode]: database };
