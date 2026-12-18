const express = require("express");
const router = express.Router();

const chatController = require('../controllers/chatController');

router.get("/chatWindow", chatController.chatWithUser);

module.exports = router;
