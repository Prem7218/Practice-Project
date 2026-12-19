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

function getValidateUserDetail(res, req) {

  const senderId = req.user.userId;
  const receiverId = Number(req.params.receiverId);
  
  const { message } = req.body;

  if(!Number.isInteger(receiverId) || receiverId <= 0) {
    return sendErrorResp(res, 400, 'Invalid receiver ID');
  }

  if(senderId === receiverId) {
    return sendErrorResp(res, 400, 'You cannot message yourself');
  }

  return { senderId, receiverId, message };
}

const sendMessage = (req, res) => {
  
  try {
    const { senderId, receiverId, message } = getValidateUserDetail(res, req);

    if(typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 4000) {
      
      return sendErrorResp(res, 400, 'Invalid message');
    }

    return chatService.postMessage(res, {
      senderId, 
      receiverId,
      message
    });
  }
  catch(error) {
    console.error(error);

    return sendErrorResp(res, 500, 'Internal server error');
  }
}

const getMessages = (req, res) => {

  try {
    const { senderId, receiverId } = getValidateUserDetail(res, req);

    return chatService.getMessages(res, {
      senderId,
      receiverId
    });
  } 
  catch(error) {
    console.error(error);

    return sendErrorResp(res, 500, 'Internal server error');
  }
}

module.exports = {
  chatWithUser,
  sendMessage,
  getMessages,
  getAllUsers
};