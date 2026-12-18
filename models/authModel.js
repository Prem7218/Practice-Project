const { DataTypes } = require("sequelize");
const db = require("../utils/sequelizeDB");

const AuthCheck = db.define(
  "AuthCheck",
  {
    userId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    pass: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    background: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "#dce7ff",
    },
    isOnline: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    lastSeen: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    color: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "#3c5caa",
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "STAR",
    },
    group: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: "AuthCheck",
    timestamps: false,
  },
);

module.exports = AuthCheck;
