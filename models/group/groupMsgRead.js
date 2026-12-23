const { DataTypes } = require('sequelize');
const db = require('../../utils/sequelizeDB');

const GroupMessageRead = db.define('GroupMessageRead', {

    readId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    messageId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    readAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }

}, {

    tableName: 'GroupMessageRead',

    timestamps: false,

    indexes: [

        {
            unique: true,
            fields: ['messageId', 'userId']
        },

        {
            fields: ['userId', 'messageId']
        }

    ]

});

module.exports = GroupMessageRead;