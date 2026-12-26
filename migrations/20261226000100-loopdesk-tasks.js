// Additive MySQL migration. Baseline chat tables must already exist.
const task = `CREATE TABLE Task (
  taskId CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  requesterId INT NOT NULL,
  ownerId INT NOT NULL,
  directMessageId INT NULL,
  groupMessageId INT NULL,
  title VARCHAR(120) NOT NULL,
  state VARCHAR(16) NOT NULL,
  dueAt DATETIME(3) NOT NULL,
  dueZone VARCHAR(64) NOT NULL,
  proposedDueAt DATETIME(3),
  proposedZone VARCHAR(64),
  lastFollowUpAt DATETIME(3),
  version INT NOT NULL,
  createdAt DATETIME(3) NOT NULL,
  updatedAt DATETIME(3) NOT NULL,
  FOREIGN KEY (requesterId) REFERENCES AuthCheck(userId) ON DELETE RESTRICT,
  FOREIGN KEY (ownerId) REFERENCES AuthCheck(userId) ON DELETE RESTRICT,
  FOREIGN KEY (directMessageId) REFERENCES UserChatting(messageId) ON DELETE RESTRICT,
  FOREIGN KEY (groupMessageId) REFERENCES GroupMessage(messageId) ON DELETE RESTRICT,
  CHECK (ownerId <> requesterId),
  CHECK ((directMessageId IS NULL) <> (groupMessageId IS NULL)),
  CHECK (state IN ('PENDING','ACTIVE','BLOCKED','DECLINED','COMPLETED')),
  CHECK ((proposedDueAt IS NULL AND proposedZone IS NULL) OR
         (proposedDueAt IS NOT NULL AND proposedZone IS NOT NULL AND state IN ('ACTIVE','BLOCKED'))),
  INDEX requesterQueue(requesterId,state,dueAt,taskId),
  INDEX ownerQueue(ownerId,state,dueAt,taskId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;

const event = `CREATE TABLE TaskEvent (
  eventId CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  taskId CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actorId INT NOT NULL,
  version INT NOT NULL,
  requestKey CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  action VARCHAR(24) NOT NULL,
  payload JSON NOT NULL,
  createdAt DATETIME(3) NOT NULL,
  FOREIGN KEY (taskId) REFERENCES Task(taskId) ON DELETE RESTRICT,
  FOREIGN KEY (actorId) REFERENCES AuthCheck(userId) ON DELETE RESTRICT,
  UNIQUE (actorId,requestKey),
  UNIQUE (taskId,version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`;

exports.up = async qi => {
  await qi.sequelize.query(task);
  await qi.sequelize.query(event);
};
exports.down = async qi => {
  await qi.dropTable('TaskEvent');
  await qi.dropTable('Task');
};
