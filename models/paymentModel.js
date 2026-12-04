
const { DataTypes } = require('sequelize');
const db = require('../utils/sequelizeDB');

const Payment = db.define('Payment', {
    paymentId: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        allowNull: false
    },
    orderId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    paymentSessionId: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    orderAmount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    orderCurrency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
    },
    paymentStatus: {
        type: DataTypes.ENUM(
            'PENDING',
            'SUCCESS',
            'FAILED'
        ),
        allowNull: false,
        defaultValue: 'PENDING'
    }
}, {
    tableName: 'Payment',
    timestamps: false
})

module.exports = Payment;