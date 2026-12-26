# Stage 2 · Plan

**Planning date** 26 December 2026. The owner supplied the workshop date and requested a 30-day solo plan. [Usage entry U02](../MODEL-USAGE.md) records the Codex contribution.

| Planning output | What reviewers can inspect |
|---|---|
| [Product requirements](../../docs/PRD.md) | Eight acceptance rules, priority tiers, pilot measures and scope cuts |
| [GitHub backlog](../../docs/issues/README.md) | Sixteen local issue drafts with dependencies, estimates and acceptance checklists |
| [Daily roadmap](../../docs/ROADMAP.md) | Thirty calendar days, four milestones and planned evidence |

## Decisions and open assumptions

The [original brief](../01-understand/README.md) prioritizes missed commitments. The first demonstration follows a single agreement from its source message through resolution. Compare a list-only approach with a reviewed private prompt before investing in automatic reminders. Use a 24-hour cooldown for the prototype and ask participants whether it suits their teams.

The four-hour daily capacity, two-person privacy model and cooldown are planning assumptions. Independent feedback and actual development velocity may change them. Preserve the original estimates and record changes with dates and reasons. The project owner has confirmed the start date only. Verify the challenge cutoff and existing-project eligibility before submission.

## Traceability

Local verification passed on 26 December 2026. A Node.js consistency check resolved 126 local file links across the project documentation, checked 30 consecutive calendar dates, matched all 16 draft schedules to their roadmap rows and confirmed each dependency finishes before its dependent issue starts. Milestone estimates total 15 + 21 + 30 + 33 = 99 hours. Git whitespace checks passed. These checks cover the plan only.

| Requirement | Primary delivery drafts | Verification |
|---|---|---|
| R1–R2 · Proposal and consent | LD-05, LD-06 | Retry, expiry and wrong-owner cases |
| R3 · Find work | LD-07 | Fixed clock, sorting and source navigation |
| R4 · Follow up | LD-08 | Concurrent requests and offline owner |
| R5–R6 · Resolve or renegotiate | LD-09, LD-10 | Stale sends and extension decisions |
| R7–R8 · Privacy and usability | LD-05 through LD-10, LD-12 | Membership, keyboard and mobile checks |
| Release and evidence | LD-04, LD-12 through LD-16 | CI, comparative pilot, review and clean rehearsal |

**Stage 3 input.** Use [LD-03](../../docs/issues/LD-03.md) to turn the requirements into screen flows, a state diagram, storage design and API contracts. The issue IDs are local planning references. No remote issues have been opened.
