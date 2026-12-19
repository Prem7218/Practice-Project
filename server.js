
const cookieParser = require('cookie-parser');
const db = require('./utils/sequelizeDB');
const express = require('express');
const http = require('http');
const path = require('path');

const {
    initializeWebSocket
} = require('./utils/websocketManger');

const app = express();

// Create shared HTTP server
const server = http.createServer(app);

initializeWebSocket(server);

require('./models/relations/relationModels');

const authRouter = require('./routes/authRoute');
const chatRouter = require('./routes/chatRoute');

app.use(express.json());
app.use(cookieParser());

app.use(express.static(
    path.join(__dirname, 'public')
));

app.use('/', authRouter);
app.use('/chat', chatRouter);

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