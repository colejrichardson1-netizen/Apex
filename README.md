# Apex Onboard

A three-view onboarding service for a fictional consulting firm. A new hire can verify a personal milestone, a manager can decide which direct report needs help, and Daniel Rodriguez in Talent Development can identify recurring problems across a cohort.

**[Try the public application](https://apex-daniel-workspace.colejrichardson1.chatgpt.site/) · [Browse the deployed version 31 source](https://github.com/colejrichardson1-netizen/Apex/tree/d1a9c556e38049068c31cef759a3ef7e680e38ae) · [Setup and test instructions](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/README.md)**

## How the project developed

| Stage | What changed | Evidence |
| --- | --- | --- |
| October 21 · Daniel’s first workspace | Cohort filters, hire records and checklist counts gave Daniel a way to investigate progress. | [Earlier reference implementation](https://github.com/colejrichardson1-netizen/Apex/tree/5c7179e67c134ff14a44b827161529dd74939c7a) |
| November 4 · From counts to follow-up | Iterations distinguished blocked milestones from people needing support and developed source-backed follow-up drafts. | [Iteration notes](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/docs/AGILE_ITERATION_NOTES.md) |
| November 14 · Knowledge and interaction history | Shared retrieval brought together synthetic Apex records and attributed external guidance. Interaction logging captured questions, citations and feedback for review. | [Knowledge integration](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/docs/KNOWLEDGE_INTEGRATION.md) and [logging validation](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/docs/INTERACTION_LOGGING_VALIDATION.md) |
| November 14 · Three views integrated | The teammate-built new-hire and manager views joined Daniel’s workspace. One checklist edit could be followed from the hire’s own count to team and program totals in the same browser. | [Integration report](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/docs/THREE_ROLE_INTEGRATION.md) and [role-scoped evidence code](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/app/role-records.js) |
| December 6–8 · Release and evaluation | The team tested role-specific answers, missing-evidence recovery and personal security-training status. Version 31 added a controlled three-role model comparison. | [Workflow checks](https://github.com/colejrichardson1-netizen/Apex/blob/d1a9c556e38049068c31cef759a3ef7e680e38ae/scripts/validate-demo-questions.mjs) and [60 measured comparison trials](docs/evaluation-v31-trials.csv) |

## A workflow to try

Ask about security awareness training in each view. With the starting synthetic records, Maya’s own checklist shows **Complete**, Sarah’s team has **2 of 2** complete, and Daniel’s program has **8 of 12** complete. Opening the cited record shows which population each answer describes.

We kept Qwen3-14B through Hugging Face and DeepInfra. In the matched run of 24 questions plus six repeats per model, 14B met 30 of 30 automated workflow checks. The 32B model met 25, rising to 26 on review of a correctly expressed evidence gap. Median evaluator times were 3.34 and 7.76 seconds respectively. The measures use synthetic records and do not establish human usability.

## How to read this repository

The GitHub repository began as a collaboration experiment. The team continued building in Sites, whose source history records 33 commits from October 21 through December 8. GitHub received the integrated application as a verified snapshot. Use the version 31 links above to inspect its 261 tracked files. The default branch retains the earlier implementation underneath this project guide. [Integration pull request](https://github.com/colejrichardson1-netizen/Apex/pull/4).

The version 31 snapshot passed 168 automated tests and TypeScript checking. The hosted API suite passed 45 of 45 assertions. Its separate lint check has outstanding errors, so the integration pull request remains open.

<details><summary>Original Daniel-only README and early collaboration instructions</summary>

# Apex Onboard — Daniel’s Workspace

Reconstruction of the public Base44 prototype, scoped to Daniel Rodriguez, Manager of Talent Development. Source app inspected October 21, 2026. This is an independent implementation, not an export of Base44 code or data.

## How this repository is used

**GitHub is an owner-maintained reference snapshot**, not the place where every teammate must build a vertical slice. After an Apex coding session, request **"Sync Apex to GitHub now"** in the session that has the updated source. Verify that the final code is committed to `main` and checks pass. Ending a chat or updating the live Site does **not** automatically update this repository.

See [session-end instructions](AGENTS.md) and [reference/sync guide](docs/TEAM_COLLABORATION_SETUP.md). The private personal repository cannot grant read-only collaborator access; use a team organization with Read permissions or a restricted shared copy for read-only access.

## Included

Overview with calculated cohort progress, filters, individual milestone records, local status/context edits, issue evidence, follow-up actions, CSV export, knowledge sources, and Ask Apex with retrieved evidence. Browser-local records persist across reloads. There is no shared database and no employee-facing workspace. Nothing sends messages or updates HR systems.

The 12 hire names, aggregate 52/96 completion, and two central issues follow the observed public UI. Question events, access activity, dates, supporting profile fields, and most policies are reconstructed fictional fixtures. The timesheet policy was transcribed from the public source modal. Other policy text is explicitly labeled reconstructed. Seed “answered” events describe fictional history, not successful live inference runs in this version.

## Run and model configuration

Use the project package manager to install dependencies and run the `dev` script. Sites hosting uses the retained Vinext/Cloudflare build. Set `HF_TOKEN` (secret, inference permissions) and `HF_MODEL` (exact supported model/provider ID) in the server runtime, then redeploy. Do not put a token in browser code, source control, `.openai/hosting.json`, or a user-facing form. `HF_MODEL` intentionally has no default: select an available open-weight instruction model and verify its provider, license, and account access.

`GET /api/status` reports configuration presence only. `POST /api/ask` with `mode: "preview"` retrieves deterministic evidence; no model runs. `mode: "live"` calls `https://router.huggingface.co/v1/chat/completions` and never substitutes a simulated answer on failure. Missing configuration, invalid requests, provider errors, and timeout states are explicit. Tokens stay server-side. Browser-edited records are demo data, not trusted HR records. The published Site starts owner-private; authentication is provided by the hosting platform.

## How the AI workflow works

1. Filter the fictional records by cohort, practice, and stage. Activity windows affect questions and access, not milestone due dates.
2. Identify an explicitly named hire when present; reject an out-of-scope hire instead of silently widening scope.
3. Compute progress counts in code. Retrieve relevant issue records and policy passages with simple explainable keyword rules.
4. Send the question, exact evidence IDs, calculated totals, and grounding instructions to the model.
5. Display the generated answer and retrieved evidence separately. Unknown or absent source citations trigger a warning; source-ID checks do not prove every claim is correct.
6. Daniel can record a follow-up separately. No model action automatically changes records or sends messages.

This is small-set explainable retrieval, not an embedding/vector search system. Retrieval coverage and model faithfulness must be evaluated with varied paraphrases before expanding the demo. No model has been chosen, connected, or validated in the initial unconfigured build.

## Presentation journey

Problem: Daniel must inspect fragmented onboarding guidance and records to identify and explain cohort blockers.
AI contribution: synthesize the recorded blocker and relevant policy into a short, source-linked explanation and a suggested human next step.
Demo: Overview → Need support → Maya Thompson → Ask Apex → inspect H1, I1, TS-1 and TS-2 → create a follow-up owned by Finance Operations. Follow-up creation does not complete the timesheet. Clear the recorded blocker before resolving the issue.

Before demonstrating live model results, configure the server and run at least two actual requests. Do not present the evidence preview as an LLM result.

## Proposed brief update (not a recorded team approval)

Decision: Preserve Daniel-only scope and replace scripted analysis with evidence-grounded Hugging Face generation.
Evidence: Published scripted assistant returned general timesheet policy to the question about Maya’s specific blocker; her profile contains an explicit missing-client-code note.
Scope: No employee workspace. Local demo actions retained. No external HR writes or message delivery.
Open question: Which open-weight model/provider and account budget will the team use?
Next step: Configure server credentials, test supported and missing-information questions, then record observed model results for class.

## Owner connection form

Integration setup now offers an owner-only password input for the Hugging Face token. The server validates it with one small Qwen inference request, then encrypts it with AES-256-GCM and stores the encrypted envelope in D1 (`integration_secrets`). The encryption key and authorized owner email are native hosted secrets `HF_SECRET_KEY` and `SITE_OWNER_EMAIL`. Token values are not logged, returned, or stored in browser storage. The original `HF_TOKEN` runtime secret remains supported and takes precedence if an operator configures it. Teammates can use the shared server connection after access is granted, but only the owner can replace it. Authorization uses the hosting platform's authenticated email and user ID headers; private Site access remains required. Preserve HF_SECRET_KEY across deployments to retain access to the encrypted token.

The previously named `HF_TOKEN` setup instructions describe the original operator configuration path; the owner connection form is the default user workflow now. A successful connection test validates transport, account/provider access, and one model response; it does not validate onboarding answer quality. Test sourced questions separately.

The hire-profile Ask Apex button opens an empty conversation with a visible, removable hire-context banner. It does not submit a preset question. The input receives focus, and live mode is selected when an existing model connection is configured. Only an explicit Send/Enter action submits a question. Retrieval uses the selected hire when the question has no explicit hire name; an explicit name overrides that context, while global scope boundaries still apply.


</details>
