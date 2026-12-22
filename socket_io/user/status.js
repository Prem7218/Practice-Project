
module.exports = (io, userId, data) => {

    io.emit('user-status', {
        userId,
        ...data
    });

}