# LoopDesk · System design

**Stage 3 proposal · 26 December 2026** · [Product requirements](../PRD.md) · [Implementation backlog](../issues/README.md)

Start in the [interactive wireframes](wireframes.html). Choose **Start in chat** to follow a request through agreement, a missed deadline and resolution. The example uses fictional accounts and an adjustable scenario clock.

| Design | Implementation question |
|---|---|
| [Data model and ER diagram](database.md) | How do agreements reference either message table, and how do we migrate safely? |
| [HTTP and socket contracts](api.md) · [OpenAPI JSON](openapi.json) | Which request, response and error shapes do clients use? |
| [State machine](states.md) | Which actor can change what, and what happens at a deadline? |
| [User flows and screen specifications](flows.md) | What do participants see on desktop, mobile, retry and access loss? |

## Runtime and boundaries

Keep the [existing Node application](../../server.js) and MySQL database. Express is the authority for task reads and writes. An optional Socket.IO signal tells open views to refresh. A stored activity record is the private inbox entry, so delivery survives a disconnected browser. No worker or external AI service is required for a manual follow-up.

```mermaid
flowchart TB
    R["Requester browser"] --> T["HTTPS reverse proxy"]
    O["Owner browser"] --> T
    subgraph app["One Node process"]
      H["HTTP server"]
      A["Express session middleware"]
      C["Existing chat and group routes"]
      V["Task routes and validation"]
      P["Source and participant policy"]
      S["Task service and transition rules"]
      Q["Sequelize transaction"]
      W["Socket.IO handshake and personal rooms"]
      H --> A
      H --> W
      A --> C
      A --> V
      V --> S
      S --> P
      S --> Q
      P --> Q
      S -. after commit .-> W
    end
    T --> H
    C --> D[("MySQL")]
    Q --> D
    W -. refresh signal via proxy .-> R
    W -. refresh signal via proxy .-> O
```

**Inherited boundary.** [Chat architecture](../../ARCHITECTURE.md) describes sign-in, refresh cookies, direct history and presence. Group messages use [membership and join-time checks](../../controllers/group/message.js). Existing routes, wire formats and read receipts remain unchanged. A chat read receipt never triggers acceptance.

**Proposed modules.** Mount `routes/taskRoute.js` at `/api/v1/tasks` behind the existing HTTP authenticator with a task-specific error adapter. Controllers parse strict bodies and serialize results. A task service owns transactions and injects a clock. A policy module resolves source visibility for reads, writes and sockets. Pure transition functions take a locked snapshot, command, actor and time. Sequelize models own persistence. Separate browser modules handle API calls, queue rendering and the detail panel. Reuse the authenticated chat shell and personal rooms.

## Follow-up under contention

```mermaid
sequenceDiagram
    actor R as Requester
    participant E as Express
    participant D as MySQL
    participant W as Socket.IO
    actor O as Owner
    R->>E: Confirm with key K and version 2
    E->>D: Begin, lock task and check both source grants
    alt Access denied
        E->>D: Roll back
        E-->>R: 404 without private fields
    else Same authorized key and payload
        E->>D: End without another write
        E-->>R: Original receipt
    else Version or eligibility changed
        E->>D: Roll back
        E-->>R: Conflict or cooldown
    else Eligible
        E->>D: Update task and insert one activity, commit
        E-->>R: 201 receipt
        E->>W: Recheck access and invalidate eligible sessions
        O->>E: Refresh now or on next load
        E-->>O: Authorized thread
    end
```

**Consistency.** Lock the task before checking the version or time. Acquire membership locks in ascending user ID order. Use one database UTC instant after lock acquisition for validation and activity time. A replay lookup precedes version and eligibility checks, but never precedes authorization. On deadlock, roll back the whole transaction and retry once with the same key. On an uncertain commit, retry only with that key. A failed socket emission cannot undo the commit.

## Access policy

| Resource | Required checks |
|---|---|
| Direct source | The authenticated requester and distinct owner must be exactly the stored sender and receiver in either order. Validate the canonical conversation pair and message ID. |
| Group source | Match message and group. Require both current membership rows and both join times at or before the message. A group admin receives no task privilege by role. |
| Owner choices | First verify the caller's source access. Return only eligible counterpart IDs and names. Recheck at creation. |
| Existing task | Authenticate, require requester or owner, then verify both source grants again. Apply before pagination, counts, history, replay and event delivery. Deny if the source is gone. |
| Lost access | Suppress the task for both participants. Clear open private content on denial, logout or session loss. A later rejoin cannot restore pre-join history. Already displayed information cannot be recalled. |

## Operations and failure recovery

- Serve the browser, API and socket endpoint on one HTTPS origin. Validate the origin of cookie-authenticated writes and socket handshakes. Keep credentials outside Git. Use an isolated database for tests. Resolve inherited hardcoded credentials and cookie inconsistencies before release.
- Bound request sizes, render notes as plain text, return private responses with `Cache-Control: no-store` and log only request ID, action, latency and outcome. Monitor denied requests, conflicts, cooldown rejections, retry counts and failed invalidations. Exclude titles, notes, cookies and request bodies.
- Refresh on page load, focus, reconnect, successful write and time boundary. Revalidate visible screens every 60 seconds while active. If a request fails, show a stale indicator and disable writes until refreshed. On 401, try the existing session renewal path once, then sign in again.
- Start with one process. Before horizontal scaling, share socket routing and presence across instances. SQL transactions remain authoritative. If guaranteed external notifications are added later, design a transactional outbox and explicit consent first.
- Run [migrations and rollback rehearsal](database.md) before enabling the task routes. Health checks cover application liveness and DB readiness. On DB outage return 503. Keep chat usable if only the task feature is disabled.

## Stage 4 sequence

LD-04 establishes CI and deterministic fixtures. LD-05 introduces storage and policy. LD-06 through LD-10 deliver the agreement, lists, thread and resolution. LD-11 adds optional invalidation. LD-12 exercises role, time, retry and viewport cases. The Stage 1 interviews remain open, so review pilot assumptions before treating this design as final.
