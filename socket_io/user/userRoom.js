
module.exports = (userId, data, io) => {

    if (!io) return;

    const room = `user:${Number(userId)}`;

    io.to(room).emit(
        data.type,
        data.data
    );
    
}