const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { AuthCheck } = require("../models/relations/relationModels");
const { sendErrorResp, sendSuccessResp } = require("../utils/response");

// Helper to issue both access and refresh tokens consistently
const setAuthCookies = (res, user) => {
  const payload = { userId: user.id, email: user.email };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });

  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: "7d",
  });

  const isProduction = process.env.NODE_ENV === "production";

  res.cookie("token", accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const registerUser = async (res, { name, password, email, phone }) => {
  try {
    const existingUser = await AuthCheck.findOne({ where: { email } });
    if (existingUser) {
      return sendErrorResp(res, 409, "Email already registered");
    }

    const encryptedPass = await bcrypt.hash(password, 10);

    const newUser = await AuthCheck.create({
      name,
      pass: encryptedPass,
      email,
      phone,
    });

    setAuthCookies(res, newUser);

    return sendSuccessResp(res, 201, "User Registered Successfully!");

  } catch (error) {
    console.error("RegisterUser Error:", error);
    return sendErrorResp(res, 500, "RegisterUser: Internal Server Error");
  }
};

const loginUser = async (res, { email, password }) => {
  try {
    const user = await AuthCheck.findOne({ where: { email } });

    console.log('Cones-1');

    if (!user) {
      return sendErrorResp(res, 401, "Invalid email or password");
    }

    console.log('Cones-1');

    const isPasswordValid = await bcrypt.compare(password, user.pass);

    console.log('Cones-1');

    if (!isPasswordValid) {
      return sendErrorResp(res, 401, "Invalid email or password");
    }

    console.log('Cones-1');

    setAuthCookies(res, user);

    console.log('Cones-1');

    return sendSuccessResp(res, 200, "Login Successful!");
    
  } catch (error) {
    console.error("LoginUser Error:", error);
    return sendErrorResp(res, 500, "LoginUser: Internal Server Error");
  }
};

module.exports = { registerUser, loginUser };
