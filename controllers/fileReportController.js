
const fileReportService = require('../services/fileReportService');
const { sendErrorResp } = require('../utils/response');
const jwt = require('jsonwebtoken');

function decode(token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    return decoded;
}

const authenticateUser = async (req, res, next) => {
    const token = req.header('Authorization');

    return fileReportService.authUserDetails(token, req, res, next);
};

const allDownloadFiles = async (req, res) => {
    const decoded = decode(req.query.userId);

    if (!decoded.userId) {
        return sendErrorResp(res, 400, 'User ID is required');
    }

    return fileReportService.getAllDownloadFiles(res, decoded.userId);
}

const downloadExpense = async (req, res) => {

    if (!req.user) {
        return sendErrorResp(res, 401, 'User not authenticated');
    }

    const expenses = await req.user.getExpenses();
    const filename = `Expense-${req.user.userId}-${Date.now()}.json`;

    return fileReportService.expenseDownload(res, expenses, filename, req.user.userId);
}

module.exports = {
    allDownloadFiles,
    downloadExpense,
    authenticateUser
}