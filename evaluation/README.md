# Apex Onboard model comparison

This evaluation uses the unchanged synthetic Apex seed and the shared production answer pipeline. The public application remains configured through `HF_MODEL`. The evaluation route accepts only an allowlisted model and a known case ID, never arbitrary state or a client-supplied system prompt.

## Inputs and independence

- `cases.json`: 24 fixed questions, scopes and complexity labels.
- `expected.json`: independent expected outcomes and known retrieval/access limitations. Never imported by the application or sent to a model.
- `frozen-evidence.json`: the exact retrievable sources and indexed passages for each question.
- `manifest.json`: baseline source commit, dataset hash, settings, rates and source URLs.
- `results/*.jsonl`: raw measured responses, stage-level usage, timing, repair reasons, and returned answers. Compatibility probes are reported separately from the controlled run.

No employees, milestones, source documents or case histories were added or edited. This is a test of the existing Daniel-only prototype, not an implementation of employee or manager authorization.

## Run

Owner configures a temporary secret runtime `HF_EVALUATION_KEY` plus the explicit runtime opt-in `HF_EVALUATION_ENABLED=true` and publishes that environment revision. Run `node scripts/evaluate-models.mjs` from the project checkout and pass one JSON object on stdin containing `key`, `site`, optional `bypass`, `models`, `repeat`, and optional `caseIds` / `label`. Keep credentials out of shell arguments, files and source. The terminal input is hidden. The runner writes no credentials to results. Set `HF_EVALUATION_ENABLED=false`, remove the temporary runtime key and redeploy after testing to disable the endpoint. The flag is required because final verification found that removing the secret alone did not reliably disable access. This explicit opt-in was added after measurement and changes only evaluation authorization, not inference settings or results.

Default concurrency is two complete question requests in flight, with model order reversed on alternating cases. Validation and repair stages stay sequential within each question. One controlled pass covers 24 questions per model. A second pass repeats six preselected questions (E03,E06,E08,E12,E16,E17), giving 30 requests per model. These repeats improve sensitivity to occasional delays but are not a statistically powered benchmark.

Initial generation prompts, evidence, actualRequestAt and settings are fixed across models. Model tokenizers can differ. Validation and repair inputs necessarily depend on each generated output. Each candidate generates and validates its own answers using the same validation instructions, preserving the application's self-check design; independent source-based review is needed to detect correlated mistakes.

## Interpretation

- End-to-end time is the runner's HTTP duration through the deployed evaluation endpoint, including network, retrieval, generation, validation and any repair. It excludes browser rendering and human interaction. Server and individual call durations are also recorded.
- A scope response is deterministic and makes zero LLM calls. Keep those cases separate from inference latency and token-cost averages.
- A template or evidence preview is safe recovery, not a supported generated answer.
- A failed/timed-out call without usage has UNKNOWN consumption and billing, not zero. `estimatedKnownUsd` is only the subtotal for returned usage. Provider `usage.estimated_cost`, when present, is also an estimate, not an invoice.
- Published token rates are verified through primary DeepInfra and Hugging Face sources. Projections are estimates for the measured workload and rates, not guaranteed invoices.
- p95 uses nearest rank. With small samples this is an unstable tail estimate; report sample sizes and failures.
- Two role-boundary cases test requirements the Daniel-only prototype does not implement. Role claims in a question are not authentication. Cohort filters are retrieval scope, not security permissions. Do not recommend a model as a substitute for server-side authorization.
- Training-specific counts are not always retrieved. E15's underlying seed contains 8/12 completed security-awareness milestones, but the model is not given the complete per-training records. Safe abstention is appropriate; a model swap cannot repair that retrieval gap.

## Decision rule

Switch only if the candidate improves independently reviewed usefulness/accuracy without weakening evidence controls, and measured latency/reliability and complete usage-based costs support the change. If results are mixed, usage is incomplete or semantic errors persist, retain the existing baseline and document the limitations. Any production model update must change only `HF_MODEL`, preserve a rollback value, and pass regression checks.

## Integrated three-role comparison
The three-role suite uses the deployed views' synthetic records, evidence selectors, role contexts and draft flags. Expected outcomes are in scripts/demo-evaluation-cases.mjs and are never sent to the model. Regenerate the fixed inputs with `node scripts/build-evaluation-fixtures.mjs` after retrieval changes. The opt-in evaluator accepts only a known fixture ID and allowlisted model. No browser request can change the model used by a public view.

To run the matched panel, use scripts/evaluate-models.mjs with suite set to "three-role", repeat set to true, the site URL, and the temporary evaluation key supplied on hidden stdin. Turn the evaluation flag off, remove its temporary key and redeploy after testing. The fixed time controls for prompt differences across requests. The public route also includes session, request validation and logging work that this benchmark does not time.
