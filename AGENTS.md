# Working on LoopDesk

LoopDesk extends an existing chat application. The first problem to investigate is how teammates follow up after agreed work becomes overdue. Read the [Stage 1 brief](codex-evidence/01-understand/README.md) and [evidence index](codex-evidence/README.md) before deciding what to build.

## Find the relevant code

- Start at `server.js`. Express and Socket.IO share a Node HTTP server. Backend code uses CommonJS. Browser code lives in `views/`, `public/js/` and `public/css/`.
- Trace direct messages through `routes/chatRoute.js` and `services/chatService.js`. Group requests use `routes/groupRoute.js` and `controllers/group/`. Check each response shape before reusing client code.
- Check `models/relations/relationModels.js`, `models/group/` and `migrations/` before changing stored data. Keep existing message IDs and history intact. Supply a migration and rollback plan for schema changes.
- Keep direct and group message references distinct. Derive the acting user from the authenticated session. Recheck source access when opening linked work or notifying someone. Publish events after commit.

## Work and verify

1. Check `git status --short` and review the current diff. Preserve unrelated work and the existing commit history. Keep changes focused on the requested stage.
2. For documentation, verify relative links and check claims against the named files. Use `npm ci` to install locked dependencies when needed. Follow [the build guide](docs/BUILD.md). Verify the database target before explicit migrations. Keep tests independent of persistent settings.
3. Run `node --check <changed-server-file>` for changed server JavaScript and `npm test` for isolated integration tests. Use `npm run demo` for disposable accounts. Check chat delivery, reload and denied access from a nonmember. For reminders, also check time boundaries, retries and completed work.
4. Review the diff and run `git diff --check`. State what ran, what passed, and what remains unverified. Never claim runtime behavior from source inspection alone.

## Protect the project and its evidence

- Keep credentials, cookies, personal chat logs, participant identities and raw session exports out of Git. Before public release, confirm rotation of the database password previously tracked in `config/config.js` and `utils/sequelizeDB.js` and review history for exposure.
- Record meaningful Codex work in [the usage log](codex-evidence/MODEL-USAGE.md). Include the request, purpose, model and effort if available, key decision, artifact and verification. Use “unavailable” for missing metadata. Record a short decision summary without private reasoning.
- Distinguish inherited features, new work, proposed experiments and observed results. Link actual commits or pull requests when available. Keep participant notes anonymous and obtain consent before sharing any quotes.
