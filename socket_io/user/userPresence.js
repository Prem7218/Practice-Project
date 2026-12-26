
const { AuthCheck } = require("../../models/relations/relationModels");
const isUserOnline = require("../user/isOnlineUser");
const userStatus = require("./status");

// Shared queue for all presence updates
const presenceQueue = new Map();

module.exports = (userId, io) => {

  userId = Number(userId);
  
  const previous = presenceQueue.get(userId) || Promise.resolve();

  const current = previous.catch(console.error).then(async () => {

    const isOnline = isUserOnline(userId, io);
    const data = { isOnline };

    if (!isOnline) {
      data.lastSeen = new Date();
    }

    await AuthCheck.update(data, {
      where: { userId },
    });

    // Broadcast only if status is still current

    if (isUserOnline(userId, io) === isOnline) {
      userStatus(io, userId, data);
    }
  });

  presenceQueue.set(userId, current);

  return current.finally(() => {
    if (presenceQueue.get(userId) === current) {
      presenceQueue.delete(userId);
    }
  });
};

module.exports.drain = () => Promise.allSettled([...presenceQueue.values()]);
