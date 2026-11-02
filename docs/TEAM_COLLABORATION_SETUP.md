# Apex team collaboration

****Current installation status:** The complete Apex source has been imported into this private repository. Use `main` as the existing application's shared starting point.nd contains workflow configuration, but the complete Apex application source has not been imported. First import all files from `Apex_Team_GitHub_Ready.zip` at the repository root, preserving hidden directories, before treating it as runnable.

## Daily development
1. Start from the latest `main`; each teammate creates their own feature branch.
2. Make code changes and push the feature branch.
3. GitHub Actions attempts to create a pull request automatically. Changes on that branch update the same PR.
4. TypeScript and lint checks run in CI. GitHub will not merge incompatible text changes automatically.
5. After review and passing checks, an authorized teammate merges the PR and synchronizes the newest `main`.

## GitHub owner setup
- In Settings > Actions > General, allow Actions to create pull requests. The workflow uses only the repository token.
- GitHub Free does **not enforce** private repository branch protection rules on this account. Upgrade to a supported paid plan before claiming `main` is protected; then require pull requests, one approval, the `checks` status, and block force pushes/deletions.n`, require pull requests and successful `checks` CI, and block force pushes and deletions. Confirm that these rules are **active and enforced** on the private repository; plan limits may apply.
- Keep unattended automatic merging off initially. Optional GitHub auto-merge can execute once approvals and checks pass, but a reviewer must still approve and conflicts still need resolution.
- Invite teammates individually as collaborators. Do not share one GitHub password or token.
- Designate a single deployment owner. GitHub changes do not automatically change the hosted Apex Site.

## App-specific safeguards
- Preserve `.openai/hosting.json`, which connects source to the existing Site.
- Never commit actual `HF_TOKEN`, `HF_SECRET_KEY`, `SITE_OWNER_EMAIL`, private keys, or local `.env` files.
- Demo records live in per-browser localStorage; repository sharing alone does not synchronize them.
- Keep the seeded demonstration date fixed until the team intentionally decides to change it.
- Verify model configuration, acceptance tests, and the existing Site deployment path before publishing.
