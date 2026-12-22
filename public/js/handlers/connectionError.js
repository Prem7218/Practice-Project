export default function connectionError(socket) {

    socket.on('connect_error', (error) => {

        console.error(
            'Socket.IO Connection Error:',
            error.message
        );

    });

}