export default function newMessage(socket, receiveMessage) {

    socket.on('new-message', async (data) => {

        try {

            console.log('New Message:', data);

            await receiveMessage(data);

        } catch (error) {

            console.error(
                'Receive Message Error:',
                error
            );

        }

    });

}