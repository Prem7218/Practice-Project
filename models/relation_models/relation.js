
const AuthCheck = require('../authModel');
const Expense = require('../expenseModel');
const Payment = require('../paymentModel');
const ForgotPasswordRequests = require('../forgetPassReqModel');
const DownloadFileURL = require('../download_fileURL');

// Define the relationship between AuthCheck and Expense

AuthCheck.hasMany(Expense, {
    foreignKey: 'userId',
    sourceKey: 'userId',
    as: 'expenses',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
});

Expense.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    targetKey: 'userId',
    as: 'user'
});

// Define the relationship between AuthCheck and Payment

AuthCheck.hasMany(Payment, {
    foreignKey: 'userId',
    as: 'payments',
    onDelete: 'CASCADE'
});

Payment.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    as: 'user'
});

// Define the relationship between AuthCheck and ForgotPasswordRequests

AuthCheck.hasMany(ForgotPasswordRequests, {
    foreignKey: 'userId',
    as: 'forgets'
});

ForgotPasswordRequests.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    as: 'user'
})

// Define the relationship between AuthCheck and DownloadFileURL

AuthCheck.hasMany(DownloadFileURL, {
    foreignKey: 'userId',
    as: 'downloadFileURLs'
})

DownloadFileURL.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    as: 'user'
})

module.exports = {
    AuthCheck,
    Expense,
    Payment,
    ForgotPasswordRequests,
    DownloadFileURL
}