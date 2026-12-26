# GitHub issue drafts

Prepared for `Prem7218/Practice-Project`. Each file contains a suggested issue title on line one and a Markdown body with a checklist. Use the first line without the heading marker as the GitHub title. The second line lists proposed priority, category, milestone, day range and effort. Replace dependency IDs with GitHub issue links after creation. No remote issue numbers have been assigned here.

[Product requirements](../PRD.md) · [Milestone dates](../ROADMAP.md)

P0 covers the release and challenge deliverables. P1 is optional. P2 ideas remain in the PRD until a pilot supports them. Estimates cover one developer's active time, excluding participant availability. The first two issues can overlap while interviews are scheduled.

| Draft | Title | Milestone | Priority | Days | Hours | Depends on |
|---|---|---|---|---|---:|---|
| [LD-01](LD-01.md) | Validate the cost of overdue follow-up | M1 | P0 | 1–3 | 4 | None |
| [LD-02](LD-02.md) | Isolate development settings and review inherited secrets | M1 | P0 | 2–3 | 5 | None |
| [LD-03](LD-03.md) | Design the agreement and follow-up flows | M1 | P0 | 4–5 | 6 | LD-01 |
| [LD-04](LD-04.md) | Establish repeatable test data and CI | M2 | P0 | 6 | 4 | LD-02 |
| [LD-05](LD-05.md) | Persist agreements and source permissions | M2 | P0 | 7–8 | 7 | LD-03, LD-04 |
| [LD-06](LD-06.md) | Create and confirm a proposal from chat | M2 | P0 | 9–11 | 10 | LD-05 |
| [LD-07](LD-07.md) | Build the overdue and pending views | M3 | P0 | 12–13 | 7 | LD-06 |
| [LD-08](LD-08.md) | Deliver a reviewed private follow-up | M3 | P0 | 14–16 | 10 | LD-07 |
| [LD-09](LD-09.md) | Report blockers and finish an agreement | M3 | P0 | 17 | 4 | LD-08 |
| [LD-10](LD-10.md) | Negotiate a revised deadline | M3 | P0 | 18–19 | 6 | LD-09 |
| [LD-11](LD-11.md) | Refresh open views after committed changes | M3 | P1 | 20 | 3 | LD-10 |
| [LD-12](LD-12.md) | Exercise edge cases and regressions | M4 | P0 | 21–22 | 7 | LD-10 |
| [LD-13](LD-13.md) | Compare the prototype with current chat | M4 | P0 | 23 | 4 | LD-12 |
| [LD-14](LD-14.md) | Review privacy and fix release blockers | M4 | P0 | 24–25 | 7 | LD-12, LD-13 |
| [LD-15](LD-15.md) | Package and rehearse a runnable release | M4 | P0 | 26–27 | 7 | LD-14 |
| [LD-16](LD-16.md) | Automate release checks and assemble submission | M4 | P0 | 28–30 | 8 | LD-15 |

Total estimated effort is 99 hours including 3 optional hours. Close each issue with evidence or explicitly record a scope change. Keep an unresolved release blocker visible.
