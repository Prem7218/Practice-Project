
const { Server } = require("socket.io");

const userRoom = require('./user/userRoom');
const userChecking = require('./user/userPresence');
const isOnlineUser = require('./user/isOnlineUser');

const socketAuth = require('./socketAuth');
const connectEmit = require('./connEmit');

const groupRoom = require('./group/groupRoom');
const groupCreated = require('./group/groupCreated');

let io = null;

function initializeWebServer(server) {

    io = new Server(server, {
        cors: {
            origin:
                process.env.NODE_ENV === "production"
                    ? false
                    : ['http://localhost:5000'],
        },
    });

    socketAuth(io);

    // Connection Events
    connectEmit(io, {
        isUserOnline,
        updatePresence
    });

    return io;
}

function isUserOnline(userId) {
    return isOnlineUser(userId, io);
}

function updatePresence(userId) {
    return userChecking(userId, io);
}

function sendToUser(userId, data) {
    return userRoom(userId, data, io);
}

function sendToGroup(groupId, data) {
    return groupRoom(groupId, data, io);
}

function notifyGroupCreated(group, memberIds) {
    return groupCreated(group, memberIds, io);
}

module.exports =  {
    initializeWebServer,
    isUserOnline,
    updatePresence,
    sendToUser,
    sendToGroup,
    notifyGroupCreated
};