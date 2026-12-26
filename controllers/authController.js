
const path = require('path');
const authService = require('../services/authService');
const { sendErrorResp, validateEmail, validatePassword, validateName, validatePhone } = require("../utils/response");


const loadPage = (req, res) => {
  // Already authenticated

  if (req.user) {
      return res.redirect('/chat/chatWindow');
  }

  // New user or expired session
  return res.sendFile(
    path.join(__dirname, '..', 'views', 'authPage.html')
  );
}

const signIn = (req, res) => {
  const errors = {};
  const { email, password } = req.body || {};

  validateEmail(email, errors);
  validatePassword(password, errors);

  if (Object.keys(errors).length > 0) {
    return sendErrorResp(res, 400, errors);
  }

  return authService.loginUser(res, { 
    email, 
    password 
  });
};

const signUp = (req, res) => {
  const { name, email, phone, password } = req.body || {};

  const errors = {};

  validateName(name, errors);
  validateEmail(email, errors);
  validatePhone(phone, errors);
  validatePassword(password, errors);

  if (Object.keys(errors).length > 0) {
    return sendErrorResp(res, 400, errors);
  }

  return authService.registerUser(res, { 
    name, 
    password, 
    email, 
    phone 
  });
};

module.exports = { 
  signUp, 
  signIn, 
  loadPage,  
};
