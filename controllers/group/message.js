const { Op } = require("sequelize");
const db = require("../../utils/sequelizeDB");
const { AuthCheck, GroupMember, GroupMessage } = require("../../models/relations/relationModels");
const { sendToGroup } = require("../../socket_io");

function fail(status, message) {
  throw Object.assign(new Error(message), { publicStatus: status });
}

function positive(value) {
  return /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value));
}

// Lock the membership row until the operation completes, including a concurrent removal.
function memberOnly(action) {
  return async (req, res) => {
    try {
      const userId = Number(req.user?.userId);
      if (!positive(userId)) fail(401, "Sign in again.");
      if (!positive(req.params.groupId)) fail(400, "Invalid group ID.");
      const groupId = Number(req.params.groupId);
      const result = await db.transaction(async transaction => {
        const member = await GroupMember.findOne({
          where: { userId, groupId }, transaction, lock: transaction.LOCK.SHARE
        });
        if (!member) fail(403, "You are not a member of this group.");
        return action({ req, userId, groupId, transaction, joinedAt: member.joinedAt });
      });
      // Only publish committed messages. History remains available if delivery fails.
      if (result.message) {
        try { await sendToGroup(groupId, result.message); }
        catch (error) { console.error("Group delivery failed:", error.message); }
      }
      return res.status(result.message ? 201 : 200).json({ success: true, ...result });
    } catch (error) {
      if (!error.publicStatus) console.error("Group messages:", error.message);
      return res.status(error.publicStatus || 500).json({
        success: false, message: error.publicStatus ? error.message : "Group request failed."
      });
    }
  };
}

function serialize(row, sender, userId) {
  return {
    groupId: row.groupId, messageId: row.messageId, senderId: row.senderId,
    senderName: sender?.name || "Former member", message: row.message,
    createdAt: row.createdAt, isMine: Number(row.senderId) === userId
  };
}

exports.send = memberOnly(async ({ req, userId, groupId, transaction }) => {
  const text = req.body?.message;
  if (typeof text !== "string" || !text.trim() || text.trim().length > 4000) {
    fail(400, "Enter a message of 1 to 4000 characters.");
  }
  const sender = await AuthCheck.findByPk(userId, { attributes: ["name"], transaction });
  if (!sender) fail(401, "Sign in again.");
  const row = await GroupMessage.create({
    groupId, senderId: userId, message: text.trim()
  }, { transaction });
  return { message: serialize(row, sender, userId) };
});

exports.history = memberOnly(async ({ req, groupId, userId, joinedAt, transaction }) => {
  const { before } = req.query;
  const where = { groupId, createdAt: { [Op.gte]: joinedAt } };
  if (before !== undefined) {
    if (typeof before !== "string" || !positive(before)) fail(400, "Invalid history cursor.");
    where.messageId = { [Op.lt]: Number(before) };
  }
  const rows = await GroupMessage.findAll({
    where, transaction, limit: 51, order: [["messageId", "DESC"]],
    include: [{ model: AuthCheck, as: "sender", attributes: ["name"], required: false }]
  });
  const messages = rows.slice(0, 50).reverse().map(row => serialize(row, row.sender, userId));
  return { messages, nextBefore: rows.length > 50 ? messages[0].messageId : null };
});
