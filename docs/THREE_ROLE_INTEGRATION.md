# Apex Onboard: three-role integration

Integration date: November 14, 2026. Fictional data snapshot: October 15, 2026. These are implementation tests, not usability research or observations of real employees.

## Outcome and rollback

Daniel's application remains the source of truth. `/` is Talent Development, `/employee` is New Hire, and `/manager` is Sarah Chen's manager workspace. A labeled demo role switcher connects them. Version 21, source commit `c7fbdd399b8320fde2efbeefe57c8f4857bc6c2b`, is the pre-integration rollback. The local tag `rollback-before-three-role-integration` records this point. Redeploy version 21 to roll back the application; this does not erase existing interaction logs or browser state.

Version 22 introduced the integrated screens. A subsequent revision corrects fallback labeling and adds the report and regression evidence. No model, inference credential, D1 schema, or canonical seed was changed.

## Baseline and data decisions

The application uses React 19, Vinext/Next conventions, Cloudflare Worker hosting, existing D1 persistence, and browser-local demo state. The baseline suite passed 115 tests before integration. The model remains `Qwen/Qwen3-14B:deepinfra` through Hugging Face Inference Providers. This integration did not perform another model comparison.

The canonical seed remains 12 hires, 52/96 completed checklist milestones, two hires needing support, two overdue milestones, and 25 seeded question events. Each hire retains eight milestones. The real-world reference collection remains eight GitLab documents with 43 passages and source/license attribution. GitLab practices are reference material, not approved Apex policies.

Sarah's canonical direct reports are H1 (Maya Thompson) and H2 (Ethan Walker). The handoff also assigned H7 and H11 and added H13 (Nina Alvarez). Those extra assignments were not merged: existing reporting relationships and denominators take precedence. H13 remains only in the original manager fixture and its standalone tests, not in active team views or canonical analytics. There is no new thirteenth employee.

Learning steps (Learn, See, Apply, Discuss, Use) remain separate from onboarding stages (Before Day 1, Week 1, First 30 Days). Manager pathway fixtures, client/project context, quizzes, catalog recommendations, and discussion history are illustrative extensions, not established employee-performance evidence. Discuss and team modules never count toward pathway completion; Discuss never blocks progression.

To avoid contradictory status displays, five pathway fields derive from canonical checklist statuses:

| Pathway step | Canonical milestone |
|---|---|
| Timesheets / Use | First timesheet |
| IT / Apply | Security awareness |
| IT / Use | IT access |
| Expenses / Apply | Expense-policy review |
| Strategy / Use | First deliverable review |

Other learning steps remain explicitly illustrative. The default manager checklist is 8/16; pathway progress is 17/30 counted steps. These are different measures. Neither establishes readiness, competence, or productivity.

## Handoff disposition

| Handoff material | Treatment |
|---|---|
| Susy's employee core, workspace, styles | Imported and adapted into `app/employee-core.js` and `app/employee/`; milestone rules, next action, guides, locked blockers and self-reports retained. |
| Susy's employee page | Replaced with the integrated demo entry point; no assertion of production identity verification. |
| Susy's employee API and older hf-chat client | Replaced with `role-ask.ts` and the current inference/citation pipeline. |
| Susy's employee identity utility and tests | Retained as an optional scaffold; not enabled as authentication. |
| Susy's tests | Adapted question logging, access-event provenance and scope-denial expectations to the current architecture. |
| Danny's nine view files and CSS | Namespaced under `app/manager/`; CSS scoped under `.manager`; useful screen and simulation behavior retained. |
| Danny's core, evidence and tests | Retained with a canonical-record adapter; learning evidence labeled as simulation and given `MGR-` source IDs. |
| Danny's documents | Canonical existing documents take precedence. Three additional proposed documents are labeled unreviewed and remain view-only; they are not authoritative AI policy sources. |
| Danny's standalone page, API/status, framework/hosting setup | Adapted or excluded to prevent route, dependency and configuration collisions. Existing shared status/token handling is retained. |
| Danny's older Qwen3-8B configuration | Excluded. No model downgrade. |

Additional shared files include `demo-state.js`, `role-switcher.tsx`, `role-common.tsx`, `manager-summary.tsx`, `role-records.js`, and `role-ask.ts`. Daniel's page receives shared navigation, employee-note display and a separate prototype-activity panel. His existing workflows remain in place.

## Shared state and service contracts

