
module.exports = (socket, userId, {
  isUserOnline,
  updatePresence
}) => {

  socket.on("disconnect", async () => {
    try {
      // Only mark offline if all sockets disconnected

      if (isUserOnline(userId)) return;

      await updatePresence(userId);

    } catch (error) {
      console.error("Disconnect Error:", error.message);
    }
  });

};
