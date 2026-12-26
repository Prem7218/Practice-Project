# Stage 1 · Understand overdue follow-up

**Owner input.** When asked which problem LoopDesk should tackle first, the project owner selected “Following up on overdue work.” This establishes priority. We have no recorded incident, frequency estimate or independent interview yet.

## The problem to investigate

When a teammate promises a deliverable in chat and the deadline passes, how does the person waiting discover whether the work is finished, blocked or forgotten? How much effort does it take to get a useful update?

**Working hypothesis.** In small student or software project teams, the person waiting may have to search old messages, check another tool and ask for progress. The person doing the work may already have finished or agreed to a new date elsewhere. A reminder sent with stale information could create more work for both.

### Example for a usability test

This scenario is fictional. On Monday a teammate agrees to share the API documentation by Tuesday at 4 pm. On Wednesday the person preparing a demo needs the documentation. The conversation has moved on, and a read receipt is the only visible signal. They want to find the agreement, check for changes and ask once for a useful update. The teammate needs a quick way to share a link, report a blocker or propose a new date.

| Moment | Person waiting | Person responsible | What to investigate |
|---|---|---|---|
| Agreement | Needs a reliable owner and due time | Needs to accept or correct the request | How often are these details explicit? |
| Deadline passes | Wants to see what needs attention | Wants completed or rescheduled work excluded | Where is the latest status recorded? |
| Follow-up | Needs context without repeating the request | Wants a relevant, respectful prompt | Who should initiate it and who should see it? |
| Resolution | Needs an outcome or next date | Needs reminders to stop | What counts as resolved for both people? |

## What the existing project tells us

Static review of commit `81555fc` identifies available capabilities and gaps. It cannot establish how people use them.

| Evidence | Implication |
|---|---|
| [Direct message service](../../services/chatService.js) records read state and broadcasts receipts. | Reading a message provides no evidence of accepting or completing work. |
| [Group routes](../../routes/groupRoute.js) and [message controller](../../controllers/group/message.js) support member-only conversations with history bounded by join time. | A follow-up should preserve the source's audience and history restrictions. |
| [Direct messages](../../models/userChattingModel.js) and [group messages](../../models/group/groupMessage.js) use separate tables with their own IDs. | A link needs to identify the right conversation and message type. |
| [Chat window](../../public/js/chatWindow.js) filters conversations and handles live messages. No overdue queue or task lifecycle was found in the reviewed code. | Test whether an overdue list helps people find the right conversation faster. |

## Smallest workflow worth testing

1. Two people confirm an owner and due time on an existing message. A casual request alone creates no obligation.
2. The person waiting sees unresolved items past their confirmed due time and can reopen the original context.
3. They review a private follow-up before sending it. A recent follow-up is visible to discourage duplicates.
4. The owner can report completion, identify a blocker or propose a revised deadline. A completed item leaves the overdue list. A proposed date stays distinct from an agreed change.

For the first experiment, compare a simple overdue list with the same list plus a manual follow-up. Defer automated nudges, AI extraction, dashboards and a full Kanban board until there is evidence they help.

## Proposed measures

These are pilot targets. No results have been collected.

| Measure | How to check | Initial target |
|---|---|---|
| Find the right commitment | Time from opening a synthetic chat set to identifying the overdue item, owner and original message | At least 4 of 5 participants within 30 seconds |
| Follow-up effort | Compare time to prepare a correct follow-up in existing chat and a prototype using equivalent scenarios | At least 30% lower median time |
| Unwanted prompts | Check completed work, agreed extensions, repeated clicks and revoked access | Zero incorrect or duplicate prompts in these cases |

If participants find the item quickly but still struggle to get an answer, prioritize the response workflow. If they already track deadlines elsewhere, investigate connecting the source conversation to that tool before adding a second tracker.

**Next evidence needed.** Use the [research worksheet](RESEARCH.md) to document recent incidents and counterexamples, then decide whether to continue, narrow or change the problem.
