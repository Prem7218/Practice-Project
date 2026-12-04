
const {
    createOrder,
    getPaymentStatus
} = require('../services/paymentService.cjs');
const { sendSuccessResp, sendErrorResp } = require('../utils/response');

const path = require('path');
const jwt = require('jsonwebtoken');

function decode(token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    return decoded;
}


const loadPaymentPage = (req, res) => {
    return res.sendFile(path.join(__dirname, '..', 'views', 'cashfreePayment.html'));
}

const processPayment = async (req, res) => {
    try {
        const orderId = "ORDER-" + Date.now();

        const orderAmount = 2000;
        const customerID = "1";
        const customerPhone = "9999999999";

        const order = await createOrder(
            orderId,
            orderAmount,
            customerID,
            customerPhone
        );

        sendSuccessResp(res, 200, {
            paymentSessionId: order.payment_session_id,
            orderId
        });

    } catch(error) {
        sendErrorResp(res, 500, 'Error processing payment');
    }
};

const paymentStatus = async (req, res) => {
    try {        
        const { orderId, paymentSessionId } = req.params;

        const userId = req.user.userId;

        const result = await getPaymentStatus(orderId, paymentSessionId, userId);

        return sendSuccessResp(res, 200, 'Payment verification completed', result);

    } catch (error) {
        sendErrorResp(res, 500, 'Unable to fetch payment status');
    }
}

module.exports = {
    processPayment,
    paymentStatus,
    loadPaymentPage
};