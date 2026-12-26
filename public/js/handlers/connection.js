export default function connection(socket) {

    const connectionStatus =
        document.getElementById('connectionStatus');

    const connectionDot =
        document.getElementById('connectionDot');


    socket.on('connect', () => {

        console.log('Socket.IO connected successfully');

        connectionStatus.textContent = 'Connected';

        connectionDot.style.backgroundColor = '#22c55e';

    });

}