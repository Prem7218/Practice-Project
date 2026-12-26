# Chat application architecture

For the working invitation flow, see [Stage 4 setup](docs/BUILD.md). For the full plan, see the [Stage 3 system architecture](docs/design/README.md). It keeps the two existing message tables and adds private task activity. The optional conversation consolidation described below is outside the pilot.

The application runs as one Node.js process backed by MySQL. Express handles sign-in, history and writes. Socket.IO pushes changes to connected browsers. **A successful send means the database stored the message.** Only a later read update records that the recipient's client marked it read.

**Scope update at commit `81555fc`.** The diagrams, HTTP table and event list below cover the original direct-message flow. The application now also mounts [group routes](routes/groupRoute.js) at `/groups`. Authenticated users can create and list groups. The [group message controller](controllers/group/message.js) checks membership for history and sending. [Group delivery](socket_io/group/groupRoom.js) emits `new-group-message` to personal rooms. The implementation uses [separate group models](models/group/). [Group conversations](#group-conversations) describes an optional future schema consolidation.

## Runtime structure

```mermaid
flowchart LR
    B["Browser · HTML, CSS, JavaScript"]
    subgraph Node["Node.js · shared HTTP server"]
        E["Express routes"]
        A["HTTP authentication"]
        C["Controllers"]
        S["Auth and chat services"]
        O["Sequelize models"]
        W["Socket.IO handshake"]
        R["Personal rooms"]
        P["Presence queue"]
    end
    D[("MySQL")]
    B -->|HTTP| E
    E -->|public sign-in and registration| C
    E -->|root and chat| A
    A --> C
    A --> O
    C --> S
    S --> O
    O --> D
    B -->|access cookie| W
    W --> R
    S -->|messages and receipts| R
    R -->|targeted events| B
    R -->|first join or last leave| P
    P --> O
    P -->|status broadcast| B
```

| Component | Responsibility and source |
|---|---|
| Entry point | [server.js](server.js) attaches Socket.IO, registers associations, parses JSON and cookies, serves `public/` and mounts auth, direct, group and task routers. [startServer.js](utils/startServer.js) authenticates the DB connection, checks both task tables and then listens on `PORT` or 5000. Startup failure exits the process. |
| Browser | [Auth form](public/js/authPage.js) and [chat window](public/js/chatWindow.js) drive the [HTML views](views/). Chat keeps users, messages, selection and filters in memory. Theme persists in local storage. Clear chat only clears the local array. Reloading restores stored history. |
| HTTP | [Routes](routes/) dispatch to [controllers](controllers/) for validation and page delivery. [Services](services/) query models and write Express responses through [response helpers](utils/response.js). |
| Live updates | [Socket server](socket_io/index.js) owns the Socket.IO instance. [Browser handlers](public/js/handlers/) apply events and redraw affected views. |
| Persistence | [Sequelize connection](utils/sequelizeDB.js) supplies both [associated models](models/relations/relationModels.js). [CLI configuration](config/config.js) and [migrations](migrations/) are separate from startup. |

## Identity and sessions

1. Registration validates name, email, phone and password, checks email availability and hashes the password with bcrypt at cost 10. Sign-in compares the submitted password with the stored hash.
2. [Auth service](services/authService.js) signs JWTs containing `userId` and `email` with separate secrets. It sets HttpOnly, SameSite=Lax cookies with Secure on HTTPS named `token` (15 minutes) and `refreshToken` (7 days).
3. [HTTP middleware](controllers/authentication/authenticate.js) checks the access cookie first. Without it, a supplied Bearer token takes precedence over refresh. An expired access cookie or absent access credentials trigger refresh verification. Invalid Bearer credentials fail directly. The middleware loads the user without `pass` and assigns `req.user`. Refresh sets a new access cookie with Secure enabled on HTTPS.
4. [Socket authentication](socket_io/socketAuth.js) verifies the access cookie and claims at connection time. It stores the ID in `socket.data.userId`. It performs no database lookup or refresh. A reconnect after expiry can fail until an HTTP request renews the cookie. Established sockets have no expiry timer.

## HTTP contract

JSON success responses carry `{ status: true, message, data }`. Handled errors carry `{ status: false, message }`. Validation may return a field map in `message`. Protected routes return 401 without a valid session.

| Method and path | Input and effect | Success |
|---|---|---|
| GET `/` | Optional session | Auth HTML or redirect to chat |
| POST `/signup` | JSON name, email, phone, password | 201 and cookies |
| POST `/signin` | JSON email, password | 200 and cookies |
| GET `/chat/chatWindow` | Session | Chat HTML |
| GET `/chat/users` | Session | 200 with other users, presence, unread counts and full histories, latest conversation first |
| GET `/chat/messages/:receiverId` | Peer ID | 200 with both directions ordered by createdAt then messageId ascending |
| POST `/chat/messages/:receiverId` | JSON message, trimmed length 1–4000 | 201 with persisted row |
| PATCH `/chat/messages/read/:senderId` | Peer who sent the messages | 200 with updatedCount and readAt |

The server derives the acting user from the session. It rejects self-messaging and invalid peer IDs with 400. History and send check peer existence and return 404 for an unknown peer. Read updates can return zero matches. Duplicate registration returns 409.

## Delivery and read receipts

```mermaid
sequenceDiagram
    participant A as Alice
    participant H as Express and chat service
    participant D as MySQL
    participant S as Socket.IO
    participant B as Bob
    A->>H: POST /chat/messages/42
    H->>D: Check Bob and insert unread message
    D-->>H: Saved row with messageId
    H->>S: Emit new-message to user:42
    H-->>A: 201 with saved row
    alt Bob has connected sockets
        S-->>B: new-message
    else Bob opens the app later
        B->>H: GET /chat/users
        H->>D: Fetch histories
        H-->>B: Conversation and unread count
    end
    B->>H: PATCH /chat/messages/read/17
    H->>D: Mark unread rows from 17 to 42 read
    D-->>H: Updated count
    opt Count is positive
        H->>S: Emit message-read to user:17
        S-->>A: Receipt if connected
    end
    H-->>B: 200 with count and timestamp
```

Alice has ID 17 and Bob has ID 42. The sender's submitting tab uses the HTTP response. Other sender tabs receive no outgoing-message echo. An offline recipient can recover history from MySQL. Socket reconnect handlers log lifecycle events without reloading missed changes. A lost HTTP response after insertion leaves the sender uncertain, and a retry can create a duplicate.

| Server event | Audience | Payload |
|---|---|---|
| `connection-success` | Connecting socket | userId, message |
| `new-message` | All sockets in the recipient's personal room | Serialized UserChatting row |
| `message-read` | Original sender's personal room | senderId, receiverId, readAt, updatedCount |
| `user-status` | All connected clients | userId, isOnline and, when offline, lastSeen |

**Presence.** Each tab joins `user:<id>`. [Connection](socket_io/connEmit.js) and [disconnect](socket_io/disconnect.js) handlers schedule updates on first join and last departure. A [per-user promise queue](socket_io/user/userPresence.js) serializes socket-driven database writes and rechecks occupancy before broadcasting. A process crash can leave stored presence stale. The user list derives online status from local room membership.

**Browser state.** The browser loads history via `/chat/users` and connects the socket independently. A live event can race the initial snapshot. The list maps rows to `text`, `time` and `sent` or `received`, while the history endpoint returns database fields. The list mapper references `readAt` but the query omits it. The [receipt handler](public/js/handlers/messageRead.js) marks outgoing messages through the supplied timestamp. The server updates every unread row in that direction, including any that arrived before the update but after the browser rendered.

## Stored data

```mermaid
erDiagram
    AuthCheck ||--o{ UserChatting : sends
    AuthCheck ||--o{ UserChatting : receives
    AuthCheck {
        int userId PK
        string email UK
        string name
        string phone
        string pass
        string avatar
        string background
        string color
        boolean group
        boolean isOnline
        datetime lastSeen
    }
    UserChatting {
        int messageId PK
        int senderId FK
        int receiverId FK
        text message
        boolean isRead
        datetime readAt
        datetime createdAt
        datetime updatedAt
    }
```

Both user references declare restricted deletion. Messages start with `isRead=false` and nullable `readAt`. The [message model](models/userChattingModel.js) declares indexes on `(senderId, receiverId, createdAt)` for directional history and `(receiverId, isRead)` for unread queries. The [user model](models/authModel.js) disables automatic timestamps.

The two historical add-column migrations assume existing tables. The Stage 4 [migration runner](scripts/migrate.js) bootstraps an empty database or checks the six existing chat tables before adding Task and TaskEvent. Startup never synchronizes schemas.

## Recommended changes

### First release priorities

1. **Configuration.** Rotate the database password exposed in earlier commits before publication. Runtime and migration settings now share [one validator](config/settings.js).
2. **Validation.** Sign-in now creates its own error map. Align phone validation with the ten-character database field.
3. **History cost.** With N peers, the list service performs one user query plus N history queries and sends every message. Return only latest previews and unread aggregates. Fetch a selected conversation in pages using a stable `(createdAt, messageId)` cursor. Include read timestamps consistently.
4. **Recovery.** Give each send a client-generated ID unique per sender. Return the existing row on retry. Buffer events during snapshot loading, merge by message ID and resync on reconnect. Send a last-visible message ID with read updates to bound the affected rows.
5. **Deployment.** Begin with one Node process behind an HTTPS reverse proxy forwarding HTTP and Socket.IO traffic. Run versioned migrations before deployment. Monitor database latency, connection failures, send errors and reconnects. Back up MySQL and test restoring it.

### Group conversations

Keep the existing HTTP and Socket.IO boundaries. Introduce a conversation ID so a message can reach multiple members without copying its body for each recipient.

```mermaid
erDiagram
    AuthCheck ||--o{ Membership : joins
    Conversation ||--|{ Membership : includes
    Conversation ||--o{ Message : contains
    AuthCheck ||--o{ Message : writes
    Message ||--o{ Receipt : tracks
    AuthCheck ||--o{ Receipt : reads
```

| Proposed table | Key and behavior |
|---|---|
| Conversation | ID, kind (direct or group), title, creator, creation time. Enforce one direct conversation per ordered pair of lower and higher user IDs using a unique pair key. |
| Membership | Unique conversation ID and user ID pair, role, joinedAt and leftAt. Define history visibility for new and former members before rollout. |
| Message | ID, conversation ID, sender ID, client message ID, body and creation time. Index conversation ID, creation time and ID for paging. |
| Receipt | Unique message ID and reader ID pair with readAt. Absence means no recorded read. |

**Authorization and fan-out.** Create groups and manage membership through HTTP. Require an active membership for history, sends and receipts, and an owner or admin role for membership changes. Use `/chat/conversations/:id/messages` for reads and writes. After insertion, send the saved message to current members' personal rooms. Include the conversation ID in events. Remove departed members from future delivery.

**Migration.** Backfill one direct conversation and two memberships per distinct user pair. Preserve message IDs, ordering and timestamps. Convert read rows to recipient receipts and preserve unknown read times explicitly. Compare per-pair message counts and per-user unread totals before switching reads. Use a write pause for the final copy and validation, retaining the old tables for rollback before reopening writes.

### Scaling beyond one process

Keep MySQL authoritative. Add a shared Socket.IO adapter for cross-process events and shared presence with expiring connection records. Local room counts alone cannot determine global presence. Route polling requests for a session to the same instance if polling remains enabled. If crash recovery between database writes and event publication becomes necessary, commit an outbox record with each write and let a worker retry publication. Clients must tolerate repeated events.

### Verification plan

| Scenario | Expected result |
|---|---|
| Invalid sign-in followed by valid credentials | Second request succeeds independently after validation isolation |
| Expired access cookie with valid refresh cookie | Protected HTTP call renews access, then a fresh socket connects |
| Two tabs for Bob, one closes | Bob remains online until the last tab disconnects |
| Bob offline during send | Alice receives 201 and Bob sees one unread message on reload |
| Bob marks the same messages read twice | Second update returns zero and emits no additional receipt |
| Disconnect during send and retry | After retry protection, only one stored row and one rendered message remain |
| Group member removed | After group rollout, subsequent sends, reads and live delivery exclude that user |
