const { DataTypes } = require("sequelize");
const db = require('../utils/sequelizeDB');

const UserChatting = db.define(
  "UserChatting",
  {
    messageId: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null
    },
  },
  {
    tableName: "UserChatting",
    timestamps: true,
    indexes: [
        {
            fields: ["senderId", "receiverId", "createdAt"]
        },
        {
            fields: ["receiverId", "isRead"]
        }
    ]
  }
);

module.exports = UserChatting;
