# Apex Onboard

Apex Onboard is a three-role classroom prototype for a fictional consulting firm. Open the [published application](https://apex-daniel-workspace.colejrichardson1.chatgpt.site/) and use the role switcher to move between Daniel’s program dashboard, an employee checklist and a manager’s team. The sample contains 12 hires and 96 assigned milestones. Completing a milestone changes the checklist count, not a measure of competence.

## Setup

Use Node 22.13 or later, the pinned pnpm version in package.json and an environment with GNU timeout. Run `npm run install:ci`, then `npm run dev`. For deployment use the Sites build workflow with the D1 binding named DB and apply the migrations in drizzle/ in order. Configure the Worker variables shown in .env.example. A plain .env file alone does not provision a database or supply platform identity headers.

Set HF_MODEL to Qwen/Qwen3-14B:deepinfra. Supply HF_TOKEN as a Worker secret, or configure a stable base64-encoded 32-byte HF_SECRET_KEY and SITE_OWNER_EMAIL and use the signed-in owner's integration form. The form tests and encrypts its token in D1. The same stable key is used by interaction logging. Keep credentials outside source control. Leave the controlled model-evaluation endpoint disabled during normal use.

## Ask Apex and logs

The three Ask Apex endpoints retrieve role-scoped evidence and send it to Hugging Face. Successful model answers pass source and excerpt checks plus a second model review. An explicit temporary upstream rejection can be retried once per question when the provider allows a short retry. Each attempt is included in telemetry. A withheld answer or provider failure is displayed as a status. Demo roles restrict evidence in synthetic scenarios. They are selectable personas. Checklist updates and simulated manager actions persist within the same browser.

Open Ask Apex and expand the saved interaction history to see the current account’s or browser’s questions. D1 stores responses, citation references, token usage when returned, latency and feedback for up to 30 days. New hires can share an individual question and its displayed answer with their assigned manager and withdraw it later. Open Ask Apex in the manager view to see shared team questions. Daniel’s Overview shows topic counts and possible gaps for the demo session. Site owners can also load program-wide aggregates. Talent Development review and manager sharing are separate choices. Seeded questions and synthetic QA traffic are distinct from observed activity. Follow-ups for knowledge owners should lead to reviewed source changes and repeat tests.

## Checks

Run `node --test tests/*.test.mjs app/manager/*.test.mjs`, `npx tsc --noEmit` and `npm run build`. For a rehearsal that should be excluded from aggregate usage, open each role with the interactionTest=1 query parameter. See docs/THREE_ROLE_INTEGRATION.md for historical integration results.

Before a live demo, run one question through each view with the following short check. It performs actual inference and validates citations and expected answers against the synthetic fixture. Omit the three case IDs to run the full suggestion and paraphrase suite.

```sh
node scripts/validate-demo-questions.mjs https://apex-daniel-workspace.colejrichardson1.chatgpt.site p-h manager-1 p-d
```

For a presentation on one laptop, use the role switcher in the same browser so Sarah can open the item Maya chose to share. For separate signed-in accounts, provision the server-side roster documented under APEX_TEAM_IDENTITIES in .env.example.
