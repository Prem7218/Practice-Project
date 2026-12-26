# User flows and wireframe guide

[Open the interactive wireframes](wireframes.html) · [State guards](states.md) · [API](api.md)

Open the local HTML file in a browser. Choose **Start in chat**, then select the first action at each step. Use **Scene** to explore exceptions and **Mobile preview** to narrow the layout. The walkthrough switches between Dev and Mira to show both sides. Production users stay in their own authenticated accounts. Dates, recipients and example conversations are fixed fixtures. Text edits last only in memory. The prototype sends nothing.

## Primary interaction

```mermaid
flowchart TD
    A["Dev selects a direct or group message"] --> B["Pick eligible owner, title and zoned deadline"]
    B --> C["Review source and send proposal"]
    C --> D{"Mira responds"}
    D -->|Decline or expire| E["Closed invitation"]
    D -->|Accept| F["My work and Waiting on others"]
    F -->|Complete| G["Closed with history"]
    F -->|Deadline passes| H["Dev checks overdue item and source"]
    H --> I["Preview private follow-up"]
    I -->|Cancel| H
    I -->|Confirm| J["Mira sees the private thread"]
    J -->|Complete| G
    J -->|Report blocker| K["Blocked with note"]
    K -->|Clear blocker| F
    K -->|Ask for more time| L{"Dev reviews new date"}
    L -->|Reject| K
    L -->|Approve| M["Still blocked with revised deadline"]
    M -->|Complete| G
    M -->|Clear blocker| F
```

## Production layout

The proposed shell adds **Work** alongside the existing chat. The walkthrough isolates one decision at a time. The combined layouts below specify the full list and detail views.

```text
Desktop · requester
┌──────────────────┬───────────────────────────┬────────────────────────────┐
│ LoopDesk         │ Waiting on others         │ Share API documentation    │
│ Chat             │ Open  Overdue  Pending    │ Mira · Blocked · Overdue   │
│ Work             │ Closed                    │ Tue 5 Jan 16:00 IST        │
│                  │                           │ View original message      │
│ My work          │ > Share API documentation │                            │
│ Waiting on others│   Mira · 5 Jan · Blocked  │ Latest response            │
│                  │                           │ Waiting for sandbox access │
│                  │   Design review           │ Last sent Wed 10:00 IST    │
│                  │   Jo · 6 Jan · Active     │ Next eligible Thu 10:00    │
│                  │                           │ Private activity           │
└──────────────────┴───────────────────────────┴────────────────────────────┘

Mobile · owner                   Mobile · requester
┌────────────────────────────┐   ┌────────────────────────────┐
│ ‹ My work                  │   │ ‹ Waiting on others        │
│ Share API documentation    │   │ Review date change         │
│ Dev requested · Overdue    │   │ Mira · Blocked             │
│ Tue 5 Jan 16:00 IST        │   │ Agreed Tue 5 Jan 16:00     │
│ [View original]            │   │ Proposed Thu 7 Jan 12:00   │
│ Private activity           │   │ Asia/Kolkata · UTC+05:30   │
│ Dev · Any update?          │   │ Follow-ups paused          │
│ [Blocker note            ] │   │ [Approve]  [Reject]        │
│ [Report blocker] [Done]    │   │ [View private history]     │
└────────────────────────────┘   └────────────────────────────┘
```

## Screen behavior and acceptance

| Screen | Action and response | Recovery |
|---|---|---|
| Message menu and proposal · R1 | Open from a message. For direct chat select the peer automatically. For groups load eligible names. Show the original excerpt, editable title, date, time and zone. Preview the exact local deadline. | No eligible owner disables submit. Invalid time shows an inline explanation. An ambiguous hour requires selecting an offset. Cancel returns focus to the message. |
| Invitation · R2 | Owner opens Pending, checks the requester, date and source, then accepts or declines. Requester sees pending without send controls. | Expiry moves it to Closed. Offer the requester a new proposal from the source. Never accept a stale invitation. |
| Lists and detail · R3 | Switch roles and filters. Open the oldest overdue item. Source navigation returns to the message with highlight and a back link. Preserve filter, scroll and focus on return. | Empty view names the filter. Loading shows progress. Failed load offers Retry without presenting an empty list as fact. |
| Private composer · R4 | Identify the single recipient, show the last send time, edit and confirm. Disable during submission. Show the stored entry with time and next eligible time after success. | Cancel writes nothing. Preserve text on timeout, retry with the same key. On conflict refresh before allowing another action. |
| Owner response · R5 | Show activity oldest first. Completion removes the item from open views. A note is required to block. Allow clearing the blocker without changing its deadline. | If completed elsewhere, show the new closed state and stop all prompts. |
| Review · R6 | Show old and new dates together, explicitly labeled with zones. Owner can propose while active or blocked. Requester approves or rejects. | A lapsed date can only be rejected or closed by completion. Keep the old deadline and show why follow-up is paused. |
| Denied · R7 | For absent, third-party or revoked sources, replace details with the same unavailable screen. | Remove cached content and drafts. Return to a freshly authorized list. Never show the last known title. |
| All screens · R8 | Use labeled inputs, visible keyboard focus, text status and polite announcements. At 360 px use a single column with primary actions in reach. | Escape closes an unsent dialog. Restore focus to its trigger. Focus the first invalid field. Keyboard order follows reading order. |

## Review paths

1. **Normal** — Group chat → propose → accept → advance to Wednesday → draft → send → owner → block → new date → approve → complete. Verify the final queue is empty.
2. **No agreement** — Try direct chat → propose → decline or simulate expiry. Both outcomes have no follow-up action.
3. **Concurrent change** — Open a private draft, edit it and simulate change. The stale screen displays the unsent text and no send button.
4. **Authorization** — Select Access denied. Confirm no source, owner identity, task title or activity appears in the content area.
5. **Timing** — Select Lapsed extension. Reject the obsolete proposal. The original deadline still applies.
6. **Offline** — Select Loading, simulate failure and retry. Actual database recovery, concurrent writes and offline delivery require Stage 4 implementation and integration tests.
