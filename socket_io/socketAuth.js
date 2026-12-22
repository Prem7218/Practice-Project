
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const parseCookies = cookieParser();

module.exports = (io) => {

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
}