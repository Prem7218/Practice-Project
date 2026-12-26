
const { AuthCheck } = require('../../models/relations/relationModels');
const { sendErrorResp } = require('../../utils/response');
const jwt = require('jsonwebtoken');


// Generate new access token

const generateAccessToken = (res, user) => {

    const payload = {
        userId: user.userId,
        email: user.email
    };

    const accessToken = jwt.sign(
        payload,
        process.env.JWT_SECRET,
        {
            expiresIn: '15m'
        }
    );

    res.cookie('token', accessToken, {
        httpOnly: true,
        secure: process.env.APP_ORIGIN.startsWith('https:'),
        sameSite: 'lax',
        path: '/',
        maxAge: 15 * 60 * 1000
    });

};

function verify(token, secret) {

    return jwt.verify(
        token,
        secret,
        { algorithms: ['HS256'] }
    );
}

// Authenticate user details

const authenticateUser = async (req, res, next) => {

    const token = req.cookies?.token;
    const refreshToken = req.cookies?.refreshToken;
    const authorization = req.header('Authorization');

    const isLoginPage =
        req.method === 'GET'
        && req.baseUrl === ''
        && req.path === '/';

    // Handle unauthenticated users

    const unauthorized = () => {

        if (isLoginPage) {
            return next();
        }

        if (req.baseUrl === '/api/v1/tasks') {
            return res.status(401).json({ error: { code: 'SESSION_REQUIRED', message: 'Sign in again.' }, serverNow: new Date() });
        }
        return sendErrorResp(
            res,
            401,
            'Session expired. Please login again'
        );

    };

    let shouldRefresh = false;

    try {

        let decoded = null;

        // Step 1: Verify access token

        if (token) {

            try {
                decoded = verify(
                    token,
                    process.env.JWT_SECRET
                );

            } catch (error) {

                if (error.name !== 'TokenExpiredError') {
                    return unauthorized();
                }

                // Access token expired
                shouldRefresh = true;
            }

        } 

        // Step 2: Bearer token authentication

        else if(authorization) {
            // Bearer token authentication

            const match = authorization.match(/^Bearer\s+(\S+)$/i);

            if (!match) {
                return unauthorized();
            }

            decoded = verify(
                match[1],
                process.env.JWT_SECRET
            );
        }

        // Step 3: Access token missing

        else {

            shouldRefresh = true;

        }


        // Step 4: Verify refresh token

        if (shouldRefresh) {

            if (!refreshToken) {
                return unauthorized();
            }

            decoded = verify(
                refreshToken,
                process.env.JWT_REFRESH_SECRET
            );
        }


        // Step 5: Validate decoded details

        if (
            !Number.isSafeInteger(decoded?.userId)
            || decoded.userId <= 0
            || typeof decoded.email !== 'string'
            || !decoded.email.trim()
        ) {
            return unauthorized();
        }


        // Step 6: Fetch user from database

        const user = await AuthCheck.findByPk(
            decoded.userId,
            {
                attributes: {
                    exclude: ['pass']
                }
            }
        );

        if (!user) {
            return unauthorized();
        }


        // Step 7: Generate new access token if required

        if (shouldRefresh) {
            generateAccessToken(res, user);
            console.log('Access token refreshed successfully');
        }


        // Step 8: Attach authenticated user

        req.user = user;
        return next();

    } catch (error) {

        if (
            error.name === 'TokenExpiredError'
            || error.name === 'JsonWebTokenError'
            || error.name === 'NotBeforeError'
        ) {

            if (shouldRefresh) {

                res.clearCookie('token', {
                    path: '/'
                });

                res.clearCookie('refreshToken', {
                    path: '/'
                });

            }

            return unauthorized();
        }

        console.error('Authentication Error:', error.name);
        if (req.baseUrl === '/api/v1/tasks') return next(error);

        return sendErrorResp(
            res,
            500,
            'Internal Server Error'
        );
    }
};


module.exports = authenticateUser;
