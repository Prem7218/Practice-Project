export default function disconnection(socket) {

    socket.on('disconnect', (reason) => {

        console.log('Socket.IO disconnected');

        console.log('Reason:', reason);

    });

}