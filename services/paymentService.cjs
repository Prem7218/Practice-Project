
const { Payment } = require('../models/relation_models/relation');
const { Cashfree } = require("cashfree-pg");
const db = require("../utils/sequelizeDB");

const cashfree = new Cashfree(
    Cashfree.SANDBOX,
    process.env.CASHFREE_APP_ID,
    process.env.CASHFREE_SECRET_KEY
);

const createOrder = async (
    orderId,
    orderAmount,
    customerID,
    customerPhone
) => {
    let transactions;

    try {
        transactions = await db.transaction();

        const expiryDate = new Date(Date.now() + 60 * 60 * 1000);
        const formattedExpiryDate = expiryDate.toISOString();

        const request = {
            order_id: orderId,
            order_amount: orderAmount,
            order_currency: "INR",

            customer_details: {
                customer_id: customerID,
                customer_phone: customerPhone 
            },
            order_meta: {
                "return_url": `https://13.233.201.98/payroute/payment-status/"${orderId}`,
            },

            order_expiry_time: formattedExpiryDate,
        };

        const response = await cashfree.PGCreateOrder(request);

        await transactions.commit();

        return response.data;

    } catch(error) {
        await transactions.rollback();
        console.log(`Error creating order: `, error.message);
    }
};

const getPaymentStatus = async (orderId, paymentSessionId, userId) => {
    
    try {
        const response = await cashfree.PGOrderFetchPayments(orderId);

        let payments = response.data;
        let paymentStatus = 'PENDING';

        if(payments.some(payment => payment.payment_status === "SUCCESS")) {
            paymentStatus = "SUCCESS";
        } 
        else if (
            payments.length > 0 &&
            payments.every(payment => payment.payment_status === "FAILED")
        ) {
            paymentStatus = "FAILED";
        }

        for(const payment of payments) {

            await Payment.findOrCreate({
                where: {
                    paymentId: payment.cf_payment_id
                },

                defaults: {
                    orderId: payment.order_id,
                    paymentId: payment.cf_payment_id,
                    orderCurrency: payment.order_currency,
                    orderAmount: payment.order_amount,
                    paymentStatus: payment.payment_status,
                    paymentSessionId,
                    userId
                }
            })
        }

        console.log('Now Here: 4');

        return {
            orderId,
            paymentStatus,
            payments
        };

    } catch (error) {

        console.error(
            "Cashfree Verification Error:",
            error.response?.data || error.message
        );

        throw error;
    }
}

module.exports = {
    createOrder,
    getPaymentStatus
}

