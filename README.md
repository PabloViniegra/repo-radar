<div align="center">
  <img src="src-tauri/icons/128x128.png" alt="Repo Radar icon" width="96" height="96">

  <h1>Repo Radar</h1>

  <p><strong>A single-user desktop dashboard for all your GitHub repositories.</strong><br>
  Failing Actions, review requests, open pull requests and issues in one local window.</p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Tauri 2">
    <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue 3.5">
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8">
    <img src="https://img.shields.io/badge/TanStack_Query-5-FF4154?style=flat-square&logo=reactquery&logoColor=white" alt="TanStack Query 5">
    <img src="https://img.shields.io/badge/Rust-2021-181717?style=flat-square&logo=rust&logoColor=white" alt="Rust">
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-2563EB?style=flat-square" alt="License: MIT"></a>
  </p>

  <p>
    <a href="#what-it-shows">What it shows</a> ·
    <a href="#keyboard-shortcuts">Shortcuts</a> ·
    <a href="#getting-started">Getting started</a> ·
    <a href="#connecting-github">Connecting GitHub</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#privacy">Privacy</a>
  </p>
</div>

---

Repo Radar is for one developer working across personal and organization repositories who wants to know, in a few seconds, whether anything is failing and whether anyone is waiting on them. Clicking any item opens it on `github.com` in your default browser; the app does not try to replace GitHub.

