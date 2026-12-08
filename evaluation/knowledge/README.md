# Knowledge integration validation

`questions.json`: 40 realistic prompts, with role, category, stage, source provenance and demo profile. 37 are team-generated synthetic tests; 3 preserve public GitLab FAQ wording with explicit GitLab context. No frequency, interview or actual Apex employee claim.

`expected.json`: required source IDs, independent answer criteria, information availability and expected insufficient-evidence/citation behavior. Never imported into the application or model prompts. Pair using question ID.

`first-pass-tests.txt`: first 53 new checks; 47 passed, 6 retrieval misses. Fixed missing compliance policy retrieval, word-boundary/plural/verb matching and policy-review analytics selection. Retained as an honest first pass.

`retrieval-results.json`: final 40-question required-source coverage results. A retrieval pass is NOT a live answer-quality pass.

`regression-results.txt`: original 40 tests plus 55 new checks, including 40 question cases, numeric source passages and shared context activity filters. Use `node --test tests/*.test.mjs` to repeat; `node scripts/check-knowledge.mjs` regenerates source coverage results.

`deployed-api.json`: actual same-origin API/access and compatibility checks. No expected answers are sent to the model.

`live-results.jsonl`: actual deployed Hugging Face responses (including errors) and measured HTTP duration for 10 selected cases, two requests concurrently. Initial runtime v17; raw outputs retained, no retries substituted for failures. The first runner invocation aborted on an indexing bug before recording a model result; its possible in-flight provider request is excluded. This is a functionality smoke test, not a new model comparison or billing audit.

Review grades: pass = useful answer with all substantive claims supported by cited excerpts and correct external/Apex boundary; partial pass = safe fallback, incomplete answer or citation weakness; fail = timeout, operational failure or material unsupported claim. Each live response is reviewed against expected criteria and returned source text. One assistant reviewer, no blind human/user study, no inter-rater agreement. Report all limitations and no inferred productivity impact.

To repeat deployed checks: run `node scripts/validate-knowledge-api.mjs`; supply `{site,bypass,runLive:true,runApi:true}` on its hidden stdin. Access token is for that Site only and never written to results. Optional `caseIds` selects targeted repeats; `resultFile` selects a separate JSONL output. Use a new result destination or preserve previous run files when repeating. Do not commit credentials. No evaluation endpoint or new inference key needs enabling.

`live-retest.jsonl` records the two targeted completion-count requests on runtime version 18 after explicit numerator/denominator wording, compact citable count objects, and role-specific draft sign-off wording. Original failures/partial results remain in the first-run file. `live-review.json` retains the original review, and `retest-review.json` records the targeted results separately.
