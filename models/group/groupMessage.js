const { DataTypes } = require('sequelize');
const db = require('../../utils/sequelizeDB');

const GroupMessage = db.define('GroupMessage', {

    messageId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    groupId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    senderId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    message: {
        type: DataTypes.TEXT,
        allowNull: false,

        validate: {
            notEmpty: true,
            len: [1, 4000]
        }
    }

}, {

    tableName: 'GroupMessage',
    timestamps: true,

    indexes: [

        {
            fields: [
                'groupId',
                'createdAt',
                'messageId'
            ]
        },

        {
            fields: ['senderId']
        }

    ]

});

module.exports = GroupMessage;