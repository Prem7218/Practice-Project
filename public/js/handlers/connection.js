export default function connection(socket) {

    const connectionStatus =
        document.getElementById('connectionStatus');

    const connectionDot =
        document.getElementById('connectionDot');


    socket.on('connect', () => {

        console.log('Socket.IO connected successfully');

        console.log('Socket ID:', socket.id);

        connectionStatus.textContent = 'Connected';

        connectionDot.style.backgroundColor = '#22c55e';

    });


    socket.on('connection-success', (data) => {

        console.log(data.message);

        console.log(
            'Authenticated User ID:',
            data.userId
        );

    });

}