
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

        console.log('Requested filename:', filename);

        // Keep your authenticated ownership check here.

        const data = await fileReportService.getFileData(filename);

        console.log('Is Array:', Array.isArray(data));
        console.log('Data Type:', typeof data);

        return res.status(200).json({
            status: true,
            message: 'Expense report retrieved successfully',
            data: data
        });

    } catch(error) {

        console.error('===== GET FILE ERROR =====');

        console.error('Name:', error.name);
        console.error('Message:', error.message);
        console.error('Code:', error.code);
        console.error('Stack:', error.stack);

        return res.status(500).json({
            status: false,
            message: 'Unable to retrieve expense report'
        });

    }

};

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
