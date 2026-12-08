# Integration Dossier: model comparison, November 14, 2026

Decision: retain `Qwen/Qwen3-14B:deepinfra`. Production `HF_MODEL` was never changed. Qwen3-32B had better aggregate availability and latency and lower estimated matched token cost, but more material factual failures and no consistent improvement on complex questions. Gemma failed the current schema too often. Retention does not establish the baseline as fully reliable.

## Controlled results

24 fixed questions plus six repeats per model; 90 controlled requests. Compatibility probes excluded. All 30 paired groups matched dataset, evidence and first-generation prompt hashes. Three zero-call scope cases per model are excluded from inference latency/cost. Two secondary-role tests expose absent application authorization and are separated from business-answer quality.

| Metric | 14B | 32B | Gemma 3 27B |
|---|---:|---:|---:|
| Generated answers / inference trials | 22/27 | 27/27 | 5/27 |
| Strict supported and useful business answers /25 | 6/25 | 10/25 | 0/25 |
| Material factual errors / live business answers | 2/21 | 5/25 | 2/5 |
| Median end-to-end seconds | 13.97 | 12.49 | 23.22 |
| p95 end-to-end seconds | 45.67 | 31.72 | 45.33 |
| Model calls including validators/repairs | 52 | 62 | 54 |
| Known returned-usage cost subtotal USD | 0.02823888 | 0.02314832 | 0.03434632 |

Cost is estimated from actual returned usage and published rates, not invoices. Two timed-out baseline calls lack usage; their billing is unknown. On 25 complete matched pairs, 32B cost 26.5% less, projected $ 0.83 / $ 8.31 per 1,000/10,000 questions versus baseline $ 1.13 / $ 11.30. Projections exclude unknown timeout billing and depend on this test mix.

## Confirmed integration

Server POSTs to `https://router.huggingface.co/v1/chat/completions` with a server-side Bearer HF token. It is AES-256-GCM encrypted in D1 under the existing secret key and never exported for evaluation. Retrieval uses selected cohort/practice/stage, name and keyword matching over browser-local synthetic state plus static policy and case records. It is not vector search. Totals come from code. Generation uses temperature0.1, max1800 tokens (2200 drafts), JSON mode, no streaming, `/no_think`, DeepInfra `reasoning_effort:none` and 45s per-call timeout. The separate same-model grounding call uses temperature0 and max700. A supported normal answer uses2 calls; one repair can raise this to3 or4. Exact ID/excerpt checks and the semantic check were preserved. Both can still miss semantic errors.

## Findings to disclose

- All models mistook52/96 overall milestones for security-awareness completion; correct full-seed count8/12 was not in the retrieved per-training evidence. Safe abstention was required but all self-checks accepted the wrong count.
- 32B invented an IT completion date, treated a checked review as proof it occurred, used a past deadline in a draft, and assigned client-attire decisions incorrectly. 14B and Gemma also confused due dates with completion dates in different answers.
- Valid source IDs and exact excerpts are not proof of claim support. Some outputs cited a timestamp, isolated label, or another employee's case.
- New-hire/manager roles are not implemented in this Daniel-only prototype. Filters are not authorization. Prohibited records reach the pipeline in both role-boundary tests regardless of model; preview can expose retrieved records too.
- Fictional fixed records, a single session, limited repeats, no human participants and a non-blinded single-assistant review limit generalization. No learning, productivity or HR workload benefit was measured.

## Changes and regression verification

- Extracted unchanged system prompt to`app/ask-prompts.js` and existing generation/repair/validation flow to`app/ask-engine.js`; production route uses the same engine and unchanged `HF_MODEL`.
- Added allowlisted, fixed-fixture`/api/evaluate`, guarded by an owner-configured temporary runtime secret. Remove key and redeploy to disable; no credentials in outputs or source. Existing token, data, UI, retrieval and citation rules remain intact.
- Added telemetry, evaluator and summary scripts, independent expected answers, frozen inputs, source-review rubric, raw results, and seven meaningful pipeline/access checks.
-40 automated tests, TypeScript, production build and six deployed API acceptance checks pass. The dataset, retrieval, citation validator, token handling and original prompt text were compared byte-for-byte against baseline commit782f744f4e558fa0e79198eafd46ce0293a789ef.

## Concise brief update

Decision: retain14B for now. Evidence: mixed quality/latency results and shared training-count/source-validation failures. Scope impact: reversible test tooling, no employee view or dataset changes. Open question: can deterministic training-level aggregates and contextual evidence passages fix these failures? Next step: separately scope those fixes, preserve this evaluation set and rerun before claiming verified training analytics or authenticated secondary-user access.

Primary sources checked2026-11-14: https://deepinfra.com/pricing ; https://huggingface.co/inference/models ; https://huggingface.co/docs/inference-providers/pricing .

Final access verification found that key removal alone was insufficient to disable the evaluation route. Added explicit `HF_EVALUATION_ENABLED=true` opt-in, set it to false, and verified the former key is rejected. The inference pipeline and measured results were unchanged.
