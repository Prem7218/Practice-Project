
require('dotenv').config();

module.exports = {

    development: {
        username: 'root',// process.env.DB_USER,
        password: 'Pass@1234PRM', // process.env.DB_PASS,
        database: 'groupchatDB', // process.env.DB_NAME,
        host: 'localhost', // process.env.DB_HOST,
        port: 3306, // Number(process.env.DB_PORT || 3306),
        dialect: process.env.DIALECT || 'mysql',
        logging: false
    }
};