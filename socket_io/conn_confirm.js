
module.exports = (socket, userId) => {

    socket.emit('connection-success', {
        userId,
        message: 'Connected to Socket.IO server'
    });

}