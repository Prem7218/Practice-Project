# LoopDesk · 30-day development roadmap

**26 December 2026 through 24 January 2027** inclusive, with the workshop counted as Day 1. These are planned calendar days, including weekends. The organizer's official cutoff remains unverified.

[PRD](PRD.md) · [16 issue drafts](issues/README.md) · [Evidence pack](../codex-evidence/README.md)

## Solo capacity and milestones

Assume up to four focused hours per calendar day. The 120-hour budget includes 96 hours of essential work, 3 optional hours and 21 unallocated hours for recovery, interviews and overruns. Estimates are planning assumptions. Review capacity at each milestone. Keep Day 29 available for fixes.

| Milestone | Dates | Hours | Exit condition |
|---|---|---:|---|
| M1 · Understand, plan and design | 26–30 Dec | 15 | Record the research decision, permission rules, UI flows and credential risks |
| M2 · Working agreement | 31 Dec–5 Jan | 21 | A second account can accept a proposal and reload it. A third cannot read it |
| M3 · Overdue follow-up | 6–13 Jan | 30 | An overdue agreement supports one private prompt, a response and resolution |
| M4 · Verify and release | 14–24 Jan | 33 | Reproduce the release from a clean checkout and audit the evidence pack |

## Daily deliverables

| Day | Date | Issues | Work | Evidence due |
|---:|---|---|---|---|
| 1 | 26 Dec | [LD-01](issues/LD-01.md) | Start from the existing chat baseline. Recruit five people from two teams and schedule the Day 23 trial. | Baseline revision and interview plan |
| 2 | 27 Dec | [LD-01](issues/LD-01.md), [LD-02](issues/LD-02.md) | Collect recent incidents. Compare development and CLI database targets and inventory exposed settings. | Anonymous notes and remediation list |
| 3 | 28 Dec | [LD-01](issues/LD-01.md), [LD-02](issues/LD-02.md) | Decide whether to narrow the pilot. Verify isolated startup and document unresolved credential rotation. | Scope decision and publication risks |
| 4 | 29 Dec | [LD-03](issues/LD-03.md) | Sketch the requester and owner journeys, including denied and expired states. | Mobile and desktop sketches |
| 5 | 30 Dec | [LD-03](issues/LD-03.md) | Map the state machine, access checks, API and reversible migration. | Reviewed design and R1–R8 checklist |
| 6 | 31 Dec | [LD-04](issues/LD-04.md) | Create a test database guard, three synthetic accounts, a fixed clock and CI smoke tests. | Repeatable test command and first CI result |
| 7 | 1 Jan | [LD-05](issues/LD-05.md) | Add task and activity storage. Exercise migration rollback on a copy. | Migration and row-count comparison |
| 8 | 2 Jan | [LD-05](issues/LD-05.md) | Enforce direct and group source visibility including join dates. | Denied-account tests and ID collision case |
| 9 | 3 Jan | [LD-06](issues/LD-06.md) | Implement proposal creation with server-side validation and retry protection. | API tests for invalid dates and duplicate submits |
| 10 | 4 Jan | [LD-06](issues/LD-06.md) | Add the message action and confirmation form for both source types. | Demo of a proposal created from each chat type |
| 11 | 5 Jan | [LD-06](issues/LD-06.md) | Implement pending invitations, acceptance, decline and expiry. | Two-account agreement after reload |
| 12 | 6 Jan | [LD-07](issues/LD-07.md) | Build the participant lists and server-time overdue calculation. | Boundary tests and stable ordering |
| 13 | 7 Jan | [LD-07](issues/LD-07.md) | Add source navigation, focus refresh and responsive empty and error states. | Keyboard walkthrough from list to message |
| 14 | 8 Jan | [LD-08](issues/LD-08.md) | Implement private follow-up persistence, atomic cooldown and replay handling. | Concurrent-send test with one stored entry |
| 15 | 9 Jan | [LD-08](issues/LD-08.md) | Build the recipient preview, editable draft, cancel and confirm actions. | Preview and cancellation demonstration |
| 16 | 10 Jan | [LD-08](issues/LD-08.md) | Show the private thread and last follow-up. Simulate offline delivery, retries and denial. | Three-account privacy demonstration |
| 17 | 11 Jan | [LD-09](issues/LD-09.md) | Add blocker notes, unblock and complete. Recheck a stale draft after completion. | Closed-task and stale-send tests |
| 18 | 12 Jan | [LD-10](issues/LD-10.md) | Support one proposed deadline change and pause follow-up while pending. | Old deadline remains visible during review |
| 19 | 13 Jan | [LD-10](issues/LD-10.md) | Approve or decline a new deadline and handle conflicting actions. | End-to-end demo from message to resolution |
| 20 | 14 Jan | [LD-11](issues/LD-11.md) | If P0 is green, add live refresh. Otherwise spend the day on missing core behavior. | Reconnect check or documented scope cut |
| 21 | 15 Jan | [LD-12](issues/LD-12.md) | Run automated deadline, stale edit, permission and duplicate checks. | Test matrix with reproducible failures |
| 22 | 16 Jan | [LD-12](issues/LD-12.md) | Exercise keyboard and mobile flows and regression-test both chat modes. | Regression log and trial-ready build |
| 23 | 17 Jan | [LD-13](issues/LD-13.md) | Compare the current chat with the prototype using matched fictional scenarios. | Observed counts, timing and limitations |
| 24 | 18 Jan | [LD-14](issues/LD-14.md) | Review the diff for exposure, access control and migration issues. Triage pilot findings. | Ranked findings and release blockers |
| 25 | 19 Jan | [LD-14](issues/LD-14.md) | Fix critical findings and repeat failure cases. Freeze feature scope. | Fix links and go or hold decision |
| 26 | 20 Jan | [LD-15](issues/LD-15.md) | Package a runnable build with setup, demo data, configuration and rollback instructions. | Candidate revision and setup guide |
| 27 | 21 Jan | [LD-15](issues/LD-15.md) | Start from a clean checkout and empty test database. Run the full demo and rollback. | Rehearsal log and corrected instructions |
| 28 | 22 Jan | [LD-16](issues/LD-16.md) | Automate the candidate checks and run the suite on the release revision. | CI result and reproducible artifact checklist |
| 29 | 23 Jan | [LD-16](issues/LD-16.md) | Reserve this day for failed checks, evidence gaps, eligibility review and link checks. | Final risk register and eight-stage index |
| 30 | 24 Jan | [LD-16](issues/LD-16.md) | Rehearse the demo, check AGENTS.md and commit history, and verify the release and submission package. | Ready-to-submit package or explicit blockers |

## When the plan slips

- If interviews slip, use synthetic examples for engineering checks and keep unvalidated claims visible. Book the trial early.
- If the agreement flow misses Day 11, reclaim Day 20 and review direct-only scope before dropping any access checks.
- If the Day 19 demo cannot finish with reload, resolve that first. Live updates are optional.
- If credentials, unauthorized reads or duplicate prompts remain unresolved, hold public release. Preserve a local rehearsal and document the issue. Confirm external publication and submission separately.

At each checkpoint, compare estimates with actual time, capture an artifact and verification result, and update the [usage log](../codex-evidence/MODEL-USAGE.md) for meaningful Codex work. Planned outputs do not count as completed evidence.
