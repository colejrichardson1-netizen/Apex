# Ask Apex interaction logging — teammate handoff

Implemented and deployed November 14, 2026 (runtime version 20). This is an explicitly approved post-MVP enhancement. New-hire and manager screens are not integrated. Qwen/Qwen3-14B:deepinfra remains selected; there is no automatic retraining.

## Inspection and implementation

Both `/api/ask` (existing Daniel UI) and `/api/shared/ask` now call the same `loggedAsk` wrapper. Existing retrieval, prompts, citation matching, model validation, optional repair, and fallback behavior remain intact. Existing Cloudflare D1 already held encrypted inference credentials; no new database was introduced. Conversation display previously lived in React memory, employee modifications remain browser-local, and the 25 seeded question events remain demonstration analytics.

Three D1 tables were added through schema-only migrations 0001 and 0002:

| Table | Purpose |
| --- | --- |
| ask_interactions | One request/response record, pseudonymous actor, request deduplication hash/key, role/context, question, status, source/citation/performance JSON, retention and review state |
| ask_feedback | One updatable helpful/not-helpful rating, optional reason and explicit permission to share with reviewer per interaction |
| ask_examples | Separately reviewed, manually supplied de-identified question/answer, source IDs, rights note, approval and reviewer pseudonym |

Authoritative knowledge remains version-controlled documentation. Neither feedback nor approved examples write to that knowledge base. No inference provider receives the review/export dataset automatically.

Records retain timestamps, selected demo role/practice/stage/cohort when known, redacted question, displayed model answer or template, source IDs/URLs/license identifiers, bounded cited quotations, configured model/provider, actual returned model identifiers, latency, call stages, token usage, errors, fallback and review state. Immutable model revision is null because the provider does not expose one. Failed calls with unavailable usage produce null totals plus known subtotals, not invented zero-cost estimates. Preview requests make no model calls; full retrieved evidence is not duplicated in logs. Rejected intermediate generations, system prompts, raw employee payloads and credentials are excluded.

## Shared API contract

Use same-origin requests and normal browser credentials. Do not send actor IDs or trusted identity headers from a UI. API responses add `interactionId` and `logging: {status, notice}` without changing existing answer fields.

| Endpoint | Contract and access |
| --- | --- |
| POST /api/shared/ask | `{demoProfile: "daniel"|"maya"|"sarah", question, mode: "preview"|"live", filters?, hireId?}`. Server selects fictional scope. No caller-supplied state/role/principal allowed. |
| POST /api/ask | Existing Daniel request contract retained, including validated browser-local demo state. Same logging wrapper. |
| GET /api/interactions | Latest 50 unexpired interactions for actual account/browser only. Optional `?id=UUID` retrieves one; other owners receive 404. |
| POST /api/interactions/feedback | `{interactionId, helpful: boolean, reason?: null|"incorrect"|"incomplete"|"source_issue"|"human_assistance"|"other", shareForReview: boolean}`. Owner only; reason optional; positive rating clears negative reason. |
| GET /api/interactions/analytics | Authenticated Site owner only. Category counts, negative ratings, source-gap signals, human-assistance requests and errors. No conversation text. |
| GET /api/interactions/review | Authenticated Site owner; only own or explicitly shared conversations. Latest 50. |
| POST /api/interactions/review | Same-origin authenticated owner; fields below. No review UI yet. |
| GET /api/interactions/export | Owner only; JSONL containing approved, consent-confirmed, unexpired, still-shareable examples. |

For review submit `{interactionId, status: "approved"|"rejected", question, answer, sourceIds, sourceRightsNote, deidentified: true, rightsConfirmed: true, consentConfirmed: true}`. These are explicit human attestations, not an automatic privacy/rights assessment. Sources must exist in that interaction. Known fictional names/case identifiers and recognizable emails/credentials are rejected in curated text; manual review remains necessary. Any feedback update revokes an existing curated example until re-reviewed. Export includes reviewed user/assistant messages and source-rights information, not actor or raw interaction identifiers; operational source IDs are replaced with neutral placeholders.

Each UI should generate one UUID `Idempotency-Key` per submission and reuse it for retries. Same actor/key returns 409 with existing interaction ID; a changed request using the key also returns 409. Read the existing record; do not launch inference again. Unique database constraint prevents concurrent duplicates. Establish the browser session first with GET /api/interactions if making simultaneous initial submissions from a new anonymous client. A client which discards its identity cookie cannot retain anonymous deduplication/history.

