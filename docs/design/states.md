# Task state machine

[System design](README.md) · [API](api.md)

```mermaid
stateDiagram-v2
    [*] --> PENDING : requester creates
    PENDING --> ACTIVE : owner accepts before deadline
    PENDING --> DECLINED : owner declines before deadline
    PENDING --> EXPIRED : deadline reached
    ACTIVE --> BLOCKED : owner reports blocker
    BLOCKED --> ACTIVE : owner clears blocker
    ACTIVE --> COMPLETED : owner completes
    BLOCKED --> COMPLETED : owner completes
    COMPLETED --> [*]
    DECLINED --> [*]
    EXPIRED --> [*]
```

EXPIRED is a read-time projection of PENDING when now ≥ dueAt. It never creates an event or changes the version. Create a new proposal with a new ID to start over. No reopen, reassignment or deletion in v1.

| Action | Actor | Effective state before | Result and guard |
|---|---|---|---|
| create | Requester | No task | PENDING, distinct eligible owner, future instant |
| accept | Owner | PENDING | ACTIVE |
| decline | Owner | PENDING | DECLINED |
| block | Owner | ACTIVE | BLOCKED with a required note |
| unblock | Owner | BLOCKED | ACTIVE, retain prior notes |
| complete | Owner | ACTIVE or BLOCKED | COMPLETED, clear any proposed date, retain its history |
| propose | Owner | ACTIVE or BLOCKED | Save one future date later than the agreed time. Reject if a proposal exists |
| approve | Requester | ACTIVE or BLOCKED | Replace agreed date and zone with the still-future proposal, then clear it |
| reject | Requester | ACTIVE or BLOCKED | Clear an existing proposal, even if its proposed date has passed |
| followUp | Requester | ACTIVE or BLOCKED | Append one private message and set lastFollowUpAt if eligible |

### Independent extension and timing rules

```mermaid
stateDiagram-v2
    [*] --> None
    None --> AwaitingReview : propose
    AwaitingReview --> None : approve future date
    AwaitingReview --> None : reject
    AwaitingReview --> None : complete
    AwaitingReview --> Lapsed : proposed instant reached
    Lapsed --> None : reject or complete
```

A lapsed proposal remains visible for rejection and continues to pause prompts. A block or unblock preserves the proposal. Approval preserves ACTIVE or BLOCKED. The original deadline stays in force until approval. Neither approval nor rejection resets the 24-hour timer.

```text
open = state in {ACTIVE, BLOCKED}
overdue = open AND serverNow > dueAt
cooldownEndsAt = lastFollowUpAt + 24 elapsed hours, or null
canFollowUp = authorized requester AND overdue AND no proposal
              AND (cooldownEndsAt is null OR serverNow >= cooldownEndsAt)
```

At the exact deadline an active item remains on time. The earliest possible overdue instant is dueAt + 1 ms. Distinguish the initial invitation expiry at equality. Display the next possible send time as the later of that instant and cooldown end when open with no proposal. Otherwise show the blocking reason. Never send automatically.

### Deterministic acceptance cases

| Fixture | Expected result |
|---|---|
| PENDING at dueAt, owner submits accept | EXPIRED, conflict, no event |
| ACTIVE at dueAt then 1 ms later | On time then overdue, no version bump |
| BLOCKED and overdue, extension awaiting review | Still overdue, no prompt. Unblock leaves review pending |
| Owner completes while requester previews a message | Older version fails. Reload shows COMPLETED and no send action |
| Same authorized retry key after completion | Return original successful receipt without another prompt |
| Two distinct keys race with the same version | One commit. The other receives a stale version conflict |
| Fresh version 1 ms before cooldown end, then at end | 429 then eligible if still overdue |
| Owner rejoins group after source time | Both views lose access, including old retries |
| New York local 02:30 on 14 March 2027 | Reject nonexistent local time |
| New York local 01:30 on 7 November 2027 | Require selection of UTC offset before confirmation |
