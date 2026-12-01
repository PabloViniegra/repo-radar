---
version: alpha
name: Repo Radar
description: >-
  Desktop dashboard (Tauri 2 + Vue 3) to see at a glance the state of all my
  GitHub repositories — open PRs, review requests, failing Actions and open
  issues. Vercel/Geist surfaces and typography, GitHub/Primer state semantics.
colors:
  dark:
    primary: "#EDEDED"
    on-primary: "#0A0A0A"
    background: "#0A0A0A"
    surface: "#111111"
    surface-subtle: "#171717"
    surface-muted: "#1F1F1F"
    border: "#262626"
    border-strong: "#3A3A3A"
    text: "#EDEDED"
    text-muted: "#A1A1A1"
    text-subtle: "#8A8A8A"
    focus: "#3B82F6"
    tooltip: "#EDEDED"
    on-tooltip: "#0A0A0A"
    state-open: "#3FB950"
    state-open-container: "#3FB9501F"
    state-merged: "#A371F7"
    state-merged-container: "#A371F71F"
    state-closed: "#F85149"
    state-closed-container: "#F851491F"
    state-pending: "#D29922"
    state-pending-container: "#D299221F"
    state-draft: "#8B949E"
    state-draft-container: "#8B949E1F"
    state-info: "#58A6FF"
    state-info-container: "#58A6FF1F"
  light:
    primary: "#171717"
    on-primary: "#FFFFFF"
    background: "#FAFAFA"
    surface: "#FFFFFF"
    surface-subtle: "#F5F5F5"
    surface-muted: "#EDEDED"
    border: "#E5E5E5"
    border-strong: "#D4D4D4"
    text: "#171717"
    text-muted: "#666666"
    text-subtle: "#6F6F6F"
    focus: "#2563EB"
    tooltip: "#171717"
    on-tooltip: "#FFFFFF"
    state-open: "#156C2E"
    state-open-container: "#156C2E1A"
    state-merged: "#7040C6"
    state-merged-container: "#7040C61A"
    state-closed: "#B61E2A"
    state-closed-container: "#B61E2A1A"
    state-pending: "#825600"
    state-pending-container: "#8256001A"
    state-draft: "#59626D"
    state-draft-container: "#59626D1A"
    state-info: "#075BBC"
    state-info-container: "#075BBC1A"
typography:
  display:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.04em
    fontFeature: '"tnum" 1'
  headline-lg:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.03em
  headline-md:
    fontFamily: Geist
    fontSize: 18px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.02em
  title:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.01em
  body:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-medium:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  body-sm:
    fontFamily: Geist
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  caption:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-caps:
    fontFamily: Geist
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.06em
  mono:
    fontFamily: Geist Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    fontFeature: '"tnum" 1'
  mono-sm:
    fontFamily: Geist Mono
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
rounded:
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  "10": 40px
  "12": 48px
  titlebar: 44px
  sidebar: 240px
  sidebar-collapsed: 56px
  row: 44px
  workflow-row: 56px
  content-max: 1200px
motion:
  fast:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  base:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  slow:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  pulse:
    duration: 1200ms
    delay: 0ms
    timingFunction: ease-in-out
  tooltip:
    duration: 120ms
    delay: 400ms
    timingFunction: ease-out
  flash:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  ping:
    duration: 900ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  spin:
    duration: 900ms
    delay: 0ms
    timingFunction: linear
  shimmer:
    duration: 1400ms
    delay: 0ms
    timingFunction: linear
