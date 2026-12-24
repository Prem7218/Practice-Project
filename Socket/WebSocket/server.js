
const http = require('http');
const path = require('path');
const WebSocket = require('ws');

const express = require('express');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

let sockets = [];

wss.on('connection', (ws) => {
    sockets.push(ws);

    ws.on('message', (message) => {
        sockets.forEach(res => {
            res.send(message);
        })
    })
});

server.listen(3000, 
    () => console.log('WebSocket: server running on port 3000'
));
