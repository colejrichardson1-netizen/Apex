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