components:
  titlebar:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text-muted}"
    height: "{spacing.titlebar}"
  sidebar:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text-muted}"
    width: "{spacing.sidebar}"
  nav-item:
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 8px
  nav-item-active:
    backgroundColor: "{colors.dark.surface-muted}"
    textColor: "{colors.dark.text}"
  button-primary:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  button-secondary-hover:
    backgroundColor: "{colors.dark.surface-subtle}"
  button-ghost:
    textColor: "{colors.dark.text-muted}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 8px
  button-ghost-hover:
    backgroundColor: "{colors.dark.surface-subtle}"
    textColor: "{colors.dark.text}"
  input:
    backgroundColor: "{colors.dark.surface-subtle}"
    textColor: "{colors.dark.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 8px
  card:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.lg}"
    padding: 16px
  attention-count:
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.body-sm}"
  list-row:
    textColor: "{colors.dark.text}"
    typography: "{typography.body}"
    height: "{spacing.row}"
    padding: 12px
  list-row-hover:
    backgroundColor: "{colors.dark.surface-subtle}"
  list-row-selected:
    backgroundColor: "{colors.dark.surface-muted}"
  counter:
    backgroundColor: "{colors.dark.surface-muted}"
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 18px
    padding: 6px
  status-badge-open:
    backgroundColor: "{colors.dark.state-open-container}"
    textColor: "{colors.dark.state-open}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 8px
  status-badge-merged:
    backgroundColor: "{colors.dark.state-merged-container}"
    textColor: "{colors.dark.state-merged}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 8px
  status-badge-closed:
    backgroundColor: "{colors.dark.state-closed-container}"
    textColor: "{colors.dark.state-closed}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 8px
  status-badge-pending:
    backgroundColor: "{colors.dark.state-pending-container}"
    textColor: "{colors.dark.state-pending}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 8px
  status-badge-draft:
    backgroundColor: "{colors.dark.state-draft-container}"
    textColor: "{colors.dark.state-draft}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: 22px
    padding: 8px
  status-dot:
    size: 8px
    rounded: "{rounded.full}"
  kbd:
    backgroundColor: "{colors.dark.surface-subtle}"
    textColor: "{colors.dark.text-muted}"
    typography: "{typography.mono-sm}"
    rounded: "{rounded.sm}"
    padding: 4px
  tooltip:
    backgroundColor: "{colors.dark.tooltip}"
    textColor: "{colors.dark.on-tooltip}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 6px
  command-palette:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.xl}"
    width: 640px
  avatar:
    size: 20px
    rounded: "{rounded.full}"
---

# Repo Radar

## Overview

Repo Radar is a developer's control tower for GitHub. People open it for about five seconds to answer one question: *is anything on fire, and is anyone waiting on me?* Everything in the system serves that glance.

The visual language combines two references, and each one has its own job:

- **Vercel / Geist handles the chrome.** Near-black and near-white surfaces, thin 1px borders, confident type with tight tracking, a lot of empty space, and almost no shadows. The interface should feel silent.
- **GitHub / Primer handles meaning.** Green, purple, red, amber and gray state language, Octicons, pill counters, label chips and dense one-line rows. Developers already know this vocabulary, so the dashboard costs them nothing to learn.

**Golden rule:** color exists only to communicate state. If something is colored, it means something (CI failed, PR merged, review requested). Everything else is grayscale.

Principles:

1. **Glanceable first.** The most urgent item (red CI on a default branch, a review requested from me) is visible without scrolling or hovering.
2. **Density with calm.** GitHub-level information density with Vercel-level visual quiet. Hierarchy comes from type weight and gray tones, not from boxes and color.
3. **State is never color-only.** Every state is shown as icon + color + text (visible or `aria-label`).
4. **Keyboard-native.** Everything is reachable through `⌘K` / `Ctrl+K` and single-key shortcuts.
5. **Honest freshness.** The last sync time is always visible. Stale data is never presented as live.

Dark is the default theme because this is a desktop developer tool. Light is a first-class equal. The theme follows the OS (`prefers-color-scheme`) unless the user overrides it manually.

## Colors

Tokens are grouped as `colors.dark.*` and `colors.light.*` with identical keys. Components reference the `dark` group in the front matter; at runtime both groups are exposed as the same CSS custom properties under `:root[data-theme="dark"]` and `:root[data-theme="light"]`, so components never know which theme is active.

**Neutrals (Vercel).** `background` is the window, `surface` is cards and panels, `surface-subtle` is hover and inputs, `surface-muted` is selected and pressed. `border` is the default 1px line; `border-strong` is for hover and focus bases. Text uses three levels: `text` (primary), `text-muted` (metadata) and `text-subtle` (timestamps, placeholders). `primary` is the Vercel-style inverted button: white in dark mode, black in light mode. It is the only "accent", and there is one per view at most.

**States (GitHub).** Each state has a foreground color (icon and text) and a `-container` (about 12% alpha fill for badges and highlights).

| State | Used for |
|---|---|
| `state-open` | PR open, issue open, CI success, review approved |
| `state-merged` | PR merged, issue closed as completed |
| `state-closed` | PR closed unmerged, CI failure / timed out, changes requested |
| `state-pending` | CI queued or in progress, review requested from me |
| `state-draft` | Draft PR, cancelled/skipped run, issue closed as not planned, archived repo |
| `state-info` | Neutral notices, sync info |

Canonical mapping (state → Octicon):

