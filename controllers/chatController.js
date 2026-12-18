const path = require("path")

const chatWithUser = (req, res) => {
  return res.sendFile(path.join(__dirname, '..', 'views', 'chatWindow.html'));
}

module.exports = {
    chatWithUser
};