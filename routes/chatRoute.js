const express = require("express");
const router = express.Router();

const authUser = require("../controllers/authentication/authenticate");
const chatController = require("../controllers/chatController");

router.get("/chatWindow", authUser, chatController.getChatWindow);

router.get("/users", authUser, chatController.getUsers);

router.get("/messages/:receiverId", authUser, chatController.getMessages);

router.post("/messages/:receiverId", authUser, chatController.sendMessage);

router.patch(
  "/messages/read/:senderId",
  authUser,
  chatController.markMessagesAsRead,
);

module.exports = router;
