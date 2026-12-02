
const { Sequelize } = require('sequelize');

const db = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.RDS_ENDPOINT,
        port: Number(process.env.DB_PORT || 3306),
        dialect: process.env.DIALECT || 'mysql',
        logging: false
    }
);

module.exports = db;
