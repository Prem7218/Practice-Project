
const AuthCheck = require('../authModel');
const UserChatting = require('../userChattingModel');

const ChatGroup = require('../group/chatGroup');
const GroupMember = require('../group/groupMember');
const GroupMessage = require('../group/groupMessage');
const GroupMessageRead = require('../group/groupMsgRead');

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

// =====================================
// 3. ChatGroup Relationship
// =====================================

AuthCheck.hasMany(ChatGroup, {
    foreignKey: 'createdBy',
    as: 'createdGroups',
    onDelete: 'RESTRICT'
});

ChatGroup.belongsTo(AuthCheck, {
    foreignKey: 'createdBy',
    as: 'creator',
    onDelete: 'RESTRICT'
}); 

// =====================================
// 4. GroupMember Relationship
// =====================================

AuthCheck.hasMany(GroupMember, {
    foreignKey: 'userId',
    as: 'memberships',
    onDelete: 'CASCADE'
});

GroupMember.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    as: 'user',
    onDelete: 'CASCADE'
});

ChatGroup.hasMany(GroupMember, {
    foreignKey: 'groupId',
    as: 'members',
    onDelete: 'CASCADE'
});

GroupMember.belongsTo(ChatGroup, {
    foreignKey: 'groupId',
    as: 'chatGroup',
    onDelete: 'CASCADE'
});

// =====================================
// 5. GroupMessage Relationship
// =====================================

ChatGroup.hasMany(GroupMessage, {
    foreignKey: 'groupId',
    as: 'messages',
    onDelete: 'CASCADE'
});

GroupMessage.belongsTo(ChatGroup, {
    foreignKey: 'groupId',
    as: 'chatGroup',
    onDelete: 'CASCADE'
});

AuthCheck.hasMany(GroupMessage, {
    foreignKey: 'senderId',
    as: 'sentGroupMessages',
    onDelete: 'RESTRICT'
});

GroupMessage.belongsTo(AuthCheck, {
    foreignKey: 'senderId',
    as: 'sender',
    onDelete: 'RESTRICT'
});

// =====================================
// 6. GroupRead Relationship
// =====================================

GroupMessage.hasMany(GroupMessageRead, {
    foreignKey: 'messageId',
    as: 'readReceipts',
    onDelete: 'CASCADE'
});

GroupMessageRead.belongsTo(GroupMessage, {
    foreignKey: 'messageId',
    as: 'groupMessage',
    onDelete: 'CASCADE'
});

AuthCheck.hasMany(GroupMessageRead, {
    foreignKey: 'userId',
    as: 'groupReadReceipts',
    onDelete: 'CASCADE'
});

GroupMessageRead.belongsTo(AuthCheck, {
    foreignKey: 'userId',
    as: 'reader',
    onDelete: 'CASCADE'
});

module.exports = {
    AuthCheck,
    UserChatting,

    ChatGroup,
    GroupMember,
    GroupMessage,
    GroupMessageRead
};