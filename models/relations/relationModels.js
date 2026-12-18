
const AuthCheck = require('../authModel');
const UserChatting = require('../userChattingModel');

// =====================================
// 1. Sender Relationship
// =====================================

// One user can send multiple messages

AuthCheck.hasMany(UserChatting, {
    foreignKey: 'senderId',
    as: 'sentMessages',
    onDelete: 'RESTRICT'
});

// Each message belongs to one sender

UserChatting.belongsTo(AuthCheck, {
    foreignKey: 'senderId',
    as: 'sender',
    onDelete: 'RESTRICT'
});

// =====================================
// 2. Receiver Relationship
// =====================================

// One user can receive multiple messages

AuthCheck.hasMany(UserChatting, {
    foreignKey: 'receiverId',
    as: 'receivedMessages',
    onDelete: 'RESTRICT'
});

// Each message belongs to one receiver

UserChatting.belongsTo(AuthCheck, {
    foreignKey: 'receiverId',
    as: 'receiver',
    onDelete: 'RESTRICT'
});


module.exports = {
    AuthCheck,
    UserChatting
};