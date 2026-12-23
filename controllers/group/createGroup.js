
const {
    AuthCheck,
    ChatGroup,
    GroupMember
} = require('../../models/relations/relationModels');

const { Op } = require('sequelize');

const db = require('../../utils/sequelizeDB');

const { notifyGroupCreated } = require('../../socket_io');

const { sendErrorResp, sendSuccessResp } = require("../../utils/response");

module.exports = async (req, res) => {

    try {
        const creatorId = Number(req.user?.userId);

        const {
            groupName,
            description,
            members
        } = req.body ?? {};

        // Validate authenticated user

        if(!Number.isSafeInteger(creatorId) || creatorId <= 0) {
            return sendErrorResp(res, 401, 'Unauthorized user');
        }

         // Validate group name

         if(
            typeof groupName !== 'string' ||
            !groupName.trim() ||
            groupName.trim().length > 100
        ) {
            return sendErrorResp(res, 400, 'Group name must contain 1 to 100 characters');
        }

        // Validate description

        if(
            description != null &&
            (
                typeof description !== 'string' ||
                description.trim().length > 500
            ) 
        ) {
            return sendErrorResp(res, 400, 'Invalid group description');
        }

        // Validate members array
        
        if(!Array.isArray(members) || members.length === 0) {
            return sendErrorResp(res, 400, 'Please select group members');
        }

        // Validate member IDs

        const validIds = members.every(id => {

            const validType =
                typeof id === 'number' ||
                (
                    typeof id === 'string' &&
                    /^\d+$/.test(id)
                );

            return (
                validType &&
                Number.isSafeInteger(Number(id)) &&
                Number(id) > 0
            );

        });

        if (!validIds) {
            return sendErrorResp(res, 400, "Invalid member IDs");
        }

        // Remove duplicates and creator ID

        const uniqueMembers = [
            ...new Set(members.map(Number))
        ].filter(id => id !== creatorId);


        if (!uniqueMembers.length) {
            return sendErrorResp(res, 400, "Select at least one other member");
        }

        // Database transaction

        const group = await db.transaction(async (transaction) => {

            // Check whether all users exist

            const existingUsers = await AuthCheck.findAll({

                where: {
                    userId: {
                        [Op.in]: uniqueMembers
                    }
                },

                attributes: ['userId'],
                transaction,
                raw: true
            });

            if(existingUsers.length !== uniqueMembers.length) {

                const error = new Error(
                    'One or more selected users do not exist'
                );

                error.statusCode = 400;
                throw error;
            }

            // Create group

            const newGroup = await ChatGroup.create({
                
                groupName: groupName.trim(),
                
                description: description?.trim() || null,
                
                createdBy: creatorId
            
            }, { transaction });

            // Prepare group owner and members

            const groupMembers = [

                {
                    groupId: newGroup.groupId,
                    userId: creatorId,
                    role: 'OWNER'
                },

                ...uniqueMembers.map(userId => ({

                    groupId: newGroup.groupId,

                    userId,

                    role: 'MEMBER'

                }))
            ];

            // Insert all group members

            await GroupMember.bulkCreate(
                groupMembers,
                {
                    transaction,
                    validate: true
                }
            );


            return newGroup.get({ plain: true });

        });

        // Prepare response

        const groupData = {

            ...group,

            memberCount: uniqueMembers.length + 1,
            
            group: true

        };

        // Notify all connected members after commit

        try {

            await notifyGroupCreated(
                
                groupData,

                [creatorId, ...uniqueMembers]
            )
        }
        catch (socketError) {

            console.error(
                "Group Notification Error:",
                socketError.message
            );

        }

        // Send response

        return sendSuccessResp(
            res, 
            201, 
            'Group created successfully', 
            {
                group: {
                    ...groupData,
                    role: 'OWNER'
                }
            }
        );

    }
    catch (error) {

        console.error("Create Group Error:", error.message);

        if (error.statusCode === 400) {

            return res.status(400).json({
                success: false,
                message: error.message
            });

        }

        return res.status(500).json({

            success: false,

            message: "Unable to create group"

        });

    }
}