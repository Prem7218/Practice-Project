
const { AuthCheck, UserChatting } = require('../models/relations/relationModels');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const { Op } = require('sequelize');

async function validateReceiver(receiverId) {
    const receiver = await AuthCheck.findByPk(receiverId, {
        attributes: ['userId']
    });

    return receiver;
}

const postMessage = async (res, { senderId, receiverId, message }) => {

    try {
        const receiver = validateReceiver(receiverId);

        if(!receiver) {
            sendErrorResp(res, 404, 'Receiver not found');
        }

        const newMessage = await UserChatting.create({

            senderId,
            receiverId,
            message: message.trim()

        });

        return sendSuccessResp(
            res, 
            201, 
            'Message sent successfully', 
            newMessage
        );
    } 
    catch(error) {
        console.error(error);
        return sendErrorResp(res, 500, 'Internal server error');
    }
}

const getMessages = async (res, { senderId, receiverId }) => {

    try {
        const receiver = validateReceiver(receiverId);

        const messages = await UserChatting.findAll(
            {
                where: { 
                    [Op.or]: [
                        {
                            senderId,
                            receiverId
                        },
                        {
                            receiverId: receiverId,
                            senderId: senderId
                        }
                    ]
                },
                order: [
                    ['createdAt', 'Asc'],
                    ['messageId', 'Asc']
                ],

                raw: true
            }
        );

        return sendSuccessResp(res, 200, 'Messages fetched successfully', messages);
    } 
    catch(error) {
        console.error(error);
        return sendErrorResp(res, 500, 'Internal server error');
    }
}

module.exports = {
    postMessage,
    getMessages
}