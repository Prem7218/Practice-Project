const { GroupMember } = require("../../models/relations/relationModels")

module.exports = async (socket, userId) => {

    const groups = await GroupMember.findAll({
        where: { userId },
        attributes: ['groupId'],
        raw: true
    });

    const rooms = groups.map(
        group => `group:${group.groupId}`
    );

    if(rooms.length) {
        await socket.join(rooms);
    }
}