[`DESIGN.md`](./DESIGN.md) defines the visual system in the [Google Labs DESIGN.md format](https://github.com/google-labs-code/design.md) (YAML design tokens and rationale). Validate it with `pnpm lint:design`.

## What it shows

| Surface | What is inside |
|---|---|
| **Overview** | A ranked Needs attention queue (failing CI on default branches, review requests, failing checks or changes requested on your PRs, PRs idle for 7+ days) where any item can be snoozed until it changes, totals for your PRs and assigned issues, a Since last visit log of observed CI failures, recoveries and new review requests, and a filterable repository list (All / Mine / Pinned / Failing) with aggregate health dots, language icons, PR and issue counts, and last push. |
| **Pull requests** | Separate tabs for *Review requested*, *Created by me*, and *Assigned*, with a toggle to hide bot PRs and one-click auto-merge on bot PRs that branch protection still blocks (the repository must allow auto-merge). |
| **Actions** | *Failing* (latest run per workflow and branch), *In progress*, and *Recent*. Marks runs that passed on retry when GitHub confirms the previous attempt on the same commit failed, and lets you re-run failed jobs or full runs from the app. |
| **Issues** | *Assigned to me*, *Created by me*, and *In my repositories*. |
| **Quick Peek** | A slide-over drawer (`Space`) for PRs (mergeability, branch pair, diff stats, checks, changed files, comments, and one-click `gh pr checkout` copy) and workflow runs (jobs, steps, check-run annotations, direct focus on the failed step from an Overview CI alert, and rerun controls). |
| **Eve agent** *(opt-in)* | A keyboard-summoned drawer (`⌘J` / `Ctrl+J`) that talks to a user-configured Eve endpoint through a local Rust loopback proxy, with quick prompts about the active PR or workflow run. |

Background sync polls on a configurable interval (`1`, `5`, `10`, or `30` minutes; default `5`), refreshes when the window regains focus or the network comes back, and sends native OS notifications when CI starts failing or a new review is requested. The app handles rate-limit and offline states and follows your OS dark or light theme unless you override it.

## Keyboard shortcuts

You can reach every view and primary action from the keyboard. Single-key shortcuts can be turned off in Settings.

| Context | Keys | Action |
|---|---|---|
| **Global** | `⌘K` / `Ctrl+K` | Open command palette |
| | `⌘J` / `Ctrl+J` | Open Eve agent drawer |
| | `r` | Sync now |
| | `?` | Show shortcut reference |
| **Lists** | `j` / `k` | Move down / up |
| | `Space` | Open Quick Peek drawer |
| | `o` or `Enter` | Open selected item on GitHub |
| | `/` | Filter current page (`Esc` clears) |
| | `f` | Cycle repository scope on Overview |
| **Navigation** | `g o` · `g p` · `g a` · `g i` · `g s` | Jump to Overview · Pull requests · Actions · Issues · Settings |

## Getting started

### Requirements

- Node.js 20+ and [pnpm](https://pnpm.io/) 11 (`packageManager` is pinned to `pnpm@11.2.2`)
- Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS
- On Linux, a Secret Service provider (GNOME Keyring or KWallet) for OS keychain storage

### Run locally

```bash
pnpm install
cp .env.example .env        # optional: set VITE_GITHUB_CLIENT_ID
pnpm tauri dev
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_GITHUB_CLIENT_ID` | No | Client ID of your GitHub OAuth App for the Device Flow. Public by design (no secret involved); you can also paste it on the sign-in screen. |

`.env` and `.env.*` are git-ignored except `.env.example`. Never put a token or secret in a `VITE_*` variable, because Vite bundles them into the frontend build.

### Checks & builds

```bash
pnpm typecheck              # vue-tsc --noEmit
pnpm lint                   # oxlint + vendored anti-slop rules
pnpm test                   # vitest run
pnpm build                  # typecheck + production web build
pnpm lint:design            # validate DESIGN.md tokens and structure
pnpm tauri build            # desktop production bundle
```

To regenerate app icons from your own artwork:

```bash
pnpm tauri icon src-tauri/app-icon.png
```

## Connecting GitHub

The sign-in screen has two ways to connect:

1. **OAuth Device Flow (recommended).** Create an OAuth App under *GitHub → Settings → Developer settings → OAuth Apps* (any homepage and callback URL will do), enable Device Flow, and pass its Client ID via `.env` (`VITE_GITHUB_CLIENT_ID`) or the sign-in form. No client secret is needed. Requested scopes: `repo read:org`.
2. **Personal access token.** Use a classic token with `repo` and `read:org`, or a fine-grained token with read access to *Actions*, *Commit statuses*, *Issues*, *Metadata*, and *Pull requests* (plus write access to *Actions* to re-run workflows, and to *Contents* and *Pull requests* to enable auto-merge, from the app).

The Rust backend ([`src-tauri/src/auth.rs`](./src-tauri/src/auth.rs)) stores the token in the OS keychain (macOS Keychain, Windows Credential Manager, or Linux Secret Service), never in `localStorage`. The Device Flow also runs in Rust because `github.com/login/*` does not send CORS headers.

## How data is fetched

TanStack Query (`src/queries/`) handles all remote fetching, caching, and polling.

| Data | API | Cost |
|---|---|---|
| Up to 100 most recently pushed repos (default-branch CI rollup, open PR/issue counts) + 6 PR/issue searches | GraphQL (`REPO_IDS_QUERY`, batched `REPOS_QUERY` of 25, `SEARCH_QUERY`) | Low GraphQL point cost out of 5,000/h |
| Workflow runs for pinned + N most recently pushed repos (default `15`; presets `5` / `15` / `25` / `40`) | REST (`GET /repos/{owner}/{repo}/actions/runs?per_page=15`) | N REST requests per sync out of 5,000/h |
| Quick Peek details & workflow reruns | GraphQL (`PR_DETAIL_QUERY`) / REST (jobs, check-run annotations, `POST .../rerun`) | On demand only |

With the defaults (5-minute poll interval, 15 repos), Actions polling uses 180 REST requests per hour, well under GitHub's 5,000/h limit.

## Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/stack-diagram-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="./docs/stack-diagram.png">
  <img alt="Repo Radar architecture and stack diagram" src="./docs/stack-diagram.png">
</picture>

Dependencies flow in one direction:

```mermaid
flowchart LR
  views["views"] --> components["components"]
  components --> queries["queries (TanStack Query)"]
  queries --> stores["stores (Pinia)"]
  stores --> services["services / platform"]
  services --> domain["domain (pure TS)"]
```

```text
DESIGN.md                     design system (tokens + rationale)
PRODUCT.md                    product scope, principles and constraints
AGENTS.md                     engineering rules for AI coding agents
src/
  domain/                     pure TypeScript: types, state mapping, attention ranking, diffing, shortcuts
  services/github/            HTTP client, GraphQL queries, REST endpoints and API -> domain mappers
  services/eve/               Eve agent client
  platform/tauri.ts           wrappers around Tauri commands, opener and native notifications
  queries/                    TanStack Query client, key factory, composables and useDashboard()
  stores/                     Pinia setup stores (client state only: auth, settings, peek, agent, changes)
  animations/                 GSAP engine, motion tokens, v-flash / v-press directives, useAnimation, useSpin
  composables/                keyboard shortcuts, command palette, live clock, sync status
  components/ui/              presentational primitives (buttons, badges, dials, tabs, skeletons)
  components/domain/          GitHub & Eve components (rows, Quick Peek, CommandPalette, AgentDrawer)
  views/                      Overview, Pull requests, Actions, Issues, Settings, Auth
  styles/                     tokens.css (mirrors DESIGN.md) and base.css
src-tauri/
  src/auth.rs                 OAuth Device Flow + OS keychain storage (GitHub & Eve tokens)
  src/eve_proxy.rs            local 127.0.0.1 loopback proxy for streaming Eve requests
  capabilities/default.json   window, opener, notification and window-state permissions
  tauri.macos.conf.json       native traffic lights (Overlay title bar) on macOS
```

Component styles use CSS Modules (`<style module>`) with design tokens only. Animations run through GSAP in `src/animations/` and respect `prefers-reduced-motion`. See [`AGENTS.md`](./AGENTS.md) for the full conventions.

## Privacy

Repo Radar collects no telemetry, analytics, or crash reports. The CSP in [`src-tauri/tauri.conf.json`](./src-tauri/tauri.conf.json) limits the WebView to `https://api.github.com`, `https://avatars.githubusercontent.com`, and `http://127.0.0.1:*`.

Both the GitHub token and the optional Eve token live only in the OS keychain, never in `localStorage` or `.env`. When Eve is enabled, its traffic goes only to the URL you configure through the Rust loopback proxy (`src-tauri/src/eve_proxy.rs`), which restricts origins to the local WebView and forwards only `/eve/*` paths.

## Planned

Items not yet implemented:

- System tray icon showing aggregate health (gray, amber, or red)
- Repository detail drawer (branches, latest releases, Dependabot alerts)
- Pagination beyond 100 repositories and per-organization include/exclude filters

## License

[MIT](./LICENSE)
