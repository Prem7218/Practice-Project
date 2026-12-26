require('dotenv').config();

const { Sequelize } = require('sequelize');

const db = new Sequelize(
    'groupchatDB',// process.env.DB_NAME,
    'root',// process.env.DB_USER,
    'Pass@1234PRM',// process.env.DB_PASS,
    {
        host: 'localhost',//process.env.DB_HOST,
        // port: 3306,
        dialect: process.env.DIALECT,
        dialectOptions: {
            allowPublicKeyRetrieval: true
        },
        logging: false
    }
);

module.exports = db;