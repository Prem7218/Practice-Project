
const express = require('express');
const path = require('path');
const db = require('./utils/sequelizeDB');
const cookieParser = require('cookie-parser');
const app = express();

require('./models/relations/relationModels');

const authRouter = require('./routes/authRoute');
const chatRouter = require('./routes/chatRoute');

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', authRouter);
app.use('/chat', chatRouter);

async function startServer() {
    try {
        await db.authenticate();

        console.log('Database connected successfully!');
        
        await db.sync();

        console.log('Tables synchronized!');

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server Hosted: http://localhost:${PORT}/`);
        });

        // https
        //     .createServer({ key: privateKey, cert: certificate }, app)
        //     .listen(PORT, () => {
        //         console.log(`Server Hosted: http://13.233.160.176/:${PORT}`);
        //     });

    } catch (error) {
        console.error('Server startup failed:', error);
        process.exit(1);
    }
};

startServer();