For test requests set `interactionPurpose: "synthetic_test"`. The Daniel UI supports `?interactionTest=1` and visibly labels this mode. This flag only labels provenance; it grants no permissions. Normal events are `logged_demo_use`, meaning actual requests to a fictional-data application, not actual Apex employee behavior. Seeded metrics remain separate. Future automated test clients must set the flag too.

## UI and analytics

Helpful / Not helpful controls allow optional reason and optional sharing with the site owner; neither is mandatory. Saved history survives reloads and supports feedback updates. Daniel's overview contains a separate owner-gated aggregate activity panel. Categories with fewer than three requests are suppressed. Counts represent requests, not distinct people; suppression is not a formal privacy guarantee. Source-gap signals are heuristic review flags, not confirmed content defects. Exact-question clustering and cross-cohort analysis are deferred. No automatic support ticket or employee message is sent.

## Privacy, authorization and operational limits

- Conversation ownership uses HMAC of the trusted platform user ID, or a 256-bit random HttpOnly/Secure/SameSite=Strict browser cookie when anonymous. Raw account IDs/emails are not persisted. Clearing the cookie loses anonymous access; signing in uses a separate account history. The HMAC currently uses the existing server secret with domain separation; rotation needs an explicit migration strategy.
- Demo profiles remain selectable fictional personas, not authenticated employment roles. They do not grant access to other conversations or reviewer APIs. Production deployment with real employees still requires verified role/team assignment, server-side employee persistence and an authorization review of all existing routes. The existing public Daniel demo is not a real HR data boundary.
- Owner-only endpoints rely on the existing Sites identity and owner check. Authorized owner HTTP workflow was not exercised in this anonymous test session; approval/export logic was exercised against SQLite and unauthenticated endpoints correctly denied access.
- Questions/answers can still contain names or sensitive free text. Pattern redaction is deliberately limited and is not comprehensive PII detection. Use synthetic data in this public prototype. No claim of legal/compliance readiness is made.
- Retention is 30 days. Expired records become unreadable immediately; physical cleanup runs opportunistically on Ask requests. An idle database may retain expired bytes until the next cleanup. There is no deletion UI or scheduled retention job yet.
- Logging fails open: inference responses remain available when storage fails, with a visible unsaved notice. There is no durable queue for storage failures. Process termination may leave a pending record, shown as interrupted/unfinished after ten minutes. Malformed/oversized/cross-origin requests and invalid idempotency keys are rejected without saving arbitrary bodies.
- Stored quotations are capped at 700 characters and text fields are bounded. Current source URLs/IDs link back to version-controlled documents; immutable document-version hashes are a future improvement. Latency measures server processing through model work, excluding final persistence write, network and browser rendering.
- Disable writes reversibly using `INTERACTION_LOGGING_DISABLED=true`, or roll back application code to the previous version. Added tables can remain unused; do not drop data to roll back.

## Continuous improvement and future tuning

Review aggregate negative-feedback and source-gap signals; inspect only shared examples; compare the actual answer to the permitted sources. Correct missing/ambiguous documentation through a separately approved, attributed knowledge change. Add a reviewed question and expected answer to a held-out regression set, rerun retrieval/citation checks, then assess the change. Ratings alone never establish correctness.

Actual Qwen fine-tuning would require explicit approval, consent and source-license assessment, robust de-identification, independently reviewed target answers, dataset deduplication and train/validation/test separation, comparison against a retrieval-only improvement baseline, an appropriate trainable checkpoint and training infrastructure, and a separately tested deployment/rollback plan. The current Hugging Face route performs inference, not training. No unreviewed interactions should be used for tuning.

## Proposed project brief update

Decision: add shared interaction logging and optional feedback before UI handoffs. Evidence: 115 local tests, 27 hosted checks and browser history/feedback verification; see validation report for limits. Scope: approved post-MVP foundation, no new role screens or retraining. Open question: how will verified organizational roles, consent and durable employee state be established? Next step: map teammate views onto this contract using synthetic records, and add a specific external-policy-boundary regression before any real employee pilot.
