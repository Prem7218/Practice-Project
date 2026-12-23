const { QueryTypes } = require('sequelize');

const db = require('../../utils/sequelizeDB');


module.exports = async (req, res) => {

    try {

        const currentUserId = Number(req.user?.userId);


        // Validate authenticated user

        if (
            !Number.isSafeInteger(currentUserId) ||
            currentUserId <= 0
        ) {

            return res.status(401).json({
                success: false,
                message: "Unauthorized user"
            });

        }


        // Fetch group conversations

        const groups = await db.query(`

            SELECT

                g.groupId AS id,

                g.groupName AS name,

                g.description,

                g.avatar,

                g.background,

                g.color,

                g.createdBy,

                g.createdAt,

                gm.role,

                gm.joinedAt,


                -- Latest message

                msg.messageId AS lastMessageId,

                msg.message AS lastMessage,

                msg.createdAt AS lastMessageTime,

                msg.senderId AS lastSenderId,

                sender.name AS lastSenderName,


                -- Total members

                (
                    SELECT COUNT(*)

                    FROM GroupMember AS members

                    WHERE members.groupId = g.groupId

                ) AS memberCount,


                -- Unread messages

                (
                    SELECT COUNT(*)

                    FROM GroupMessage AS unread

                    WHERE unread.groupId = g.groupId

                    AND unread.senderId <> :currentUserId

                    AND unread.createdAt >= gm.joinedAt

                    AND NOT EXISTS (

                        SELECT 1

                        FROM GroupMessageRead AS receipts

                        WHERE receipts.messageId = unread.messageId

                        AND receipts.userId = :currentUserId

                    )

                ) AS unreadCount


            FROM GroupMember AS gm


            INNER JOIN ChatGroup AS g

                ON g.groupId = gm.groupId


            LEFT JOIN GroupMessage AS msg

                ON msg.messageId = (

                    SELECT latest.messageId

                    FROM GroupMessage AS latest

                    WHERE latest.groupId = g.groupId

                    AND latest.createdAt >= gm.joinedAt

                    ORDER BY

                        latest.createdAt DESC,

                        latest.messageId DESC

                    LIMIT 1

                )


            LEFT JOIN AuthCheck AS sender

                ON sender.userId = msg.senderId


            WHERE gm.userId = :currentUserId


            ORDER BY

                COALESCE(msg.createdAt, g.createdAt) DESC,

                g.groupId DESC

        `, {

            replacements: {
                currentUserId
            },

            type: QueryTypes.SELECT

        });


        // Format conversation data

        const formattedGroups = groups.map(group => ({

            id: Number(group.id),

            conversationId: `group:${group.id}`,

            name: group.name,

            description: group.description,

            avatar: group.avatar,

            background: group.background,

            color: group.color,

            group: true,

            role: group.role,

            createdBy: Number(group.createdBy),

            createdAt: group.createdAt,

            joinedAt: group.joinedAt,

            memberCount: Number(group.memberCount),

            lastMessageId: group.lastMessageId,

            lastMessage: group.lastMessage || "",

            lastMessageTime:
                group.lastMessageTime || group.createdAt,

            lastSenderId: group.lastSenderId,

            lastSenderName: group.lastSenderName || "",

            isMyMessage:
                Number(group.lastSenderId) === currentUserId,

            unread: Number(group.unreadCount),

            messages: []

        }));


        return res.status(200).json({

            success: true,

            totalGroups: formattedGroups.length,

            groups: formattedGroups

        });


    } catch (error) {

        console.error("Get Groups Error:", error.message);

        return res.status(500).json({

            success: false,

            message: "Unable to fetch groups"

        });

    }

};