
const express = require('express');
const router = express.Router();

const authenticateUser = require('../controllers/authenticator/authCheck');
const fileReportController = require('../controllers/fileReportController');

router.get('/download', authenticateUser, fileReportController.downloadExpense);
router.get('/data/download', authenticateUser,  fileReportController.allDownloadFiles);

router.get('/expense-report.html/:filename', authenticateUser, fileReportController.expenseReport);
router.get('/report/:filename', authenticateUser, fileReportController.getFile);

module.exports = router;
