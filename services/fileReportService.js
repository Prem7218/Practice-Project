
const { DownloadFileURL, AuthCheck } = require('../models/relation_models/relation');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const jwt = require('jsonwebtoken');
const AWS = require('aws-sdk');

let s3bucket = new AWS.S3({
    accessKeyId: process.env.IAM_USER,
    secretAccessKey: process.env.IAM_KEY,
    region: process.env.AWS_REGION 
});

const authUserDetails = async (token, req, res, next) => {
    try {

        if (!token) {
            return sendErrorResp(res, 401, 'Token is required');
        }

        // Remove Bearer prefix if present
        token = token.replace(/^Bearer\s+/i, '');

        // Verify JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Fetch user from database
        const user = await AuthCheck.findByPk(decoded.userId);

        if (!user) {
            return sendErrorResp(res, 401, 'User not found');
        }

        req.user = user;
        
        next();

    } catch (error) {
        console.log(error)
        return sendErrorResp(res, 500, 'Internal Server Error');
    }
}

const getAllDownloadFiles = async (res, userId) => {
    try {
        const user = await AuthCheck.findByPk(userId);

        if (!user) {
            return sendErrorResp(res, 401, 'User not found');
        }

        const downloadFiles = await DownloadFileURL.findAll({
            attributes: ['filename', 'fileURL', 'date'],
            where: { userId },
            order: [['date', 'DESC']]
        }); 

        sendSuccessResp(res, 200, 'Download files fetched successfully', downloadFiles);
        
    } catch (error) {
        console.error('Error fetching download files:', error);
        sendErrorResp(res, 500, 'Internal Server Error');
    }
}

async function uploadToS3(data, filename) {

    const BUCKET_NAME = process.env.BUCKET_NAME;
    
    const params = {
        Bucket: BUCKET_NAME,
        Key: filename,
        Body: data,
        ACL: 'public-read',
        ContentType: 'application/json'
    };

    try {
        const s3Response = await s3bucket
        .upload(params)
        .promise();

        return s3Response.Location;

    } catch(error) {
        console.log('S3 Upload Error: ', error);
        throw error;
    }
}

const expenseDownload = async (res, expenses, filename, userId) => {

    try {
        const user = await AuthCheck.findByPk(userId);

        if (!user) {
            return sendErrorResp(res, 401, 'User not found');
        }

        const stringifiedExpenses = JSON.stringify(
            expenses, 
            null, 
            2
        );

        const fileURL = await uploadToS3(
            stringifiedExpenses, 
            filename,
            userId
        );

        // Save the file URL in the database
        await DownloadFileURL.create({
            filename,
            userId,
            fileURL
        });

        return sendSuccessResp(res, 200, 'URL', { filename, fileURL, date: new Date() });

    } catch(error) {
        console.log(error);
        sendErrorResp(res, 500, 'Unable to generate expense report');
    }
}

module.exports = {
    getAllDownloadFiles,
    expenseDownload,
    authUserDetails
}