
const fileReportService = require('../services/fileReportService');
const { sendErrorResp } = require('../utils/response');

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
    const filename = req.body.filename;

    try {
        return fileReportService.getFileData(filename);
    } 
    catch(error) {
        return sendErrorResp(res, 500, 'Somthing wrong: filename or other');
    }
} 

const downloadExpense = async (req, res) => {

   try {
       const expenses = await req.user.getExpenses();
       const filename = `Expense-${req.user.userId}-${Date.now()}.txt`;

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
    getFile
}
