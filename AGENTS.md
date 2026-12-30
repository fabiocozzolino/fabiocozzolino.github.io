# Repository workflow

This is the default workflow for all sessions in this project, including changes to this file. For every requested code, content, configuration or documentation change, complete these steps in order:

1. Inspect the working tree, fetch `origin`, and create a new `codex/` branch from the latest `origin/master`. Preserve unrelated local changes and untracked files.
2. Make the requested changes on the new branch.
3. Run `npm run build` and `node --test scripts/markdown-rendering.test.mjs`. Add focused tests when appropriate and resolve failures related to the change.
4. Commit the requested files locally. Leave unrelated files out of the commit.
5. Push the branch to `origin`.
6. Open a pull request targeting `master`.
7. Enable GitHub auto-merge when available. Let required checks and branch protections run normally.
8. Report the PR link and whether auto-merge is enabled or the PR has merged.

Use this workflow automatically in each session. Follow a different workflow when the user explicitly requests one. Research and design previews alone do not require a production change or a pull request.
