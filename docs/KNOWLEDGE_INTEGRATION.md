# Real-world knowledge integration and multi-role preparation

The Integration Dossier remains deferred. This change strengthens the data foundation and prepares shared services; it does not merge the teammate-built interfaces.

## Confirmed before editing

Inspected source commit `9274a757c6487a1c8b009ed5391f74c9fff47c5c` (published version 16). Fictional policies and the employee/milestone/question seed live in `app/core.js`; supplemental six-case evidence lives in `app/realistic-evidence.json` and `app/case-data.js`. Daniel's browser-local updates are validated by `/api/ask`. Existing keyword/name/filter retrieval lives in core/evidence-augmentation. There is no vector database or separate actual LMS course catalogue: the eight checklist milestone types include training and other onboarding tasks.

The model remains `Qwen/Qwen3-14B:deepinfra`, using server-side Bearer authentication and `https://router.huggingface.co/v1/chat/completions`. HF token storage, encryption and the provider client are unchanged. Requests use nonthinking instructions plus DeepInfra reasoning_effort none, 45-second per-call timeout, exact-ID/passage validation and a second model grounding check, with at most one repair. A model review is not an independent fact check.

The current operational records, question counts, issue workflows and status updates are fictional. Browser-local updates are not shared persistence. Before this work there was no employee/manager authorization layer. No teammate handoff was assumed available.

## Actual documents imported

Eight curated source documents, 43 original-text passages, imported November 14, 2026. Each has a stable ID, source organization/URL, category, roles/stages/practices, active status, import date, license, attribution and modification notice. Page-level owner, publication date and review date remain null because they were not verified. Apex applicability tags are our indexing choices.

| ID | Original title | Coverage |
|---|---|---|
| GL-ONBOARD | GitLab Onboarding | General onboarding, manager pre-start tasks, review responsibilities |
| GL-BUDDY | GitLab Onboarding Buddies | Buddy support, backup coverage, manager assignment |
| GL-ACCESS | Access Requests (AR) Services | Account access and support escalation |
| GL-SECURITY | Security Awareness Training Program | New-hire security training, access, privacy of training metrics |
| GL-LEARNING | LevelUp | Assigned learning, progress reporting, manager follow-up |
| GL-EXPENSE | Global Travel and Expense Policy | Approval context, expense descriptions, missing receipts |
| GL-SUPPORT | GitLab People Operations Team | Handbook-first support and escalation |
| GL-COMPLIANCE | Ethics and Compliance Courses | Training access, requirements, support |

Full original URLs are in each Markdown document and `knowledge/gitlab-documents.json`. License verified against https://handbook.gitlab.com/handbook/about/handbook-usage/ and linked to https://creativecommons.org/licenses/by-sa/4.0/. Imported text retains GitLab attribution and the same license. Changes are selection, HTML/navigation removal, whitespace normalization, links rendered as text, and Apex indexing metadata/IDs. All 43 passages were compared to their fetched source text. No private pages, entire-handbook import, real employee records or automatic policy adoption.

## Updated retrieval and user experience

The existing Apex policies remain separate and unchanged. Daniel's Knowledge Library now adds an external-reference section with original links, attribution and a prominent “not Apex policy” notice. Source excerpts retain provenance in Ask Apex citations.

The shared query layer first limits records to the selected demo context, then applies existing scope/name retrieval, deterministic per-milestone calculations, and lexical retrieval over up to three active GitLab reference documents. It filters section-level role permissions before inference. A citable gap/boundary record states that imported tools, entitlements and deadlines do not establish Apex policy. Prompt and validation checks require GitLab attribution for externally supported claims. The model must acknowledge absent Apex guidance rather than use another employer's policy as the answer.

TRAINING-* evidence adds specific completed/assigned counts without changing records: Security awareness is 8 of 12 hires in the full seed; overall program completion remains 52 of 96 milestones. Compact count objects remain individually citable even when the associated incomplete-hire list is long. These are checklist measures, not proof of competence or training effectiveness.

## Question dataset

40 questions: 14 new-hire, 11 manager and 15 Talent Development cases. Includes training, access, buddy support, timesheets, expense uncertainty, cohort summaries, recurring questions, correct denominators, missing evidence and access boundaries. 37 are explicitly team-generated synthetic tests. Three preserve questions from GitLab's public security-training/LevelUp FAQs with GitLab context; they are not observed Apex questions. No invented usage frequencies. Expected answers and source requirements live separately and never enter the model prompt or existing 25 seeded question events.