| Entity | State | Token | Octicon |
|---|---|---|---|
| Pull request | open / draft / merged / closed | open / draft / merged / closed | `git-pull-request` / `git-pull-request-draft` / `git-merge` / `git-pull-request-closed` |
| Issue | open / completed / not planned | open / merged / draft | `issue-opened` / `issue-closed` / `skip` |
| CI rollup | success / failure, error / pending, expected | open / closed / pending | `check-circle-fill` / `x-circle-fill` / `dot-fill` |
| Workflow run | cancelled / skipped | draft | `stop` / `skip` |
| Review | requested / approved / changes requested | pending / open / closed | `eye` / `check` / `file-diff` |

**Repo health** is one aggregate dot per repository, resolved in priority order: failing CI on the default branch → `state-closed`; a review requested from me in that repo → `state-pending`; CI running → `state-pending` (pulsing); archived or no push in 90 days → `state-draft`; otherwise `state-open`.

**Labels** keep their GitHub hex but are rendered in Primer style: a fill of the color at about 18%, a border at about 30%, and text adjusted until it reaches 4.5:1 against the surface. Never fill a label with the raw color.

The only non-semantic color is `focus`, used exclusively for keyboard focus rings.

### Accessibility

- Body text ≥ 4.5:1 and icons or large text ≥ 3:1 against `surface` in both themes. `text-subtle` was darkened in light mode (`#6F6F6F`) for this reason.
- Every status carries an accessible name (`aria-label="CI failing"`).
- Focus: a 2px `focus` outline with a 2px offset on every interactive element. Outlines are never removed without a replacement.

## Typography

**Geist** for UI and **Geist Mono** for anything a developer might copy or compare: SHAs, branch names, durations, counts in tables. Both are SIL OFL and are bundled locally, because a desktop app never loads fonts from the network.

Fallbacks: `Geist, -apple-system, "Segoe UI", system-ui, sans-serif` and `"Geist Mono", ui-monospace, "SF Mono", Menlo, monospace`.

- `display` — overview totals ("3 failing"). Tabular numerals.
- `headline-lg` — page titles. `headline-md` — section titles.
- `title` — card titles and repo names in rows.
- `body` / `body-medium` — default text / emphasised text and buttons.
- `body-sm` — row metadata. `caption` — badges, counters, timestamps.
- `label-caps` — uppercase tile labels (the only uppercase text).
- `mono` / `mono-sm` — SHAs, branches, durations / keyboard hints.

Rules: at most three weights on screen (400, 500, 600), never 700. Repo names render as `owner/` in `text-muted` followed by `name` in `text`. Times are relative ("3m ago"), with the absolute timestamp in a tooltip.

## Layout

A 4px grid (`spacing.1`–`spacing.12`). The window is a fixed shell:

```
┌──────────────────────────────────────────────────────────────────────┐
│ ●●●  Repo Radar     [ ⌘K  Search repos, PRs, runs… ]    ⟳ 2m ago  ◐ │ titlebar 44px
├────────────┬─────────────────────────────────────────────────────────┤
│ Overview   │  Needs attention                                        │
│ Pull reqs 7│  ✕ acme/api      CI failing on main · 12m                │
│ Reviews  2 │  ◉ acme/web #142 Review requested · 1h                   │
│ Actions  3 │                                                         │
│ Issues  14 │  1 failing CI · 2 reviews · 7 your PRs · 14 issues      │
│ ────────── │                                                         │
│ Pinned     │  Repositories                     [Filter…] [Sort ▾]    │
│ ● web      │  ● acme/web    TS   ⇄ 2  ✕  ◎ 4   main · 3h             │
│ ● api      │  …                                                      │
│ Settings   │                                                         │
└────────────┴─────────────────────────────────────────────────────────┘
  sidebar 240px (56px collapsed)          content padding 24px, max 1200px
```

- **Titlebar:** custom (`decorations: false`), 44px. Empty areas carry `data-tauri-drag-region`. Window controls are 46×44 ghost buttons on the right (Windows/Linux); a hovered close button uses `state-closed`.
- **Sidebar:** sits on `background`, separated only by a 1px `border` on its right edge. Nav items are 32px tall with counters aligned right.
- **Content:** `spacing.6` padding, `spacing.8` between sections, `content-max` width.
- **Rows** are 44px (`spacing.row`). Workflow runs use 56px (`spacing.workflow-row`). In narrow content areas, attention rows put the reason on its own line.
- **Window:** minimum 960×600, default 1280×800. Below 1100px the sidebar collapses to icons.

## Elevation & Depth

