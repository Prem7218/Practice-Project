
export default function connection(socket) {

    // Connection established
    socket.on('connect', () => {

        console.log('Socket.IO connected successfully');

        console.log('Socket ID:', socket.id);

    });

    // Authentication confirmation
    socket.on('connection-success', (data) => {

        console.log(data.message);

        console.log('Authenticated User ID:', data.userId);

    });

}