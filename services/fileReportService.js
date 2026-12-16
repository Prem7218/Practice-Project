
const { DownloadFileURL, AuthCheck } = require('../models/relation_models/relation');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const AWS = require('aws-sdk');

let s3bucket = new AWS.S3({
    accessKeyId: process.env.AWS_IAM_USER,
    secretAccessKey: process.env.AWS_IAM_KEY,
    region: process.env.AWS_REGION 
});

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

async function getFileData(filename) {

    console.log('Step 1: getFileData called');

    const params = {
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: filename
    };

    console.log('Step 2: S3 Parameters:', params);

    const resp = await s3bucket.getObject(params).promise();

    console.log('Step 3: S3 file retrieved successfully');

    const fileContent = resp.Body.toString('utf-8');

    console.log('Step 4: File converted to string');
    console.log('File size:', resp.Body.length);

    const data = JSON.parse(fileContent);

    console.log('Step 5: JSON parsed successfully');
    console.log('Is Array:', Array.isArray(data));

    return data;

}

async function uploadToS3(data, filename) {

    const BUCKET_NAME = process.env.AWS_BUCKET_NAME;
    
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
    getFileData
}