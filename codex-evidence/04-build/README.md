# Stage 4 · First working task workflow

26 December 2026 · [Usage entry U04](../MODEL-USAGE.md) · [Run instructions](../../docs/BUILD.md)

The inherited application at `81555fc` supplied authentication, direct messages, group membership, group messages and Socket.IO. This build adds task invitations and isolated verification. The work is in the local working tree. No remote publication or production database operation was performed.

| Issue | New work | Evidence and limitation |
|---|---|---|
| LD-02 | [Settings](../../config/settings.js), [environment template](../../.env.example), explicit startup checks and consistent cookie security | Root database accounts and unsafe test targets are rejected. Prior tracked settings exposed a database password. No credential rotation or history rewriting was attempted. Publication remains blocked pending owner review. |
| LD-04 | [Temporary MySQL](../../test/support/mysql.js), [HTTP tests](../../test/tasks.test.js), [Edge check](../../test/support/browser.js) and [CI workflow](../../.github/workflows/test.yml) | Local checks passed. Hosted CI has not run. |
| LD-05 | [Migration](../../migrations/20261226000100-loopdesk-tasks.js), [models](../../models/tasks.js), [access policy](../../services/taskPolicy.js) and [transaction service](../../services/taskService.js) | Applied, repeated, rolled back and reapplied on isolated MySQL. Both legacy message counts remained one. A dual-source write was rejected. |
| LD-06 | [API router](../../routes/taskRoute.js), [browser interaction](../../public/js/tasks.js) and [chat UI](../../views/chatWindow.html) | Direct and group proposals survived reload after owner acceptance. Decline, expiry and denied access were checked via HTTP. |

## Local results

- Node.js 24.19.0, MySQL 9.7.1 on Windows. The browser-enabled run reported 5 passing tests including the parent suite, zero failures. Direct chat passed at 1280 × 820 and group chat at 360 × 820. Browser checks used separate synthetic identities, previewed the source, accepted the invitation and verified Open after reload.
- Four synthetic accounts exercised colliding direct and group IDs, wrong actors, later joiners, revoked access, hidden activity, timezone validation, simultaneous same-key creates, conflicting payloads, response retries and cursor pagination.
- `npm run demo -- --check` started a fresh isolated database and server, registered two demo users, sent a message and shut down successfully.
- The local suite initially failed when the SQL cursor used local time while stored deadlines used UTC. The query now formats explicit UTC values. The same-deadline pagination regression passed on rerun.
- Initial Windows process cleanup left two MySQL test workers and an Edge profile. The test workers were identified by their individual process IDs and temporary directories and removed. Using a single MySQL process on Windows and waiting for profile locks resolved cleanup on rerun.

## LD-07 and LD-08

The [dashboard and private follow-up evidence](LD-07-08.md) records the second build increment, including race conditions, retries and the rolling cooldown. The results above describe the earlier invitation build.

## LD-09 and LD-10

See the [resolution and deadline evidence](LD-09-10.md) for the workflow through completion, browser screenshots, test results and reproduction instructions.

## Still open

Confirm the pilot with participants and run hosted CI. LD-11 covers live refresh. The Stage 3 prototype remains separate from the running application.