## Shared-service handoff

Read `docs/SHARED_VIEW_HANDOFF.md`. Added `GET /api/shared/context` and `POST /api/shared/ask`, with common contracts, one knowledge collection and one HF answer pipeline. Demo contexts: Daniel (all seed records), Maya (H1 only) and Sarah (H1/H2, reflecting the existing named lead). Caller-supplied records/role claims are rejected by shared routes. Mixed-person issue prose is withheld from restricted profiles rather than incompletely redacted.

This is server-enforced **demo scoping, not production authorization**. Demo profile selection is public, including Daniel. Do not add private data until verified identity, server-owned assignments and shared storage are implemented. Existing `/api/ask` preserves Daniel's local-state workflow; shared routes use the unchanged server seed and do not see browser-local edits. New-hire and manager views are neither built nor merged.

## Changes and preservation

Changed: `app/api/ask/route.ts`, `app/ask-engine.js`, `app/ask-prompts.js`, `app/citation-check.js`, `app/page.tsx`.

Added: `app/knowledge.js`, `app/shared-services.js`, `app/shared-contracts.ts`, `app/external-knowledge.tsx`, `app/api/shared/ask/route.ts`, `app/api/shared/context/route.ts`, `knowledge/`, `evaluation/knowledge/`, `tests/knowledge.test.mjs`, `scripts/check-knowledge.mjs`, `scripts/validate-knowledge-api.mjs`, and this/handoff documentation.

Unchanged: employee seed, original five fictional policy texts, milestone due dates/statuses, original analytics events, issue operations, six-case pack, HF token/encryption/provider client, production model and disabled legacy model-evaluation endpoint. No migrations, new paid service, messages, nudges, live question logging or LMS were added.

## Validation and limitations

See `evaluation/knowledge/` for raw requests/results and per-case grades. Initial new-test pass: 47/53, with six retrieval misses, all corrected. Final deployed API checks: 19/19 passed, including same-origin input controls, source separation, scoped records/analytics, rejected role/state overrides, activity/document filters, and preserved draft templates. Final deterministic suite: 95/95, including all 40 prior regressions. TypeScript and production build passed. Browser review verified library search, external document modal/provenance and the corrected 8/12 retrieval record. Generated-answer quality is assessed separately; retrieval success must not be presented as model answer accuracy.

The first 10 live samples on version 17 returned 8 answers and 2 provider timeouts. Review: 5 pass, 3 partial pass, 2 fail. Two partial answers omitted their denominators despite selecting correct counts; final prompt wording was tightened and those cases were separately retested on version 18. Both now state the correct numerator and denominator. Daniel’s retest passed; Sarah’s remains partial because its blanket “no further action is required” recommendation is broader than checklist evidence supports. The draft sample also requested an unrequested end-of-day update and omitted greeting/sign-off; this remains a documented quality limitation. Its correct distinct recipients and dependencies do not make it a complete acceptance pass. No switch to a different model was made.

Remaining limitations: small curated snapshots can age; no claim of a complete GitLab policy catalogue; lexical matching may miss paraphrases; source/index matching and model self-review cannot guarantee semantic accuracy; provider timeouts remain possible. Tests use synthetic people and one assistant reviewer, not real onboarding outcomes, authenticated employees or user research. Existing program analytics cannot establish learning, performance or observed search behavior. These limitations must be reevaluated after the actual view handoffs, realistic operational dataset and authorization/persistence decisions.

## Brief update proposal

Decision: retain synthetic Apex operations and the working model; add attributed external references and shared demo-scoped services. Evidence: source verification, regression/access checks and separately graded live samples. Scope impact: prepares the two later interfaces without building them or expanding into an LMS. Open question: which real operational dataset and identity/reporting assignments will the merged service use? Next step: inspect teammate handoffs and validate the shared contracts, storage migration and role boundaries before private data is introduced.

## Short dataset explanation for the later Dossier

Apex Onboard combines unchanged fictional employee progress and support records with eight curated, attributed GitLab handbook references licensed under CC BY-SA 4.0. The assistant distinguishes external workplace practices from fictional Apex policies and scopes evidence through a shared demo-role query layer. Forty clearly labeled evaluation questions, with separate expected answers, test retrieval, citations, missing information, role boundaries and milestone calculations. These materials support realistic classroom scenarios; they do not represent actual Apex employees, approved real-company policies or measured onboarding outcomes.
