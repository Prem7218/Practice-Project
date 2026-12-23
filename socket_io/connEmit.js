
const socket_disconnect = require("./disconnect");
const socket_error = require("./error");
const conn_confirm = require("./conn_confirm");

const joinGroups = require('./group/joinGroups');

module.exports = (io, {
  isUserOnline,
  updatePresence
}) => {

  io.on("connection", (socket) => {

    const userId = socket.data.userId;
    const room = `user:${userId}`;

    // Check previous connection status
    const wasOnline = isUserOnline(userId);

    // Join personal room
    socket.join(room);
    
    joinGroups(socket, userId).catch((error) => {
      
      console.error(
        'Group Joining Error: ',
        error.message
      );

    });

    // Disconnection event
    socket_disconnect(socket, userId, {
      isUserOnline,
      updatePresence
    });

    // Error event
    socket_error(socket);

    // Mark online on first connection

    if (!wasOnline) {
      updatePresence(userId).catch((error) => {
        console.error("Presence Error:", error.message);
      });
    }

    // Connection confirmation
    conn_confirm(socket, userId);
  });
};
