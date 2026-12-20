const path = require("path");
const { sendErrorResp } = require("../utils/response");

const chatService = require('../services/chatService');

const getAllUsers = async (req, res) => {
  const currentUserId = req.user.userId;

  return await chatService.allUsers(currentUserId, res);
}

const chatWithUser = (req, res) => {
  return res.sendFile(path.join(__dirname, '..', 'views', 'chatWindow.html'));
}

function getValidateUserDetail(req, res) {

    const senderId = Number(req.user.userId);
    const receiverId = Number(req.params.receiverId);

    if (!Number.isInteger(receiverId) || receiverId <= 0) {

        sendErrorResp(res, 400, 'Invalid receiver ID');

        return null;

    }

    if (senderId === receiverId) {

        sendErrorResp(res, 400, 'You cannot message yourself');

        return null;

    }

    return { senderId, receiverId };

}

async function markMessagesAsRead(req, res) {

    try {

        const receiverId = Number(req.user.userId);
        const senderId = Number(req.params.senderId);

        if (
            !Number.isSafeInteger(senderId) ||
            senderId <= 0 ||
            senderId === receiverId
        ) {
            return sendErrorResp(
                res,
                400,
                'Invalid sender ID'
            );
        }

        return await chatService.markMessagesAsRead(
            senderId,
            receiverId,
            res
        );

    } catch (error) {

        console.error(error);

        return sendErrorResp(
            res,
            500,
            'Failed to update read status'
        );

    }

}

const sendMessage = async (req, res) => {

    try {

        const users = getValidateUserDetail(req, res);

        if (!users) return;

        const { message } = req.body || {};

        if (
            typeof message !== 'string' ||
            !message.trim() ||
            message.trim().length > 4000
        ) {

            return sendErrorResp(
                res,
                400,
                'Invalid message'
            );

        }

        return await chatService.postMessage(res, {

            ...users,
            message: message.trim()

        });

    } catch (error) {

        console.error(error);

        return sendErrorResp(
            res,
            500,
            'Internal server error'
        );

    }

};

const getMessages = async (req, res) => {

    try {

        const users = getValidateUserDetail(req, res);

        if (!users) return;

        return await chatService.getMessages(res, users);

    } catch (error) {

        console.error(error);

        return sendErrorResp(
            res,
            500,
            'Internal server error'
        );

    }

};

module.exports = {
  chatWithUser,
  sendMessage,
  getMessages,
  getAllUsers,
  markMessagesAsRead
};