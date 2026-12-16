
const fileReportService = require('../services/fileReportService');
const { sendErrorResp } = require('../utils/response');
const path = require('path');

const expenseReport = async (req, res) => {
    return res.sendFile(path.join(__dirname, '..', 'views', 'expenseReportView.html'));
}

const allDownloadFiles = async (req, res) => {
    try {
        return await fileReportService.getAllDownloadFiles(
            res,
            req.user.userId
        );
    } catch(error) {
       return sendErrorResp(res, 500, 'Unable to fetch downlod history');
    }
}

const getFile = async (req, res) => {
    const { filename } = req.params;

    try {
        const data = fileReportService.getFileData(filename);

        return res.status(200).json({
            status: true,
            message: 'Expense report retrieved successfully',
            data: data
        });
    } 
    catch(error) {
        return sendErrorResp(res, 500, 'Somthing wrong: filename or other');
    }
} 

const downloadExpense = async (req, res) => {

   try {
       const expenses = await req.user.getExpenses();
       const filename = `Expense-${req.user.userId}-${Date.now()}.json`;

       return await fileReportService.expenseDownload(
	   res,
           expenses,
           filename,
           req.user.userId
       );

   } catch(error) {
       return sendErrorResp(res, 500, 'Unable to downlod expense report');
   }
}

module.exports = {
    allDownloadFiles,
    downloadExpense,
    getFile,
    expenseReport
}
