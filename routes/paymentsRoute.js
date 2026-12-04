const express = require('express');
const router = express.Router();

const authenticateUser = require('../controllers/authenticator/authCheck');
const paymentController = require('../controllers/paymentController');

router.get('/', paymentController.loadPaymentPage);

router.post('/pay', paymentController.processPayment);
router.get('/payment-status/:orderId/:paymentSessionId', authenticateUser, paymentController.paymentStatus);

module.exports = router;