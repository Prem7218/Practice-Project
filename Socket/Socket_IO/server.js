
const express = require('express');
const { createServer } = require('http');
const { join } = require('path');
const { Server } = require('socket.io');
const { randomBytes } = require('crypto');

const app = express();

const server = createServer(app);

{
    app.use(express.static(join(__dirname, 'public')));
    app.use(express.json());
}

const io = new Server(server);

app.get('/', (req, res) => {
    res.sendFile(join(__dirname, 'views', 'index.html'));
});

// Message history

const history = [];
let nextId = 1;

// 1st: Temporary demo accounts

const accounts = new Map();

const users = ['Prem', 'Rahul', 'Amit'];

users.forEach(name => {
    const code = randomBytes(12).toString('hex');

    accounts.set(code, name);

    console.log(name, code);
});

// 2nd: Authentication middleware

io.use((socket, next) => {

    const code = socket.handshake.auth?.code;

    const name = accounts.get(code);

    if(!name) {
        return next(new Error('Invalid login code'));
    }

    socket.data.user = name;

    next();
});

// 3rd: connection

io.on('connection', (socket) => {

    const me = socket.data.user;

    console.log("Connected: ", me);

    // Join personal room

    socket.join(room(me));

    // Send contacts and message history

    socket.emit('session', {
        me, 

        contacts: users.filter(
            name => name !== me
        ),

        messages: history.filter(
            message => 
                message.from === me ||
                message.to === me
        )
    });

    updateOnlineUsers();

    //Receive private message

    socket.on('private-message', (payload, ack) => {

        if(typeof ack !== 'function') return;

        const to = payload?.to;
        
        const text = 
            typeof payload?.text === 'string'
                ? payload.text.trim()
                : '';

        // Validate receiver

        if(!users.includes(to) || to === me) {

            return ack({
                error: 'Invalid receiver'
            });

        }

        // Validate message

        if(!text || text.length > 1000) {

            return ack({
                error: 'Invalid message'
            });

        }

        // Create message object

        const message = {
            id: nextId++,
            from: me,
            to,
            text,
            time: Date.now()
        };

        // Store message

        history.push(message);

        if(history.length > 500) {
            history.shift();
        }

        // Send only to sender and receiver

        io.to(room(me))
          .to(room(to))
          .emit('private-message', message);

        // Confirm server acceptance

        ack({
            ok: true,
            id: message.id
        });
    });

    // Handle disconnection

    socket.on('disconnect', () => {
        console.log('Disconnected: ', me);
        updateOnlineUsers();
    });

});

// 4th: Personal room name

function room(name) {
    return `user: ${name}`;
}

// Find online users

function updateOnlineUsers() {
    const onlineUsers = users.filter(name => {
        return io.sockets.adapter.rooms.has(
            room(name)
        );
    });

    io.emit('online', onlineUsers);
}



server.listen(3000, '127.0.0.1',
    () => console.log('Socket.IO: server running on port 3000'
));