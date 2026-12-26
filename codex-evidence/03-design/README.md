# Stage 3 · Design evidence

**26 December 2026** · [LD-03](../../docs/issues/LD-03.md) · [Codex usage U03](../MODEL-USAGE.md)

The owner requested a design before the scheduled interview review. This draft covers the [Stage 2 requirements](../../docs/PRD.md) against baseline `81555fc`. The pilot assumptions remain open. No interview results or completed implementation are claimed.

| Review question | Evidence | Decision |
|---|---|---|
| Where does private activity live? | [Architecture and sequence diagram](../../docs/design/README.md) | Same Node process, transactional HTTP commands, optional socket refresh |
| Can two source IDs collide? | [ER diagram and rollback](../../docs/design/database.md) | Two alternative foreign keys, exactly one populated |
| How are edits and retries distinguished? | [API](../../docs/design/api.md) and [OpenAPI](../../docs/design/openapi.json) | Version for stale changes, actor-scoped key for replay |
| When is follow-up allowed? | [State machine and test cases](../../docs/design/states.md) | Strictly after deadline, no pending extension, rolling 24-hour cooldown |
| How do the two people interact? | [Wireframes](../../docs/design/wireframes.html) and [screen flows](../../docs/design/flows.md) | Explicit acceptance, recipient preview, private responses and extension review |

## Verification performed

- Ran `node docs/design/check.cjs`. Local schema references resolved. Six operation IDs were unique, all nine action types matched the transition table and sample shapes and local design links passed. This is a focused consistency check, not full OpenAPI conformance testing.
- Opened the local HTML in isolated headless Edge at 1280 × 840 and 360 × 840. All 26 scenes had headings and no document-level horizontal overflow. Exercised every scene navigation button at both widths and checked its destination. Verified the denied screen content omitted fixture identities and title.
- Walked the scripted path from group chat through proposal, acceptance, overdue follow-up, blocker, date approval and completion. Both widths reached the empty overdue queue.
- Reviewed direct-pair and group join-time requirements against the existing chat model and group controller. Documented migration order, restore checks and rollback. No database writes were run.

## Remaining validation

The prototype uses fixed dates and actors, and its navigation simulates outcomes. It cannot prove server enforcement, concurrent writes, keyboard usability, time-zone correctness or recovery. LD-04 and LD-05 should establish isolated fixtures and exercise the authorization matrix. Revisit the cooldown, the lapsed-extension rule and private visibility with participants. No new remote issues or commits were created during this design session.
