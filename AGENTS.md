# Apex coding-session handoff

This repository is an **owner-maintained reference snapshot** of the Apex Onboard app, not a mandatory shared editing workspace for every teammate.

## Session-end checklist for agents working on Apex
1. Identify the actual source of the edits at session start: this GitHub checkout, a local folder, or a separate ChatGPT Site/Work workspace. Do not assume changes in a Site have already reached GitHub.
2. When a coding session changes Apex source, commit/push the **complete final source changes** to this repository through authorized GitHub access. Use a review branch/PR when useful; the owner can integrate after checks.
3. Run or inspect the repo's TypeScript/ESLint checks; record the result. Do not mark a session as synced on CI failure without explicitly noting it.
4. Verify the new code is on `main` (or state that a PR is awaiting merge). Report the GitHub commit SHA and a short summary of changed files. Update the "last synchronized" note to reflect only a verified commit.
5. Never commit credentials, `.env` files, tokens, database secrets, or a downloaded source archive.
6. **Do not deploy** the existing Site unless expressly instructed. GitHub commits do not deploy the Site.

### If the source is inaccessible
The assistant cannot detect the end of every ChatGPT conversation or silently read unsaved edits in other Site/workspace sessions. If the current session cannot access the exact updated source or cannot push, **tell the owner that GitHub was NOT synchronized** and what source/export or connection is required. Do not fabricate a sync or assume that a scheduled task can pull the latest private Site files.

### Team reference use
Other teammates build vertical slices separately. They should compare against the latest verified `main` snapshot and should not edit this repo unless invited for a specific task.
