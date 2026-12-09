# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Desktop app built with Tauri 2: the UI is a web view (Vue 3) inside a native window with a custom title bar on Windows/Linux and native traffic lights on macOS.

## Users

A single developer (the author), for personal use. They own and contribute to many GitHub repositories across their account and organizations, and open the app for a few seconds at a time to answer one question: is anything on fire, and is anyone waiting on me? The repository is public, but the product is not designed for third-party audiences.

## Product Purpose

Repo Radar shows the state of all the user's GitHub repositories in one desktop window: open pull requests, review requests, failing GitHub Actions runs and open issues. Success means the most urgent item is visible within a glance, without opening github.com or switching between repositories.

## Positioning

A local dashboard for one person's repositories across their account and organizations. Team dashboards and notification inboxes list events; Repo Radar rolls up health per repository and ranks what needs attention.

## Operating Context

- Opened briefly and repeatedly during the workday, often alongside an editor and a terminal.
- Background sync on an interval, on window focus and when the connection returns; native notifications when CI starts failing or a review is requested; a tray icon shows the pending count and the most urgent item.
- Keyboard-first: command palette (`⌘K` / `Ctrl+K`) and single-key shortcuts.
- Clicking any item opens it on github.com in the default browser; the app itself does not replace GitHub.

## Capabilities and Constraints

- Views: Overview (Needs attention, summary tiles, repository list), Pull requests, Actions (with CI trends), Issues, Health (security alerts, repository requirements, inactive repos), Activity (today or the last 7 days), Settings, sign-in.
- Authentication: GitHub OAuth Device Flow (public client ID, no secret) or a personal access token. The token lives in the OS keychain through the Rust side, never in `localStorage`.
- Data: GitHub GraphQL for repositories and searches, REST for workflow runs, with a configurable per-sync request budget.
- No telemetry: no data leaves the machine except requests to GitHub and, when enabled, to the user-configured Eve agent.
- Writes to GitHub: re-running workflow runs and enabling auto-merge on bot PRs (GitHub enforces branch protection and required checks). Direct merging is out of scope.

## Brand Commitments

- Name: Repo Radar.
- Must not use the GitHub logo as the app icon or imply an official GitHub product.
- Voice: terse, factual, uses GitHub's own nouns; never cheers or apologises.

## Evidence on Hand

- App icon: `app-icon.png` and generated icons in `src-tauri/icons/`.
- No screenshots, testimonials or usage data exist; do not fabricate them.

## Product Principles

1. Glanceable first: the most urgent item is visible without scrolling or hovering.
2. Honest freshness: the last sync time is always visible; stale data is never presented as live.
3. Private: no telemetry, credentials only in the OS keychain.
4. Keyboard-native: every destination and action is reachable from the keyboard.

## Accessibility & Inclusion

State is never conveyed by color alone (icon + color + text), WCAG AA contrast in both themes, visible focus on every interactive element, and `prefers-reduced-motion` respected.