Depth comes from **borders and tone, not shadows** (Vercel). The layers, from lowest to highest, are `background` → `surface` → `surface-subtle` → `surface-muted`. Cards and rows never cast a shadow.

Shadows are reserved for floating layers only:

- Popovers / menus: `0 4px 12px rgb(0 0 0 / .12)` plus a 1px `border` ring.
- Command palette / modals: `0 16px 48px rgb(0 0 0 / .24)` plus a 1px `border-strong` ring, over a `rgb(0 0 0 / .5)` backdrop blurred by 4px.

## Shapes

- `sm` 4px — badges, kbd, label chips' inner elements.
- `md` 6px — buttons, inputs, nav items, rows (GitHub default).
- `lg` 8px — cards, tiles, panels.
- `xl` 12px — command palette and dialogs.
- `full` — counters, status badges, status dots, avatars.

Lines are always 1px. Failed workflow rows get a 2px left edge in `state-closed`, and repo cards in grid view get a 2px top edge in their health color. These are the only thick strokes.

## Motion & Micro-interaction

Motion is functional and short. Only opacity and transform are animated (scale ≥ 0.98).

- `fast` — hover, color changes and button press (scale 1 → 0.98 on pointer down, back on release; keyboard activation does not animate).
- `base` — dropdowns, tab indicator, popovers.
- `slow` — modal dialogs (shortcut sheet). Keyboard-summoned surfaces used all day — the command palette (`⌘K`) and the agent drawer (`⌘J`) — open and close instantly.
- `exit` — everything leaving the screen.
- `pulse` — the status dot for running CI (opacity 1 → 0.4, looping).
- `tooltip` — 400ms delay before showing.
- `flash`, `ping`, `spin`, `shimmer` — row change flash, radar ping, sync icon spin and skeleton shimmer.

All motion runs through the GSAP engine in `src/animations/`, which reads these tokens.

When a sync changes a row's data, the row flashes `surface-muted` → transparent over 600ms. The sync icon spins while syncing and finishes its current turn when the sync ends. Each completed sync sends one radar ping from the titlebar brand mark (a ring scaling 1 → 2.6 while fading out, 900ms, `fast` easing); on sync error the mark turns `state-closed` and stays still. The "Nothing needs attention" icon pings once when it appears. Pings never loop. With `prefers-reduced-motion`, pulses, spins, pings and flashes are disabled and state changes happen instantly.

## Voice & Content Strategy

The tone is terse, factual and developer-native. The interface reports facts; it never cheers or apologises.

- Use GitHub's own nouns: *pull request*, *review requested*, *workflow run*, *default branch*. Never invent synonyms.
- Lead with state, then subject: "CI failing on main", "Review requested", "Merged 2h ago".
- Numbers over adjectives: "3 failing", not "Several workflows have problems".
- Empty states are calm and short: "All clear", "No open pull requests". No exclamation marks or emoji.
- Errors say what happened and what to do: "Rate limit reached — resets at 14:32", "Token expired — Reconnect".
- Sentence case everywhere. UPPERCASE only for `label-caps` tile labels.

## Components

All components consume semantic CSS custom properties only and never raw hex values. Primitives live in `src/components/ui/`; GitHub-specific components live in `src/components/domain/`.

**Primitives**

- **Button** — `button-primary` (inverted, one per view), `button-secondary` (1px `border`, hover `button-secondary-hover` + `border-strong`), `button-ghost`. Sizes are 28/32/40px; icon-only buttons are square.
- **Input / Search** — `input`, with a 1px `border`. Focus adds `border-strong` and a focus ring. Leading `search` icon, trailing `kbd` hint.
- **Select** (`AppSelect`) — custom `combobox` trigger styled like `input` with a trailing `chevron-down` Octicon (hover and open add `border-strong`), paired with a floating `listbox` popover on `surface` with a 1px `border`, `popover` shadow, `lg` radius, 32px options (`surface-subtle` active, `surface-muted` + `check` Octicon selected), and `base` / `exit` motion.
- **Segmented control** (`SegmentedControl`) — a `radiogroup` on `surface-subtle`; the checked option sits on `surface` with a `border-strong` ring. Roving tabindex: Tab reaches the checked option, arrow keys and Home/End move and select. Used for scope and theme switches.
- **Counter** — a GitHub pill, minimum 20px wide, tabular numerals. The semantic variant uses the state container and foreground colors.
- **StatusBadge** — `status-badge-{state}`, a 14px Octicon plus label, with a 1px border in the state color at 40%. The compact variant is the icon alone with a tooltip.
- **StatusDot** — 8px. `pending` pulses.
- **AttentionCounts** — compact totals under the attention list: a tabular `body-medium` number and a `body-sm` label that names the scope. A zero uses `text-subtle`. CI failures use `state-closed` and pending reviews use `state-pending`. The CI total applies the failing scope and focuses Repositories. The other totals link to the corresponding view or tab. The attention list stays the visual lead.
- **Tabs** — Vercel underline tabs. The active tab has `text` and a 2px bottom indicator; a counter follows each label.
- **Tooltip** — inverted (`tooltip` / `on-tooltip`).
- **Skeleton** — shimmers from `surface-subtle` to `surface-muted` and matches the final row shape. Lists never use generic spinners.
- **Kbd** — `mono-sm` keyboard hints.

