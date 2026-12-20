const express = require("express");
const router = express.Router();

const authUser = require('../controllers/authentication/authenticate');
const chatController = require('../controllers/chatController');

router.get('/users', authUser, chatController.getAllUsers);
router.get("/chatWindow", authUser, chatController.chatWithUser);
router.get('/messages/:receiverId', authUser, chatController.getMessages);

router.post('/messages/:receiverId', authUser, chatController.sendMessage);

router.patch('/messages/read/:senderId', authUser, chatController.markMessagesAsRead);


module.exports = router;