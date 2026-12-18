const express = require("express");
const router = express.Router();

const authUser = require('../controllers/authentication/authenticate');
const chatController = require('../controllers/chatController');

router.get("/chatWindow", authUser, chatController.chatWithUser);

router.get('/messages/:receiverId', 
    authUser,
    chatController.getMessages
);

router.get('/users', 
    authUser,
    chatController.getAllUsers
);

router.post('/messages/:receiverId',
    authUser, 
    chatController.sendMessage
);

module.exports = router;