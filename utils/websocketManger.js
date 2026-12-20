const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const cookieParser = require('cookie-parser');

const {
    AuthCheck 
} = require('../models/relations/relationModels');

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
                    typeof decoded.email !== 'string' ||
                    !decoded.email.trim()
                ) {
                    throw new Error('Invalid email');
                }

                // Fetch user from database

                user = await AuthCheck.findOne({

                    where: {
                        email: decoded.email
                    },

                    attributes: ['userId'],
                    raw: true

                });

                if (!user) {
                    throw new Error('User not found');
                }

                const userId = Number(user.userId);

                if (
                    !Number.isSafeInteger(userId) ||
                    userId <= 0
                ) {
                    throw new Error('Invalid User ID');
                }

                // Store authenticated user ID

                socket.data.userId = userId;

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

                console.log('User Disconnected:', userId);

                console.log('Reason:', reason);

                console.log(
                    'Total Connections:',
                    io.sockets.sockets.size
                );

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

        console.log('User Connected:', userId);

        console.log('Socket ID:', socket.id);

        console.log(
            'Total Connections:',
            io.sockets.sockets.size
        );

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

    console.log('Event:', data.type);
    console.log('Target User:', userId);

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