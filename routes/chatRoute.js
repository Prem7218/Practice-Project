const express = require("express");
const router = express.Router();

const authUser = require('../controllers/authentication/authenticate');
const chatController = require('../controllers/chatController');

router.get("/chatWindow", chatController.chatWithUser);

router.get('/messages/:receiverId', 
    authUser,
    chatController.getMessages
);

router.post('/messages/:receiverId',
    authUser, 
    chatController.sendMessage
);

module.exports = router;