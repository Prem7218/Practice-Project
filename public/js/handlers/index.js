import connection from './connection.js';
import disconnection from './disconnection.js';
import connectionError from './connectionError.js';
import reconnection from './reconnection.js';

import newMessage from './newMessage.js';
import userStatus from './userStatus.js';
import messageRead from './messageRead.js';

export default function initializeSocketHandlers(socket, {

    receiveMessage,
    updateUserStatus,
    getUsers,
    renderUsers,
    renderMessages,
    getActiveUser

}) {

    // Connection lifecycle
    connection(socket);

    disconnection(socket);

    connectionError(socket);

    reconnection(socket);

    // Chat events
    newMessage(socket, receiveMessage);

    // Presence events
    userStatus(socket, updateUserStatus);

    // Message read receipts
    messageRead(socket, {
        getUsers,
        renderUsers,
        renderMessages,
        getActiveUser
    });

}