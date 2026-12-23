export default function disconnection(socket) {

    const connectionStatus =
        document.getElementById('connectionStatus');

    const connectionDot =
        document.getElementById('connectionDot');


    socket.on('disconnect', (reason) => {

        console.log('Socket.IO disconnected');

        console.log('Reason:', reason);

        connectionStatus.textContent = 'Disconnected';

        connectionDot.style.backgroundColor = '#ef4444';

    });

}