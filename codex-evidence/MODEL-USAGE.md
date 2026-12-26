# Codex usage log

## Reconciled session metadata · 26 December 2026

During evidence export the local Codex turn records supplied metadata that was unavailable when the entries below were written. All eight completed turns reported `gpt-6.3-astra` and `medium` effort. These are observed settings. There is no recorded model switch or evidence of manual effort selection. Earlier entries preserve what was known at the time.

| Turn | Work | Input | Cached input | Output | Total |
|---|---|---:|---:|---:|---:|
| T01 | Inherited chat review, 23 Dec | 177,440 | 158,927 | 4,529 | 181,969 |
| T02 | Product choice | 29,117 | 9,600 | 1,523 | 30,640 |
| T03 · U01 | Understand | 424,477 | 413,144 | 6,109 | 430,586 |
| T04 · U02 | Plan | 696,010 | 684,224 | 8,904 | 704,914 |
| T05 · U03 | Design | 1,394,361 | 1,369,667 | 17,524 | 1,411,885 |
| T06 · U04 | Build invitations | 8,239,601 | 8,183,698 | 29,570 | 8,269,171 |
| T07 · U05 | Build follow-ups | 4,624,945 | 4,590,235 | 16,655 | 4,641,600 |
| T08 · U06 | Build resolution | 5,840,567 | 5,803,930 | 15,172 | 5,855,739 |
| Total | Eight completed turns | 21,426,518 | 21,213,425 | 99,986 | 21,526,504 |

Cached input is included in input. Counts include repeated context. The export request itself is outside the completed-turn totals. The workshop date is 26 December, so T01 is pre-workshop context.

## U01 · Understand · 2026-12-26

| Field | Record |
|---|---|
| Request | “Let's build LoopDesk using my existing project. Start with Stage 1 – Understand, and create AGENTS.md and the Codex Evidence Pack.” |
| Model | Codex, GPT-6 family. Exact selectable model ID unavailable. |
| Reasoning effort | Unavailable. No effort setting inferred from the work. |
| Why Codex | Compare the existing architecture narrative with the latest Git tree, trace message handling across files and turn the owner's priority into a testable problem brief. |
| Tools and context | Local PowerShell, Git history and source inspection, owner clarification and file patches. Baseline `81555fc`. |
| Human direction | The owner prioritized following up on overdue work. |
| Decision | Count existing group messaging as inherited. Investigate overdue follow-up before choosing automation. |
| Outputs | [Brief](01-understand/README.md), [worksheet](01-understand/RESEARCH.md), [agent guide](../AGENTS.md), [architecture scope correction](../ARCHITECTURE.md) and [pack index](README.md). |
| Verification scope | Source and documentation review only. No application execution, user study or production deployment. |

## U02 · Plan · 2026-12-26

| Field | Record |
|---|---|
| Request | Create the PRD, prioritize features, prepare GitHub issues and a complete 30-day development roadmap. |
| Model and effort | Codex, GPT-6 family. Exact selectable model ID and effort setting unavailable. |
| Human input | The owner supplied 26 December 2026 as workshop Day 1 and prioritized overdue follow-up. |
| Why Codex | Translate the discovery brief into testable requirements, assign dependencies and check that individual issue estimates fit the calendar. |
| Work | Inspected the working tree and Stage 1 artifacts, drafted requirements and generated local issue files and the dated schedule. |
| Trade-off | Keep the first prompt private and manual. Automate regression checks and defer unattended reminders. |
| Evidence | [Planning record](02-plan/README.md). Verification covers planning consistency. No application changes, remote issues or user trials. |

## U03 · Design · 2026-12-26

| Field | Record |
|---|---|
| Request | Design LoopDesk architecture, data, API, lifecycle, screens and interaction flows. Update the evidence pack. |
| Model and effort | Codex, GPT-6 family. Exact model selection and effort setting unavailable. |
| Purpose | Reconcile existing chat models with R1–R8, generate a structured API contract and exercise a browser prototype. |
| Tools | Git and PowerShell inspection, local file patches, Node.js contract checks and isolated headless Edge at two viewport widths. |
| Decision | Retain separate direct and group sources. Use one task snapshot and a private append-only activity stream. Compute overdue status from server time. |
| Evidence | [Stage 3 report](03-design/README.md). The prototype uses fictional fixtures. No app deployment, database changes or participant trials. |

## U04 · Build · 2026-12-26

| Field | Record |
|---|---|
| Request | Implement configuration, isolated tests, migrations, models, message-to-task creation and evidence. |
| Model and effort | Codex, GPT-6 family. Exact model selection and effort setting unavailable. |
| Purpose | Integrate the proposed workflow across existing Express, Sequelize and browser paths, then reproduce it with synthetic accounts. |
| Tools | Local Git and PowerShell inspection, patches, Node test runner, disposable MySQL and headless Edge. |
| Decision | Preserve existing chats and the original environment file. Use a dedicated configuration file and a temporary local server per verification run. |
| Correction | Fixed a time-zone dependent pagination failure and Windows child-process cleanup after failed test runs. |
| Evidence | [Build record](04-build/README.md). The credential in earlier history still needs owner rotation. |

## U05 · Build LD-07 and LD-08 · 2026-12-26

| Field | Record |
|---|---|
| Request | Implement and test the overdue dashboard, private follow-up messages and rolling 24-hour cooldown. Update evidence. |
| Model and effort | Codex, GPT-6 family. Exact model selection and effort setting unavailable. |
| Purpose | Apply the same timing rules to the dashboard and the locked write path, then test boundaries, privacy and recovery from a lost response. |
| Tools | Local file patches, PowerShell, Node test runner, real disposable MySQL and two headless Edge viewport sizes. |
| Decision | Reuse private TaskEvent history and the existing lastFollowUpAt column. Inject time only through the local test runner. Avoid posting into a chat or triggering an automatic reminder. |
| Evidence | [Test outcomes and reproduction guide](04-build/LD-07-08.md). Local checks only. |

## U06 · Build LD-09 and LD-10 · 26 December 2026

| Field | Record |
|---|---|
| Request | Implement completion, blocker reporting, extension requests and decisions. Test the workflow and update evidence. |
| Model and effort | Codex, GPT-6 family. Exact model selection and effort setting unavailable. |
| Purpose | Keep permissions and task state consistent across API commands, dashboard controls and private activity. |
| Tools | Local patches and PowerShell, Node tests with a controlled clock, temporary MySQL, headless Edge and synthetic screenshots. |
| Decision | Reuse the existing schema and lock the task before each change. Preserve the original command separately from historical date details for safe retries. |
| Correction | Normalize equivalent UTC responses after the first integration run exposed inconsistent suffixes. |
| Evidence | [Local results, screenshots and reproduction steps](04-build/LD-09-10.md). No remote publication. |

## Future entries

Record the stage, date, request, actual model label, visible effort setting, reason for the choice, tools, human input, accepted or rejected changes, verification result and artifact or commit link. Capture the settings at the time of use. Leave unavailable values explicit. Keep sensitive session content out of the public pack.