**Domain**

- **RepoRow** — health dot · `owner/name` · language dot + name · PR counter · CI badge (compact) · issue counter · default branch (`mono`) · relative push time · pin. Click opens the repo on GitHub; the pin toggles pinned state. The name is the row's real link and its only `j`/`k` target; Eve and pin stay in the Tab order, while the PR, CI and issue shortcuts are pointer-only because the repo link reaches the same pages.
- **PullRequestRow** — state icon · title (`body-medium`; `text-muted` if draft) · `#number` (`text-subtle`) · repo · labels · CI badge · review decision · author avatar · relative time.
- **WorkflowRunRow** — status icon · workflow name · branch chip (`mono`) · 7-char SHA · event · duration (`mono`, tabular) · relative time. Failed runs carry the 2px `state-closed` left edge.
- **IssueRow** — state icon · title · `#number` · labels · assignee avatars (at most 3 stacked) · comment count · relative time.
- **AttentionList** — "Needs attention" followed by a counter of all items (semantic when any item is `state-closed`), up to 6 items sorted by severity: failing CI on the default branch > review requested > changes requested on my PR > my PR idle for 7+ days. Failing CI rows show no time (the last push is not the failure time). The row content is a real `<a>` labelled with the reason, subject and repo, and the Eve button sits beside it, never inside; the subject (`title #number`) is `body-medium`, the reason `body-sm` `text-muted`. The empty state is `check-circle` in `state-open` with "All clear" and one radar ping. When the last sync failed it never claims that: the icon turns `text-subtle`, there is no ping, and it reads "Nothing pending at 14:32". A failed first load replaces the skeletons with an error empty state and Retry instead of shimmering forever.
- **CommandPalette** — `⌘K` / `Ctrl+K`. Groups: Navigation, Repositories, Pull requests, Issues. Fuzzy filter; ↑/↓ moves, Enter opens, Esc closes.
- **SyncIndicator** — `sync` icon plus "2m ago". It spins while syncing. On error it shows `alert` in `state-closed`, with the reason in a tooltip.
- **AuthScreen** — a centered 400px card offering GitHub OAuth Device Flow (the user code is shown in large `mono` with a copy button) or a personal access token as an alternative.

**Data states.** Every data-backed view designs all of these: first load (skeleton rows), loaded, empty (24px Octicon in `text-subtle` + one line), refreshing (content stays, the sync icon spins, no layout shift) and error (an inline banner on `state-closed-container` with a Retry button; a rate limit shows its reset time). When offline, a 32px banner under the titlebar on `state-pending-container` reads "Offline — showing data from 14:32".

**Keyboard.** `⌘K` palette · `r` refresh · `/` focus the page filter (opens the palette where there is none) · `g o` / `g p` / `g a` / `g i` / `g s` go to Overview / Pull requests / Actions / Issues / Settings · `j` / `k` move through lists · `Enter` / `o` open · `f` cycles the Overview repository scope · `?` shows the shortcut sheet · `Esc` in a filter clears it, then leaves it. Settings can disable character-only shortcuts.

## Do's and Don'ts

**Do**

- Keep about 90% of the screen grayscale so state colors stand out.
- Use mono for anything copyable (SHA, branch, duration).
- Prefer one-line rows with progressive disclosure over multi-line cards.
- Show a count next to every navigation destination.
- Always show the last sync time.
- Pair every state color with an icon and a text alternative.

**Don't**

- Use color for decoration, brand accents or gradients.
- Add drop shadows to cards or rows.
- Use more than one `button-primary` per view.
- Show a spinner where a skeleton fits.
- Put critical information behind hover only.
- Truncate repo names without a tooltip.
- Use the GitHub logo as the app icon or imply an official GitHub product.