All views reuse `apex-daniel-replica-v1` in browser localStorage. `loadDemoState`, `saveDemoState`, and `observeDemoState` normalize existing state and coordinate navigation, same-origin tabs, and focus updates. Additive fields are `managerExtension`, `prototypeAccesses`, and employee milestone notes. The existing seed is not rewritten.

Manager assignments appear in the employee overview. Daniel sees assignment/escalation counts and training proposals in a separate simulation panel. Manager reset clears manager simulations and displayed chat only; it preserves canonical employee records and server interaction history. A browser reset is not a server-log deletion.

| Route | Request contract | Scope |
|---|---|---|
| `POST /api/ask` | Existing `{question, mode, state?, filters?, hireId?}` | Daniel's fictional program scope |
| `POST /api/employee/ask` | `{question, mode, hireId, record?}` | Selected canonical employee only |
| `POST /api/manager/ask` | `{question, mode, hireId?, records?, extension?}` | Sarah's H1/H2 team; optional single-hire focus |
| `GET /api/status` | No model secret returned | Shared connection/model status |
| `/api/interactions`, `/feedback`, `/analytics`, `/review`, `/export` | Existing contracts in `INTERACTION_LOGGING_HANDOFF.md` | Actual account/browser ownership; owner-only review/aggregate/export endpoints |

Ask requests use a fresh `Idempotency-Key`. `interactionPurpose: "synthetic_test"` marks test traffic; the UI supports `?interactionTest=1` and preserves it through role switching. Responses expose the existing answer/evidence/citation fields plus `interactionId` and logging status. Feedback uses the same interaction ID. Missing logging is disclosed rather than silently presented as saved.

Role endpoints validate bounded input and select canonical identities on the server. Browser overrides accept permitted milestone fields, not arbitrary identities or unrelated employees. Current role endpoints retain server seed profile attributes and issue records; arbitrary Daniel edits to stage/practice or issue prose are not synchronized into those endpoints. This limitation should be addressed if those edits become part of the integrated presentation journey.

## AI, grounding and interaction persistence

All three views reuse `hfCompletion` and `answerWithEvidence`. Requests go server-side to `https://router.huggingface.co/v1/chat/completions`, using the existing saved token, Bearer authentication, and configured model. Tokens are not exposed in browser requests or interaction logs. DeepInfra uses `reasoning_effort: none`; generation and semantic validation are separate calls, with one repair attempt allowed. Token usage and latency include these calls when returned by the provider.

Retrieval scopes employee records before constructing evidence. Outside-scope requests return an access notice without sending other employee records to the model. The current source-ID/passage-index validation and semantic support check remain intact. Failed grounding returns evidence, not the rejected model answer. The follow-up revision explicitly displays the warning and accurately labels this as a model-attempted fallback.

Logging reuses D1 `ask_interactions`, `ask_feedback`, and `ask_examples`; no new database or tables were introduced. Raw interactions, feedback/review state and approved example candidates remain distinct. Actual prototype use, synthetic test traffic, and seeded question history remain distinct. New questions are not appended to seeded analytics. Employee guide opens enter a separate browser-local `prototypeAccesses` list. This list currently counts fictional-guide opens, not all external link access.

Raw conversations are owned by the actual signed-in account or pseudonymous browser session, not by the selected fictional persona. Switching roles in the same account/browser can therefore show that account's own history across personas. Another browser session cannot retrieve those records. Daniel does not automatically receive other people's raw conversations. Review sharing remains optional, retention remains 30 days, and positive feedback is not factual approval. Model versions are recorded as identifiers; the provider does not expose an immutable model revision.

## Actual validation

The final local suite passed **148/148 tests**. TypeScript passed and a production build completed. The suite includes the preserved baseline, both handoff test sets, integration mapping/scope tests, and an assertion that attempted inference is not mislabeled as never run.

The corrected deployed API harness passed **37/38 checks** on version 22. It verified all three role log associations, sources, synthetic-test provenance, deduplication, feedback updates, private session boundaries, retained history, failure logging, outside-team exclusion, owner-only endpoints, selected model, missing-policy behavior and external provenance. The failed check was a new-hire security-training answer falling back to evidence. A follow-up of two new-hire questions had **one pass and one fallback**: timesheet deadline succeeded, personal security completion fell back. These results are retained in `evaluation/three-role/` with the runnable scripts.

The first harness run contained three assertion mistakes: Daniel's role was compared to a display alias instead of `talent_development`; positive feedback omitted required `shareForReview`; telemetry was checked under `model` instead of `modelIdentifier`. The corrected run above fixes those test errors without changing application behavior. The initial run is retained for transparency.

