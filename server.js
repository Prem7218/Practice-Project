
const http = require('http');
const path = require('path');
const express = require('express');

const cookieParser = require('cookie-parser');
const startServer = require('./utils/startServer');

const {
    initializeWebServer
} = require('./socket_io/index');

const app = express();

// Create shared HTTP server
const server = http.createServer(app);

const io = initializeWebServer(server);
server.shutdown = async () => {
    await io.close();
    await require('./socket_io/user/userPresence').drain();
};

require('./models/relations/relationModels');

const authRouter = require('./routes/authRoute');
const chatRouter = require('./routes/chatRoute');
const groupRouter = require('./routes/groupRoute');

app.use(cookieParser());
app.use('/api/v1/tasks', require('./routes/taskRoute'));
app.use((req,res,next) => {
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.headers.origin &&
        req.headers.origin !== process.env.APP_ORIGIN) {
        return res.status(403).json({status:false,message:'Invalid origin'});
    }
    next();
});
app.use(express.json({limit:'64kb'}));

app.use(express.static(
    path.join(__dirname, 'public')
));

app.use('/', authRouter);
app.use('/chat', chatRouter);
app.use('/groups', groupRouter);

module.exports = server;
if (require.main === module) {
    startServer(server).catch(error => {
        console.error('Startup failed. Check settings and run npm run db:migrate.', error.name);
        process.exit(1);
    });
}
