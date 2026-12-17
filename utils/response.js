
const sendErrorResp = (res, statusCode, message, check = false) => {
  
    if(check) {
        return res.status(statusCode).send(message);
    }

    return res.status(statusCode).json({
        status: false,
        message
    });

}

const sendSuccessResp = (res, statusCode, message, data = null) => {
  
    return res.status(statusCode).json({
        status: true,
        message,
        data
    });

}

function validateEmail(email, errors) {

  if (typeof email !== "string" || email.trim().length === 0) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address";
  }

}

function validatePassword(password, errors) {

  if (typeof password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters long";
  }

}

function validateName(name, errors) {

  if (typeof name !== "string" || name.trim().length === 0) {
    errors.name = "Name is required";
  }

}

function validatePhone(phone, errors) {

  if (typeof phone !== "string" || phone.trim().length === 0) {
    errors.phone = "Phone number is required";
  } else if (!/^\+?[\d\s()-]{7,15}$/.test(phone)) {
    errors.phone = "Enter a valid phone number";
  }

}

module.exports = {
    sendErrorResp,
    sendSuccessResp,
    validateName,
    validateEmail,
    validatePassword,
    validatePhone
}