| Requested acceptance test | Result | Observed evidence / limit |
|---|---|---|
| 1. Employee milestone update | Pass | Browser changed Maya's expense review to Complete: employee 5/8, Daniel 53/96, manager 9/16; note visible in manager profile. Test milestone restored afterward. |
| 2. Locked blocker | Pass | First timesheet shows its explanation and no employee update control; core tests reject clearing it. |
| 3. Manager visibility | Pass, demo scope | Team shows Maya/Ethan; API excludes unrelated records. This is not verified employment authorization. |
| 4. Daniel oversight | Pass | Default 52/96; cohort totals and per-training calculations pass regression; live security answer used 8/12. |
| 5. Shared AI | Partial | Same model and controls across roles; Daniel 8/12 and manager 2/2 security answers validated. New-hire security answers withheld; timesheet answer validated. |
| 6. Missing policy | Pass | Live new-hire dress-code response stated no published policy and suggested confirmation, citing GAP-DRESS. |
| 7. Question analytics | Pass at service level | Employee/manager requests saved with correct role and test provenance; owner-only analytics denied to unauthenticated caller. Signed-in owner aggregate display was not newly exercised. |
| 8. Existing functionality | Pass in tested coverage | 115 baseline tests remain included; 12-person seed, shared model, GitLab provenance, feedback and citations preserved. |
| 9. Responsive layouts | Partial | Three screens inspected at the available 1363px desktop viewport. Exact 1440/1100/390 checks remain unverified; this browser blocks DevTools. |
| 10. Persistence | Pass, same browser | Updated 53/96 survived reload/navigation. Manager assignment appeared in employee overview. Scheduling left pathway progress at 17/30 and explicitly sent no invite. API history persisted with the same session cookie. No cross-device state sync. |

Browser inspection found a manager hydration mismatch when local saved milestones differed from server HTML. Initialization now uses the same canonical seed on server and client, then loads saved state after mount; the error no longer appeared on reload.

## Remaining limitations and next iteration

1. New-hire security-training questions repeatedly failed the model's structural/grounding checks. Keep evidence fallback; investigate prompts/retrieval with captured evaluation-only attempts before promising reliable answers. Do not weaken citations to improve the apparent success rate.
2. Semantic validation is another model judgment, not independent factual verification. A GitLab-only answer suggested becoming a GitLab buddy, which was source-linked but not especially useful for Sarah. Recommendations still need human relevance review.
3. Exact responsive widths and a fresh signed-in owner analytics/review walkthrough remain outstanding.
4. Identities and employment permissions are simulated. The public prototype and browser storage are unsuitable for real private HR records. Production requires authenticated employee-role mappings, server-owned onboarding records, and appropriate row/record authorization.
5. Browser-local milestones and simulations do not synchronize across devices. Module completion is not an LMS integration. Nudges, assignments, discussions, proposals and escalations are simulated; no emails, calendar invites or HR updates occur.
6. Supplementary manager policies remain unreviewed. Proposed training changes do not automatically enter the authoritative knowledge base.
7. Historical/source snapshots and employee self-reports can differ. Checklist completion does not prove learning effectiveness or job performance.
8. No automatic retraining or fine-tuning was enabled. Future training requires explicit permissions and rights review, de-identification, human approval, representative examples, a separate held-out evaluation set, a training pipeline and deployment/rollback controls.

## Suggested presentation journey

Start in Daniel's overview: explain 12 hires and 52/96 milestones. Switch to Maya, inspect the locked timesheet blocker, then complete expense-policy review with a synthetic note. Return to Daniel to show 53/96 and open the record. Switch to Sarah: demonstrate the same note, 9/16 team checklist, and separate learning pathway denominator. Schedule a discussion and show that progress does not change. Assign a simulated module and return to the employee overview. Finally show one grounded timesheet answer, its excerpts, a missing-policy answer, and the distinction between seeded metrics and logged prototype interactions. Restore test changes afterward.

For the course brief, proposed update: **Decision:** integrate three views around canonical records and shared AI/logging. **Evidence:** 148 local tests, deployed service checks and cross-role browser observations. **Scope impact:** manager simulations and answer feedback remain prototype extensions. **Open questions:** security-training answer reliability, mobile layouts, authenticated role mappings and stronger real-world data. **Next step:** address these gaps, then run neutral task-based usability sessions; do not present this technical validation as user research.
