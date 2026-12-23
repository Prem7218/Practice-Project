const { DataTypes } = require('sequelize');
const db = require('../../utils/sequelizeDB');

const GroupMember = db.define('GroupMember', {

    memberId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    groupId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    role: {
        type: DataTypes.ENUM(
            'OWNER',
            'ADMIN',
            'MEMBER'
        ),
        allowNull: false,
        defaultValue: 'MEMBER'
    },

    joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }

}, {

    tableName: 'GroupMember',
    timestamps: true,

    indexes: [

        {
            unique: true,
            fields: ['groupId', 'userId']
        },

        {
            fields: ['userId', 'groupId']
        }

    ]

});

module.exports = GroupMember;