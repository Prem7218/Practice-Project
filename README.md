# LoopDesk

LoopDesk turns direct and group messages into private task proposals. Owners can accept, report blockers, request more time and complete work. Requesters can review deadlines and send one private follow-up per overdue task every 24 hours.

## Stage 4 · Try the working app

With Node.js 24 and MySQL Server installed, run `npm ci` and `npm run demo`. Open the printed address in two browser profiles. Use the demo accounts shown in the terminal. As Dev, open **Work → Waiting on others → Overdue → Follow up**. As Mira, open **Work → My work → Overdue → Private activity**. Use **+ Task** on a message to create a new proposal.

The demo is disposable. For persistent use, configure `.env.loopdesk` and run `npm run db:migrate` before `npm start`. The old `.env` is not loaded.

- [Setup, testing and migration instructions](docs/BUILD.md)
- [Stage 4 evidence and outstanding release checks](codex-evidence/04-build/README.md)
- [Overdue dashboard and follow-up demo evidence](codex-evidence/04-build/LD-07-08.md)
- [Blockers, extensions and completion walkthrough](codex-evidence/04-build/LD-09-10.md)

## Stage 3 · Design

- [System architecture and design index](docs/design/README.md)
- [Interactive wireframes](docs/design/wireframes.html) · [User flows](docs/design/flows.md)
- [Database diagram](docs/design/database.md) · [State machine](docs/design/states.md)
- [API contracts](docs/design/api.md) · [OpenAPI JSON](docs/design/openapi.json)
- [Design evidence and verification](codex-evidence/03-design/README.md)

Open the local HTML file in a browser to try the walkthrough. Run `node docs/design/check.cjs` to check the design references and sample API shapes.

## Stage 2 · Plan

The workshop began on 26 December 2026. The 30-day plan targets a runnable release by 24 January 2027.

- [Product requirements and feature priorities](docs/PRD.md)
- [Daily roadmap and milestones](docs/ROADMAP.md)
- [16 GitHub issue drafts](docs/issues/README.md)
- [Planning decisions](codex-evidence/02-plan/README.md)

## Stage 1 · Understand

- [Problem brief and success measures](codex-evidence/01-understand/README.md)
- [Codex Evidence Pack](codex-evidence/README.md)
- [Contributor and Codex instructions](AGENTS.md)

See the [architecture design](ARCHITECTURE.md) for the direct-message system and a note on the existing group implementation.
