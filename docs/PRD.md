# LoopDesk · Product requirements

**Planning draft v1 · 26 December 2026 · Solo build**

Workshop Day 1 is 26 December 2026. Day 30 is 24 January 2027 inclusive. This is an internal delivery target. The organizer's submission cutoff and eligibility of inherited code still need confirmation.

[Roadmap](ROADMAP.md) · [Issue backlog](issues/README.md) · [Discovery evidence](../codex-evidence/01-understand/README.md)

## Release decision

Build a private overdue follow-up workflow inside the existing chat. The requester should be able to answer three questions in one place. What was promised? Has anything changed? Who needs a follow-up today?

The owner selected overdue work as the first problem. Our initial audience is a small student or software project team. We have no independent incident data yet. On Day 3, review five interviews across at least two teams if available. Continue with the full workflow if at least three participants across two teams report a costly recent incident. Otherwise reassess whether finding context, obtaining a response or maintaining a second tracker is the real friction. If recruitment is incomplete, keep the prototype provisional and record the gap.

### Demonstration scenario

A teammate agrees in group chat to send API docs by Tuesday at 16:00. The demo organizer creates a request from that message. The teammate accepts. On Wednesday the organizer sees the missed deadline, checks the original message and sends one private request for an update. The teammate reports a blocker, proposes Thursday at noon and receives approval. The item leaves the overdue queue. Completion closes it permanently. A third group member cannot open the private follow-up.

## Feature priorities

| Priority | Capability | Reason |
|---|---|---|
| P0 | Explicit agreement linked to a direct or group message | Prevents read receipts and casual suggestions becoming obligations |
| P0 | My work and Waiting on others with overdue ordering | Identifies the next action without rereading chat |
| P0 | Reviewed private follow-up, last sent time and duplicate prevention | Addresses the chosen problem without publicly pressuring someone |
| P0 | Completion, blockers and mutually agreed date changes | Keeps reminders aligned with the latest status |
| P0 | Access checks, reliable reload, tests, CI and runnable release | Protects conversations and makes the demo reproducible |
| P1 | Live refresh across open tabs | Useful for speed. Reload remains the recovery path |
| P2 | Scheduled prompts and digests | Revisit after observing unwanted follow-ups and collecting consent preferences |
| P2 | AI extraction, Kanban, analytics, decision search and integrations | Additional workflows outside the first pilot |

## Product contract

| ID | User need | Acceptance rule |
|---|---|---|
| R1 | As a requester I can propose an agreement from chat. | Select a visible message, enter a trimmed title of 1–120 characters, one other eligible owner and a future date and time with an explicit zone. Show the source and local deadline before confirmation. Save once on retry. |
| R2 | As the proposed owner I control what I accept. | The proposal appears in my pending list. Only I can accept or decline. Neither pending nor declined items can be overdue. Reject acceptance after the proposed deadline and allow a fresh proposal. |
| R3 | As either party I can see my responsibilities. | Show separate owner and requester views, pending and closed items, and overdue items oldest due first with a stable ID tie-break. Show owner, local due time, state, latest response, last follow-up and a source link. Reload restores stored state. |
| R4 | As requester I can ask privately for a status update. | Preview recipient and editable message, cancel without writing, or confirm. Deliver to the owner's private task thread only. Show the same stored entry and server timestamp to both parties. No group post, email or automatic reminder. |
| R5 | As owner I can complete the work or explain a blocker. | Completion is terminal and removes the item from overdue. A blocker requires a note and remains visible. Clearing it returns work to active. Retain the chronological history with author and time. |
| R6 | As owner I can propose a new deadline. | One open proposal per active or blocked item. Only the requester approves or declines. Approval requires a still-future date. Keep the original date until approval. Preserve state and record the outcome. Completion closes pending proposals. |
| R7 | As a participant I can trust private context stays private. | Only requester and owner may access the task. Both must still be authorized for the original message at each read, write and live delivery. Hide inaccessible items and return no title, excerpt or owner details on denied requests. |
| R8 | As a mobile or keyboard user I can recover from mistakes. | At 360 px and desktop widths, show labeled controls, visible focus, text status, loading, empty, error and retry states. Preserve unsent edits after a recoverable error. Reconcile stale state before retry. |

### Time, identity and delivery rules

- Keep the existing message tables. Resolve a source by kind, conversation and message ID. Direct participants must match the pair. Group participants need current membership and a join date no later than the message. Membership alone never grants task access.
- Persist instants in UTC. Show local date, time and zone. Require confirmation of the offset for ambiguous local times and reject nonexistent times. At the exact deadline the item is still on time. Overdue means active or blocked with server time strictly after the agreed deadline. Re-evaluate on load, focus, deadline crossing and changes.
- A pending extension leaves the old deadline visible and pauses follow-up until resolved. Show the requester an action to review it. After a rejection, eligibility uses the prior due date and existing cooldown.
- Only the requester may send, only while overdue, with at most one successful send per task per rolling 24 hours. This interval is a pilot assumption. Display the next eligible time. Check permissions, state, cooldown and duplicate keys together at write time. A replay returns the original outcome. A competing new send must fail without a second entry.
- Use a persistent in-app thread so an offline owner sees the update on next load. Socket events may invalidate a view after commit. Avoid copying private task text into ordinary chat. Reject stale conflicting edits, refresh and explain the change.

## Measurement and release criteria

| Question | Measurement | Pilot target |
|---|---|---|
| Can people find the right item? | Time from opening a fixture to identifying the overdue item, owner and source | 4 of 5 within 30 seconds |
| Is follow-up faster? | Compare median draft time in matched existing-chat and LoopDesk scenarios using the [trial worksheet](../codex-evidence/01-understand/RESEARCH.md) | At least 30% faster, reporting failures separately |
| Can prompts reach the wrong person or repeat? | Count persisted prompts in denied, closed, extended, replay and simultaneous-send cases | Zero unauthorized or unintended duplicates |

Pilot goals are hypotheses. Report actual counts and missing observations. Release requires passing permission, deadline and duplicate tests, a working two-account demo with a third denied account, preserved direct and group messaging, a clean setup rehearsal, reviewed credentials and a runnable artifact. Capture limitations and real Codex usage with each milestone. A pilot shortfall informs the next iteration.

**Scope cuts.** Drop P1 first. If capacity is still short, limit the first pilot to direct-message sources and document that reduction before release. Preserve privacy, explicit agreement, completion, duplicate prevention and recovery tests.
