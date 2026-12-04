
const authService = require('../services/authenticationService');
const { sendErrorResp } = require('../utils/response');
const path = require('path');
const jwt = require('jsonwebtoken');

function decode(token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    return decoded;
}

const loadAuthPage = (req, res) => {
    return res.sendFile(path.join(__dirname, '..', 'views', 'authenticationView.html'));
}

const loadUpdatePage = (req, res) => {
    return res.sendFile(path.join(__dirname, '..', 'views', 'passwordUpdate.html'));
}

const allUsers = (req, res) => {
    return authService.getAllUsers(res);
}

const updatePremiumStatus =async (req, res) => {
    const decoded = decode(req.params.id);
    return authService.updateUserPremium(res, decoded.userId);
}

const updatePassword = (req, res) => {
    const id = req.params.id;
    const { updatedPassword, email } = req.body;

    if(
        typeof updatedPassword !== 'string' || !updatedPassword.trim() ||
        typeof email !== 'string' || !email.trim()
    ) {
        return sendErrorResp(res, 400, 'Invalid password or email');
    }

    return authService.getUpdatePassword({
        updatedPassword: updatedPassword.trim(), 
        email: email.trim(),
        id
    }, res);
}

const verifyUser = (req, res) => {
    const {
        email,
        password
    } = req.body;

    if(typeof password !== 'string' || password.length < 8) { 
        return sendErrorResp(res, 400, 'Password length minimum 8 characters');
    }

    if(typeof email !== 'string' || !email.trim()) {
        return sendErrorResp(res, 400, 'invalid email');
    }

    const trimEmail= email.trim();
    const trimPass = password.trim();

    if(trimPass.length < 8) { 
        return sendErrorResp(res, 400, 'Password length minimum 8 characters');
    }

    return authService.getVerifyUser({ 
        email: trimEmail,
        password: trimPass
    }, res);
}

const registerUser = (req, res) => {
    const {
        name, 
        email,
        phone,
        password
    } = req.body;

    if(typeof password !== 'string' || password.length < 8) { 
        return sendErrorResp(res, 400, 'Password length minimum 8 characters');
    }

    if(
        typeof name !== 'string' || !name.trim() || 
        typeof email !== 'string' || !email.trim() ||
        typeof phone !== 'string' || !phone.trim() || phone.length !== 10
    ) {
        return sendErrorResp(res, 400, 'invalid name or email or phone number');;
    }

    const trimName = name.trim();
    const trimEmail= email.trim();
    const trimPhone= phone.trim();
    const trimPass = password.trim();

    if(trimPass.length < 8) { 
        return sendErrorResp(res, 400, 'Password length minimum 8 characters');
    }

    return authService.getRegisterUser({
        name: trimName,
        email: trimEmail,
        phone: trimPhone,
        password: trimPass
    }, res);
}

module.exports = {
    allUsers,
    verifyUser,
    loadAuthPage,
    registerUser,
    updatePassword,
    loadUpdatePage,
    updatePremiumStatus
}