export default function messageRead(socket, {
    getUsers,
    renderUsers,
    renderMessages,
    getActiveUser
}) {

    socket.on('message-read', (data) => {

        try {

            const users = getUsers();

            const user = users.find(
                u => Number(u.id) === Number(data.receiverId)
            );

            if (!user || !Array.isArray(user.messages)) return;

            const readAt = new Date(data.readAt).getTime();

            if (!Number.isFinite(readAt)) return;

            user.messages.forEach(message => {

                if (
                    message.type === 'sent' &&
                    !message.isRead &&
                    new Date(message.time).getTime() <= readAt
                ) {

                    message.isRead = true;

                    message.readAt = data.readAt;

                }

            });

            renderUsers();

            if (Number(getActiveUser()?.id) === Number(user.id)) {

                renderMessages();

            }

        } catch (error) {

            console.error(
                'Message Read Error:',
                error.message
            );

        }

    });

}