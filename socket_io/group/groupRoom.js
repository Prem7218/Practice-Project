
const { GroupMember } = require("../../models/relations/relationModels");

// Use authenticated personal rooms so every tab gets the correct isMine flag.
// Recheck the recipient list after commit instead of trusting stale group joins.
module.exports = async (groupId, data, io) => {
  if (!io) throw new Error("Socket.IO has not been initialized");
  
  const members = await GroupMember.findAll({
    where: { groupId }, attributes: ["userId", "joinedAt"], raw: true
  });
  
  for (const member of members) {
    if (new Date(member.joinedAt) > new Date(data.createdAt)) continue;
    
    io.to("user:" + member.userId).emit("new-group-message", {
      ...data, isMine: Number(member.userId) === Number(data.senderId)
    });
    
  }

};

