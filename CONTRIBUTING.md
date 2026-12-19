# Contributing to Repo Radar

Thanks for your interest in contributing to Repo Radar. Before opening a pull request, read [`PRODUCT.md`](./PRODUCT.md) for product scope, [`DESIGN.md`](./DESIGN.md) for visual tokens, and [`AGENTS.md`](./AGENTS.md) for architecture and code conventions.

## Local setup

### Prerequisites

- Node.js 22+ and [pnpm](https://pnpm.io/) 11 (`pnpm@11.2.2`)
- Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS
- On Linux, a Secret Service provider (GNOME Keyring or KWallet) for OS keychain storage

### Install and run

```bash
pnpm install
cp .env.example .env        # optional: set VITE_GITHUB_CLIENT_ID
pnpm tauri dev
```

## Workflow & pull requests

1. **Fork and branch from `main`** using a descriptive branch name (e.g. `feat/filter-by-org`, `fix/keychain-linux`, `docs/update-readme`).
2. **Keep PRs focused.** One logical change per pull request makes review faster and keeps history clean.
3. **Use Conventional Commits for your PR title.** Pull requests are merged with **Squash and merge**, so the PR title becomes the commit message on `main` and feeds the automated changelog:
   - `feat:` — new user-facing capability
   - `fix:` — bug fix
   - `perf:` / `refactor:` — performance or structural improvement
   - `docs:` — documentation or `DESIGN.md` changes
   - `test:` / `ci:` / `build:` / `chore:` / `style:` / `revert:` — tooling, tests, or maintenance
   - Optional scope: `fix(auth): handle expired token`
   - Breaking change: `feat!:` or `BREAKING CHANGE:` in the PR body
4. **Fill out the PR template** and link any related issues (`Closes #123`).
5. **Run all checks locally** before marking the PR ready for review:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

If you changed `src-tauri/`:

```bash
cd src-tauri
cargo clippy --all-targets -- -D warnings
cargo test
```

If you changed `DESIGN.md` or `src/styles/tokens.css`, keep both in sync and run:

```bash
pnpm lint:design
```

## Review & merge policy

- Direct pushes to `main` are blocked. All changes go through pull requests.
- Every pull request requires:
  - Passing CI checks (`Frontend checks`, `Rust checks`, `Validate PR title`) on an up-to-date branch
  - At least 1 approving review from a [CODEOWNER](./.github/CODEOWNERS)
  - All review conversations resolved
- Stale approvals are dismissed automatically when new commits are pushed.
- Pull requests are merged exclusively via **Squash and merge**, and head branches are deleted automatically after merge.

## Hard constraints

- **No telemetry or third-party network calls.** The CSP only permits `api.github.com`, GitHub avatars, and the local Eve loopback proxy (`http://127.0.0.1:*`).
- **Secrets stay in the OS keychain.** Never store tokens in `localStorage`, files, or `VITE_*` environment variables.
- **No new dependencies without prior discussion.** Open an issue first before adding npm or Cargo dependencies.
- **Never disable lint rules** to pass CI. Fix the underlying issue instead.

## Reporting security issues

Do not open public issues for security vulnerabilities. Follow [`SECURITY.md`](./SECURITY.md).
