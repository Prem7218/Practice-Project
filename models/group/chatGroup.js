const { DataTypes } = require('sequelize');
const db = require('../../utils/sequelizeDB');

const ChatGroup = db.define('ChatGroup', {

    groupId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    groupName: {
        type: DataTypes.STRING(100),
        allowNull: false,

        validate: {
            notEmpty: true,
            len: [1, 100]
        }
    },

    description: {
        type: DataTypes.STRING(500),
        allowNull: true
    },

    avatar: {
        type: DataTypes.STRING(500),
        allowNull: true
    },

    background: {
        type: DataTypes.STRING(7),
        allowNull: false,
        defaultValue: '#dce7ff'
    },

    color: {
        type: DataTypes.STRING(7),
        allowNull: false,
        defaultValue: '#3c5caa'
    },

    createdBy: {
        type: DataTypes.INTEGER,
        allowNull: false
    }

}, {

    tableName: 'ChatGroup',

    timestamps: true,

    indexes: [
        {
            fields: ['createdBy']
        }
    ]

});

module.exports = ChatGroup;