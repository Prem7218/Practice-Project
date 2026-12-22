export default function reconnection(socket) {

    // Reconnection successful
    socket.io.on('reconnect', (attempt) => {

        console.log('Reconnected successfully');

        console.log('Attempts:', attempt);

    });

    // Reconnection attempt
    socket.io.on('reconnect_attempt', (attempt) => {

        console.log('Reconnection attempt:', attempt);

    });

    // Reconnection error
    socket.io.on('reconnect_error', (error) => {

        console.error(
            'Reconnection Error:',
            error.message
        );

    });

    // Reconnection failed
    socket.io.on('reconnect_failed', () => {

        console.error('Reconnection failed');

    });

}