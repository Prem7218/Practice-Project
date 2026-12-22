
module.exports = (userId, io) => {

    if (!io) return false;
        
    const room = `user:${Number(userId)}`;
    const sockets = io.sockets.adapter.rooms.get(room);
    
    return Boolean(sockets?.size);

}