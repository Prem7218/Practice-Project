const { DataTypes } = require("sequelize");
const db = require("../utils/sequelizeDB");

function randomValue(length = 6) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "#";

    for (let i = 0; i < length; i++) {
        result += chars[Math.floor(Math.random() * chars.length)];
    }

    return result;
}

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
      defaultValue: randomValue(),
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
      defaultValue: randomValue(),
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'https://instagram.fixu4-1.fna.fbcdn.net/v/t51.82787-19/539953335_17985085268849096_7401768508484391742_n.jpg?_nc_cat=100&_nc_map=urlgen_bucketless&ig_cache_key=GLcILyDIcbT6VuU-AD6T4gE_XbhmbmNDAQAB0j-ccb7-5&ccb=7-5&_nc_sid=669407&efg=eyJ2ZW5jb2RlX3RhZyI6InByb2ZpbGVfcGljLnd3dy4xMDgwLkMzIn0%3D&_nc_ohc=TQKDpZ3S9TcQ7kNvwHUWLgw&_nc_oc=Adolz5fgOrJ3kt9CmpaupgXLPZh3jTrCH8r-Z0yRz8z7oOkJcMybQeaxEVxtUArnsYD04SzBWMI6ROv4Ybko3b_2&_nc_zt=24&_nc_ht=instagram.fixu4-1.fna&_nc_gid=CECslVv9b10cySFpWkGyYg&_nc_ss=7b7a8&_nc_ct=FQQlChUKLDwVAhUCAAAA&oh=00_AQV60a8KA6AOT2LKwFgnxj6EbQPvSkgNAuxyOv_0tHG3CA&oe=6B2C9B3F',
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
