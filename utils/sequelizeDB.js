const { Sequelize } = require('sequelize');
module.exports = new Sequelize(require('../config/settings')().database);
