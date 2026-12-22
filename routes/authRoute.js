const express = require("express");
const router = express.Router();

const authenticateUser = require("../controllers/authentication/authenticate");
const authController = require("../controllers/authController");

router.get("/", authenticateUser, authController.loadPage);

router.post("/signin", authController.signIn);
router.post("/signup", authController.signUp);

module.exports = router;
