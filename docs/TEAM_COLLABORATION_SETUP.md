# Apex team collaboration

**Status:** The existing Apex application source is fully imported into this private repository. The live ChatGPT Site is a separate deployment; pushing GitHub commits does not publish the app.

## How everyone works together
1. Each teammate uses their own GitHub account and receives access to this repository.
2. Start from the latest `main` and create a separate feature branch, such as `alex/filter-controls`.
3. Work on that branch and push commits. The GitHub Actions workflow opens a pull request automatically after there is at least one new commit.
4. The `checks` workflow installs dependencies, runs TypeScript validation and ESLint. Wait for a green result.
5. Have another teammate review the changes, resolve any conflicts, and merge the PR. Pull-request creation is automatic; approvals and merges are intentionally not unattended.
6. Sync the latest `main` before starting the next feature.

## Important protection limitation
GitHub reports that this account is on GitHub Free. **Branch rules requiring PRs and checks are not enforced for this private repository on its current plan.** Keep the repository private. To guarantee that teammates cannot bypass the PR workflow by pushing directly to `main`, upgrade to a supported paid GitHub plan and configure an enforced rule requiring pull requests, one approving review, the passing `checks` job, and blocking force pushes/deletions. Until then, everyone must voluntarily follow the branch-first workflow.

## Access and deployment
- Repository owner: `colejrichardson1-netizen`.
- Invite teammates individually through GitHub repository Settings → Collaborators. Do not share account credentials or personal access tokens.
- Designate one teammate as deployment owner; do not automatically deploy GitHub branches to the existing Site.
- Preserve `.openai/hosting.json` for the existing Site connection.
- Keep Hugging Face credentials, encryption keys, owner email settings, and `.env` secrets outside source control.
- Demo records are stored in each user's browser localStorage. Shared GitHub source does not make demo records shared.
- Verify the live Hugging Face configuration and class acceptance tests separately from code lint/type checks.

## Check runs
See the repository's **Actions** tab to review the `Apex source checks` workflow. A successful run validates TypeScript and ESLint, not the deployed app or all runtime behavior.
