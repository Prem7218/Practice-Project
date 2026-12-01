const express = require('express');
const router = express.Router();

const fileReportController = require('../controllers/fileReportController');

router.get('/download', fileReportController.authenticateUser, fileReportController.downloadExpense);
router.get('/data/download', fileReportController.allDownloadFiles);

module.exports = router;