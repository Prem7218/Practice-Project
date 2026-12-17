const { AuthCheck } = require('../../models/relations/relationModels');
const { sendErrorResp } = require('../../utils/response');
const jwt = require('jsonwebtoken');

const authUserDetails = async (token, req, res, next) => {
  try {
    if (!token) {
      return sendErrorResp(res, 401, 'Authentication token is required');
    }

    // Remove Bearer prefix if token came from Authorization header
    const cleanToken = token.replace(/^Bearer\s+/i, '');

    // Verify JWT
    const decoded = jwt.verify(cleanToken, process.env.JWT_SECRET);

    // Fetch user (supports either userId as primary key or email lookup)
    const user = decoded.userId
      ? await AuthCheck.findByPk(decoded.userId, { attributes: { exclude: ['pass'] } })
      : await AuthCheck.findOne({ where: { email: decoded.email }, attributes: { exclude: ['pass'] } });

    if (!user) {
      return sendErrorResp(res, 401, 'User not found');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendErrorResp(res, 401, 'Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      return sendErrorResp(res, 401, 'Invalid token');
    }

    console.error('Auth Middleware Error:', error);
    return sendErrorResp(res, 500, 'Internal Server Error');
  }
};

const authenticateUser = async (req, res, next) => {
  // Check HTTP-only cookie first, then fallback to Authorization header
  const token = req.cookies?.token || req.header('Authorization');
  return authUserDetails(token, req, res, next);
};

module.exports = authenticateUser;
