
const { AuthCheck } = require('../../models/relation_models/relation');
const { sendErrorResp } = require('../../utils/response');
const jwt = require('jsonwebtoken');

const authUserDetails = async (token, req, res, next) => {
    try {

        if (!token) {
            return sendErrorResp(res, 401, 'Token is required');
        }

        // Remove Bearer prefix if present
        token = token.replace(/^Bearer\s+/i, '');

        // Verify JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Fetch user from database
        const user = await AuthCheck.findByPk(decoded.userId);

        if (!user) {
            return sendErrorResp(res, 401, 'User not found');
        }

        req.user = user;
        
        next();

    } catch (error) {
        console.log(error)
        return sendErrorResp(res, 500, 'Internal Server Error');
    }
}

const authenticateUser = async (req, res, next) => {
    const token = req.header('Authorization');

    return authUserDetails(token, req, res, next);
};

module.exports = authenticateUser;