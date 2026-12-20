# Repository workflow

- For requested code or content changes, fetch `origin` and create a new `codex/` branch from `origin/master`. Keep unrelated local changes and untracked files intact.
- Run `npm run build` and `node --test scripts/markdown-rendering.test.mjs` before committing. Add focused tests when appropriate.
- Commit only the files for the requested change, push the branch to `origin`, and open a pull request targeting `master`.
- Enable GitHub auto-merge for the pull request when available. Let required checks and branch protections run normally. Report the PR link and whether auto-merge is enabled or the PR has merged.
- Follow a different workflow when the user explicitly requests one. For research or design previews alone, do not change production files or open a pull request.
