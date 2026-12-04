
const { AuthCheck, ForgotPasswordRequests } = require('../models/relation_models/relation');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const getAllUsers = async (res) => {

    try {
        const users = await AuthCheck.findAll({
            attributes: ['name', 'totalExpense'],
            order: [['totalExpense', 'DESC']]
        });

        return sendSuccessResp(res, 200, 'Users fetched successfully', users);

    } catch(error) {
        return sendErrorResp(res, 500, error.message);
    }
}

const updateUserPremium =async (res, userId) => {

    try {
        const user = await AuthCheck.findByPk(userId);

        if(!user) {
            return sendErrorResp(res, 404, 'User not found, invalid link');
        }

        if (user.premium_user) {
            return sendSuccessResp(
                res,
                200,
                'User already has premium access',
                { premium_status: true }
            );
        }
        
        user.premium_user = true;
        await user.save();
        
        return sendSuccessResp(res, 200, 'Premium activated successfully', {
            premium_status: true
        });

    } catch(error) {
        console.error('Premium Activation Error:', error);
        return sendErrorResp(res, 500, error.message);
    }
}

const getUpdatePassword =async ({ updatedPassword, email, id }, res) => {

    try {
        const user = await ForgotPasswordRequests.findByPk(id);

        if(!user) {
            return sendErrorResp(res, 401, 'User not found, invalid link');
        }

        if(!user.isactive) {
            return sendErrorResp(res, 401, 'link is expire now, resend new mail!');
        }

        const hashedPassword = await bcrypt.hash(updatedPassword, 10);

        await AuthCheck.update({
            password: hashedPassword
        }, {
            where: {
                email
            }
        });

        await ForgotPasswordRequests.update({
            isactive: false
        }, {
            where: {
                id
            }
        });

        return sendSuccessResp(res, 200, 'Password Updated Successfully');

    } catch(error) {
        return sendErrorResp(res, 500, error.message);
    }
}

const getVerifyUser =async ({ email, password }, res) => {
    
    try {
        const user = await AuthCheck.findOne({
            where: {
                email
            }
        });

        if(!user) {
            return sendErrorResp(res, 401, 'Invalid email or password');
        }

        const isPasswordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if(!isPasswordMatch) {
            return sendErrorResp(res, 401, 'Invalid email or password');
        }

        const token = jwt.sign(
            { userId: user.userId },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return sendSuccessResp(
            res,
            200,
            'Login successful!',
            { token }
        );

    } catch(error) {
        return sendErrorResp(res, 500, error.message);
    }
}

const getRegisterUser =async ({ name, email, phone, password }, res) => {

    try {

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await AuthCheck.create({
            name, 
            email,
            phone,
            password: hashedPassword
        });

        const token = jwt.sign(
            { userId: newUser.userId },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return sendSuccessResp(res, 201, 'New Account Created!', { token });

    } catch(error) {
        if(error.name === 'SequelizeUniqueConstraintError') {
            return sendErrorResp(res, 401, 'User already present! use another email');
        }

        return sendErrorResp(res, 500, error.message);
    }
}

module.exports = {
    getVerifyUser,
    getRegisterUser,
    getUpdatePassword,
    getAllUsers,
    updateUserPremium
}