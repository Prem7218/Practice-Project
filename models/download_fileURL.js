const { DataTypes } = require('sequelize');
const db = require('../utils/sequelizeDB');

const DownloadFileURL = db.define('DownloadFileURL', {
    filename: {
        type: DataTypes.STRING,
        primaryKey: true
    },
    fileURL: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'DownloadFileURL',
    timestamps: false
});

module.exports = DownloadFileURL;