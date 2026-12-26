# LoopDesk · Run and verify the invitation workflow

## Disposable demo

The demo includes a synthetic overdue agreement. As Dev, open **Work → Waiting on others → Overdue**. Select **Follow up**, review Mira's name, edit the message and send. As Mira, select **Work → My work → Overdue → Private activity**. The saved note stays private to the two participants. The next eligible send time appears for Dev. See the [complete walkthrough and tests](../codex-evidence/04-build/LD-07-08.md).

Use Node.js 24, npm and MySQL Server with a local `mysqld` executable. The demo and tests start a separate process on a spare loopback port. They create a disposable data directory, random database, test account and JWT secrets. Neither reads your application environment files. An existing MySQL service can stay running.

```sh
npm ci
npm run demo
```

On Windows the helper looks under Program Files/MySQL/MySQL Server. Linux defaults to /usr/sbin/mysqld. Set MYSQLD_BIN to the full executable path if needed. Run as a regular user. Do not use real data in the demo.

1. Copy the printed URL into two browser profiles. Use the exact host and port. Sign in with dev@example.test and mira@example.test using the temporary password shown in the terminal.
2. As Dev, open Mira's message and select **+ Task**. Edit the title, confirm the owner, choose a future local deadline and zone, and send. A repeated local hour requires a UTC offset selection.
3. As Mira, open **Work → My work → Pending**. Inspect **Source** and accept. Reopen **Work → Open** after refreshing. Dev can see the same outcome under **Waiting on others → Open**.
4. To try a group, create one with both accounts and send a new message. Propose work from the message. Only eligible members who could see that message appear in the picker.
5. Stop with Ctrl+C to discard the demo. The temporary account password is for this local run only. Exclude it from screenshots and logs.

## Persistent setup

The original .env can refer to other projects. LoopDesk reads process variables and the ignored `.env.loopdesk` only. Process variables take precedence. The demo and tests override database settings in their own process.

1. Copy [the placeholder file](../.env.example) to `.env.loopdesk`. Set the exact APP_ORIGIN with no trailing slash, DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASS. Set independent JWT_SECRET and JWT_REFRESH_SECRET values. Generate each separately with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Keep secrets outside Git. Use a dedicated account, never root.
2. Use a dedicated empty MySQL database or a verified backup copy of the six-table baseline. Use a MySQL version that enforces CHECK constraints. Development is loopback only. Production requires an HTTPS origin and verified TLS for remote MySQL. Limit migration privileges to the deployment step.
3. Run `npm run db:migrate` once per target before startup. The [runner](../scripts/migrate.js) creates the six legacy tables only on an empty database, checks baseline column names, then applies the [task migration](../migrations/20261226000100-loopdesk-tasks.js) when both new tables are absent. It refuses partial table sets. Do not also replay the historical add-column scripts on a fresh database.
4. Run `npm start` or `npm run dev` and open APP_ORIGIN. Startup checks connectivity and task tables without writing schema changes. If a migration was interrupted, inspect actual tables and constraints before retrying. Table presence alone cannot establish schema equivalence.
5. For rollback stop writers and revert the app first. Retain the additive tables when possible. The migration's down operation drops all task activity and agreements. Use it only on an isolated database or after an approved export and restore rehearsal. See [rollback notes](design/database.md).

## Verification commands

| Command | What it covers |
|---|---|
| `npm test` | Isolated MySQL, HTTP accounts, legacy messaging, task permissions, replay, lifecycle and migration rollback |
| `npm run demo -- --check` | Demo bootstrap, synthetic signup and chat, then shutdown |
| `node docs/design/check.cjs` | Stage 3 contract and link consistency |
| `$env:LOOPDESK_BROWSER_CHECK='1'; npm.cmd test` | PowerShell opt-in browser test. Requires Edge or a Chromium executable specified by BROWSER_BIN. Set the variable to 0 afterward to skip it. |

[CI](../.github/workflows/test.yml) runs the contract and database tests. The browser test uses the real page and synthetic session cookies from signup. It does not simulate manual login typing.

## Blockers, extensions and completion

As Mira, open **My work → Overdue** and report a blocker with a note. Request a later date. As Dev, open **Waiting on others → Overdue → Review deadline** to compare both dates. Rejection preserves the original date. Approval moves a previously overdue task to Open with its new deadline. Reopen Work when switching accounts.

As Mira, find the task under **Open**, clear the blocker and choose **Complete task**. The completion note is optional. Both people can inspect **Closed → Private activity**. The [LD-09 and LD-10 walkthrough](../codex-evidence/04-build/LD-09-10.md) covers the alternate paths.

## Implemented API

The six [task API routes](design/api.md) are mounted at `/api/v1/tasks`. The actions endpoint implements all nine actions. Lists include counts and pending, open, overdue and closed filters. **Source → Open in chat** navigates to the original message. Work refreshes on focus and time boundaries. Live socket invalidation and automatic reminders remain outside this build.

**Publication hold.** The original database password was present in tracked files before this change. The owner must rotate that credential and review history and remote exposure before making the repository public. Removing values from the working tree does not revoke them.
