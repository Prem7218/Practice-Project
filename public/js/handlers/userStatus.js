export default function userStatus(socket, updateUserStatus) {

    socket.on('user-status', async (data) => {

        try {

            await updateUserStatus(data);

        } catch (error) {

            console.error(
                'User Status Error:',
                error.message
            );

        }

    });

}