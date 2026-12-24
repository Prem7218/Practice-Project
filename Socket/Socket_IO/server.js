
const express = require('express');
const { join } = require('path');
const { createServer } = require('http');
const { Server } = require('socket.io');

const app = express();
const server = createServer(app);

const io = new Server(server);

app.get('/', (req, res) => {
    res.sendFile(join(__dirname, 'views', 'index.html'));
});

let sockets = [];

io.on('connection', (socket) => {
    console.log("USER: ", socket.id);

    socket.on('chat-message', (message) => {
        console.log('user', socket.id, 'said: ', message);
        io.emit('chat-message', { userId: socket.id, message });
    });
});

server.listen(3000, 
    () => console.log('Socket.IO: server running on port 3000'
));
