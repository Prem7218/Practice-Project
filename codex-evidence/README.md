# LoopDesk · Codex Evidence Pack

**Stage 4 is in progress.** The workflow from proposal to completion passed local database and browser checks, including blockers and deadline negotiation. Stage 1 interviews, credential rotation and hosted CI remain open.

Start with the [problem brief](01-understand/README.md), [research worksheet](01-understand/RESEARCH.md) and [Codex usage log](MODEL-USAGE.md). [AGENTS.md](../AGENTS.md) describes how to work on this repository.

## Lifecycle evidence

The intermediate stage names are working labels pending the workshop's full rubric. Only linked artifacts exist today.

| Stage | Status | Evidence or planned deliverable |
|---|---|---|
| 01 Understand | In progress | [Owner input and repository findings](01-understand/README.md), [validation plan](01-understand/RESEARCH.md) |
| 02 Plan | Drafted | [PRD, issue drafts, roadmap and decision record](02-plan/README.md) |
| 03 Design | Drafted and checked | [Design decisions, interactive walkthrough and verification](03-design/README.md) |
| 04 Build | In progress | [Invitation flow](04-build/README.md) · [Dashboard and follow-up](04-build/LD-07-08.md) · [Resolution and deadlines](04-build/LD-09-10.md) · [Demo](../docs/BUILD.md) |
| 05 Test | Planned | Automated results and manual checks across accounts and time zones |
| 06 Review | Planned | Findings, fixes and repeat checks |
| 07 Deploy | Planned | Live URL or runnable release with clean-start instructions |
| 08 Automate | Planned | CI run, release checks and automated tests for duplicate prevention |

## Attribution and submission

The pre-LoopDesk baseline is `81555fc50862cf553263203300178f24a556786a` on `Group_Chat_APP`. Inspect it with `git show --stat 81555fc`. Its authentication, direct and group chat code and [earlier architecture document](../ARCHITECTURE.md) predate this stage. Use `git diff 81555fc HEAD` to inspect committed changes since the baseline.

The owner confirmed 26 December 2026 as the workshop date. The plan runs through 24 January 2027. Confirm the official deadline and rules for extending an existing project. Check for secrets in tracked files and history before publishing. Add the public repository URL, immutable links to stage commits, a verified release link and a short demo walkthrough when available.

For each later stage, record the problem, the relevant Codex request, the resulting change, how it was checked and what remains uncertain. Link the matching usage entry. Include failed experiments when they affected a decision.
