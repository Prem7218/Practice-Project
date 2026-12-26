# LoopDesk API v1

[OpenAPI 3.1 JSON](openapi.json) · [State and role guards](states.md) · [Storage](database.md)

Same-origin JSON endpoints. Existing chat routes keep their current envelopes. The base below is `/api/v1/tasks`. Use the existing HTTP identity from the access cookie or supported bearer header. Never accept an acting user ID in the body. Require JSON for writes, validate the origin for cookie requests and reject unknown fields. All responses are private and uncached.

| Operation | Request | Successful data |
|---|---|---|
| GET /eligible | kind, conversationId, messageId | Array of eligible counterpart IDs and names for the source picker |
| POST / | Source, ownerId, title, deadline | 201 receipt for create |
| GET / | role, optional bucket, cursor and limit | 200 task summaries, nextCursor, counts and refreshAt |
| GET /{taskId} | UUID | 200 task summary and source excerpt |
| GET /{taskId}/events | Optional afterVersion and limit | 200 events in ascending version and nextAfterVersion |
| POST /{taskId}/actions | One typed action and expectedVersion | 201 immutable command receipt |

Use the base without a trailing slash for collection requests. Source conversation IDs are `direct:17:42` in ascending numeric order or `group:8`. The server verifies that these values match the source row. Opening a source focuses the original message in chat, paging older group history as needed. The detail excerpt is plain text, capped at 240 characters, returned only after both access checks.

### Example exchange

```http
POST /api/v1/tasks HTTP/1.1
Content-Type: application/json
Idempotency-Key: 913bb298-dc1d-4aed-9aab-d1a0a857d852

{"source":{"kind":"group","conversationId":"group:8","messageId":51},"ownerId":42,"title":"Share API documentation","deadline":{"at":"2027-01-05T16:00:00+05:30","zone":"Asia/Kolkata"}}
```

```json
{"data":{"taskId":"37cb3f11-529e-489d-b997-60cb04e071dd","eventId":"931a6094-9d66-49c8-8a34-c78791e4640b","action":"create","version":1,"createdAt":"2027-01-04T04:30:00.000Z"},"serverNow":"2027-01-04T04:30:00.000Z"}
```

The owner posts `{"action":"accept","expectedVersion":1}`. After the deadline, the requester posts `{"action":"followUp","expectedVersion":2,"note":"Could you share the link or let me know what is blocked?"}`. Each uses a fresh Idempotency-Key. Fetch current detail after the receipt. A receipt describes the accepted command even if subsequent activity has changed the task.

| Action | Extra fields beyond action and expectedVersion |
|---|---|
| accept, decline, unblock, approve, reject | None |
| block, followUp | Required trimmed note, 1–1000 characters |
| complete | Optional trimmed note, 1–1000 characters |
| propose | deadline with at and zone |

### Consistency and time

The dashboard counts include all authorized tasks for the selected role before pagination. Overdue is a subset of open. The server returns the next relevant time boundary in refreshAt, or null. Compare it with serverNow to schedule a refresh. Only the server can authorize a send.

Task summaries and details return the current blocker event separately from latestOwnerEvent. A later date request does not hide the original blocker note. Only the owner can block, unblock, complete or propose. Only the requester can approve or reject. Use the latest availableActions and expectedVersion for every change.

After the example follow-up, the owner could submit `{"action":"block","expectedVersion":3,"note":"Waiting for sandbox access"}` followed by `{"action":"propose","expectedVersion":4,"deadline":{"at":"2027-01-08T12:00:00+05:30","zone":"Asia/Kolkata"}}`. The requested instant must be future and later than the agreed one. The requester chooses either `{"action":"approve","expectedVersion":5}` or `{"action":"reject","expectedVersion":5}`. The task stays blocked either way. The owner can clear the blocker with `{"action":"unblock","expectedVersion":6}` and finish with `{"action":"complete","expectedVersion":7,"note":"Documentation shared"}`.

The event history keeps the prior agreed date as previousDeadline and the requested date as deadline on proposals and decisions. A completion event with a deadline records the pending request that was closed without approval. Completed work is terminal. A lapsed request still requires rejection or completion. Approval and rejection preserve the latest follow-up timestamp.

- Use a fresh UUID key per user intent and retain it through timeouts. A key is unique per actor across both POST routes for the lifetime of the event. Same authorized canonical request returns the same receipt and 201 with a fresh serverNow. Target, action, expectedVersion or payload changes yield 409 KEY_REUSED. A rejected, uncommitted attempt reserves no key.
- After access and replay checks, compare expectedVersion against the locked row before checking state and cooldown. Refresh on 409. Never automatically resubmit a changed command. Keep drafts in memory until successful send, cancellation or access loss.
- Submit a timestamp with explicit offset and an IANA zone. Round-trip wall time and offset through that zone. Reject nonexistent or inconsistent times. For repeated hours show both offsets and require one. Return absolute server timestamps in UTC. Return deadlines with an offset valid for their zone.
- Role is owner or requester. Bucket open includes ACTIVE and BLOCKED. Overdue is the overdue subset. Pending excludes expired. Closed includes declined, completed and expired. Sort open, pending and overdue by dueAt then taskId ascending, closed by updatedAt then taskId descending. Use an opaque cursor bound to caller, role, bucket and last sort tuple. Reauthorize every page. Return null at the end. Refresh from page one after mutations. Event cursor is the last returned version when more entries remain.
- Lists include actors, source IDs, latest owner event summary, follow-up time and server-calculated eligible actions. The browser must not infer permission from a visible button. Server policy always wins.

### Failure contract

```json
{"error":{"code":"COOLDOWN","message":"A follow-up was already sent.","retryAt":"2027-01-07T04:30:00.000Z"},"serverNow":"2027-01-06T05:00:00.000Z"}
```

| HTTP | Codes | Client behavior |
|---|---|---|
| 400 | BAD_REQUEST | Correct malformed JSON, key, ID or cursor |
| 401 | SESSION_REQUIRED | Renew once or sign in |
| 403 | ACTION_FORBIDDEN | Valid participant with wrong role, or refused origin. Remove action |
| 404 | NOT_FOUND | Missing or hidden source or task. Clear private data and use the same generic message |
| 409 | STALE_VERSION, INVALID_STATE, KEY_REUSED, PROPOSAL_EXISTS | Refresh, preserve permitted drafts and require another review |
| 422 | VALIDATION | Show field errors for body, time, title, note or eligible owner |
| 429 | COOLDOWN | Show retryAt and disable sending until then |
| 500, 503 | INTERNAL, UNAVAILABLE | Show retry without stack traces. Reuse key on uncertain outcome |

### Optional live contract

After commit, send `tasks:refresh` with `{}` to eligible authenticated personal sessions only. Recheck membership and session expiry before emitting. Never broadcast task changes to a group. Debounce and fetch visible data on receipt. Reconnect, missed signals and duplicate signals all use the same authorized HTTP refresh. A socket acknowledgment never marks work done.
