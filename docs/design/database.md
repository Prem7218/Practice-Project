# Storage and migration design

[System design](README.md) · [Transitions](states.md)

The six existing entities below show their relationship keys. **Task and TaskEvent are proposed.** Each agreement has one current snapshot and an append-only private activity stream. Both change in one transaction.

```mermaid
erDiagram
    AuthCheck ||--o{ UserChatting : sends
    AuthCheck ||--o{ UserChatting : receives
    AuthCheck ||--o{ ChatGroup : creates
    AuthCheck ||--o{ GroupMember : joins
    ChatGroup ||--o{ GroupMember : contains
    ChatGroup ||--o{ GroupMessage : contains
    AuthCheck ||--o{ GroupMessage : writes
    GroupMessage ||--o{ GroupMessageRead : tracks
    AuthCheck ||--o{ GroupMessageRead : reads
    AuthCheck ||--o{ Task : requests
    AuthCheck ||--o{ Task : owns
    UserChatting |o--o{ Task : directSource
    GroupMessage |o--o{ Task : groupSource
    Task ||--|{ TaskEvent : records
    AuthCheck ||--o{ TaskEvent : acts
    AuthCheck {
        int userId PK
        string email UK
        string name
    }
    UserChatting {
        int messageId PK
        int senderId FK
        int receiverId FK
        datetime createdAt
    }
    ChatGroup {
        int groupId PK
        int createdBy FK
    }
    GroupMember {
        int memberId PK
        int groupId FK
        int userId FK
        datetime joinedAt
    }
    GroupMessage {
        int messageId PK
        int groupId FK
        int senderId FK
        datetime createdAt
    }
    GroupMessageRead {
        int readId PK
        int messageId FK
        int userId FK
    }
    Task {
        char taskId PK
        int requesterId FK
        int ownerId FK
        int directMessageId FK
        int groupMessageId FK
        varchar title
        varchar state
        datetime dueAt
        varchar dueZone
        datetime proposedDueAt
        varchar proposedZone
        datetime lastFollowUpAt
        int version
        datetime createdAt
        datetime updatedAt
    }
    TaskEvent {
        char eventId PK
        char taskId FK
        int version
        int actorId FK
        char requestKey
        varchar action
        json payload
        datetime createdAt
    }
```

## New table constraints

- Use InnoDB, UUIDs in CHAR(36) with binary comparison, UTC DATETIME(3), utf8mb4 text, and the same integer type and signedness as referenced keys. Foreign keys restrict deletion. All columns are required except the two alternative source keys, proposed date and zone, and last follow-up.
- Require distinct requester and owner. Exactly one source FK is populated. Derive the conversation from the referenced row. Never join on a bare message number across the two tables. Multiple independent proposals from a message are allowed.
- Title is VARCHAR(120), state VARCHAR(16) in PENDING, ACTIVE, BLOCKED, DECLINED or COMPLETED. EXPIRED is derived. Zone columns hold IANA names up to 64 characters. Proposed time and zone must both be present or both absent, and may be present only in ACTIVE or BLOCKED. Enforce constraints in the service and verify enforced CHECK support during migration.
- Version starts at 1. Append one event for each successful command with that resulting version. Unique indexes on (taskId, version) and (actorId, requestKey) protect ordering and replay across all tasks, including concurrent creation. If the unique insert loses a race, roll back the entire transaction, reauthorize the winning task and compare its event.
- The event payload holds the canonical submitted fields, target and expected version, plus the outcome details such as previous due date, accepted date or closed proposal. Compare normalized inputs for retries. Do not duplicate chat text or credentials. Reconstruct immutable receipts from event columns. Activity responses expose only action, actor, version, time and public task details, never request keys.
- Index Task by (requesterId, state, dueAt, taskId) and (ownerId, state, dueAt, taskId). Index both source FKs. Check query plans for the two role views and the event index. Use role-specific queries with authorized joins before LIMIT. Batch latest owner events for visible tasks only.

## Migration runbook for LD-05

1. Confirm target database, existing table names, key types, foreign keys and membership uniqueness in an isolated restore. Snapshot schema and existing message, user and receipt counts. Back up data and prove the restore works.
2. Use a versioned migration to create Task then TaskEvent, constraints and indexes. Keep existing rows untouched. There is no conversion from old messages to agreements. Keep task models outside automatic startup sync until migrations own their lifecycle. Disable automatic sync for the managed deployment.
3. With the feature off, verify constraints using a direct message and a group message sharing an ID. Reject both-null, both-set, same-user and duplicate-key writes. Rehearse two concurrent creates. Verify rollback leaves no orphan task.
4. Enable for test accounts. Compare existing counts and exercise chat and membership removal. Enable generally only after verifying the previous app version can still use chat.
5. To roll back, disable routes and events, drain writes and revert the app first. Retain the additive tables for recovery. For a schema rollback export and verify both new tables, then drop TaskEvent before Task via the down migration on the approved target. MySQL DDL can commit independently. Inspect partial state before rerunning. Restore from the export and verify counts and event versions before re-enabling.

No schema or database has been changed by this document.
