
module.exports = (socket) => {

    socket.on('error', (error) => {

        console.error(
            'Socket Error:',
            error.message
        );

    });
    
}