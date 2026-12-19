const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const { AuthCheck } = require('../models/relations/relationModels');

const parseCookies = cookieParser();

const clients = new Map();

function initializeWebSocket(server) {

    const wss = new WebSocket.Server({ server });

    wss.on('connection', (ws, req) => {

        ws.on('error', console.error);

        parseCookies(req, {}, async (parseError) => {

            let userId;

            try {

                if (parseError) {
                    throw parseError;
                }

                const token = req.cookies?.token;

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

                const user = await AuthCheck.findOne({

                    where: {
                        email: decoded.email
                    },

                    attributes: ['userId'],

                    raw: true

                });

                if (!user) {
                    throw new Error('User not found');
                }

                userId = Number(user.userId);

                if (
                    !Number.isSafeInteger(userId) ||
                    userId <= 0
                ) {
                    throw new Error('Invalid User ID');
                }

            } catch (error) {

                console.error(
                    'WebSocket Auth Error:',
                    error.message
                );

                ws.close(1008, 'Unauthorized');

                return;

            }

            // Ensure connection is still open

            if (ws.readyState !== WebSocket.OPEN) {
                return;
            }

            // Register authenticated user

            if (!clients.has(userId)) {

                clients.set(userId, new Set());

            }

            clients.get(userId).add(ws);

            console.log('User Connected:', userId);

            console.log(
                'Connected Users:',
                [...clients.keys()]
            );

            console.log(
                'Total Online Users:',
                clients.size
            );

            // Handle disconnection

            ws.on('close', () => {

                const sockets = clients.get(userId);

                sockets?.delete(ws);

                if (sockets?.size === 0) {

                    clients.delete(userId);

                }

                console.log('User Disconnected:', userId);

                console.log(
                    'Connected Users:',
                    [...clients.keys()]
                );

            });

            // Send connection confirmation

            ws.send(JSON.stringify({

                type: 'connection',

                message: 'Connected to WebSocket server'

            }));

        });

    });

    return wss;

}

function sendToUser(userId, data) {

    userId = Number(userId);

    console.log('Target User:', userId);

    console.log(
        'Connected Users:',
        [...clients.keys()]
    );

    const sockets = clients.get(userId);

    if (!sockets) {

        console.log('Receiver is not connected:', userId);

        return;

    }

    const payload = JSON.stringify(data);

    sockets.forEach(ws => {

        if (ws.readyState === WebSocket.OPEN) {

            ws.send(payload, (error) => {

                if (error) {

                    console.error(
                        'Delivery Error:',
                        error.message
                    );

                    return;

                }

                console.log('Message sent to User:', userId);

            });

        }

    });

}

function isUserOnline(userId) {

    return clients.has(Number(userId));

}

module.exports = {

    initializeWebSocket,
    sendToUser,
    isUserOnline

};