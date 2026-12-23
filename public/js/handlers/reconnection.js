export default function reconnection(socket) {

    const connectionStatus =
        document.getElementById('connectionStatus');

    const connectionDot =
        document.getElementById('connectionDot');


    // Reconnection successful

    socket.io.on('reconnect', (attempt) => {

        console.log('Reconnected successfully');

        console.log('Attempts:', attempt);

        // connection.js will mark the socket as Connected
        // when its connect event fires.

    });


    // Reconnection attempt

    socket.io.on('reconnect_attempt', (attempt) => {

        console.log('Reconnection attempt:', attempt);

        connectionStatus.textContent =
            `Reconnecting... (${attempt})`;

        connectionDot.style.backgroundColor = '#f59e0b';

    });


    // Reconnection error

    socket.io.on('reconnect_error', (error) => {

        console.error(
            'Reconnection Error:',
            error.message
        );

        connectionStatus.textContent = 'Retrying...';

        connectionDot.style.backgroundColor = '#f59e0b';

    });


    // Reconnection failed

    socket.io.on('reconnect_failed', () => {

        console.error('Reconnection failed');

        connectionStatus.textContent = 'Connection failed';

        connectionDot.style.backgroundColor = '#ef4444';

    });

}