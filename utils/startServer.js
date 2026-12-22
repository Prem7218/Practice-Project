
const db = require('./sequelizeDB');

module.exports = async (server) => {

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