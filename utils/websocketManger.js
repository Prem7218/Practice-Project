const { AuthCheck } = require('../models/relations/relationModels');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');

const parseCookies = cookieParser();

let io = null;
const presenceQueue = new Map();

// Update online/offline status sequentially

function updatePresence(userId) {

    const previous =
        presenceQueue.get(userId) || Promise.resolve();

    const current = previous
        .catch(console.error)
        .then(async () => {

            const isOnline = isUserOnline(userId);
            const data = { isOnline };

            if (!isOnline) {
                data.lastSeen = new Date();
            }

            await AuthCheck.update(data, {
                where: { userId }
            });

            // Broadcast only if status is still current

            if (isUserOnline(userId) === isOnline) {

                io.emit('user-status', {
                    userId,
                    ...data
                });

            }

        });

    presenceQueue.set(userId, current);

    return current.finally(() => {

        if (presenceQueue.get(userId) === current) {
            presenceQueue.delete(userId);
        }

    });

}

function initializeWebSocket(server) {

    io = new Server(server);

    io.use((socket, next) => {

        parseCookies(socket.request, {}, async (parseError) => {

            try {

                if (parseError) {
                    throw parseError;
                }

                const token = socket.request.cookies?.token;

                if (!token) {
                    throw new Error('Token not found');
                }

                // Verify JWT

                const decoded = jwt.verify(
                    token,
                    process.env.JWT_SECRET
                );

                // Validate email

                if (
                    typeof decoded.email !== 'string'
                    || !decoded.email.trim() 
                    || !Number.isSafeInteger(decoded.userId) 
                    || decoded.userId <= 0
                ) {
                    throw new Error('Invalid User ID OR Email Details...');
                }

                // Store authenticated user ID

                socket.data.userId = decoded.userId;

                next();

            } catch (error) {

                console.error(
                    'Socket.IO Auth Error:',
                    error.message
                );

                next(new Error('Unauthorized'));

            }

        });

    });

    // Connection Event

    io.on('connection', (socket) => {

        const userId = socket.data.userId;
        const room = `user:${userId}`;

        // Check previous connection status

        const wasOnline = isUserOnline(userId);

        // Join personal room

        socket.join(room);

        // Disconnection event

        socket.on('disconnect', async (reason) => {
            try {

                // Only mark offline if all sockets disconnected

                if (!isUserOnline(userId)) {
                    await updatePresence(userId);
                }

            } catch (error) {

                console.error(
                    'Disconnect Error:',
                    error.message
                );

            }
        });


        socket.on('error', (error) => {

            console.error(
                'Socket Error:',
                error.message
            );

        });

         // Mark online on first connection

        if (!wasOnline) {
            updatePresence(userId).catch(error => {

                console.error(
                    'Presence Error:',
                    error.message
                );

            });
        }

        // Connection confirmation

        socket.emit('connection-success', {
            userId,
            message: 'Connected to Socket.IO server'
        });

    });

    return io;

}

function sendToUser(userId, data) {

    if (!io) return;

    const room = `user:${Number(userId)}`;

    io.to(room).emit(
        data.type,
        data.data
    );
}

function isUserOnline(userId) {

    if (!io) return false;

    const room = `user:${Number(userId)}`;
    const sockets = io.sockets.adapter.rooms.get(room);
    
    return Boolean(sockets?.size);
}

module.exports = {

    initializeWebSocket,
    sendToUser,
    isUserOnline

};