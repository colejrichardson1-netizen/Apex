# Apex — team codebase

Private repository for the Apex Onboard app (Daniel's Workspace).

**Status:** Repository setup in progress. The existing source has **not yet been imported**; do not treat this repository as a runnable app until the full `Apex_Team_GitHub_Ready.zip` contents are committed to `main`.

## Collaboration

- Keep `main` as the shared integration branch.
- Make each change on a separate feature branch (e.g. `alex/overview-filters`) and push that branch.
- An automation will attempt to open a pull request for each pushed feature branch. CI checks TypeScript and lint.
- Conflicting edits require resolution; auto-PR does not silently resolve conflicts.
- Do not commit secrets or publish the Site from a feature branch.
- Deployment to the existing ChatGPT Site is a separate, reviewed action.

For full setup and security guidance see `docs/TEAM_COLLABORATION_SETUP.md` once the complete source is imported.
