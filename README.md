<img src="src-tauri/icons/128x128.png" alt="Repo Radar icon" width="96" height="96">

# Repo Radar

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-000000?logo=rust&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

A desktop dashboard (Tauri 2 + Vue 3 + TypeScript) that shows, at a glance, the state of all your GitHub repositories: failing Actions, review requests, open PRs and issues.

The visual language is defined in [`DESIGN.md`](./DESIGN.md), which uses the [Google Labs DESIGN.md format](https://github.com/google-labs-code/design.md) (YAML tokens + markdown rationale). Validate it with `pnpm lint:design`.

## Features

- Overview: a "Needs attention" list (CI failing on default branches, reviews requested from you, failing checks or changes requested on your PRs, PRs idle for 7+ days), summary tiles, and a repo list with an aggregate health dot, open PRs, CI status, open issues and last push. You can filter, scope (All / Mine / Pinned / Failing), sort and pin repos.
- Pull requests: Review requested · Created by me · Assigned.
- Actions: Failing (latest run per workflow and branch) · In progress · Recent.
- Overview records observed CI failures, recoveries and newly requested reviews until you mark them as seen. A default-branch CI alert can focus the failed step in Quick Peek when the matching workflow run is available.
- Actions marks a successful retry when GitHub confirms the previous attempt of the same execution and commit failed.
- Issues: Assigned to me · Created by me · In my repositories.
- Command palette (`⌘K` / `Ctrl+K`) and keyboard navigation (`g p`, `g a`, `j`/`k`, `r`…).
- Background sync on a configurable interval, when the window regains focus, and when the connection comes back online. Native notifications fire when CI starts failing or a new review is requested.
- Dark/light themes that follow the OS, plus offline and rate-limit states.

## Requirements

- Node.js 20+ and [pnpm](https://pnpm.io/) 11
- Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS
- Linux only: a Secret Service provider (GNOME Keyring or KWallet) to store the token

## Getting started

```bash
pnpm install
cp .env.example .env        # optional: set VITE_GITHUB_CLIENT_ID
pnpm tauri dev
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_GITHUB_CLIENT_ID` | No | Client ID of your GitHub OAuth App for the Device Flow. Public by design (no secret involved); it can also be pasted on the sign-in screen. |

`.env` and `.env.*` are git-ignored except `.env.example`. Never put a token or any secret in a `VITE_*` variable: Vite bundles them into the app.

### Checks

```bash
pnpm typecheck        # vue-tsc
pnpm lint             # oxlint + anti-slop rules
pnpm test             # vitest
pnpm build            # typecheck + production web build
pnpm lint:design      # validate DESIGN.md
```

Production build:

```bash
pnpm tauri build
```

To regenerate the icons from your own artwork: `pnpm tauri icon src-tauri/app-icon.png`.

## Connecting GitHub

There are two options on the sign-in screen:

1. **OAuth Device Flow (recommended).** Create an OAuth App under *GitHub → Settings → Developer settings → OAuth Apps* (any homepage and callback URL will do), then enable **Device Flow**. Put its *Client ID* in `.env` (`VITE_GITHUB_CLIENT_ID`) or paste it on the sign-in screen. No client secret is needed. Requested scopes: `repo read:org`.
2. **Personal access token.** Use a classic token with `repo` + `read:org`, or a fine-grained token with read access to *Actions, Commit statuses, Issues, Metadata, Pull requests* on the repos you want to see.

The token is stored in the OS keychain (macOS Keychain, Windows Credential Manager, Secret Service) by the Rust side (`src-tauri/src/auth.rs`), never in `localStorage`. The device flow runs in Rust because `github.com/login/*` does not allow CORS.

## How data is fetched

| Data | API | Cost per sync |
|---|---|---|
| Repos (100 most recently pushed) with default-branch CI rollup, open PR/issue counts; 6 searches (PRs and issues) | 1 GraphQL query | a few points out of 5,000/h |
| Workflow runs | REST, one request per repo (pinned + N most recent, N configurable, default 15) | N requests out of 5,000/h |

With the defaults (5-minute interval, 15 repos) a sync costs roughly 200 REST requests per hour, well under the limit.

## Project structure

Dependencies flow one way: views → components → stores → services / platform → domain.

```
DESIGN.md                    design system (tokens + rationale)
PRODUCT.md                   product context (audience, principles, constraints)
AGENTS.md                    rules for AI coding agents (GEMINI.md points to it)
src/
  domain/                    pure TypeScript: types, state mapping, attention ranking, diffing, time
  services/github/           API client, GraphQL queries, API → domain mappers
  platform/tauri.ts          Tauri wrappers (opener, notifications, keychain commands)
  stores/                    Pinia: auth, settings (persisted), dashboard (sync + derived data)
  composables/               clock, polling, keyboard shortcuts, command palette
  components/ui/             presentational primitives (buttons, badges, counters, tabs, skeletons…)
  components/domain/         GitHub-specific (RepoRow, PullRequestRow, WorkflowRunRow, CommandPalette…)
  views/                     Overview, Pull requests, Actions, Issues, Settings, Auth
  styles/tokens.css          DESIGN.md tokens as CSS custom properties (dark/light)
  styles/base.css            reset and the only global utility classes
src-tauri/
  src/auth.rs                device flow + keychain commands
  capabilities/default.json  window, opener, notification and window-state permissions
  tauri.macos.conf.json      native traffic lights (Overlay title bar) on macOS
```

Components use CSS Modules (`<style module>`) and consume only the design tokens. See [`AGENTS.md`](./AGENTS.md) for the full conventions.

## Privacy

No telemetry. The app talks only to `api.github.com` (and GitHub avatars), enforced by the Tauri CSP. The one exception is the opt-in Eve agent: it reaches the Eve URL you configure through a loopback proxy on the Rust side.

## Roadmap ideas

- Tray icon showing aggregate health (gray / amber / red)
- Repo detail drawer (branches, latest releases, Dependabot alerts)
- Pagination beyond 100 repos and per-org include/exclude filters
- Re-run failed workflows from the app (needs `actions:write`)

## License

[MIT](./LICENSE)
