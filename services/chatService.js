
const { AuthCheck, UserChatting } = require('../models/relations/relationModels');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const { Op } = require('sequelize');
const {
    sendToUser,
    isUserOnline
} = require('../utils/websocketManger');

async function markMessagesAsRead(
    senderId,
    receiverId,
    res
) {

    try {

        const readAt = new Date();

        const [updatedCount] = await UserChatting.update(

            {
                isRead: true,
                readAt
            },

            {
                where: {
                    senderId,
                    receiverId,
                    isRead: false
                }
            }

        );

        // Notify the original sender

        if (updatedCount > 0) {

            sendToUser(senderId, {

                type: 'message-read',

                data: {
                    senderId,
                    receiverId,
                    readAt,
                    updatedCount
                }

            });

        }

        return sendSuccessResp(
            res,
            200,
            'Messages marked as read',
            {
                updatedCount,
                readAt
            }
        );

    } catch (error) {

        console.error('Read Status Error:', error);

        return sendErrorResp(
            res,
            500,
            'Failed to update read status'
        );

    }

}

const allUsers = async (currentUserId, res) => {
  try {

    const users = await AuthCheck.findAll({
      where: {
        userId: {
          [Op.ne]: currentUserId
        }
      },
      attributes: [
        "userId", 
        "name", 
        "avatar",
        "background",
        "color",
        "isOnline",
        "lastSeen",
        "group"
      ],
      raw: true,
    });

    const usersWithMessages = await Promise.all(
      users.map(async (user) => {

        const messages = await UserChatting.findAll({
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
            "messageId",
            "isRead",
            "message",
            "senderId",
            "receiverId",
            "createdAt"
          ],

          order: [
            ["createdAt", "ASC"],
            ["messageId", "ASC"]
          ],

          raw: true,
        });

        // Calculate unread received messages
        const unread = messages.filter(msg =>
          Number(msg.receiverId) === Number(currentUserId) &&
          !msg.isRead
        ).length;

        return {
          id: user.userId,
          name: user.name,
          avatar: user.avatar,
          background: user.background,
          color: user.color,
          online: isUserOnline(user.userId),
          lastSeen: user.lastSeen,
          group: Boolean(user.group),
          unread,

          messages: messages.map(msg => ({

              messageId: msg.messageId,

              text: msg.message,

              type:
                  Number(msg.senderId) === Number(currentUserId)
                      ? "sent"
                      : "received",

              time: msg.createdAt,

              isRead: Boolean(msg.isRead),

              readAt: msg.readAt

          }))
        };

      })
    );

    // Sort users by their latest conversation message
    usersWithMessages.sort((a, b) => {

      const aTime = a.messages.at(-1)?.time;
      const bTime = b.messages.at(-1)?.time;

      return (
        new Date(bTime || 0).getTime() -
        new Date(aTime || 0).getTime()
      );

    });

    return sendSuccessResp(
      res,
      200,
      "All users fetched successfully",
      usersWithMessages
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
        const receiver = await validateReceiver(receiverId);

        if(!receiver) {
          return sendErrorResp(res, 404, 'Receiver not found');
        }

        const newMessage = await UserChatting.create({
            senderId,
            receiverId,
            message: message.trim(),
            isRead: false
        });

        console.log('Sender ID:', senderId);
        console.log('Receiver ID:', receiverId);
        console.log('Message ID:', newMessage.messageId);

        sendToUser(receiverId, {

            type: 'new-message',
            data: newMessage.toJSON()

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
    allUsers,
    markMessagesAsRead
}