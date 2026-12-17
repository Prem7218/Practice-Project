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
  },
  {
    tableName: "AuthCheck",
    timestamps: false,
  },
);

module.exports = AuthCheck;
