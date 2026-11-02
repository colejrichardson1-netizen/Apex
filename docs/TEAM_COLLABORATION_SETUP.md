# Apex — owner-maintained code snapshots

**Purpose:** This private GitHub repository is a reference and backup of the latest **synchronized** Apex Onboard source, so teammates can inspect shared interfaces and implementation details while building their own vertical slices. Each teammate can develop separately; they do **not** have to code in this repository.

**Important:** The latest commit in GitHub is not automatically the latest change made to the hosted ChatGPT Site. GitHub and Sites have separate source/version workflows. Snapshot freshness must be verified after each coding session.

## At the end of each Apex coding session
1. Finish and save the code changes in the environment where coding actually occurred.
2. Say **"Sync Apex to GitHub now; verify source, push the final changes, and report the commit."** in that coding session. If working with an agent that can access both the final source and GitHub, it can do this for you.
3. The agent should copy only actual changed application files, never secrets, onto a branch/commit, check for conflicts, run TypeScript and lint checks, and integrate verified changes into `main`.
4. Confirm a GitHub commit SHA and a passing Actions run, or explicitly record any failed/blocked sync.
5. Share the `main` commit link with teammates when they need a reference. A change is **not** synchronized merely because a ChatGPT session ended.

The session-end handoff is also in `AGENTS.md` for repository-aware coding agents.

## GitHub access for teammates
This repository currently belongs to a **personal GitHub account** (`colejrichardson1-netizen`) and is **private**. GitHub does not permit read-only individual collaborators on a private personal repository: collaborator invitations include write access. If code must be visible without edit permission, consider a **private organization-owned repository with Read roles** or sharing curated source snapshots through a restricted shared folder instead. Do not make Apex public without an explicit team decision.

## Existing automation
- The `Apex source checks` workflow runs TypeScript and ESLint checks on commits/PRs.
- The auto-pull-request workflow remains available if a coding agent pushes an owner-managed feature branch. Teammates do not need to use it.
- Pushes to this GitHub repository **do not deploy** the existing ChatGPT Site.
- Do not automatically merge failed checks or force-push unrelated changes.

## Secrets and demo boundaries
Preserve `.openai/hosting.json` for Site linkage, but do not commit `HF_TOKEN`, `HF_SECRET_KEY`, local `.env` credentials, or other sensitive configuration. Demo records currently use browser-local `localStorage`; source snapshots do not synchronize demo record edits.

## Viewing the latest reference
Open the `main` branch and its commit history. Check the last commit time and the session-end sync report before assuming it matches the newest Site edits.
