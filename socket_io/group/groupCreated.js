
module.exports = async (group, memberIds, io) => {

    if (!io) return;

    const groupRoom = `group:${group.groupId}`;


    // Prepare personal rooms

    const personalRooms = memberIds.map(

        userId => `user:${Number(userId)}`

    );


    // Join connected member devices to the group room

    io.in(personalRooms).socketsJoin(groupRoom);


    // Notify each member with their own role

    for (const userId of memberIds) {

        const role =
            Number(userId) === Number(group.createdBy)
                ? 'OWNER'
                : 'MEMBER';

        io.to(`user:${userId}`).emit('group-created', {

            ...group,

            role

        });

    }

};