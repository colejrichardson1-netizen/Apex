# Apex Onboard: shared-view handoff, contract 1.0

Status: Daniel view preserved. Teammate new-hire and manager handoffs have NOT been inspected or integrated. Do not rebuild them from assumptions. Current model remains `Qwen/Qwen3-14B:deepinfra`.

## Connect the views

Use same-origin HTTP services; do not copy the seed records, knowledge files, Hugging Face token, prompts or citation validator into each view.

- `GET /api/shared/context?demoProfile=maya` returns Maya's own seeded records, totals, permitted documents, question/resource events, shared definitions and an explicit demo-only notice. `demoProfile=sarah` returns Maya and Ethan (the seed's Sarah Chen reports). `demoProfile=daniel` returns all 12 hires. Optional `cohort`, `practice`, `stage`, `days` filters narrow scope. Unknown profiles fail closed.
- `POST /api/shared/ask` accepts `{demoProfile, question, mode: "preview" | "live", filters?, hireId?}`. Use `Content-Type: application/json`; the server requires a same-origin Origin header, automatically provided by browser fetch. State, role, principal and hireIds overrides are rejected.
- Example: `{ "demoProfile": "sarah", "question": "How many assigned hires completed security awareness?", "mode": "preview", "filters": {"days":"0"} }`.
- Response includes `contractVersion`, `permissionMode`, `notice`, mode, answer, evidence and optional citedExcerpts/drafts/citationWarning/error. Preserve the exact excerpt and original source URL/license/attribution when rendering citations. Drafts are previews; no send action exists.
- Render empty/scope/access/error and withheld-answer states. A preview is retrieved evidence, not a generated answer. Do not show fallback retrieval as an AI success. On a failed live call, let the user retry in evidence preview.
- See `app/shared-contracts.ts` for shapes; `app/shared-services.js` supplies shared role/practice/stage and checklist definitions. Employee H*, document DOC-*, Apex passage ON-/IT-/TS-/EX-/BE-*, case CASE-/EV-*, imported document GL-*, imported passage GL-*-S*, calculated TRAINING-* and GAP-KNOWLEDGE IDs are stable references.

## Access boundary and storage limits

These public demo profiles are deliberately selectable. Server-side filtering enforces the selected profile's query boundary, but anyone can choose the Daniel demo profile. **This is not production identity or confidentiality.** All records are fictional and Daniel's page already exposes the synthetic program. Never load private employee records here.

The shared routes obtain the seed on the server and apply allowed hire IDs before retrieval, analytics, case augmentation, or inference. Unknown/non-permitted explicit hire requests return only an access notice. Mixed-scope issue prose/history is withheld entirely for a restricted profile, because filtering its hire ID list would not redact other people from free text. Shared cases then supply permitted personal facts. Manager-only reference sections are filtered before both context responses and inference. Role claims inside a question cannot expand access.

Daniel's existing `/api/ask` remains a Daniel-only simulation accepting validated browser-local state, to preserve status edits and issue workflows. It now shares the knowledge/retrieval and answer pipeline. It rejects role/profile override fields. The future views must use `/api/shared/*`, not this legacy endpoint. Browser-local Daniel edits are **not synchronized** to shared seeded endpoints. This is a documented transition boundary, not a merged multi-role database.

Before real data or a combined release: bind a platform-authenticated user ID to a server-owned role and employee/report assignment; do not accept role choice from the browser. Put operational records and authorized mutations in one shared server store, migrate/retire the browser-state endpoint, and test all public paths and response modes. Existing platform sign-in establishes identity, not an Apex role. No real manager assignments beyond the two explicit Sarah seed relationships are inferred.

## Shared services and source rules

`knowledge/gitlab-documents.json` is the single curated source collection; matching Markdown exports aid review. `app/knowledge.js` filters active documents/section roles and ranks keyword matches, returning up to three documents. Stages/practices are team-selected relevance tags, not inferred GitLab permissions. This collection is intentionally small; no embeddings, automatic crawling or entire-handbook import.

`sharedEvidence` combines permitted operational retrieval with external references and a citable boundary/gap record. `trainingEvidence` calculates one milestone's completed/assigned counts from current scoped records (8/12 security awareness in the unchanged full seed). SUMMARY retains overall milestone totals. Neither metric proves learning or productivity. Publication/review/owner fields remain null when not verified.

`answerWithEvidence` is the one Hugging Face pipeline: same configured model, nonthinking requests, evidence-limited JSON generation, exact source/index validation, semantic review, at most one repair, otherwise withheld answer/preview. External-reference statements must name GitLab; the semantic reviewer checks against transferring GitLab policies to Apex. These controls reduce errors but do not guarantee factual accuracy.

All GitLab excerpts remain external references. No Apex adaptations were created or approved. Use original links, CC BY-SA 4.0 attribution and modification notices. Do not tell Apex employees to use GitLab internal tools or contacts. Existing fictional Apex policy and explicit unknowns prevail.

Question/resource analytics remain the original synthetic seed events. The 40 evaluation questions are separate test data and never enter usage counts or prompts as expected answers. `QuestionEvent` documents the current shape; no live-question persistence, search telemetry, notification, LMS or HR integration was added. Any future logging must use server-resolved identity and provenance and exclude evaluation traffic.

## Merge checklist when handoffs arrive

1. Inspect each actual handoff's framework, navigation, data assumptions and actions.
2. Map existing controls to these contracts; preserve design intent and resolve conflicting fields explicitly.
3. Show only own/assigned records, correct denominators, empty states and original sources.
4. Keep one inference pipeline and knowledge repository. Resolve shared persistence/auth before claiming synchronized production roles.
5. Rerun `node --test tests/*.test.mjs`, TypeScript, build, deployed boundary checks and live source-grounding samples. Use `evaluation/knowledge/questions.json` with separate `expected.json`; do not label simulations as user research.
