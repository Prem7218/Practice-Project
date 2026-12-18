
const { AuthCheck, UserChatting } = require('../models/relations/relationModels');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const { Op } = require('sequelize');

const allUsers = async (currentUserId, res) => {
  try {

    const users = await AuthCheck.findAll({
      where: {
        userId: {
          [Op.ne]: currentUserId
        }
      },
      attributes: ["userId", "name", "avatar"],
      raw: true,
    });

    const usersWithLastMessage = await Promise.all(
      users.map(async (user) => {

        const lastMessage = await UserChatting.findOne({
          where: {
            [Op.or]: [
              {
                senderId: currentUserId,
                receiverId: user.userId
              },
              {
                senderId: user.userId,
                receiverId: currentUserId
              }
            ]
          },

          attributes: [
            "message",
            "senderId",
            "createdAt"
          ],

          order: [
            ["createdAt", "DESC"],
            ["messageId", "DESC"]
          ],

          raw: true,
        });

        return {
          id: user.userId,
          name: user.name,
          avatar: user.avatar,

          lastMessage: lastMessage?.message ?? null,

          lastMessageTime: lastMessage?.createdAt ?? null,

          isMyMessage: lastMessage
            ? Number(lastMessage.senderId) === Number(currentUserId)
            : false
        };

      })
    );

    // Sort conversations by latest message
    usersWithLastMessage.sort((a, b) => {
      return (
        new Date(b.lastMessageTime || 0).getTime() -
        new Date(a.lastMessageTime || 0).getTime()
      );
    });

    return sendSuccessResp(
      res,
      200,
      "All users fetched successfully",
      usersWithLastMessage
    );

  } catch (error) {

    console.error("AllUsers Error:", error);

    return sendErrorResp(
      res,
      500,
      "AllUsers: Internal Server Error"
    );

  }
};

async function validateReceiver(receiverId) {
    const receiver = await AuthCheck.findByPk(receiverId, {
        attributes: ['userId'],
        raw: true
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
        const receiver = await validateReceiver(receiverId);

        if (!receiver) {
            return sendErrorResp(res, 404, "Receiver not found");
        }

        const messages = await UserChatting.findAll(
            {
                where: { 
                    [Op.or]: [
                        {
                            senderId: senderId,
                            receiverId: receiverId
                        },
                        {
                            senderId: receiverId,
                            receiverId: senderId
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
    getMessages,
    allUsers
}