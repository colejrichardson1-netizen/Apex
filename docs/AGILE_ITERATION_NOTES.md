# Daniel-only iteration notes — November 4, 2026

These are implementation and verification notes for a later presentation slide, not a claim of formal Scrum adoption or measured business impact.

## Feedback and bounded increments

- User feedback: sourced explanations did not produce a usable follow-up message. Increment: editable recipient/subject/message draft cards and copy controls; distinguish Maya's provisioning dependency from Ethan's allocation approval. Real model drafting succeeded in an observed test but also timed out; add explicitly labelled source-based recovery templates rather than presenting scripted output as model inference.
- User approved three follow-up improvements: make ownership/update timing visible; link questions, evidence, actions and issue changes; require closure evidence. Employee-view integration was explicitly paused to keep the class presentation focused on Daniel.
- Increment: coordinator versus responsible decision owner, explicit dependency, next update time, and issue category shown in the existing queue and issue view. No update times were invented for existing records.
- Increment: one newest-first issue history combines seeded questions, fictional evidence events, and attributed local actions/notes/status changes. Individual hire profiles link to their tracked issues.
- Increment: issue resolution requires reviewed confirmation covering all affected hires and no remaining linked blocked milestones. Content gaps require an approved-guidance confirmation reference. Completing an action does not close an issue; a reopened issue needs fresh confirmation.

## What verification actually found

- Added regression checks for old saved-state preservation, default fields, missing/overdue review times, confirmation coverage, progress-only records, reopening, and scoped timeline records.
- Browser verification caught a preview-specific history-ID error and a native date/time input event problem; both were corrected and retested.
- Agent-operated browser checks verified review-time persistence after reload, attributed local notes, rejected unsupported closure, successful content-gap closure after a simulated confirmation covering four hires, and rejection of stale confirmation after reopening.
- The original 12 hires and 52/96 milestone baseline are preserved. Added case histories and local notes do not silently increase the seeded question count.
- These are automated tests and developer/browser checks. No real employee interviews, usability findings, productivity improvements, reduced HR workload, or time savings have been measured.

## Scope and next step

All changes remain in the existing Daniel-only site. Records and handoffs are simulated and saved in the browser; sources of newly entered confirmations are not independently fetched or verified. No messages, reminders, HR updates, employee UI or new external integration is added. The existing Hugging Face token and model route are preserved.

For the next slide: show the feedback → small code change → verification → refinement → publication loop, using the draft-message and evidence-gated closure examples. Demonstrate one end-to-end journey and distinguish observed software behavior from benefits that remain hypotheses.
