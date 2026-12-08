# Final pre-handoff regression — November 14, 2026

Runtime version 20, source `860f00d82d470f37e73e5d96082b2ce0f59f0bf5`. Reporting artifacts added subsequently without changing runtime behavior. Exact synthetic employee source `app/core.js` is unchanged from starting version 19. No model change or retraining.

## Results

| Area | Result | Actual evidence |
| --- | --- | --- |
| Existing and new automated suite | PASS | 115/115 tests; 95 existing + 20 logging tests; zero failures |
| TypeScript and production build | PASS | `npx tsc --noEmit` and Sites production build completed |
| Hosted API regression | PASS | 27/27 assertions in `evaluation/interactions/deployed-results.json` |
| Database deployment | PASS | D1 overview shows ask_interactions, ask_feedback, ask_examples plus existing integration_secrets |
| Daniel baseline | PASS | 12 hires, 52/96 milestones, 2 needing support, 2 overdue, 25 seeded question events; browser overview and API |
| Existing workflows | PASS within tested scope | Browser navigation, people list/support filter; API training 8/12 and two follow-up templates; existing tests cover issue/state workflows |
| External knowledge retrieval | PASS | GitLab documents, URLs and CC BY-SA metadata retrieved; browser library shows eight separate reference documents |
| Question/answer/source association | PASS | Saved interaction linked to exact submitted synthetic question and returned source IDs; two live answers saved |
| Feedback submission/update | PASS | Hosted negative-to-positive update; no automatic fact approval; browser saved negative feedback without reason and retained it after reload |
| Persistence | PASS within tested scope | SQLite file close/reopen; independent HTTP request session with same identity cookie; browser full reload retained history/feedback. No long-duration or disaster-recovery test. |
| Access restrictions | PASS within tested scope | Other anonymous browser gets 404 for read/feedback; new-hire and assigned-manager retrieval boundaries; reviewer/analytics/export return 403 when unauthenticated |
| Authorized owner review/export | PARTIAL | Positive logic, consent, de-identification gate, export and revocation pass SQLite tests; positive authenticated hosted workflow not exercised |
| Failure logging | PASS within tested scope | Hosted invalid-filter request saved as error; unit tests cover timeout metadata and missing usage. No live provider outage induced. |
| Deduplication | PASS | Repeat and changed-payload keys return 409; concurrent same-key requests create one record; history has unique IDs |
| Seed/test/observed separation | PASS | synthetic_test on QA records; SQL aggregate unit tests exclude tests; existing seed activity unchanged |
| Live citation/answer quality | PARTIAL | 2/2 requests returned live answers with traced citations; training result correct, GitLab answer contains unsupported Apex next-step extrapolation |

The first hosted test run stopped because the test harness selected the wrong cookie from multiple Set-Cookie headers. The harness was corrected to retain `apex_log_session`; the complete rerun passed all 27 assertions. No application fix was needed for that test problem. A browser click immediately after reload occurred before hydration; repeating navigation after observing the page worked.

## Live samples (not a performance benchmark)

| Question | Outcome | Server latency | Model calls | Input/output tokens |
| --- | --- | ---: | ---: | ---: |
| How many hires completed security awareness training? | PASS: 8/12, snapshot date and TRAINING-4 citations | 5,610 ms | 2 | 18,518 / 181 |
| How does GitLab support onboarding buddies? | PARTIAL: GitLab summary sourced; suggested Apex process unsupported | 8,201 ms | 2 | 7,634 / 339 |

Both calls used Qwen/Qwen3-14B via DeepInfra. Each included generation and validation. These are two one-off smoke tests, not median/p95 estimates or evidence of improved latency. End-to-end harness elapsed times also include the subsequent saved-record read and are retained in raw results; they are not pure answer latency. No cost benchmark was conducted.

## Integration-relevant unresolved issues

1. **External-policy boundary:** the buddy answer suggested expressing interest to an Apex manager based on a GitLab source. Source matching and the additional model validator accepted it. Do not describe that answer as fully grounded. Add a focused regression and strengthen the policy boundary in a separately scoped answer-quality change; logging itself must not silently rewrite model answers.
2. **Real employment authorization:** role demos are not real identities. Conversation isolation is implemented, but future real datasets require verified roles/team membership and protection of legacy employee endpoints.
3. **Employee-state synchronization:** Daniel's edited demo state remains browser-local while shared role endpoints use server seed. Teammate views must not assume cross-view employee updates are already synchronized.
4. **Review workflow:** backend contract exists; no curator UI and no positive authenticated hosted review/export acceptance run yet.
5. **Privacy/retention reliability:** limited pattern redaction, opportunistic physical expiry cleanup, no deletion UI, no durable logging retry queue. These are prototype limitations to resolve before real employee use.
6. **Model reliability:** two successful samples do not overturn previously observed provider timeouts or prove general answer accuracy. Existing source validation and fallback remain active.

## Reproduce

Run `npm test` and `npx tsc --noEmit`. Run `node scripts/validate-logging-api.mjs`; provide private access JSON via hidden stdin, never command-line arguments or repository files. It uses synthetic_test provenance and creates test logs/feedback. Open the deployed app with `?interactionTest=1` for browser QA. Expected assertions are in the script and automated tests, separate from generated answers in the results JSON. Do not reuse prior evaluation scripts without adding test provenance, or their traffic will count as observed demo use.
