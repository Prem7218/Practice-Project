const express = require("express");

const router = express.Router();

const authenticateUser = require("../controllers/authentication/authenticate");

const messages = require("../controllers/group/message");
const createGroup = require("../controllers/group/createGroup");
const getGroups = require("../controllers/group/getGroups");

// Authenticate all group routes

router.use(authenticateUser);

// Create new group
router.post("/", createGroup);

// Get authenticated user's groups
router.get("/", getGroups);

// Get group message history

router.get(
    "/:groupId/messages",
    messages.history
);


// Send group message

router.post(
    "/:groupId/messages",
    messages.send
);


module.exports = router;
