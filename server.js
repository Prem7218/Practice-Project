
const cookieParser = require('cookie-parser');
const startServer = require('./utils/startServer');
const express = require('express');
const http = require('http');
const path = require('path');

const {
    initializeWebServer 
} = require('./socket_io/index');

const app = express();

// Create shared HTTP server
const server = http.createServer(app);

initializeWebServer(server);

require('./models/relations/relationModels');

const authRouter = require('./routes/authRoute');
const chatRouter = require('./routes/chatRoute');
const groupRouter = require('./routes/groupRoute');

app.use(express.json());
app.use(cookieParser());

app.use(express.static(
    path.join(__dirname, 'public')
));

app.use('/', authRouter);
app.use('/chat', chatRouter);
app.use('/groups', groupRouter);

startServer(server);