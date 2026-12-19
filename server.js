
const cookieParser = require('cookie-parser');
const db = require('./utils/sequelizeDB');
const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');

const app = express();

// Create shared HTTP server
const server = http.createServer(app);

// Attach WebSocket server
const wss = new WebSocket.Server({ server });

let sockets = [];

require('./models/relations/relationModels');

const authRouter = require('./routes/authRoute');
const chatRouter = require('./routes/chatRoute');

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', authRouter);
app.use('/chat', chatRouter);

// WebSocket connection

wss.on('connection', (ws) => {

    sockets.push(ws);

    console.log('WebSocket client connected');
    console.log('Total clients:', sockets.length);

    ws.send(JSON.stringify({
        type: 'connection',
        message: 'Connected to WebSocket server'
    }));

    ws.on('message', (message) => {

        wss.clients.forEach(client => {

            if (
                client !== ws &&
                client.readyState === WebSocket.OPEN
            ) {
                client.send(message.toString());
            }

        });

    });

    ws.on('close', () => {

        sockets = sockets.filter(s => s !== ws);
        console.log('WebSocket client disconnected');
        console.log('Total clients:', sockets.length);

    });

    ws.on('error', (error) => {

        console.error('WebSocket Error: ', error);

    });
});

async function startServer() {
    try {
        await db.authenticate();

        console.log('Database connected successfully!');
        
        await db.sync();

        console.log('Tables synchronized!');

        const PORT = process.env.PORT || 5000;

        server.listen(PORT, () => {

            console.log(`HTTP Server: http://localhost:${PORT}`);
            console.log(`WebSocket Server: ws://localhost:${PORT}`);
        
        });

    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();